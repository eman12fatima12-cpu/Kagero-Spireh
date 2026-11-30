import React from 'react';
import { Crown, Dices, Play, Trophy, User } from 'lucide-react';
import {
  BOSS_FLOORS,
  GeneratorStyle,
  LEVEL_THEMES,
  VISUAL_THEMES,
  VisualThemeId,
} from '../game/types';
import { FullscreenButton, PWAInstallButton } from './PWAInstallButton';
import { LOGO_ART_PATH } from './SplashScreen';

interface TitleOverlayProps {
  style: GeneratorStyle;
  seed: number;
  selectedLevel: number;
  playerName: string;
  visualTheme: VisualThemeId;
  bestScore: number;
  onChangePlayerName: (name: string) => void;
  onSelectVisualTheme: (theme: VisualThemeId) => void;
  onSelectLevel: (level: number) => void;
  onSelectStyle: (style: GeneratorStyle) => void;
  onRandomizeSeed: () => void;
  onStart: () => void;
}

const STYLES: { id: GeneratorStyle; label: string; sub: string }[] = [
  { id: 'dungeon', label: 'Rooms', sub: 'Vault Halls' },
  { id: 'maze', label: 'Maze', sub: 'Labyrinth' },
  { id: 'cave', label: 'Cave', sub: 'Cavern' },
  { id: 'serpent', label: 'Serpent', sub: 'Cyclical' },
];

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  style,
  seed,
  selectedLevel,
  playerName,
  visualTheme,
  bestScore,
  onChangePlayerName,
  onSelectVisualTheme,
  onSelectLevel,
  onSelectStyle,
  onRandomizeSeed,
  onStart,
}) => {
  const activeTheme =
    LEVEL_THEMES[
      Math.max(0, Math.min(LEVEL_THEMES.length - 1, selectedLevel - 1))
    ];
  const isBossFloor = BOSS_FLOORS.has(selectedLevel);

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto bg-gradient-to-r from-[#06050e]/85 via-[#06050e]/35 to-transparent p-4 sm:p-7">
      {/* Top Bar: Emblem + Title + Full Screen & Full Game */}
      <header className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3.5">
          <div className="shrink-0 overflow-hidden rounded-lg border border-cyan-400/40 bg-[#090816] shadow-[0_0_24px_rgba(34,211,238,0.22)]">
            <img
              src={LOGO_ART_PATH}
              alt="Kagero Spire"
              decoding="sync"
              fetchPriority="high"
              className="h-12 w-20 sm:h-16 sm:w-28 object-cover object-center"
            />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-[0.14em] text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-rose-400 drop-shadow-[0_4px_18px_rgba(34,211,238,0.28)]">
              KAGERO SPIRE
            </h1>
            <p className="mt-0.5 font-mono-tech text-[10px] sm:text-xs tracking-[0.2em] text-slate-300">
              15-Level Adaptive 3D Action Dungeon &amp; Escape
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <FullscreenButton />
          <PWAInstallButton />
        </div>
      </header>

      {/* Left-Side Unified Command Console (Leaves right half clear for 3D Hero Showcase) */}
      <div className="my-auto flex w-full max-w-[540px] flex-col gap-3 pt-3">
        <div className="rounded-xl border border-indigo-400/25 bg-[#090816]/92 shadow-2xl divide-y divide-indigo-400/15">
          {/* Warrior Identity & Best Score */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 p-4">
            <div className="flex-1">
              <label
                htmlFor="hero-name-input"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-cyan-300"
              >
                <User size={13} />
                <span>Warrior Name</span>
              </label>
              <input
                id="hero-name-input"
                type="text"
                maxLength={18}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="Enter your name..."
                className="w-full rounded-lg border border-slate-700/80 bg-[#120f24] px-3 py-2 text-xs font-semibold text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-[#100d21] px-3.5 py-2 shrink-0">
              <Trophy size={16} className="text-amber-300" />
              <div className="tabular-nums">
                <div className="text-[10px] font-medium text-slate-400">
                  Best Score
                </div>
                <div className="font-mono-tech text-sm font-bold text-amber-200">
                  {bestScore.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* 3D Atmosphere & World Theme */}
          <div className="p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">
                World Atmosphere
              </span>
              <span className="font-mono-tech text-[11px] text-cyan-300">
                {VISUAL_THEMES.find((t) => t.id === visualTheme)?.label ??
                  'Biome Auto'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {VISUAL_THEMES.map((t) => {
                const active = visualTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectVisualTheme(t.id)}
                    title={t.label}
                    className={`flex flex-col items-center gap-1 rounded-lg border px-1.5 py-1.5 text-[10px] transition-colors ${
                      active
                        ? 'border-cyan-300 bg-cyan-500/20 text-white'
                        : 'border-slate-800 bg-[#110e24] text-slate-300 hover:border-indigo-400/50'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/40"
                      style={{ backgroundColor: t.swatch }}
                    />
                    <span className="w-full truncate text-center text-[9px] font-medium">
                      {t.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 15-Level Stage Selector */}
          <div className="p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-emerald-300">
                  Stage {selectedLevel}/15 · {activeTheme.name}
                </span>
                {isBossFloor && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300">
                    <Crown size={11} />
                    Warden Boss
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400">
                {activeTheme.subtitle}
              </span>
            </div>

            <div className="grid max-h-36 grid-cols-5 gap-1.5 overflow-y-auto pr-0.5">
              {LEVEL_THEMES.map((lv) => {
                const active = selectedLevel === lv.level;
                const boss = BOSS_FLOORS.has(lv.level);
                return (
                  <button
                    key={lv.level}
                    type="button"
                    onClick={() => onSelectLevel(lv.level)}
                    className={`relative rounded-lg border px-1.5 py-1.5 text-center transition-colors ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-white'
                        : 'border-slate-800 bg-[#110e24] text-slate-300 hover:border-indigo-400/50'
                    }`}
                  >
                    {boss && (
                      <Crown
                        size={9}
                        className="absolute top-1 right-1 text-amber-300"
                      />
                    )}
                    <span className="block font-mono-tech text-[11px] font-bold tabular-nums">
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

          {/* Floor Topology & Seed */}
          <div className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                Dungeon Layout
              </span>
              <button
                type="button"
                onClick={onRandomizeSeed}
                className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#14112b] px-2.5 py-1 font-mono-tech text-[11px] text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 tabular-nums whitespace-nowrap shrink-0"
              >
                <Dices size={12} />
                <span>Seed #{seed}</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {STYLES.map((s) => {
                const active = style === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectStyle(s.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-slate-800 bg-[#110e24] text-slate-300 hover:border-indigo-400/50'
                    }`}
                  >
                    <span className="block text-xs font-semibold">{s.label}</span>
                    <span className="block truncate text-[9px] text-slate-400">
                      {s.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dominant Primary Action */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="flex items-center gap-2.5 rounded-xl border border-cyan-300/70 bg-gradient-to-r from-cyan-500 to-indigo-600 px-6 py-3 font-display text-sm font-extrabold tracking-widest text-white shadow-[0_0_28px_rgba(34,211,238,0.4)] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <Play size={16} fill="currentColor" />
            <span>PLAY FULL GAME · LV {selectedLevel}</span>
          </button>

          <p className="text-[11px] text-slate-300/90">
            WASD Move · LMB Slash · RMB Fire · E Kunai · F Shatter Seal · Space Dash
          </p>
        </div>
      </div>

      {/* Footer Credits */}
      <footer className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-slate-300/85 shrink-0">
        <span className="font-display font-semibold tracking-[0.2em] text-cyan-200 uppercase">
          Created by Eman Fatima &amp; Insha Khalid
        </span>
        <span className="font-mono-tech text-[10px] text-slate-400">
          3D Anime Action RPG · Relics · Boss Wardens · Adaptive AI
        </span>
      </footer>
    </div>
  );
};
