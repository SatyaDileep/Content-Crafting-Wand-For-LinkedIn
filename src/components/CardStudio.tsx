import type { RefObject } from "react"
import type { GradientTheme } from "../lib/constants"
import { LinkedInIcon } from "./Icons"

type Props = {
  cardRef: RefObject<HTMLDivElement | null>
  gradient: GradientTheme
  cardStyle: "editorial" | "window"
  cardHeader: string
  cardTitle: string
  cardHtml: string
  contentLength: number
  thought: string
  thoughtHtml: string
  cardWidth: number
  cardPreset: "free" | "1:1" | "4:5"
  textColor: string
  safeZone: boolean
  showAttribution: boolean
  name: string
  headline: string
  avatar: string
  linkedinUrl: string
}

export default function CardStudio({
  cardRef,
  gradient,
  cardStyle,
  cardHeader,
  cardTitle,
  cardHtml,
  contentLength,
  thought,
  thoughtHtml,
  cardWidth,
  cardPreset,
  textColor,
  safeZone,
  showAttribution,
  name,
  headline,
  avatar,
  linkedinUrl,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-white/70 dark:border-zinc-800 bg-[radial-gradient(circle,rgba(120,130,150,0.25)_1px,transparent_1px)] bg-[size:18px_18px] p-6 flex justify-center">
        <div
          ref={cardRef}
          className={`w-full rounded-[12px] overflow-hidden shadow-2xl relative ${gradient.id === "paper" ? "border border-gray-200" : ""}`}
          style={{
            background: gradient.bg,
            maxWidth: `${cardWidth}px`,
            aspectRatio: cardPreset === "1:1" ? "1 / 1" : cardPreset === "4:5" ? "4 / 5" : undefined,
          }}
        >
          {cardStyle === "window" ? (
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{
                background: gradient.id === "paper" ? "rgba(15,23,42,0.04)" : "rgba(255,255,255,0.05)",
                borderBottom: gradient.id === "paper" ? "1px solid rgba(15,23,42,0.08)" : "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
                <span className="text-sm font-medium ml-2" style={{ color: textColor }}>{cardHeader}</span>
              </div>
              <div className="p-1.5 rounded-md" style={{ background: "rgba(128,128,128,0.3)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={textColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                </svg>
              </div>
            </div>
          ) : (
            cardHeader.trim() && (
              <div className="px-6 md:px-8 pt-6 md:pt-8 pb-0 flex items-center justify-between gap-3">
                <span
                  className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em]"
                  style={{
                    color: textColor,
                    background: gradient.id === "paper" ? "rgba(15,23,42,0.06)" : "rgba(255,255,255,0.12)",
                  }}
                >
                  {cardHeader}
                </span>
                <span
                  className="h-px flex-1"
                  style={{
                    background: gradient.id === "paper" ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.18)",
                  }}
                />
              </div>
            )
          )}

          <div className="p-6 md:p-8">
            {safeZone && <div aria-hidden className="pointer-events-none absolute inset-3 rounded-[8px] border-2 border-dashed border-white/50" />}
            <div
              className="font-bold leading-tight"
              style={{
                color: textColor,
                fontFamily: "'Newsreader', 'Source Serif 4', Georgia, serif",
                fontSize: [...cardTitle].length <= 120 ? "32px" : [...cardTitle].length <= 280 ? "24px" : "20px",
              }}
            >
              {cardTitle}
            </div>
            <div
              className="mt-3 leading-5 [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0.5 [&_br]:block [&_br]:h-1"
              style={{ color: textColor, opacity: 0.95, fontSize: contentLength <= 280 ? "14px" : "13px" }}
              dangerouslySetInnerHTML={{ __html: cardHtml }}
            />
            {thought && (
              <div
                className="mt-4 text-sm leading-6 p-4 rounded-lg"
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
                  fontStyle: "italic",
                  color: textColor,
                }}
                dangerouslySetInnerHTML={{ __html: `&ldquo;${thoughtHtml}&rdquo;` }}
              />
            )}
          </div>

          {showAttribution && (
            <div
              className="px-6 py-4 flex items-center justify-between"
              style={{
                background: gradient.id === "paper" ? "rgba(15,23,42,0.03)" : "rgba(255,255,255,0.05)",
                borderTop: gradient.id === "paper" ? "1px solid rgba(15,23,42,0.08)" : "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div className="flex items-center gap-3">
                <img src={avatar} alt="" className="w-10 h-10 rounded-full object-cover" style={{ border: `2px solid ${textColor}` }} />
                <div>
                  <div className="font-semibold text-sm leading-none" style={{ color: textColor }}>{name}</div>
                  <div className="text-xs mt-1" style={{ color: textColor, opacity: 0.8 }}>{headline}</div>
                </div>
              </div>
              <a
                href={linkedinUrl || "#"}
                target={linkedinUrl ? "_blank" : undefined}
                rel={linkedinUrl ? "noopener noreferrer" : undefined}
                className="flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg bg-[#0077B5] text-white hover:bg-[#005582] transition"
              >
                Follow me <LinkedInIcon size={14} />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
