export type Snippet = { id: string; text: string; createdAt: number }

const KEY = "cc_snippets"
export const MAX_SNIPPETS = 30

export function loadSnippets(): Snippet[] {
  try {
    const v = localStorage.getItem(KEY)
    const parsed = v ? (JSON.parse(v) as Snippet[]) : []
    return Array.isArray(parsed) ? parsed.filter(s => typeof s?.text === "string" && s.text.trim()).slice(0, MAX_SNIPPETS) : []
  } catch { return [] }
}

export function saveSnippets(snippets: Snippet[]) {
  try { localStorage.setItem(KEY, JSON.stringify(snippets.slice(0, MAX_SNIPPETS))) } catch {}
}

export function addSnippet(snippets: Snippet[], raw: string): Snippet[] {
  const text = raw.trim()
  if (!text) return snippets
  if (snippets.some(s => s.text === text)) return snippets
  const next = [{ id: Date.now().toString(36), text: text.slice(0, 500), createdAt: Date.now() }, ...snippets].slice(0, MAX_SNIPPETS)
  saveSnippets(next)
  return next
}

export function deleteSnippet(snippets: Snippet[], id: string): Snippet[] {
  const next = snippets.filter(s => s.id !== id)
  saveSnippets(next)
  return next
}
