// Chat list (titles decrypted for the signed-in user) and rename.
import { NextResponse } from "next/server";
import { createUserClient } from "@/lib/supabase/server";
import { decryptText, encryptText } from "@/lib/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { data } = await supabase.from("chats").select("id, guide_id, title, updated_at").order("updated_at", { ascending: false });
  return NextResponse.json({ chats: (data ?? []).map((c) => ({ ...c, title: decryptText(c.title) || "Conversation" })) });
}

export async function PATCH(req: Request) {
  const supabase = createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { id?: string; title?: string };
  const title = String(body.title ?? "").trim().slice(0, 80);
  if (!body.id || !title) return NextResponse.json({ error: "Missing title." }, { status: 400 });
  // Row-level security makes sure only the owner's chat can change.
  await supabase.from("chats").update({ title: encryptText(title) }).eq("id", body.id);
  return NextResponse.json({ ok: true });
}
