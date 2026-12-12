// Message limits by plan. Rolling 24-hour window, enforced on the server.
import { createAdminClient } from "@/lib/supabase/server";

export const MAX_MESSAGE_CHARS = 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// null means unlimited.
export const PLAN_LIMITS: Record<string, number | null> = {
  free: 12,
  premium: null, // Premium ₹100/month: unlimited chat, no ads
  pro: null,
};

export type LimitCheck = {
  allowed: boolean;
  limit: number | null;
  remaining: number | null;
  resetsAt: string | null; // when the oldest message in the window expires
};

export async function checkLimit(userId: string, plan: string): Promise<LimitCheck> {
  const limit = plan in PLAN_LIMITS ? PLAN_LIMITS[plan] : PLAN_LIMITS.free;
  if (limit === null) {
    return { allowed: true, limit: null, remaining: null, resetsAt: null };
  }

  const admin = createAdminClient();
  const since = new Date(Date.now() - DAY_MS).toISOString();
  const { data, error } = await admin
    .from("message_log")
    .select("created_at")
    .eq("user_id", userId)
    .gte("created_at", since)
    .order("created_at", { ascending: true });
  if (error) throw error;

  const used = data?.length ?? 0;
  if (used < limit) {
    return { allowed: true, limit, remaining: limit - used - 1, resetsAt: null };
  }

  const oldest = new Date(data![0].created_at).getTime();
  return {
    allowed: false,
    limit,
    remaining: 0,
    resetsAt: new Date(oldest + DAY_MS).toISOString(),
  };
}

// Call only after a reply is successfully produced, so failed attempts don't use up the limit.
export async function recordMessage(userId: string) {
  const admin = createAdminClient();
  const { error } = await admin.from("message_log").insert({ user_id: userId });
  if (error) throw error;
}
