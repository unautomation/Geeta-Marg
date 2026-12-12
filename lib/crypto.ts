// Encryption at rest for conversations and personal details (AES-256-GCM), with key rotation.
//
// Env vars (Vercel only, never in code or the database):
//   MESSAGE_ENC_KEY       current key: 32-byte base64, or a passphrase of 32+ characters
//   MESSAGE_ENC_KEYS_OLD  optional: previous keys, separated by ||  (still readable, never used to write)
//
// Stored format: "enc:v2:<keyId>:<base64(iv | tag | ciphertext)>"  (keyId = short fingerprint of the key, not the key)
// Also reads older "enc:v1:<...>" rows and plaintext rows from before encryption was switched on.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

type K = { id: string; key: Buffer };
let warned = false;

function derive(raw: string): Buffer {
  const b = Buffer.from(raw, "base64");
  if (b.length === 32 && /^[A-Za-z0-9+/]{43}=$/.test(raw)) return b;
  if (raw.length < 32) throw new Error("Encryption key is too short: use at least 32 characters.");
  return createHash("sha256").update("geeta-marg:v1:" + raw).digest();
}
const fingerprint = (k: Buffer) => createHash("sha256").update(k).digest("hex").slice(0, 8);

function keys(): { current: K | null; all: K[] } {
  const cur = process.env.MESSAGE_ENC_KEY;
  const old = (process.env.MESSAGE_ENC_KEYS_OLD ?? "").split("||").map((s) => s.trim()).filter(Boolean);
  const current = cur ? (() => { const key = derive(cur); return { id: fingerprint(key), key }; })() : null;
  const all = [...(current ? [current] : []), ...old.map((o) => { const key = derive(o); return { id: fingerprint(key), key }; })];
  if (!current && !warned) { console.warn("MESSAGE_ENC_KEY not set: data is stored without app-level encryption."); warned = true; }
  return { current, all };
}

export function currentKeyId(): string | null {
  return keys().current?.id ?? null;
}

export function encryptText(plain: string): string {
  const { current } = keys();
  if (!current) return plain;
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", current.key, iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return `enc:v2:${current.id}:` + Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64");
}

function open(key: Buffer, b64: string): string | null {
  try {
    const raw = Buffer.from(b64, "base64");
    const d = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export function decryptText(stored: string | null | undefined): string {
  if (!stored) return "";
  const { all } = keys();
  if (stored.startsWith("enc:v2:")) {
    const [, , id, b64] = stored.split(":");
    const k = all.find((x) => x.id === id);
    return (k && open(k.key, b64)) ?? "";
  }
  if (stored.startsWith("enc:v1:")) {
    for (const k of all) { const t = open(k.key, stored.slice(7)); if (t !== null) return t; }
    return "";
  }
  return stored; // plaintext from before encryption
}

/** True if this value is already encrypted with the current key (nothing to re-encrypt). */
export function isCurrent(stored: string | null | undefined): boolean {
  const id = currentKeyId();
  return !!stored && !!id && stored.startsWith(`enc:v2:${id}:`);
}
