type EventRow = {
  event: string
  signed_in: boolean
  created_at: string
}

export type AdminEventSummary = {
  event: string
  total: number
  signedIn: number
  last7d: number
}

function getAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS || ""
  return new Set(
    raw
      .split(",")
      .map(s => s.trim().toLowerCase())
      .filter(Boolean),
  )
}

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/+$/, "")
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || ""
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ""
  return { url, anonKey, serviceKey }
}

function parseExactCount(header: string | null): number {
  if (!header) return 0
  const slash = header.lastIndexOf("/")
  if (slash < 0) return 0
  const n = Number(header.slice(slash + 1))
  return Number.isFinite(n) ? n : 0
}

function supabaseServiceHeaders(serviceKey: string, extra?: Record<string, string>): Record<string, string> {
  const isJwt = serviceKey.startsWith("eyJ")
  return {
    apikey: serviceKey,
    ...(isJwt ? { Authorization: `Bearer ${serviceKey}` } : {}),
    ...extra,
  }
}

async function fetchTableCount(url: string, serviceKey: string, table: string): Promise<number> {
  const res = await fetch(`${url}/rest/v1/${table}?select=user_id`, {
    method: "HEAD",
    headers: supabaseServiceHeaders(serviceKey, { Prefer: "count=exact" }),
  })
  if (!res.ok) return 0
  return parseExactCount(res.headers.get("content-range"))
}

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" })
  }

  const { url, anonKey, serviceKey } = getSupabaseConfig()
  const admins = getAdminEmails()

  if (!url || !anonKey || !serviceKey || admins.size === 0) {
    return res.status(503).json({ error: "Admin stats not configured" })
  }

  const authHeader = req.headers?.authorization || req.headers?.Authorization || ""
  const token = typeof authHeader === "string" && authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : ""

  if (!token) {
    return res.status(401).json({ error: "Unauthorized" })
  }

  try {
    // 1. Verify caller's Supabase JWT
    const userRes = await fetch(`${url}/auth/v1/user`, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
      },
    })
    if (!userRes.ok) {
      return res.status(401).json({ error: "Invalid session" })
    }
    const userData = await userRes.json()
    const email = typeof userData?.email === "string" ? userData.email.trim().toLowerCase() : ""

    // 2. Enforce server-side admin allowlist
    if (!email || !admins.has(email)) {
      return res.status(403).json({ error: "Forbidden" })
    }

    // 3. Query aggregate counts ONLY (never reads post text, URLs, or personal details)
    const [eventsRes, draftsCount, profilesCount] = await Promise.all([
      fetch(`${url}/rest/v1/events?select=event,signed_in,created_at&order=created_at.desc&limit=10000`, {
        headers: supabaseServiceHeaders(serviceKey),
      }),
      fetchTableCount(url, serviceKey, "drafts"),
      fetchTableCount(url, serviceKey, "profiles"),
    ])

    const rows: EventRow[] = eventsRes.ok ? await eventsRes.json() : []
    const cutoff = Date.now() - 7 * 24 * 3600_000
    const buckets = new Map<string, AdminEventSummary>()

    for (const r of rows) {
      const key = r.event || "unknown"
      let entry = buckets.get(key)
      if (!entry) {
        entry = { event: key, total: 0, signedIn: 0, last7d: 0 }
        buckets.set(key, entry)
      }
      entry.total += 1
      if (r.signed_in) entry.signedIn += 1
      const ts = new Date(r.created_at).getTime()
      if (Number.isFinite(ts) && ts >= cutoff) entry.last7d += 1
    }

    const events = Array.from(buckets.values()).sort((a, b) => b.total - a.total)
    const totals: Record<string, number> = {}
    for (const e of events) totals[e.event] = e.total

    res.setHeader("Cache-Control", "no-store")
    return res.status(200).json({
      events,
      totals,
      draftsCount,
      profilesCount,
      sampledRows: rows.length,
      updatedAt: new Date().toISOString(),
    })
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || "Failed to load stats" })
  }
}
