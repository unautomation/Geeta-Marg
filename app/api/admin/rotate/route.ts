// Re-encrypts stored data with the CURRENT key (after a key change, or to encrypt old plaintext rows).
// Switched off unless ROTATE_TOKEN is set in Vercel. Call with header "x-rotate-token". Remove the token afterwards.
import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { encryptText, decryptText, isCurrent, currentKeyId } from "@/lib/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TARGETS: { table: string; pk: string; cols: string[] }[] = [
  { table: "messages", pk: "id", cols: ["content"] },
  { table: "chats", pk: "id", cols: ["title"] },
  { table: "user_memory", pk: "user_id", cols: ["summary", "style"] },
  { table: "user_insights", pk: "user_id", cols: ["birth_enc"] },
];

function authorised(req: Request): boolean {
  const want = process.env.ROTATE_TOKEN;
  const got = req.headers.get("x-rotate-token") ?? "";
  if (!want || want.length < 24) return false;
  const a = Buffer.from(want), b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorised(req)) return NextResponse.json({ error: "Not allowed." }, { status: 404 });
  const kid = currentKeyId();
  if (!kid) return NextResponse.json({ error: "MESSAGE_ENC_KEY is not set." }, { status: 400 });
  const admin = createAdminClient();
  const report: Record<string, { updated: number; failed: number; remaining: boolean }> = {};
  for (const t of TARGETS) {
    for (const col of t.cols) {
      const { data, error } = await admin.from(t.table).select(`${t.pk}, ${col}`)
        .not(col, "is", null).not(col, "like", `enc:v2:${kid}:%`).limit(300);
      if (error) { report[`${t.table}.${col}`] = { updated: 0, failed: -1, remaining: true }; continue; }
      let updated = 0, failed = 0;
      for (const row of (data ?? []) as unknown as Record<string, string>[]) {
        const val = row[col];
        if (!val || isCurrent(val)) continue;
        const plain = decryptText(val);
        if (val.startsWith("enc:") && !plain) { failed++; continue; } // unknown key: keep as is, report it
        const { error: e } = await admin.from(t.table).update({ [col]: encryptText(plain) }).eq(t.pk, row[t.pk]);
        if (e) failed++; else updated++;
      }
      report[`${t.table}.${col}`] = { updated, failed, remaining: (data?.length ?? 0) === 300 };
    }
  }
  const done = Object.values(report).every((r) => !r.remaining && r.failed === 0);
  return NextResponse.json({ keyId: kid, done, report });
}
