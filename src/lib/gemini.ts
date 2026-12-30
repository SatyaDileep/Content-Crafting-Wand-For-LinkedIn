import {
  DEFAULT_ANTHROPIC_MODEL,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GROQ_MODEL,
  DEFAULT_MODELS,
  DEFAULT_OPENAI_BASE,
  GEMINI_MODELS,
  GROQ_MODELS,
  PROMPTS,
  PROVIDER_KEY_URLS,
  PROVIDER_LABELS,
  RETIRED_ANTHROPIC_MODELS,
  buildCustomImprovePrompt,
  type AIAction,
  type AIProviderType,
  type GeminiAction,
} from "./prompts"

export {
  DEFAULT_ANTHROPIC_MODEL,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GROQ_MODEL,
  DEFAULT_MODELS,
  DEFAULT_OPENAI_BASE,
  GEMINI_MODELS,
  GROQ_MODELS,
  PROVIDER_KEY_URLS,
  PROVIDER_LABELS,
  RETIRED_ANTHROPIC_MODELS,
  buildCustomImprovePrompt,
  type AIAction,
  type AIProviderType,
  type GeminiAction,
}

function friendlyError(label: string, status: number, body: any): Error {
  const raw = (body && typeof body === "object" ? (body?.error?.message || body?.message || "") : String(body || "")).toString().trim()
  let hint = ""
  if (status === 401 || status === 403) hint = " — check your API key in Settings (✨ button)."
  else if (status === 404) hint = " — that model was not found. Pick another model in Settings."
  else if (status === 429) hint = " — rate limit hit. Wait a moment and try again."
  else if (status >= 500) hint = " — the provider may be having a hiccup. Try again shortly."
  const detail = raw ? raw.slice(0, 300) : "request failed"
  return new Error(`${label} (${status}): ${detail}${hint}`)
}

async function readErrorBody(res: Response): Promise<any> {
  try { return await res.json() } catch { try { return await res.text() } catch { return "" } }
}

async function generateWithGemini(prompt: string, apiKey: string, model: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7, maxOutputTokens: 1800 } }),
  })
  if (!res.ok) throw friendlyError("Gemini", res.status, await readErrorBody(res))
  const data = await res.json()
  const out = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!out) throw new Error("Empty response from Gemini")
  return out.trim()
}

async function generateWithAnthropic(prompt: string, apiKey: string, model: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({ model: model || DEFAULT_ANTHROPIC_MODEL, max_tokens: 1800, messages: [{ role: "user", content: prompt }] }),
  })
  if (!res.ok) throw friendlyError("Anthropic", res.status, await readErrorBody(res))
  const data = await res.json()
  const out = data?.content?.[0]?.text
  if (!out) throw new Error("Empty response from Anthropic")
  return out.trim()
}

async function generateWithOpenAI(prompt: string, apiKey: string, model: string, baseUrl: string, label = "Provider"): Promise<string> {
  const url = `${baseUrl.replace(/\/+$/, "")}/chat/completions`
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 1800,
    }),
  })
  if (!res.ok) throw friendlyError(label, res.status, await readErrorBody(res))
  const data = await res.json()
  const out = data?.choices?.[0]?.message?.content
  if (!out) throw new Error("Empty response from model")
  return out.trim()
}

export type AIResult = { text: string; source: AIProviderType; hosted?: boolean; remaining?: number }

export type AISettings = {
  provider: AIProviderType
  apiKey: string
  model: string
  baseUrl?: string
}

export type HostedAiStatus = {
  enabled: boolean
  provider?: AIProviderType
  model?: string
  limitPerDay?: number
  requiresAuth?: boolean
}

/** Check if the deployment ships a server-side hosted AI key (returns no secrets). */
export async function fetchHostedAiStatus(): Promise<HostedAiStatus> {
  try {
    const res = await fetch("/api/ai", { method: "GET" })
    if (!res.ok) return { enabled: false }
    const ct = res.headers.get("content-type") || ""
    if (!ct.includes("application/json")) return { enabled: false }
    const data = await res.json()
    if (!data?.enabled) return { enabled: false }
    return {
      enabled: true,
      provider: data.provider as AIProviderType,
      model: typeof data.model === "string" ? data.model : undefined,
      limitPerDay: typeof data.limitPerDay === "number" ? data.limitPerDay : undefined,
      requiresAuth: !!data.requiresAuth,
    }
  } catch {
    return { enabled: false }
  }
}

/** Calls the server-side hosted AI proxy (rate-limited, strict action allowlist). */
export async function callHostedAI(
  action: AIAction,
  text: string,
  opts?: { instruction?: string; accessToken?: string | null },
): Promise<AIResult> {
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (opts?.accessToken) headers.Authorization = `Bearer ${opts.accessToken}`
  const res = await fetch("/api/ai", {
    method: "POST",
    headers,
    body: JSON.stringify({ action, text, instruction: opts?.instruction }),
  })
  const body = await readErrorBody(res)
  if (!res.ok) {
    const msg = (body && typeof body === "object" ? body?.error : String(body || "")) || `Hosted AI error (${res.status})`
    throw new Error(msg)
  }
  return {
    text: String(body.text || "").trim(),
    source: body.source as AIProviderType,
    hosted: true,
    remaining: typeof body.remaining === "number" ? body.remaining : undefined,
  }
}

/**
 * Smart dispatcher: uses the user's own API key directly (browser → provider) when present,
 * otherwise falls back to the deployment's free hosted `/api/ai` proxy if enabled.
 */
export async function callAI(
  action: AIAction,
  text: string,
  settings: AISettings,
  opts?: { hostedEnabled?: boolean; instruction?: string; accessToken?: string | null },
): Promise<AIResult> {
  if (settings.apiKey) {
    const prompt = action === "improve" && opts?.instruction?.trim()
      ? buildCustomImprovePrompt(text, opts.instruction)
      : PROMPTS[action](text)
    return callAIWithPrompt(prompt, settings)
  }
  if (opts?.hostedEnabled) {
    return callHostedAI(action, text, { instruction: opts.instruction, accessToken: opts.accessToken })
  }
  throw new Error("Add your API key in Settings (or use all formatting, preview, card, and draft features with no key).")
}

export async function callAIWithPrompt(prompt: string, settings: AISettings): Promise<AIResult> {
  if (!settings.apiKey) throw new Error("Add your AI API key in Settings. Your key stays in this browser and goes straight to the provider.")
  if (settings.provider === "gemini") {
    const out = await generateWithGemini(prompt, settings.apiKey, settings.model || DEFAULT_GEMINI_MODEL)
    return { text: out, source: "gemini" }
  }
  if (settings.provider === "anthropic") {
    const out = await generateWithAnthropic(prompt, settings.apiKey, settings.model)
    return { text: out, source: "anthropic" }
  }
  if (settings.provider === "openrouter") {
    const base = settings.baseUrl || "https://openrouter.ai/api/v1"
    const model = settings.model || "meta-llama/llama-3.3-70b-instruct"
    const out = await generateWithOpenAI(prompt, settings.apiKey, model, base, "OpenRouter")
    return { text: out, source: "openrouter" }
  }
  const base = settings.provider === "groq"
    ? "https://api.groq.com/openai/v1"
    : (settings.baseUrl || DEFAULT_OPENAI_BASE)
  const model = settings.model || (settings.provider === "groq" ? DEFAULT_GROQ_MODEL : "")
  if (!model) throw new Error("Specify a model name for this provider.")
  const out = await generateWithOpenAI(prompt, settings.apiKey, model, base, PROVIDER_LABELS[settings.provider])
  return { text: out, source: settings.provider }
}
