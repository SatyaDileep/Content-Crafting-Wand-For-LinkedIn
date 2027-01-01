import { useEffect, useState } from "react"
import { useAuth } from "../lib/auth"
import { GEMINI_MODELS, GROQ_MODELS, PROVIDER_LABELS, PROVIDER_KEY_URLS, DEFAULT_OPENAI_BASE, callAIWithPrompt, type AIProviderType } from "../lib/gemini"
import {
  DEFAULT_PROMPT_TEMPLATES,
  PROMPT_LABELS,
  VALID_AI_ACTIONS,
  loadCustomPrompts,
  saveCustomPrompts,
  type AIAction,
} from "../lib/prompts"
import { track } from "../lib/telemetry"
import { inputCls } from "../lib/ui"

type TestState = { s: "idle" | "testing" | "ok" | "err"; m: string }

export type SettingsTab = "profile" | "ai"

type ProfileProps = {
  name: string
  setName: (v: string) => void
  headline: string
  setHeadline: (v: string) => void
  avatar: string
  setAvatar: (v: string) => void
  linkedinUrl: string
  setLinkedinUrl: (v: string) => void
}

export default function SettingsModal({
  open,
  onClose,
  initialTab = "profile",
  profile,
}: {
  open: boolean
  onClose: () => void
  initialTab?: SettingsTab
  profile: ProfileProps
}) {
  const { user, aiProvider, setAiProvider, aiKey, setAiKey, aiModel, setAiModel, aiBase, setAiBase, hostedAi } = useAuth()
  const [tab, setTab] = useState<SettingsTab>(initialTab)
  const [showKey, setShowKey] = useState(false)
  const [test, setTest] = useState<TestState>({ s: "idle", m: "" })
  const [selectedAction, setSelectedAction] = useState<AIAction>("format")
  const [customPrompts, setCustomPrompts] = useState<Partial<Record<AIAction, string>>>(() => loadCustomPrompts())
  const [promptSaved, setPromptSaved] = useState(false)

  useEffect(() => {
    if (open) setTab(initialTab)
  }, [open, initialTab])

  if (!open) return null

  const keyUrl = PROVIDER_KEY_URLS[aiProvider]
  const changed = () => setTest({ s: "idle", m: "" })
  const activePromptValue = customPrompts[selectedAction] ?? DEFAULT_PROMPT_TEMPLATES[selectedAction]
  const isPromptCustomized =
    typeof customPrompts[selectedAction] === "string" &&
    customPrompts[selectedAction]!.trim() !== DEFAULT_PROMPT_TEMPLATES[selectedAction]

  function updatePrompt(val: string) {
    setCustomPrompts(prev => ({ ...prev, [selectedAction]: val }))
    setPromptSaved(false)
  }

  function savePrompt() {
    saveCustomPrompts(customPrompts)
    setPromptSaved(true)
    track("prompt_customize", { action: selectedAction })
    setTimeout(() => setPromptSaved(false), 1800)
  }

  function resetPrompt() {
    const next = { ...customPrompts }
    delete next[selectedAction]
    setCustomPrompts(next)
    saveCustomPrompts(next)
    setPromptSaved(true)
    setTimeout(() => setPromptSaved(false), 1800)
  }

  async function testConnection() {
    if (!aiKey.trim()) { setTest({ s: "err", m: "Add your key first, then test." }); return }
    setTest({ s: "testing", m: "Contacting provider…" })
    const t0 = Date.now()
    try {
      await callAIWithPrompt("Reply with the single word: OK", { provider: aiProvider, apiKey: aiKey.trim(), model: aiModel, baseUrl: aiBase })
      track("ai_test_success", { provider: aiProvider })
      setTest({ s: "ok", m: `✓ Connected — ${PROVIDER_LABELS[aiProvider]} replied in ${Date.now() - t0}ms` })
    } catch (e: any) {
      track("ai_test_error", { provider: aiProvider })
      setTest({ s: "err", m: e?.message || "Connection failed" })
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Settings" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="w-full max-w-[500px] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="font-display font-semibold text-[18px] text-gray-900 dark:text-zinc-100">Settings</div>
          <button onClick={onClose} className="w-8 h-8 grid place-items-center rounded-full border border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition">
            <span aria-hidden="true">✕</span>
            <span className="sr-only">Close settings</span>
          </button>
        </div>

        {/* Simple tab switcher: Profile | AI */}
        <div className="mt-4 flex p-0.5 rounded-lg bg-canvas dark:bg-surface-dark-subtle" role="tablist" aria-label="Settings sections">
          {([
            { id: "profile" as const, label: "Profile" },
            { id: "ai" as const, label: "AI (optional)" },
          ]).map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-1.5 rounded-md text-[13px] font-medium transition-[background-color,color] duration-150 ${
                tab === t.id
                  ? "bg-surface dark:bg-surface-dark text-ink-900 dark:text-zinc-100 shadow-xs font-semibold"
                  : "text-ink-500 dark:text-zinc-400 hover:text-ink-900 dark:hover:text-zinc-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "profile" ? (
          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="prof-name" className="block text-[13px] font-medium text-ink-900 dark:text-zinc-200 mb-1">Your name</label>
              <input id="prof-name" value={profile.name} onChange={e => profile.setName(e.target.value)} placeholder="Your name" className={inputCls} />
            </div>
            <div>
              <label htmlFor="prof-headline" className="block text-[13px] font-medium text-ink-900 dark:text-zinc-200 mb-1">Headline</label>
              <input id="prof-headline" value={profile.headline} onChange={e => profile.setHeadline(e.target.value)} placeholder="Role · Writing in public" className={inputCls} />
            </div>
            <div>
              <label htmlFor="prof-photo" className="block text-[13px] font-medium text-ink-900 dark:text-zinc-200 mb-1">Photo URL (optional)</label>
              <input id="prof-photo" value={profile.avatar} onChange={e => profile.setAvatar(e.target.value)} placeholder="https://…" className={inputCls} />
            </div>
            <div>
              <label htmlFor="prof-url" className="block text-[13px] font-medium text-ink-900 dark:text-zinc-200 mb-1">LinkedIn profile URL (optional)</label>
              <input id="prof-url" value={profile.linkedinUrl} onChange={e => profile.setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/…" className={inputCls} />
            </div>
            <p className="text-[12px] leading-relaxed text-ink-500 dark:text-zinc-400">
              {user
                ? "Synced privately to your account so your preview follows you across devices. Never shared publicly."
                : "Saved only in this browser while signed out. Sign in with Google to sync your preview across devices."}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {hostedAi.enabled && !aiKey ? (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-xs leading-5 text-emerald-800 dark:text-emerald-300">
                {hostedAi.requiresAuth && !user ? (
                  <><b>Sign in with Google for free AI</b> (up to {hostedAi.limitPerDay ?? 20}/day). Or add your own key below.</>
                ) : (
                  <><b>No key needed — free AI is ready</b> (up to {hostedAi.limitPerDay ?? 20}/day). Optionally add your own key below.</>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-xs leading-5 text-emerald-800 dark:text-emerald-300">
                <b>Completely optional.</b> Everything works without AI. If you add a key, it stays saved only in this browser.
              </div>
            )}

            <div className="rounded-xl border border-line dark:border-line-dark bg-surface-subtle dark:bg-surface-dark-subtle p-4 space-y-3">
              <div>
                <label htmlFor="ai-provider" className="text-[13px] font-medium text-ink-900 dark:text-zinc-200">Service</label>
                <select id="ai-provider" aria-label="AI service" value={aiProvider} onChange={e => { setAiProvider(e.target.value as AIProviderType); changed() }} className={`${inputCls} cursor-pointer mt-1.5`}>
                  {(Object.keys(PROVIDER_LABELS) as AIProviderType[]).map(p => (
                    <option key={p} value={p}>{PROVIDER_LABELS[p]}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ai-key" className="text-[13px] font-medium text-ink-900 dark:text-zinc-200">Your key</label>
                <div className="relative mt-1.5">
                  <input id="ai-key" aria-label={`Key for ${PROVIDER_LABELS[aiProvider]}`} value={aiKey}
                    onChange={e => { setAiKey(e.target.value); changed() }}
                    onBlur={() => { if (aiKey !== aiKey.trim()) setAiKey(aiKey.trim()) }}
                    placeholder={aiProvider === "gemini" ? "AIza..." : aiProvider === "groq" ? "gsk_..." : aiProvider === "anthropic" ? "sk-ant-..." : "sk-..."}
                    type={showKey ? "text" : "password"} autoComplete="off" spellCheck={false} className={`${inputCls} pr-11 font-mono`} />
                  <button type="button" onClick={() => setShowKey(v => !v)} title={showKey ? "Hide key" : "Show key"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-lg text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 text-sm">
                    <span aria-hidden="true">{showKey ? "🙈" : "👁"}</span><span className="sr-only">{showKey ? "Hide key" : "Show key"}</span>
                  </button>
                </div>
                <div className="text-[12px] mt-1.5 text-ink-500 dark:text-zinc-400">
                  No key yet?{" "}
                  <a href={keyUrl.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-linkedin dark:text-blue-300 hover:underline">Get a free key at {keyUrl.label} ↗</a>
                </div>
              </div>

              <details className="pt-1">
                <summary className="text-[12px] font-medium text-ink-500 dark:text-zinc-400 cursor-pointer hover:text-ink-900 dark:hover:text-zinc-200 select-none">
                  Advanced options
                </summary>
                <div className="mt-3 space-y-3">
                  <div>
                    <label htmlFor="ai-model" className="text-xs font-medium text-gray-600 dark:text-zinc-300">Model</label>
                    {aiProvider === "gemini" ? (
                      <select id="ai-model" aria-label="Model" value={aiModel} onChange={e => { setAiModel(e.target.value); changed() }} className={`${inputCls} cursor-pointer mt-1.5`}>
                        {GEMINI_MODELS.map(m => (<option key={m.id} value={m.id}>{m.label}</option>))}
                      </select>
                    ) : aiProvider === "groq" ? (
                      <select id="ai-model" aria-label="Model" value={aiModel} onChange={e => { setAiModel(e.target.value); changed() }} className={`${inputCls} cursor-pointer mt-1.5`}>
                        {GROQ_MODELS.map(m => (<option key={m.id} value={m.id}>{m.label}</option>))}
                      </select>
                    ) : aiProvider === "anthropic" ? (
                      <input id="ai-model" aria-label="Model" value={aiModel} onChange={e => { setAiModel(e.target.value); changed() }} placeholder="claude-sonnet-5-6" className={`${inputCls} mt-1.5`} />
                    ) : (
                      <input id="ai-model" aria-label="Model" value={aiModel} onChange={e => { setAiModel(e.target.value); changed() }} placeholder={aiProvider === "openrouter" ? "meta-llama/llama-3.3-70b-instruct" : "gpt-4o-mini"} className={`${inputCls} mt-1.5`} />
                    )}
                  </div>

                  {(aiProvider === "openai" || aiProvider === "openrouter") && (
                    <div>
                      <label htmlFor="ai-base" className="text-xs font-medium text-gray-600 dark:text-zinc-300">Server address</label>
                      <input id="ai-base" aria-label="Server address" value={aiBase} onChange={e => { setAiBase(e.target.value); changed() }} placeholder={aiProvider === "openrouter" ? "https://openrouter.ai/api/v1" : DEFAULT_OPENAI_BASE} className={`${inputCls} mt-1.5`} />
                      <div className="text-[11px] text-gray-500 dark:text-zinc-400 mt-1">Leave default unless you use a custom service.</div>
                    </div>
                  )}
                </div>
              </details>

              {/* View & tweak AI prompts */}
              <details className="pt-1 border-t border-line dark:border-line-dark">
                <summary className="pt-2 text-[12px] font-medium text-ink-500 dark:text-zinc-400 cursor-pointer hover:text-ink-900 dark:hover:text-zinc-200 select-none">
                  View &amp; tweak prompts
                </summary>
                <div className="mt-3 space-y-2.5">
                  <select
                    aria-label="Choose AI action prompt"
                    value={selectedAction}
                    onChange={e => { setSelectedAction(e.target.value as AIAction); setPromptSaved(false) }}
                    className={`${inputCls} cursor-pointer`}
                  >
                    {VALID_AI_ACTIONS.map(action => (
                      <option key={action} value={action}>
                        {PROMPT_LABELS[action]}{customPrompts[action] ? " (custom)" : ""}
                      </option>
                    ))}
                  </select>
                  <textarea
                    aria-label="Prompt template"
                    value={activePromptValue}
                    onChange={e => updatePrompt(e.target.value)}
                    rows={7}
                    className={`${inputCls} font-mono text-[12px] leading-relaxed resize-y`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-ink-500 dark:text-zinc-400">
                      Use <code>{"{{text}}"}</code> where your post goes. Saved in this browser.
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isPromptCustomized && (
                        <button type="button" onClick={resetPrompt} className="text-[12px] px-2.5 py-1 rounded-lg border border-line dark:border-line-dark text-ink-700 dark:text-zinc-300">
                          Reset
                        </button>
                      )}
                      <button type="button" onClick={savePrompt} className="text-[12px] font-semibold px-3 py-1 rounded-lg bg-linkedin text-white hover:bg-linkedin-dark">
                        {promptSaved ? "Saved ✓" : "Save prompt"}
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-ink-500 dark:text-zinc-400">
                    Custom prompts apply when you use your own key. Hosted free AI uses our built-in safe prompts.
                  </p>
                </div>
              </details>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {aiKey && <button onClick={() => { setAiKey(""); changed() }} className="text-xs px-3 py-1.5 rounded-full border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition">Clear key</button>}
                <button onClick={testConnection} disabled={test.s === "testing" || !aiKey.trim()}
                  className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#0A66C2] text-white hover:bg-[#004182] disabled:opacity-40 transition">
                  {test.s === "testing" ? "Testing…" : "Test connection"}
                </button>
              </div>
              {test.s === "ok" && (
                <div role="status" className="text-xs px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">{test.m}</div>
              )}
              {test.s === "err" && (
                <div role="alert" className="text-xs px-2.5 py-1.5 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">{test.m}</div>
              )}
            </div>
          </div>
        )}

        <button onClick={onClose} className="mt-5 w-full py-2.5 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-semibold active:scale-[0.98] transition">Done</button>
      </div>
    </div>
  )
}
