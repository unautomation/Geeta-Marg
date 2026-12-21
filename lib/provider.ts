// Geeta Marg: one place that talks to the AI model.
// Choose the provider in .env.local with LLM_PROVIDER = ollama | groq | openai | anthropic
import { redact, cleanKey } from "./redact";

export type ChatMessage = { role: "user" | "assistant"; content: string };

// Optional settings for a single call.
// model: Groq model override (used by the Mind Prism and memory, which run on a small fast model).
// maxTokens: reply length cap. json: ask for a JSON object (Groq, OpenAI, Ollama).
export type CallOptions = {
  model?: string; maxTokens?: number; json?: boolean; temperature?: number;
  // Short summary of the conversation so far. Added to the instructions ONLY when we had to switch to a
  // backup model mid-chat, so the new model knows exactly where to pick up.
  handover?: string;
};

export class ProviderError extends Error {
  status: number;
  detail: string;
  constructor(status: number, detail: string) {
    super(`Provider error ${status}`);
    this.status = status;
    this.detail = redact(detail); // provider replies can echo the request, so never keep secrets here
  }
}

export async function generateReply(
  system: string,
  messages: ChatMessage[],
  opts: CallOptions = {}
): Promise<string> {
  // On Vercel (the live site) default to Groq, never Ollama. Ollama only works on your laptop.
  const provider = (process.env.LLM_PROVIDER ?? (process.env.VERCEL ? "groq" : "ollama")).toLowerCase();
  if (provider === "ollama") return callOllama(system, messages, opts);
  if (provider === "openai") return callOpenAI(system, messages, opts);
  if (provider === "anthropic") return callAnthropic(system, messages, opts);
  if (provider === "groq") {
    try {
      return await callGroq(system, messages, opts);
    } catch (err) {
      // Groq is out of free capacity or down: try the backup providers with the SAME system prompt and
      // the SAME conversation history, so the new model continues the chat with full context.
      // Small helper calls (Mind Prism, memory) have their own fallbacks and are not retried here.
      const retryable = err instanceof ProviderError && [404, 413, 429, 498, 500, 502, 503].includes(err.status);
      if (!retryable || opts.model) throw err;
      return callBackups(system, messages, opts, err as ProviderError);
    }
  }
  throw new ProviderError(500, `Unknown LLM_PROVIDER "${provider}". Use ollama, groq, openai or anthropic.`);
}

// Free, runs on your PC through Ollama (http://localhost:11434). Testing only.
async function callOllama(system: string, messages: ChatMessage[], opts: CallOptions): Promise<string> {
  const base = process.env.OLLAMA_URL ?? "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL ?? "qwen2.5:7b";
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model,
      max_tokens: opts.maxTokens ?? 1200,
        temperature: opts.temperature ?? (opts.json ? 0 : 0.45),
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
      messages: [{ role: "system", content: system }, ...messages],
    }),
  }).catch(() => {
    throw new ProviderError(503, "Ollama is not running. Start Ollama, then try again.");
  });
  if (!res.ok) throw new ProviderError(res.status, await res.text());
  const data = await res.json();
  return (data.choices?.[0]?.message?.content ?? "").trim();
}

// Paid, per message. Used after launch, once payments are live.
async function callOpenAI(system: string, messages: ChatMessage[], opts: CallOptions): Promise<string> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new ProviderError(500, "Missing OPENAI_API_KEY in .env.local.");
  const model = process.env.OPENAI_MODEL ?? "gpt-5-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      max_completion_tokens: opts.maxTokens ?? 1200,
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
      messages: [{ role: "system", content: system }, ...messages],
    }),
  });
  if (!res.ok) throw new ProviderError(res.status, await res.text());
  const data = await res.json();
  return (data.choices?.[0]?.message?.content ?? "").trim();
}

// Paid, per message. The original PRD choice.
async function callAnthropic(system: string, messages: ChatMessage[], opts: CallOptions): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new ProviderError(500, "Missing ANTHROPIC_API_KEY in .env.local.");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-5-5",
      max_tokens: opts.maxTokens ?? 1200,
        temperature: opts.temperature ?? (opts.json ? 0 : 0.45),
      system,
      messages,
    }),
  });
  if (!res.ok) throw new ProviderError(res.status, await res.text());
  const data = await res.json();
  return (data.content ?? [])
    .filter((b: { type: string }) => b.type === "text")
    .map((b: { text: string }) => b.text)
    .join("\n")
    .trim();
}

// Free tier for public testing with friends (daily limits apply).
// Groq uses the same request format as OpenAI. Do not use for real users' personal data.
// Free-tier limits are per model, so when one model hits its limit (HTTP 429) or is unavailable,
// we fall back to the next model in the chain. Same account, same key; only the model changes.
// Override the chain in Vercel with GROQ_FALLBACK_MODELS (comma separated).
const DEFAULT_FALLBACKS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "llama-3.1-8b-instant"];

// Models Groq reported as not found (retired) on this server instance; skipped until the next deploy.
const DEAD_MODELS = new Set<string>();

// Models hitting rate limits are rested for a few minutes instead of being tried on every message.
const COOLDOWN = new Map<string, number>();

// Daily model list (table llm_models, refreshed every morning by /api/cron/models). Cached 10 minutes.
let registry: { at: number; models: string[] } | null = null;
async function registryModels(): Promise<string[]> {
  if (registry && Date.now() - registry.at < 600_000) return registry.models;
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("no db");
    const r = await fetch(`${url}/rest/v1/llm_models?provider=eq.groq&active=eq.true&select=model_id&order=rank.asc`, {
      headers: { apikey: key, authorization: `Bearer ${key}` }, cache: "no-store",
    });
    const rows = (await r.json()) as { model_id: string }[];
    registry = { at: Date.now(), models: Array.isArray(rows) ? rows.map((x) => x.model_id) : [] };
  } catch {
    registry = { at: Date.now(), models: [] };
  }
  return registry.models;
}

function groqChain(primary: string, available: string[] = []): string[] {
  const extra = (process.env.GROQ_FALLBACK_MODELS ?? DEFAULT_FALLBACKS.join(","))
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  // Preferred order first; then any other chat model Groq listed this morning, so we never run out.
  const ordered = [primary, ...extra, ...available];
  const live = new Set(available);
  return ordered.filter((m, i, a) => a.indexOf(m) === i && (!available.length || live.has(m) || m === primary));
}

async function callGroq(system: string, messages: ChatMessage[], opts: CallOptions): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new ProviderError(500, "Missing GROQ_API_KEY in .env.local.");
  const primary = opts.model ?? process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
  // Helper calls (Mind Prism, memory, verse picking, predictions) ask for a small model first, then fall back
  // to the main chat model, so a retired helper model can never silently switch those features off.
  const mainModel = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
  const available = await registryModels();
  const now = Date.now();
  const chain = (opts.model
    ? [opts.model, process.env.GROQ_HELPER_MODEL ?? "", ...groqChain(mainModel, available)]
    : groqChain(primary, available)
  ).filter((m, i, a) => m && a.indexOf(m) === i && !DEAD_MODELS.has(m) && !((COOLDOWN.get(m) ?? 0) > now));
  if (!chain.length) chain.push(primary);

  let last: ProviderError | null = null;
  for (const model of chain) {
    // Reasoning models (gpt-oss) spend part of max_tokens on hidden thinking. With the small budgets the
    // helper calls use (60-300 tokens) that left NO room for the answer, so Mind Prism, memory and verse
    // picking silently failed. Keep thinking short and add headroom so the visible answer always fits.
    const reasoning = /gpt-oss/i.test(model);
    const call = async (json: boolean) =>
      fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          max_tokens: (opts.maxTokens ?? 1200) + (reasoning ? 1500 : 0),
          temperature: opts.temperature ?? (opts.json ? 0 : 0.45),
          ...(reasoning ? { reasoning_effort: "low" } : {}),
          ...(json ? { response_format: { type: "json_object" } } : {}),
          messages: [{ role: "system", content: model !== primary && opts.handover ? `${system}\n\n${opts.handover}` : system }, ...messages],
        }),
      });
    let res = await call(!!opts.json);
    // JSON mode rejected (400 json_validate_failed or unsupported): retry the same model once without it;
    // the callers extract the JSON object from plain text themselves.
    if (!res.ok && res.status === 400 && opts.json) {
      console.warn(`Groq JSON mode failed on ${model}, retrying as plain text:`, (await res.text()).slice(0, 200));
      res = await call(false);
    }
    if (res.ok) {
      const data = await res.json();
      const text = (data.choices?.[0]?.message?.content ?? "").trim();
      if (text) {
        if (model !== primary) console.warn(`Groq fallback used: ${primary} -> ${model}`);
        return text;
      }
      last = new ProviderError(502, `Empty reply from ${model}`);
      continue;
    }
    last = new ProviderError(res.status, await res.text());
    if (res.status === 404) { DEAD_MODELS.add(model); console.warn(`Groq model not available, skipping from now on: ${model}`); }
    if (res.status === 429 || res.status === 498) COOLDOWN.set(model, Date.now() + 5 * 60_000);
    // Try the next model for limit / availability problems, and for helper calls on any non-auth error
    // (a helper must never stop at the first model). A bad key (401/403) will not improve.
    if ([401, 403].includes(res.status)) break;
    if (!opts.model && ![404, 413, 429, 498, 500, 502, 503].includes(res.status)) break;
  }
  throw last ?? new ProviderError(500, "Groq call failed");
}

// ---------------------------------------------------------------------------------------------
// Backup providers, tried in order after every Groq model has failed. Each is skipped if its key is
// not set in Vercel. Both speak the OpenAI chat format, so the full system prompt and conversation
// history are passed unchanged.
type Backup = { name: string; url: string; key?: string; model: string };

function backups(): Backup[] {
  const list: Backup[] = [
    {
      name: "cerebras",
      url: "https://api.cerebras.ai/v1/chat/completions",
      key: cleanKey("CEREBRAS_API_KEY"),
      model: process.env.CEREBRAS_MODEL ?? "gpt-oss-120b",
    },
    {
      name: "cloudflare",
      url: `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID ?? ""}/ai/v1/chat/completions`,
      key: process.env.CLOUDFLARE_ACCOUNT_ID ? cleanKey("CLOUDFLARE_API_TOKEN") : undefined,
      model: process.env.CLOUDFLARE_MODEL ?? "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    },
  ];
  return list.filter((b) => !!b.key);
}

async function callBackups(system: string, messages: ChatMessage[], opts: CallOptions, first: ProviderError): Promise<string> {
  let last: ProviderError = first;
  for (const b of backups()) {
    try {
      const res = await fetch(b.url, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${b.key}` },
        body: JSON.stringify({
          model: b.model,
          max_tokens: opts.maxTokens ?? 1200,
        temperature: opts.temperature ?? (opts.json ? 0 : 0.45),
          messages: [{ role: "system", content: opts.handover ? `${system}\n\n${opts.handover}` : system }, ...messages],
        }),
      });
      if (!res.ok) {
        last = new ProviderError(res.status, `${b.name}: ${(await res.text()).slice(0, 300)}`);
        continue;
      }
      const data = await res.json();
      const text = (data.choices?.[0]?.message?.content ?? "").trim();
      if (text) {
        console.warn(`Backup provider used: ${b.name} (${b.model})`);
        return text;
      }
      last = new ProviderError(502, `${b.name}: empty reply`);
    } catch (e) {
      last = new ProviderError(503, `${b.name}: ${String(e).slice(0, 200)}`);
    }
  }
  throw last;
}

// Pulls the JSON object out of a model answer, even when it is wrapped in ```json fences or a sentence.
export function parseJsonReply<T = Record<string, unknown>>(raw: string): T {
  const s = raw.replace(/```(json)?/gi, "").trim();
  try {
    return JSON.parse(s) as T;
  } catch {
    const a = s.indexOf("{"), b = s.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(s.slice(a, b + 1)) as T;
    throw new Error(`No JSON in reply: ${s.slice(0, 120)}`);
  }
}
