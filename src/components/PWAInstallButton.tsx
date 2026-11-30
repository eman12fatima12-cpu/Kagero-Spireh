import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Maximize2,
  Minimize2,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [downloading, setDownloading] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const isStandaloneFile =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' ||
      Boolean(
        (window as unknown as { __KAGERO_LOGO_DATA_URI__?: string })
          .__KAGERO_LOGO_DATA_URI__,
      ));

  if (isInstalled || isStandaloneFile) {
    return null;
  }

  const triggerDirectDownload = async () => {
    setDownloading(true);
    try {
      const targetUrl = `${import.meta.env.BASE_URL}Kagero-Spire-Game.html`;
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
        setSavedNotice(true);
        window.setTimeout(() => setSavedNotice(false), 3000);
        return;
      }
    } catch {
      // Fallback link download below
    } finally {
      setDownloading(false);
    }

    const a = document.createElement('a');
    a.href = `${import.meta.env.BASE_URL}Kagero-Spire-Game.html`;
    a.download = 'Kagero-Spire-Full-Game.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleFullGameAction = async () => {
    if (isInstallable) {
      const installed = await install();
      if (installed) return;
    }
    await triggerDirectDownload();
  };

  return (
    <button
      type="button"
      disabled={downloading}
      onClick={() => void handleFullGameAction()}
      title="Download Full 15-Level Offline Game"
      className={`flex items-center gap-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 font-semibold tracking-wide shadow-lg disabled:opacity-60 ${
        savedNotice
          ? 'border-emerald-300 bg-emerald-600/90 text-white'
          : 'border-emerald-400/50 bg-[#0a211a]/92 text-emerald-200 hover:border-emerald-300 hover:bg-emerald-900/80'
      } ${compact ? 'px-3 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'}`}
    >
      {savedNotice ? <CheckCircle2 size={14} /> : <Download size={14} />}
      <span>
        {downloading
          ? 'Preparing...'
          : savedNotice
            ? 'Full Game Saved'
            : 'Download Full Game'}
      </span>
    </button>
  );
};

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
