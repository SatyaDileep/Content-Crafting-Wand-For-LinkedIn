import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (window.navigator as unknown as { standalone?: boolean }).standalone === true;

const isIOS = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);

const DISMISS_KEY = "mlw_install_hint_dismissed";

/** Header install affordance: renders only when install is actually possible.
 *  Chrome/Android: fires the native install dialog via beforeinstallprompt.
 *  iOS Safari: no prompt API exists, so it shows Share → Add to Home Screen steps. */
export default function InstallButton() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (isStandalone()) {
      setInstalled(true);
      return;
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if (isIOS()) {
      try {
        if (localStorage.getItem(DISMISS_KEY) !== "1") setIosHint(true);
      } catch {
        setIosHint(true);
      }
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || (!deferred && !iosHint)) return null;

  const dismiss = () => {
    setIosHint(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  };

  const onClick = async () => {
    if (deferred) {
      void deferred.prompt();
      const choice = await deferred.userChoice.catch(() => null);
      setDeferred(null);
      if (choice?.outcome === "accepted") {
        setInstalled(true);
        return;
      }
      return; // reopen via browser menu later; next visit re-offers after dismissal window in Chrome
    }
    setIosHint((v) => !v);
  };

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={() => void onClick()}
        title="Install My LinkedIn Wand"
        aria-label="Install app"
        className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-lg text-[13px] font-medium text-ink-500 dark:text-zinc-400 hover:bg-canvas dark:hover:bg-surface-dark-subtle hover:text-ink-900 dark:hover:text-zinc-100 transition-colors duration-150"
      >
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <span className="hidden sm:inline">Install</span>
      </button>
      {iosHint && !deferred && (
        <span className="absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-line dark:border-line-dark bg-surface dark:bg-surface-dark shadow-lg p-3 text-left">
          <span className="block text-[13px] font-semibold text-ink-900 dark:text-zinc-100">Install on this iPhone/iPad</span>
          <span className="mt-1 block text-[13px] leading-snug text-ink-500 dark:text-zinc-400">
            Tap the <b>Share</b> button in Safari, then <b>&ldquo;Add to Home Screen&rdquo;</b> — the studio then opens full-screen and drafting works offline.
          </span>
          <button
            type="button"
            onClick={dismiss}
            className="mt-2.5 w-full py-1.5 rounded-lg text-[13px] font-medium border border-line dark:border-line-dark hover:bg-canvas dark:hover:bg-surface-dark-subtle transition-colors duration-150"
          >
            Got it
          </button>
        </span>
      )}
    </span>
  );
}
