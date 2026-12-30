import { useEffect, useMemo, useState } from "react"
import {
  type Draft, type DraftStatus,
  draftStatus, statusCounts, sameLocalDay,
  renameDraft, deleteDraft, duplicateDraft,
  scheduleDraft, unscheduleDraft, markDraftPosted, reopenDraft,
} from "../lib/drafts"
import { track } from "../lib/telemetry"
import { inputCls } from "../lib/ui"
import { WEEKDAY_LABELS, type HistoryStats } from "../lib/history"

const hourLabel = (h: number) => `${((h + 11) % 12) + 1} ${h < 12 ? "AM" : "PM"}`

type Props = {
  open: boolean
  drafts: Draft[]
  onClose: () => void
  onLoad: (d: Draft) => void
  onChange: (next: Draft[]) => void
  notifyPerm: NotificationPermission | "unsupported"
  onEnableNotify: () => void
  syncMode: "local" | "signed-out" | "synced"
  syncEmail?: string
  onSignIn?: () => void
  historyStats?: HistoryStats | null
  onImportHistory?: (file: File) => void
  onLoadText?: (text: string) => void
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
const FILTERS: { id: DraftStatus | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "draft", label: "Drafts" },
  { id: "scheduled", label: "Scheduled" },
  { id: "posted", label: "Posted" },
]

function toLocalInput(ts: number): string {
  const d = new Date(ts)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}
function fromLocalInput(v: string): number | null {
  if (!v) return null
  const t = new Date(v).getTime()
  return Number.isFinite(t) ? t : null
}
function fmtTime(ts: number): string {
  return new Date(ts).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
}

const STATUS_BADGE: Record<DraftStatus, string> = {
  draft: "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 border-gray-200 dark:border-zinc-700",
  scheduled: "bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300",
  posted: "bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300",
}

export default function DraftsPanel({ open, drafts, onClose, onLoad, onChange, notifyPerm, onEnableNotify, syncMode, syncEmail, onSignIn, historyStats, onImportHistory, onLoadText }: Props) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<DraftStatus | "all">("all")
  const [cursor, setCursor] = useState(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1) })
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [schedulingId, setSchedulingId] = useState<string | null>(null)
  const [scheduleValue, setScheduleValue] = useState("")

  useEffect(() => {
    if (!open) return
    const n = new Date()
    setCursor(new Date(n.getFullYear(), n.getMonth(), 1))
    setSelectedDay(null)
    setSchedulingId(null)
    setRenamingId(null)
  }, [open])

  const counts = useMemo(() => statusCounts(drafts), [drafts])

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstDow = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const [todayTs] = useState(() => Date.now())

  const scheduledByDay = useMemo(() => {
    const map = new Map<number, number>()
    for (const d of drafts) {
      if (draftStatus(d) === "scheduled" && typeof d.scheduledAt === "number") {
        const dt = new Date(d.scheduledAt)
        if (dt.getFullYear() === year && dt.getMonth() === month) {
          const day = dt.getDate()
          map.set(day, (map.get(day) ?? 0) + 1)
        }
      }
    }
    return map
  }, [drafts, year, month])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = drafts.filter(d => {
      if (filter !== "all" && draftStatus(d) !== filter) return false
      if (q && !(d.title + " " + d.content).toLowerCase().includes(q)) return false
      if (selectedDay !== null && !(draftStatus(d) === "scheduled" && typeof d.scheduledAt === "number" && sameLocalDay(d.scheduledAt, selectedDay))) return false
      return true
    })
    if (filter === "scheduled") {
      return [...list].sort((a, b) => (a.scheduledAt ?? 0) - (b.scheduledAt ?? 0))
    }
    return list
  }, [drafts, filter, query, selectedDay])

  if (!open) return null

  function commitRename(id: string) {
    onChange(renameDraft(drafts, id, renameValue))
    setRenamingId(null)
  }
  function openScheduler(d: Draft) {
    const base = typeof d.scheduledAt === "number" ? d.scheduledAt : Date.now() + 24 * 3600_000
    const dt = new Date(base)
    if (typeof d.scheduledAt !== "number") { dt.setHours(9, 0, 0, 0) }
    setSchedulingId(d.id)
    setScheduleValue(toLocalInput(dt.getTime()))
  }
  function saveSchedule(id: string) {
    const ts = fromLocalInput(scheduleValue)
    if (ts === null) return
    onChange(scheduleDraft(drafts, id, ts))
    track("schedule_save", { draft_id: id })
    setSchedulingId(null)
  }
  function moveMonth(delta: number) {
    setCursor(new Date(year, month + delta, 1))
  }
  function pickDay(day: number) {
    const ts = new Date(year, month, day).getTime()
    setSelectedDay(prev => (prev !== null && sameLocalDay(prev, ts) ? null : ts))
    if (scheduledByDay.get(day)) track("calendar_click", { day: `${year}-${month + 1}-${day}` })
  }

  const monthLabel = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Drafts and calendar" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30" />
      <div onClick={e => e.stopPropagation()} className="absolute right-0 top-0 h-full w-[min(440px,100vw)] bg-white dark:bg-zinc-900 border-l border-gray-200 dark:border-zinc-800 p-4 overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="font-display font-semibold text-[17px] text-gray-900 dark:text-zinc-100">Drafts &amp; Calendar</div>
          <button onClick={onClose} className="w-8 h-8 grid place-items-center rounded-full border border-gray-200 dark:border-zinc-700"><span aria-hidden="true">✕</span><span className="sr-only">Close drafts</span></button>
        </div>

        {syncMode === "synced" && (
          <div className="mt-3 text-[11px] px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300" title="Drafts sync across your devices">
            ☁ Synced{syncEmail ? ` · ${syncEmail}` : ""}
          </div>
        )}
        {syncMode === "signed-out" && onSignIn && (
          <button onClick={onSignIn} title="Sign in with Google" className="mt-3 w-full text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
            ☁ Sync drafts across devices
          </button>
        )}

        {notifyPerm === "granted" && (
          <div className="mt-2 text-[11px] px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300" title="We nudge you 5 minutes before a scheduled post while a tab is open">
            🔔 Reminders on · 5 min before, tab open
          </div>
        )}
        {notifyPerm === "default" && (
          <button onClick={onEnableNotify} className="mt-2 w-full text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
            🔔 Remind me before scheduled posts
          </button>
        )}
        {notifyPerm === "denied" && (
          <div className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">🔕 Notifications blocked — in-app reminders still show.</div>
        )}

        {/* Calendar */}
        <div className="mt-4 rounded-2xl border border-gray-200 dark:border-zinc-800 p-3">
          <div className="flex items-center justify-between">
            <button aria-label="Previous month" onClick={() => moveMonth(-1)} className="w-7 h-7 grid place-items-center rounded-full border border-gray-200 dark:border-zinc-700 text-xs">‹</button>
            <div className="text-xs font-semibold text-gray-800 dark:text-zinc-100">{monthLabel}</div>
            <button aria-label="Next month" onClick={() => moveMonth(1)} className="w-7 h-7 grid place-items-center rounded-full border border-gray-200 dark:border-zinc-700 text-xs">›</button>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-gray-500 dark:text-zinc-400">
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
                  key={day}
                  onClick={() => pickDay(day)}
                  aria-label={`${monthLabel} ${day}${n ? `, ${n} scheduled` : ""}`}
                  aria-pressed={isSelected}
                  className={`relative aspect-square rounded-lg text-[11px] font-semibold transition active:scale-95 ${isSelected ? "bg-[#0A66C2] text-white" : isToday ? "ring-1 ring-[#0A66C2]/60 text-[#0A66C2] dark:text-blue-300" : "text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800"}`}
                >
                  {day}
                  {n > 0 && (
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                      {Array.from({ length: Math.min(n, 3) }).map((__, di) => (
                        <span key={di} className={`w-1 h-1 rounded-full ${isSelected ? "bg-white" : "bg-[#0A66C2]"}`} />
                      ))}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          {selectedDay !== null && (
            <button onClick={() => setSelectedDay(null)} className="mt-2 text-[11px] font-semibold text-[#0A66C2] dark:text-blue-300 hover:underline">
              Showing {new Date(selectedDay).toLocaleDateString(undefined, { month: "short", day: "numeric" })} — clear ✕
            </button>
          )}
          <button onClick={() => { const n = new Date(); setCursor(new Date(n.getFullYear(), n.getMonth(), 1)) }} className="mt-1 text-[11px] text-gray-500 hover:underline">Jump to today</button>
        </div>

        {/* Posting rhythm — LinkedIn CSV import (local only) */}
        <div className="mt-3 rounded-2xl border border-gray-200 dark:border-zinc-800 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-gray-800 dark:text-zinc-100">Your posting rhythm</div>
            <label className="text-[11px] font-semibold text-[#0A66C2] dark:text-blue-300 hover:underline cursor-pointer shrink-0">
              Import LinkedIn CSV
              <input type="file" accept=".csv,text/csv" className="hidden" aria-label="Import LinkedIn CSV export" onChange={e => { const f = e.target.files?.[0]; if (f && onImportHistory) onImportHistory(f); e.target.value = "" }} />
            </label>
          </div>
          {historyStats ? (
            <>
              <div className="text-[11px] text-gray-500 dark:text-zinc-400 mt-0.5">
                {historyStats.total} posts · most active {WEEKDAY_LABELS[historyStats.peakWeekday]} around {hourLabel(historyStats.peakHour)}
              </div>
              <div className="mt-2 flex items-end gap-1 h-12" aria-hidden="true">
                {historyStats.byWeekday.map((c, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                    <div className="w-full rounded-sm bg-[#0A66C2]/70 dark:bg-blue-400/70" style={{ height: `${Math.max(6, Math.round((c / Math.max(1, Math.max(...historyStats.byWeekday))) * 100))}%` }} />
                    <span className="text-[9px] text-gray-500 dark:text-zinc-400">{WEEKDAY_LABELS[i][0]}</span>
                  </div>
                ))}
              </div>
              {historyStats.reuseCandidates.length > 0 && onLoadText && (
                <div className="mt-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-1">
                    {historyStats.hasEngagement ? "Top performers to reuse" : "Long-form posts worth refreshing"}
                  </div>
                  <div className="space-y-1">
                    {historyStats.reuseCandidates.map((p, i) => (
                      <button key={i} onClick={() => onLoadText(p.text)} title={p.text} className="w-full flex items-center justify-between gap-2 text-left text-[11px] px-2 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 transition">
                        <span className="truncate">{p.text.split("\n").find(l => l.trim()) || "Post"}</span>
                        <span className="shrink-0 text-gray-500 dark:text-zinc-400 tabular-nums">
                          {p.engagement ? `${p.engagement} eng` : p.impressions ? `${p.impressions.toLocaleString()} views` : new Date(p.date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-[11px] text-gray-500 dark:text-zinc-400 mt-1" title="LinkedIn → Settings → Data Privacy → Get a copy of your data → Shares/Posts CSV, or a Shield CSV export">Import a LinkedIn or Shield CSV to see your posting rhythm and reusable posts. Stays in this browser.</div>
          )}
        </div>

        {/* Filters + search */}
        <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter drafts by status">
          {FILTERS.map(f => (
            <button key={f.id} role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${filter === f.id ? "bg-[#0A66C2] text-white border-[#0A66C2]" : "border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800"}`}>
              {f.label}{f.id === "all" ? ` (${drafts.length})` : ` (${counts[f.id]})`}
            </button>
          ))}
        </div>
        <input aria-label="Search drafts" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search drafts…" className={`${inputCls} mt-2`} />

        {/* List */}
        <div className="mt-4 space-y-2 pb-6">
          {drafts.length === 0 && <div className="text-sm text-gray-500">No drafts yet — hit Save up top.</div>}
          {drafts.length > 0 && visible.length === 0 && <div className="text-sm text-gray-500">Nothing matches this filter.</div>}
          {visible.map(d => {
            const status = draftStatus(d)
            return (
              <div key={d.id} className="p-3 rounded-xl border border-gray-200 dark:border-zinc-700">
                <div className="flex items-start justify-between gap-2">
                  {renamingId === d.id ? (
                    <input autoFocus aria-label="Rename draft" value={renameValue} onChange={e => setRenameValue(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") commitRename(d.id); if (e.key === "Escape") setRenamingId(null) }}
                      onBlur={() => commitRename(d.id)} className={inputCls} />
                  ) : (
                    <div className="text-xs font-semibold truncate text-gray-900 dark:text-zinc-100" title={d.title}>{d.title}</div>
                  )}
                  <span className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${STATUS_BADGE[status]}`}>
                    {status === "scheduled" && typeof d.scheduledAt === "number" ? `⏰ ${fmtTime(d.scheduledAt)}` : status === "posted" && d.postedAt ? `✓ ${fmtTime(d.postedAt)}` : status}
                  </span>
                </div>
                <div className="text-[11px] text-gray-500 dark:text-zinc-400 mt-0.5">
                  {new Date(d.updatedAt).toLocaleString()} · {d.content.split(/\s+/).filter(Boolean).length} words
                </div>

                {schedulingId === d.id && (
                  <div className="mt-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30 p-2 space-y-2">
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-zinc-300" htmlFor={`sched-${d.id}`}>Post at</label>
                    <input id={`sched-${d.id}`} type="datetime-local" value={scheduleValue} onChange={e => setScheduleValue(e.target.value)} className={inputCls} />
                    <div className="flex flex-wrap gap-1.5">
                      <button onClick={() => setScheduleValue(toLocalInput(Date.now() + 3600_000))} className="text-[11px] px-2 py-1 rounded-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">+1 hour</button>
                      <button onClick={() => { const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(9, 0, 0, 0); setScheduleValue(toLocalInput(t.getTime())) }} className="text-[11px] px-2 py-1 rounded-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">Tomorrow 9:00</button>
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => saveSchedule(d.id)} className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-[#0A66C2] text-white">Schedule</button>
                      <button onClick={() => setSchedulingId(null)} className="text-[11px] px-3 py-1.5 rounded-full border border-gray-200 dark:border-zinc-700">Cancel</button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 mt-2">
                  <button onClick={() => onLoad(d)} className="text-xs px-2.5 py-1 rounded-full bg-[#0A66C2] text-white font-semibold active:scale-95 transition">Load</button>
                  {renamingId === d.id ? (
                    <button onClick={() => commitRename(d.id)} className="text-xs px-2.5 py-1 rounded-full border border-gray-200 dark:border-zinc-700">Save</button>
                  ) : (
                    <button onClick={() => { setRenamingId(d.id); setRenameValue(d.title) }} className="text-xs px-2.5 py-1 rounded-full border border-gray-200 dark:border-zinc-700">Rename</button>
                  )}
                  {status === "posted" ? (
                    <button onClick={() => onChange(reopenDraft(drafts, d.id))} className="text-xs px-2.5 py-1 rounded-full border border-gray-200 dark:border-zinc-700">Reopen</button>
                  ) : (
                    <>
                      <button onClick={() => (schedulingId === d.id ? setSchedulingId(null) : openScheduler(d))} className="text-xs px-2.5 py-1 rounded-full border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300">
                        {status === "scheduled" ? "Reschedule" : "Schedule"}
                      </button>
                      {status === "scheduled" && (
                        <button onClick={() => onChange(unscheduleDraft(drafts, d.id))} className="text-xs px-2.5 py-1 rounded-full border border-gray-200 dark:border-zinc-700">Unschedule</button>
                      )}
                      <button onClick={() => { onChange(markDraftPosted(drafts, d.id)); track("draft_posted", { draft_id: d.id }) }} className="text-xs px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">Mark posted</button>
                    </>
                  )}
                  <button onClick={() => { onChange(duplicateDraft(drafts, d.id)); track("draft_save", { duplicate: true }) }} className="text-xs px-2.5 py-1 rounded-full border border-gray-200 dark:border-zinc-700">Duplicate</button>
                  <button onClick={() => { onChange(deleteDraft(drafts, d.id)); track("draft_delete", { draft_id: d.id }) }} className="text-xs px-2.5 py-1 rounded-full border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400">Delete</button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
