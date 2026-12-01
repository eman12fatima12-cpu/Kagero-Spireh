import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  HardDriveDownload,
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

async function cacheOfflineAssets(targetUrl: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await window.caches.open('kagero-offline-bundle-v1');
    await cache.addAll([
      targetUrl,
      `${import.meta.env.BASE_URL}`,
      `${import.meta.env.BASE_URL}pwa-192x192.png`,
      `${import.meta.env.BASE_URL}assets/aistudio/Kagero_Spire__Dungeonfall_beneath_Neon_Skies_ff49f838.png`,
    ]);
    return true;
  } catch {
    return false;
  }
}

export const DownloadGameButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  iconOnly = false,
}) => {
  const [showCard, setShowCard] = useState(false);
  const [cacheReady, setCacheReady] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const standalone = isStandaloneHtmlRuntime();
  const targetUrl = `${import.meta.env.BASE_URL}Kagero-Spire-Game.html`;

  const triggerStandaloneSave = () => {
    const html = `<!doctype html>\n${document.documentElement.outerHTML}`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Kagero-Spire-Offline.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    setCacheReady(true);
    setShowCard(true);
  };

  const handleHostedDownloadClick = () => {
    setShowCard(true);
    void cacheOfflineAssets(targetUrl).then((ok) => {
      if (ok) setCacheReady(true);
    });
  };

  const handleCopyUrl = () => {
    try {
      const absUrl = new URL(targetUrl, window.location.href).href;
      void navigator.clipboard.writeText(absUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const baseClasses = `flex items-center gap-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 font-semibold tracking-wide shadow-lg ${
    showCard
      ? 'border-emerald-300 bg-emerald-600/90 text-white'
      : 'border-emerald-400/65 bg-[#0a211a]/94 text-emerald-200 hover:border-emerald-300 hover:bg-emerald-900/80'
  } ${
    iconOnly
      ? 'p-1.5'
      : compact
        ? 'px-3 py-1.5 text-[11px]'
        : 'px-3.5 py-2 text-xs'
  }`;

  return (
    <div className="relative">
      {standalone ? (
        <button
          type="button"
          onClick={triggerStandaloneSave}
          aria-label="Save Offline Copy (.HTML)"
          title="Save Offline Copy (Kagero-Spire-Offline.html)"
          className={baseClasses}
        >
          {showCard ? <CheckCircle2 size={14} /> : <Download size={14} />}
          {!iconOnly && (
            <span>{showCard ? 'Offline Saved' : 'Offline Download'}</span>
          )}
        </button>
      ) : (
        <a
          href={targetUrl}
          download="Kagero-Spire-Offline.html"
          onClick={handleHostedDownloadClick}
          aria-label="Offline Download (.HTML)"
          title="Download Full 15-Level Offline Game (Kagero-Spire-Offline.html)"
          className={baseClasses}
        >
          {showCard ? (
            <CheckCircle2 size={14} />
          ) : (
            <HardDriveDownload size={14} />
          )}
          {!iconOnly && (
            <span>{showCard ? 'Downloading...' : 'Offline Download'}</span>
          )}
        </a>
      )}

      {showCard && (
        <div className="fixed right-4 bottom-4 z-50 w-72 rounded-xl border border-emerald-400/50 bg-[#091513]/96 p-3.5 text-xs text-slate-200 shadow-[0_14px_40px_rgba(0,0,0,0.8)]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
              <CheckCircle2 size={14} />
              <span>Offline Game Package</span>
            </span>
            <button
              type="button"
              onClick={() => setShowCard(false)}
              aria-label="Close offline download notice"
              className="text-slate-400 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
            Saving <strong>Kagero-Spire-Offline.html</strong> (all 15 levels,
            themes &amp; 3D engine in one file).
            {cacheReady
              ? ' Browser offline cache is also ready.'
              : ''}
          </p>
          {!standalone && (
            <div className="mt-2.5 flex items-center gap-2">
              <a
                href={targetUrl}
                download="Kagero-Spire-Offline.html"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-600/30 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-600/45 whitespace-nowrap"
              >
                <Download size={12} />
                <span>Save Again</span>
              </a>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-cyan-400/60 whitespace-nowrap"
              >
                {copiedLink ? (
                  <Check size={12} className="text-emerald-400" />
                ) : (
                  <Copy size={12} />
                )}
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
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
        title="Install Kagero Spire as an Offline App on Phone or Desktop"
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
            <span>Install &amp; Offline Play</span>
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
              <strong>Add to Home Screen</strong>, or save the offline file
              below.
            </p>
          ) : (
            <p className="text-slate-300">
              Use Browser Menu → <strong>Install App</strong> for offline home
              screen launch, or download the standalone offline file below.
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
