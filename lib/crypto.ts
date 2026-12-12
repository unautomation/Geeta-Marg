// Encryption at rest for conversations and personal details (AES-256-GCM).
// Key: MESSAGE_ENC_KEY (32 random bytes in base64, or a passphrase of 32+ characters) in Vercel env vars only. Never in code or the database.
// Stored format: "enc:v1:<base64(iv | tag | ciphertext)>". Old plaintext rows still read fine.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const PREFIX = "enc:v1:";
let warned = false;

function key(): Buffer | null {
  const k = process.env.MESSAGE_ENC_KEY;
  if (!k) {
    if (!warned) { console.warn("MESSAGE_ENC_KEY not set: messages are stored without app-level encryption."); warned = true; }
    return null;
  }
  // Either a 32-byte base64 key, or a long passphrase (at least 32 characters) turned into a 256-bit key.
  const b = Buffer.from(k, "base64");
  if (b.length === 32 && /^[A-Za-z0-9+/]{43}=$/.test(k)) return b;
  if (k.length < 32) throw new Error("MESSAGE_ENC_KEY is too short: use at least 32 characters.");
  return createHash("sha256").update("geeta-marg:v1:" + k).digest();
}

export function encryptText(plain: string): string {
  const k = key();
  if (!k) return plain;
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k, iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return PREFIX + Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64");
}

export function decryptText(stored: string | null | undefined): string {
  if (!stored) return "";
  if (!stored.startsWith(PREFIX)) return stored; // older plaintext row
  const k = key();
  if (!k) return "";
  try {
    const raw = Buffer.from(stored.slice(PREFIX.length), "base64");
    const d = createDecipheriv("aes-256-gcm", k, raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return "";
  }
}
