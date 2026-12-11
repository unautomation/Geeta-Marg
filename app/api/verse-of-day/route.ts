import { NextResponse } from "next/server";
import { verseOfDay } from "@/lib/verse_of_day";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(verseOfDay(), { headers: { "Cache-Control": "public, max-age=600" } });
}
