import { createHash } from "node:crypto"
import {
  DEFAULT_ANTHROPIC_MODEL,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GROQ_MODEL,
  DEFAULT_MODELS,
  DEFAULT_OPENAI_BASE,
  PROMPTS,
  VALID_AI_ACTIONS,
  buildCustomImprovePrompt,
  type AIAction,
  type AIProviderType,
} from "../src/lib/prompts.js"

const MAX_TEXT_CHARS = 4000
const MAX_INSTRUCTION_CHARS = 240
const MAX_OUTPUT_TOKENS = 1800

type ServerProviderConfig = {
  provider: AIProviderType
  apiKey: string
  model: string
  baseUrl?: string
}

// In-memory daily quota buckets (hashed IP only — raw IPs are never stored or logged).
const bucketDay = { key: "", global: 0, clients: new Map<string, number>() }

function currentDay(): string {
  return new Date().toISOString().slice(0, 10)
}

function resetIfNewDay() {
  const today = currentDay()
  if (bucketDay.key !== today) {
    bucketDay.key = today
    bucketDay.global = 0
    bucketDay.clients.clear()
  }
}

export function resolveServerConfig(env: NodeJS.ProcessEnv = process.env): ServerProviderConfig | null {
  const preferred = env.AI_PROVIDER as AIProviderType | undefined
  const byEnv: { provider: AIProviderType; key?: string }[] = [
    { provider: "gemini", key: env.GEMINI_API_KEY },
    { provider: "groq", key: env.GROQ_API_KEY },
    { provider: "anthropic", key: env.ANTHROPIC_API_KEY },
    { provider: "openrouter", key: env.OPENROUTER_API_KEY },
    { provider: "openai", key: env.OPENAI_API_KEY },
  ]
  const pick =
    (preferred ? byEnv.find(x => x.provider === preferred && x.key) : undefined) ||
    byEnv.find(x => !!x.key)
  if (!pick?.key) return null
  return {
    provider: pick.provider,
    apiKey: pick.key.trim(),
    model: env.AI_MODEL?.trim() || DEFAULT_MODELS[pick.provider],
    baseUrl: env.AI_BASE_URL?.trim() || undefined,
  }
}

export function getLimits(env: NodeJS.ProcessEnv = process.env) {
  const perUser = Math.max(1, Number(env.AI_DAILY_LIMIT || 20) || 20)
  const globalCap = Math.max(perUser, Number(env.AI_GLOBAL_DAILY_LIMIT || 500) || 500)
  return { perUser, globalCap }
}

function isAllowedOrigin(req: any, env: NodeJS.ProcessEnv = process.env): boolean {
  const origin = req.headers?.origin as string | undefined
  if (!origin) return true // Same-origin non-CORS or server check
  const allowList = (env.AI_ALLOWED_ORIGINS || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean)
  if (allowList.length > 0) return allowList.includes(origin)
  try {
    const parsed = new URL(origin)
    const host = (req.headers?.["x-forwarded-host"] || req.headers?.host || "") as string
    if (host && parsed.host === host) return true
    return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1"
  } catch {
    return false
  }
}

function hashClientId(req: any): string {
  const rawIp = ((req.headers?.["x-forwarded-for"] as string) || req.socket?.remoteAddress || "anon").split(",")[0].trim()
  const salt = process.env.AI_RATE_LIMIT_SALT || currentDay()
  return createHash("sha256").update(`${salt}:${rawIp}`).digest("hex").slice(0, 16)
}

export function checkQuota(clientId: string, env: NodeJS.ProcessEnv = process.env): { ok: boolean; remaining: number; reason?: "user" | "global" } {
  resetIfNewDay()
  const { perUser, globalCap } = getLimits(env)
  if (bucketDay.global >= globalCap) return { ok: false, remaining: 0, reason: "global" }
  const used = bucketDay.clients.get(clientId) ?? 0
  if (used >= perUser) return { ok: false, remaining: 0, reason: "user" }
  bucketDay.global += 1
  bucketDay.clients.set(clientId, used + 1)
  return { ok: true, remaining: Math.max(0, perUser - (used + 1)) }
}

export function resetQuotaBucketsForTest() {
  bucketDay.key = ""
  bucketDay.global = 0
  bucketDay.clients.clear()
}

async function runProvider(cfg: ServerProviderConfig, prompt: string): Promise<string> {
  if (cfg.provider === "gemini") {
    const model = cfg.model || DEFAULT_GEMINI_MODEL
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cfg.apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: MAX_OUTPUT_TOKENS },
      }),
    })
    if (!res.ok) throw new Error(`Upstream AI error (${res.status})`)
    const data: any = await res.json()
    const out = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!out) throw new Error("Empty response from AI provider")
    return String(out).trim()
  }
  if (cfg.provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": cfg.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: cfg.model || DEFAULT_ANTHROPIC_MODEL,
        max_tokens: MAX_OUTPUT_TOKENS,
        messages: [{ role: "user", content: prompt }],
      }),
    })
    if (!res.ok) throw new Error(`Upstream AI error (${res.status})`)
    const data: any = await res.json()
    const out = data?.content?.[0]?.text
    if (!out) throw new Error("Empty response from AI provider")
    return String(out).trim()
  }
  const base =
    cfg.provider === "groq"
      ? "https://api.groq.com/openai/v1"
      : cfg.provider === "openrouter"
        ? (cfg.baseUrl || "https://openrouter.ai/api/v1")
        : (cfg.baseUrl || DEFAULT_OPENAI_BASE)
  const model = cfg.model || (cfg.provider === "groq" ? DEFAULT_GROQ_MODEL : DEFAULT_MODELS[cfg.provider])
  const res = await fetch(`${base.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: MAX_OUTPUT_TOKENS,
    }),
  })
  if (!res.ok) throw new Error(`Upstream AI error (${res.status})`)
  const data: any = await res.json()
  const out = data?.choices?.[0]?.message?.content
  if (!out) throw new Error("Empty response from AI provider")
  return String(out).trim()
}

export default async function handler(req: any, res: any) {
  const cfg = resolveServerConfig()
  const { perUser } = getLimits()

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "public, max-age=60")
    if (!cfg) return res.status(200).json({ enabled: false })
    return res.status(200).json({
      enabled: true,
      provider: cfg.provider,
      model: cfg.model,
      limitPerDay: perUser,
    })
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" })
  if (!cfg) {
    return res.status(503).json({
      error: "Hosted AI is not configured on this instance. Add your own free API key in Settings, or use all non-AI features for free.",
    })
  }
  if (!isAllowedOrigin(req)) return res.status(403).json({ error: "Origin not allowed" })

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {})
    const action = typeof body.action === "string" ? body.action : ""
    const text = typeof body.text === "string" ? body.text : ""
    const instruction = typeof body.instruction === "string" ? body.instruction.slice(0, MAX_INSTRUCTION_CHARS) : ""

    if (!VALID_AI_ACTIONS.includes(action as AIAction)) {
      return res.status(400).json({ error: "Unsupported AI action" })
    }
    if (!text.trim()) return res.status(400).json({ error: "Missing post text" })
    if (text.length > MAX_TEXT_CHARS) {
      return res.status(400).json({ error: `Post text exceeds ${MAX_TEXT_CHARS} characters` })
    }

    const quota = checkQuota(hashClientId(req))
    res.setHeader("X-RateLimit-Remaining", String(quota.remaining))
    if (!quota.ok) {
      const msg = quota.reason === "global"
        ? "Today's free hosted AI pool is full — add your own free API key in Settings to keep going, or try again tomorrow."
        : `You've used all ${perUser} free hosted AI requests for today. Add your own free API key in Settings for unlimited use.`
      console.log(JSON.stringify({ t: "ai_proxy", action, provider: cfg.provider, status: 429, reason: quota.reason, ts: Date.now() }))
      return res.status(429).json({ error: msg })
    }

    const prompt =
      action === "improve" && instruction.trim()
        ? buildCustomImprovePrompt(text, instruction)
        : PROMPTS[action as AIAction](text)

    const out = await runProvider(cfg, prompt)
    // Anonymous usage event only — never log prompt text, output text, IP, or keys.
    console.log(JSON.stringify({ t: "ai_proxy", action, provider: cfg.provider, status: 200, ts: Date.now() }))
    return res.status(200).json({ text: out, source: cfg.provider, remaining: quota.remaining })
  } catch (e: any) {
    console.log(JSON.stringify({ t: "ai_proxy", status: 500, ts: Date.now() }))
    return res.status(502).json({ error: e?.message || "Hosted AI request failed — try again or add your own key in Settings." })
  }
}
