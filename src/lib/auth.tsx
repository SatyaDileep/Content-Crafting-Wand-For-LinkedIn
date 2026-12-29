import { createContext, useContext, useEffect, useState } from "react"
import { DEFAULT_GEMINI_MODEL, DEFAULT_GROQ_MODEL, DEFAULT_MODELS, GEMINI_MODELS, GROQ_MODELS, type AIProviderType } from "./gemini"

type User = { name: string; email: string; picture: string; sub: string } | null

type AuthCtx = {
  user: User
  setUser: (u: User)=>void
  aiProvider: AIProviderType
  setAiProvider: (p: AIProviderType)=>void
  aiKey: string
  setAiKey: (k: string)=>void
  aiModel: string
  setAiModel: (m: string)=>void
  aiBase: string
  setAiBase: (b: string)=>void
  signOut: ()=>void
}

const Ctx = createContext<AuthCtx>(null as any)

const PROVIDERS: AIProviderType[] = ["gemini", "groq", "openai", "anthropic", "openrouter"]
const geminiIds = GEMINI_MODELS.map(m => m.id)
const groqIds = GROQ_MODELS.map(m => m.id)
const keyStoreKey = (p: AIProviderType) => `cc_ai_key_${p}`
const modelStoreKey = (p: AIProviderType) => `cc_ai_model_${p}`

function initProvider(): AIProviderType {
  const v = localStorage.getItem("cc_ai_provider")
  if (v && (PROVIDERS as string[]).includes(v)) return v as AIProviderType
  if (localStorage.getItem("cc_groq_key") && !localStorage.getItem("cc_gemini_key")) return "groq"
  return "gemini"
}

/** Key saved specifically for a provider (per-provider store, then legacy per-provider keys). */
function storedKeyFor(p: AIProviderType): string {
  const per = localStorage.getItem(keyStoreKey(p))
  if (per) return per
  if (p === "gemini") return localStorage.getItem("cc_gemini_key") || ""
  if (p === "groq") return localStorage.getItem("cc_groq_key") || ""
  return ""
}

/** At startup the legacy generic key (cc_ai_key) belongs to the initially active provider. */
function initKey(p: AIProviderType): string {
  return storedKeyFor(p) || localStorage.getItem("cc_ai_key") || ""
}

function validModel(p: AIProviderType, m: string | null): string {
  if (!m) return DEFAULT_MODELS[p]
  if (p === "gemini") return geminiIds.includes(m as any) ? m : DEFAULT_GEMINI_MODEL
  if (p === "groq") return groqIds.includes(m as any) ? m : DEFAULT_GROQ_MODEL
  return m
}

function initModel(p: AIProviderType): string {
  const per = localStorage.getItem(modelStoreKey(p))
  if (per) return validModel(p, per)
  const legacy = localStorage.getItem("cc_ai_model")
  if (legacy && localStorage.getItem("cc_ai_provider") === p) return validModel(p, legacy)
  if (p === "gemini") return validModel(p, localStorage.getItem("cc_gemini_model"))
  if (p === "groq") return validModel(p, localStorage.getItem("cc_groq_model"))
  return validModel(p, legacy)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(()=>{
    try{ const v = localStorage.getItem("cc_user"); return v? JSON.parse(v): null }catch{ return null }
  })
  const [aiProvider, setAiProviderRaw] = useState<AIProviderType>(initProvider)
  const [aiKey, setAiKeyRaw] = useState<string>(() => initKey(initProvider()))
  const [aiModel, setAiModelRaw] = useState<string>(() => initModel(initProvider()))
  const [aiBase, setAiBaseRaw] = useState(()=> localStorage.getItem("cc_ai_base") || "")

  const setAiProvider = (p: AIProviderType) => {
    if (p === aiProvider) return
    // Preserve the outgoing provider's key/model before switching, so switching back restores them.
    if (aiKey) localStorage.setItem(keyStoreKey(aiProvider), aiKey)
    if (aiModel) localStorage.setItem(modelStoreKey(aiProvider), aiModel)
    const nextKey = storedKeyFor(p)
    const nextModel = initModel(p)
    setAiProviderRaw(p)
    localStorage.setItem("cc_ai_provider", p)
    setAiKeyRaw(nextKey)
    if (nextKey) localStorage.setItem("cc_ai_key", nextKey); else localStorage.removeItem("cc_ai_key")
    setAiModelRaw(nextModel)
    localStorage.setItem("cc_ai_model", nextModel)
  }
  const setAiKey = (k: string) => {
    setAiKeyRaw(k)
    if (k) { localStorage.setItem(keyStoreKey(aiProvider), k); localStorage.setItem("cc_ai_key", k) }
    else { localStorage.removeItem(keyStoreKey(aiProvider)); localStorage.removeItem("cc_ai_key") }
  }
  const setAiModel = (m: string) => {
    setAiModelRaw(m)
    localStorage.setItem(modelStoreKey(aiProvider), m)
    localStorage.setItem("cc_ai_model", m)
  }
  const setAiBase = (b: string)=>{ setAiBaseRaw(b); if(b) localStorage.setItem("cc_ai_base", b); else localStorage.removeItem("cc_ai_base") }
  useEffect(()=>{ if(user) localStorage.setItem("cc_user", JSON.stringify(user)); else localStorage.removeItem("cc_user") }, [user])
  const signOut = ()=> setUser(null)
  return <Ctx.Provider value={{ user, setUser, aiProvider, setAiProvider, aiKey, setAiKey, aiModel, setAiModel, aiBase, setAiBase, signOut }}>{children}</Ctx.Provider>
}
export const useAuth = ()=> useContext(Ctx)
