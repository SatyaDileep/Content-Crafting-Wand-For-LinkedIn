const MAX_EVENT_LEN = 64
const EVENT_RE = /^[a-z0-9_.-]+$/i

async function insertSupabaseEvent(
  event: string,
  props: Record<string, string | number | boolean>,
  signedIn: boolean,
): Promise<boolean> {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/+$/, "")
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ""
  if (!url || !serviceKey) return false
  try {
    const res = await fetch(`${url}/rest/v1/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        ...(serviceKey.startsWith("eyJ") ? { Authorization: `Bearer ${serviceKey}` } : {}),
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ event, props, signed_in: signedIn }),
    })
    return res.ok
  } catch {
    return false
  }
}

export default async function handler(req: any, res: any) {
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*")
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS")
    res.setHeader("Access-Control-Allow-Headers", "Content-Type")
    return res.status(204).end()
  }
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" })
  try {
    const raw = typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {})
    if (raw.length > 4096) return res.status(413).json({ error: "Payload too large" })
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body
    const { event, props } = body || {}
    if (typeof event !== "string" || !event || event.length > MAX_EVENT_LEN || !EVENT_RE.test(event)) {
      return res.status(400).json({ error: "Invalid event" })
    }
    const safeProps: Record<string, string | number | boolean> = {}
    let signedIn = false
    if (props && typeof props === "object" && !Array.isArray(props)) {
      for (const [k, v] of Object.entries(props).slice(0, 12)) {
        if (k === "signed_in" && typeof v === "boolean") signedIn = v
        if (typeof v === "string") safeProps[k] = v.slice(0, 64)
        else if (typeof v === "number" && Number.isFinite(v)) safeProps[k] = v
        else if (typeof v === "boolean") safeProps[k] = v
      }
    }
    // Privacy-first: intentionally do NOT log IP address, user-agent, emails, URLs, or post content.
    const stored = await insertSupabaseEvent(event, safeProps, signedIn)
    if (!stored) {
      console.log(JSON.stringify({ t: "telemetry", event, props: safeProps, signed_in: signedIn, ts: Date.now() }))
    }
    res.setHeader("Access-Control-Allow-Origin", "*")
    return res.status(204).end()
  } catch (e: any) {
    return res.status(400).json({ error: e?.message || "bad request" })
  }
}
