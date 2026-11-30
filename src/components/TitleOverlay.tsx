import React from 'react';
import { Dices, Layers, Play, Sparkles } from 'lucide-react';
import { GeneratorStyle, LEVEL_THEMES } from '../game/types';
import { LOGO_ART_PATH } from './SplashScreen';

interface TitleOverlayProps {
  style: GeneratorStyle;
  seed: number;
  selectedLevel: number;
  onSelectLevel: (level: number) => void;
  onSelectStyle: (style: GeneratorStyle) => void;
  onRandomizeSeed: () => void;
  onStart: () => void;
}

const STYLES: { id: GeneratorStyle; label: string; sub: string }[] = [
  { id: 'dungeon', label: 'Rooms', sub: 'DungeonGenerator' },
  { id: 'maze', label: 'Maze', sub: 'GrowingTreeMaze' },
  { id: 'cave', label: 'Cave', sub: 'FlowingCave' },
  { id: 'serpent', label: 'Serpent', sub: 'SerpentMap' },
];

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  style,
  seed,
  selectedLevel,
  onSelectLevel,
  onSelectStyle,
  onRandomizeSeed,
  onStart,
}) => {
  const activeTheme =
    LEVEL_THEMES[Math.max(0, Math.min(LEVEL_THEMES.length - 1, selectedLevel - 1))];

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex flex-col justify-between gap-3 overflow-y-auto p-4 sm:p-10">
      {/* Top-Left Logo Crest + Title Lockup */}
      <div className="flex max-w-2xl shrink-0 items-center gap-3">
        <div className="shrink-0 overflow-hidden rounded-lg border border-cyan-400/45 bg-[#0a0818] shadow-[0_0_22px_rgba(34,211,238,0.28)]">
          <img
            src={LOGO_ART_PATH}
            alt="Kagero Spire Logo"
            className="h-14 w-24 sm:h-20 sm:w-36 object-cover object-center"
          />
        </div>
        <svg
          viewBox="0 0 460 118"
          className="w-full max-w-[270px] sm:max-w-[400px] drop-shadow-[0_6px_24px_rgba(34,211,238,0.28)]"
          aria-label="Kagero Spire"
        >
          <defs>
            <linearGradient id="kageroTitleGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="55%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#f43f5e" />
            </linearGradient>
          </defs>
          <path
            d="M 8 24 L 185 24 L 202 10 L 448 10"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeOpacity="0.65"
          />
          <text
            x="10"
            y="72"
            fill="url(#kageroTitleGrad)"
            fontFamily="Cinzel, Georgia, serif"
            fontWeight="800"
            fontSize="48"
            letterSpacing="6"
          >
            KAGERO SPIRE
          </text>
          <text
            x="14"
            y="100"
            fill="#cbd5e1"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
            fontSize="13"
            letterSpacing="3.5"
          >
            5-LEVEL ADAPTIVE 3D DUNGEON & ESCAPE
          </text>
        </svg>
      </div>

      {/* Bottom-Left Compact Launch Controls */}
      <div className="pointer-events-auto flex flex-col items-start gap-3 max-w-2xl">
        {/* Level Selector (Levels 1-5) */}
        <div className="w-full rounded-xl border border-indigo-400/25 bg-[#0a0818]/92 p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-emerald-300">
              <Layers size={13} />
              Starting Level: {activeTheme.name}
            </span>
            <span className="font-mono-tech text-[10px] text-slate-400">
              {activeTheme.subtitle}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {LEVEL_THEMES.map((lv) => {
              const active = selectedLevel === lv.level;
              return (
                <button
                  key={lv.level}
                  type="button"
                  onClick={() => onSelectLevel(lv.level)}
                  className={`rounded-lg border px-2 py-1.5 text-center transition-colors ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/20 text-white'
                      : 'border-slate-700/70 bg-[#110e24] text-slate-300 hover:border-indigo-400/50'
                  }`}
                >
                  <span className="block font-mono-tech text-[11px] font-bold">
                    LV {lv.level}
                  </span>
                  <span className="block truncate text-[9px] text-slate-400">
                    {lv.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Procedural Generator Selector */}
        <div className="w-full rounded-xl border border-indigo-400/25 bg-[#0a0818]/92 p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-cyan-300">
              <Sparkles size={13} />
              Procedural Floor Topology
            </span>
            <button
              type="button"
              onClick={onRandomizeSeed}
              className="flex items-center gap-1.5 rounded border border-indigo-400/30 bg-[#14112b] px-2 py-0.5 font-mono-tech text-[11px] text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 tabular-nums"
            >
              <Dices size={12} />
              <span>SEED #{seed}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {STYLES.map((s) => {
              const active = style === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectStyle(s.id)}
                  className={`rounded-lg border px-3 py-1.5 text-left transition-colors ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/20 text-white'
                      : 'border-slate-700/70 bg-[#110e24] text-slate-300 hover:border-indigo-400/50'
                  }`}
                >
                  <span className="block text-xs font-semibold">{s.label}</span>
                  <span className="block font-mono-tech text-[9px] text-slate-400">
                    {s.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Start CTA + Single Control Hint Line */}
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onStart}
            className="flex items-center gap-2.5 rounded-lg border border-cyan-300/60 bg-gradient-to-r from-cyan-500 to-indigo-600 px-6 py-3 font-display text-sm font-extrabold tracking-widest text-white shadow-[0_0_24px_rgba(34,211,238,0.4)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <Play size={16} fill="currentColor" />
            <span>ENTER LEVEL {selectedLevel}</span>
          </button>

          <p className="font-mono-tech text-[11px] sm:text-xs tracking-wide text-slate-300/90">
            WASD / Touch Stick Move · Slash · Fire · Kunai · F / Shatter Seal · Space Dash
          </p>
        </div>

        <div className="font-display text-[11px] sm:text-xs font-semibold tracking-[0.2em] text-cyan-200/85 uppercase">
          Created by Eman Fatima &amp; Insha Khalid
        </div>
      </div>
    </div>
  );
};
