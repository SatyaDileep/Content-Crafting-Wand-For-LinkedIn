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

type SupabaseServerConfig = {
  url: string
  anonKey: string
  serviceRoleKey?: string
}

// In-memory daily quota fallback (used when SUPABASE_SERVICE_ROLE_KEY is not configured).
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

export function resolveSupabaseServerConfig(env: NodeJS.ProcessEnv = process.env): SupabaseServerConfig | null {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").trim().replace(/\/+$/, "")
  const anonKey = (env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || "").trim()
  if (!url || !anonKey) return null
  const serviceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || "").trim() || undefined
  return { url, anonKey, serviceRoleKey }
}

export function getLimits(env: NodeJS.ProcessEnv = process.env) {
  const perUser = Math.max(1, Number(env.AI_DAILY_LIMIT || 20) || 20)
  const globalCap = Math.max(perUser, Number(env.AI_GLOBAL_DAILY_LIMIT || 500) || 500)
  return { perUser, globalCap }
}

function isAllowedOrigin(req: any, env: NodeJS.ProcessEnv = process.env): boolean {
  const origin = req.headers?.origin as string | undefined
  if (!origin) return true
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

export async function verifySupabaseJwt(
  authHeader: string | undefined,
  sb: SupabaseServerConfig,
): Promise<string | null> {
  if (!authHeader) return null
  const match = authHeader.match(/^Bearer\s+(.+)$/i)
  const token = match?.[1]?.trim()
  if (!token) return null
  try {
    const res = await fetch(`${sb.url}/auth/v1/user`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: sb.anonKey,
      },
    })
    if (!res.ok) return null
    const data: any = await res.json()
    return typeof data?.id === "string" && data.id ? data.id : null
  } catch {
    return null
  }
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

async function consumePersistentQuota(
  userId: string,
  sb: SupabaseServerConfig,
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ ok: boolean; remaining: number; reason?: "user" | "global" } | null> {
  if (!sb.serviceRoleKey) return null
  const { perUser, globalCap } = getLimits(env)
  try {
    const res = await fetch(`${sb.url}/rest/v1/rpc/consume_ai_quota`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: sb.serviceRoleKey,
        ...(sb.serviceRoleKey.startsWith("eyJ") ? { Authorization: `Bearer ${sb.serviceRoleKey}` } : {}),
      },
      body: JSON.stringify({
        p_user_id: userId,
        p_daily_limit: perUser,
        p_global_limit: globalCap,
      }),
    })
    if (!res.ok) return null
    const rows: any = await res.json()
    const row = Array.isArray(rows) ? rows[0] : rows
    if (!row || typeof row.allowed !== "boolean") return null
    return {
      ok: row.allowed,
      remaining: typeof row.remaining === "number" ? row.remaining : 0,
      reason: row.reason === "global" || row.reason === "user" ? row.reason : undefined,
    }
  } catch {
    return null
  }
}

export function resetQuotaBucketsForTest() {
  bucketDay.key = ""
  bucketDay.global = 0
  bucketDay.clients.clear()
}

async function readUpstreamError(res: Response, apiKey: string): Promise<string> {
  try {
    const raw = await res.text()
    let detail = raw
    try {
      const parsed = JSON.parse(raw)
      detail = parsed?.error?.message || parsed?.message || raw
    } catch {}
    const sanitized = apiKey ? String(detail).split(apiKey).join("[redacted]") : String(detail)
    return sanitized.replace(/\s+/g, " ").trim().slice(0, 220)
  } catch {
    return ""
  }
}

async function runProvider(cfg: ServerProviderConfig, prompt: string): Promise<string> {
  if (cfg.provider === "gemini") {
    const primary = cfg.model || DEFAULT_GEMINI_MODEL
    const candidates = [primary, "gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"]
      .filter((m, i, arr) => arr.indexOf(m) === i)
    let lastError: Error | null = null
    for (let i = 0; i < candidates.length; i++) {
      const model = candidates[i]
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cfg.apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          // Gemini 3+ removed deprecated sampling parameters (temperature, top_p, top_k, candidate_count).
          generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
        }),
      })
      if (!res.ok) {
        const detail = await readUpstreamError(res, cfg.apiKey)
        lastError = new Error(detail ? `Upstream AI error (${res.status}): ${detail}` : `Upstream AI error (${res.status})`)
        if (res.status === 503 && i < candidates.length - 1) continue
        throw lastError
      }
      const data: any = await res.json()
      const out = data?.candidates?.[0]?.content?.parts?.[0]?.text
      if (!out) throw new Error("Empty response from AI provider")
      return String(out).trim()
    }
    throw lastError || new Error("Upstream AI error (503)")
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
    if (!res.ok) {
      const detail = await readUpstreamError(res, cfg.apiKey)
      throw new Error(detail ? `Upstream AI error (${res.status}): ${detail}` : `Upstream AI error (${res.status})`)
    }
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
  if (!res.ok) {
    const detail = await readUpstreamError(res, cfg.apiKey)
    throw new Error(detail ? `Upstream AI error (${res.status}): ${detail}` : `Upstream AI error (${res.status})`)
  }
  const data: any = await res.json()
  const out = data?.choices?.[0]?.message?.content
  if (!out) throw new Error("Empty response from AI provider")
  return String(out).trim()
}

export default async function handler(req: any, res: any) {
  const cfg = resolveServerConfig()
  const sb = resolveSupabaseServerConfig()
  const { perUser } = getLimits()
  const requiresAuth = !!sb

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "public, max-age=60")
    if (!cfg) return res.status(200).json({ enabled: false })
    return res.status(200).json({
      enabled: true,
      provider: cfg.provider,
      model: cfg.model,
      limitPerDay: perUser,
      requiresAuth,
    })
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" })
  if (!cfg) {
    return res.status(503).json({
      error: "Hosted AI is not configured on this instance. Add your own API key in Settings, or use all non-AI features for free.",
    })
  }
  if (!isAllowedOrigin(req)) return res.status(403).json({ error: "Origin not allowed" })

  try {
    let verifiedUserId: string | null = null
    if (sb) {
      verifiedUserId = await verifySupabaseJwt(req.headers?.authorization as string | undefined, sb)
      if (!verifiedUserId) {
        return res.status(401).json({
          error: "Sign in with Google to use free hosted AI, or add your own API key in Settings.",
        })
      }
    }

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

    const quota =
      (sb && verifiedUserId ? await consumePersistentQuota(verifiedUserId, sb) : null) ??
      checkQuota(verifiedUserId ? `u:${verifiedUserId}` : hashClientId(req))

    res.setHeader("X-RateLimit-Remaining", String(quota.remaining))
    if (!quota.ok) {
      const msg = quota.reason === "global"
        ? "Today's free hosted AI pool is full. Add your own API key in Settings to keep going, or try again tomorrow."
        : `You've used all ${perUser} free hosted AI requests for today. Add your own API key in Settings for unlimited use.`
      console.log(JSON.stringify({ t: "ai_proxy", action, provider: cfg.provider, status: 429, reason: quota.reason, auth: !!verifiedUserId, ts: Date.now() }))
      return res.status(429).json({ error: msg })
    }

    const prompt =
      action === "improve" && instruction.trim()
        ? buildCustomImprovePrompt(text, instruction)
        : PROMPTS[action as AIAction](text)

    const out = await runProvider(cfg, prompt)
    // Anonymous usage event only — never log prompt text, output text, email, IP, or keys.
    console.log(JSON.stringify({ t: "ai_proxy", action, provider: cfg.provider, status: 200, auth: !!verifiedUserId, ts: Date.now() }))
    return res.status(200).json({ text: out, source: cfg.provider, remaining: quota.remaining })
  } catch (e: any) {
    console.log(JSON.stringify({ t: "ai_proxy", status: 500, provider: cfg.provider, model: cfg.model, err: String(e?.message || "").slice(0, 220), ts: Date.now() }))
    return res.status(502).json({ error: e?.message || "Hosted AI request failed. Try again or add your own key in Settings." })
  }
}
