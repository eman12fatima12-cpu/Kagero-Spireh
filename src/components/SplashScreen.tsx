import React, { useEffect, useState } from 'react';
import { Play, Swords } from 'lucide-react';

export const LOGO_ART_PATH =
  (typeof window !== 'undefined' &&
    (window as unknown as { __KAGERO_LOGO_DATA_URI__?: string })
      .__KAGERO_LOGO_DATA_URI__) ||
  `${import.meta.env.BASE_URL}assets/aistudio/Kagero_Spire__Dungeonfall_beneath_Neon_Skies_ff49f838.png`;

export const APP_ICON_PATH =
  (typeof window !== 'undefined' &&
    (window as unknown as { __KAGERO_LOGO_DATA_URI__?: string })
      .__KAGERO_LOGO_DATA_URI__) ||
  `${import.meta.env.BASE_URL}pwa-192x192.png`;

interface SplashScreenProps {
  engineReady: boolean;
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  engineReady,
  onComplete,
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [progress, setProgress] = useState(38);

  useEffect(() => {
    const id = window.setInterval(() => {
      setProgress((prev) => {
        if (engineReady) return 100;
        return Math.min(94, prev + 10);
      });
    }, 85);
    return () => window.clearInterval(id);
  }, [engineReady]);

  useEffect(() => {
    if (!engineReady) return;
    setProgress(100);
    const delay = imageLoaded ? 500 : 420;
    const fadeTimer = window.setTimeout(() => setFadingOut(true), delay);
    const doneTimer = window.setTimeout(() => onComplete(), delay + 260);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [engineReady, imageLoaded, onComplete]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (engineReady && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [engineReady, onComplete]);

  return (
    <div
      onClick={() => {
        if (engineReady) onComplete();
      }}
      className={`fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#06050e] p-4 transition-opacity duration-300 ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex w-full max-w-4xl flex-col items-center gap-5">
        <div className="relative w-full overflow-hidden rounded-xl border border-cyan-400/40 bg-[#0b0918] shadow-[0_0_60px_rgba(34,211,238,0.22)]">
          {!imageError ? (
            <img
              src={LOGO_ART_PATH}
              alt="Kagero Spire — Dungeon, Explore, Survive"
              referrerPolicy="no-referrer"
              decoding="sync"
              fetchPriority="high"
              onLoad={() => setImageLoaded(true)}
              onError={() => {
                setImageError(true);
                setImageLoaded(true);
              }}
              className="block max-h-[64vh] w-full object-contain bg-[#06050e]"
            />
          ) : (
            <div className="flex h-64 sm:h-80 w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0b132b] via-[#100d24] to-[#1a0b1e] p-6 text-center">
              <Swords size={42} className="text-cyan-300" />
              <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-[0.18em] text-white">
                KAGERO SPIRE
              </div>
              <p className="font-mono-tech text-xs tracking-[0.2em] text-cyan-300 uppercase">
                Dungeon · Explore · Survive
              </p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#06050e] via-[#06050e]/55 to-transparent" />
        </div>

        {/* Loading Bar & Skip CTA */}
        <div className="flex w-full max-w-md flex-col items-center gap-2.5">
          <div className="h-2 w-full overflow-hidden rounded-full border border-indigo-400/30 bg-slate-900/90 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-rose-400 transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex w-full items-center justify-between font-mono-tech text-[11px] text-slate-300 tabular-nums">
            <span>
              {engineReady
                ? '3D DUNGEON ENGINE READY'
                : `INITIALIZING 3D SPIRE · ${progress}%`}
            </span>
            {engineReady && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onComplete();
                }}
                className="flex items-center gap-1.5 rounded-md border border-cyan-400/65 bg-cyan-500/20 px-3 py-1 text-[11px] font-bold tracking-wider text-cyan-100 transition-colors hover:bg-cyan-500/35 whitespace-nowrap shrink-0"
              >
                <Play size={11} fill="currentColor" />
                <span>ENTER</span>
              </button>
            )}
          </div>
        </div>

        <p className="font-display text-xs sm:text-sm font-semibold tracking-[0.22em] text-cyan-200/90 uppercase">
          Created by Eman Fatima &amp; Insha Khalid
        </p>
      </div>
    </div>
  );
};
