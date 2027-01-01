import { useEffect, useState } from "react"
import { callAI, PROVIDER_LABELS, type GeminiAction, type AIProviderType } from "../lib/gemini"
import { useAuth } from "../lib/auth"
import { track } from "../lib/telemetry"

type SimpleAction = Exclude<GeminiAction, "generateThought" | "generateTitleHeader">

const AI_ACTIONS: { a: SimpleAction; label: string; icon: string }[] = [
  { a: "format", label: "Format", icon: "B" },
  { a: "improve", label: "Improve", icon: "✨" },
  { a: "emojis", label: "Add emojis", icon: "😊" },
  { a: "professional", label: "Professional", icon: "💼" },
  { a: "hashtags", label: "Hashtags", icon: "#" },
  { a: "hook", label: "Hook lines", icon: "🎣" },
  { a: "ending", label: "Endings", icon: "🏁" },
  { a: "defluff", label: "De-fluff", icon: "✂️" },
  { a: "extractQuote", label: "Pull quote", icon: "💬" },
]

const IMPROVE_PRESETS = [
  "Stronger hook in the first line",
  "Fix grammar & tighten clarity",
  "Make it concise & punchy",
  "More storytelling / viral tone",
  "Make it more professional",
  "Add a compelling CTA",
]

const PROVIDER_COLORS: Record<AIProviderType, string> = {
  gemini: "#4285F4",
  groq: "#F55036",
  openai: "#10A37F",
  anthropic: "#D4A574",
  openrouter: "#8B5CF6",
}

function Spinner({ size = 12 }: { size?: number }) {
  return (
    <span className="inline-block animate-spin rounded-full border-2 border-current border-t-transparent" style={{ width: size, height: size }} />
  )
}

function MenuItem({ a, label, icon, loading, onClick }: { a: SimpleAction; label: string; icon: string; loading: SimpleAction | null; onClick: (a: SimpleAction) => void }) {
  const isLoading = loading === a
  return (
    <button disabled={!!loading} onClick={() => onClick(a)} role="menuitem"
      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-[13px] font-medium text-gray-800 dark:text-zinc-100 hover:bg-gray-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition">
      <span aria-hidden="true" className={`w-5 text-center text-sm leading-none shrink-0 ${a === "format" ? "font-serif font-bold" : ""}`}>{icon}</span>
      <span className="flex-1">{label}</span>
      {isLoading && <Spinner />}
    </button>
  )
}

function normalizePost(t: string): string {
  t = t.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n")
  t = t.replace(/\n\n([•\-*] )/g, "\n$1")
  t = t.replace(/\n{2,}#/g, "\n#")
  const lines = t.split("\n")
  const out: string[] = []
  let blankStreak = 0
  for (const line of lines) {
    const isBlank = line.trim() === ""
    if (isBlank) { blankStreak++; if (blankStreak > 1) continue }
    else blankStreak = 0
    out.push(line)
  }
  t = out.join("\n").trim()
  if ((t.match(/\n\n/g) || []).length > 4) {
    const parts = t.split(/\n\n/)
    t = parts.slice(0, 5).join("\n\n") + (parts.length > 5 ? "\n\n" + parts.slice(5).join(" ") : "")
  }
  return t
}
function cleanOutput(text: string, isHashtags: boolean): string {
  const t = text.replace(/\r\n/g, "\n")
  if (isHashtags) return t.replace(/\n+/g, " ").replace(/\s{2,}/g, " ").replace(/^[^#]*?(#)/, "$1").trim()
  return normalizePost(t)
}

export default function AiBar({
  text,
  onResult,
  onBusy,
  onOpenSettings,
  onRequireSignIn,
}: {
  text: string
  onResult: (t: string) => void
  onBusy?: (msg: string | null) => void
  onOpenSettings?: () => void
  onRequireSignIn?: (reason: string) => void
}) {
  const { user, aiProvider, aiKey, aiModel, aiBase, hostedAi, getAccessToken } = useAuth()
  const [loading, setLoading] = useState<SimpleAction | null>(null)
  const [error, setError] = useState("")
  const [info, setInfo] = useState("")
  const [improveOpen, setImproveOpen] = useState(false)
  const [improveChoice, setImproveChoice] = useState("")
  const [improveCustom, setImproveCustom] = useState("")
  const [pending, setPending] = useState<{ action: SimpleAction; before: string; after: string } | null>(null)
  const [picker, setPicker] = useState<{ action: "hook" | "ending"; options: string[] } | null>(null)
  const [history, setHistory] = useState<string[]>([])
  const [menuOpen, setMenuOpen] = useState(false)

  const hostedNeedsSignIn = !aiKey && hostedAi.enabled && !!hostedAi.requiresAuth && !user
  const canUseAi = !!aiKey || hostedAi.enabled
  const activeProvider: AIProviderType = aiKey ? aiProvider : (hostedAi.provider ?? aiProvider)

  useEffect(() => {
    if (!menuOpen && !picker) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setMenuOpen(false); setPicker(null) }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [menuOpen, picker])

  async function run(a: SimpleAction) {
    setMenuOpen(false)
    if (hostedNeedsSignIn && onRequireSignIn) {
      onRequireSignIn("Sign in with Google to use free AI (no key needed). Or add your own key in Settings.")
      return
    }
    if (a === "improve") { setImproveOpen(true); return }
    await execAI(a)
  }

  async function execAI(a: SimpleAction, customInstruction?: string) {
    setError("")
    setInfo("")
    if (hostedNeedsSignIn && onRequireSignIn) {
      onRequireSignIn("Sign in with Google to use free AI (no key needed). Or add your own key in Settings.")
      return
    }
    if (!canUseAi) { setError("Add your own API key in Settings to enable AI, or use all editing, preview, and card tools free without AI."); return }
    if (!text.trim()) { setError("Write something first."); return }
    track("ai_click", { action: a, provider: activeProvider, hosted: !aiKey, has_custom: !!customInstruction })
    if (a === "emojis") track("emoji_ai_click", { provider: activeProvider })
    const busyMsg = a === "hashtags" ? "Finding best hashtags…" : a === "emojis" ? "Adding emojis…" : a === "professional" ? "Polishing tone…" : a === "format" ? "Formatting bold & italics…" : a === "hook" ? "Writing hooks…" : a === "ending" ? "Writing endings…" : "Improving post…"
    setLoading(a); onBusy?.(busyMsg)
    try {
      const settings = { provider: aiProvider, apiKey: aiKey, model: aiModel, baseUrl: aiBase }
      const accessToken = !aiKey && hostedAi.enabled ? await getAccessToken() : null
      const res = await callAI(a, text, settings, {
        hostedEnabled: hostedAi.enabled,
        instruction: customInstruction,
        accessToken,
      })
      const raw = res.text
      const cleaned = cleanOutput(raw, a === "hashtags")
      const statusLabel = res.hosted
        ? `⚡ Free hosted AI${typeof res.remaining === "number" ? ` · ${res.remaining} left today` : ""}`
        : `⚡ ${PROVIDER_LABELS[res.source]} (your key)`
      if (a === "hook" || a === "ending") {
        const lines = raw
          .replace(/\r\n/g, "\n")
          .split("\n")
          .map(l => l.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, "").trim().replace(/^["']|["']$/g, ""))
          .filter(Boolean)
          .slice(0, 5)
        if (lines.length === 0) { setInfo(`No ${a === "hook" ? "hooks" : "endings"} came back — try again.`); return }
        track("ai_success", { action: a, provider: res.source, hosted: !!res.hosted })
        setInfo(statusLabel)
        setPicker({ action: a, options: lines })
        return
      }
      let next = cleaned
      if (a === "hashtags") {
        const sep = text.trim().endsWith("\n") ? "" : "\n"
        const alreadyHas = cleaned.split(/\s+/).every(tok => text.includes(tok))
        if (alreadyHas) { setInfo("Those hashtags are already in your post."); return }
        next = text.trimEnd() + sep + cleaned
      }
      track("ai_success", { action: a, provider: res.source, hosted: !!res.hosted })
      setInfo(statusLabel)
      setPending({ action: a, before: text, after: next })
    } catch (e: any) { track("ai_error", { action: a, provider: activeProvider, hosted: !aiKey }); setError(e.message || "Failed") }
    finally { setLoading(null); onBusy?.(null) }
  }

  function pickOption(choice: string) {
    if (!picker) return
    setHistory(h => [text, ...h].slice(0, 10))
    let next: string
    if (picker.action === "hook") {
      const lines = text.split("\n")
      const firstNonEmpty = lines.findIndex(l => l.trim().length > 0)
      if (firstNonEmpty >= 0) {
        lines[firstNonEmpty] = choice
        next = lines.join("\n")
      } else {
        next = choice + "\n\n" + text.trimStart()
      }
    } else {
      next = text.trimEnd() + "\n\n" + choice
    }
    onResult(next)
    track("ai_apply", { action: picker.action, provider: activeProvider })
    setPicker(null)
  }

  function confirmImprove() {
    const instruction = improveCustom.trim() || improveChoice
    if (!instruction) { setError("Pick a style or type how to improve."); return }
    setImproveOpen(false)
    execAI("improve", instruction)
  }

  function applyPending() {
    if (!pending) return
    setHistory(h => [pending.before, ...h].slice(0, 10))
    onResult(pending.after)
    track("ai_apply", { action: pending.action, provider: activeProvider })
    setPending(null)
  }

  function undo() {
    const [prev, ...rest] = history
    if (prev === undefined) return
    onResult(prev)
    setHistory(rest)
    track("ai_undo", { provider: activeProvider })
  }

  if (!canUseAi) {
    return (
      <div className="px-3 py-1.5 bg-surface-subtle dark:bg-surface-dark-subtle border-b border-line dark:border-line-dark flex items-center justify-between gap-2">
        <span className="text-[12px] text-ink-500 dark:text-zinc-400">
          AI helpers are off
        </span>
        <button
          type="button"
          onClick={() => onOpenSettings?.()}
          className="text-[12px] font-medium text-linkedin dark:text-blue-400 hover:underline whitespace-nowrap"
        >
          Turn on AI (optional)
        </button>
      </div>
    )
  }

  return (
    <div className="px-3 py-2 bg-surface-subtle dark:bg-surface-dark-subtle border-b border-line dark:border-line-dark">
      <div className="flex items-center gap-2">
        <div className="relative">
          <button
            onClick={() => setMenuOpen(v => !v)}
            disabled={!!loading}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line dark:border-line-dark bg-surface dark:bg-surface-dark text-[13px] font-semibold text-ink-900 dark:text-zinc-100 hover:border-linkedin/60 disabled:opacity-40 transition-[border-color,background-color,opacity] duration-150"
          >
            {loading ? <Spinner /> : <span aria-hidden="true">✨</span>}
            <span>{loading ? "Working…" : "AI assist"}</span>
            <span aria-hidden="true" className={`text-[11px] text-ink-500 transition-transform duration-150 ${menuOpen ? "rotate-180" : ""}`}>▾</span>
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} aria-hidden="true" />
              <div role="menu" aria-label="AI actions" className="absolute left-0 top-full z-40 mt-1.5 w-56 max-h-[min(70vh,420px)] overflow-y-auto rounded-xl border border-line dark:border-line-dark bg-surface dark:bg-surface-dark shadow-lg p-1.5">
                {AI_ACTIONS.map(({ a, label, icon }) => (
                  <MenuItem key={a} a={a} label={label} icon={icon} loading={loading} onClick={run} />
                ))}
                {!aiKey && (
                  <button onClick={() => { setMenuOpen(false); onOpenSettings?.() }} className="w-full text-left px-2.5 py-2 text-[13px] font-medium text-linkedin dark:text-blue-400 border-t border-line dark:border-line-dark mt-1 hover:bg-canvas dark:hover:bg-surface-dark-subtle rounded-lg transition-colors duration-150">
                    Use your own key
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        {history.length > 0 && (
          <button
            onClick={undo}
            title="Undo last AI change"
            className="inline-flex items-center justify-center h-8 px-2.5 rounded-lg text-[13px] font-medium text-ink-500 dark:text-zinc-400 hover:bg-canvas dark:hover:bg-surface-dark hover:text-ink-900 dark:hover:text-zinc-100 transition-[background-color,color] duration-150"
          >
            Undo ({history.length})
          </button>
        )}
        {aiKey ? (
          <button
            onClick={() => onOpenSettings?.()}
            className="ml-auto text-[13px] font-medium text-ink-500 dark:text-zinc-400 hover:text-ink-900 dark:hover:text-zinc-100 transition-colors duration-150 inline-flex items-center gap-1.5"
            title="Using your own key from this browser."
          >
            <span className="inline-block w-2 h-2 rounded-full" style={{ background: PROVIDER_COLORS[aiProvider] }} />
            {PROVIDER_LABELS[aiProvider]}
          </button>
        ) : (
          <button
            onClick={() => {
              if (hostedNeedsSignIn && onRequireSignIn) {
                onRequireSignIn("Sign in with Google to use free AI (no key needed). Or add your own key in Settings.")
              } else {
                onOpenSettings?.()
              }
            }}
            title={hostedNeedsSignIn ? "Sign in with Google for free AI" : `Free AI (${hostedAi.limitPerDay ?? 20}/day). Click to add your own key.`}
            className="ml-auto text-[13px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1.5"
          >
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
            {hostedNeedsSignIn ? "Sign in for AI" : "Free AI"}
          </button>
        )}
      </div>
      {error && (
        <div className="mt-2 text-[13px] px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200">{error}</div>
      )}
      {info && !error && (
        <div className="mt-2 text-[13px] px-3 py-1.5 rounded-lg bg-canvas dark:bg-surface-dark text-ink-700 dark:text-zinc-300">{info}</div>
      )}

      {picker && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-label={picker.action === "hook" ? "Pick a hook line" : "Pick an ending"} onClick={() => setPicker(null)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 shadow-2xl p-5">
            <div className="font-display font-semibold text-[18px] text-gray-900 dark:text-zinc-100">
              {picker.action === "hook" ? "Pick a hook line" : "Pick an ending"}
            </div>
            <div className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
              {picker.action === "hook" ? "Click one to replace your opening line." : "Click one to append it to the end of your post."}
            </div>
            <div className="mt-4 space-y-2 max-h-[55vh] overflow-y-auto">
              {picker.options.map((opt, idx) => (
                <button key={idx} onClick={() => pickOption(opt)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50/70 dark:bg-zinc-800/70 hover:border-[#0A66C2] hover:bg-blue-50/60 dark:hover:bg-blue-950/40 text-[13px] leading-snug text-gray-800 dark:text-zinc-100 transition flex items-start gap-2.5">
                  <span className="shrink-0 w-5 h-5 rounded-full bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 grid place-items-center text-[10px] font-bold text-[#0A66C2] dark:text-blue-300 mt-0.5">{idx + 1}</span>
                  <span>{opt}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <button onClick={() => setPicker(null)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {pending && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-label="Review AI suggestion" onClick={() => setPending(null)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-2xl rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 shadow-2xl p-5">
            <div className="font-display font-semibold text-[18px] text-gray-900 dark:text-zinc-100">Review AI suggestion</div>
            <div className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
              {AI_ACTIONS.find(x => x.a === pending.action)?.label ?? "Improve"} · {pending.before.length} → {pending.after.length} chars
              ({pending.after.length >= pending.before.length ? "+" : ""}{pending.after.length - pending.before.length})
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">Before</div>
                <div className="max-h-56 overflow-auto whitespace-pre-wrap text-xs leading-5 p-3 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300">{pending.before}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">After</div>
                <div className="max-h-56 overflow-auto whitespace-pre-wrap text-xs leading-5 p-3 rounded-xl border border-[#0A66C2]/40 bg-blue-50/50 dark:bg-blue-950/30 text-gray-900 dark:text-zinc-100">{pending.after}</div>
              </div>
            </div>
            <div className="mt-4 flex gap-2 justify-end">
              <button onClick={() => setPending(null)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300">Discard</button>
              <button onClick={applyPending} className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#0A66C2] text-white hover:bg-[#004182]">Apply suggestion</button>
            </div>
          </div>
        </div>
      )}

      {improveOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-label="Improve post options" onClick={() => setImproveOpen(false)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 shadow-2xl p-5">
            <div className="font-display font-semibold text-[18px] text-gray-900 dark:text-zinc-100">How should we improve your post?</div>
            <div className="text-xs text-gray-500 dark:text-zinc-400 mt-1">Pick a preset or describe exactly what you want.</div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {IMPROVE_PRESETS.map(p => (
                <button key={p} onClick={() => setImproveChoice(p)}
                  className={`text-left px-3 py-2 rounded-xl border text-xs font-medium transition ${improveChoice === p ? "bg-[#0A66C2] text-white border-[#0A66C2]" : "bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-700"}`}>
                  {p}
                </button>
              ))}
            </div>
            <textarea value={improveCustom} onChange={e => setImproveCustom(e.target.value)} placeholder="Or type custom: e.g. 'Make it witty and add bullet takeaways'" rows={2} className="mt-3 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-[#0A66C2] placeholder:text-gray-500" />
            <div className="mt-4 flex gap-2 justify-end">
              <button onClick={() => setImproveOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300">Cancel</button>
              <button onClick={confirmImprove} disabled={loading === "improve"} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold bg-[#0A66C2] text-white hover:bg-[#004182] disabled:opacity-40">
                {loading === "improve" && <Spinner size={12} />}Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
