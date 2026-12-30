const BOLD_OFFSET_UPPER = 0x1D400 - 0x41
const BOLD_OFFSET_LOWER = 0x1D41A - 0x61
const ITALIC_OFFSET_UPPER = 0x1D434 - 0x41
const ITALIC_OFFSET_LOWER = 0x1D44E - 0x61
const MONO_OFFSET_UPPER = 0x1D670 - 0x41
const MONO_OFFSET_LOWER = 0x1D68A - 0x61
const BOLD_ITALIC_OFFSET_UPPER = 0x1D63C - 0x41
const BOLD_ITALIC_OFFSET_LOWER = 0x1D656 - 0x61

function mapChar(c: string, upperOff: number, lowerOff: number) {
  const code = c.charCodeAt(0)
  if (code >= 0x41 && code <= 0x5a) return String.fromCodePoint(code + upperOff)
  if (code >= 0x61 && code <= 0x7a) return String.fromCodePoint(code + lowerOff)
  if (code >= 0x30 && code <= 0x39) {
    if (upperOff === MONO_OFFSET_UPPER) return String.fromCodePoint(0x1D7F6 + (code - 0x30))
    if (upperOff === BOLD_OFFSET_UPPER) return String.fromCodePoint(0x1D7CE + (code - 0x30))
    return c
  }
  return c
}
export const toBold = (s: string) => [...s].map(c => mapChar(c, BOLD_OFFSET_UPPER, BOLD_OFFSET_LOWER)).join("")
export const toItalic = (s: string) => [...s].map(c => mapChar(c, ITALIC_OFFSET_UPPER, ITALIC_OFFSET_LOWER)).join("")
export const toBoldItalic = (s: string) => [...s].map(c => mapChar(c, BOLD_ITALIC_OFFSET_UPPER, BOLD_ITALIC_OFFSET_LOWER)).join("")
export const toMonospace = (s: string) => [...s].map(c => mapChar(c, MONO_OFFSET_UPPER, MONO_OFFSET_LOWER)).join("")
export const toStrikethrough = (s: string) => [...s].map(c => c + "\u0336").join("")
export const toUnderline = (s: string) => [...s].map(c => c + "\u0332").join("")

const URL_RE = /https?:\/\/[^\s<>()]+/g

function withMaskedTokens(
  input: string,
  maskCode: boolean,
  transform: (masked: string, tokens: string[]) => string,
): string {
  const tokens: string[] = []
  const stash = (match: string) => {
    const idx = tokens.push(match) - 1
    return `\uE000T${idx}\uE001`
  }
  let masked = input.replace(URL_RE, stash)
  if (maskCode) masked = masked.replace(/`([^`\n]+)`/g, stash)
  const transformed = transform(masked, tokens)
  return transformed.replace(/\uE000T(\d+)\uE001/g, (_, idx) => tokens[Number(idx)] ?? "")
}

export function stripMarkdown(input: string): string {
  return input
    .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, "$1")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/(?<![\w\\])_(?!_)(.+?)(?<!_)_(?![\w])/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/^(\s*)[-*] /gm, "$1• ")
}

export function markdownToUnicode(input: string): string {
  return withMaskedTokens(input, false, (masked) => {
    let out = masked
    // Convert inline code spans before other emphasis so code contents stay clean.
    const codeTokens: string[] = []
    out = out.replace(/`([^`\n]+)`/g, (_, p1) => {
      const idx = codeTokens.push(toMonospace(p1)) - 1
      return `\uE002C${idx}\uE003`
    })
    out = out.replace(/\*\*\*(.+?)\*\*\*/g, (_, p1) => toBoldItalic(p1))
    out = out.replace(/\*\*(.+?)\*\*/g, (_, p1) => toBold(p1))
    out = out.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, (_, p1) => toItalic(p1))
    out = out.replace(/~~(.+?)~~/g, (_, p1) => toStrikethrough(p1))
    out = out.replace(/__(.+?)__/g, (_, p1) => toUnderline(p1))
    out = out.replace(/(?<![\w\\])_(?!_)(.+?)(?<!_)_(?![\w])/g, (_, p1) => toItalic(p1))
    out = out.replace(/^(\s*)[-*] /gm, "$1• ")
    out = out.replace(/(?<!\S)->(?!\S)|->/g, "→").replace(/(?<!\S)=>(?!\S)|=>/g, "➔")
    out = out.replace(/\uE002C(\d+)\uE003/g, (_, idx) => codeTokens[Number(idx)] ?? "")
    return out
  })
}

export function markdownToHtml(input: string): string {
  if (!input) return ""
  const lines = input.split("\n")
  const htmlLines: string[] = []
  let inUl = false
  let inOl = false
  function closeLists() {
    if (inUl) { htmlLines.push("</ul>"); inUl = false }
    if (inOl) { htmlLines.push("</ol>"); inOl = false }
  }
  function escapeHtml(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  }
  function inlineFormat(s: string): string {
    return withMaskedTokens(s, true, (masked, tokens) => {
      let r = escapeHtml(masked)
      r = r.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
      r = r.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      r = r.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, "<em>$1</em>")
      r = r.replace(/~~(.+?)~~/g, "<s>$1</s>")
      r = r.replace(/__(.+?)__/g, "<u>$1</u>")
      r = r.replace(/(?<![\w\\])_(?!_)(.+?)(?<!_)_(?![\w])/g, "<em>$1</em>")
      return r.replace(/\uE000T(\d+)\uE001/g, (_, idx) => {
        const raw = tokens[Number(idx)] ?? ""
        if (raw.startsWith("`") && raw.endsWith("`")) {
          return `<code>${escapeHtml(raw.slice(1, -1))}</code>`
        }
        return escapeHtml(raw)
      })
    })
  }
  for (const line of lines) {
    const ulMatch = line.match(/^(\s*)[-*] (.*)/)
    const olMatch = line.match(/^(\s*)\d+\. (.*)/)
    if (ulMatch) {
      if (!inUl) { closeLists(); htmlLines.push("<ul>"); inUl = true }
      htmlLines.push(`<li>${inlineFormat(ulMatch[2])}</li>`)
    } else if (olMatch) {
      if (!inOl) { closeLists(); htmlLines.push("<ol>"); inOl = true }
      htmlLines.push(`<li>${inlineFormat(olMatch[2])}</li>`)
    } else {
      closeLists()
      if (line.trim() === "") htmlLines.push("<br/>")
      else htmlLines.push(`<p>${inlineFormat(line)}</p>`)
    }
  }
  closeLists()
  return htmlLines.join("\n")
}

export function applyMarkdown(text: string, start: number, end: number, wrap: string) {
  if (start === end) return { text, start: start + wrap.length, end: start + wrap.length }
  const before = text.slice(0, start)
  const sel = text.slice(start, end)
  const after = text.slice(end)
  const wrapped = `${wrap}${sel}${wrap}`
  return { text: before + wrapped + after, start, end: start + wrapped.length }
}

export function unicodeRatio(text: string): number {
  if (!text) return 0
  const total = [...text].length
  let uni = 0
  for (const ch of [...text]) {
    const cp = ch.codePointAt(0) || 0
    if ((cp >= 0x1D400 && cp <= 0x1D7FF) || cp === 0x0336 || cp === 0x0332) uni++
  }
  return total ? uni / total : 0
}
