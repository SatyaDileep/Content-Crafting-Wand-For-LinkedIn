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
    <div className="space-y-4">
      {/* Action row: viewport switcher (left) + copy & single primary CTA (right) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex p-0.5 rounded-lg bg-surface dark:bg-surface-dark border border-line dark:border-line-dark"
          role="radiogroup"
          aria-label="Preview width"
        >
          {([
            { id: "desktop" as const, label: "Desktop" },
            { id: "mobile" as const, label: "Mobile" },
          ]).map(v => (
            <button
              key={v.id}
              role="radio"
              aria-checked={viewport === v.id}
              onClick={() => setViewport(v.id)}
              className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-[background-color,color] duration-150 ${
                viewport === v.id
                  ? "bg-canvas dark:bg-surface-dark-subtle text-ink-900 dark:text-zinc-100"
                  : "text-ink-500 dark:text-zinc-400 hover:text-ink-900 dark:hover:text-zinc-200"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onCopy}
            className={`inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg border text-[13px] font-medium transition-[background-color,border-color,color] duration-150 min-w-[100px] ${
              copied
                ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                : "bg-surface dark:bg-surface-dark border-line dark:border-line-dark text-ink-900 dark:text-zinc-100 hover:bg-surface-subtle dark:hover:bg-surface-dark-subtle"
            }`}
          >
            {copied ? "Copied" : "Copy text"}
          </button>
          <button
            onClick={onShare}
            className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-linkedin text-white text-[13px] font-semibold hover:bg-linkedin-dark transition-[background-color,transform] duration-150 active:scale-[0.98]"
          >
            <LinkedInIcon size={13} /> Post to LinkedIn
          </button>
        </div>
      </div>

      {/* Quiet fold + local score bar (single surface, hairline divider) */}
      <div className="border-y border-line dark:border-line-dark py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className={!fold.isFolded ? "text-emerald-700 dark:text-emerald-400 font-medium" : fold.isEarlyFold ? "text-amber-800 dark:text-amber-300 font-medium" : "text-ink-700 dark:text-zinc-300"}>
            {!fold.isFolded
              ? "Full post stays visible before the fold"
              : fold.isEarlyFold
                ? `Line break folds early at ${fold.charsUsed} characters`
                : `Folds behind “see more” at ${fold.charsUsed} characters`}
          </span>
          <div className="flex items-center gap-3 shrink-0 tabular-nums text-ink-500 dark:text-zinc-400">
            <span>{words} words</span>
            <span>{hashtags} hashtags</span>
            <button
              onClick={onToggleScore}
              aria-expanded={scoreOpen}
              className="font-semibold text-ink-900 dark:text-zinc-100 hover:text-linkedin dark:hover:text-blue-400 transition-colors duration-150"
            >
              Score {postScore.score}/100 {scoreOpen ? "▴" : "▾"}
            </button>
          </div>
        </div>
        {scoreOpen && (
          <div className="mt-2.5 pt-2.5 border-t border-line/70 dark:border-line-dark text-[13px] leading-relaxed text-ink-700 dark:text-zinc-300 space-y-1">
            {postScore.tips.length > 0 ? (
              postScore.tips.map((tip, i) => <div key={i}>• {tip}</div>)
            ) : (
              <div className="text-emerald-700 dark:text-emerald-400">Strong hook, scannable layout, clear ending, and accessible formatting.</div>
            )}
            <div className="text-ink-500 dark:text-zinc-400 tabular-nums pt-0.5">
              Reading level: Grade {postScore.grade}
              {postScore.unicodePct > 0 ? ` · Styled Unicode: ${postScore.unicodePct}%` : ""}
              {postScore.unicodePct > 20 ? " (screen readers read styled characters verbosely)" : ""}
            </div>
          </div>
        )}
      </div>

      {/* LinkedIn feed card */}
      <div className={`mx-auto transition-[max-width] duration-200 ${viewport === "mobile" ? "max-w-[375px]" : "max-w-[560px]"}`}>
        <article className="font-preview rounded-xl border border-[#DCE0E5] dark:border-line-dark overflow-hidden bg-surface dark:bg-surface-dark shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="p-4 flex gap-3">
            <img src={avatar} alt="" className="w-12 h-12 rounded-full object-cover shrink-0 ring-1 ring-black/5" />
            <div className="min-w-0 flex-1 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-[14px] leading-tight text-ink-900 dark:text-zinc-100 truncate">{name || "Your Name"}</div>
                <div className="text-[13px] text-ink-500 dark:text-zinc-400 leading-snug line-clamp-1 mt-0.5">{headline || "Your headline"}</div>
                <div className="text-[13px] text-ink-500 dark:text-zinc-400 leading-snug mt-0.5">Now · Public</div>
              </div>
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
                className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-[13px] font-semibold text-linkedin dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors duration-150 shrink-0"
              >
                + Follow
              </a>
            </div>
          </div>

          <div className="px-4 pb-4 text-[14px] leading-[1.6] break-words text-ink-900 dark:text-zinc-100">
            {!expanded && pastFold ? (
              <div>
                <span className="whitespace-pre-wrap inline" dangerouslySetInnerHTML={{ __html: markdownToHtml(beforeFold.trimEnd()) }} />
                <button
                  onClick={() => setExpanded(true)}
                  className="inline text-ink-500 dark:text-zinc-400 hover:text-linkedin hover:underline text-[14px] font-medium ml-1"
                >
                  …see more
                </button>
              </div>
            ) : (
              <>
                <span className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: markdownToHtml(content || "Start typing on the left to preview your post.") }} />
                {expanded && pastFold && (
                  <button
                    onClick={() => setExpanded(false)}
                    className="ml-1.5 text-ink-500 dark:text-zinc-400 hover:underline text-[14px] font-medium"
                  >
                    Show less
                  </button>
                )}
              </>
            )}
          </div>

          <div className="px-4 py-2.5 flex items-center justify-between text-[13px] text-ink-500 dark:text-zinc-400 border-t border-line dark:border-line-dark">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="w-4 h-4 rounded-full bg-linkedin grid place-items-center text-white text-[9px]">👍</span>
              <span>Be the first to react</span>
            </span>
            <span className="tabular-nums">0 comments</span>
          </div>

          <div className="grid grid-cols-4 border-t border-line dark:border-line-dark">
            {["Like", "Comment", "Repost", "Send"].map(lab => (
              <span key={lab} className="py-2.5 flex items-center justify-center text-ink-500 dark:text-zinc-400 font-medium text-[13px]">
                {lab}
              </span>
            ))}
          </div>
        </article>
      </div>
    </div>
  )
}
