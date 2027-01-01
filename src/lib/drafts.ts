export type DraftStatus = "draft" | "scheduled" | "posted"

export type Draft = {
  id: string
  content: string
  title: string
  updatedAt: number
  /** Legacy drafts (pre-MLP-2a) have no status — treat as "draft". */
  status?: DraftStatus
  /** Epoch ms when the post should go out. */
  scheduledAt?: number
  /** Epoch ms when the user marked it posted. */
  postedAt?: number
  /** Epoch ms when a reminder was fired, so it only fires once. */
  remindedAt?: number
}

const KEY = "cc_drafts"
export const MAX_DRAFTS = 50
/** Remind this long before the scheduled time. */
export const REMINDER_LEAD_MS = 5 * 60_000

export function draftStatus(d: Draft): DraftStatus {
  return d.status ?? "draft"
}

export function loadDrafts(): Draft[] {
  try {
    const v = localStorage.getItem(KEY)
    const parsed = v ? (JSON.parse(v) as Draft[]) : []
    return Array.isArray(parsed) ? parsed.slice(0, MAX_DRAFTS) : []
  } catch { return [] }
}

export function saveDrafts(drafts: Draft[]) {
  try { localStorage.setItem(KEY, JSON.stringify(drafts.slice(0, MAX_DRAFTS))) } catch {}
}

function newDraftId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Cap drafts at MAX_DRAFTS without silently dropping scheduled posts first.
 * Eviction order: oldest posted -> oldest draft -> oldest scheduled.
 */
export function capDrafts(drafts: Draft[], max = MAX_DRAFTS): Draft[] {
  if (drafts.length <= max) return drafts
  const copy = [...drafts]
  const priority = (d: Draft) => {
    const s = draftStatus(d)
    if (s === "posted") return 0
    if (s === "draft") return 1
    return 2
  }
  while (copy.length > max) {
    let evictIdx = -1
    let evictPri = 99
    let evictTs = Infinity
    for (let i = 0; i < copy.length; i++) {
      const p = priority(copy[i])
      if (p < evictPri || (p === evictPri && copy[i].updatedAt < evictTs)) {
        evictPri = p
        evictTs = copy[i].updatedAt
        evictIdx = i
      }
    }
    if (evictIdx < 0) break
    copy.splice(evictIdx, 1)
  }
  return copy
}

export function defaultDraftTitle(content: string): string {
  const raw = content.split("\n").find(l => l.trim())?.trim() || "Untitled"
  return raw.replace(/^#+\s*/, "").replace(/\*\*/g, "").slice(0, 60) || "Untitled"
}

export function upsertDraft(
  drafts: Draft[],
  content: string,
  targetAt?: number | null,
  customTitle?: string,
): Draft[] {
  const title = (customTitle?.trim() || defaultDraftTitle(content)).slice(0, 60) || "Untitled"
  const hasTarget = typeof targetAt === "number" && Number.isFinite(targetAt)
  // Saving the exact same text again refreshes the existing entry instead of piling up duplicates.
  const existing = drafts.find(d => d.content === content)
  if (existing) {
    const next = drafts.map(d =>
      d.id === existing.id
        ? {
            ...d,
            title,
            updatedAt: Date.now(),
            ...(hasTarget ? { status: "scheduled" as DraftStatus, scheduledAt: targetAt, remindedAt: undefined } : {}),
          }
        : d
    )
    saveDrafts(next); return next
  }
  const id = newDraftId()
  const created: Draft = {
    id,
    content,
    title,
    updatedAt: Date.now(),
    status: hasTarget ? "scheduled" : "draft",
    ...(hasTarget ? { scheduledAt: targetAt } : {}),
  }
  const next = capDrafts([created, ...drafts])
  saveDrafts(next); return next
}

export function renameDraft(drafts: Draft[], id: string, title: string): Draft[] {
  const clean = title.trim().slice(0, 60) || "Untitled"
  const next = drafts.map(d => d.id === id ? { ...d, title: clean, updatedAt: Date.now() } : d)
  saveDrafts(next); return next
}

export function deleteDraft(drafts: Draft[], id: string): Draft[] {
  const next = drafts.filter(d => d.id !== id)
  saveDrafts(next); return next
}

export function duplicateDraft(drafts: Draft[], id: string): Draft[] {
  const src = drafts.find(d => d.id === id)
  if (!src) return drafts
  const copy: Draft = {
    id: newDraftId(),
    content: src.content,
    title: (src.title + " copy").slice(0, 60),
    updatedAt: Date.now(),
    status: "draft" as DraftStatus,
  }
  const next = capDrafts([copy, ...drafts])
  saveDrafts(next); return next
}

export function scheduleDraft(drafts: Draft[], id: string, scheduledAt: number): Draft[] {
  const next = drafts.map(d => d.id === id
    ? { ...d, status: "scheduled" as DraftStatus, scheduledAt, postedAt: undefined, remindedAt: undefined, updatedAt: Date.now() }
    : d)
  saveDrafts(next); return next
}

export function unscheduleDraft(drafts: Draft[], id: string): Draft[] {
  const next = drafts.map(d => d.id === id
    ? { ...d, status: "draft" as DraftStatus, scheduledAt: undefined, remindedAt: undefined, updatedAt: Date.now() }
    : d)
  saveDrafts(next); return next
}

export function markDraftPosted(drafts: Draft[], id: string): Draft[] {
  const next = drafts.map(d => d.id === id
    ? { ...d, status: "posted" as DraftStatus, postedAt: Date.now(), updatedAt: Date.now() }
    : d)
  saveDrafts(next); return next
}

export function reopenDraft(drafts: Draft[], id: string): Draft[] {
  const next = drafts.map(d => d.id === id
    ? { ...d, status: "draft" as DraftStatus, postedAt: undefined, scheduledAt: undefined, remindedAt: undefined, updatedAt: Date.now() }
    : d)
  saveDrafts(next); return next
}

export function markReminded(drafts: Draft[], id: string, at = Date.now()): Draft[] {
  const next = drafts.map(d => d.id === id ? { ...d, remindedAt: at } : d)
  saveDrafts(next); return next
}

/** Merge local + cloud drafts after sign-in: union by id, newer updatedAt wins, newest first, capped. */
export function mergeDrafts(local: Draft[], cloud: Draft[]): Draft[] {
  const byId = new Map<string, Draft>()
  for (const d of cloud) byId.set(d.id, d)
  for (const d of local) {
    const c = byId.get(d.id)
    if (!c || d.updatedAt >= c.updatedAt) byId.set(d.id, d)
  }
  return [...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_DRAFTS)
}

export function statusCounts(drafts: Draft[]): Record<DraftStatus, number> {
  const counts: Record<DraftStatus, number> = { draft: 0, scheduled: 0, posted: 0 }
  for (const d of drafts) counts[draftStatus(d)]++
  return counts
}

/** Scheduled drafts whose reminder window has opened but hasn't fired yet. */
export function dueDrafts(drafts: Draft[], now = Date.now(), leadMs = REMINDER_LEAD_MS): Draft[] {
  return drafts.filter(d =>
    draftStatus(d) === "scheduled" &&
    typeof d.scheduledAt === "number" &&
    !d.remindedAt &&
    now >= d.scheduledAt - leadMs,
  )
}

/** True when two epoch-ms timestamps fall on the same local calendar day. */
export function sameLocalDay(a: number, b: number): boolean {
  const da = new Date(a), db = new Date(b)
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate()
}
