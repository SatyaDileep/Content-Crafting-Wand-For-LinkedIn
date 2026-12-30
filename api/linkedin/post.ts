const LINKEDIN_VERSION = process.env.LINKEDIN_API_VERSION || "202611"

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" })
  const auth = req.headers.authorization as string | undefined
  const token = auth?.replace(/^Bearer\s+/i, "").trim()
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {})
  const text = typeof body.text === "string" ? body.text.trim() : ""
  if (!token) return res.status(401).json({ error: "Missing LinkedIn token" })
  if (!text) return res.status(400).json({ error: "Missing text" })
  if (text.length > 3000) return res.status(400).json({ error: "Post exceeds LinkedIn's 3,000-character limit" })
  try {
    const meRes = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!meRes.ok) return res.status(meRes.status).json({ error: "Failed to fetch profile", details: await meRes.text() })
    const me: any = await meRes.json()
    if (!me?.sub) return res.status(502).json({ error: "Profile response missing sub identifier" })
    const author = `urn:li:person:${me.sub}`
    const postRes = await fetch("https://api.linkedin.com/rest/posts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-Restli-Protocol-Version": "2.0.0",
        "Linkedin-Version": LINKEDIN_VERSION,
      },
      body: JSON.stringify({
        author,
        commentary: text,
        visibility: "PUBLIC",
        distribution: {
          feedDistribution: "MAIN_FEED",
          targetEntities: [],
          thirdPartyDistributionChannels: [],
        },
        lifecycleState: "PUBLISHED",
        isReshareDisabledByAuthor: false,
      }),
    })
    const resText = await postRes.text()
    if (!postRes.ok) return res.status(postRes.status).json({ error: "LinkedIn post failed", details: resText })
    const postId = postRes.headers.get("x-restli-id") || undefined
    return res.status(200).json({ ok: true, id: postId, body: resText ? JSON.parse(resText) : {} })
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "post failed" })
  }
}
