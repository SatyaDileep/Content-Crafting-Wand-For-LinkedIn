export const LINKEDIN_CLIENT_ID = (import.meta.env.VITE_LINKEDIN_CLIENT_ID as string | undefined) || ""
const STATE_KEY = "cc_linkedin_oauth_state"

function redirectUri() {
  return `${location.origin}/auth/linkedin/callback`
}

function generateState(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export function linkedinAuthUrl(state = "") {
  if (!LINKEDIN_CLIENT_ID) return ""
  const scope = encodeURIComponent("openid profile email w_member_social")
  const resolvedState = state || generateState()
  return `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${encodeURIComponent(LINKEDIN_CLIENT_ID)}&redirect_uri=${encodeURIComponent(redirectUri())}&scope=${scope}&state=${encodeURIComponent(resolvedState)}`
}

export function beginLinkedInLogin() {
  if (!LINKEDIN_CLIENT_ID) return false
  const state = generateState()
  try { sessionStorage.setItem(STATE_KEY, state) } catch {}
  const url = linkedinAuthUrl(state)
  if (!url) return false
  location.href = url
  return true
}

export function verifyLinkedInState(returnedState: string | null): boolean {
  let expected = ""
  try {
    expected = sessionStorage.getItem(STATE_KEY) || ""
    sessionStorage.removeItem(STATE_KEY)
  } catch {
    return false
  }
  return !!expected && !!returnedState && expected === returnedState
}

export async function exchangeLinkedInCode(code: string): Promise<string | null> {
  try {
    const res = await fetch("/api/linkedin/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, redirect_uri: redirectUri() }),
    })
    if (!res.ok) return null
    const data = await res.json()
    return typeof data?.access_token === "string" ? data.access_token : null
  } catch {
    return null
  }
}

export function shareOnLinkedIn(text: string) {
  const intent = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`
  window.open(intent, "_blank", "noopener,noreferrer")
}

export async function postViaApi(text: string): Promise<boolean> {
  const token = localStorage.getItem("cc_linkedin_token")
  if (!token) return false
  try {
    const res = await fetch("/api/linkedin/post", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text }),
    })
    return res.ok
  } catch {
    return false
  }
}
