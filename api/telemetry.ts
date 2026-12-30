const MAX_EVENT_LEN = 64
const EVENT_RE = /^[a-z0-9_.-]+$/i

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
    if (props && typeof props === "object" && !Array.isArray(props)) {
      for (const [k, v] of Object.entries(props).slice(0, 12)) {
        if (typeof v === "string") safeProps[k] = v.slice(0, 64)
        else if (typeof v === "number" && Number.isFinite(v)) safeProps[k] = v
        else if (typeof v === "boolean") safeProps[k] = v
      }
    }
    // Privacy-first: intentionally do NOT log IP address, user-agent, or content.
    console.log(JSON.stringify({ t: "telemetry", event, props: safeProps, ts: Date.now() }))
    res.setHeader("Access-Control-Allow-Origin", "*")
    return res.status(204).end()
  } catch (e: any) {
    return res.status(400).json({ error: e?.message || "bad request" })
  }
}
