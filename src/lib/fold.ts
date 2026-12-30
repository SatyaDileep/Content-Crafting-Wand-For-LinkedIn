import { stripMarkdown } from "./unicode"

export type ViewportId = "desktop" | "mobile"

export type FoldConfig = { chars: number; maxLines: number; charsPerLine: number }

export const FOLD_CONFIGS: Record<ViewportId, FoldConfig> = {
  desktop: { chars: 210, maxLines: 3, charsPerLine: 70 },
  mobile: { chars: 140, maxLines: 2, charsPerLine: 48 },
}

export type FoldResult = {
  foldAt: number
  visible: string
  hidden: string
  isFolded: boolean
  isEarlyFold: boolean
  reason: "chars" | "lines" | "none"
  linesUsed: number
  charsUsed: number
}

const segmenter =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null

export function toGraphemes(s: string): string[] {
  if (!s) return []
  if (segmenter) {
    const out: string[] = []
    for (const part of segmenter.segment(s)) out.push(part.segment)
    return out
  }
  return [...s]
}

export function graphemeLength(s: string): number {
  return toGraphemes(s).length
}

function countLogicalLines(text: string, charsPerLine: number): number {
  if (!text) return 0
  const rawLines = text.split("\n")
  let count = 0
  for (const line of rawLines) {
    if (line === "") { count += 1; continue }
    const len = graphemeLength(line)
    if (len === 0) { count += 1; continue }
    count += Math.max(1, Math.ceil(len / charsPerLine))
  }
  return count
}

function foldAtForLines(text: string, maxLines: number, charsPerLine: number): number {
  const graphemes = toGraphemes(text)
  if (graphemes.length === 0) return 0
  let counted = 0
  let idx = 0
  const raw = text.split("\n")
  let gPos = 0
  for (let li = 0; li < raw.length; li++) {
    const line = raw[li]
    const isEmpty = line === ""
    const need = isEmpty ? 1 : Math.max(1, Math.ceil(graphemeLength(line) / charsPerLine))
    if (counted + need > maxLines) {
      const remaining = maxLines - counted
      if (remaining <= 0) return gPos
      if (isEmpty) return gPos
      const allowedChars = remaining * charsPerLine
      return gPos + allowedChars
    }
    counted += need
    gPos += graphemeLength(line) + (li < raw.length - 1 ? 1 : 0)
    idx = gPos
    if (counted >= maxLines) return idx
  }
  return graphemes.length
}

/**
 * Compute where LinkedIn folds the post (`…see more`).
 * Measures rendered plain text (after stripping Markdown syntax) using real grapheme clusters
 * so `**bold**`, ZWJ emojis, and combining-mark strikethrough don't skew the cut point.
 */
export function getFold(text: string, viewport: ViewportId): FoldResult {
  const cfg = FOLD_CONFIGS[viewport]
  const rendered = stripMarkdown(text)
  const graphemes = toGraphemes(rendered)
  const gLen = graphemes.length
  if (gLen === 0) {
    return { foldAt: 0, visible: "", hidden: "", isFolded: false, isEarlyFold: false, reason: "none", linesUsed: 0, charsUsed: 0 }
  }
  const charFoldAt = Math.min(cfg.chars, gLen)
  const lineFoldAt = foldAtForLines(rendered, cfg.maxLines, cfg.charsPerLine)
  const foldAt = Math.min(charFoldAt, lineFoldAt)
  const isFolded = gLen > foldAt || countLogicalLines(rendered, cfg.charsPerLine) > cfg.maxLines
  let reason: FoldResult["reason"] = "none"
  if (isFolded) reason = lineFoldAt < charFoldAt ? "lines" : "chars"
  const visible = graphemes.slice(0, foldAt).join("")
  const hidden = graphemes.slice(foldAt).join("")
  const linesUsed = countLogicalLines(visible, cfg.charsPerLine)
  const isEarlyFold = reason === "lines" && gLen <= cfg.chars
  return { foldAt, visible, hidden, isFolded, isEarlyFold, reason, linesUsed, charsUsed: graphemeLength(visible) }
}

export function snapToWordBoundary(text: string, foldAt: number): number {
  const g = toGraphemes(text)
  if (foldAt <= 0 || foldAt >= g.length) return foldAt
  if (g[foldAt] === " " || g[foldAt] === "\n") return foldAt
  let i = foldAt
  while (i > 0 && g[i - 1] !== " " && g[i - 1] !== "\n" && foldAt - i < 20) i--
  if (i > 0 && g[i - 1] === " ") return i
  return foldAt
}

const MARKDOWN_TOKENS = ["***", "**", "~~", "__", "*", "`"]

/**
 * Slice the original Markdown string so its visible rendered length matches `maxGraphemes`,
 * keeping `**bold**` / `*italic*` styling intact inside the collapsed feed preview.
 */
export function sliceMarkdownByRendered(markdown: string, maxGraphemes: number): string {
  if (!markdown || maxGraphemes <= 0) return ""
  const openStack: string[] = []
  let out = ""
  let count = 0
  let i = 0
  while (i < markdown.length && count < maxGraphemes) {
    let matchedToken = ""
    for (const tok of MARKDOWN_TOKENS) {
      if (markdown.startsWith(tok, i)) {
        // Avoid treating underscores inside snake_case words as italic delimiters.
        if (tok === "_") break
        matchedToken = tok
        break
      }
    }
    if (matchedToken) {
      // Only treat single * as delimiter when not surrounded by spaces on both sides.
      out += matchedToken
      i += matchedToken.length
      if (openStack[openStack.length - 1] === matchedToken) openStack.pop()
      else openStack.push(matchedToken)
      continue
    }
    const rest = markdown.slice(i)
    const g = toGraphemes(rest)[0] || markdown[i]
    out += g
    i += g.length
    count += 1
  }
  out = out.trimEnd()
  for (let k = openStack.length - 1; k >= 0; k--) out += openStack[k]
  return out
}
