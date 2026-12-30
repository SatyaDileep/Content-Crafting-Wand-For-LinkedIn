type Props = {
  dark: boolean
  onToggleDark: () => void
  onStartWriting: () => void
  onSignIn: () => void
  signedIn: boolean
  hostedAiEnabled: boolean
}

export default function LandingView({
  dark,
  onToggleDark,
  onStartWriting,
  onSignIn,
  signedIn,
  hostedAiEnabled,
}: Props) {
  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen bg-canvas dark:bg-canvas-dark text-ink-900 dark:text-zinc-100 transition-colors duration-200">
        {/* Minimal single-line header */}
        <header className="max-w-[1160px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="w-7 h-7 rounded-md bg-linkedin grid place-items-center text-white font-semibold text-[13px] leading-none shrink-0">
              in
            </span>
            <span className="font-display font-semibold text-[21px] leading-none tracking-[-0.02em] text-ink-900 dark:text-white">
              Content Crafter
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleDark}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="w-9 h-9 rounded-lg grid place-items-center text-ink-500 dark:text-zinc-400 hover:bg-surface dark:hover:bg-surface-dark hover:text-ink-900 dark:hover:text-zinc-100 transition-[background-color,color] duration-150"
            >
              {dark ? (
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></svg>
              ) : (
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>
              )}
            </button>
            {signedIn ? (
              <button
                onClick={onStartWriting}
                className="h-9 px-3.5 rounded-lg bg-linkedin text-white text-[13px] font-semibold hover:bg-linkedin-dark transition-colors duration-150"
              >
                Open studio
              </button>
            ) : (
              <button
                onClick={onSignIn}
                className="h-9 px-3.5 rounded-lg border border-line dark:border-line-dark bg-surface dark:bg-surface-dark text-[13px] font-semibold text-ink-900 dark:text-zinc-100 hover:border-ink-400 dark:hover:border-zinc-500 transition-colors duration-150"
              >
                Sign in
              </button>
            )}
          </div>
        </header>

        {/* Centered monumental hero + wide live preview mockup */}
        <main className="max-w-[1160px] mx-auto px-4 md:px-6 pt-10 md:pt-14 pb-20">
          <section className="text-center max-w-[880px] mx-auto">
            <h1 className="font-display font-semibold text-[clamp(2.4rem,5.2vw,4.1rem)] leading-[1.06] tracking-[-0.03em] text-balance text-ink-900 dark:text-white">
              Write LinkedIn posts without guessing the fold
            </h1>
            <p className="mt-4 text-[16px] md:text-[18px] leading-[1.55] text-balance text-ink-500 dark:text-zinc-300 max-w-[560px] mx-auto">
              Preview desktop and mobile cuts, format text that survives paste, and export clean cards in seconds. No subscription required.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={onStartWriting}
                className="h-11 px-6 rounded-lg bg-linkedin text-white text-[14px] font-semibold hover:bg-linkedin-dark transition-[background-color,transform] duration-150 active:scale-[0.98]"
              >
                Start writing free
              </button>
              {!signedIn && (
                <button
                  onClick={onSignIn}
                  className="text-[14px] font-medium text-ink-700 dark:text-zinc-300 hover:text-ink-900 dark:hover:text-white underline underline-offset-4 decoration-line dark:decoration-line-dark hover:decoration-ink-500 transition-colors duration-150"
                >
                  {hostedAiEnabled ? "Sign in for drafts and free AI" : "Sign in to sync drafts"}
                </button>
              )}
            </div>
          </section>

          {/* Wide stage showing what the studio actually feels like */}
          <section aria-label="Studio preview" className="mt-14 md:mt-16 max-w-[920px] mx-auto">
            <div className="rounded-xl border border-line dark:border-line-dark bg-surface dark:bg-surface-dark shadow-[0_12px_40px_rgba(15,23,42,0.06)] overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr] divide-y md:divide-y-0 md:divide-x divide-line dark:divide-line-dark">
                <div className="p-6 md:p-8 text-left space-y-3">
                  <div className="text-[13px] font-medium text-ink-500 dark:text-zinc-400">Draft</div>
                  <div className="text-[14px] leading-[1.7] text-ink-900 dark:text-zinc-100 space-y-2.5">
                    <p>I stopped paying monthly subscriptions just to **format a LinkedIn post**.</p>
                    <p>Most people only need to see where the fold lands, keep clean bold text, and share a link for feedback.</p>
                    <p className="text-ink-500 dark:text-zinc-400">• Preview desktop and mobile<br />• Export clean image cards<br />• Keep everything private by default</p>
                  </div>
                </div>
                <div className="p-6 md:p-8 bg-surface-subtle dark:bg-surface-dark-subtle text-left flex items-center justify-center">
                  <div className="w-full max-w-[380px] rounded-xl border border-[#DCE0E5] dark:border-line-dark bg-surface dark:bg-surface-dark p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                    <div className="flex items-center gap-3">
                      <div aria-hidden="true" className="w-10 h-10 rounded-full bg-canvas dark:bg-surface-dark-subtle grid place-items-center text-[13px] font-semibold text-ink-500">
                        YN
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold leading-tight text-ink-900 dark:text-zinc-100">Your Name</div>
                        <div className="text-[13px] text-ink-500 dark:text-zinc-400 leading-snug truncate">Role · Writing in public</div>
                      </div>
                    </div>
                    <p className="mt-3 text-[14px] leading-[1.6] text-ink-900 dark:text-zinc-100">
                      I stopped paying monthly subscriptions just to <strong>format a LinkedIn post</strong>.
                    </p>
                    <p className="mt-2 text-[14px] leading-[1.6] text-ink-900 dark:text-zinc-100">
                      Most people only need to see where the fold lands
                      <span className="text-ink-500 dark:text-zinc-400 font-medium ml-1">…see more</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Calm 3-column typographic explanation (no nested card boxes) */}
          <section className="mt-20 md:mt-24 pt-12 border-t border-line dark:border-line-dark grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12 text-left">
            <div>
              <h2 className="text-[16px] font-semibold text-ink-900 dark:text-white">Free with no account</h2>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-ink-500 dark:text-zinc-300">
                Write, preview desktop and mobile folds, convert Markdown to Unicode, design image cards, preview PDF carousels, and share zero-login review links right away.
              </p>
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-ink-900 dark:text-white">Sign in when you want more</h2>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-ink-500 dark:text-zinc-300">
                Google sign-in unlocks saved drafts synced across devices, a posting calendar with reminders, CSV history import, and free hosted AI with a fair daily limit.
              </p>
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-ink-900 dark:text-white">Honest privacy</h2>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-ink-500 dark:text-zinc-300">
                Your working draft stays in your browser by default. If you sign in, we only store your saved drafts and anonymous daily AI usage counts. No prompts or post text are logged.
              </p>
            </div>
          </section>
        </main>

        <footer className="max-w-[1160px] mx-auto px-4 md:px-6 pb-10">
          <div className="border-t border-line dark:border-line-dark pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-ink-500 dark:text-zinc-400">
            <div>Content Crafter · Open source (MIT)</div>
            <div className="flex items-center gap-4">
              <a href="https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn" target="_blank" rel="noopener noreferrer" className="hover:text-ink-900 dark:hover:text-zinc-100 transition-colors duration-150">
                Self-host on GitHub ↗
              </a>
              <a href="https://www.linkedin.com/in/satya-dileep-kumar-thotakura-9b25021b/" target="_blank" rel="noopener noreferrer" className="hover:text-ink-900 dark:hover:text-zinc-100 transition-colors duration-150">
                Built by Satya Dileep ↗
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
