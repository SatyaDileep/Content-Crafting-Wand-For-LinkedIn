type Props = Record<string, string | number | boolean | undefined>

// Default to same-origin /api/telemetry so Vercel works out of the box without requiring VITE_TELEMETRY_URL.
const TELEMETRY_URL = (import.meta.env.VITE_TELEMETRY_URL as string | undefined) || "/api/telemetry"
const ENABLED = (import.meta.env.VITE_TELEMETRY_ENABLED as string | undefined) !== "0"
const DEBUG = import.meta.env.DEV

export function track(event: string, props?: Props) {
  try {
    if (!ENABLED) return
    if (typeof navigator !== "undefined" && (navigator as any).doNotTrack === "1") return
    const payload = JSON.stringify({
      event,
      props: props || {},
      ts: Date.now(),
      path: typeof location !== "undefined" ? location.pathname : "",
      referrer: typeof document !== "undefined" ? document.referrer : "",
    })
    if (DEBUG) console.debug("[telemetry]", event, props)
    const g = window as any
    if (g.va?.track) g.va.track(event, props)
    if (g.plausible) g.plausible(event, { props })
    if (!TELEMETRY_URL) return
    if (typeof fetch === "function") {
      fetch(TELEMETRY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {})
      return
    }
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" })
      navigator.sendBeacon(TELEMETRY_URL, blob)
    }
  } catch {}
}
