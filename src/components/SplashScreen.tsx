import React, { useEffect, useState } from 'react';
import { Play } from 'lucide-react';

export const LOGO_ART_PATH =
  (typeof window !== 'undefined' &&
    (window as unknown as { __KAGERO_LOGO_DATA_URI__?: string })
      .__KAGERO_LOGO_DATA_URI__) ||
  `${import.meta.env.BASE_URL}assets/aistudio/Kagero_Spire__Dungeonfall_beneath_Neon_Skies_ff49f838.png`;

interface SplashScreenProps {
  engineReady: boolean;
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  engineReady,
  onComplete,
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [progress, setProgress] = useState(35);

  useEffect(() => {
    const id = window.setInterval(() => {
      setProgress((prev) => {
        if (engineReady) return 100;
        return Math.min(94, prev + 10);
      });
    }, 90);
    return () => window.clearInterval(id);
  }, [engineReady]);

  useEffect(() => {
    if (!engineReady) return;
    setProgress(100);
    const delay = imageLoaded ? 550 : 450;
    const fadeTimer = window.setTimeout(() => setFadingOut(true), delay);
    const doneTimer = window.setTimeout(() => onComplete(), delay + 280);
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
      <div className="flex w-full max-w-4xl flex-col items-center gap-4">
        <div className="relative w-full overflow-hidden rounded-2xl border border-cyan-400/40 bg-[#0b0918] shadow-[0_0_50px_rgba(34,211,238,0.25)]">
          <img
            src={LOGO_ART_PATH}
            alt="Kagero Spire — Dungeon, Explore, Survive"
            decoding="sync"
            fetchPriority="high"
            onLoad={() => setImageLoaded(true)}
            className="block max-h-[66vh] w-full object-contain bg-[#06050e]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#06050e]/90 to-transparent" />
        </div>

        {/* Loading Bar & Skip CTA */}
        <div className="flex w-full max-w-md flex-col items-center gap-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900 border border-indigo-500/30">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-rose-500 transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex w-full items-center justify-between font-mono-tech text-[11px] text-slate-300">
            <span>
              {engineReady
                ? '3D DUNGEON ENGINE READY'
                : 'LOADING 3D SHADERS & DUNGEON...'}
            </span>
            {engineReady && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onComplete();
                }}
                className="flex items-center gap-1 rounded border border-cyan-400/60 bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-cyan-200 hover:bg-cyan-500/30"
              >
                <Play size={10} fill="currentColor" />
                <span>ENTER</span>
              </button>
            )}
          </div>
        </div>

        <p className="font-display text-xs sm:text-sm font-semibold tracking-[0.22em] text-slate-200/90 uppercase">
          Created by Eman Fatima &amp; Insha Khalid
        </p>
      </div>
    </div>
  );
};
