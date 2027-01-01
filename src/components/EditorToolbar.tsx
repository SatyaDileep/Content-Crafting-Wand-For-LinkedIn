import { useState } from "react"
import type { Snippet } from "../lib/snippets"

type Props = {
  onWrap: (wrap: string, placeholder?: string) => void
  onInsert: (txt: string) => void
  onClear?: () => void
  canClear?: boolean
  snippets?: Snippet[]
  onDeleteSnippet?: (id: string) => void
  onCaptureSnippet?: () => void
  onInsertSnippet?: (text: string) => void
}

const iconBtnCls =
  "h-8 w-7 sm:w-8 px-0.5 sm:px-1.5 rounded-md inline-flex items-center justify-center shrink-0 text-ink-700 dark:text-zinc-300 hover:bg-canvas dark:hover:bg-surface-dark-subtle hover:text-ink-900 dark:hover:text-zinc-100 active:scale-95 transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-linkedin/50"

export default function EditorToolbar({
  onWrap,
  onInsert,
  onClear,
  canClear,
  snippets,
  onDeleteSnippet,
  onCaptureSnippet,
  onInsertSnippet,
}: Props) {
  const [moreOpen, setMoreOpen] = useState(false)

  return (
    <>
      <div
        className="px-2 sm:px-2.5 py-1.5 flex flex-nowrap items-center gap-0.5 overflow-x-auto border-b border-line dark:border-line-dark"
        role="toolbar"
        aria-label="Formatting"
      >
        <button aria-label="Bold (Ctrl+B)" title="Bold (Ctrl+B)" onClick={() => onWrap("**")} className={iconBtnCls}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4h8a4 4 0 014 4 4 4 0 01-2 3.5 4.5 4.5 0 014 4.5A4.5 4.5 0 0115.5 20H6z" /></svg>
        </button>
        <button aria-label="Italic (Ctrl+I)" title="Italic (Ctrl+I)" onClick={() => onWrap("*")} className={iconBtnCls}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="4" x2="10" y2="4" /><line x1="14" y1="20" x2="5" y2="20" /><line x1="15" y1="4" x2="9" y2="20" /></svg>
        </button>
        <button aria-label="Strikethrough" title="Strikethrough" onClick={() => onWrap("~~")} className={iconBtnCls}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 4H9a3 3 0 00-3 3v1h12" /><path d="M8 12h8" /><path d="M16 16a3 3 0 013 3v1H9a3 3 0 01-3-3v-1h12" /></svg>
        </button>
        <button aria-label="Underline (Ctrl+U)" title="Underline (Ctrl+U)" onClick={() => onWrap("__")} className={iconBtnCls}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4v6a6 6 0 006 6 6 6 0 006-6V4" /><path d="M4 20h16" /></svg>
        </button>
        <button aria-label="Monospace" title="Monospace" onClick={() => onWrap("`")} className={iconBtnCls}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>
        </button>
        <span className="w-px h-4 bg-line dark:bg-line-dark mx-0.5 sm:mx-1 shrink-0" aria-hidden="true" />
        <button aria-label="Insert bullet" title="Bullet" onClick={() => onInsert("• ")} className={iconBtnCls}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="2.5" /></svg>
        </button>
        <button aria-label="Insert arrow" title="Arrow" onClick={() => onInsert(" → ")} className={iconBtnCls}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
        </button>
        <button aria-label="Insert hashtag" title="Hashtag" onClick={() => onInsert(" #")} className={iconBtnCls}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="9" y1="4" x2="7" y2="20" /><line x1="15" y1="4" x2="13" y2="20" /><line x1="4" y1="9" x2="20" y2="9" /><line x1="4" y1="15" x2="20" y2="15" /></svg>
        </button>
        <div className="ml-auto flex items-center gap-0.5 shrink-0">
          {onClear && canClear && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear post text"
              title="Clear text (with Undo)"
              className="px-1.5 sm:px-2 h-8 rounded-md text-[12px] sm:text-[13px] font-medium text-ink-500 dark:text-zinc-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 transition-[background-color,color] duration-150"
            >
              Clear
            </button>
          )}
          <button
            aria-expanded={moreOpen}
            aria-label={moreOpen ? "Hide symbols and snippets" : "More symbols and snippets"}
            onClick={() => setMoreOpen(v => !v)}
            className={`px-1.5 sm:px-2.5 h-8 rounded-md text-[12px] sm:text-[13px] font-medium transition-[background-color,color] duration-150 ${
              moreOpen
                ? "bg-canvas dark:bg-surface-dark-subtle text-ink-900 dark:text-zinc-100"
                : "text-ink-500 dark:text-zinc-400 hover:bg-canvas dark:hover:bg-surface-dark-subtle hover:text-ink-900 dark:hover:text-zinc-100"
            }`}
          >
            {moreOpen ? "Less" : "More"}
          </button>
        </div>
      </div>

      {moreOpen && (
        <div className="px-3 py-2.5 space-y-2.5 bg-surface-subtle dark:bg-surface-dark-subtle border-b border-line dark:border-line-dark">
          <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Symbols and emojis">
            {["😊", "👉", "✨", "•", "◈", "→", "↳", "↓", "✓", "📌", "♻️"].map(sym => (
              <button
                key={sym}
                aria-label={`Insert ${sym}`}
                onClick={() => onInsert(sym + " ")}
                className="w-8 h-8 rounded-md text-[13px] hover:bg-white dark:hover:bg-surface-dark transition-colors duration-150"
              >
                {sym}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-line dark:border-line-dark">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[13px] font-medium text-ink-700 dark:text-zinc-300">Snippets</span>
              {onCaptureSnippet && (
                <button onClick={onCaptureSnippet} className="text-[13px] font-medium text-linkedin dark:text-blue-400 hover:underline">
                  Save selection
                </button>
              )}
            </div>
            {snippets && snippets.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {snippets.map(s => (
                  <span key={s.id} className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-md border border-line dark:border-line-dark bg-surface dark:bg-surface-dark">
                    <button onClick={() => (onInsertSnippet ?? onInsert)(s.text)} title={s.text} className="text-[13px] max-w-[180px] truncate text-ink-700 dark:text-zinc-200 hover:text-ink-900 dark:hover:text-white">
                      {s.text}
                    </button>
                    {onDeleteSnippet && (
                      <button onClick={() => onDeleteSnippet(s.id)} aria-label="Delete snippet" className="w-5 h-5 grid place-items-center rounded text-[12px] text-ink-500 hover:text-red-600">
                        ✕
                      </button>
                    )}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-ink-500 dark:text-zinc-400">
                Highlight text and tap Save selection to reuse it anytime.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  )
}
