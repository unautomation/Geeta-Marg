// Geeta Marg: one place that talks to the AI model.
// Choose the provider in .env.local with LLM_PROVIDER = ollama | groq | openai | anthropic

export type ChatMessage = { role: "user" | "assistant"; content: string };

// Optional settings for a single call.
// model: Groq model override (used by the Mind Prism and memory, which run on a small fast model).
// maxTokens: reply length cap. json: ask for a JSON object (Groq, OpenAI, Ollama).
export type CallOptions = { model?: string; maxTokens?: number; json?: boolean };

export class ProviderError extends Error {
  status: number;
  detail: string;
  constructor(status: number, detail: string) {
    super(`Provider error ${status}`);
    this.status = status;
    this.detail = detail;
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
  if (provider === "groq") return callGroq(system, messages, opts);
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
async function callGroq(system: string, messages: ChatMessage[], opts: CallOptions): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new ProviderError(500, "Missing GROQ_API_KEY in .env.local.");
  const model = opts.model ?? process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      max_tokens: opts.maxTokens ?? 1200,
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
      messages: [{ role: "system", content: system }, ...messages],
    }),
  });
  if (!res.ok) throw new ProviderError(res.status, await res.text());
  const data = await res.json();
  return (data.choices?.[0]?.message?.content ?? "").trim();
}
