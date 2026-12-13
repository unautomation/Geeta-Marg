// Every morning: fetch Groq's current model list and store it (table llm_models). The chat then only
// uses models Groq still offers, falling back through them automatically if one fails or hits its limit.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Preferred order for chat replies; anything else Groq lists is used after these.
const PREFERRED = ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "moonshotai/kimi-k2-instruct", "qwen/qwen3-32b", "openai/gpt-oss-20b", "llama-3.1-8b-instant"];
const NOT_CHAT = /(whisper|tts|guard|playai|distil|compound|orpheus|safeguard|embed)/i;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not allowed." }, { status: 404 });
  const key = process.env.GROQ_API_KEY;
  if (!key) return NextResponse.json({ error: "No GROQ_API_KEY" }, { status: 500 });

  const r = await fetch("https://api.groq.com/openai/v1/models", { headers: { authorization: `Bearer ${key}` } });
  if (!r.ok) {
    console.error("Model list refresh failed:", r.status, (await r.text()).slice(0, 200));
    return NextResponse.json({ ok: false, status: r.status });
  }
  const data = (await r.json()) as { data?: { id: string; owned_by?: string; context_window?: number; active?: boolean }[] };
  const models = (data.data ?? []).filter((m) => !NOT_CHAT.test(m.id) && m.active !== false);
  const admin = createAdminClient();
  const now = new Date().toISOString();
  await admin.from("llm_models").update({ active: false }).eq("provider", "groq");
  if (models.length) {
    await admin.from("llm_models").upsert(
      models.map((m) => {
        const i = PREFERRED.indexOf(m.id);
        return { provider: "groq", model_id: m.id, owned_by: m.owned_by ?? null, context_window: m.context_window ?? null, active: true, rank: i >= 0 ? i : 50, last_seen: now };
      }),
      { onConflict: "provider,model_id" },
    );
  }
  return NextResponse.json({ ok: true, models: models.map((m) => m.id) });
}
