// Messages of one chat, decrypted for its owner only (row-level security limits rows to the user).
import { NextResponse } from "next/server";
import { createUserClient } from "@/lib/supabase/server";
import { decryptText } from "@/lib/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const chatId = new URL(req.url).searchParams.get("chatId");
  if (!chatId) return NextResponse.json({ messages: [] });
  const supabase = createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { data } = await supabase.from("messages").select("role, content").eq("chat_id", chatId).order("created_at", { ascending: true });
  return NextResponse.json({ messages: (data ?? []).map((m) => ({ role: m.role, content: decryptText(m.content) })) });
}
