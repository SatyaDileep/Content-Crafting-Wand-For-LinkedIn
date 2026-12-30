import { unicodeRatio, markdownToUnicode, stripMarkdown } from "./unicode"

export type PostScore = {
  /** 0–100 heuristic score (local, deterministic — no AI cost). */
  score: number
  /** Flesch–Kincaid grade level estimate (1–14). */
  grade: number
  /** Fraction (0–1) of rendered characters that use styled Unicode symbols. */
  unicodePct: number
  tips: string[]
}

function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "")
  if (!w) return 0
  if (w.length <= 3) return 1
  let groups = 0
  let prevVowel = false
  for (const ch of w) {
    const vowel = "aeiouy".includes(ch)
    if (vowel && !prevVowel) groups++
    prevVowel = vowel
  }
  if (w.endsWith("e") && groups > 1) groups--
  return Math.max(1, groups)
}

const CTA_STARTERS = ["comment", "share", "follow", "tell", "try", "join", "reply", "repost", "dm ", "what", "how", "which", "when", "agree", "saved", "save this"]

/**
 * Local, transparent post score: hook strength, structure, CTA, hashtags,
 * readability and Unicode accessibility/search penalty. Same input always gives the same output.
 */
export function computePostScore(content: string): PostScore {
  const text = stripMarkdown(content).trim()
  const tips: string[] = []
  if (!text) return { score: 0, grade: 0, unicodePct: 0, tips: ["Write something first — the score appears as you type."] }

  const words = text.split(/\s+/).filter(Boolean)
  const sentences = Math.max(1, (text.match(/[.!?]+/g) || []).length)
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0)
  const gradeRaw = 0.39 * (words.length / sentences) + 11.8 * (syllables / Math.max(1, words.length)) - 15.59
  const grade = Math.max(1, Math.min(14, Math.round(gradeRaw)))

  /* Hook (30): first non-empty line should fit before the fold and earn the click. */
  const firstLine = text.split("\n").map(l => l.trim()).find(l => l.length > 0) || ""
  let hook = 30
  if (firstLine.length > 210) hook -= 18
  else if (firstLine.length > 140) hook -= 10
  else if (firstLine.length > 110) hook -= 4
  if (!/\?/.test(firstLine) && !/\d/.test(firstLine) && !/^(how|why|what|the|i|my|stop|never|always)\b/i.test(firstLine)) hook -= 6
  if (firstLine.length < 20) hook -= 6
  if (hook < 22) tips.push("Hook: tighten the first line to ~110 chars — curiosity, a number, or a question earns the click past the fold.")

  /* Structure (25): short paragraphs, scannable lines, no walls of text. */
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim())
  const longestPara = paragraphs.reduce((m, p) => Math.max(m, p.length), 0)
  const lines = text.split("\n").filter(l => l.trim())
  let structure = 25
  if (longestPara > 600) { structure -= 12; tips.push("Structure: break the longest paragraph into 1–2 sentence lines — walls of text get skipped.") }
  else if (longestPara > 380) structure -= 6
  if (lines.length < 3) { structure -= 6; tips.push("Structure: add line breaks — one idea per line scans far better on mobile.") }
  if (!/^\s*[•\-*]\s/m.test(text) && words.length > 60) { structure -= 4; tips.push("Structure: a few bullet takeaways make the value scannable at a glance.") }

  /* CTA (15): end with a question or a clear ask. */
  const lower = text.toLowerCase()
  const lastLines = lines.slice(-3).join(" ").toLowerCase()
  let cta = 6
  if (text.trim().endsWith("?") || lastLines.includes("?")) cta += 6
  if (CTA_STARTERS.some(s => lower.includes(s))) cta += 3
  cta = Math.min(15, cta)
  if (cta < 12) tips.push("Ending: finish with a specific question or call to action — replies are reach.")

  /* Hashtags (10): 3–5 is the sweet spot. */
  const tags = (text.match(/#\w+/g) || []).length
  let tagScore = 0
  if (tags >= 3 && tags <= 5) tagScore = 10
  else if (tags >= 1 && tags <= 2) { tagScore = 6; tips.push("Hashtags: aim for 3–5 focused tags on the last line.") }
  else if (tags > 5) { tagScore = 4; tips.push("Hashtags: trim to 3–5 — more reads as spam and dilutes reach.") }
  else tips.push("Hashtags: add 3–5 specific tags on the last line.")

  /* Readability (15): grade ≤8 reads effortless for most audiences. */
  let read = 15
  if (grade > 11) { read = 3; tips.push("Readability: long, complex sentences — shorten them and swap jargon for plain words.") }
  else if (grade > 9) read = 7
  else if (grade > 7) read = 11

  let score = hook + structure + cta + tagScore + read

  /* Unicode penalty: styled math symbols break screen readers and hurt search indexing. */
  const ratio = unicodeRatio(markdownToUnicode(content))
  const unicodePct = Math.round(ratio * 100)
  if (ratio > 0.35) { score -= 10; tips.push("Accessibility: over a third uses styled Unicode symbols — screen readers read them awkwardly and search misses them.") }
  else if (ratio > 0.2) { score -= 5; tips.push("Accessibility: keep styled Unicode on short hooks so screen readers and search stay clean.") }

  return { score: Math.max(0, Math.min(100, Math.round(score))), grade, unicodePct, tips: tips.slice(0, 4) }
}
