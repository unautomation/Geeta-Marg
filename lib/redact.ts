// Removes secrets from any text before it is logged (Vercel logs, app_errors) or stored.
// Two layers:
//  1. Value-based: the actual value of every secret-looking environment variable (…KEY, …TOKEN,
//     …SECRET, …PASSWORD), plus each word inside it, is replaced. This catches tokens with no known
//     prefix and values pasted wrongly (e.g. a whole curl command instead of the bare token).
//  2. Pattern-based: Bearer headers, known key prefixes and long token-like strings.

const SECRET_NAME = /(KEY|TOKEN|SECRET|PASSWORD|PASS|CREDENTIAL)S?(_OLD)?$/i;
const PUBLIC_NAME = /^NEXT_PUBLIC_/;

let cache: string[] | null = null;

function secretValues(): string[] {
  if (cache) return cache;
  const out = new Set<string>();
  for (const [name, value] of Object.entries(process.env)) {
    if (!value || PUBLIC_NAME.test(name) || !SECRET_NAME.test(name)) continue;
    const v = value.trim();
    if (v.length >= 8) out.add(v);
    // Pieces of a multi-part value (e.g. "a||b" old keys, or a pasted command): redact each long piece.
    for (const part of v.split(/[\s"'=:|]+/)) if (part.length >= 16) out.add(part);
  }
  // Longest first, so a full value is replaced before any of its pieces.
  cache = [...out].sort((a, b) => b.length - a.length);
  return cache;
}

export function redact(input: string): string {
  let s = input;
  for (const v of secretValues()) if (s.includes(v)) s = s.split(v).join("[redacted]");
  return s
    .replace(/(authorization|x-api-key|api[-_]?key|token)(["']?\s*[:=]\s*["']?)(Bearer\s+)?[^\s"',}]+/gi, "$1$2[redacted]")
    .replace(/Bearer\s+[^\s"',}]+/gi, "Bearer [redacted]")
    .replace(/\b(cfut_|cfat_|gsk_|sk-|sb_secret_|eyJ)[A-Za-z0-9._-]{10,}/g, "[redacted]")
    // Any remaining 32+ character run of token characters with both letters and digits.
    // (UUIDs such as chat ids are kept, so logs stay useful.)
    .replace(/\b(?![0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b)(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{32,}\b/g, "[redacted]");
}

// Returns a usable API key, or undefined if the value is malformed (contains spaces, quotes or a
// pasted command). Never logs the value itself, only the variable name.
export function cleanKey(name: string): string | undefined {
  const raw = process.env[name]?.trim();
  if (!raw) return undefined;
  if (/^[A-Za-z0-9._~+\/=-]+$/.test(raw)) return raw;
  console.warn(`${name} is malformed (it should be the bare token only); this provider is skipped until it is fixed.`);
  return undefined;
}
