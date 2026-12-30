import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { resolveServerConfig, resolveSupabaseServerConfig, verifySupabaseJwt, checkQuota, resetQuotaBucketsForTest } from "../api/ai"
import { VALID_AI_ACTIONS, buildCustomImprovePrompt } from "../src/lib/prompts"

describe("hosted ai proxy", () => {
  beforeEach(() => {
    resetQuotaBucketsForTest()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("returns null when no server API key is configured", () => {
    expect(resolveServerConfig({})).toBeNull()
  })

  it("picks configured server provider and respects AI_PROVIDER override", () => {
    const cfg = resolveServerConfig({
      GEMINI_API_KEY: "gem-test",
      GROQ_API_KEY: "groq-test",
      AI_PROVIDER: "groq",
    })
    expect(cfg?.provider).toBe("groq")
    expect(cfg?.apiKey).toBe("groq-test")
  })

  it("detects Supabase server config from either server or VITE_ env vars", () => {
    expect(resolveSupabaseServerConfig({})).toBeNull()
    const cfg = resolveSupabaseServerConfig({
      VITE_SUPABASE_URL: "https://demo.supabase.co/",
      VITE_SUPABASE_ANON_KEY: "anon-key",
      SUPABASE_SERVICE_ROLE_KEY: "svc-key",
    })
    expect(cfg).toEqual({
      url: "https://demo.supabase.co",
      anonKey: "anon-key",
      serviceRoleKey: "svc-key",
    })
  })

  it("verifies Supabase JWT and rejects missing/invalid tokens", async () => {
    const sb = { url: "https://demo.supabase.co", anonKey: "anon-key" }
    expect(await verifySupabaseJwt(undefined, sb)).toBeNull()
    expect(await verifySupabaseJwt("Basic abc", sb)).toBeNull()

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ id: "user-123" }), { status: 200 })),
    )
    expect(await verifySupabaseJwt("Bearer valid-jwt", sb)).toBe("user-123")
  })

  it("enforces per-user daily quota cleanly", () => {
    const env = { AI_DAILY_LIMIT: "2", AI_GLOBAL_DAILY_LIMIT: "10" }
    expect(checkQuota("user-a", env)).toEqual({ ok: true, remaining: 1 })
    expect(checkQuota("user-a", env)).toEqual({ ok: true, remaining: 0 })
    expect(checkQuota("user-a", env)).toEqual({ ok: false, remaining: 0, reason: "user" })
    expect(checkQuota("user-b", env)).toEqual({ ok: true, remaining: 1 })
  })

  it("enforces global daily cap to protect hosted API spend", () => {
    const env = { AI_DAILY_LIMIT: "5", AI_GLOBAL_DAILY_LIMIT: "5" }
    for (let i = 0; i < 5; i++) {
      expect(checkQuota(`user-${i}`, env).ok).toBe(true)
    }
    expect(checkQuota("user-new", env)).toEqual({ ok: false, remaining: 0, reason: "global" })
  })

  it("caps custom improve instructions and exposes strict action allowlist", () => {
    expect(VALID_AI_ACTIONS).toContain("hook")
    expect(VALID_AI_ACTIONS).toContain("ending")
    expect(VALID_AI_ACTIONS).not.toContain("arbitrary")
    const prompt = buildCustomImprovePrompt("hello", "x".repeat(500))
    expect(prompt.length).toBeLessThan(650)
  })
})
