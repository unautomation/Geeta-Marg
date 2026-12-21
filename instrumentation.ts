// Our own error log (Vercel Hobby keeps logs only 1 hour). Every server console.error / console.warn
// is also saved to Supabase table app_errors. Secrets are removed BEFORE anything is written, both to
// Vercel's own logs and to app_errors (see lib/redact.ts). The daily health check reads app_errors.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { redact } = await import("./lib/redact");

  const toText = (a: unknown) =>
    a instanceof Error ? `${a.message}\n${a.stack ?? ""}` : typeof a === "string" ? a : (() => {
      try { return JSON.stringify(a); } catch { return String(a); }
    })();
  const clean = (args: unknown[]) => args.map((a) => redact(toText(a)));

  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  const db = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

  const wrap = (level: "error" | "warn" | "log", orig: (...a: unknown[]) => void) =>
    (...args: unknown[]) => {
      let safe: string[];
      try { safe = clean(args); } catch { safe = ["[log line dropped: could not be checked for secrets]"]; }
      orig(...safe); // Vercel logs only ever see the redacted text
      if (level === "log" || !db) return;
      try {
        const message = safe.join(" ").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]").slice(0, 2000);
        void db.from("app_errors").insert({ level, message, route: null }).then(() => {}, () => {});
      } catch { /* never break the app */ }
    };
  console.error = wrap("error", console.error.bind(console));
  console.warn = wrap("warn", console.warn.bind(console));
  console.log = wrap("log", console.log.bind(console));
}
