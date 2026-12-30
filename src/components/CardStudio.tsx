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
  const isPaper = gradient.id === "paper"
  const hairline = isPaper ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.18)"

  return (
    <div className="rounded-xl border border-line dark:border-line-dark bg-[radial-gradient(circle,rgba(100,116,139,0.2)_1px,transparent_1px)] bg-[size:18px_18px] p-6 md:p-10 flex justify-center">
      <div
        ref={cardRef}
        className={`w-full rounded-[12px] overflow-hidden shadow-[0_18px_48px_rgba(15,23,42,0.18)] relative flex flex-col justify-between ${isPaper ? "border border-gray-200" : ""}`}
        style={{
          background: gradient.bg,
          maxWidth: `${cardWidth}px`,
          aspectRatio: cardPreset === "1:1" ? "1 / 1" : cardPreset === "4:5" ? "4 / 5" : undefined,
        }}
      >
        <div>
          {cardStyle === "window" ? (
            <div
              className="px-5 py-3.5 flex items-center justify-between"
              style={{
                background: isPaper ? "rgba(15,23,42,0.03)" : "rgba(255,255,255,0.05)",
                borderBottom: `1px solid ${hairline}`,
              }}
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-[13px] font-medium ml-2" style={{ color: textColor }}>{cardHeader}</span>
              </div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={textColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.7">
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
              </svg>
            </div>
          ) : (
            cardHeader.trim() && (
              <div className="px-8 pt-8 pb-0 flex items-center gap-3">
                <span className="text-[13px] font-medium tracking-tight opacity-80" style={{ color: textColor }}>
                  {cardHeader}
                </span>
                <span className="h-px flex-1" style={{ background: hairline }} />
              </div>
            )
          )}

          <div className="px-8 py-7">
            {safeZone && <div aria-hidden className="pointer-events-none absolute inset-4 rounded-[8px] border-2 border-dashed border-white/50" />}
            <div
              className="font-semibold leading-[1.12] tracking-[-0.02em]"
              style={{
                color: textColor,
                fontFamily: "'Newsreader', Georgia, serif",
                fontSize: [...cardTitle].length <= 80 ? "34px" : [...cardTitle].length <= 160 ? "26px" : "22px",
              }}
            >
              {cardTitle}
            </div>
            <div
              className="mt-4 leading-[1.6] [&_p]:my-1.5 [&_ul]:my-1.5 [&_ol]:my-1.5 [&_li]:my-0.5 [&_br]:block [&_br]:h-1.5"
              style={{ color: textColor, opacity: 0.92, fontSize: contentLength <= 280 ? "15px" : "14px" }}
              dangerouslySetInnerHTML={{ __html: cardHtml }}
            />
            {thought && (
              <blockquote
                className="mt-5 pl-4 text-[14px] leading-relaxed italic"
                style={{
                  borderLeft: `2px solid ${hairline}`,
                  color: textColor,
                  opacity: 0.9,
                }}
                dangerouslySetInnerHTML={{ __html: `&ldquo;${thoughtHtml}&rdquo;` }}
              />
            )}
          </div>
        </div>

        {showAttribution && (
          <div
            className="px-8 py-4 flex items-center justify-between gap-3"
            style={{
              background: isPaper ? "rgba(15,23,42,0.025)" : "rgba(255,255,255,0.04)",
              borderTop: `1px solid ${hairline}`,
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <img src={avatar} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" style={{ border: `1.5px solid ${hairline}` }} />
              <div className="min-w-0">
                <div className="font-semibold text-[14px] leading-tight truncate" style={{ color: textColor }}>{name}</div>
                <div className="text-[13px] mt-0.5 truncate" style={{ color: textColor, opacity: 0.78 }}>{headline}</div>
              </div>
            </div>
            <a
              href={linkedinUrl || "#"}
              target={linkedinUrl ? "_blank" : undefined}
              rel={linkedinUrl ? "noopener noreferrer" : undefined}
              className="shrink-0 inline-flex items-center gap-1.5 text-[13px] font-semibold px-3 py-1.5 rounded-lg bg-[#0077B5] text-white hover:bg-[#005582] transition-colors duration-150"
            >
              Follow <LinkedInIcon size={13} />
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
