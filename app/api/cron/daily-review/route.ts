// Nightly conversation review (Vercel Cron, 23:00 IST). Reads the last 24 hours of chats on the server,
// removes contact details, asks the model what went wrong and how the guide should improve, and stores
// ONLY the aggregated findings (no raw chats) in daily_reviews. Proposed rules wait for Udit's approval.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { decryptText } from "@/lib/crypto";
import { generateReply, parseJsonReply } from "@/lib/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const scrub = (t: string) =>
  t.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]").replace(/(\+?\d[\d\s-]{8,}\d)/g, "[number]").slice(0, 500);

const REVIEW = `You are the quality reviewer for Geeta Marg, an app where AI guides give life guidance rooted in the Bhagavad Gita.
You get today's conversations (PERSON / GUIDE turns). Judge the GUIDE only. Look for:
- replies that answered an older topic instead of the person's latest message,
- robotic replies (bullet lists, report-like tone), too many assumptions, too long, too many questions,
- missing or forced Gita connection, wrong language, unsafe or preachy replies, inconsistent quality,
- moments where the person got annoyed, bored or left.
Return JSON only:
{"quality_score": 1-10,
 "what_went_well": ["..."],
 "problems": [{"problem": "...", "how_often": "x of y chats", "example": "short paraphrase with NO names or personal details", "fix": "..."}],
 "prompt_changes": ["concrete wording change for the guide's instructions"],
 "proposed_rules": ["one-sentence rule the guide should follow from now on"]}
Maximum 5 problems, 5 prompt changes, 3 rules. Never copy a person's words longer than 8 words.`;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not allowed." }, { status: 404 });

  const admin = createAdminClient();
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const reviewDate = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

  const { data: msgs } = await admin.from("messages").select("chat_id, role, content, created_at")
    .gte("created_at", since).order("created_at", { ascending: true }).limit(1500);
  const byChat = new Map<string, string[]>();
  let userMessages = 0;
  for (const m of msgs ?? []) {
    const t = scrub(decryptText(m.content));
    if (!t) continue;
    if (m.role === "user") userMessages++;
    const arr = byChat.get(m.chat_id) ?? [];
    arr.push(`${m.role === "user" ? "PERSON" : "GUIDE"}: ${t}`);
    byChat.set(m.chat_id, arr);
  }

  const [{ data: prism }, { data: preds }] = await Promise.all([
    admin.from("prism_readings").select("mode, emotion, engagement").gte("created_at", since).limit(2000),
    admin.from("reaction_predictions").select("intent_match, engagement_match").gte("created_at", since).not("resolved_at", "is", null).limit(2000),
  ]);
  const count = (rows: Record<string, unknown>[] | null, key: string) =>
    (rows ?? []).reduce<Record<string, number>>((a, r) => { const k = String(r[key] ?? "?"); a[k] = (a[k] ?? 0) + 1; return a; }, {});
  const resolved = preds ?? [];
  const stats = {
    modes: count(prism as Record<string, unknown>[] | null, "mode"),
    emotions: count(prism as Record<string, unknown>[] | null, "emotion"),
    engagement: count(prism as Record<string, unknown>[] | null, "engagement"),
    prediction_accuracy: resolved.length ? {
      n: resolved.length,
      intent: Math.round((resolved.filter((p) => p.intent_match).length / resolved.length) * 100),
      engagement: Math.round((resolved.filter((p) => p.engagement_match).length / resolved.length) * 100),
    } : null,
  };

  let findings: unknown = { note: "No conversations in the last 24 hours." };
  if (byChat.size) {
    const transcript = [...byChat.values()].slice(0, 30).map((c, i) => `--- Chat ${i + 1} ---\n${c.slice(-16).join("\n")}`).join("\n\n").slice(0, 24000);
    try {
      const out = await generateReply(REVIEW, [{ role: "user", content: transcript }], { maxTokens: 1500, json: true, temperature: 0.2 });
      findings = parseJsonReply(out);
    } catch (e) {
      findings = { error: `Review model failed: ${String(e).slice(0, 200)}` };
    }
  }

  // Keep our own error log to 14 days.
  await admin.from("app_errors").delete().lt("created_at", new Date(Date.now() - 14 * 86400000).toISOString());
  await admin.from("daily_reviews").upsert({ review_date: reviewDate, chats: byChat.size, user_messages: userMessages, stats, findings }, { onConflict: "review_date" });

  const rules = ((findings as { proposed_rules?: string[] })?.proposed_rules ?? []).slice(0, 3);
  if (rules.length) {
    await admin.from("learned_rules").insert(rules.map((r) => ({ rule: String(r).slice(0, 400), evidence: `Daily review ${reviewDate}`, status: "proposed" })));
  }
  return NextResponse.json({ ok: true, reviewDate, chats: byChat.size });
}
