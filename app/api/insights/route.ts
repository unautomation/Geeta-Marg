// "Make our talks more accurate": birth details (encrypted), astrology + numerology, Big Five test.
// Mangal dosha is computed for tone research only and is never returned to the user.
import { NextResponse } from "next/server";
import { createUserClient, createAdminClient } from "@/lib/supabase/server";
import { encryptText } from "@/lib/crypto";
import { computeAstro } from "@/lib/astro";
import { computeNumerology } from "@/lib/numerology";
import { scoreBig5 } from "@/lib/big5";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function who() {
  const supabase = createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

const PUBLIC_COLS = "sun_sign, moon_sign, nakshatra, nakshatra_pada, birth_time_known, psychic_number, destiny_number, name_number, big5, big5_code, consent_at";

export async function GET() {
  const user = await who();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { data } = await createAdminClient().from("user_insights").select(PUBLIC_COLS).eq("user_id", user.id).maybeSingle();
  return NextResponse.json({ insights: data ?? null });
}

export async function POST(req: Request) {
  const user = await who();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const admin = createAdminClient();

  if (b.action === "birth") {
    if (b.consent !== true) return NextResponse.json({ error: "Consent is required." }, { status: 400 });
    const name = String(b.name ?? "").trim().slice(0, 80);
    const dob = String(b.dob ?? "");
    const time = b.time ? String(b.time) : null;
    const place = String(b.place ?? "").trim().slice(0, 80);
    const offset = Number(b.utcOffsetMin ?? 330);
    if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(dob) || (time && !/^\d{1,2}:\d{2}$/.test(time)) || !Number.isFinite(offset) || Math.abs(offset) > 840) {
      return NextResponse.json({ error: "Please check the details." }, { status: 400 });
    }
    const a = computeAstro(dob, time, offset);
    const n = computeNumerology(name, dob);
    const { error } = await admin.from("user_insights").upsert({
      user_id: user.id,
      consent_at: new Date().toISOString(),
      birth_enc: encryptText(JSON.stringify({ name, dob, time, place, offset })),
      sun_sign: a.sunSign, moon_sign: a.moonSign, nakshatra: a.nakshatra, nakshatra_pada: a.pada,
      mangal_dosha: a.mangalDosha, birth_time_known: !!time,
      psychic_number: n.psychic, destiny_number: n.destiny, name_number: n.nameNumber,
      updated_at: new Date().toISOString(),
    });
    if (error) return NextResponse.json({ error: "Could not save. Please try again." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (b.action === "big5") {
    try {
      const { scores, code } = scoreBig5((b.answers as number[]) ?? []);
      const { data: existing } = await admin.from("user_insights").select("user_id").eq("user_id", user.id).maybeSingle();
      const row = { big5: scores, big5_code: code, big5_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      const { error } = existing
        ? await admin.from("user_insights").update(row).eq("user_id", user.id)
        : await admin.from("user_insights").insert({ user_id: user.id, ...row });
      if (error) throw error;
      return NextResponse.json({ ok: true, code, scores });
    } catch {
      return NextResponse.json({ error: "Please answer all 20 questions." }, { status: 400 });
    }
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}

export async function DELETE() {
  const user = await who();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const admin = createAdminClient();
  await admin.from("user_insights").delete().eq("user_id", user.id);
  await admin.from("reaction_predictions").update({ profile_snapshot: null }).eq("user_id", user.id);
  return NextResponse.json({ ok: true });
}
