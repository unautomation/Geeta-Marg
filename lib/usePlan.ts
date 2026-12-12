"use client";
// Reads the signed-in user's plan (free / premium). Unknown or signed out counts as free.
import { useEffect, useMemo, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export function usePlan(): { plan: string; signedIn: boolean } {
  const supabase = useMemo(() => createBrowserSupabase(), []);
  const [state, setState] = useState({ plan: "free", signedIn: false });
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) return;
      const { data: p } = await supabase.from("profiles").select("plan").eq("id", user.id).maybeSingle();
      setState({ plan: (p as { plan?: string } | null)?.plan ?? "free", signedIn: true });
    })();
  }, [supabase]);
  return state;
}
