import { markdownToHtml } from "../lib/unicode"
import type { FoldResult, ViewportId } from "../lib/fold"
import type { PostScore } from "../lib/score"
import { LinkedInIcon } from "./Icons"

type Props = {
  viewport: ViewportId
  setViewport: (v: ViewportId) => void
  copied: boolean
  onCopy: () => void
  onShare: () => void
  fold: FoldResult
  words: number
  hashtags: number
  postScore: PostScore
  scoreOpen: boolean
  onToggleScore: () => void
  content: string
  expanded: boolean
  setExpanded: (v: boolean) => void
  name: string
  headline: string
  avatar: string
  linkedinUrl: string
  onEditProfile: () => void
}

export default function FeedPreview({
  viewport,
  setViewport,
  copied,
  onCopy,
  onShare,
  fold,
  words,
  hashtags,
  postScore,
  scoreOpen,
  onToggleScore,
  content,
  expanded,
  setExpanded,
  name,
  headline,
  avatar,
  linkedinUrl,
  onEditProfile,
}: Props) {
  const beforeFold = fold.visible
  const pastFold = fold.isFolded

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 rounded-full bg-gray-100 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700" role="group" aria-label="Preview width">
            {(["desktop", "mobile"] as const).map(v => (
              <button
                key={v}
                onClick={() => setViewport(v)}
                aria-label={v === "desktop" ? "Desktop preview (560px)" : "Mobile preview (375px)"}
                title={v === "desktop" ? "Desktop (560px)" : "Mobile (375px)"}
                aria-pressed={viewport === v}
                className={`inline-flex items-center justify-center w-8 h-7 rounded-full transition ${viewport === v ? "bg-[#0A66C2] text-white shadow" : "text-gray-700 dark:text-zinc-300 hover:bg-gray-200/70 dark:hover:bg-zinc-700"}`}
              >
                {v === "desktop" ? (
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="3" width="20" height="14" rx="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                  </svg>
                ) : (
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="6" y="2" width="12" height="20" rx="2" />
                    <line x1="12" y1="18" x2="12.01" y2="18" />
                  </svg>
                )}
              </button>
            ))}
          </div>
          <button
            onClick={onCopy}
            className={`inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-4 py-1.5 rounded-full border transition active:scale-95 min-w-[96px] ${copied ? "bg-emerald-500 border-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.6)]" : "bg-white dark:bg-zinc-900 border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800"}`}
          >
            {copied ? "✓ Copied!" : "📋 Copy"}
          </button>
          <button
            onClick={onShare}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-4 py-1.5 rounded-full bg-[#0A66C2] text-white hover:bg-[#004182] transition active:scale-95 min-w-[128px]"
          >
            <LinkedInIcon size={12} /> Post to LinkedIn
          </button>
        </div>
      </div>

      <div
        className={`rounded-xl border transition ${!fold.isFolded
          ? "bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-800"
          : fold.isEarlyFold
            ? "bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800"
            : "bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-800"}`}
      >
        <div className={`flex items-center justify-between gap-2 text-[11px] px-3 py-2 ${!fold.isFolded ? "text-emerald-700 dark:text-emerald-400" : fold.isEarlyFold ? "text-amber-800 dark:text-amber-200" : "text-gray-700 dark:text-zinc-300"}`}>
          <span>{!fold.isFolded ? "✓ Entire post stays visible" : fold.isEarlyFold ? `✂️ Cuts early at a line break — ${fold.charsUsed} chars visible` : `✂️ “…see more” after ${fold.charsUsed} chars`}</span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-gray-500 dark:text-zinc-400 tabular-nums" title="Words and hashtags">{words}w · #{hashtags}</span>
            <button
              onClick={onToggleScore}
              aria-expanded={scoreOpen}
              title="Local post check: hook, structure, readability & screen-reader accessibility"
              className={`px-2 py-0.5 rounded-full border font-semibold tabular-nums transition ${postScore.score >= 80 ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300" : postScore.score >= 60 ? "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300" : "bg-gray-50 dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300"}`}
            >
              {postScore.score}/100 · G{postScore.grade}
            </button>
          </div>
        </div>
        {scoreOpen && (
          <div className="px-3 pb-2.5 pt-2 border-t border-gray-200/70 dark:border-zinc-800 text-[11px] text-gray-600 dark:text-zinc-300 space-y-1">
            {postScore.tips.length > 0 ? (
              postScore.tips.map((tip, i) => <div key={i}>• {tip}</div>)
            ) : (
              <div className="text-emerald-700 dark:text-emerald-400">✓ Strong hook, scannable layout, clear ending, and clean readability.</div>
            )}
            {postScore.unicodePct > 0 && (
              <div className="text-[10px] text-gray-500 dark:text-zinc-400 pt-0.5">
                Styled Unicode: {postScore.unicodePct}% of rendered text{postScore.unicodePct > 20 ? " (screen readers announce styled symbols verbosely)" : ""}.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Feed card */}
      <div className={`mx-auto transition-all ${viewport === "mobile" ? "max-w-[375px]" : "max-w-[560px]"}`}>
        <div className="font-preview rounded-xl border border-[#e0dfdc] dark:border-zinc-800 overflow-hidden shadow-sm bg-white dark:bg-zinc-900">
          <div className="p-3 flex gap-3">
            <img src={avatar} alt="avatar" className="w-12 h-12 rounded-full object-cover shrink-0 ring-1 ring-black/5" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[14px] leading-tight text-gray-900 dark:text-zinc-100 truncate">{name || "Your Name"}</div>
                  <div className="text-[12px] text-gray-700 dark:text-zinc-300 leading-tight line-clamp-1">{headline || "Your headline"}</div>
                  <div className="text-[12px] text-gray-700 dark:text-zinc-300 flex items-center gap-1 mt-0.5">now · 🌐</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={linkedinUrl || "#"}
                    target={linkedinUrl ? "_blank" : undefined}
                    rel={linkedinUrl ? "noopener noreferrer" : undefined}
                    onClick={e => {
                      if (!linkedinUrl) {
                        e.preventDefault()
                        onEditProfile()
                      }
                    }}
                    className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#0A66C2] dark:border-blue-400 text-[#0A66C2] dark:text-blue-300 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950 transition"
                  >
                    + Follow
                  </a>
                  <button className="w-8 h-8 grid place-items-center text-gray-700 dark:text-zinc-300 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 transition">⋯</button>
                </div>
              </div>
            </div>
          </div>

          <div className="px-3 pb-3 text-[14px] leading-[1.6] break-words text-gray-900 dark:text-zinc-100">
            {!expanded && pastFold ? (
              <div className="space-y-1">
                <span className="whitespace-pre-wrap inline" dangerouslySetInnerHTML={{ __html: markdownToHtml(beforeFold) }} />
                <button onClick={() => setExpanded(true)} className="inline text-gray-500 dark:text-zinc-400 hover:text-[#0A66C2] hover:underline text-[14px] font-medium ml-1">…see more</button>
              </div>
            ) : (
              <>
                <span className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: markdownToHtml(content || "Your post will appear here…") }} />
                {expanded && pastFold && (
                  <button onClick={() => setExpanded(false)} className="ml-1 text-gray-700 dark:text-zinc-300 hover:underline text-[14px]">Show less</button>
                )}
              </>
            )}
          </div>

          <div className="px-3 pb-2 flex items-center justify-between text-[12px] text-gray-700 dark:text-zinc-300 border-t border-gray-200 dark:border-zinc-800 pt-2">
            <div className="flex items-center gap-1">
              <span className="w-5 h-5 rounded-full bg-[#0A66C2] grid place-items-center text-white text-[10px]">👍</span>
              <span className="w-5 h-5 rounded-full bg-red-500 grid place-items-center text-white text-[10px] -ml-1">❤️</span>
            </div>
            <div>0 comments · 0 reposts</div>
          </div>

          <div className="grid grid-cols-4 border-t border-gray-200 dark:border-zinc-800 text-sm">
            {["👍 Like", "💬 Comment", "↗ Repost", "✉ Send"].map(lab => (
              <button key={lab} className="py-2.5 flex items-center justify-center gap-1.5 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-600 dark:text-zinc-400 font-medium text-xs transition">
                {lab}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
