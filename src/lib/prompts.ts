export type AIAction =
  | "improve"
  | "emojis"
  | "professional"
  | "hashtags"
  | "generateThought"
  | "generateTitleHeader"
  | "hook"
  | "ending"
  | "defluff"
  | "extractQuote"
  | "format"

export type GeminiAction = AIAction

export type AIProviderType = "gemini" | "groq" | "openai" | "anthropic" | "openrouter"

export const VALID_AI_ACTIONS: readonly AIAction[] = [
  "improve",
  "emojis",
  "professional",
  "hashtags",
  "generateThought",
  "generateTitleHeader",
  "hook",
  "ending",
  "defluff",
  "extractQuote",
  "format",
]

export const GEMINI_MODELS = [
  { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash (latest, recommended)" },
  { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash (fast, stable)" },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite (cheapest)" },
] as const

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash"

export const GROQ_MODELS = [
  { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B (versatile)" },
  { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B (instant)" },
] as const

export const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile"

export const DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-5-6"

export const RETIRED_ANTHROPIC_MODELS = new Set([
  "claude-3-5-sonnet-20241022",
  "claude-3-5-sonnet-20240620",
  "claude-3-7-sonnet-20250219",
  "claude-sonnet-4-5",
  "claude-sonnet-4-5-20250929",
  "claude-3-opus-20240229",
])

export const DEFAULT_OPENAI_BASE = "https://api.openai.com/v1"

export const PROVIDER_LABELS: Record<AIProviderType, string> = {
  gemini: "Gemini",
  groq: "Groq",
  openai: "Custom (OpenAI-compatible)",
  anthropic: "Anthropic",
  openrouter: "OpenRouter",
}

export const DEFAULT_MODELS: Record<AIProviderType, string> = {
  gemini: DEFAULT_GEMINI_MODEL,
  groq: DEFAULT_GROQ_MODEL,
  openai: "gpt-4o-mini",
  anthropic: DEFAULT_ANTHROPIC_MODEL,
  openrouter: "meta-llama/llama-3.3-70b-instruct",
}

export const PROVIDER_KEY_URLS: Record<AIProviderType, { url: string; label: string }> = {
  gemini: { url: "https://aistudio.google.com/apikey", label: "Google AI Studio" },
  groq: { url: "https://console.groq.com/keys", label: "Groq Console" },
  openai: { url: "https://platform.openai.com/api-keys", label: "OpenAI Platform" },
  anthropic: { url: "https://console.anthropic.com/settings/keys", label: "Anthropic Console" },
  openrouter: { url: "https://openrouter.ai/keys", label: "OpenRouter" },
}

export const PROMPTS: Record<AIAction, (text: string) => string> = {
  improve: t => `You are a LinkedIn ghostwriter. Sharpen this post: stronger hook in the first 2 lines, clearer value, human voice. Keep under 180 words and keep markdown **bold** where it helps.\n\nSTRICT FORMATTING — follow exactly:\n- 3 to 5 paragraphs max. ONE blank line between paragraphs. NEVER a blank line between sentences in the same paragraph.\n- Bullet items starting with "• " stay tight — NO blank lines between bullets.\n- Hashtags (if any) on ONE line at the very end. No trailing blank lines.\n- Return ONLY the post, nothing else.\n\nPost:\n\n${t}`,
  emojis: t => `Add emojis to this LinkedIn post. Insert 6-10 relevant emojis total — one in the hook, 1-2 per paragraph, lightly inside bullet lines. Do NOT add emojis inside hashtags. PRESERVE every word/sentence — do NOT truncate, shorten or drop trailing lines/hashtags.\n\nSTRICT FORMATTING:\n- Keep exact paragraph count. ONE blank line between paragraphs, NO extra blank lines anywhere.\n- Bullet lines ("• ") stay consecutive with NO blank lines between them.\n- Do NOT add line breaks inside a paragraph.\n- Keep markdown **bold**. Return ONLY the full post with emojis, complete and uncut.\n\nPost:\n\n${t}`,
  professional: t => `Rewrite this LinkedIn post in a crisp, professional executive tone that still sounds human. Keep markdown **bold**.\n\nSTRICT FORMATTING:\n- 3 to 5 paragraphs max. ONE blank line between paragraphs. No blank line between sentences in same paragraph.\n- Bullet items ("• ") tight, no blank lines between bullets.\n- No trailing blank lines. Return ONLY the post.\n\nPost:\n\n${t}`,
  hashtags: t => `You are a LinkedIn growth expert. For the post below, recommend 5-7 high-impression hashtags that best match its topic to boost discovery. Mix 2-3 broad, high-volume tags with 3-4 niche, lower-competition ones. IMPORTANT: Return ONLY the hashtags on ONE single line, space-separated (e.g. "#AI #ProductManagement #BuildInPublic #Leadership"), no numbering, no bullets, no newlines, no extra commentary:\n\n${t}`,
  generateThought: t => `Based on the following LinkedIn post content, generate a short, insightful, and concise "highlighted thought" that stands out as a pull quote. Maximum 3 lines. Include 1-2 relevant emojis. Return ONLY the thought text, nothing else:\n\n${t}`,
  generateTitleHeader: t => `Based on the following post content, generate a short catchy card title and a concise series header (like "AI-Byte Series #Day24"). Format the response EXACTLY as: Title | Header. Return nothing else:\n\n${t}`,
  hook: t => `Generate 5 distinct LinkedIn hook opening lines, each strictly under 140 characters. Use curiosity, contrarian viewpoint, or concrete data. Number 1-5, each on its own line, no extra commentary. Post context:\n\n${t}`,
  ending: t => `Generate 5 distinct LinkedIn post endings, each strictly under 160 characters, that invite genuine replies. Mix styles: a specific question, a contrarian take, a fill-in-the-blank prompt, a friendly call to share experience, and a soft call to action. Number 1-5, each on its own line, no extra commentary. Post context:\n\n${t}`,
  defluff: t => `De-fluff and format scannable: restructure dense paragraphs into clean 1-2 sentence lines optimized for readability. Keep markdown **bold** on keys. Return ONLY the post:\n\n${t}`,
  extractQuote: t => `Extract the central takeaway into one punchy sentence suitable for an Image Card. Return ONLY that sentence:\n\n${t}`,
  format: t => `You are a LinkedIn formatting expert. Your only job is to apply markdown emphasis to an EXISTING, well-written post — never rewrite the wording, never reorder, never add or remove content, and never change the meaning.

Add **bold** around the most important 1-3 keywords or short phrases per paragraph (key stats, strong claims, central ideas), and *italic* around emotional or rhetorical phrases where it adds emphasis. Use sparingly so bold/italic stays meaningful. Leave headers, bullets, line breaks, and hashtags exactly as they are.

Return ONLY the fully formatted post, complete and uncut, with all original text preserved.\n\nPost:\n\n${t}`,
}

export function buildCustomImprovePrompt(text: string, instruction: string): string {
  const instr = instruction.trim().slice(0, 240) || "Sharpen this post for LinkedIn"
  return `You are a LinkedIn ghostwriter. User wants: "${instr}". Apply that to the post below. Keep markdown **bold** and bullets. Keep under 180 words.\n\nSTRICT FORMATTING:\n- 3 to 5 paragraphs max. ONE blank line between paragraphs. NEVER blank line between sentences in same paragraph.\n- Bullet items ("• ") tight — NO blank lines between bullets. No trailing blank lines. Return ONLY the post.\n\nPost:\n\n${text}`
}
