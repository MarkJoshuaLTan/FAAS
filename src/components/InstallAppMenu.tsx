import { useEffect, useId, useRef, useState } from 'react';
import { CheckCircle2, Download, HardDriveDownload, MonitorDown, WifiOff } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __FAAS_DESKTOP__?: {
      isDesktop?: boolean;
      platform?: string;
    };
  }
}

const WIN_INSTALLER_URL =
  import.meta.env.VITE_WIN_INSTALLER_URL ||
  'https://github.com/MarkJoshuaLTan/FAAS/releases/latest/download/FAAS-Form-Editor-Setup-1.0.0.exe';
const WIN_PORTABLE_URL =
  import.meta.env.VITE_WIN_PORTABLE_URL ||
  'https://github.com/MarkJoshuaLTan/FAAS/releases/latest/download/FAAS-Form-Editor-1.0.0-Portable.exe';

export function InstallAppMenu() {
  const isDesktopExe = typeof window !== 'undefined' && Boolean(window.__FAAS_DESKTOP__?.isDesktop);

  const [open, setOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalonePwa, setIsStandalonePwa] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
    );
  });
  const [offlineReady, setOfflineReady] = useState(false);
  const [installingPwa, setInstallingPwa] = useState(false);

  const anchorRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (isDesktopExe) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalonePwa(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setOfflineReady(true))
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, [isDesktopExe]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (anchorRef.current && !anchorRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Hide inside the installed Electron desktop .exe
  if (isDesktopExe) return null;

  const handleInstallPwa = async () => {
    if (!deferredPrompt || installingPwa) return;
    setInstallingPwa(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
        setOpen(false);
      }
    } finally {
      setInstallingPwa(false);
    }
  };

  return (
    <div className="install-menu-anchor no-print" ref={anchorRef}>
      <button
        type="button"
        className={`btn btn-ghost btn-compact install-trigger-btn ${open ? 'active-toggle' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Install app for offline use"
        aria-expanded={open}
        aria-controls={popoverId}
        title="Install desktop app (.exe for Windows 7–11) or offline web app"
      >
        <Download size={13} />
        <span className="hide-md">Install</span>
      </button>

      {open && (
        <div
          className="install-popover no-print"
          id={popoverId}
          role="dialog"
          aria-label="Install FAAS Form Editor for offline use"
        >
          <div className="install-popover-head">
            <span className="install-popover-title">Install for Offline Use</span>
            <span className="install-compat-badge">Windows 7 – 11</span>
          </div>

          <div className="install-option-list">
            <a
              className="install-option-card install-option-featured"
              href={WIN_INSTALLER_URL}
              download="FAAS-Form-Editor-Setup-1.0.0.exe"
              onClick={() => setOpen(false)}
            >
              <span className="install-option-icon" aria-hidden="true">
                <MonitorDown size={16} />
              </span>
              <span className="install-option-copy">
                <span className="install-option-name">
                  Windows Installer (.exe)
                  <span className="install-tag">Recommended</span>
                </span>
                <span className="install-option-meta">
                  Desktop &amp; Start Menu shortcuts · 100% offline · 60 MB
                </span>
              </span>
            </a>

            <a
              className="install-option-card"
              href={WIN_PORTABLE_URL}
              download="FAAS-Form-Editor-1.0.0-Portable.exe"
              onClick={() => setOpen(false)}
            >
              <span className="install-option-icon" aria-hidden="true">
                <HardDriveDownload size={16} />
              </span>
              <span className="install-option-copy">
                <span className="install-option-name">Windows Portable (.exe)</span>
                <span className="install-option-meta">
                  Single file · No install or admin needed · USB ready
                </span>
              </span>
            </a>
          </div>

          <div className="install-divider" />

          <div className="install-pwa-section">
            {deferredPrompt ? (
              <button
                type="button"
                className="btn btn-primary install-pwa-btn"
                onClick={handleInstallPwa}
                disabled={installingPwa}
              >
                <Download size={13} />
                <span>{installingPwa ? 'Installing…' : 'Install Browser App (Offline PWA)'}</span>
              </button>
            ) : isStandalonePwa ? (
              <div className="install-status-row is-ready">
                <CheckCircle2 size={14} />
                <span>Browser app installed for offline use.</span>
              </div>
            ) : (
              <div className={`install-status-row ${offlineReady ? 'is-ready' : ''}`}>
                <WifiOff size={14} />
                <span>
                  {offlineReady
                    ? 'Web app cached for offline use. Use your browser menu to create a shortcut.'
                    : 'Download the .exe above for guaranteed offline use on Windows 7–11.'}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
