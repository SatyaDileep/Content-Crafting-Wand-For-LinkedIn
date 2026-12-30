export const FALLBACK_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><rect width='100' height='100' fill='#cbd5e1'/><circle cx='50' cy='40' r='18' fill='#94a3b8'/><path d='M22 88 Q50 60 78 88' stroke='#94a3b8' stroke-width='12' fill='none' stroke-linecap='round'/></svg>",
  )

export const DEFAULT_POST = `Your catchy title here — make it **bold** and irresistible.
This is your hook: 3 lines before LinkedIn shows "…see more". Make it count.
**One sharp insight** your audience will remember.
• Takeaway one
• Takeaway two
• Takeaway three
What's your take? 👇
#LinkedInTips #ContentCreation`

export type GradientTheme = { id: string; bg: string; text: string }

export const GRADIENTS: GradientTheme[] = [
  { id: "navy", bg: "linear-gradient(135deg, #0F172A, #1E3A5F)", text: "#f8fafc" },
  { id: "slate", bg: "linear-gradient(135deg, #1E293B, #020617)", text: "#f1f5f9" },
  { id: "paper", bg: "#ffffff", text: "#0F172A" },
  { id: "indigo", bg: "linear-gradient(135deg, #1A237E, #5B4F8B)", text: "#f0f0f0" },
  { id: "teal", bg: "linear-gradient(135deg, #163654, #2C5282)", text: "#f0f0f0" },
  { id: "forest", bg: "linear-gradient(135deg, #1B5E20, #44806A)", text: "#f0f0f0" },
  { id: "sunset", bg: "linear-gradient(135deg, #FF6B6B, #FFCD6B)", text: "#1a1a1a" },
  { id: "ocean", bg: "linear-gradient(135deg, #0284C7, #1E1B4B)", text: "#f0f9ff" },
  { id: "violet", bg: "linear-gradient(135deg, #7C3AED, #2E1065)", text: "#f5f3ff" },
  { id: "magenta", bg: "linear-gradient(135deg, #DB2777, #3B0764)", text: "#fdf2f8" },
  { id: "rose", bg: "linear-gradient(135deg, #E11D48, #4C0519)", text: "#fff1f2" },
  { id: "amber", bg: "linear-gradient(135deg, #D97706, #451A03)", text: "#fffbeb" },
  { id: "emerald", bg: "linear-gradient(135deg, #059669, #022C22)", text: "#ecfdf5" },
  { id: "copper", bg: "linear-gradient(135deg, #C2410C, #431407)", text: "#fff7ed" },
  { id: "midnight", bg: "linear-gradient(135deg, #020617, #475569)", text: "#f8fafc" },
  { id: "lavender", bg: "linear-gradient(135deg, #8B5CF6, #312E81)", text: "#ede9fe" },
  { id: "mint", bg: "linear-gradient(135deg, #A7F3D0, #34D399)", text: "#052e16" },
  { id: "peach", bg: "linear-gradient(135deg, #FDBA74, #F97316)", text: "#431407" },
  { id: "sky", bg: "linear-gradient(135deg, #7DD3FC, #1D4ED8)", text: "#082f49" },
  { id: "wine", bg: "linear-gradient(135deg, #881337, #0F172A)", text: "#ffe4e6" },
]

export const CURRENT_DRAFT_KEY = "cc_draft_current"
export const PROFILE_KEY = "cc_profile"

export type ProfileState = {
  name: string
  headline: string
  avatar: string
  linkedinUrl: string
}

export const DEFAULT_PROFILE: ProfileState = {
  name: "Your Name",
  headline: "Role · Writing in public",
  avatar: "",
  linkedinUrl: "",
}
