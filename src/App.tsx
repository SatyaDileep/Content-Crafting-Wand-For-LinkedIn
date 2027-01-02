import { useRef, useState, useMemo, useEffect } from "react"
import { toPng } from "html-to-image"
import { markdownToUnicode, markdownToHtml } from "./lib/unicode"
import { callAI, PROVIDER_LABELS } from "./lib/gemini"
import { useAuth } from "./lib/auth"
import { track } from "./lib/telemetry"
import { beginLinkedInLogin, verifyLinkedInState, exchangeLinkedInCode, LINKEDIN_CLIENT_ID } from "./lib/linkedin"
import { getFold } from "./lib/fold"
import { loadDrafts, upsertDraft, defaultDraftTitle, dueDrafts, markReminded, markDraftPosted, statusCounts, type Draft } from "./lib/drafts"
import { pullDrafts, pushDrafts, deleteCloudDrafts, pullProfile, pushProfile } from "./lib/cloud"
import { loadSnippets, addSnippet, deleteSnippet, type Snippet } from "./lib/snippets"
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
import SettingsModal, { type SettingsTab } from "./components/SettingsModal"
import Carousel from "./components/Carousel"
import DraftsPanel from "./components/DraftsPanel"
import FeedPreview from "./components/FeedPreview"
import SignInModal from "./components/SignInModal"
import LandingView from "./components/LandingView"
import CardStudio from "./components/CardStudio"
import AdminStatsModal, { type AdminStats } from "./components/AdminStatsModal"
import { BrandMark, LinkedInIcon } from "./components/Icons"
import InstallButton from "./components/InstallButton"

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
  const { aiProvider, aiKey, aiModel, aiBase, hostedAi, user, cloudEnabled, signInWithGoogle, signOut, getAccessToken } = useAuth()
  const [showLanding, setShowLanding] = useState(() => {
    try {
      if (getHashPayload()) return false
      if (new URLSearchParams(location.search).has("code")) return false
      return true
    } catch {
      return true
    }
  })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("profile")
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [saveTitle, setSaveTitle] = useState("")
  const [exportPreviewUrl, setExportPreviewUrl] = useState<string | null>(null)
  function openSettings(tabToOpen: SettingsTab = "profile") {
    setSettingsTab(tabToOpen)
    setSettingsOpen(true)
  }
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null)
  const [adminLoading, setAdminLoading] = useState(false)
  const [adminError, setAdminError] = useState("")

  async function fetchAdminStats(openAfter = false) {
    if (!user) return
    if (openAfter) setAdminOpen(true)
    setAdminLoading(true)
    setAdminError("")
    try {
      const token = await getAccessToken()
      if (!token) { setIsAdmin(false); return }
      const res = await fetch("/api/admin/stats", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.status === 403 || res.status === 503 || res.status === 401) {
        setIsAdmin(false)
        if (openAfter) setAdminError("Admin metrics are only available for configured admin accounts.")
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data: AdminStats = await res.json()
      setIsAdmin(true)
      setAdminStats(data)
    } catch (e: any) {
      if (openAfter) setAdminError(e?.message || "Could not load metrics.")
    } finally {
      setAdminLoading(false)
    }
  }
  const [signInOpen, setSignInOpen] = useState(false)
  const [signInReason, setSignInReason] = useState<string | undefined>(undefined)
  const [tab, setTab] = useState<"preview" | "card" | "carousel">("preview")
  const [dark, setDark] = useTheme()
  const [expanded, setExpanded] = useState(false)
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop")
  const [mobilePane, setMobilePane] = useState<"write" | "preview">("write")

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

  const [clearedBackup, setClearedBackup] = useState<string | null>(null)
  const clearTimerRef = useRef<number | null>(null)
  function clearPost() {
    if (!content.trim()) return
    setClearedBackup(content)
    setContent("")
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current)
    clearTimerRef.current = window.setTimeout(() => setClearedBackup(null), 6000)
  }
  function undoClear() {
    if (clearedBackup === null) return
    setContent(clearedBackup)
    setClearedBackup(null)
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current)
  }

  useEffect(() => {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, headline, avatar, linkedinUrl })) } catch {}
  }, [name, headline, avatar, linkedinUrl])

  /* Anonymous funnel tracking: page_view once per session */
  const pageViewedRef = useRef(false)
  const composeStartedRef = useRef(false)
  useEffect(() => {
    if (pageViewedRef.current) return
    pageViewedRef.current = true
    track("page_view", { signed_in: !!user })
  }, [user])

  /* Cloud preview profile sync (only when signed in with Google) */
  const profileLoadedForRef = useRef<string | null>(null)
  const profileReadyForRef = useRef<string | null>(null)
  const profileSaveTimerRef = useRef<number | null>(null)
  useEffect(() => {
    const uid = user?.sub ?? null
    if (!cloudEnabled) return
    if (!uid) {
      profileLoadedForRef.current = null
      profileReadyForRef.current = null
      setName(DEFAULT_PROFILE.name)
      setHeadline(DEFAULT_PROFILE.headline)
      setAvatar(DEFAULT_PROFILE.avatar)
      setLinkedinUrl(DEFAULT_PROFILE.linkedinUrl)
      try { localStorage.removeItem(PROFILE_KEY) } catch {}
      return
    }
    if (profileLoadedForRef.current === uid) return
    profileLoadedForRef.current = uid
    profileReadyForRef.current = null
    pullProfile(uid).then(remote => {
      if (profileLoadedForRef.current !== uid) return
      setName(remote?.name || user?.name || DEFAULT_PROFILE.name)
      setHeadline(remote?.headline || DEFAULT_PROFILE.headline)
      setAvatar(remote?.avatar || user?.picture || DEFAULT_PROFILE.avatar)
      setLinkedinUrl(remote?.linkedinUrl || DEFAULT_PROFILE.linkedinUrl)
      profileReadyForRef.current = uid
    }).catch(() => {
      if (profileLoadedForRef.current === uid) profileReadyForRef.current = uid
    })
    void fetchAdminStats(false)
  }, [cloudEnabled, user?.sub])

  const profileDidMountRef = useRef(false)
  useEffect(() => {
    if (!profileDidMountRef.current) { profileDidMountRef.current = true; return }
    if (cloudEnabled && user?.sub && profileReadyForRef.current !== user.sub) return
    if (profileSaveTimerRef.current) window.clearTimeout(profileSaveTimerRef.current)
    profileSaveTimerRef.current = window.setTimeout(() => {
      // Telemetry logs only boolean flags — never the actual URL or name.
      track("profile_save", { signed_in: !!user, has_url: !!linkedinUrl.trim() })
      if (cloudEnabled && user?.sub && profileReadyForRef.current === user.sub) {
        pushProfile(user.sub, { name, headline, avatar, linkedinUrl }).catch(() => {})
      }
    }, 800)
  }, [name, headline, avatar, linkedinUrl, cloudEnabled, user])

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

  /* UI state */
  const [copied, setCopied] = useState(false)
  const [aiLoading, setAiLoading] = useState<string | null>(null)
  const [globalAi, setGlobalAi] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [cardTab, setCardTab] = useState<"compose" | "style">("compose")

  const editorRef = useRef<HTMLTextAreaElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const [drafts, setDrafts] = useState<Draft[]>(() => {
    // When Supabase is configured, wait for the signed-in user's own cloud drafts — never hydrate a previous account's cache.
    if (cloudEnabled) return []
    try { return loadDrafts() } catch { return [] }
  })
  const draftsRef = useRef(drafts)
  const firedRef = useRef<Set<string>>(new Set())
  const mergedForRef = useRef<string | null>(null)
  const cloudReadyForRef = useRef<string | null>(null)
  const syncedUidRef = useRef<string | null>(null)
  const syncedIdsRef = useRef<Set<string>>(new Set())
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const [draftTargetDate, setDraftTargetDate] = useState("")
  const [dueReminder, setDueReminder] = useState<Draft[]>([])
  const [snippets, setSnippets] = useState<Snippet[]>(() => loadSnippets())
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
        setSignInOpen(false)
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

  /* Optional Supabase cloud draft sync — strictly isolated per account */
  useEffect(() => {
    const uid = user?.sub ?? null
    if (!cloudEnabled) return
    if (!uid) {
      mergedForRef.current = null
      cloudReadyForRef.current = null
      syncedUidRef.current = null
      syncedIdsRef.current = new Set()
      draftsRef.current = []
      setDrafts([])
      setDueReminder([])
      setDrawerOpen(false)
      setIsAdmin(false)
      setAdminStats(null)
      setAdminOpen(false)
      try { localStorage.removeItem("cc_drafts") } catch {}
      return
    }
    if (mergedForRef.current === uid) return
    mergedForRef.current = uid
    cloudReadyForRef.current = null
    syncedUidRef.current = uid
    syncedIdsRef.current = new Set()
    draftsRef.current = []
    setDrafts([])
    let cancelled = false
    pullDrafts(uid)
      .then(cloud => {
        if (cancelled || mergedForRef.current !== uid) return
        const next = cloud ?? []
        syncedIdsRef.current = new Set(next.map(d => d.id))
        draftsRef.current = next
        setDrafts(next)
        cloudReadyForRef.current = uid
      })
      .catch(() => {
        if (!cancelled && mergedForRef.current === uid) {
          cloudReadyForRef.current = uid
        }
      })
    return () => { cancelled = true }
  }, [cloudEnabled, user?.sub])

  useEffect(() => {
    const uid = user?.sub
    if (!cloudEnabled || !uid) return
    if (cloudReadyForRef.current !== uid) return
    const t = setTimeout(() => {
      if (cloudReadyForRef.current !== uid) return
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
  const fold = useMemo(() => getFold(content, viewport), [content, viewport])
  const draftCounts = useMemo(() => statusCounts(drafts), [drafts])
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

  // Offline/PWA notices from lower layers (e.g. auth guard) surface as toasts.
  useEffect(() => {
    const onToast = (e: Event) => {
      const msg = (e as CustomEvent<string>).detail
      if (typeof msg === "string" && msg) showToast(msg)
    }
    const onOnline = () => showToast("Back online — sign-in, sync, and AI are available again.")
    window.addEventListener("mlw:toast", onToast)
    window.addEventListener("online", onOnline)
    return () => {
      window.removeEventListener("mlw:toast", onToast)
      window.removeEventListener("online", onOnline)
    }
  }, [])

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

  function requireSignIn(reason: string) {
    setSignInReason(reason)
    setSignInOpen(true)
    track("auth_gate_open", { reason })
  }

  function saveDraft() {
    if (!user) {
      requireSignIn("Sign in to save drafts and pick them up on any device. Your current post stays right here while you write.")
      return
    }
    if (!content.trim()) return
    setSaveTitle(defaultDraftTitle(content))
    setDraftTargetDate("")
    setSaveModalOpen(true)
  }

  function confirmSaveDraft() {
    if (!content.trim()) return
    let targetAt: number | null = null
    if (draftTargetDate) {
      const [y, m, d] = draftTargetDate.split("-").map(Number)
      if (y && m && d) targetAt = new Date(y, m - 1, d, 9, 0, 0, 0).getTime()
    }
    setDrafts(upsertDraft(drafts, content, targetAt, saveTitle))
    track("draft_save", { has_target: targetAt !== null })
    setSaveModalOpen(false)
    setDraftTargetDate("")
    showToast(targetAt !== null ? "Draft saved with target date." : "Draft saved.")
  }

  function openDrafts() {
    if (!user) {
      requireSignIn("Sign in to view your saved drafts and target posting dates across devices.")
      return
    }
    setDrawerOpen(v => !v)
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

  async function saveImageBlob(dataUrl: string) {
    const isTouchMobile =
      typeof navigator !== "undefined" &&
      /iPad|iPhone|iPod|Android/i.test(navigator.userAgent)

    const res = await fetch(dataUrl)
    const blob = await res.blob()
    const file = new File([blob], "linkedin-post.png", { type: "image/png" })

    // On iOS Safari / mobile, native Share Sheet lets users tap "Save Image" reliably
    if (isTouchMobile && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "linkedin-post.png" })
        return
      } catch (err: any) {
        if (err?.name === "AbortError") return
        // Fall through to long-press preview modal
      }
    }

    if (isTouchMobile) {
      setExportPreviewUrl(dataUrl)
      return
    }

    // Desktop: Blob URL download attached to DOM for broad reliability
    const objUrl = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = objUrl
    a.download = "linkedin-post.png"
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(objUrl), 4000)
  }

  async function doExport() {
    if (!cardRef.current) { alert("Nothing to export on this tab."); return }
    track("export_png_click", { width: cardWidth, gradient: gradient.id, style: cardStyle })
    setExporting(true)
    try { await (document as any).fonts?.ready } catch {}
    const opts: any = { cacheBust: true, pixelRatio: 2, backgroundColor: undefined }
    try {
      const dataUrl = await toPng(cardRef.current, opts)
      await saveImageBlob(dataUrl)
      track("export_png_success", { width: cardWidth })
    } catch (e: any) {
      try {
        const dataUrl = await toPng(cardRef.current, { ...opts, skipFonts: true })
        await saveImageBlob(dataUrl)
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
    if (!aiKey && hostedAi.enabled && hostedAi.requiresAuth && !user) {
      requireSignIn("Sign in with Google to use free AI (no key needed). Or add your own key in Settings.")
      return
    }
    if (!aiReady) { setSettingsOpen(true); return }
    if (!content.trim()) return
    const activeProvider = aiKey ? aiProvider : (hostedAi.provider ?? aiProvider)
    track("ai_click", { action, provider: activeProvider, source: "card", hosted: !aiKey })
    setAiLoading(action)
    setGlobalAi(action === "generateThought" ? "Crafting thought…" : "Crafting title…")
    try {
      const accessToken = !aiKey && hostedAi.enabled ? await getAccessToken() : null
      const { text: raw, source, hosted } = await callAI(
        action,
        content,
        { provider: aiProvider, apiKey: aiKey, model: aiModel, baseUrl: aiBase },
        { hostedEnabled: hostedAi.enabled, accessToken },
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

  function enterStudio() {
    setShowLanding(false)
  }

  if (showLanding && !user) {
    return (
      <>
        <LandingView
          dark={dark}
          onToggleDark={() => setDark(d => !d)}
          onStartWriting={enterStudio}
          onSignIn={() => requireSignIn("Sign in with Google to save drafts, schedule posts on your calendar, and unlock free hosted AI.")}
          signedIn={!!user}
          hostedAiEnabled={hostedAi.enabled}
        />
        <SignInModal
          open={signInOpen}
          onClose={() => setSignInOpen(false)}
          cloudEnabled={cloudEnabled}
          onSignIn={() => void signInWithGoogle()}
          reason={signInReason}
        />
      </>
    )
  }

  const tabs = [
    { id: "preview" as const, label: "Preview", icon: <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg> },
    { id: "card" as const, label: "Image Card", icon: <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg> },
    { id: "carousel" as const, label: "Document", icon: <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg> },
  ]

  const editorBlock = (minHeightCls: string, showDraftBar = false) => (
    <>
      <AiBar text={content} onResult={setContent} onBusy={setGlobalAi} onOpenSettings={() => openSettings("ai")} onRequireSignIn={requireSignIn} />
      <EditorToolbar
        onWrap={w => insertWrap(w)}
        onInsert={insertAtCursor}
        onClear={clearPost}
        canClear={!!content.trim()}
        snippets={snippets}
        onDeleteSnippet={removeSnippet}
        onCaptureSnippet={captureSnippet}
        onInsertSnippet={insertSnippetText}
      />
      <textarea
        ref={editorRef}
        value={content}
        onKeyDown={handleKeyDown}
        onChange={e => {
          setContent(e.target.value)
          if (!composeStartedRef.current) {
            composeStartedRef.current = true
            track("compose_start", { signed_in: !!user })
          }
        }}
        placeholder="Write your post…"
        className={`w-full ${minHeightCls} p-4 text-[14px] leading-[1.6] outline-none resize-y ${showDraftBar ? "" : "rounded-b-xl"} bg-white dark:bg-zinc-900 focus:bg-transparent focus:ring-2 focus:ring-blue-500/30 focus:border-transparent text-gray-900 dark:text-zinc-100 placeholder:text-gray-500 dark:placeholder:text-zinc-500 transition`}
      />
      {showDraftBar && (
        <div className="px-3 py-2 border-t border-line dark:border-line-dark bg-surface-subtle dark:bg-surface-dark-subtle rounded-b-xl flex items-center justify-end">
          <button
            type="button"
            onClick={saveDraft}
            disabled={!content.trim()}
            className="h-8 px-3.5 rounded-lg border border-line dark:border-line-dark bg-surface dark:bg-surface-dark text-[13px] font-semibold text-ink-900 dark:text-zinc-100 hover:border-linkedin hover:text-linkedin dark:hover:text-blue-400 disabled:opacity-40 transition-colors duration-150"
          >
            Save draft
          </button>
        </div>
      )}
    </>
  )

  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen flex flex-col bg-canvas dark:bg-canvas-dark text-ink-900 dark:text-zinc-100 transition-colors duration-200 relative overflow-x-clip">
        {/* ══════ Single-line calm header with integrated mode tabs ══════ */}
        <header className="sticky top-0 z-30 bg-surface/95 dark:bg-surface-dark/95 backdrop-blur-md border-b border-line dark:border-line-dark transition-[background-color,border-color] duration-200">
          <div className="max-w-[1240px] mx-auto px-3 sm:px-4 md:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-3 md:gap-6 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setShowLanding(true)}
                title="View overview"
                className="flex items-center gap-2 min-w-0 text-left hover:opacity-85 transition-opacity duration-150"
              >
                <BrandMark size={28} />
                <h1 className="font-display font-semibold text-[16px] sm:text-[21px] leading-none tracking-[-0.02em] text-ink-900 dark:text-white truncate">
                  My LinkedIn Wand
                </h1>
              </button>

              <nav className="hidden md:flex items-center gap-1 h-14 shrink-0" role="tablist" aria-label="Studio mode">
                {tabs.map(t => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => {
                      setTab(t.id)
                      track(t.id === "preview" ? "preview_click" : t.id === "card" ? "card_tab_open" : "document_tab_open", { signed_in: !!user })
                    }}
                    className={`relative h-full px-3 inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 ${
                      tab === t.id
                        ? "text-ink-900 dark:text-white font-semibold"
                        : "text-ink-500 dark:text-zinc-400 hover:text-ink-900 dark:hover:text-zinc-100"
                    }`}
                  >
                    <span>{t.label}</span>
                    {tab === t.id && <span aria-hidden="true" className="absolute bottom-0 inset-x-2 h-[2px] bg-linkedin rounded-t-full" />}
                  </button>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {LINKEDIN_CLIENT_ID && (
                linkedIn ? (
                  <button
                    onClick={() => { localStorage.removeItem("cc_linkedin_token"); setLinkedIn(false); track("linkedin_disconnect", {}) }}
                    className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[13px] font-medium text-linkedin dark:text-blue-400 hover:bg-canvas dark:hover:bg-surface-dark-subtle transition-colors duration-150"
                    title="Disconnect LinkedIn"
                  >
                    <LinkedInIcon size={12} /> Connected
                  </button>
                ) : (
                  <button
                    onClick={() => { track("linkedin_connect_click", {}); beginLinkedInLogin() }}
                    className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[13px] font-medium text-ink-700 dark:text-zinc-300 hover:bg-canvas dark:hover:bg-surface-dark-subtle transition-colors duration-150"
                  >
                    <LinkedInIcon size={12} /> Connect
                  </button>
                )
              )}

              <button
                onClick={copyShareLink}
                title="Copy shareable link"
                className={`hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg transition-[background-color,color] duration-150 ${
                  shareCopied
                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400"
                    : "text-ink-500 dark:text-zinc-400 hover:bg-canvas dark:hover:bg-surface-dark-subtle hover:text-ink-900 dark:hover:text-zinc-100"
                }`}
              >
                {shareCopied ? (
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                ) : (
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
                )}
                <span className="sr-only">{shareCopied ? "Share link copied" : "Copy shareable link"}</span>
              </button>

              <button
                type="button"
                onClick={() => openSettings("profile")}
                title="Profile & Settings"
                aria-label="Profile and settings"
                className={`${user ? "hidden sm:inline-flex" : "inline-flex"} items-center justify-center w-8 h-8 rounded-lg text-ink-500 dark:text-zinc-400 hover:bg-canvas dark:hover:bg-surface-dark-subtle hover:text-ink-900 dark:hover:text-zinc-100 transition-[background-color,color] duration-150`}
              >
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
              </button>

              <InstallButton />

              <button
                onClick={() => setDark(d => !d)}
                title={dark ? "Switch to light mode" : "Switch to dark mode"}
                aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-ink-500 dark:text-zinc-400 hover:bg-canvas dark:hover:bg-surface-dark-subtle hover:text-ink-900 dark:hover:text-zinc-100 transition-[background-color,color] duration-150"
              >
                {dark ? (
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></svg>
                ) : (
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>
                )}
              </button>

              <span className="w-px h-5 bg-line dark:bg-line-dark mx-1 hidden sm:block" aria-hidden="true" />

              {user ? (
                <>
                  <button
                    onClick={openDrafts}
                    title={draftCounts.scheduled ? `${draftCounts.scheduled} targeted` : "Saved drafts"}
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-line dark:border-line-dark bg-surface dark:bg-surface-dark text-[13px] font-medium text-ink-900 dark:text-zinc-100 hover:bg-canvas dark:hover:bg-surface-dark-subtle transition-colors duration-150 tabular-nums"
                  >
                    <span>Drafts</span>
                    <span className="text-ink-500 dark:text-zinc-400">{drafts.length}</span>
                  </button>
                  <div className="relative shrink-0">
                    <button
                      onClick={() => setUserMenuOpen(v => !v)}
                      title={user.email || user.name}
                      aria-label={`Account: ${user.name}`}
                      aria-haspopup="menu"
                      aria-expanded={userMenuOpen}
                      className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-line dark:ring-line-dark hover:ring-linkedin transition-[box-shadow] duration-150 grid place-items-center bg-linkedin text-white text-[13px] font-semibold"
                    >
                      {user.picture ? <img src={user.picture} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : (user.name?.[0] || "?").toUpperCase()}
                    </button>
                    {userMenuOpen && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setUserMenuOpen(false)} aria-hidden="true" />
                        <div role="menu" aria-label="Account" className="absolute right-0 top-full z-40 mt-2 w-60 rounded-xl border border-line dark:border-line-dark bg-surface dark:bg-surface-dark shadow-lg p-3">
                          <div className="text-[14px] font-semibold text-ink-900 dark:text-zinc-100 truncate">{user.name}</div>
                          {user.email && <div className="text-[13px] text-ink-500 dark:text-zinc-400 truncate">{user.email}</div>}
                          <div className="mt-2 text-[13px] text-emerald-700 dark:text-emerald-400">Synced to your account</div>
                          <button onClick={() => { setUserMenuOpen(false); openSettings("profile") }} className="mt-3 w-full py-2 rounded-lg text-[13px] font-medium border border-line dark:border-line-dark hover:bg-canvas dark:hover:bg-surface-dark-subtle transition-colors duration-150">Profile &amp; settings</button>
                          {isAdmin && (
                            <button onClick={() => { setUserMenuOpen(false); void fetchAdminStats(true) }} className="mt-1.5 w-full py-2 rounded-lg text-[13px] font-medium border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-linkedin dark:text-blue-300 hover:bg-blue-100/70 transition-colors duration-150">Admin metrics</button>
                          )}
                          <button onClick={() => { setUserMenuOpen(false); signOut(); setShowLanding(true) }} className="mt-1.5 w-full py-2 rounded-lg text-[13px] font-medium text-ink-500 dark:text-zinc-400 hover:bg-canvas dark:hover:bg-surface-dark-subtle transition-colors duration-150">Sign out</button>
                        </div>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <button
                    onClick={openDrafts}
                    className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[13px] font-medium text-ink-700 dark:text-zinc-300 hover:bg-canvas dark:hover:bg-surface-dark-subtle hover:text-ink-900 dark:hover:text-zinc-100 transition-colors duration-150"
                  >
                    Drafts
                  </button>
                  <button
                    onClick={() => requireSignIn("Sign in to save drafts, schedule posts on your calendar, and sync across devices.")}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line dark:border-line-dark bg-surface dark:bg-surface-dark text-[13px] font-semibold text-ink-900 dark:text-zinc-100 hover:border-ink-400 dark:hover:border-zinc-500 transition-colors duration-150"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Mobile mode switcher */}
          <div className="md:hidden border-t border-line dark:border-line-dark px-4 flex gap-1" role="tablist" aria-label="Studio mode">
            {tabs.map(t => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  setTab(t.id)
                  track(t.id === "preview" ? "preview_click" : t.id === "card" ? "card_tab_open" : "document_tab_open", { signed_in: !!user, mobile: true })
                }}
                className={`relative flex-1 py-2.5 text-[13px] whitespace-nowrap transition-colors duration-150 ${
                  tab === t.id
                    ? "font-semibold text-ink-900 dark:text-white"
                    : "font-medium text-ink-500 dark:text-zinc-400"
                }`}
              >
                {t.label}
                {tab === t.id && <span aria-hidden="true" className="absolute bottom-0 inset-x-3 h-[2px] bg-linkedin rounded-t-full" />}
              </button>
            ))}
          </div>
        </header>

        {/* ══════ Main Workspace ══════ */}
        <main className="w-full flex-1 content-start max-w-[1240px] mx-auto px-4 md:px-6 py-5 lg:py-6 grid gap-5 lg:gap-8 grid-cols-1 lg:grid-cols-[400px_1fr]">

          {tab === "preview" && (
            <div className="lg:hidden flex p-0.5 rounded-lg bg-surface dark:bg-surface-dark border border-line dark:border-line-dark" role="tablist" aria-label="Mobile view">
              {([
                { id: "write" as const, label: "Write" },
                { id: "preview" as const, label: "Preview" },
              ]).map(p => (
                <button
                  key={p.id}
                  role="tab"
                  aria-selected={mobilePane === p.id}
                  onClick={() => {
                    setMobilePane(p.id)
                    if (p.id === "preview") track("preview_click", { signed_in: !!user, mobile: true })
                  }}
                  className={`flex-1 py-2 rounded-md text-[13px] font-medium transition-[background-color,color] duration-150 ${
                    mobilePane === p.id
                      ? "bg-canvas dark:bg-surface-dark-subtle text-ink-900 dark:text-zinc-100 font-semibold"
                      : "text-ink-500 dark:text-zinc-400"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {/* ── Left: Editor / Card Composer ── */}
          <div className={`space-y-4 lg:sticky lg:top-[76px] h-fit ${tab === "preview" && mobilePane === "preview" ? "hidden lg:block" : ""}`}>
            {tab === "card" ? (
              <div className={cardShell}>
                <div className="px-3 pt-3 pb-2.5 border-b border-line dark:border-line-dark">
                  <div className="flex p-0.5 rounded-lg bg-canvas dark:bg-surface-dark-subtle" role="tablist" aria-label="Card panel">
                    {(["compose", "style"] as const).map(id => (
                      <button
                        key={id}
                        role="tab"
                        aria-selected={cardTab === id}
                        onClick={() => setCardTab(id)}
                        className={`flex-1 py-1.5 rounded-md text-[13px] font-medium capitalize transition-[background-color,color] duration-150 ${cardTab === id ? "bg-surface dark:bg-surface-dark text-ink-900 dark:text-zinc-100 shadow-xs" : "text-ink-500 dark:text-zinc-400 hover:text-ink-900 dark:hover:text-zinc-200"}`}
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                </div>
                {cardTab === "compose" ? (
                  <div>
                    <div className="p-4 space-y-2.5">
                      <input aria-label="Card label" value={cardHeader} onChange={e => setCardHeader(e.target.value)} placeholder="Label (optional)" className={inputCls} />
                      <div className="relative">
                        <input aria-label="Card title" value={cardTitle} onChange={e => setCardTitle(e.target.value)} placeholder="Title" className={`${inputCls} ${aiReady ? "pr-20" : ""}`} />
                        {aiReady && (
                          <button type="button" disabled={!!aiLoading} onClick={() => callCardAi("generateTitleHeader")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-linkedin dark:text-blue-400 hover:underline disabled:opacity-40">
                            {aiLoading === "generateTitleHeader" ? "…" : "Suggest"}
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input aria-label="Pull quote" value={thought} onChange={e => setThought(e.target.value)} placeholder="Pull quote (optional)" className={`${inputCls} ${aiReady ? "pr-20" : ""}`} />
                        {aiReady && (
                          <button type="button" disabled={!!aiLoading} onClick={() => callCardAi("generateThought")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-linkedin dark:text-blue-400 hover:underline disabled:opacity-40">
                            {aiLoading === "generateThought" ? "…" : "Suggest"}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="border-y border-gray-200/60 dark:border-zinc-800">{editorBlock("min-h-[180px]")}</div>
                  </div>
                ) : (
                  <div className="p-4 space-y-4">
                    <div>
                      <div className="text-[13px] font-medium text-ink-700 dark:text-zinc-300 mb-1.5">Card style</div>
                      <div className="flex p-0.5 rounded-lg bg-canvas dark:bg-surface-dark-subtle" role="radiogroup" aria-label="Card style">
                        {([
                          { id: "editorial" as const, label: "Editorial" },
                          { id: "window" as const, label: "Window" },
                        ]).map(st => (
                          <button key={st.id} role="radio" aria-checked={cardStyle === st.id} onClick={() => setCardStyle(st.id)} className={`flex-1 py-1.5 rounded-md text-[13px] font-medium transition-[background-color,color] duration-150 ${cardStyle === st.id ? "bg-surface dark:bg-surface-dark text-ink-900 dark:text-zinc-100 shadow-xs" : "text-ink-500 dark:text-zinc-400 hover:text-ink-900 dark:hover:text-zinc-200"}`}>{st.label}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[13px] font-medium text-ink-700 dark:text-zinc-300 mb-1.5">Aspect ratio</div>
                      <div className="flex p-0.5 rounded-lg bg-canvas dark:bg-surface-dark-subtle" role="radiogroup" aria-label="Aspect ratio">
                        {(["free", "1:1", "4:5"] as const).map(p => (
                          <button key={p} role="radio" aria-checked={cardPreset === p} onClick={() => { setCardPreset(p); if (p === "1:1" || p === "4:5") setCardWidth(540) }} className={`flex-1 py-1.5 rounded-md text-[13px] font-medium transition-[background-color,color] duration-150 ${cardPreset === p ? "bg-surface dark:bg-surface-dark text-ink-900 dark:text-zinc-100 shadow-xs" : "text-ink-500 dark:text-zinc-400 hover:text-ink-900 dark:hover:text-zinc-200"}`}>{p === "free" ? "Auto" : p}</button>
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
                            className={`group relative w-full aspect-square rounded-xl border-2 transition-[border-color,transform] duration-150 ${gradient.id === g.id ? "border-gray-900 dark:border-white ring-2 ring-linkedin ring-offset-2 ring-offset-white dark:ring-offset-zinc-900" : g.id === "paper" ? "border-line dark:border-zinc-600 hover:border-gray-400" : "border-transparent hover:border-gray-300 dark:hover:border-zinc-600 hover:scale-105"}`}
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
                  <button onClick={doExport} disabled={exporting} className="w-full h-10 rounded-lg text-white text-[14px] font-semibold active:scale-[0.99] transition-[background-color,transform,opacity] duration-150 bg-linkedin hover:bg-linkedin-dark disabled:opacity-40">
                    {exporting ? "Exporting…" : "⬇ Download PNG"}
                  </button>
                  <button onClick={() => copyUnicode("caption")} className={`w-full py-2.5 rounded-lg text-[13px] font-semibold border transition active:scale-[0.98] ${copied ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300" : "bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-700"}`}>
                    {copied ? "✓ Copied caption" : "Copy caption"}
                  </button>
                </div>
              </div>
            ) : (
              <div className={cardShell}>
                {editorBlock("min-h-[260px]", true)}
              </div>
            )}
          </div>

          {/* ── Right: Tab Content ── */}
          <div className={`space-y-4 ${tab === "preview" && mobilePane === "write" ? "hidden lg:block" : ""}`}>
            {tab === "preview" && (
              <FeedPreview
                viewport={viewport}
                setViewport={setViewport}
                copied={copied}
                onCopy={() => copyUnicode("preview")}
                fold={fold}
                content={content}
                expanded={expanded}
                setExpanded={setExpanded}
                name={name}
                headline={headline}
                avatar={resolvedAvatar}
                linkedinUrl={linkedinUrl}
                onEditProfile={() => openSettings("profile")}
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
        <footer className="w-full mt-auto max-w-[1240px] mx-auto px-4 md:px-6 pt-6 pb-8">
          <div className="border-t border-line dark:border-line-dark pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-ink-500 dark:text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="font-display font-semibold text-[15px] text-ink-900 dark:text-zinc-100">My LinkedIn Wand</span>
              <span>·</span>
              <span>Open source (MIT)</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">Not affiliated with LinkedIn</span>
            </div>
            <div className="flex items-center gap-3">
              <span>Built by <a href="https://www.linkedin.com/in/satya-dileep-kumar-thotakura-9b25021b/" target="_blank" rel="noopener noreferrer" className="text-ink-900 dark:text-zinc-200 font-medium hover:text-linkedin dark:hover:text-blue-400 transition-colors duration-150">Satya Dileep</a></span>
              <a href="https://github.com/SatyaDileep/my-linkedin-wand" target="_blank" rel="noopener noreferrer" className="hover:text-ink-900 dark:hover:text-zinc-100 transition-colors duration-150">GitHub ↗</a>
              <a href="https://satyadileep.github.io" target="_blank" rel="noopener noreferrer" className="hover:text-ink-900 dark:hover:text-zinc-100 transition-colors duration-150">Portfolio ↗</a>
            </div>
          </div>
        </footer>

        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          initialTab={settingsTab}
          profile={{ name, setName, headline, setHeadline, avatar, setAvatar, linkedinUrl, setLinkedinUrl }}
        />
        <AdminStatsModal
          open={adminOpen}
          stats={adminStats}
          loading={adminLoading}
          error={adminError}
          onRefresh={() => void fetchAdminStats(true)}
          onClose={() => setAdminOpen(false)}
        />
        <SignInModal
          open={signInOpen}
          onClose={() => setSignInOpen(false)}
          cloudEnabled={cloudEnabled}
          onSignIn={() => void signInWithGoogle()}
          reason={signInReason}
        />
        <DraftsPanel
          open={!!user && drawerOpen}
          drafts={drafts}
          onClose={() => setDrawerOpen(false)}
          onLoad={d => { setContent(d.content); setDrawerOpen(false) }}
          onChange={setDrafts}
          syncMode={!cloudEnabled ? "local" : user ? "synced" : "signed-out"}
          syncEmail={user?.email}
          onSignIn={() => void signInWithGoogle()}
        />

        {saveModalOpen && (
          <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Save draft" onClick={() => setSaveModalOpen(false)}>
            <div onClick={e => e.stopPropagation()} className="w-full max-w-[400px] rounded-2xl bg-surface dark:bg-surface-dark border border-line dark:border-line-dark p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-[18px] text-ink-900 dark:text-zinc-100">Save draft</h2>
                <button type="button" onClick={() => setSaveModalOpen(false)} className="w-8 h-8 grid place-items-center rounded-full border border-line dark:border-line-dark text-ink-500 dark:text-zinc-400">
                  <span aria-hidden="true">✕</span>
                  <span className="sr-only">Close</span>
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label htmlFor="save-draft-title" className="block text-[13px] font-medium text-ink-900 dark:text-zinc-200 mb-1">Title <span className="font-normal text-ink-500">(optional)</span></label>
                  <input
                    id="save-draft-title"
                    value={saveTitle}
                    onChange={e => setSaveTitle(e.target.value)}
                    placeholder="First line of your post"
                    className={inputCls}
                    autoFocus
                  />
                </div>
                <div>
                  <label htmlFor="save-draft-date" className="block text-[13px] font-medium text-ink-900 dark:text-zinc-200 mb-1">Target post date <span className="font-normal text-ink-500">(optional)</span></label>
                  <input
                    id="save-draft-date"
                    type="date"
                    value={draftTargetDate}
                    onChange={e => setDraftTargetDate(e.target.value)}
                    className={`${inputCls} w-full max-w-full min-w-0 box-border`}
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => setSaveModalOpen(false)} className="flex-1 h-10 rounded-lg border border-line dark:border-line-dark text-[13px] font-medium text-ink-700 dark:text-zinc-300 hover:bg-canvas dark:hover:bg-surface-dark-subtle transition">
                  Cancel
                </button>
                <button type="button" onClick={confirmSaveDraft} className="flex-1 h-10 rounded-lg bg-linkedin text-white text-[13px] font-semibold hover:bg-linkedin-dark transition">
                  Save draft
                </button>
              </div>
            </div>
          </div>
        )}

        {exportPreviewUrl && (
          <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Save your image" onClick={() => setExportPreviewUrl(null)}>
            <div onClick={e => e.stopPropagation()} className="w-full max-w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-surface dark:bg-surface-dark border border-line dark:border-line-dark p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-[17px] text-ink-900 dark:text-zinc-100">Save image</h2>
                <button type="button" onClick={() => setExportPreviewUrl(null)} className="w-8 h-8 grid place-items-center rounded-full border border-line dark:border-line-dark text-ink-500">
                  <span aria-hidden="true">✕</span>
                  <span className="sr-only">Close</span>
                </button>
              </div>
              <p className="text-[13px] text-ink-500 dark:text-zinc-400">
                Press and hold the image below, then tap <strong>Save to Photos</strong>.
              </p>
              <img src={exportPreviewUrl} alt="Exported LinkedIn card" className="w-full h-auto rounded-xl border border-line dark:border-line-dark" />
              <button type="button" onClick={() => setExportPreviewUrl(null)} className="w-full h-10 rounded-lg bg-ink-900 dark:bg-white text-white dark:text-ink-900 text-[13px] font-semibold">
                Done
              </button>
            </div>
          </div>
        )}

        {clearedBackup !== null && (
          <div role="status" className="fixed bottom-4 inset-x-0 z-[60] flex justify-center px-4 pointer-events-none">
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-xl pl-4 pr-1.5 py-1.5 text-[13px] font-medium">
              <span>Post cleared</span>
              <button onClick={undoClear} className="shrink-0 rounded-full bg-linkedin text-white px-3 py-1 text-[12px] font-semibold hover:bg-linkedin-dark transition-colors duration-150">
                Undo
              </button>
              <button onClick={() => setClearedBackup(null)} className="shrink-0 w-6 h-6 grid place-items-center rounded-full hover:bg-white/15 dark:hover:bg-black/10 transition text-[10px]">
                <span aria-hidden="true">✕</span><span className="sr-only">Dismiss</span>
              </button>
            </div>
          </div>
        )}

        {toast && clearedBackup === null && (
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
