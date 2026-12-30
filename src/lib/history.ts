export type HistoryPost = { date: number; text: string }

export type HistoryStats = {
  total: number
  /** Posts per weekday, Sun..Sat (local time of the post). */
  byWeekday: number[]
  /** Posts per hour of day, 0..23 (local time). */
  byHour: number[]
  peakWeekday: number
  peakHour: number
  /** Longest posts — usually your framework/how-to posts, prime reuse candidates. */
  reuseCandidates: HistoryPost[]
  firstAt: number
  lastAt: number
}

const KEY = "cc_history"
export const MAX_HISTORY = 500

export function loadHistory(): HistoryPost[] {
  try {
    const v = localStorage.getItem(KEY)
    const parsed = v ? (JSON.parse(v) as HistoryPost[]) : []
    return Array.isArray(parsed) ? parsed.filter(p => typeof p?.date === "number" && typeof p?.text === "string") : []
  } catch { return [] }
}

export function saveHistory(posts: HistoryPost[]) {
  try { localStorage.setItem(KEY, JSON.stringify(posts.slice(0, MAX_HISTORY))) } catch {}
}

/** Split CSV text into rows, honoring quoted fields, embedded commas/newlines and "" escapes. */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false
  const src = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n")
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else field += c
    } else if (c === '"') inQuotes = true
    else if (c === ",") { row.push(field); field = "" }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = "" }
    else field += c
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row) }
  return rows.filter(r => r.some(f => f.trim().length > 0))
}

/**
 * Parse a LinkedIn data-export CSV (tolerant: finds date/text columns by header name,
 * falls back to columns 0/1). Returns newest-first posts; unparseable rows are skipped.
 */
export function parseLinkedInCsv(text: string): HistoryPost[] {
  const rows = parseCsvRows(text)
  if (rows.length === 0) return []
  const header = rows[0].map(h => h.trim().toLowerCase())
  const dateIdx = header.findIndex(h => h.includes("date") || h.includes("time"))
  const textIdx = header.findIndex(h => h.includes("text") || h.includes("post") || h.includes("content") || h.includes("body"))
  const hasHeader = dateIdx >= 0 && textIdx >= 0
  const di = hasHeader && dateIdx >= 0 ? dateIdx : 0
  const ti = hasHeader && textIdx >= 0 ? textIdx : 1
  const body = hasHeader ? rows.slice(1) : rows
  const posts: HistoryPost[] = []
  for (const r of body) {
    const rawDate = (r[di] || "").trim()
    const t = (r[ti] || "").trim()
    if (!rawDate || !t) continue
    const ts = Date.parse(rawDate)
    if (!Number.isFinite(ts)) continue
    posts.push({ date: ts, text: t.slice(0, 5000) })
  }
  return posts.sort((a, b) => b.date - a.date).slice(0, MAX_HISTORY)
}

export function analyzeHistory(posts: HistoryPost[]): HistoryStats | null {
  if (posts.length === 0) return null
  const byWeekday = new Array<number>(7).fill(0)
  const byHour = new Array<number>(24).fill(0)
  for (const p of posts) {
    const d = new Date(p.date)
    byWeekday[d.getDay()]++
    byHour[d.getHours()]++
  }
  const peakWeekday = byWeekday.indexOf(Math.max(...byWeekday))
  const peakHour = byHour.indexOf(Math.max(...byHour))
  const reuseCandidates = [...posts].sort((a, b) => b.text.length - a.text.length).slice(0, 3)
  return {
    total: posts.length,
    byWeekday,
    byHour,
    peakWeekday,
    peakHour,
    reuseCandidates,
    firstAt: Math.min(...posts.map(p => p.date)),
    lastAt: Math.max(...posts.map(p => p.date)),
  }
}

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
