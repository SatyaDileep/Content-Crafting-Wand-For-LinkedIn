function isAllowedRedirectUri(uri: string, req: any): boolean {
  try {
    const parsed = new URL(uri)
    if (parsed.pathname !== "/auth/linkedin/callback") return false
    const allowedEnv = (process.env.LINKEDIN_ALLOWED_ORIGINS || "")
      .split(",")
      .map(s => s.trim())
      .filter(Boolean)
    if (allowedEnv.length > 0) return allowedEnv.includes(parsed.origin)
    const host = (req.headers?.["x-forwarded-host"] || req.headers?.host || "") as string
    if (host && parsed.host === host) return true
    return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1"
  } catch {
    return false
  }
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" })
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {})
  const code = typeof body.code === "string" ? body.code : ""
  const redirect_uri = typeof body.redirect_uri === "string" ? body.redirect_uri : ""
  if (!code) return res.status(400).json({ error: "Missing code" })
  if (!redirect_uri || !isAllowedRedirectUri(redirect_uri, req)) {
    return res.status(400).json({ error: "Invalid redirect_uri" })
  }
  const clientId = process.env.LINKEDIN_CLIENT_ID || process.env.VITE_LINKEDIN_CLIENT_ID
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    return res.status(501).json({ error: "LinkedIn OAuth not configured. Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET." })
  }
  try {
    const r = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    })
    const data = await r.json()
    if (!r.ok) return res.status(r.status).json(data)
    return res.status(200).json(data)
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "token exchange failed" })
  }
}
