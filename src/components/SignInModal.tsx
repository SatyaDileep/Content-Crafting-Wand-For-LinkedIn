export type Props = {
  open: boolean
  onClose: () => void
  cloudEnabled: boolean
  onSignIn: () => void
  reason?: string
}

export default function SignInModal({ open, onClose, cloudEnabled, onSignIn, reason }: Props) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-dialog-title"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-[420px] rounded-xl bg-surface dark:bg-surface-dark border border-line dark:border-line-dark p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="signin-dialog-title" className="font-display font-semibold text-[22px] leading-tight tracking-[-0.02em] text-ink-900 dark:text-zinc-100">
            Save drafts across devices
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 grid place-items-center rounded-lg text-ink-500 dark:text-zinc-400 hover:bg-canvas dark:hover:bg-surface-dark-subtle transition-[background-color,color] duration-150 shrink-0"
            aria-label="Close sign-in dialog"
          >
            ✕
          </button>
        </div>

        <p className="mt-2.5 text-[14px] leading-relaxed text-ink-500 dark:text-zinc-300">
          {reason || "Sign in to save drafts, schedule posts on your calendar, and keep your LinkedIn history synced anywhere you write."}
        </p>

        <ul className="mt-4 space-y-2 text-[14px] text-ink-700 dark:text-zinc-200 border-t border-line dark:border-line-dark pt-4">
          <li className="flex items-start gap-2.5">
            <span aria-hidden="true" className="text-linkedin font-semibold">✓</span>
            <span>Private drafts synced only to your account</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span aria-hidden="true" className="text-linkedin font-semibold">✓</span>
            <span>Monthly calendar and posting reminders</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span aria-hidden="true" className="text-linkedin font-semibold">✓</span>
            <span>Writing, preview, cards, and review links stay free without an account</span>
          </li>
        </ul>

        <div className="mt-6 space-y-2.5">
          {cloudEnabled ? (
            <button
              onClick={() => { onClose(); onSignIn() }}
              className="w-full h-11 inline-flex items-center justify-center gap-2.5 rounded-lg bg-linkedin text-white text-[14px] font-semibold hover:bg-linkedin-dark transition-[background-color,transform] duration-150 active:scale-[0.99]"
            >
              <span aria-hidden="true" className="w-5 h-5 rounded-full bg-white text-[#4285F4] font-bold text-[13px] grid place-items-center leading-none">G</span>
              Continue with Google
            </button>
          ) : (
            <div className="p-3.5 rounded-lg bg-surface-subtle dark:bg-surface-dark-subtle border border-line dark:border-line-dark text-[13px] leading-relaxed text-ink-700 dark:text-zinc-300">
              Account sync is not connected on this copy yet. Your current post stays safely in this browser while you write, and you can copy a review link anytime.
              <div className="mt-2">
                <a
                  href="https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn/blob/main/docs/SUPABASE_SETUP.md"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-linkedin dark:text-blue-400 hover:underline"
                >
                  Self-host setup guide (Supabase) ↗
                </a>
              </div>
            </div>
          )}
          <button
            onClick={onClose}
            className="w-full py-2 rounded-lg text-[13px] font-medium text-ink-500 dark:text-zinc-400 hover:text-ink-900 dark:hover:text-zinc-100 hover:bg-canvas dark:hover:bg-surface-dark-subtle transition-[background-color,color] duration-150"
          >
            Keep writing without signing in
          </button>
        </div>
      </div>
    </div>
  )
}
