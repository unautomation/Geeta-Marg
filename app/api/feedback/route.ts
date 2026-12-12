// 👍 / 👎 and "Report" on guide replies (Google Play requires a way to report offensive AI content).
import { NextResponse } from "next/server";
import { createUserClient } from "@/lib/supabase/server";
import { encryptText } from "@/lib/crypto";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const supabase = createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { chatId?: string | null; reply?: string; rating?: number; comment?: string };
  const rating = b.rating === 1 ? 1 : -1;
  const reply = String(b.reply ?? "").slice(0, 4000);
  if (!reply) return NextResponse.json({ error: "Missing reply." }, { status: 400 });
  const { error } = await supabase.from("message_feedback").insert({
    user_id: user.id, chat_id: b.chatId ?? null, reply: encryptText(reply), rating,
    comment: b.comment ? encryptText(String(b.comment).slice(0, 500)) : null,
  });
  if (error) return NextResponse.json({ error: "Could not save." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
