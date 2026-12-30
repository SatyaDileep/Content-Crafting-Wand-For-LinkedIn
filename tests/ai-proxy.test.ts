import { describe, it, expect, beforeEach } from "vitest"
import { resolveServerConfig, checkQuota, resetQuotaBucketsForTest } from "../api/ai"
import { VALID_AI_ACTIONS, buildCustomImprovePrompt } from "../src/lib/prompts"

describe("hosted ai proxy", () => {
  beforeEach(() => {
    resetQuotaBucketsForTest()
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

  it("enforces per-user daily quota cleanly", () => {
    const env = { AI_DAILY_LIMIT: "2", AI_GLOBAL_DAILY_LIMIT: "10" }
    expect(checkQuota("user-a", env)).toEqual({ ok: true, remaining: 1 })
    expect(checkQuota("user-a", env)).toEqual({ ok: true, remaining: 0 })
    expect(checkQuota("user-a", env)).toEqual({ ok: false, remaining: 0, reason: "user" })
    // A different visitor still has their own quota.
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
