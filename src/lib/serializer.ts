function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = ""
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/")
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4)
  const bin = atob(padded)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

export function encodeShare(content: string, extra: Record<string, string> = {}): string {
  const payload = JSON.stringify({ content, ...extra })
  const bytes = new TextEncoder().encode(payload)
  return bytesToBase64Url(bytes)
}

export function decodeShare(hash: string): { content?: string; cardTitle?: string; cardHeader?: string; cardStyle?: string; [k: string]: unknown } | null {
  try {
    const json = new TextDecoder().decode(base64UrlToBytes(hash))
    const parsed = JSON.parse(json)
    return parsed && typeof parsed === "object" ? parsed : null
  } catch {
    return null
  }
}

export function getHashPayload(): string | null {
  const h = location.hash
  const m = h.match(/share=([^&]+)/)
  return m ? m[1] : null
}
