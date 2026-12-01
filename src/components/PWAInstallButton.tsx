import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Maximize2,
  Minimize2,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  iconOnly?: boolean;
}

function isStandaloneHtmlRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' ||
      Boolean(
        (window as unknown as { __KAGERO_LOGO_DATA_URI__?: string })
          .__KAGERO_LOGO_DATA_URI__,
      ))
  );
}

async function downloadOfflineGameHtml(): Promise<void> {
  if (isStandaloneHtmlRuntime()) {
    const html = `<!doctype html>\n${document.documentElement.outerHTML}`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Kagero-Spire-Full-Game.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return;
  }

  const targetUrl = `${import.meta.env.BASE_URL}Kagero-Spire-Game.html`;
  try {
    const res = await fetch(targetUrl, { cache: 'no-store' });
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Kagero-Spire-Full-Game.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return;
    }
  } catch {
    // Fallback link download below
  }

  const a = document.createElement('a');
  a.href = targetUrl;
  a.download = 'Kagero-Spire-Full-Game.html';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export const DownloadGameButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  iconOnly = false,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadOfflineGameHtml();
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2800);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={downloading}
      onClick={() => void handleDownload()}
      aria-label="Download Full Offline Game (.HTML)"
      title="Download Full 15-Level Offline Game (.HTML)"
      className={`flex items-center gap-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 font-semibold tracking-wide shadow-lg disabled:opacity-60 ${
        savedNotice
          ? 'border-emerald-300 bg-emerald-600/90 text-white'
          : 'border-emerald-400/55 bg-[#0a211a]/92 text-emerald-200 hover:border-emerald-300 hover:bg-emerald-900/80'
      } ${
        iconOnly
          ? 'p-1.5'
          : compact
            ? 'px-3 py-1.5 text-[11px]'
            : 'px-3.5 py-2 text-xs'
      }`}
    >
      {savedNotice ? <CheckCircle2 size={14} /> : <Download size={14} />}
      {!iconOnly && (
        <span>
          {downloading
            ? 'Preparing...'
            : savedNotice
              ? 'Full Game Saved'
              : 'Download Game'}
        </span>
      )}
    </button>
  );
};

export const InstallAppButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showTip, setShowTip] = useState(false);

  if (isInstalled || isStandaloneHtmlRuntime()) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowTip((prev) => !prev);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        title="Install Kagero Spire as an App on Phone or Desktop"
        className={`flex items-center gap-1.5 rounded-lg border border-cyan-400/55 bg-[#0c1a2e]/92 text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-900/75 whitespace-nowrap shrink-0 font-semibold tracking-wide shadow-lg ${
          compact ? 'px-3 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
        }`}
      >
        <Smartphone size={14} />
        <span>Install App</span>
      </button>

      {showTip && (
        <div className="absolute right-0 bottom-full mb-2 sm:bottom-auto sm:top-full sm:mt-2 sm:mb-0 z-50 w-64 rounded-lg border border-cyan-400/40 bg-[#0b091a] p-3 text-[11px] leading-relaxed text-slate-200 shadow-2xl">
          <div className="mb-1 flex items-center justify-between font-semibold text-cyan-300">
            <span>Install Kagero Spire</span>
            <button
              type="button"
              onClick={() => setShowTip(false)}
              aria-label="Close install hint"
              className="text-slate-400 hover:text-white"
            >
              <X size={13} />
            </button>
          </div>
          {isIOS ? (
            <p className="text-slate-300">
              In Safari, tap <strong>Share</strong> then{' '}
              <strong>Add to Home Screen</strong> to install the app.
            </p>
          ) : (
            <p className="text-slate-300">
              Click the <strong>Install</strong> icon in your browser address
              bar or open Browser Menu → <strong>Install App</strong>.
            </p>
          )}
          <div className="mt-2.5 border-t border-slate-800 pt-2">
            <DownloadGameButton compact />
          </div>
        </div>
      )}
    </div>
  );
};

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => (
  <div className="flex flex-wrap items-center gap-2">
    <InstallAppButton compact={compact} />
    <DownloadGameButton compact={compact} />
  </div>
);

export const FullscreenButton: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by embed policy
    }
  };

  return (
    <button
      type="button"
      onClick={() => void toggleFullscreen()}
      aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen Mode'}
      title={isFullscreen ? 'Exit Full Screen' : 'Full Screen Mode'}
      className={`flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0d0b1d]/92 text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 whitespace-nowrap shrink-0 ${
        compact ? 'p-1.5' : 'px-3 py-2 text-xs font-medium'
      }`}
    >
      {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
      {!compact && <span>{isFullscreen ? 'Windowed' : 'Full Screen'}</span>}
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-2 left-1/2 z-50 -translate-x-1/2 flex items-center gap-1.5 rounded-md border border-amber-400/60 bg-[#241606]/95 px-3 py-1 font-mono-tech text-[11px] font-semibold text-amber-200 shadow-lg">
      <WifiOff size={13} />
      <span>Offline Mode — Cached Game Active</span>
    </div>
  );
};
