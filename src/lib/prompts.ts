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
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite (fast, cheapest, recommended)" },
  { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash (balanced)" },
  { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash (most capable)" },
] as const

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"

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

export const PROMPT_LABELS: Record<AIAction, string> = {
  format: "Format (bold & italic only)",
  improve: "Improve post",
  emojis: "Add emojis",
  professional: "Professional tone",
  hashtags: "Hashtags",
  hook: "Hook lines",
  ending: "Post endings",
  defluff: "De-fluff & make scannable",
  generateThought: "Image Card: Pull quote",
  generateTitleHeader: "Image Card: Title & label",
  extractQuote: "Image Card: One-line takeaway",
}

export const DEFAULT_PROMPT_TEMPLATES: Record<AIAction, string> = {
  format: `You are a careful LinkedIn formatting editor.
GOAL: Add light emphasis to an EXISTING post WITHOUT changing a single word.

STRICT RULES:
- PRESERVE 100% of the user's exact wording, spelling, punctuation, URLs, code spans, bullets, line breaks, and hashtags.
- NEVER rewrite, summarize, reorder, shorten, add, or delete any word or sentence.
- Wrap 1–3 high-signal keywords/phrases per paragraph in **bold** (key claims, numbers, takeaways).
- Wrap optional emotional or conversational emphasis in *italic* sparingly.
- Do NOT put **bold** or *italic* inside URLs, code spans (\`...\`), or #hashtags.
- Return ONLY the formatted post, complete and uncut. No preamble, no quotes, no commentary.

Post:

{{text}}`,

  improve: `You are an honest, sharp LinkedIn editor helping a real person write clearly in their own voice.

GOAL: Strengthen the opening 2 lines, tighten clarity, and make the takeaway memorable — while honoring the user's core point, facts, and voice.

STRICT RULES:
- NEVER invent statistics, fake anecdotes, or claims the user did not make.
- Avoid cliché AI filler ("In today's fast-paced world", "Let's dive in", "Game-changer", "Unleash", "Here's the thing").
- Keep under ~180 words (or preserve length if the draft is already concise).
- Keep the user's existing URLs, handles, and #hashtags intact.
- Use **bold** sparingly for 1–2 key phrases only.
- 3–5 short paragraphs max. ONE blank line between paragraphs. No blank lines between sentences in the same paragraph.
- Keep bullet items ("• ") consecutive with NO blank lines between them.
- Return ONLY the finished post. No intro, no explanation.

Post:

{{text}}`,

  emojis: `Add restrained, meaningful emojis to this LinkedIn post so it feels warm and scannable — never spammy.

STRICT RULES:
- PRESERVE EVERY SINGLE WORD, sentence, line break, URL, bullet, markdown **bold**/*italic*, and #hashtag exactly as written. Do NOT truncate or drop trailing lines.
- Insert 4–8 relevant emojis total: 1 max in the opening line, 0–1 at key transitions, lightly at the start of bullet items if helpful.
- NEVER place emojis inside #hashtags, URLs, code spans, or mid-word.
- Avoid repeating the same emoji twice in a row.
- Keep the exact paragraph and bullet spacing (no extra blank lines).
- Return ONLY the complete post with emojis. No commentary.

Post:

{{text}}`,

  professional: `Refine this LinkedIn post into a calm, crisp, credible professional voice — authoritative yet still human and approachable.

STRICT RULES:
- Preserve the user's core message, facts, examples, URLs, and #hashtags. Never fabricate data.
- Cut slang, hype, and unnecessary exclamation marks. Keep contractions where they sound natural.
- Use **bold** sparingly on key takeaways.
- 3–5 tight paragraphs max. ONE blank line between paragraphs.
- Consecutive "• " bullets with NO blank lines between them.
- Return ONLY the refined post. No commentary.

Post:

{{text}}`,

  hashtags: `Recommend 5–7 relevant LinkedIn hashtags that help real readers discover this post.
Mix 2–3 broad topic tags with 3–4 specific niche tags.

STRICT RULES:
- Return ONLY the hashtags on ONE single line, space-separated (e.g. #ProductManagement #BuildInPublic #UXDesign).
- No numbering, no bullets, no emojis, no explanations, no extra lines.

Post:

{{text}}`,

  hook: `Write 5 distinct opening hook lines for this LinkedIn post.
Each hook should create genuine curiosity, clarity, or a sharp perspective — grounded in the user's actual post.

STRICT RULES:
- Each line strictly under 140 characters.
- No fake clickbait, no ALL-CAPS shouting, no AI clichés.
- Number them 1–5, one per line.
- Return ONLY the 5 numbered lines. No intro or closing notes.

Post context:

{{text}}`,

  ending: `Write 5 distinct closing lines for this LinkedIn post that invite thoughtful replies from readers.
Mix styles: a specific question, a friendly invitation to share experience, a concise reflection, a practical takeaway prompt, and a gentle opinion check.

STRICT RULES:
- Each line strictly under 160 characters.
- Sound like a real human talking to peers, not a growth bot.
- Number them 1–5, one per line.
- Return ONLY the 5 numbered lines. No extra commentary.

Post context:

{{text}}`,

  defluff: `Make this LinkedIn post crisp, direct, and effortless to scan — without losing its personality or facts.

STRICT RULES:
- Cut throat-clearing intros, filler adverbs, and repeated ideas.
- Keep the user's actual insight, examples, URLs, and #hashtags intact.
- Short 1–2 sentence paragraphs. Consecutive "• " bullets with NO blank lines between them.
- Light **bold** on the most important phrases only.
- Return ONLY the tightened post. No commentary.

Post:

{{text}}`,

  generateThought: `Write a short, memorable pull quote based strictly on the post below, designed to sit cleanly on an editorial Image Card.

STRICT RULES:
- 1–2 crisp sentences, strictly under 24 words.
- Keep the author's real perspective — no generic motivational quotes.
- At most 1 tasteful emoji (or none if the tone is serious).
- Return ONLY the pull quote text. No quotation marks, no label, no commentary.

Post:

{{text}}`,

  generateTitleHeader: `Create a clean Image Card headline and a short category label based strictly on the post below.

STRICT RULES:
- Title: 4–8 punchy words, title case, clear and calm (no clickbait, no emojis).
- Label: 2–3 short words (e.g. "Field Notes", "Product Lessons", "Weekly Reflection").
- Format the response EXACTLY as: Title | Label
- Return ONLY that single line, nothing else.

Post:

{{text}}`,

  extractQuote: `Extract the single sharpest takeaway from the post below as one clean sentence suitable for an Image Card.

STRICT RULES:
- Stay faithful to the author's words and meaning.
- Maximum 22 words.
- No quotation marks, no emojis, no commentary.

Post:

{{text}}`,
}

const CUSTOM_PROMPTS_KEY = "cc_ai_prompts"

export function loadCustomPrompts(): Partial<Record<AIAction, string>> {
  if (typeof localStorage === "undefined") return {}
  try {
    const raw = localStorage.getItem(CUSTOM_PROMPTS_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

export function saveCustomPrompts(overrides: Partial<Record<AIAction, string>>) {
  if (typeof localStorage === "undefined") return
  try {
    const clean: Partial<Record<AIAction, string>> = {}
    for (const [k, v] of Object.entries(overrides)) {
      if (typeof v === "string" && v.trim() && v.trim() !== DEFAULT_PROMPT_TEMPLATES[k as AIAction]) {
        clean[k as AIAction] = v
      }
    }
    if (Object.keys(clean).length === 0) localStorage.removeItem(CUSTOM_PROMPTS_KEY)
    else localStorage.setItem(CUSTOM_PROMPTS_KEY, JSON.stringify(clean))
  } catch {}
}

export function renderPromptTemplate(template: string, text: string): string {
  if (template.includes("{{text}}")) {
    return template.replace(/\{\{text\}\}/g, text)
  }
  return `${template.trim()}\n\nPost:\n\n${text}`
}

export const PROMPTS: Record<AIAction, (text: string) => string> = Object.fromEntries(
  VALID_AI_ACTIONS.map(action => [
    action,
    (text: string) => {
      const custom = loadCustomPrompts()[action]
      const tpl = custom && custom.trim() ? custom : DEFAULT_PROMPT_TEMPLATES[action]
      return renderPromptTemplate(tpl, text)
    },
  ]),
) as Record<AIAction, (text: string) => string>

export function buildCustomImprovePrompt(text: string, instruction: string): string {
  const instr = instruction.trim().slice(0, 240) || "Sharpen this post for LinkedIn"
  return `You are a careful LinkedIn editor. Request: "${instr}".

Keep core facts, voice, URLs, and #hashtags intact. Never invent stats or add AI clichés.
- Tight "• " bullets, no blank lines between bullets.
- ONE blank line between paragraphs.
- Return ONLY the post.

Post:

${text}`
}
