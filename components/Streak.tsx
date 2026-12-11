"use client";
// Daily streak: consecutive days (ending today or yesterday) on which the user talked with a guide.
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export default function Streak({ supabase, refreshKey }: { supabase: SupabaseClient; refreshKey: number }) {
  const [streak, setStreak] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      const since = new Date(Date.now() - 400 * 24 * 3600 * 1000).toISOString();
      const { data } = await supabase
        .from("messages")
        .select("created_at")
        .eq("role", "user")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(2000);
      const days = new Set((data ?? []).map((r: { created_at: string }) => dayKey(new Date(r.created_at))));
      const d = new Date();
      if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); // streak still alive if they talked yesterday
      let n = 0;
      while (days.has(dayKey(d))) {
        n++;
        d.setDate(d.getDate() - 1);
      }
      setStreak(n);
    })();
  }, [supabase, refreshKey]);

  if (streak === null) return null;
  return (
    <div style={{ background: "#FFF3DD", border: "1px solid #F0D9B0", borderRadius: 12, padding: "8px 12px", margin: "8px 0", fontSize: 14, color: "#8A4B2A" }}>
      {streak > 0 ? (
        <>
          🔥 <strong>{streak}-day</strong> streak
          <div style={{ fontSize: 12, color: "#7A5C45" }}>Come back tomorrow to keep it going.</div>
        </>
      ) : (
        <>🌱 Start your streak today</>
      )}
    </div>
  );
}
