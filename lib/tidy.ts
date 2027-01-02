// A guiding reply should end naturally. If the model still adds a question only to keep the chat going, remove it.
import type { Mode } from "@/lib/prism";

export function endNaturally(reply: string, mode: Mode): string {
  if (mode === "clarify" || mode === "listen") return reply; // there a question is needed, or an invitation is fine
  let t = reply.trim();
  for (let i = 0; i < 2 && /\?["'”’)\s]*$/.test(t); i++) {
    const cut = Math.max(...[". ", "! ", "? ", "। ", "\n", ".” ", '." '].map((s) => { const k = t.slice(0, -2).lastIndexOf(s); return k < 0 ? -1 : k + s.trimEnd().length; }));
    if (cut < 0) break;
    const kept = t.slice(0, cut).trim();
    // Keep the question when it is most of the reply, or when it is words the person is told to say.
    if (kept.split(/\s+/).length < 30 || (t.slice(cut).match(/["“”]/g) ?? []).length > 0) break;
    t = kept;
  }
  return t;
}
