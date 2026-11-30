import React, { useState } from 'react';
import {
  Camera,
  Check,
  Code2,
  Copy,
  Gem,
  Home,
  Play,
  RotateCcw,
  ShieldAlert,
  Trophy,
} from 'lucide-react';
import { JAVA_LIBGDX_BLUEPRINT } from '../game/javaReference';
import {
  CAMERA_MODES,
  CameraMode,
  computeRunRank,
  HERO_PERKS,
  HudSnapshot,
  VISUAL_THEMES,
  VisualThemeId,
} from '../game/types';
import { FullscreenButton, PWAInstallButton } from './PWAInstallButton';
import { LOGO_ART_PATH } from './SplashScreen';

interface GameModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onSelectVisualTheme: (theme: VisualThemeId) => void;
  onSelectCameraMode: (mode: CameraMode) => void;
}

export const GameModal: React.FC<GameModalProps> = ({
  hud,
  onResume,
  onRestart,
  onTitle,
  onSelectVisualTheme,
  onSelectCameraMode,
}) => {
  const [tab, setTab] = useState<'tactical' | 'java'>('tactical');
  const [copied, setCopied] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const isPaused = hud.status === 'paused';
  const isVictory = hud.status === 'victory';
  const isEscaped = hud.status === 'escaped';
  const rank = computeRunRank(hud);
  const perkLabel =
    HERO_PERKS.find((p) => p.id === hud.heroPerk)?.label ?? 'Blade Master';

  const heading = isEscaped
    ? 'ESCAPED THE SPIRE'
    : isVictory
      ? 'SPIRE CONQUERED'
      : isPaused
        ? 'GAME PAUSED'
        : 'BLADE SHATTERED';

  const handleCopy = () => {
    void navigator.clipboard.writeText(JAVA_LIBGDX_BLUEPRINT);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#05040d]/88 p-3 sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-indigo-400/35 bg-[#0b091a] shadow-[0_20px_70px_rgba(0,0,0,0.85)]">
        {/* Key Art Banner */}
        <div className="relative h-24 sm:h-28 w-full shrink-0 overflow-hidden border-b border-indigo-400/20 bg-[#07060f]">
          {!bannerError ? (
            <img
              src={LOGO_ART_PATH}
              alt="Kagero Spire"
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="h-full w-full object-cover object-center opacity-90"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-r from-[#0e1938] via-[#171130] to-[#260e20]" />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b091a] via-[#0b091a]/35 to-transparent" />
        </div>

        {/* Header + Rank Stamp */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-400/20 px-4 sm:px-6 py-3 sm:py-3.5">
          <div className="flex items-center gap-3.5">
            {!isPaused && (
              <div
                className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border font-display shadow-md ${rank.accent}`}
              >
                <span className="text-xl font-extrabold leading-none">
                  {rank.grade}
                </span>
                <span className="text-[8px] font-bold tracking-widest">
                  RANK
                </span>
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  className={`font-display text-xl sm:text-2xl font-extrabold tracking-widest ${
                    isEscaped
                      ? 'text-emerald-300'
                      : isVictory
                        ? 'text-cyan-300'
                        : isPaused
                          ? 'text-slate-100'
                          : 'text-rose-400'
                  }`}
                >
                  {heading}
                </h2>
                {hud.isNewRecord && !isPaused && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-amber-300">
                    <Trophy size={11} />
                    NEW RECORD
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-mono-tech text-xs text-slate-300 tabular-nums">
                {hud.playerName} · {perkLabel} · LV {hud.floor}/{hud.maxFloors}{' '}
                ({hud.levelName}) · Score {hud.score.toLocaleString()} · Best{' '}
                {hud.bestScore.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTab('tactical')}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === 'tactical'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-indigo-400/50'
              }`}
            >
              <ShieldAlert size={13} />
              <span>Run Report</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('java')}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === 'java'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-indigo-400/50'
              }`}
            >
              <Code2 size={13} />
              <span>Java / LibGDX</span>
            </button>
          </div>
        </div>

        <div className="touch-scroll flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          {tab === 'tactical' ? (
            <div className="space-y-4">
              {isEscaped && (
                <div className="rounded-lg border border-emerald-400/40 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-200">
                  Extraction complete! You shattered the Escape Seal and
                  extracted safely from Level {hud.floor} before collapse.
                </div>
              )}

              {/* Run Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-tech tabular-nums">
                <MiniMetric label="KILLS" value={`${hud.profile.kills}`} />
                <MiniMetric
                  label="RELICS"
                  value={`${hud.relicsCollected}`}
                  icon={<Gem size={12} className="text-amber-300" />}
                />
                <MiniMetric
                  label="ATK BOOST"
                  value={`+${hud.powerBonusPct}%`}
                  accent="text-amber-300"
                />
                <MiniMetric
                  label="CLASSIFICATION"
                  value={isPaused ? 'ACTIVE' : rank.label.split(' ')[0]}
                  accent="text-cyan-300"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <StatCard
                  label="BLADE SHARE"
                  value={`${Math.round(hud.profile.meleeRatio * 100)}%`}
                  sub={`Enemy Ward ${Math.round(hud.adaptation.meleeResistance * 100)}%`}
                  accent="text-cyan-300"
                />
                <StatCard
                  label="FIRE AOE SHARE"
                  value={`${Math.round(hud.profile.fireRatio * 100)}%`}
                  sub={`Enemy Ward ${Math.round(hud.adaptation.fireResistance * 100)}%`}
                  accent="text-orange-300"
                />
                <StatCard
                  label="RANGED SHARE"
                  value={`${Math.round(hud.profile.rangedRatio * 100)}%`}
                  sub={`Enemy Ward ${Math.round(hud.adaptation.rangedResistance * 100)}%`}
                  accent="text-violet-300"
                />
              </div>

              <div className="rounded-lg border border-indigo-400/20 bg-[#120f26] p-3.5">
                <div className="mb-2 text-xs font-semibold text-amber-300">
                  Adaptive Dungeon &amp; Enemy Directives
                </div>
                <ul className="space-y-1.5 font-mono-tech text-xs text-slate-200">
                  {hud.adaptation.activeDirectives.map((dir, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-cyan-400">▸</span>
                      <span>{dir}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {isPaused && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-indigo-400/20 bg-[#120f26] p-3">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                      <Camera size={13} />
                      <span>Switch 3D Camera Angle</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CAMERA_MODES.map((cam) => (
                        <button
                          key={cam.id}
                          type="button"
                          onClick={() => onSelectCameraMode(cam.id)}
                          className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                            hud.cameraMode === cam.id
                              ? 'border-cyan-300 bg-cyan-500/20 text-white'
                              : 'border-slate-700/80 bg-[#0d0b1c] text-slate-300 hover:border-indigo-400/50'
                          }`}
                        >
                          {cam.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border border-indigo-400/20 bg-[#120f26] p-3">
                    <div className="mb-2 text-xs font-semibold text-rose-300">
                      Switch 3D World Theme
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {VISUAL_THEMES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onSelectVisualTheme(t.id)}
                          className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition-colors ${
                            hud.visualTheme === t.id
                              ? 'border-cyan-300 bg-cyan-500/20 text-white'
                              : 'border-slate-700/80 bg-[#0d0b1c] text-slate-300 hover:border-indigo-400/50'
                          }`}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: t.swatch }}
                          />
                          <span>{t.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-xs text-slate-300">
                  LibGDX + SquidLib + gdx-ai Reference Implementation
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono-tech text-xs text-slate-200 hover:border-cyan-400/60 whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <Check size={13} className="text-emerald-400" />
                  ) : (
                    <Copy size={13} />
                  )}
                  <span>{copied ? 'Copied' : 'Copy Java'}</span>
                </button>
              </div>
              <pre className="custom-scroll max-h-72 overflow-auto rounded-lg border border-slate-800 bg-[#06050e] p-3 font-mono-tech text-[11px] leading-relaxed text-cyan-100">
                {JAVA_LIBGDX_BLUEPRINT}
              </pre>
            </div>
          )}
        </div>

        {/* Footer Actions + Credits */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-400/20 px-4 sm:px-6 py-3 sm:py-3.5">
          <div className="font-display text-[11px] sm:text-xs font-semibold tracking-[0.16em] text-cyan-200/90 uppercase">
            Eman Fatima &amp; Insha Khalid
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <FullscreenButton compact />
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={onTitle}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 whitespace-nowrap shrink-0"
            >
              <Home size={14} />
              <span>Main Menu</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-950/80 px-3.5 py-2 text-xs font-semibold text-indigo-100 hover:border-indigo-300 whitespace-nowrap shrink-0"
            >
              <RotateCcw size={14} />
              <span>Play Again</span>
            </button>
            {isPaused && (
              <button
                type="button"
                onClick={onResume}
                className="flex items-center gap-1.5 rounded-lg border border-cyan-300/60 bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-2 text-xs font-bold tracking-wider text-white whitespace-nowrap shrink-0"
              >
                <Play size={14} fill="currentColor" />
                <span>Resume</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const MiniMetric: React.FC<{
  label: string;
  value: string;
  accent?: string;
  icon?: React.ReactNode;
}> = ({ label, value, accent = 'text-white', icon }) => (
  <div className="rounded-lg border border-slate-800 bg-[#100e22] px-3 py-2">
    <div className="text-[10px] text-slate-400">{label}</div>
    <div
      className={`mt-0.5 flex items-center gap-1 text-sm font-bold ${accent}`}
    >
      {icon}
      <span>{value}</span>
    </div>
  </div>
);

const StatCard: React.FC<{
  label: string;
  value: string;
  sub: string;
  accent: string;
}> = ({ label, value, sub, accent }) => (
  <div className="rounded-lg border border-slate-800 bg-[#100e22] p-3 font-mono-tech tabular-nums">
    <div className="text-[10px] text-slate-400">{label}</div>
    <div className={`mt-1 text-xl font-bold ${accent}`}>{value}</div>
    <div className="mt-0.5 text-[10px] text-slate-400">{sub}</div>
  </div>
);
