export type AdminEventRow = {
  event: string
  total: number
  signedIn: number
  last7d: number
}

export type AdminStats = {
  events: AdminEventRow[]
  totals: Record<string, number>
  draftsCount: number
  profilesCount: number
  sampledRows: number
  updatedAt: string
}

type Props = {
  open: boolean
  stats: AdminStats | null
  loading: boolean
  error: string
  onRefresh: () => void
  onClose: () => void
}

const KPI_CARDS: { key: string; label: string }[] = [
  { key: "page_view", label: "Visitors" },
  { key: "compose_start", label: "Composed" },
  { key: "preview_click", label: "Previews" },
  { key: "copy_preview", label: "Copies" },
  { key: "draft_save", label: "Drafts saved" },
  { key: "export_png_success", label: "PNG exports" },
  { key: "carousel_upload", label: "Carousels" },
  { key: "profile_save", label: "Profile saves" },
]

export default function AdminStatsModal({ open, stats, loading, error, onRefresh, onClose }: Props) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Admin metrics"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-[560px] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-surface dark:bg-surface-dark border border-line dark:border-line-dark p-5 sm:p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-semibold text-[19px] text-ink-900 dark:text-zinc-100">
              Admin metrics
            </h2>
            <p className="text-[12px] text-ink-500 dark:text-zinc-400">
              Anonymous aggregate counts only — no post text or personal data.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="h-8 px-3 rounded-lg border border-line dark:border-line-dark text-[12px] font-medium text-ink-700 dark:text-zinc-300 hover:bg-canvas dark:hover:bg-surface-dark-subtle disabled:opacity-40"
            >
              {loading ? "Loading…" : "Refresh"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 grid place-items-center rounded-full border border-line dark:border-line-dark text-ink-500 dark:text-zinc-400"
            >
              <span aria-hidden="true">✕</span>
              <span className="sr-only">Close admin metrics</span>
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="text-[13px] px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {stats && (
          <>
            {/* Summary strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {KPI_CARDS.map(k => (
                <div
                  key={k.key}
                  className="p-3 rounded-xl border border-line dark:border-line-dark bg-surface-subtle dark:bg-surface-dark-subtle"
                >
                  <div className="text-[11px] font-medium text-ink-500 dark:text-zinc-400 truncate">
                    {k.label}
                  </div>
                  <div className="mt-1 text-[20px] font-semibold text-ink-900 dark:text-zinc-100 tabular-nums">
                    {(stats.totals[k.key] ?? 0).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 text-[12px] text-ink-500 dark:text-zinc-400">
              <span>Saved drafts in DB: <strong className="text-ink-900 dark:text-zinc-100 tabular-nums">{stats.draftsCount}</strong></span>
              <span>Synced profiles: <strong className="text-ink-900 dark:text-zinc-100 tabular-nums">{stats.profilesCount}</strong></span>
              <span>Updated: {new Date(stats.updatedAt).toLocaleTimeString()}</span>
            </div>

            {/* Event breakdown table */}
            <div className="rounded-xl border border-line dark:border-line-dark overflow-hidden">
              <table className="w-full text-left text-[12px]">
                <thead className="bg-surface-subtle dark:bg-surface-dark-subtle border-b border-line dark:border-line-dark text-ink-500 dark:text-zinc-400">
                  <tr>
                    <th className="py-2 px-3 font-medium">Event</th>
                    <th className="py-2 px-2 font-medium text-right">Total</th>
                    <th className="py-2 px-2 font-medium text-right">Signed in</th>
                    <th className="py-2 px-3 font-medium text-right">7d</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line dark:divide-line-dark">
                  {stats.events.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 px-3 text-center text-ink-500 dark:text-zinc-400">
                        No events recorded yet.
                      </td>
                    </tr>
                  ) : (
                    stats.events.map(row => (
                      <tr key={row.event} className="text-ink-900 dark:text-zinc-100">
                        <td className="py-2 px-3 font-mono text-[11px]">{row.event}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{row.total}</td>
                        <td className="py-2 px-2 text-right tabular-nums text-ink-500 dark:text-zinc-400">{row.signedIn}</td>
                        <td className="py-2 px-3 text-right tabular-nums text-linkedin dark:text-blue-400">{row.last7d}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-lg bg-ink-900 dark:bg-white text-white dark:text-ink-900 text-[13px] font-semibold"
        >
          Done
        </button>
      </div>
    </div>
  )
}
