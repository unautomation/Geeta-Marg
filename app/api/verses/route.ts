// Rebuilds the "Verses for this conversation" panel when a user reopens a saved chat.
// Uses the same retrieval as the live chat, turn by turn, so the panel matches what they saw before.
import { NextResponse } from "next/server";
import { createUserClient } from "@/lib/supabase/server";
import { retrieveVerses } from "@/lib/retrieve";
import { verseCard } from "@/lib/verse_lookup";
import { decryptText } from "@/lib/crypto";
import { pickVerses } from "@/lib/pickVerses";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const chatId = new URL(req.url).searchParams.get("chatId");
  if (!chatId) return NextResponse.json({ panel: [] });

  const supabase = createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  // Row-level security limits this to the user's own messages.
  const { data } = await supabase
    .from("messages")
    .select("role, content")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: true });

  const userTexts = (data ?? []).filter((m) => m.role === "user").map((m) => decryptText(String(m.content)));
  const seen = new Set<string>();
  const panel = [];
  for (let i = 0; i < userTexts.length; i++) {
    const soFar = userTexts.slice(Math.max(0, i - 11), i + 1).join(" ");
    for (const v of retrieveVerses(soFar, 5)) {
      if (seen.has(v.ref)) continue;
      seen.add(v.ref);
      const card = verseCard(v.ref);
      if (card) panel.push(card);
    }
  }
  if (!panel.length && userTexts.length) {
    for (const v of await pickVerses(userTexts.join(" "), 5)) {
      const card = verseCard(v.ref);
      if (card) panel.push(card);
    }
  }
  return NextResponse.json({ panel });
}
