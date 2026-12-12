"use client";
// Sanskrit text of all 700 verses (public-domain scripture), loaded once from /gita/verses.json.
import { useEffect, useState } from "react";

export type Shloka = { dev: [string, string]; iast: [string, string]; sp?: string; spIast?: string; mid?: { at: number; sp: string; spIast: string } };
let cache: Record<string, Shloka> | null = null;
let pending: Promise<Record<string, Shloka>> | null = null;

export function useShlokas(): Record<string, Shloka> | null {
  const [data, setData] = useState(cache);
  useEffect(() => {
    if (cache) return;
    pending ??= fetch("/gita/verses.json").then((r) => r.json()).then((d) => (cache = d));
    pending.then(setData).catch(() => {});
  }, []);
  return data;
}
