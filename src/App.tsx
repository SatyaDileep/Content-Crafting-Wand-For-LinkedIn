import { useRef, useState, useMemo, useEffect } from "react"
import { toPng } from "html-to-image"
import { markdownToUnicode, markdownToHtml } from "./lib/unicode"
import { callAI, PROVIDER_LABELS } from "./lib/gemini"
import { useAuth } from "./lib/auth"
import { track } from "./lib/telemetry"
import { shareOnLinkedIn, postViaApi, beginLinkedInLogin, verifyLinkedInState, exchangeLinkedInCode, LINKEDIN_CLIENT_ID } from "./lib/linkedin"
import { getFold, FOLD_CONFIGS } from "./lib/fold"
import { getMetadata } from "./lib/metadata"
import { computePostScore } from "./lib/score"
import { loadDrafts, saveDrafts, upsertDraft, mergeDrafts, dueDrafts, markReminded, markDraftPosted, statusCounts, type Draft } from "./lib/drafts"
import { pullDrafts, pushDrafts, deleteCloudDrafts } from "./lib/cloud"
import { loadSnippets, addSnippet, deleteSnippet, type Snippet } from "./lib/snippets"
import { loadHistory, saveHistory, parseLinkedInCsv, analyzeHistory, type HistoryPost } from "./lib/history"
import { encodeShare, decodeShare, getHashPayload } from "./lib/serializer"
import {
  CURRENT_DRAFT_KEY,
  DEFAULT_POST,
  DEFAULT_PROFILE,
  FALLBACK_AVATAR,
  GRADIENTS,
  PROFILE_KEY,
  type ProfileState,
} from "./lib/constants"
import { cardShell, inputCls } from "./lib/ui"
import AiBar from "./components/AiBar"
import EditorToolbar from "./components/EditorToolbar"
import SettingsModal from "./components/SettingsModal"
import Carousel from "./components/Carousel"
import DraftsPanel from "./components/DraftsPanel"
import FeedPreview from "./components/FeedPreview"
import CardStudio from "./components/CardStudio"
import { LinkedInIcon } from "./components/Icons"

function loadInitialShare(): { content?: string; cardTitle?: string; cardHeader?: string; cardStyle?: string } | null {
  try {
    const h = getHashPayload()
    return h ? decodeShare(h) : null
  } catch {
    return null
  }
}

function loadSavedProfile(): ProfileState {
  try {
    const rawProfile = localStorage.getItem(PROFILE_KEY)
    if (!rawProfile) return DEFAULT_PROFILE
    const parsed = JSON.parse(rawProfile) as Partial<ProfileState>
    return {
      name: typeof parsed.name === "string" ? parsed.name : DEFAULT_PROFILE.name,
      headline: typeof parsed.headline === "string" ? parsed.headline : DEFAULT_PROFILE.headline,
      avatar: typeof parsed.avatar === "string" ? parsed.avatar : DEFAULT_PROFILE.avatar,
      linkedinUrl: typeof parsed.linkedinUrl === "string" ? parsed.linkedinUrl : DEFAULT_PROFILE.linkedinUrl,
    }
  } catch {
    return DEFAULT_PROFILE
  }
}

function useTheme() {
  const [dark, setDark] = useState(() => {
    try {
      const s = localStorage.getItem("cc_theme")
      if (s) return s === "dark"
      return window.matchMedia("(prefers-color-scheme: dark)").matches
    } catch {
      return false
    }
  })
  useEffect(() => {
    try { localStorage.setItem("cc_theme", dark ? "dark" : "light") } catch {}
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])
  return [dark, setDark] as const
}

export default function App() {
  const { aiProvider, aiKey, aiModel, aiBase, hostedAi, user, cloudEnabled, signInWithGoogle, signOut } = useAuth()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [tab, setTab] = useState<"preview" | "card" | "carousel">("preview")
  const [dark, setDark] = useTheme()
  const [expanded, setExpanded] = useState(false)
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop")

  const [initialShare] = useState(loadInitialShare)
  const [content, setContent] = useState(() => {
    if (initialShare?.content) return initialShare.content
    try { return localStorage.getItem(CURRENT_DRAFT_KEY) ?? DEFAULT_POST } catch { return DEFAULT_POST }
  })

  const [initialProfile] = useState(loadSavedProfile)
  const [name, setName] = useState(initialProfile.name)
  const [headline, setHeadline] = useState(initialProfile.headline)
  const [avatar, setAvatar] = useState(initialProfile.avatar)
  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile.linkedinUrl)

  useEffect(() => {
    try { localStorage.setItem(CURRENT_DRAFT_KEY, content) } catch {}
  }, [content])

  useEffect(() => {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, headline, avatar, linkedinUrl })) } catch {}
  }, [name, headline, avatar, linkedinUrl])

  /* Avatar as data URL (for CORS-safe PNG export) */
  const [avatarDataUrl, setAvatarDataUrl] = useState("")
  useEffect(() => {
    if (!avatar) return
    let cancelled = false
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      if (cancelled) return
      try {
        const c = document.createElement("canvas")
        c.width = img.naturalWidth
        c.height = img.naturalHeight
        c.getContext("2d")!.drawImage(img, 0, 0)
        setAvatarDataUrl(c.toDataURL("image/png"))
      } catch {
        setAvatarDataUrl(FALLBACK_AVATAR)
      }
    }
    img.onerror = () => { if (!cancelled) setAvatarDataUrl(FALLBACK_AVATAR) }
    img.src = avatar
    return () => { cancelled = true }
  }, [avatar])
  const resolvedAvatar = avatar ? (avatarDataUrl || FALLBACK_AVATAR) : FALLBACK_AVATAR

  const [linkedIn, setLinkedIn] = useState(() => typeof localStorage !== "undefined" && !!localStorage.getItem("cc_linkedin_token"))
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const code = params.get("code")
    const state = params.get("state")
    if (!code) return
    history.replaceState({}, "", location.pathname)
    if (!verifyLinkedInState(state)) {
      track("linkedin_oauth_state_mismatch", {})
      showToast("LinkedIn sign-in expired — please try again.")
      return
    }
    track("linkedin_oauth_callback", {})
    exchangeLinkedInCode(code).then(token => {
      if (token) {
        localStorage.setItem("cc_linkedin_token", token)
        setLinkedIn(true)
        showToast("Connected to LinkedIn.")
      } else {
        showToast("Couldn't complete LinkedIn sign-in — check OAuth config.")
      }
    })
  }, [])

  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (content !== DEFAULT_POST && content.trim()) {
        e.preventDefault()
        e.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", before)
    return () => window.removeEventListener("beforeunload", before)
  }, [content])

  /* Card state */
  const [gradient, setGradient] = useState(GRADIENTS[0])
  const [cardStyle, setCardStyle] = useState<"editorial" | "window">(() =>
    initialShare?.cardStyle === "window" ? "window" : "editorial",
  )
  const [cardHeader, setCardHeader] = useState(() => initialShare?.cardHeader || "Field Notes · #01")
  const [cardTitle, setCardTitle] = useState(() => initialShare?.cardTitle || "Your catchy title here")
  const [thought, setThought] = useState("")
  const [cardWidth, setCardWidth] = useState(500)
  const [textColor, setTextColor] = useState("#f0f0f0")
  const [cardPreset, setCardPreset] = useState<"free" | "1:1" | "4:5">("free")
  const [safeZone, setSafeZone] = useState(false)
  const [showAttribution, setShowAttribution] = useState(true)
  const [scoreOpen, setScoreOpen] = useState(false)

  /* UI state */
  const [copied, setCopied] = useState(false)
  const [aiLoading, setAiLoading] = useState<string | null>(null)
  const [globalAi, setGlobalAi] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [cardTab, setCardTab] = useState<"compose" | "style">("compose")
  const [editorTab, setEditorTab] = useState<"write" | "profile">("write")

  const editorRef = useRef<HTMLTextAreaElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const [drafts, setDrafts] = useState(() => {
    try { return loadDrafts() } catch { return [] }
  })
  const draftsRef = useRef(drafts)
  const firedRef = useRef<Set<string>>(new Set())
  const mergedForRef = useRef<string | null>(null)
  const syncedUidRef = useRef<string | null>(null)
  const syncedIdsRef = useRef<Set<string>>(new Set())
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const [notifyPerm, setNotifyPerm] = useState<NotificationPermission | "unsupported">(() =>
    "Notification" in window ? Notification.permission : "unsupported",
  )
  const [dueReminder, setDueReminder] = useState<Draft[]>([])
  const [snippets, setSnippets] = useState<Snippet[]>(() => loadSnippets())
  const [historyPosts, setHistoryPosts] = useState<HistoryPost[]>(() => loadHistory())
  const [toast, setToast] = useState<string | null>(null)
  const [bubble, setBubble] = useState<{ x: number; y: number; text: string } | null>(null)

  useEffect(() => { draftsRef.current = drafts }, [drafts])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false)
        setSettingsOpen(false)
        setBubble(null)
        setUserMenuOpen(false)
        setScoreOpen(false)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    const onSel = () => {
      const el = editorRef.current
      if (!el) { setBubble(null); return }
      const s = el.selectionStart
      const e = el.selectionEnd
      if (s === e || document.activeElement !== el) { setBubble(null); return }
      const rect = el.getBoundingClientRect()
      const txt = content.slice(s, e)
      if (!txt.trim()) { setBubble(null); return }
      setBubble({ x: rect.left + rect.width / 2, y: rect.top - 8, text: txt })
    }
    document.addEventListener("mouseup", onSel)
    document.addEventListener("keyup", onSel)
    return () => {
      document.removeEventListener("mouseup", onSel)
      document.removeEventListener("keyup", onSel)
    }
  }, [content])

  /* Scheduled-post reminders (client-side, fires 5 min before scheduled time while a tab is open) */
  useEffect(() => {
    function check() {
      const due = dueDrafts(draftsRef.current).filter(d => !firedRef.current.has(d.id))
      if (!due.length) return
      let next = draftsRef.current
      for (const d of due) {
        firedRef.current.add(d.id)
        next = markReminded(next, d.id)
        track("schedule_reminder_sent", { draft_id: d.id })
        if ("Notification" in window && Notification.permission === "granted") {
          try { new Notification("⏰ Ready to post to LinkedIn", { body: d.title }) } catch {}
        }
      }
      setDrafts(next)
      setDueReminder(prev => [...prev, ...due.filter(x => !prev.some(p => p.id === x.id))])
    }
    check()
    const id = setInterval(check, 30000)
    return () => clearInterval(id)
  }, [])

  async function enableNotify() {
    if (!("Notification" in window)) return
    try { setNotifyPerm(await Notification.requestPermission()) } catch {}
  }

  /* Optional Supabase cloud draft sync */
  useEffect(() => {
    const uid = user?.sub
    if (!cloudEnabled || !uid || mergedForRef.current === uid) return
    mergedForRef.current = uid
    pullDrafts(uid)
      .then(cloud => {
        if (!cloud) return
        setDrafts(prev => {
          const merged = mergeDrafts(prev, cloud)
          saveDrafts(merged)
          return merged
        })
      })
      .catch(() => {})
  }, [cloudEnabled, user?.sub])

  useEffect(() => {
    const uid = user?.sub
    if (!cloudEnabled || !uid) return
    if (syncedUidRef.current !== uid) {
      syncedUidRef.current = uid
      syncedIdsRef.current = new Set()
    }
    const t = setTimeout(() => {
      const current = draftsRef.current
      const ids = new Set(current.map(d => d.id))
      const deleted = [...syncedIdsRef.current].filter(id => !ids.has(id))
      syncedIdsRef.current = ids
      if (deleted.length) void deleteCloudDrafts(uid, deleted)
      void pushDrafts(uid, current)
    }, 600)
    return () => clearTimeout(t)
  }, [drafts, cloudEnabled, user?.sub])

  /* Derived state */
  const unicode = useMemo(() => markdownToUnicode(content), [content])
  const cardHtml = useMemo(() => markdownToHtml(content), [content])
  const thoughtHtml = useMemo(() => markdownToHtml(thought), [thought])
  const stats = useMemo(() => getMetadata(content), [content])
  const postScore = useMemo(() => computePostScore(content), [content])
  const fold = useMemo(() => getFold(content, viewport), [content, viewport])
  const draftCounts = useMemo(() => statusCounts(drafts), [drafts])
  const historyStats = useMemo(() => analyzeHistory(historyPosts), [historyPosts])
  const foldPill = `✂️ “…see more” here${fold.isEarlyFold ? " · line break" : ""}`
  const aiReady = !!aiKey || hostedAi.enabled

  /* Actions */
  function insertWrap(wrap: string, placeholder = "text") {
    const el = editorRef.current
    if (!el) { setContent(c => c + wrap + placeholder + wrap); return }
    const s = el.selectionStart
    const e = el.selectionEnd
    const sel = content.slice(s, e) || placeholder
    setContent(content.slice(0, s) + wrap + sel + wrap + content.slice(e))
    setTimeout(() => { el.focus(); el.setSelectionRange(s + wrap.length, s + wrap.length + sel.length) }, 0)
  }

  function insertAtCursor(txt: string) {
    if (["😊", "👉", "✨"].some(e => txt.includes(e)) || txt.trim() === "•" || txt.includes("→") || txt.includes("#")) {
      track("emoji_click", { emoji: txt.trim().slice(0, 4) })
    }
    const el = editorRef.current
    if (!el) { setContent(c => c + txt); return }
    const s = el.selectionStart
    const e = el.selectionEnd
    setContent(content.slice(0, s) + txt + content.slice(e))
    setTimeout(() => { el.focus(); el.setSelectionRange(s + txt.length, s + txt.length) }, 0)
  }

  function showToast(msg: string) { setToast(msg) }
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 5200)
    return () => clearTimeout(t)
  }, [toast])

  async function copyText(text: string) {
    try {
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise((_, rej) => setTimeout(() => rej(new Error("clipboard timeout")), 1200)),
      ])
    } catch {
      try {
        const ta = document.createElement("textarea")
        ta.value = text
        document.body.appendChild(ta)
        ta.select()
        document.execCommand("copy")
        ta.remove()
      } catch {}
    }
  }

  async function copyShareLink() {
    const url = location.origin + location.pathname + "#share=" + encodeShare(content, { cardTitle, cardHeader, cardStyle })
    await copyText(url)
    setShareCopied(true)
    setTimeout(() => setShareCopied(false), 1800)
  }

  function captureSnippet() {
    const el = editorRef.current
    let text = ""
    if (el && el.selectionStart !== el.selectionEnd) text = content.slice(el.selectionStart, el.selectionEnd)
    else if (el) {
      const pos = el.selectionStart
      const start = content.lastIndexOf("\n", pos - 1) + 1
      let end = content.indexOf("\n", pos)
      if (end < 0) end = content.length
      text = content.slice(start, end)
    }
    if (!text.trim()) { showToast("Select some text first, then save it as a snippet."); return }
    const next = addSnippet(snippets, text)
    if (next.length > snippets.length) { setSnippets(next); showToast("Snippet saved.") }
    else showToast("That snippet already exists.")
  }

  function insertSnippetText(text: string) {
    const el = editorRef.current
    if (!el) { insertAtCursor(text); return }
    const pos = el.selectionStart
    const prefix = pos === 0 || /\s$/.test(content.slice(0, pos)) ? "" : " "
    insertAtCursor(prefix + text)
  }

  function removeSnippet(id: string) {
    setSnippets(prev => deleteSnippet(prev, id))
  }

  async function importHistoryFile(file: File) {
    try {
      const parsed = parseLinkedInCsv(await file.text())
      if (!parsed.length) { showToast("No posts found in that CSV — use a LinkedIn Shares CSV or Shield CSV."); return }
      setHistoryPosts(parsed)
      saveHistory(parsed)
      showToast(`Imported ${parsed.length} posts — see your rhythm in Drafts.`)
    } catch {
      showToast("Couldn't read that file — try a LinkedIn or Shield CSV.")
    }
  }

  function loadHistoryText(text: string) {
    setContent(text)
    setDrawerOpen(false)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function saveDraft() {
    if (!content.trim()) return
    setDrafts(upsertDraft(drafts, content))
    track("draft_save", {})
    showToast("Draft saved.")
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const mod = e.metaKey || e.ctrlKey
    if (!mod) return
    if (e.key.toLowerCase() === "b" && !e.shiftKey) { e.preventDefault(); insertWrap("**") }
    else if (e.key.toLowerCase() === "i" && !e.shiftKey) { e.preventDefault(); insertWrap("*") }
    else if (e.key.toLowerCase() === "u") { e.preventDefault(); insertWrap("__") }
    else if (e.key.toLowerCase() === "s") { e.preventDefault(); saveDraft() }
  }

  async function copyUnicode(source: "preview" | "caption" = "preview") {
    await copyText(unicode)
    track(source === "caption" ? "copy_caption" : "copy_preview", { len: unicode.length })
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
    showToast("Copied — paste it into LinkedIn.")
  }

  async function shareToLinkedIn() {
    track("linkedin_share_click", { len: unicode.length, has_token: !!localStorage.getItem("cc_linkedin_token") })
    const ok = await postViaApi(unicode)
    if (ok) { track("linkedin_post_api_success", {}); showToast("Posted to LinkedIn ✓"); return }
    if (LINKEDIN_CLIENT_ID && !localStorage.getItem("cc_linkedin_token")) {
      beginLinkedInLogin()
      return
    }
    shareOnLinkedIn(unicode)
    track("linkedin_share_intent", {})
    showToast("Opening LinkedIn with your post loaded.")
  }

  async function doExport() {
    if (!cardRef.current) { alert("Nothing to export on this tab."); return }
    track("export_png_click", { width: cardWidth, gradient: gradient.id, style: cardStyle })
    setExporting(true)
    try { await (document as any).fonts?.ready } catch {}
    const opts: any = { cacheBust: true, pixelRatio: 2, backgroundColor: undefined }
    try {
      const dataUrl = await toPng(cardRef.current, opts)
      const a = document.createElement("a")
      a.download = "linkedin-post.png"
      a.href = dataUrl
      a.click()
      track("export_png_success", { width: cardWidth })
    } catch (e: any) {
      try {
        const dataUrl = await toPng(cardRef.current, { ...opts, skipFonts: true })
        const a = document.createElement("a")
        a.download = "linkedin-post.png"
        a.href = dataUrl
        a.click()
        track("export_png_success", { width: cardWidth, fallback: true })
        return
      } catch { /* fall through to error */ }
      track("export_png_error", {})
      console.error("Export failed:", e)
      alert("Export failed: " + (e?.message || e || "unknown error"))
    } finally {
      setExporting(false)
    }
  }

  async function callCardAi(action: "generateThought" | "generateTitleHeader") {
    if (!aiReady) { setSettingsOpen(true); return }
    if (!content.trim()) return
    const activeProvider = aiKey ? aiProvider : (hostedAi.provider ?? aiProvider)
    track("ai_click", { action, provider: activeProvider, source: "card", hosted: !aiKey })
    setAiLoading(action)
    setGlobalAi(action === "generateThought" ? "Crafting thought…" : "Crafting title…")
    try {
      const { text: raw, source, hosted } = await callAI(
        action,
        content,
        { provider: aiProvider, apiKey: aiKey, model: aiModel, baseUrl: aiBase },
        { hostedEnabled: hostedAi.enabled },
      )
      const result = raw.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/\n\n([•\-*] )/g, "\n$1").trim()
      if (action === "generateThought") setThought(result.replace(/\n+/g, " ").trim())
      else {
        const parts = result.replace(/\n+/g, " ").split("|").map(s => s.trim())
        if (parts[0]) setCardTitle(parts[0])
        if (parts[1]) setCardHeader(parts[1])
      }
      track("ai_success", { action, provider: source, hosted: !!hosted })
    } catch (e: any) {
      track("ai_error", { action, provider: activeProvider, hosted: !aiKey })
      alert(e.message || "AI failed")
    } finally {
      setAiLoading(null)
      setGlobalAi(null)
    }
  }

  const tabs = [
    { id: "preview" as const, label: "Preview", icon: <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg> },
    { id: "card" as const, label: "Image Card", icon: <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg> },
    { id: "carousel" as const, label: "Document", icon: <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg> },
  ]

  const editorBlock = (minHeightCls: string) => (
    <>
      <AiBar text={content} onResult={setContent} onBusy={setGlobalAi} onOpenSettings={() => setSettingsOpen(true)} />
      <EditorToolbar
        onWrap={w => insertWrap(w)}
        onInsert={insertAtCursor}
        snippets={snippets}
        onDeleteSnippet={removeSnippet}
        onCaptureSnippet={captureSnippet}
        onInsertSnippet={insertSnippetText}
      />
      <textarea
        ref={editorRef}
        value={content}
        onKeyDown={handleKeyDown}
        onChange={e => setContent(e.target.value)}
        placeholder="Write your post…"
        className={`w-full ${minHeightCls} p-4 text-[14px] leading-[1.6] outline-none resize-y bg-white dark:bg-zinc-900 focus:bg-transparent focus:ring-2 focus:ring-blue-500/30 focus:border-transparent text-gray-900 dark:text-zinc-100 placeholder:text-gray-500 dark:placeholder:text-zinc-500 transition`}
      />
      {fold.isFolded && (
        <div className="mx-3 my-1 flex items-center gap-2 text-[11px]" title={`LinkedIn folds at ${FOLD_CONFIGS[viewport].chars} chars / ${FOLD_CONFIGS[viewport].maxLines} lines on ${viewport}`}>
          <span className="flex-1 border-t-2 border-dashed border-amber-300" />
          <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 whitespace-nowrap">{foldPill}</span>
          <span className="flex-1 border-t-2 border-dashed border-amber-300" />
        </div>
      )}
    </>
  )

  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen isolate bg-[#faf9f5] dark:bg-[#09090b] text-gray-900 dark:text-zinc-100 transition-colors duration-300 relative overflow-x-clip">
        <div className="fixed inset-0 pointer-events-none -z-10 transition-opacity duration-300">
          <div className="absolute -top-32 -left-32 w-[520px] h-[520px] rounded-full bg-[#0A66C2]/[0.06] dark:bg-[#0A66C2]/[0.12] blur-3xl transition-colors duration-300" />
          <div className="absolute top-1/4 -right-40 w-[560px] h-[560px] rounded-full bg-slate-400/5 dark:bg-violet-600/10 blur-3xl transition-colors duration-300" />
        </div>

        {/* ══════ Header ══════ */}
        <header className="sticky top-0 z-30 bg-white/75 dark:bg-zinc-900/75 backdrop-blur-xl border-b border-[rgba(0,0,0,0.05)] dark:border-zinc-800/80 shadow-[0_1px_20px_rgba(15,23,42,0.04)] dark:shadow-[0_1px_24px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.04)] transition-colors duration-300">
          <div className="max-w-[1280px] mx-auto px-4 h-14 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0A66C2] to-indigo-500 grid place-items-center text-white font-bold text-sm shrink-0 shadow-[0_2px_12px_rgba(10,102,194,0.4)]">in</div>
              <h1 className="hidden sm:block font-display font-semibold text-[19px] leading-tight tracking-[-0.01em] text-[#0A66C2] dark:text-white">Content Crafter</h1>
            </div>
            <div className="flex items-center gap-2 self-center">
              {LINKEDIN_CLIENT_ID && (
                linkedIn ? (
                  <button onClick={() => { localStorage.removeItem("cc_linkedin_token"); setLinkedIn(false); track("linkedin_disconnect", {}) }} className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-[#0A66C2] border border-[#0A66C2] text-white hover:bg-[#004182] transition h-8">
                    <LinkedInIcon size={12} /><span className="hidden min-[480px]:inline"> LinkedIn ✓</span><span className="sr-only">LinkedIn connected — disconnect</span>
                  </button>
                ) : (
                  <button onClick={() => { track("linkedin_connect_click", {}); beginLinkedInLogin() }} className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-[#0A66C2] text-[#0A66C2] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950 transition h-8">
                    <LinkedInIcon size={12} /><span className="hidden min-[480px]:inline"> Connect LinkedIn</span><span className="sr-only">Connect LinkedIn</span>
                  </button>
                )
              )}
              <button onClick={saveDraft} title="Save draft (Ctrl+S)" className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-2.5 rounded-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 active:scale-95 transition h-8 shrink-0">
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>
                <span className="hidden sm:inline">Save</span><span className="sr-only">Save draft</span>
              </button>
              <button onClick={() => setDrawerOpen(v => !v)} title={draftCounts.scheduled ? `${draftCounts.scheduled} scheduled — open drafts and calendar` : "Drafts and calendar"} className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-2.5 rounded-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 active:scale-95 transition h-8 shrink-0">
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg>
                <span className="hidden sm:inline">Drafts</span>
                <span aria-hidden="true" className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-gray-100 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-[10px] font-bold text-gray-700 dark:text-zinc-200">{drafts.length}</span>
                {draftCounts.scheduled > 0 && <span aria-hidden="true" className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-[10px] font-bold">⏰ {draftCounts.scheduled}</span>}
                <span className="sr-only">Drafts and calendar, {drafts.length} total{draftCounts.scheduled ? `, ${draftCounts.scheduled} scheduled` : ""}</span>
              </button>
              {cloudEnabled && (user ? (
                <div className="relative shrink-0">
                  <button onClick={() => setUserMenuOpen(v => !v)} title={user.email || user.name} aria-label={`Account: ${user.name}`} aria-haspopup="menu" aria-expanded={userMenuOpen} className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-[#0A66C2]/40 hover:ring-[#0A66C2] transition active:scale-95 grid place-items-center bg-[#0A66C2] text-white text-xs font-bold">
                    {user.picture ? <img src={user.picture} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : (user.name?.[0] || "?").toUpperCase()}
                  </button>
                  {userMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setUserMenuOpen(false)} aria-hidden="true" />
                      <div role="menu" aria-label="Account" className="absolute right-0 top-full z-40 mt-2 w-60 rounded-2xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl p-3">
                        <div className="text-[13px] font-semibold text-gray-900 dark:text-zinc-100 truncate">{user.name}</div>
                        {user.email && <div className="text-[11px] text-gray-500 dark:text-zinc-400 truncate">{user.email}</div>}
                        <div className="mt-2 text-[11px] text-emerald-700 dark:text-emerald-400">☁ Drafts sync to your account</div>
                        <button onClick={() => { setUserMenuOpen(false); signOut() }} className="mt-3 w-full py-2 rounded-xl text-xs font-semibold border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 transition">Sign out</button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <button onClick={() => void signInWithGoogle()} title="Sign in with Google — sync drafts across devices" className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 active:scale-95 transition shrink-0">
                  <span aria-hidden="true" className="font-display font-bold text-[13px] leading-none text-[#4285F4]">G</span>
                  <span className="text-xs font-semibold hidden sm:inline">Sign in</span><span className="sr-only">Sign in with Google</span>
                </button>
              ))}
              <button title="Copy zero-login review link for this draft" onClick={copyShareLink} className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition active:scale-95 shrink-0 ${shareCopied ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400" : "border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800"}`}>
                {shareCopied
                  ? <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  : <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>}
                <span className="sr-only">{shareCopied ? "Review link copied" : "Copy review link"}</span>
              </button>
              <button
                onClick={() => setSettingsOpen(true)}
                title={aiKey ? `${PROVIDER_LABELS[aiProvider]} (your key) — AI settings` : hostedAi.enabled ? "Free hosted AI ready — AI settings (optional BYOK)" : "Add your AI API key (optional)"}
                className={`relative inline-flex items-center justify-center w-8 h-8 rounded-full border transition active:scale-95 shrink-0 ${aiReady
                  ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:border-emerald-300 dark:hover:border-emerald-700"
                  : "bg-[#0A66C2] border-[#0A66C2] text-white shadow-[0_1px_6px_rgba(10,102,194,0.35)] hover:bg-[#004182] hover:border-[#004182]"}`}
              >
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 3l1.7 4.3L17 9l-4.3 1.7L11 15l-1.7-4.3L5 9l4.3-1.7L11 3z" /><path d="M18.5 14.5l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9.9-2.2z" /></svg>
                <span className="sr-only">AI settings</span>
              </button>
              <button
                onClick={() => setDark(d => !d)}
                title={dark ? "Light mode" : "Dark mode"}
                className={`relative inline-flex items-center h-8 w-[58px] rounded-full p-1 shrink-0 border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2]/30 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900 ${dark ? "bg-gradient-to-br from-zinc-800 to-zinc-900 border-zinc-700 shadow-[inset_0_1px_2px_rgba(0,0,0,0.4),0_1px_8px_rgba(0,0,0,0.2)]" : "bg-gradient-to-br from-amber-50 to-orange-100 border-amber-200/70 shadow-[inset_0_1px_2px_rgba(251,146,60,0.15),0_1px_8px_rgba(251,146,60,0.12)]"}`}
              >
                <span className="absolute inset-0 rounded-full overflow-hidden pointer-events-none" aria-hidden>
                  <span className={`absolute left-1.5 top-1.5 w-1 h-1 rounded-full bg-white/80 transition-opacity duration-300 ${dark ? "opacity-30" : "opacity-0"}`} />
                  <span className={`absolute left-3 top-3 w-0.5 h-0.5 rounded-full bg-white/60 transition-opacity duration-300 ${dark ? "opacity-40" : "opacity-0"}`} />
                </span>
                <span className={`absolute inset-y-1 w-6 h-6 rounded-full grid place-items-center shadow-[0_1px_6px_rgba(0,0,0,0.18),0_1px_2px_rgba(0,0,0,0.12)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${dark ? "translate-x-[28px] bg-gradient-to-br from-zinc-100 to-zinc-300 text-zinc-800" : "translate-x-0 bg-gradient-to-br from-amber-400 to-orange-500 text-white"}`}>
                  {dark ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>
                  ) : (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v1" /><path d="M12 21v1" /><path d="M4.93 4.93l0.7 0.7" /><path d="M18.36 18.36l0.7 0.7" /><path d="M2 12h1" /><path d="M21 12h1" /><path d="M4.93 19.07l0.7-.7" /><path d="M18.36 5.64l0.7-.7" /></svg>
                  )}
                </span>
                <span aria-hidden="true" className={`absolute left-2 text-[10px] leading-none transition-all duration-300 ${dark ? "opacity-0 scale-75" : "opacity-100 scale-100"}`}>☀️</span>
                <span aria-hidden="true" className={`absolute right-2 text-[10px] leading-none transition-all duration-300 ${dark ? "opacity-100 scale-100" : "opacity-0 scale-75"}`}>🌙</span>
                <span className="sr-only">{dark ? "Switch to light mode" : "Switch to dark mode"}</span>
              </button>
            </div>
          </div>
        </header>

        {/* ══════ Main ══════ */}
        <main className="max-w-[1280px] mx-auto px-4 py-6 grid gap-6 grid-cols-1 lg:grid-cols-[380px_1fr]">
          <div className="lg:col-span-2">
            <div className="flex gap-1.5 p-1 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 shadow-sm" role="tablist" aria-label="Studio mode">
              {tabs.map(t => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl flex-1 min-w-0 text-[13px] font-semibold transition-all active:scale-[0.98] border ${tab === t.id
                    ? "bg-gradient-to-br from-[#0A66C2] to-indigo-600 text-white border-transparent shadow-[0_2px_10px_rgba(10,102,194,0.35)]"
                    : "bg-gray-50 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 border-gray-200 dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-700 hover:border-gray-300"}`}
                >
                  {t.icon}<span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ── Left: Editor / Card Composer ── */}
          <div className="space-y-4 lg:sticky lg:top-[76px] h-fit">
            {tab === "card" ? (
              <div className={cardShell}>
                <div className="px-3 pt-3 pb-3 border-b border-gray-200/60 dark:border-zinc-800">
                  <div className="flex gap-1 p-1 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-gray-200/60 dark:border-zinc-700">
                    {(["compose", "style"] as const).map(id => (
                      <button
                        key={id}
                        onClick={() => setCardTab(id)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${cardTab === id ? "bg-white dark:bg-zinc-700 text-gray-900 dark:text-zinc-100 shadow-sm border border-gray-200 dark:border-zinc-600" : "text-gray-700 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-zinc-100"}`}
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                </div>
                {cardTab === "compose" ? (
                  <div>
                    <div className="p-4 space-y-2.5">
                      <input aria-label="Card eyebrow" value={cardHeader} onChange={e => setCardHeader(e.target.value)} placeholder="Eyebrow" className={inputCls} />
                      <input aria-label="Card title" value={cardTitle} onChange={e => setCardTitle(e.target.value)} placeholder="Title" className={inputCls} />
                      <input aria-label="Pull quote" value={thought} onChange={e => setThought(e.target.value)} placeholder="Pull quote (optional)" className={inputCls} />
                      <div className="flex gap-2">
                        <button disabled={!!aiLoading} onClick={() => callCardAi("generateThought")} className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 text-xs font-medium bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-700 disabled:opacity-40 transition">
                          {aiLoading === "generateThought" && <span className="inline-block animate-spin rounded-full border-2 border-current border-t-transparent w-3 h-3" />} {aiLoading === "generateThought" ? "Working…" : "✨ Thought"}
                        </button>
                        <button disabled={!!aiLoading} onClick={() => callCardAi("generateTitleHeader")} className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 text-xs font-medium bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-700 disabled:opacity-40 transition">
                          {aiLoading === "generateTitleHeader" && <span className="inline-block animate-spin rounded-full border-2 border-current border-t-transparent w-3 h-3" />} {aiLoading === "generateTitleHeader" ? "Working…" : "🤖 Title"}
                        </button>
                      </div>
                    </div>
                    <div className="border-y border-gray-200/60 dark:border-zinc-800">{editorBlock("min-h-[180px]")}</div>
                  </div>
                ) : (
                  <div className="p-4 space-y-4">
                    <div>
                      <div className="text-xs text-gray-700 dark:text-zinc-300 mb-1.5">Card style</div>
                      <div className="flex gap-1.5">
                        {([
                          { id: "editorial" as const, label: "Editorial" },
                          { id: "window" as const, label: "Window" },
                        ]).map(st => (
                          <button key={st.id} onClick={() => setCardStyle(st.id)} className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition ${cardStyle === st.id ? "bg-[#0A66C2] text-white border-[#0A66C2]" : "bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300"}`}>{st.label}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-700 dark:text-zinc-300 mb-1.5">Aspect preset</div>
                      <div className="flex gap-1.5">
                        {(["free", "1:1", "4:5"] as const).map(p => (
                          <button key={p} onClick={() => { setCardPreset(p); if (p === "1:1" || p === "4:5") setCardWidth(540) }} className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${cardPreset === p ? "bg-[#0A66C2] text-white border-[#0A66C2]" : "bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700"}`}>{p === "free" ? "Free" : p === "1:1" ? "1:1 1080×1080" : "4:5 1080×1350"}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs text-gray-700 dark:text-zinc-300">Width</span>
                        <span className="text-xs text-gray-700 dark:text-zinc-300 tabular-nums">{cardWidth}px</span>
                      </div>
                      <input type="range" min="300" max="700" value={cardWidth} onChange={e => setCardWidth(Number(e.target.value))} className="w-full" />
                    </div>
                    <label className="flex items-center justify-between text-xs">
                      <span className="text-gray-700 dark:text-zinc-300">80px safe zone</span><input type="checkbox" checked={safeZone} onChange={e => setSafeZone(e.target.checked)} />
                    </label>
                    <label className="flex items-center justify-between text-xs">
                      <span className="text-gray-700 dark:text-zinc-300">Attribution</span><input type="checkbox" checked={showAttribution} onChange={e => setShowAttribution(e.target.checked)} />
                    </label>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs text-gray-700 dark:text-zinc-300">Text color</span>
                        <button onClick={() => setTextColor(gradient.text)} className="text-[10px] px-2 py-0.5 rounded-full border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 transition">reset</button>
                      </div>
                      <div className="flex items-center gap-2">
                        <input type="color" value={textColor} onChange={e => setTextColor(e.target.value)} className="w-8 h-8 rounded-lg border border-gray-200 dark:border-zinc-700 cursor-pointer bg-transparent p-0.5" />
                        <span className="text-xs text-gray-700 dark:text-zinc-300 font-mono">{textColor}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-700 dark:text-zinc-300 mb-1.5">Theme</div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {GRADIENTS.map(g => (
                          <button
                            key={g.id}
                            onClick={() => { setGradient(g); setTextColor(g.text) }}
                            className={`group relative w-full aspect-square rounded-xl border-2 transition-all duration-150 ${gradient.id === g.id ? "border-gray-900 dark:border-white ring-2 ring-[#0A66C2] ring-offset-2 ring-offset-white dark:ring-offset-zinc-900" : "border-transparent hover:border-gray-300 dark:hover:border-zinc-600 hover:scale-110"}`}
                            style={{ background: g.bg }}
                          >
                            <span className="absolute inset-x-1 bottom-1 text-center text-[8px] font-semibold uppercase tracking-wide text-white opacity-0 group-hover:opacity-90 transition pointer-events-none truncate leading-[10px]" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>{g.id.replace(/-/g, " ")}</span>
                            {gradient.id === g.id && <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-white/95 grid place-items-center text-black text-[10px] font-bold shadow pointer-events-none">✓</span>}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div className="p-3 grid gap-2 border-t border-gray-200/60 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-900/40">
                  <button onClick={doExport} disabled={exporting} className="w-full py-3 rounded-xl text-white text-sm font-semibold active:scale-[0.98] transition bg-gradient-to-r from-[#0A66C2] to-indigo-600 hover:opacity-90 disabled:opacity-40 shadow-[0_2px_10px_rgba(10,102,194,0.35)]">
                    {exporting ? "Exporting…" : "⬇ Download PNG"}
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => copyUnicode("caption")} className={`py-2.5 rounded-xl text-[13px] font-semibold border transition active:scale-[0.98] ${copied ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300" : "bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-700"}`}>
                      {copied ? "✓ Copied" : "Copy caption"}
                    </button>
                    <button onClick={shareToLinkedIn} title="Post to LinkedIn (download the image, then paste the caption)" className="inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-semibold bg-[#0A66C2] text-white hover:bg-[#004182] transition active:scale-[0.98]">
                      <LinkedInIcon size={14} /> Post
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className={cardShell}>
                <div className="px-3 py-2.5 border-b border-gray-200/60 dark:border-zinc-800 flex items-center gap-2">
                  <div className="flex-1 flex gap-1 p-1 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-gray-200/60 dark:border-zinc-700">
                    {(["write", "profile"] as const).map(id => (
                      <button
                        key={id}
                        onClick={() => setEditorTab(id)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${editorTab === id ? "bg-white dark:bg-zinc-700 text-gray-900 dark:text-zinc-100 shadow-sm border border-gray-200 dark:border-zinc-600" : "text-gray-700 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-zinc-100"}`}
                      >
                        {id === "write" ? "Post" : "Profile"}
                      </button>
                    ))}
                  </div>
                  {editorTab === "write" && content.trim() && (
                    <button title="Clear post" onClick={() => setContent("")} aria-label="Clear post" className="p-1.5 rounded-md text-gray-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition active:scale-95">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /></svg>
                    </button>
                  )}
                </div>
                {editorTab === "write" ? (
                  editorBlock("min-h-[240px]")
                ) : (
                  <div className="p-4 space-y-3">
                    <div className="text-[11px] font-semibold tracking-wide uppercase text-gray-700 dark:text-zinc-300">Preview identity</div>
                    <input aria-label="Your name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" className={inputCls} />
                    <input aria-label="Your headline" value={headline} onChange={e => setHeadline(e.target.value)} placeholder="Your headline" className={inputCls} />
                    <input aria-label="Avatar URL" value={avatar} onChange={e => setAvatar(e.target.value)} placeholder="Avatar URL (optional)" className={inputCls} />
                    <input aria-label="LinkedIn profile URL" value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} placeholder="LinkedIn profile URL (optional)" className={inputCls} />
                    <p className="text-[11px] text-gray-700 dark:text-zinc-300">Saved locally in this browser. Nothing leaves your device. For PNG export, use an image URL that allows CORS.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Right: Tab Content ── */}
          <div className="space-y-4">
            {tab === "preview" && (
              <FeedPreview
                viewport={viewport}
                setViewport={setViewport}
                copied={copied}
                onCopy={() => copyUnicode("preview")}
                onShare={shareToLinkedIn}
                fold={fold}
                words={stats.words}
                hashtags={stats.hashtags}
                postScore={postScore}
                scoreOpen={scoreOpen}
                onToggleScore={() => setScoreOpen(v => !v)}
                content={content}
                expanded={expanded}
                setExpanded={setExpanded}
                name={name}
                headline={headline}
                avatar={resolvedAvatar}
                linkedinUrl={linkedinUrl}
                onEditProfile={() => setEditorTab("profile")}
              />
            )}

            {tab === "card" && (
              <CardStudio
                cardRef={cardRef}
                gradient={gradient}
                cardStyle={cardStyle}
                cardHeader={cardHeader}
                cardTitle={cardTitle}
                cardHtml={cardHtml}
                contentLength={[...content].length}
                thought={thought}
                thoughtHtml={thoughtHtml}
                cardWidth={cardWidth}
                cardPreset={cardPreset}
                textColor={textColor}
                safeZone={safeZone}
                showAttribution={showAttribution}
                name={name}
                headline={headline}
                avatar={resolvedAvatar}
                linkedinUrl={linkedinUrl}
              />
            )}

            {tab === "carousel" && (
              <Carousel
                content={content}
                name={name}
                headline={headline}
                avatar={resolvedAvatar}
                linkedinUrl={linkedinUrl}
              />
            )}
          </div>
        </main>

        {/* ══════ Footer ══════ */}
        <footer className="max-w-[1280px] mx-auto px-4 pb-10">
          <div className="border-t border-gray-200/50 dark:border-zinc-800 pt-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 self-center">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0A66C2] to-indigo-500 grid place-items-center text-white font-bold text-xs shadow-sm shrink-0">in</div>
                <div className="text-left">
                  <div className="font-display font-semibold text-[15px] text-gray-900 dark:text-zinc-100 leading-none">Content Crafter</div>
                  <div className="text-xs font-normal text-gray-700 dark:text-zinc-300">Free &amp; self-hostable · MIT</div>
                </div>
              </div>
              <div className="flex items-center gap-3 self-center">
                <div aria-hidden="true" className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0A66C2] to-indigo-600 text-white text-[10px] font-bold grid place-items-center shrink-0 shadow-sm">SD</div>
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-medium text-gray-700 dark:text-zinc-300 leading-none">Satya Dileep <span className="font-normal text-gray-600 dark:text-zinc-400">· PM @ Pegasystems, Hyderabad</span></div>
                  <div className="text-[11px] font-normal text-gray-700 dark:text-zinc-300">Built for myself, shared for everyone</div>
                </div>
                <div className="flex items-center gap-2 ml-1">
                  <a href="https://www.linkedin.com/in/satya-dileep-kumar-thotakura-9b25021b/" target="_blank" rel="noopener noreferrer" aria-label="Satya Dileep Kumar Thotakura on LinkedIn" className="w-7 h-7 grid place-items-center rounded-full bg-[#0A66C2] text-white hover:bg-[#004182] transition"><LinkedInIcon size={11} /></a>
                  <a href="https://satyadileep.github.io" target="_blank" rel="noopener noreferrer" aria-label="Satya Dileep portfolio" className="w-7 h-7 grid place-items-center rounded-full border border-gray-200 dark:border-zinc-700 text-gray-500 hover:bg-gray-50 dark:hover:bg-zinc-800 transition text-[11px]">↗</a>
                </div>
              </div>
            </div>
          </div>
        </footer>

        <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <DraftsPanel
          open={drawerOpen}
          drafts={drafts}
          onClose={() => setDrawerOpen(false)}
          onLoad={d => { setContent(d.content); setDrawerOpen(false) }}
          onChange={setDrafts}
          notifyPerm={notifyPerm}
          onEnableNotify={enableNotify}
          syncMode={!cloudEnabled ? "local" : user ? "synced" : "signed-out"}
          syncEmail={user?.email}
          onSignIn={() => void signInWithGoogle()}
          historyStats={historyStats}
          onImportHistory={importHistoryFile}
          onLoadText={loadHistoryText}
        />

        {toast && (
          <div role="status" className="fixed bottom-4 inset-x-0 z-[60] flex justify-center px-4 pointer-events-none">
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-xl pl-4 pr-1.5 py-1.5 text-xs font-medium max-w-full">
              <span className="truncate">{toast}</span>
              <button onClick={() => void copyShareLink()} className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#0A66C2] text-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[#004182] transition">
                <span aria-hidden="true">🔗</span> Copy review link
              </button>
              <button onClick={() => setToast(null)} className="shrink-0 w-6 h-6 grid place-items-center rounded-full hover:bg-white/15 dark:hover:bg-black/10 transition text-[10px]">
                <span aria-hidden="true">✕</span><span className="sr-only">Dismiss</span>
              </button>
            </div>
          </div>
        )}

        {dueReminder.length > 0 && (
          <div role="alert" className="fixed bottom-4 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
            <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-blue-200 dark:border-blue-800 shadow-2xl p-4 space-y-2">
              <div className="font-display font-semibold text-[15px] text-gray-900 dark:text-zinc-100">⏰ Ready to post</div>
              {dueReminder.map(d => (
                <div key={d.id} className="flex items-center gap-2 rounded-xl border border-gray-200 dark:border-zinc-700 p-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate text-gray-900 dark:text-zinc-100" title={d.title}>{d.title}</div>
                    <div className="text-[11px] text-gray-500">{d.scheduledAt ? new Date(d.scheduledAt).toLocaleString() : ""}</div>
                  </div>
                  <button onClick={() => { setContent(d.content); setDueReminder(prev => prev.filter(x => x.id !== d.id)); window.scrollTo({ top: 0, behavior: "smooth" }) }} className="text-xs px-2.5 py-1.5 rounded-full bg-[#0A66C2] text-white font-semibold shrink-0">Load</button>
                  <button onClick={async () => { await copyText(markdownToUnicode(d.content)); setDueReminder(prev => prev.filter(x => x.id !== d.id)) }} className="text-xs px-2.5 py-1.5 rounded-full border border-gray-200 dark:border-zinc-700 font-semibold shrink-0">Copy</button>
                  <button onClick={() => { setDrafts(markDraftPosted(draftsRef.current, d.id)); track("draft_posted", { draft_id: d.id }); setDueReminder(prev => prev.filter(x => x.id !== d.id)) }} className="text-xs px-2.5 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold shrink-0">Posted</button>
                  <button onClick={() => setDueReminder(prev => prev.filter(x => x.id !== d.id))} className="w-7 h-7 grid place-items-center rounded-full border border-gray-200 dark:border-zinc-700 text-xs shrink-0"><span aria-hidden="true">✕</span><span className="sr-only">Dismiss reminder</span></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {bubble && (
          <div role="toolbar" aria-label="Selection actions" className="fixed z-40 -translate-x-1/2 -translate-y-full flex items-center gap-1 p-1.5 rounded-xl bg-gray-900 text-white shadow-xl border border-white/10" style={{ left: bubble.x, top: bubble.y }}>
            <button onMouseDown={e => { e.preventDefault(); insertWrap("**") }} className="px-2.5 py-1 text-xs font-bold rounded-lg bg-white/10 hover:bg-white/20">𝗕 Bold</button>
            <button onMouseDown={e => { e.preventDefault(); insertWrap("*") }} className="px-2.5 py-1 text-xs italic rounded-lg bg-white/10 hover:bg-white/20">𝘪 Italic</button>
            <button onMouseDown={e => { e.preventDefault(); insertAtCursor("• ") }} className="px-2 py-1 text-xs rounded-lg bg-white/10 hover:bg-white/20">• Bullet</button>
            <button onMouseDown={e => { e.preventDefault(); setThought(bubble.text.slice(0, 140)); setTab("card"); setCardTab("compose"); setBubble(null) }} className="px-2.5 py-1 text-xs rounded-lg bg-violet-600 hover:bg-violet-500">🎨 Make Quote Card</button>
          </div>
        )}

        {globalAi && (
          <div role="status" aria-live="polite" className="fixed inset-0 z-40 grid place-items-center bg-white/30 dark:bg-black/30 backdrop-blur-[6px] p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xl border border-white/60 dark:border-zinc-700 shadow-[0_20px_60px_rgba(15,23,42,0.18)] p-6 text-center">
              <div className="mx-auto w-10 h-10 rounded-full bg-gradient-to-br from-[#0A66C2] to-indigo-500 grid place-items-center shadow-lg">
                <span className="w-5 h-5 rounded-full border-2 border-white/90 border-t-transparent animate-spin" />
              </div>
              <div className="mt-3 font-semibold text-sm text-gray-800 dark:text-zinc-100">{globalAi}</div>
              <div className="text-xs text-gray-700 dark:text-zinc-300 mt-1">{aiKey ? PROVIDER_LABELS[aiProvider] : "Free hosted AI"} · editing paused</div>
              <div className="mt-4 h-1 rounded-full bg-gray-200 dark:bg-zinc-800 overflow-hidden">
                <div className="h-full w-1/3 bg-gradient-to-r from-[#0A66C2] to-indigo-500 rounded-full animate-[shimmer_1.2s_ease-in-out_infinite]" style={{ animationName: "shimmer" }} />
              </div>
            </div>
            <style>{`@keyframes shimmer{0%{transform:translateX(-120%)}100%{transform:translateX(350%)}}`}</style>
          </div>
        )}
      </div>
    </div>
  )
}
