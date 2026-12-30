import { describe, it, expect } from "vitest"
import { markdownToUnicode, markdownToHtml, stripMarkdown, toStrikethrough } from "../unicode"
import { getFold, graphemeLength } from "../fold"
import { computePostScore } from "../score"
import { capDrafts, upsertDraft, mergeDrafts, type Draft } from "../drafts"
import { parseLinkedInCsv, analyzeHistory } from "../history"
import { encodeShare, decodeShare } from "../serializer"

describe("unicode", () => {
  it("converts bold, italic, bullets, and arrows", () => {
    const out = markdownToUnicode("**Hook**\n- item one -> done")
    expect(out).toContain("𝐇𝐨𝐨𝐤")
    expect(out).toContain("• item one → done")
  })

  it("does not mangle snake_case identifiers or URLs", () => {
    const input = "Check my_var_name and https://example.com/a_b_c/foo->bar plus _italic_ word"
    const uni = markdownToUnicode(input)
    expect(uni).toContain("my_var_name")
    expect(uni).toContain("https://example.com/a_b_c/foo->bar")
    expect(uni).toContain("𝑖𝑡𝑎𝑙𝑖𝑐")

    const html = markdownToHtml(input)
    expect(html).toContain("my_var_name")
    expect(html).toContain("https://example.com/a_b_c/foo-&gt;bar")
    expect(html).toContain("<em>italic</em>")
  })

  it("escapes raw HTML in markdownToHtml (XSS safety)", () => {
    const html = markdownToHtml("<script>alert(1)</script> **safe**")
    expect(html).not.toContain("<script>")
    expect(html).toContain("&lt;script&gt;")
    expect(html).toContain("<strong>safe</strong>")
  })

  it("strips markdown markers cleanly", () => {
    expect(stripMarkdown("**bold** and *em* and `code`")).toBe("bold and em and code")
  })
})

describe("fold", () => {
  it("counts ZWJ emoji and combining-mark strikethrough as single graphemes", () => {
    expect(graphemeLength("👨‍💻")).toBe(1)
    expect(graphemeLength(toStrikethrough("hello"))).toBe(5)
  })

  it("strips markdown syntax before measuring fold position", () => {
    const plain = "a".repeat(200)
    const bolded = `**${plain}**`
    expect(getFold(bolded, "desktop").isFolded).toBe(getFold(plain, "desktop").isFolded)
  })

  it("detects early fold caused by blank lines on mobile", () => {
    const post = "Line one\n\nLine two\n\nLine three"
    const res = getFold(post, "mobile")
    expect(res.isFolded).toBe(true)
    expect(res.isEarlyFold).toBe(true)
  })
})

describe("score", () => {
  it("warns about screen-reader accessibility when Unicode ratio is high", () => {
    const res = computePostScore("**Every single word in this post is styled in bold Unicode characters so readers struggle to parse it cleanly.**")
    expect(res.unicodePct).toBeGreaterThan(35)
    expect(res.tips.some(t => t.toLowerCase().includes("screen reader"))).toBe(true)
  })

  it("returns 0 for empty input", () => {
    expect(computePostScore("   ").score).toBe(0)
  })
})

describe("drafts", () => {
  it("generates unique IDs even when saving in the same millisecond", () => {
    let list: Draft[] = []
    list = upsertDraft(list, "First unique post")
    list = upsertDraft(list, "Second unique post")
    expect(list[0].id).not.toBe(list[1].id)
  })

  it("preserves scheduled drafts before evicting posted/regular drafts at cap", () => {
    const scheduled: Draft = { id: "sched-1", title: "Launch", content: "Launch post", updatedAt: 100, status: "scheduled", scheduledAt: 999999 }
    const posted: Draft = { id: "post-1", title: "Old", content: "Old post", updatedAt: 200, status: "posted", postedAt: 200 }
    const draft: Draft = { id: "draft-1", title: "Draft", content: "Draft post", updatedAt: 300, status: "draft" }
    const capped = capDrafts([scheduled, posted, draft], 2)
    expect(capped.some(d => d.id === "sched-1")).toBe(true)
    expect(capped.some(d => d.id === "post-1")).toBe(false)
  })

  it("merges local and cloud drafts using newer updatedAt", () => {
    const local: Draft[] = [{ id: "1", title: "Newer", content: "v2", updatedAt: 200 }]
    const cloud: Draft[] = [{ id: "1", title: "Older", content: "v1", updatedAt: 100 }]
    const merged = mergeDrafts(local, cloud)
    expect(merged).toHaveLength(1)
    expect(merged[0].content).toBe("v2")
  })
})

describe("history", () => {
  it("falls back honestly to longest posts when CSV has no engagement metrics", () => {
    const csv = `Date,ShareCommentary\n2026-01-05,"Short"\n2026-01-06,"A much longer thoughtful post about product building, with a comma"`
    const posts = parseLinkedInCsv(csv)
    expect(posts).toHaveLength(2)
    const stats = analyzeHistory(posts)!
    expect(stats.hasEngagement).toBe(false)
    expect(stats.reuseCandidates[0].text).toContain("much longer")
  })

  it("ranks true top performers when engagement columns exist (Shield/analytics CSV)", () => {
    const csv = `Date,Text,Likes,Comments,Impressions\n2026-01-05,"Short viral post",120,40,15000\n2026-01-06,"Very long quiet post with lots of words",2,0,300`
    const posts = parseLinkedInCsv(csv)
    const stats = analyzeHistory(posts)!
    expect(stats.hasEngagement).toBe(true)
    expect(stats.reuseCandidates[0].text).toBe("Short viral post")
    expect(stats.reuseCandidates[0].engagement).toBe(120 + 40 * 3)
  })
})

describe("serializer", () => {
  it("round-trips Unicode, emoji, and extra metadata safely", () => {
    const encoded = encodeShare("Ship calm tools 🚀 — café", { cardTitle: "Calm", cardStyle: "editorial" })
    const decoded = decodeShare(encoded)
    expect(decoded?.content).toBe("Ship calm tools 🚀 — café")
    expect(decoded?.cardTitle).toBe("Calm")
    expect(decoded?.cardStyle).toBe("editorial")
  })
})
