import { useState } from "react"
import type { Snippet } from "../lib/snippets"

type Props = {
  onWrap: (wrap: string, placeholder?: string) => void
  onInsert: (txt: string) => void
  snippets?: Snippet[]
  onDeleteSnippet?: (id: string) => void
  onCaptureSnippet?: () => void
  onInsertSnippet?: (text: string) => void
}

const btnCls = "p-2 rounded-[4px] border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-700 active:scale-95 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2]/50"

export default function EditorToolbar({ onWrap, onInsert, snippets, onDeleteSnippet, onCaptureSnippet, onInsertSnippet }: Props) {
  const [moreOpen, setMoreOpen] = useState(false)
  return (
    <>
      <div className="px-3 py-2 flex flex-wrap items-center gap-1 border-b border-gray-200/60 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-900/40" role="toolbar" aria-label="Formatting">
        <button aria-label="Bold (Ctrl+B)" title="Bold (Ctrl+B)" onClick={() => onWrap("**")} className={btnCls}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4h8a4 4 0 014 4 4 4 0 01-2 3.5 4.5 4.5 0 014 4.5A4.5 4.5 0 0115.5 20H6z"/></svg></button>
        <button aria-label="Italic (Ctrl+I)" title="Italic (Ctrl+I)" onClick={() => onWrap("*")} className={btnCls}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg></button>
        <button aria-label="Strikethrough" title="Strikethrough" onClick={() => onWrap("~~")} className={btnCls}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 4H9a3 3 0 00-3 3v1h12"/><path d="M8 12h8"/><path d="M16 16a3 3 0 013 3v1H9a3 3 0 01-3-3v-1h12"/></svg></button>
        <button aria-label="Underline (Ctrl+U)" title="Underline (Ctrl+U)" onClick={() => onWrap("__")} className={btnCls}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4v6a6 6 0 006 6 6 6 0 006-6V4"/><path d="M4 20h16"/></svg></button>
        <button aria-label="Monospace" title="Monospace" onClick={() => onWrap("`")} className={btnCls}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></button>
        <div className="w-px h-6 bg-gray-200 dark:bg-zinc-700 mx-1 self-center shrink-0" aria-hidden />
        <button aria-label="Insert bullet" title="Bullet" onClick={() => onInsert("• ")} className={btnCls}><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="2.5"/></svg></button>
        <button aria-label="Insert arrow" title="Arrow" onClick={() => onInsert(" → ")} className={btnCls}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></button>
        <button aria-label="Insert hashtag" title="Hashtag" onClick={() => onInsert(" #")} className={btnCls}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="9" y1="4" x2="7" y2="20"/><line x1="15" y1="4" x2="13" y2="20"/><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/></svg></button>
        <button aria-label="Insert sparkle emoji" title="Emoji" onClick={() => onInsert(" ✨ ")} className={btnCls}><span className="text-[11px] leading-none" aria-hidden>✨</span></button>
        <div className="w-px h-6 bg-gray-200 dark:bg-zinc-700 mx-1 self-center shrink-0" aria-hidden />
        <button aria-expanded={moreOpen} aria-label={moreOpen ? "Fewer symbols" : "More symbols and emojis"} title={moreOpen ? "Fewer symbols" : "More symbols"} onClick={() => setMoreOpen(v => !v)} className={btnCls}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={`transition-transform ${moreOpen ? "rotate-45" : ""}`}><line x1="12" y1="4" x2="12" y2="20"/><line x1="4" y1="12" x2="20" y2="12"/></svg>
        </button>
      </div>
      {moreOpen && (
        <div className="px-3 py-1.5 flex flex-wrap gap-1 bg-white dark:bg-zinc-900 border-b border-gray-200/60 dark:border-zinc-800" role="toolbar" aria-label="Symbols and emojis">
          {["😊", "👉", "✨"].map(e => (
            <button key={e} aria-label={`Insert ${e}`} title={`Insert ${e}`} onClick={() => onInsert(` ${e} `)} className="p-2 text-xs rounded-[4px] border border-gray-200 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-700 active:scale-95 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2]/50">{e}</button>
          ))}
          <div className="w-px h-6 bg-gray-200 dark:bg-zinc-700 mx-1 self-center shrink-0" aria-hidden />
          {["•","◈","◎","→","↳","↓","✓","📌","♻️"].map(s => (
            <button key={s} aria-label={`Insert symbol ${s}`} title={`Insert ${s}`} onClick={() => onInsert(s + " ")} className="p-2 text-xs rounded-[4px] border border-gray-200 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800 active:scale-95 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2]/50">{s}</button>
          ))}
        </div>
      )}
      {moreOpen && (
        <div className="px-3 py-2 bg-white dark:bg-zinc-900 border-b border-gray-200/60 dark:border-zinc-800">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">Snippets</span>
            {onCaptureSnippet && (
              <button onClick={onCaptureSnippet} title="Save the selected text (or the current line) as a reusable snippet" className="text-[11px] font-semibold text-[#0A66C2] dark:text-blue-300 hover:underline">+ Save selection</button>
            )}
          </div>
          {snippets && snippets.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {snippets.map(s => (
                <span key={s.id} className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800">
                  <button onClick={() => (onInsertSnippet ?? onInsert)(s.text)} title={s.text} className="text-[11px] max-w-[180px] truncate text-gray-700 dark:text-zinc-200 hover:text-gray-900 dark:hover:text-white transition">{s.text}</button>
                  {onDeleteSnippet && (
                    <button onClick={() => onDeleteSnippet(s.id)} title="Delete snippet" className="w-4 h-4 grid place-items-center rounded-full text-[9px] text-gray-500 dark:text-zinc-400 hover:bg-red-100 dark:hover:bg-red-950 hover:text-red-600 transition">
                      <span aria-hidden="true">✕</span><span className="sr-only">Delete snippet</span>
                    </button>
                  )}
                </span>
              ))}
            </div>
          ) : (
            <div className="text-[11px] text-gray-500 dark:text-zinc-400">No snippets yet — select text in the editor, then “Save selection”. Sign-offs, CTAs and taglines live here.</div>
          )}
        </div>
      )}
    </>
  )
}
