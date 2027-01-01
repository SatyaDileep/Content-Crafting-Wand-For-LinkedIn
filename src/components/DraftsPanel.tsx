import { useEffect, useMemo, useState } from "react"
import {
  type Draft,
  draftStatus,
  sameLocalDay,
  renameDraft,
  deleteDraft,
  scheduleDraft,
  unscheduleDraft,
} from "../lib/drafts"
import { track } from "../lib/telemetry"
import { inputCls } from "../lib/ui"

type Props = {
  open: boolean
  drafts: Draft[]
  onClose: () => void
  onLoad: (d: Draft) => void
  onChange: (next: Draft[]) => void
  syncMode: "local" | "signed-out" | "synced"
  syncEmail?: string
  onSignIn?: () => void
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

function toDateInput(ts: number): string {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function fromDateInput(v: string): number | null {
  if (!v) return null
  const [y, m, d] = v.split("-").map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d, 9, 0, 0, 0).getTime()
}

function fmtShortDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

function fmtSavedDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
}

export default function DraftsPanel({
  open,
  drafts,
  onClose,
  onLoad,
  onChange,
  syncMode,
  syncEmail,
  onSignIn,
}: Props) {
  const [view, setView] = useState<"drafts" | "calendar">("drafts")
  const [query, setQuery] = useState("")
  const [cursor, setCursor] = useState(() => {
    const n = new Date()
    return new Date(n.getFullYear(), n.getMonth(), 1)
  })
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [targetingId, setTargetingId] = useState<string | null>(null)
  const [targetValue, setTargetValue] = useState("")

  useEffect(() => {
    if (!open) return
    const n = new Date()
    setCursor(new Date(n.getFullYear(), n.getMonth(), 1))
    setSelectedDay(null)
    setTargetingId(null)
    setRenamingId(null)
    setView("drafts")
  }, [open])

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstDow = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const [todayTs] = useState(() => Date.now())

  const scheduledByDay = useMemo(() => {
    const map = new Map<number, number>()
    for (const d of drafts) {
      if (typeof d.scheduledAt === "number") {
        const dt = new Date(d.scheduledAt)
        if (dt.getFullYear() === year && dt.getMonth() === month) {
          const day = dt.getDate()
          map.set(day, (map.get(day) ?? 0) + 1)
        }
      }
    }
    return map
  }, [drafts, year, month])

  const scheduledCount = useMemo(
    () => drafts.filter(d => typeof d.scheduledAt === "number").length,
    [drafts],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = drafts.filter(d => {
      if (q && !(d.title + " " + d.content).toLowerCase().includes(q)) return false
      if (view === "calendar" && selectedDay !== null) {
        return typeof d.scheduledAt === "number" && sameLocalDay(d.scheduledAt, selectedDay)
      }
      if (view === "calendar") {
        return typeof d.scheduledAt === "number"
      }
      return true
    })
    return [...list].sort((a, b) => {
      if (view === "calendar") return (a.scheduledAt ?? 0) - (b.scheduledAt ?? 0)
      return b.updatedAt - a.updatedAt
    })
  }, [drafts, query, view, selectedDay])

  if (!open) return null

  function commitRename(id: string) {
    onChange(renameDraft(drafts, id, renameValue))
    setRenamingId(null)
  }

  function openTargetPicker(d: Draft) {
    const base = typeof d.scheduledAt === "number" ? d.scheduledAt : Date.now() + 24 * 3600_000
    setTargetingId(d.id)
    setTargetValue(toDateInput(base))
  }

  function saveTargetDate(id: string) {
    const ts = fromDateInput(targetValue)
    if (ts === null) return
    onChange(scheduleDraft(drafts, id, ts))
    track("schedule_save", { draft_id: id })
    setTargetingId(null)
  }

  function clearTargetDate(id: string) {
    onChange(unscheduleDraft(drafts, id))
    setTargetingId(null)
  }

  function moveMonth(delta: number) {
    setCursor(new Date(year, month + delta, 1))
  }

  function pickDay(day: number) {
    const ts = new Date(year, month, day).getTime()
    setSelectedDay(prev => (prev !== null && sameLocalDay(prev, ts) ? null : ts))
  }

  const monthLabel = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })

  return (
    <div
      className="fixed inset-0 z-40"
      role="dialog"
      aria-modal="true"
      aria-label="Drafts"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]" />
      <div
        onClick={e => e.stopPropagation()}
        className="absolute right-0 top-0 h-full w-[min(420px,100vw)] bg-surface dark:bg-surface-dark border-l border-line dark:border-line-dark p-4 overflow-y-auto flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="font-display font-semibold text-[18px] text-ink-900 dark:text-zinc-100">
            Drafts
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 grid place-items-center rounded-full border border-line dark:border-line-dark text-ink-500 dark:text-zinc-400 hover:bg-canvas dark:hover:bg-surface-dark-subtle transition-colors duration-150"
          >
            <span aria-hidden="true">✕</span>
            <span className="sr-only">Close drafts</span>
          </button>
        </div>

        {/* Sync status */}
        {syncMode === "synced" && (
          <div className="mt-2.5 text-[12px] px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 truncate">
            Synced{syncEmail ? ` · ${syncEmail}` : ""}
          </div>
        )}
        {syncMode === "signed-out" && onSignIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="mt-2.5 w-full text-[12px] font-semibold px-2.5 py-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950 text-linkedin dark:text-blue-300"
          >
            Sign in to sync drafts across devices
          </button>
        )}

        {/* Primary switcher: Drafts (default) | Calendar (secondary) */}
        <div
          className="mt-3 flex p-0.5 rounded-lg bg-canvas dark:bg-surface-dark-subtle"
          role="tablist"
          aria-label="Drafts view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === "drafts"}
            onClick={() => { setView("drafts"); setSelectedDay(null) }}
            className={`flex-1 py-1.5 rounded-md text-[13px] font-medium transition-[background-color,color] duration-150 ${
              view === "drafts"
                ? "bg-surface dark:bg-surface-dark text-ink-900 dark:text-zinc-100 shadow-xs font-semibold"
                : "text-ink-500 dark:text-zinc-400"
            }`}
          >
            Drafts ({drafts.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "calendar"}
            onClick={() => setView("calendar")}
            className={`flex-1 py-1.5 rounded-md text-[13px] font-medium transition-[background-color,color] duration-150 ${
              view === "calendar"
                ? "bg-surface dark:bg-surface-dark text-ink-900 dark:text-zinc-100 shadow-xs font-semibold"
                : "text-ink-500 dark:text-zinc-400"
            }`}
          >
            Calendar ({scheduledCount})
          </button>
        </div>

        {/* Calendar view (secondary) */}
        {view === "calendar" && (
          <div className="mt-3 rounded-xl border border-line dark:border-line-dark p-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => moveMonth(-1)}
                className="w-7 h-7 grid place-items-center rounded-full border border-line dark:border-line-dark text-xs hover:bg-canvas dark:hover:bg-surface-dark-subtle"
              >
                ‹
              </button>
              <div className="text-[13px] font-semibold text-ink-900 dark:text-zinc-100">{monthLabel}</div>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => moveMonth(1)}
                className="w-7 h-7 grid place-items-center rounded-full border border-line dark:border-line-dark text-xs hover:bg-canvas dark:hover:bg-surface-dark-subtle"
              >
                ›
              </button>
            </div>
            <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-ink-500 dark:text-zinc-400">
              {WEEKDAYS.map(d => <div key={d}>{d}</div>)}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {Array.from({ length: firstDow }).map((_, i) => <div key={`blank-${i}`} />)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const ts = new Date(year, month, day).getTime()
                const n = scheduledByDay.get(day) ?? 0
                const isToday = sameLocalDay(ts, todayTs)
                const isSelected = selectedDay !== null && sameLocalDay(selectedDay, ts)
                return (
                  <button
                    type="button"
                    key={day}
                    onClick={() => pickDay(day)}
                    aria-label={`${monthLabel} ${day}${n ? `, ${n} targeted` : ""}`}
                    aria-pressed={isSelected}
                    className={`relative aspect-square rounded-lg text-[12px] font-medium transition active:scale-95 ${
                      isSelected
                        ? "bg-linkedin text-white font-semibold"
                        : isToday
                          ? "ring-1 ring-linkedin/60 text-linkedin dark:text-blue-300 font-semibold"
                          : "text-ink-700 dark:text-zinc-300 hover:bg-canvas dark:hover:bg-surface-dark-subtle"
                    }`}
                  >
                    {day}
                    {n > 0 && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                        {Array.from({ length: Math.min(n, 3) }).map((__, di) => (
                          <span key={di} className={`w-1 h-1 rounded-full ${isSelected ? "bg-white" : "bg-linkedin"}`} />
                        ))}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 pt-2 border-t border-line dark:border-line-dark flex items-center justify-between gap-2 text-[12px]">
              {selectedDay !== null ? (
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="font-medium text-linkedin dark:text-blue-400 hover:underline truncate"
                >
                  Showing {fmtShortDate(selectedDay)} · Clear
                </button>
              ) : (
                <span className="text-ink-500 dark:text-zinc-400 truncate">Tap a date to filter</span>
              )}
              <button
                type="button"
                onClick={() => {
                  const n = new Date()
                  setCursor(new Date(n.getFullYear(), n.getMonth(), 1))
                  setSelectedDay(null)
                }}
                className="shrink-0 font-medium text-ink-500 dark:text-zinc-400 hover:text-ink-900 dark:hover:text-zinc-100"
              >
                Today
              </button>
            </div>
          </div>
        )}

        {/* Search */}
        <input
          aria-label="Search drafts"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search drafts…"
          className={`${inputCls} mt-3`}
        />

        {/* Drafts list */}
        <div className="mt-3 space-y-2.5 pb-6 flex-1">
          {drafts.length === 0 && (
            <div className="text-[13px] text-ink-500 dark:text-zinc-400 py-6 text-center">
              No drafts yet — write a post and tap <strong>Save draft</strong> inside the editor.
            </div>
          )}
          {drafts.length > 0 && visible.length === 0 && (
            <div className="text-[13px] text-ink-500 dark:text-zinc-400 py-6 text-center">
              {view === "calendar"
                ? selectedDay !== null
                  ? `No drafts targeted for ${fmtShortDate(selectedDay)}.`
                  : "No drafts have a target date yet."
                : "No drafts match your search."}
            </div>
          )}

          {visible.map(d => {
            const hasTarget = typeof d.scheduledAt === "number"
            const status = draftStatus(d)
            const words = d.content.split(/\s+/).filter(Boolean).length
            return (
              <div
                key={d.id}
                className="p-3 rounded-xl border border-line dark:border-line-dark bg-surface dark:bg-surface-dark space-y-2 overflow-hidden"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  {renamingId === d.id ? (
                    <input
                      autoFocus
                      aria-label="Rename draft"
                      value={renameValue}
                      onChange={e => setRenameValue(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === "Enter") commitRename(d.id)
                        if (e.key === "Escape") setRenamingId(null)
                      }}
                      onBlur={() => commitRename(d.id)}
                      className={`${inputCls} min-w-0`}
                    />
                  ) : (
                    <div className="text-[13px] font-semibold truncate text-ink-900 dark:text-zinc-100" title={d.title}>
                      {d.title}
                    </div>
                  )}
                  <span
                    className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                      hasTarget
                        ? "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-linkedin dark:text-blue-300"
                        : "bg-canvas dark:bg-surface-dark-subtle border-line dark:border-line-dark text-ink-500 dark:text-zinc-400"
                    }`}
                  >
                    {hasTarget ? `Target: ${fmtShortDate(d.scheduledAt!)}` : status === "posted" ? "Posted" : "No date"}
                  </span>
                </div>

                <div className="text-[12px] text-ink-500 dark:text-zinc-400">
                  Saved {fmtSavedDate(d.updatedAt)} · {words} {words === 1 ? "word" : "words"}
                </div>

                {targetingId === d.id && (
                  <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30 p-2.5 space-y-2 overflow-hidden">
                    <label
                      htmlFor={`target-${d.id}`}
                      className="block text-[12px] font-medium text-ink-700 dark:text-zinc-300"
                    >
                      Target post date
                    </label>
                    <input
                      id={`target-${d.id}`}
                      type="date"
                      value={targetValue}
                      onChange={e => setTargetValue(e.target.value)}
                      className={`${inputCls} w-full max-w-full min-w-0 box-border`}
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => saveTargetDate(d.id)}
                        className="text-[12px] font-semibold px-3 py-1.5 rounded-lg bg-linkedin text-white hover:bg-linkedin-dark"
                      >
                        Save date
                      </button>
                      {hasTarget && (
                        <button
                          type="button"
                          onClick={() => clearTargetDate(d.id)}
                          className="text-[12px] font-medium px-2.5 py-1.5 rounded-lg border border-line dark:border-line-dark text-ink-700 dark:text-zinc-300 hover:bg-canvas dark:hover:bg-surface-dark-subtle"
                        >
                          Clear date
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setTargetingId(null)}
                        className="text-[12px] font-medium px-2.5 py-1.5 rounded-lg text-ink-500 dark:text-zinc-400 hover:text-ink-900 dark:hover:text-zinc-100"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onLoad(d)}
                    className="text-[12px] px-3 py-1 rounded-lg bg-linkedin text-white font-semibold hover:bg-linkedin-dark active:scale-95 transition"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => (targetingId === d.id ? setTargetingId(null) : openTargetPicker(d))}
                    className="text-[12px] px-2.5 py-1 rounded-lg border border-line dark:border-line-dark text-ink-700 dark:text-zinc-300 hover:bg-canvas dark:hover:bg-surface-dark-subtle"
                  >
                    {hasTarget ? "Change date" : "Target date"}
                  </button>
                  {renamingId === d.id ? (
                    <button
                      type="button"
                      onClick={() => commitRename(d.id)}
                      className="text-[12px] px-2.5 py-1 rounded-lg border border-line dark:border-line-dark font-medium"
                    >
                      Save
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setRenamingId(d.id); setRenameValue(d.title) }}
                      className="text-[12px] px-2.5 py-1 rounded-lg border border-line dark:border-line-dark text-ink-700 dark:text-zinc-300 hover:bg-canvas dark:hover:bg-surface-dark-subtle"
                    >
                      Rename
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => { onChange(deleteDraft(drafts, d.id)); track("draft_delete", { draft_id: d.id }) }}
                    className="text-[12px] px-2.5 py-1 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
