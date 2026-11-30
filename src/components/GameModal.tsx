import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Home,
  Play,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { JAVA_LIBGDX_BLUEPRINT } from '../game/javaReference';
import { HudSnapshot } from '../game/types';
import { LOGO_ART_PATH } from './SplashScreen';

interface GameModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const GameModal: React.FC<GameModalProps> = ({
  hud,
  onResume,
  onRestart,
  onTitle,
}) => {
  const [tab, setTab] = useState<'tactical' | 'java'>('tactical');
  const [copied, setCopied] = useState(false);

  const isPaused = hud.status === 'paused';
  const isVictory = hud.status === 'victory';
  const isEscaped = hud.status === 'escaped';

  const heading = isEscaped
    ? 'ESCAPED THE SPIRE'
    : isVictory
      ? 'SPIRE CONQUERED'
      : isPaused
        ? 'PROTOCOL PAUSED'
        : 'BLADE SHATTERED';

  const handleCopy = () => {
    void navigator.clipboard.writeText(JAVA_LIBGDX_BLUEPRINT);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#05040d]/85 p-3 sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-indigo-400/35 bg-[#0b091a] shadow-2xl">
        {/* Kagero Spire Key Art Logo Banner */}
        <div className="relative h-24 sm:h-32 w-full shrink-0 overflow-hidden border-b border-indigo-400/20 bg-[#07060f]">
          <img
            src={LOGO_ART_PATH}
            alt="Kagero Spire Logo"
            className="h-full w-full object-cover object-center opacity-90"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b091a] via-[#0b091a]/35 to-transparent" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-400/20 px-4 sm:px-6 py-3 sm:py-4">
          <div>
            <h2
              className={`font-display text-2xl font-extrabold tracking-widest ${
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
            <p className="mt-0.5 font-mono-tech text-xs text-slate-400 tabular-nums">
              LEVEL {hud.floor}/{hud.maxFloors} ({hud.levelName}) · SCORE{' '}
              {hud.score.toLocaleString()} · KILLS {hud.profile.kills}
            </p>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTab('tactical')}
              className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono-tech text-xs transition-colors ${
                tab === 'tactical'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-indigo-400/50'
              }`}
            >
              <ShieldAlert size={13} />
              <span>AI Profile</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('java')}
              className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono-tech text-xs transition-colors ${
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

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {tab === 'tactical' ? (
            <div className="space-y-4">
              {isEscaped && (
                <div className="rounded-lg border border-emerald-400/40 bg-emerald-950/40 px-4 py-2.5 font-mono-tech text-xs text-emerald-200">
                  Extraction complete! You shattered the Escape Seal and extracted safely from Level {hud.floor} before collapse.
                </div>
              )}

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
                <div className="mb-2 font-mono-tech text-[11px] uppercase tracking-wider text-amber-300">
                  Active Dungeon & Enemy Directives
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

              <div className="grid grid-cols-2 gap-3 font-mono-tech text-xs text-slate-300 tabular-nums">
                <div className="rounded-lg border border-slate-800 bg-[#100e22] p-3">
                  Corridor Narrowing Bias:{' '}
                  <strong className="text-cyan-300">
                    {Math.round(hud.adaptation.corridorBias * 100)}%
                  </strong>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#100e22] p-3">
                  Cover Monolith Density:{' '}
                  <strong className="text-violet-300">
                    {Math.round(hud.adaptation.coverDensity * 100)}%
                  </strong>
                </div>
              </div>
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
                  className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono-tech text-xs text-slate-200 hover:border-cyan-400/60"
                >
                  {copied ? (
                    <Check size={13} className="text-emerald-400" />
                  ) : (
                    <Copy size={13} />
                  )}
                  <span>{copied ? 'COPIED' : 'COPY JAVA'}</span>
                </button>
              </div>
              <pre className="max-h-72 overflow-auto rounded-lg border border-slate-800 bg-[#06050e] p-3 font-mono-tech text-[11px] leading-relaxed text-cyan-100">
                {JAVA_LIBGDX_BLUEPRINT}
              </pre>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-400/20 px-4 sm:px-6 py-3 sm:py-3.5">
          <div className="font-display text-[11px] sm:text-xs font-semibold tracking-[0.16em] text-cyan-200/90 uppercase">
            Eman Fatima &amp; Insha Khalid
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onTitle}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
            >
              <Home size={14} />
              <span>Title / Levels</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-950/80 px-3.5 py-2 text-xs font-semibold text-indigo-100 hover:border-indigo-300"
            >
              <RotateCcw size={14} />
              <span>Play Again</span>
            </button>
            {isPaused && (
              <button
                type="button"
                onClick={onResume}
                className="flex items-center gap-1.5 rounded-lg border border-cyan-300/60 bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-2 text-xs font-bold tracking-wider text-white"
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
