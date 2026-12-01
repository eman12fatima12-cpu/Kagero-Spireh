import React, { useState } from 'react';
import {
  Camera,
  Crown,
  Dices,
  Flame,
  Play,
  ShieldPlus,
  Snowflake,
  Sparkles,
  Swords,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import {
  BOSS_FLOORS,
  CAMERA_MODES,
  CameraMode,
  GeneratorStyle,
  HERO_PERKS,
  HeroPerkId,
  LEVEL_THEMES,
  VISUAL_THEMES,
  VisualThemeId,
} from '../game/types';
import {
  DownloadGameButton,
  FullscreenButton,
  PWAInstallButton,
} from './PWAInstallButton';
import { APP_ICON_PATH, LOGO_ART_PATH } from './SplashScreen';

interface TitleOverlayProps {
  style: GeneratorStyle;
  seed: number;
  selectedLevel: number;
  playerName: string;
  visualTheme: VisualThemeId;
  cameraMode: CameraMode;
  heroPerk: HeroPerkId;
  bestScore: number;
  onChangePlayerName: (name: string) => void;
  onSelectVisualTheme: (theme: VisualThemeId) => void;
  onSelectCameraMode: (mode: CameraMode) => void;
  onSelectHeroPerk: (perk: HeroPerkId) => void;
  onSelectLevel: (level: number) => void;
  onSelectStyle: (style: GeneratorStyle) => void;
  onRandomizeSeed: () => void;
  onStart: () => void;
}

const STYLES: { id: GeneratorStyle; label: string; sub: string }[] = [
  { id: 'dungeon', label: 'Rooms', sub: 'Vaults' },
  { id: 'maze', label: 'Maze', sub: 'Twisted' },
  { id: 'cave', label: 'Cave', sub: 'Grotto' },
  { id: 'serpent', label: 'Serpent', sub: 'Spiral' },
  { id: 'arena', label: 'Arena', sub: 'Ring' },
  { id: 'catacombs', label: 'Catacombs', sub: '9 Crypts' },
  { id: 'citadel', label: 'Citadel', sub: 'Bastion' },
  { id: 'spiral', label: 'Spiral', sub: 'Vortex' },
];

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  style,
  seed,
  selectedLevel,
  playerName,
  visualTheme,
  cameraMode,
  heroPerk,
  bestScore,
  onChangePlayerName,
  onSelectVisualTheme,
  onSelectCameraMode,
  onSelectHeroPerk,
  onSelectLevel,
  onSelectStyle,
  onRandomizeSeed,
  onStart,
}) => {
  const [bannerError, setBannerError] = useState(false);
  const [iconError, setIconError] = useState(false);

  const activeTheme =
    LEVEL_THEMES[
      Math.max(0, Math.min(LEVEL_THEMES.length - 1, selectedLevel - 1))
    ];
  const isBossFloor = BOSS_FLOORS.has(selectedLevel);
  const activeVisualTheme =
    VISUAL_THEMES.find((t) => t.id === visualTheme)?.label ?? 'Biome Auto';

  return (
    <div className="pointer-events-auto touch-scroll fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto bg-gradient-to-r from-[#06050e]/92 via-[#06050e]/62 to-transparent p-3 sm:p-5 lg:p-6">
      {/* Top App Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5">
          {!iconError ? (
            <img
              src={APP_ICON_PATH}
              alt="Kagero Spire emblem"
              referrerPolicy="no-referrer"
              onError={() => setIconError(true)}
              className="h-9 w-9 rounded-lg border border-cyan-400/50 bg-[#0c0a1d] object-cover shadow-md"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/50 bg-[#0c0a1d] text-cyan-300">
              <Swords size={18} />
            </div>
          )}
          <div>
            <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-[0.14em] text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-rose-400 whitespace-nowrap">
              KAGERO SPIRE 3D
            </h1>
            <p className="font-mono-tech text-[10px] tracking-[0.14em] text-slate-300 uppercase">
              15-Floor Adaptive 3D Dungeon · 8 Layouts
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <FullscreenButton />
          <PWAInstallButton />
        </div>
      </header>

      {/* Main Launcher Console (Balanced 2-Column Layout keeping CTA above the fold & Live 3D Scene visible on right) */}
      <main className="my-auto flex w-full max-w-[820px] flex-col gap-3 py-2.5">
        {/* Framed Cinematic Key Art Strip + Core Mechanics */}
        <section className="overflow-hidden rounded-xl border border-cyan-400/35 bg-[#090816]/94 shadow-[0_12px_40px_rgba(6,5,14,0.75)]">
          <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b border-indigo-400/20 bg-[#07060f]">
            {!bannerError ? (
              <img
                src={LOGO_ART_PATH}
                alt="Kagero Spire Dungeonfall beneath Neon Skies"
                referrerPolicy="no-referrer"
                decoding="sync"
                fetchPriority="high"
                onError={() => setBannerError(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-r from-[#0e1938] via-[#171130] to-[#260e20]" />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090816] via-[#090816]/30 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-wrap items-end justify-between gap-2 px-4">
              <div className="text-xs font-medium text-slate-200 drop-shadow">
                <span className="font-semibold text-cyan-300">
                  Adaptive Combat:
                </span>{' '}
                Slash, Fire Wave, Frost Kunai,{' '}
                <span className="text-amber-300">Tempest (Q)</span> &amp;{' '}
                <span className="text-emerald-300">Aegis (R)</span>
              </div>
              <div className="hidden sm:flex items-center gap-2.5 font-mono-tech text-[10px] text-slate-200">
                <span className="inline-flex items-center gap-1 text-orange-300">
                  <Flame size={11} /> Burn
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <Snowflake size={11} /> Freeze
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Zap size={11} /> Stun
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <ShieldPlus size={11} /> Cleanse
                </span>
              </div>
            </div>
          </div>

          {/* 2-Column Tactical Loadout & Dungeon Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-indigo-400/15">
            {/* Left Column: Warrior Identity, Blessing, Camera */}
            <div className="md:col-span-5 flex flex-col justify-between gap-3 p-3.5">
              {/* Name + Best Score */}
              <div className="flex items-end gap-2">
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="hero-name-input"
                    className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300"
                  >
                    <User size={12} />
                    <span>Warrior Name</span>
                  </label>
                  <input
                    id="hero-name-input"
                    type="text"
                    maxLength={18}
                    value={playerName}
                    onChange={(e) => onChangePlayerName(e.target.value)}
                    placeholder="Enter name..."
                    className="w-full rounded-lg border border-slate-700/85 bg-[#120f24] px-2.5 py-1.5 text-xs font-semibold text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-amber-400/30 bg-[#141024] px-2.5 py-1.5 shrink-0">
                  <Trophy size={14} className="text-amber-300" />
                  <div className="tabular-nums leading-tight">
                    <div className="text-[9px] text-slate-400">Best</div>
                    <div className="font-mono-tech text-xs font-bold text-amber-200">
                      {bestScore.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Hero Capability Blessing */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                    <Sparkles size={12} className="text-amber-300" />
                    <span>Hero Blessing</span>
                  </span>
                  <span className="font-mono-tech text-[9px] text-slate-400">
                    Q Tempest · R Aegis
                  </span>
                </div>
                <div className="space-y-1.5">
                  {HERO_PERKS.map((perk) => {
                    const active = heroPerk === perk.id;
                    return (
                      <button
                        key={perk.id}
                        type="button"
                        onClick={() => onSelectHeroPerk(perk.id)}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                          active
                            ? `${perk.accent} bg-white/10 shadow-sm`
                            : 'border-slate-800/90 bg-[#110e24] text-slate-300 hover:border-indigo-400/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold">
                            {perk.label}
                          </span>
                          {active && (
                            <span className="font-mono-tech text-[9px] font-semibold uppercase tracking-wider">
                              Active
                            </span>
                          )}
                        </div>
                        <span className="block text-[9px] text-slate-400">
                          {perk.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3D Camera Angle */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                    <Camera size={12} className="text-cyan-300" />
                    <span>Camera Angle</span>
                  </span>
                  <span className="font-mono-tech text-[9px] text-slate-400">
                    Drag Screen 360° · [C]
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {CAMERA_MODES.map((cam) => {
                    const active = cameraMode === cam.id;
                    return (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => onSelectCameraMode(cam.id)}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/20 text-white'
                            : 'border-slate-800/90 bg-[#110e24] text-slate-300 hover:border-indigo-400/50'
                        }`}
                      >
                        {cam.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: World Theme, 8 Layouts, 15-Floor Stage Grid */}
            <div className="md:col-span-7 flex flex-col justify-between gap-3 p-3.5">
              {/* World Theme Swatches */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-200">
                    World Atmosphere
                  </span>
                  <span className="font-mono-tech text-[10px] text-cyan-300">
                    {activeVisualTheme}
                  </span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                  {VISUAL_THEMES.map((t) => {
                    const active = visualTheme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectVisualTheme(t.id)}
                        title={t.label}
                        className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-1.5 text-[9px] transition-colors ${
                          active
                            ? 'border-cyan-300 bg-cyan-500/20 text-white'
                            : 'border-slate-800/90 bg-[#110e24] text-slate-300 hover:border-indigo-400/50'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-white/50 shadow-sm"
                          style={{ backgroundColor: t.swatch }}
                        />
                        <span className="w-full truncate text-center font-medium">
                          {t.label.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 8 Procedural Dungeon Layouts */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-200">
                    Dungeon Layout (8 Maps)
                  </span>
                  <button
                    type="button"
                    onClick={onRandomizeSeed}
                    className="flex items-center gap-1 rounded-md border border-slate-700 bg-[#14112b] px-2 py-0.5 font-mono-tech text-[10px] text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 tabular-nums whitespace-nowrap shrink-0"
                  >
                    <Dices size={11} />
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
                        className={`rounded-lg border px-2 py-1 text-left transition-colors ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/20 text-white'
                            : 'border-slate-800/90 bg-[#110e24] text-slate-300 hover:border-indigo-400/50'
                        }`}
                      >
                        <span className="block text-[10px] font-semibold truncate">
                          {s.label}
                        </span>
                        <span className="block truncate text-[9px] text-slate-400">
                          {s.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* All 15 Floors Visible Without Inner Scrollbar */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-emerald-300">
                      Stage {selectedLevel}/15 · {activeTheme.name}
                    </span>
                    {isBossFloor && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300">
                        <Crown size={11} />
                        Warden
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 truncate max-w-[210px]">
                    {activeTheme.subtitle}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1">
                  {LEVEL_THEMES.map((lv) => {
                    const active = selectedLevel === lv.level;
                    const boss = BOSS_FLOORS.has(lv.level);
                    return (
                      <button
                        key={lv.level}
                        type="button"
                        onClick={() => onSelectLevel(lv.level)}
                        className={`relative rounded-md border px-1 py-1 text-center transition-colors ${
                          active
                            ? 'border-emerald-400 bg-emerald-500/20 text-white'
                            : 'border-slate-800/90 bg-[#110e24] text-slate-300 hover:border-indigo-400/50'
                        }`}
                      >
                        {boss && (
                          <Crown
                            size={8}
                            className="absolute top-0.5 right-0.5 text-amber-300"
                          />
                        )}
                        <span className="block font-mono-tech text-[10px] font-bold tabular-nums leading-tight">
                          LV {lv.level}
                        </span>
                        <span className="block truncate text-[8px] text-slate-400 leading-tight">
                          {lv.name.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Primary Play Action, Download & Controls Summary */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onStart}
            className="flex items-center gap-2.5 rounded-xl border border-cyan-300/80 bg-gradient-to-r from-cyan-500 to-indigo-600 px-6 py-3 font-display text-sm font-extrabold tracking-widest text-white shadow-[0_0_28px_rgba(34,211,238,0.42)] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <Play size={16} fill="currentColor" />
            <span>PLAY FULL GAME · LV {selectedLevel}</span>
          </button>

          <DownloadGameButton />

          <p className="text-[11px] text-slate-200/90">
            WASD Move · Drag Screen Rotate 360° · Click Slash/Fire · Q Tempest · R Aegis · Wheel Zoom
          </p>
        </div>
      </main>

      {/* Footer Credits */}
      <footer className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-300/85 shrink-0">
        <span className="font-display font-semibold tracking-[0.2em] text-cyan-200 uppercase">
          Created by Eman Fatima &amp; Insha Khalid
        </span>
        <span className="font-mono-tech text-[10px] text-slate-400">
          8 Dungeon Maps · 4 Cameras · Adaptive AI · Offline Ready
        </span>
      </footer>
    </div>
  );
};
