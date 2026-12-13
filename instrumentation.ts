// Our own error log (Vercel Hobby keeps logs only 1 hour). Every server console.error / console.warn
// is also saved to Supabase table app_errors, with secrets scrubbed. The daily health check reads it.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return;
  const db = createClient(url, key, { auth: { persistSession: false } });

  const scrub = (s: string) =>
    s.replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
      .replace(/\b(cfut_|gsk_|sk-|sb_secret_|eyJ)[A-Za-z0-9._-]{10,}/g, "[redacted]")
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
      .slice(0, 2000);

  const wrap = (level: "error" | "warn", orig: (...a: unknown[]) => void) =>
    (...args: unknown[]) => {
      orig(...args);
      try {
        const message = scrub(args.map((a) => (a instanceof Error ? `${a.message}\n${a.stack ?? ""}` : typeof a === "string" ? a : JSON.stringify(a))).join(" "));
        void db.from("app_errors").insert({ level, message, route: null }).then(() => {}, () => {});
      } catch { /* never break the app */ }
    };
  console.error = wrap("error", console.error.bind(console));
  console.warn = wrap("warn", console.warn.bind(console));
}
