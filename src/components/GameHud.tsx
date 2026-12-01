import React, { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Crown,
  Flame,
  Gamepad2,
  Gem,
  KeyRound,
  Pause,
  RotateCcw,
  RotateCw,
  Shield,
  ShieldPlus,
  Snowflake,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ActiveStatusEffect,
  CAMERA_MODES,
  DamagePopup,
  HudSnapshot,
  StatusEffectType,
} from '../game/types';
import { MiniRadar } from './MiniRadar';
import { DownloadGameButton, FullscreenButton } from './PWAInstallButton';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  touchEnabled: boolean;
  onToggleMute: () => void;
  onToggleTouch: () => void;
  onPause: () => void;
  onCycleCamera: () => void;
  onAdjustZoom: (delta: number) => void;
  onRotateOrbit: (deltaRad: number) => void;
  onResetCamera: () => void;
  onTriggerSkill: (
    skill:
      | 'melee'
      | 'fire'
      | 'ranged'
      | 'dash'
      | 'tempest'
      | 'aegis'
      | 'interact',
  ) => void;
}

const POPUP_COLORS: Record<DamagePopup['kind'], string> = {
  crit: 'text-amber-300 text-sm sm:text-base font-extrabold drop-shadow-[0_2px_8px_rgba(245,158,11,0.75)]',
  hit: 'text-white text-xs sm:text-sm font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.88)]',
  resist: 'text-slate-300 text-[11px] font-semibold drop-shadow-[0_2px_6px_rgba(0,0,0,0.88)]',
  heal: 'text-emerald-300 text-xs sm:text-sm font-bold drop-shadow-[0_2px_8px_rgba(16,185,129,0.7)]',
  relic: 'text-yellow-200 text-xs sm:text-sm font-extrabold drop-shadow-[0_2px_10px_rgba(250,204,21,0.78)]',
  hurt: 'text-rose-400 text-xs sm:text-sm font-extrabold drop-shadow-[0_2px_8px_rgba(244,63,94,0.8)]',
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  touchEnabled,
  onToggleMute,
  onToggleTouch,
  onPause,
  onCycleCamera,
  onAdjustZoom,
  onRotateOrbit,
  onResetCamera,
  onTriggerSkill,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const spPct = Math.max(0, Math.min(100, (hud.spirit / hud.maxSpirit) * 100));
  const bossPct = hud.boss
    ? Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100))
    : 0;
  const targetPct = hud.targetEnemy
    ? Math.max(
        0,
        Math.min(100, (hud.targetEnemy.hp / hud.targetEnemy.maxHp) * 100),
      )
    : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Screen-Projected Floating Combat Numbers & Loot Callouts */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {hud.damagePopups.map((p) => (
          <div
            key={p.id}
            className={`animate-damage-popup absolute font-mono-tech tabular-nums whitespace-nowrap ${POPUP_COLORS[p.kind]}`}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          >
            {p.text}
          </div>
        ))}
      </div>

      <div>
        {/* Top Perimeter Clusters */}
        <div className="flex items-start justify-between gap-2 sm:gap-4">
          {/* Top-Left: Hero Status & Level Name */}
          <div className="pointer-events-auto flex min-w-[204px] sm:min-w-[272px] flex-col gap-1.5 sm:gap-2 rounded-xl border border-cyan-400/30 bg-[#090816]/94 px-3 py-2 sm:px-3.5 sm:py-2.5 shadow-[0_8px_28px_rgba(6,5,14,0.72)]">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="truncate max-w-[92px] sm:max-w-[130px] font-display text-[11px] sm:text-xs font-extrabold tracking-wider text-white">
                    {hud.playerName}
                  </span>
                  <span className="font-mono-tech text-[11px] sm:text-xs font-bold tracking-wider text-cyan-300 tabular-nums">
                    LV {hud.floor}/{hud.maxFloors}
                  </span>
                </div>
                <div className="truncate text-[10px] sm:text-[11px] font-medium text-slate-300">
                  {hud.levelName}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <DownloadGameButton iconOnly />
                <FullscreenButton compact />
                <button
                  type="button"
                  onClick={onToggleTouch}
                  aria-label={
                    touchEnabled
                      ? 'Disable touch controls'
                      : 'Enable touch controls'
                  }
                  title="Toggle Touch Controls"
                  className={`rounded-lg border p-1.5 transition-colors ${
                    touchEnabled
                      ? 'border-cyan-400/75 bg-cyan-500/25 text-cyan-200'
                      : 'border-slate-700/80 bg-[#0d0b1d] text-slate-400 hover:border-cyan-400/60 hover:text-cyan-200'
                  }`}
                >
                  <Gamepad2 size={14} />
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  className="rounded-lg border border-slate-700/80 bg-[#0d0b1d] p-1.5 text-slate-300 transition-colors hover:border-cyan-400/60 hover:text-cyan-200"
                >
                  {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                </button>
                <button
                  type="button"
                  onClick={onPause}
                  aria-label="Pause game"
                  className="rounded-lg border border-slate-700/80 bg-[#0d0b1d] p-1.5 text-slate-300 transition-colors hover:border-cyan-400/60 hover:text-cyan-200"
                >
                  <Pause size={14} />
                </button>
              </div>
            </div>

            {/* HP Bar */}
            <div>
              <div className="mb-0.5 flex justify-between text-[10px] sm:text-[11px] font-mono-tech tabular-nums">
                <span className="font-semibold text-rose-300">VITALITY</span>
                <span className="text-slate-100">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-sm border border-rose-500/20 bg-slate-950/90 p-0.5">
                <div
                  className="h-full rounded-xs bg-gradient-to-r from-rose-600 via-rose-500 to-rose-400 transition-[width] duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>

            {/* Spirit Bar */}
            <div>
              <div className="mb-0.5 flex justify-between text-[10px] sm:text-[11px] font-mono-tech tabular-nums">
                <span className="font-semibold text-cyan-300">SPIRIT</span>
                <span className="text-slate-100">
                  {hud.spirit}/{hud.maxSpirit}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-sm border border-cyan-500/20 bg-slate-950/90 p-0.5">
                <div
                  className="h-full rounded-xs bg-gradient-to-r from-cyan-500 via-sky-400 to-violet-400 transition-[width] duration-100"
                  style={{ width: `${spPct}%` }}
                />
              </div>
            </div>

            {/* Score, Relic ATK Bonus, Aegis & Combo */}
            <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] sm:text-[11px] font-mono-tech tabular-nums text-slate-200">
              <span>SCORE {hud.score.toLocaleString()}</span>
              <div className="flex items-center gap-2">
                {hud.aegisActive && (
                  <span className="inline-flex items-center gap-0.5 font-bold text-emerald-300">
                    <ShieldPlus size={11} />
                    AEGIS SHIELD
                  </span>
                )}
                {hud.powerBonusPct > 0 && (
                  <span className="inline-flex items-center gap-0.5 font-bold text-amber-300">
                    <Gem size={11} />+{hud.powerBonusPct}%
                  </span>
                )}
                {hud.comboCount > 1 && (
                  <span className="font-bold text-cyan-300">
                    {hud.comboCount}x CHAIN
                  </span>
                )}
              </div>
            </div>

            {/* Camera Angle, 360 Rotate & Zoom Controls */}
            <div className="flex items-center justify-between gap-1.5 border-t border-indigo-400/15 pt-1.5 text-[10px] font-mono-tech">
              <button
                type="button"
                onClick={onCycleCamera}
                title="Switch Camera Angle [C] · Drag Screen to Rotate 360°"
                className="flex items-center gap-1 rounded-md border border-cyan-400/45 bg-[#100d24] px-2 py-0.5 text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/15 whitespace-nowrap"
              >
                <Camera size={11} />
                <span>
                  {CAMERA_MODES.find((c) => c.id === hud.cameraMode)?.short ??
                    '360°'}
                </span>
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onRotateOrbit(-0.48)}
                  aria-label="Rotate camera left"
                  title="Rotate Left [Z] or Drag Screen"
                  className="rounded-md border border-slate-700 bg-[#100d24] p-1 text-slate-300 hover:border-cyan-400/60 hover:text-cyan-200"
                >
                  <RotateCcw size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => onRotateOrbit(0.48)}
                  aria-label="Rotate camera right"
                  title="Rotate Right [X] or Drag Screen"
                  className="rounded-md border border-slate-700 bg-[#100d24] p-1 text-slate-300 hover:border-cyan-400/60 hover:text-cyan-200"
                >
                  <RotateCw size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustZoom(-0.1)}
                  aria-label="Zoom in"
                  title="Zoom In"
                  className="rounded-md border border-slate-700 bg-[#100d24] p-1 text-slate-300 hover:border-cyan-400/60 hover:text-cyan-200"
                >
                  <ZoomIn size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustZoom(0.1)}
                  aria-label="Zoom out"
                  title="Zoom Out"
                  className="rounded-md border border-slate-700 bg-[#100d24] p-1 text-slate-300 hover:border-cyan-400/60 hover:text-cyan-200"
                >
                  <ZoomOut size={11} />
                </button>
                <button
                  type="button"
                  onClick={onResetCamera}
                  aria-label="Reset camera view"
                  title="Reset 360° Camera View"
                  className="rounded-md border border-slate-700 bg-[#100d24] px-1.5 py-0.5 text-[9px] font-bold text-slate-300 hover:border-cyan-400/60 hover:text-cyan-200"
                >
                  RST
                </button>
              </div>
            </div>

            {hud.playerStatuses.length > 0 && (
              <StatusEffectsStrip statuses={hud.playerStatuses} />
            )}
          </div>

          {/* Top-Center: Boss Warden Health Bar + Target Enemy + Escape Timer + Tactical Banner (Desktop) */}
          <div className="mx-auto hidden md:flex w-full max-w-md flex-col items-center gap-2">
            {hud.boss && (
              <div className="w-full rounded-xl border border-amber-400/55 bg-[#140814]/94 px-4 py-2.5 shadow-2xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Crown size={14} className="text-amber-300 shrink-0" />
                    <span className="font-display text-xs font-extrabold tracking-widest text-amber-200">
                      {hud.boss.name}
                    </span>
                    <span className="text-[11px] text-slate-300">
                      · {hud.boss.title}
                    </span>
                    {hud.boss.enraged && (
                      <span className="font-mono-tech text-[10px] font-bold text-rose-400">
                        · ENRAGED
                      </span>
                    )}
                  </div>
                  <span className="font-mono-tech text-[11px] font-bold text-rose-200 tabular-nums">
                    {hud.boss.hp}/{hud.boss.maxHp}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-sm border border-amber-400/25 bg-slate-950 p-0.5">
                  <div
                    className={`h-full rounded-xs transition-[width] duration-150 ${
                      hud.boss.enraged
                        ? 'bg-gradient-to-r from-rose-600 via-orange-500 to-amber-300'
                        : 'bg-gradient-to-r from-rose-600 to-amber-400'
                    }`}
                    style={{ width: `${bossPct}%` }}
                  />
                </div>
                {hud.boss.statuses.length > 0 && (
                  <div className="mt-1.5">
                    <StatusEffectsStrip statuses={hud.boss.statuses} />
                  </div>
                )}
              </div>
            )}

            {hud.targetEnemy && (
              <div className="w-full max-w-xs rounded-xl border border-rose-400/40 bg-[#12091a]/94 px-3.5 py-2 shadow-xl">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tech tabular-nums">
                  <span className="font-bold tracking-wider text-rose-200 uppercase">
                    {hud.targetEnemy.name}
                  </span>
                  <span className="text-slate-200">
                    {hud.targetEnemy.hp}/{hud.targetEnemy.maxHp}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-slate-950 p-0.5">
                  <div
                    className="h-full rounded-xs bg-gradient-to-r from-rose-600 to-rose-400 transition-[width] duration-150"
                    style={{ width: `${targetPct}%` }}
                  />
                </div>
                {hud.targetEnemy.statuses.length > 0 && (
                  <div className="mt-1.5">
                    <StatusEffectsStrip statuses={hud.targetEnemy.statuses} />
                  </div>
                )}
              </div>
            )}

            {hud.escapeActive && hud.escapeTimeLeft !== null && (
              <div className="rounded-xl border border-emerald-400/70 bg-[#071f17]/95 px-5 py-2 text-center shadow-[0_0_24px_rgba(16,185,129,0.28)]">
                <div className="font-mono-tech text-[10px] uppercase tracking-widest text-emerald-300">
                  Escape Extraction Active
                </div>
                <div className="mt-0.5 font-mono-tech text-lg font-bold text-white tabular-nums">
                  {hud.escapeTimeLeft.toFixed(1)}s to Reach Extraction Gate
                </div>
              </div>
            )}

            {hud.bannerText && (
              <div className="max-w-xl rounded-xl border border-amber-400/45 bg-[#130d24]/94 px-4 py-2 text-center shadow-lg">
                <div className="text-xs font-semibold tracking-wide text-slate-100">
                  {hud.bannerText}
                </div>
              </div>
            )}
          </div>

          {/* Top-Right: MiniRadar & Objective */}
          <div className="flex flex-col items-end gap-1.5 sm:gap-2">
            <MiniRadar
              gridSample={hud.gridSample}
              width={hud.mapWidth}
              height={hud.mapHeight}
              playerGrid={hud.playerGrid}
              portalGrid={hud.portalGrid}
              sealGrid={hud.sealGrid}
              sealBroken={hud.sealBroken}
              portalUnlocked={hud.portalUnlocked}
              escapeActive={hud.escapeActive}
              enemyDots={hud.enemyDots}
            />
            <div className="rounded-lg border border-indigo-400/30 bg-[#090816]/94 px-2.5 py-1 sm:px-3 sm:py-1.5 text-right text-[9px] sm:text-[10px] font-mono-tech tabular-nums text-slate-200 shadow-lg">
              {hud.escapeActive ? (
                <span className="text-emerald-300 font-semibold">
                  SPRINT TO EXTRACTION GATE
                </span>
              ) : hud.portalUnlocked ? (
                <span className="text-cyan-300 font-semibold">
                  GATE OPEN · LV {Math.min(hud.maxFloors, hud.floor + 1)}
                </span>
              ) : (
                <div className="space-y-0.5">
                  <div>
                    FOES:{' '}
                    <strong className="text-rose-300">{hud.enemiesAlive}</strong>
                  </div>
                  {!hud.sealBroken && (
                    <div className="text-emerald-300">
                      SEAL [S] TO ESCAPE
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Stacked Boss Bar / Target Enemy / Countdown / Banner */}
        {(hud.boss || hud.targetEnemy || hud.escapeActive || hud.bannerText) && (
          <div className="mt-1.5 flex md:hidden flex-col items-center gap-1.5">
            {hud.boss && (
              <div className="w-full max-w-xs rounded-lg border border-amber-400/50 bg-[#140814]/94 px-3 py-1.5 shadow-lg">
                <div className="flex items-center justify-between text-[10px] font-display font-bold text-amber-200 tabular-nums">
                  <span className="flex items-center gap-1">
                    <Crown size={11} />
                    {hud.boss.name}
                    {hud.boss.enraged ? ' · ENRAGED' : ''}
                  </span>
                  <span>
                    {hud.boss.hp}/{hud.boss.maxHp}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-slate-950">
                  <div
                    className="h-full bg-gradient-to-r from-rose-600 to-amber-400"
                    style={{ width: `${bossPct}%` }}
                  />
                </div>
                {hud.boss.statuses.length > 0 && (
                  <div className="mt-1.5">
                    <StatusEffectsStrip statuses={hud.boss.statuses} />
                  </div>
                )}
              </div>
            )}

            {hud.targetEnemy && (
              <div className="w-full max-w-xs rounded-lg border border-rose-400/35 bg-[#12091a]/94 px-3 py-1 shadow-lg">
                <div className="flex items-center justify-between text-[9px] font-mono-tech tabular-nums text-rose-200">
                  <span className="font-bold uppercase">
                    {hud.targetEnemy.name}
                  </span>
                  <span>
                    {hud.targetEnemy.hp}/{hud.targetEnemy.maxHp}
                  </span>
                </div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-sm bg-slate-950">
                  <div
                    className="h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-[width] duration-150"
                    style={{ width: `${targetPct}%` }}
                  />
                </div>
                {hud.targetEnemy.statuses.length > 0 && (
                  <div className="mt-1">
                    <StatusEffectsStrip statuses={hud.targetEnemy.statuses} />
                  </div>
                )}
              </div>
            )}

            {hud.escapeActive && hud.escapeTimeLeft !== null && (
              <div className="rounded-lg border border-emerald-400/60 bg-[#071f17]/95 px-3 py-1 text-center shadow-lg">
                <span className="font-mono-tech text-xs font-bold text-emerald-200 tabular-nums">
                  ESCAPE: {hud.escapeTimeLeft.toFixed(1)}s LEFT
                </span>
              </div>
            )}

            {hud.bannerText && (
              <div className="max-w-xs rounded-lg border border-amber-400/40 bg-[#130d24]/94 px-3 py-1 text-center shadow-lg">
                <div className="text-[10px] font-semibold tracking-wide text-slate-100">
                  {hud.bannerText}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Escape Seal Prompt (Desktop) */}
      {!touchEnabled && hud.nearSeal && !hud.sealBroken && (
        <div className="pointer-events-auto mx-auto mb-2">
          <button
            type="button"
            onClick={() => onTriggerSkill('interact')}
            className="flex items-center gap-2 rounded-xl border border-emerald-400/75 bg-[#082219]/95 px-4 py-2 font-mono-tech text-xs font-bold tracking-wider text-emerald-200 shadow-lg hover:bg-emerald-900/90 whitespace-nowrap"
          >
            <KeyRound size={15} />
            <span>PRESS [F] OR CLICK TO SHATTER ESCAPE SEAL</span>
          </button>
        </div>
      )}

      {/* Bottom-Center Collapsible Action & AI Adaptation Dock */}
      {!touchEnabled && (
        <div className="pointer-events-none flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="pointer-events-auto mb-1 flex items-center gap-1 rounded-t-lg border border-b-0 border-indigo-400/30 bg-[#0b091a]/94 px-3 py-0.5 text-[10px] font-mono-tech tracking-wider text-slate-300 hover:text-cyan-200"
          >
            {dockCollapsed ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            <span>{dockCollapsed ? 'SHOW HUD (H)' : 'HIDE HUD (H)'}</span>
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-4 rounded-xl border border-indigo-400/30 bg-[#090816]/94 px-4 py-2.5 shadow-2xl">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <SkillButton
                  label="SLASH"
                  hotkey="LMB/J"
                  cooldown={hud.cooldowns.melee}
                  spiritCost={0}
                  currentSpirit={hud.spirit}
                  accent="border-cyan-400/55 text-cyan-200"
                  icon={<Swords size={15} />}
                  onClick={() => onTriggerSkill('melee')}
                />
                <SkillButton
                  label="FIRE WAVE"
                  hotkey="RMB/K"
                  cooldown={hud.cooldowns.fire}
                  spiritCost={28}
                  currentSpirit={hud.spirit}
                  accent="border-orange-400/55 text-orange-200"
                  icon={<Flame size={15} />}
                  onClick={() => onTriggerSkill('fire')}
                />
                <SkillButton
                  label="KUNAI"
                  hotkey="E/L"
                  cooldown={hud.cooldowns.ranged}
                  spiritCost={14}
                  currentSpirit={hud.spirit}
                  accent="border-violet-400/55 text-violet-200"
                  icon={<Sparkles size={15} />}
                  onClick={() => onTriggerSkill('ranged')}
                />
                <SkillButton
                  label="TEMPEST"
                  hotkey="Q"
                  cooldown={hud.cooldowns.tempest}
                  spiritCost={32}
                  currentSpirit={hud.spirit}
                  accent="border-amber-400/60 text-amber-200"
                  icon={<Zap size={15} />}
                  onClick={() => onTriggerSkill('tempest')}
                />
                <SkillButton
                  label="AEGIS"
                  hotkey="R"
                  cooldown={hud.cooldowns.aegis}
                  spiritCost={36}
                  currentSpirit={hud.spirit}
                  accent="border-emerald-400/60 text-emerald-200"
                  icon={<ShieldPlus size={15} />}
                  onClick={() => onTriggerSkill('aegis')}
                />
                <SkillButton
                  label="SHUNPO"
                  hotkey="SPACE"
                  cooldown={hud.cooldowns.dash}
                  spiritCost={0}
                  currentSpirit={hud.spirit}
                  accent="border-sky-400/55 text-sky-200"
                  icon={<Wind size={15} />}
                  onClick={() => onTriggerSkill('dash')}
                />
              </div>

              <div className="hidden h-9 w-px bg-indigo-400/20 sm:block" />

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-[11px] font-mono-tech text-slate-300">
                  <Shield size={14} className="text-amber-300" />
                  <span>AI ADAPT</span>
                </div>
                <AdaptMiniBar
                  label="BLADE"
                  ratio={hud.profile.meleeRatio}
                  resist={hud.adaptation.meleeResistance}
                  barColor="bg-cyan-400"
                />
                <AdaptMiniBar
                  label="FIRE"
                  ratio={hud.profile.fireRatio}
                  resist={hud.adaptation.fireResistance}
                  barColor="bg-orange-400"
                />
                <AdaptMiniBar
                  label="RANGED"
                  ratio={hud.profile.rangedRatio}
                  resist={hud.adaptation.rangedResistance}
                  barColor="bg-violet-400"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface SkillButtonProps {
  label: string;
  hotkey: string;
  cooldown: number;
  spiritCost: number;
  currentSpirit: number;
  accent: string;
  icon: React.ReactNode;
  onClick: () => void;
}

const SkillButton: React.FC<SkillButtonProps> = ({
  label,
  hotkey,
  cooldown,
  spiritCost,
  currentSpirit,
  accent,
  icon,
  onClick,
}) => {
  const lackingSpirit = spiritCost > 0 && currentSpirit < spiritCost;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex items-center gap-2 overflow-hidden rounded-lg border bg-[#131029] px-2.5 py-1.5 text-left transition-all hover:bg-[#191536] active:scale-95 whitespace-nowrap shrink-0 ${accent} ${
        lackingSpirit ? 'opacity-60' : ''
      }`}
    >
      {cooldown > 0 && (
        <div
          className="absolute inset-x-0 bottom-0 bg-black/70"
          style={{ height: `${cooldown * 100}%` }}
        />
      )}
      <span className="relative z-10">{icon}</span>
      <span className="relative z-10 leading-tight">
        <span className="block text-[10px] font-bold tracking-wider">
          {label}
        </span>
        <span className="block font-mono-tech text-[9px] text-slate-400 tabular-nums">
          {hotkey}
          {spiritCost > 0 ? ` · ${spiritCost}SP` : ''}
        </span>
      </span>
    </button>
  );
};

const AdaptMiniBar: React.FC<{
  label: string;
  ratio: number;
  resist: number;
  barColor: string;
}> = ({ label, ratio, resist, barColor }) => (
  <div className="w-16 font-mono-tech tabular-nums">
    <div className="flex justify-between text-[9px] text-slate-300">
      <span>{label}</span>
      <span>{Math.round(ratio * 100)}%</span>
    </div>
    <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-sm bg-slate-900">
      <div
        className={`h-full ${barColor}`}
        style={{ width: `${Math.round(ratio * 100)}%` }}
      />
    </div>
    <div className="mt-0.5 text-[9px] text-amber-300/90">
      RES {Math.round(resist * 100)}%
    </div>
  </div>
);

const STATUS_META: Record<
  StatusEffectType,
  { label: string; text: string; bar: string; border: string; bg: string }
> = {
  burn: {
    label: 'BURN',
    text: 'text-orange-300',
    bar: 'bg-gradient-to-r from-orange-600 to-amber-400',
    border: 'border-orange-400/50',
    bg: 'bg-orange-950/60',
  },
  freeze: {
    label: 'FREEZE',
    text: 'text-sky-300',
    bar: 'bg-gradient-to-r from-cyan-500 to-sky-300',
    border: 'border-sky-400/50',
    bg: 'bg-sky-950/60',
  },
  stun: {
    label: 'STUN',
    text: 'text-amber-200',
    bar: 'bg-gradient-to-r from-amber-500 to-yellow-300',
    border: 'border-amber-400/60',
    bg: 'bg-amber-950/60',
  },
};

const StatusEffectsStrip: React.FC<{ statuses: ActiveStatusEffect[] }> = ({
  statuses,
}) => (
  <div className="flex flex-wrap gap-1.5 pt-0.5">
    {statuses.map((st) => {
      const meta = STATUS_META[st.type];
      const pct = Math.max(
        4,
        Math.min(100, (st.remaining / Math.max(0.1, st.duration)) * 100),
      );
      return (
        <div
          key={st.type}
          className={`min-w-[74px] flex-1 rounded-md border px-1.5 py-1 font-mono-tech tabular-nums ${meta.border} ${meta.bg}`}
        >
          <div className="flex items-center justify-between gap-1 text-[9px] font-bold">
            <span className={`inline-flex items-center gap-0.5 ${meta.text}`}>
              {st.type === 'burn' && <Flame size={10} />}
              {st.type === 'freeze' && <Snowflake size={10} />}
              {st.type === 'stun' && <Zap size={10} />}
              <span>{meta.label}</span>
            </span>
            <span className="text-slate-100">{st.remaining.toFixed(1)}s</span>
          </div>
          <div className="mt-0.5 h-1 w-full overflow-hidden rounded-sm bg-slate-950/90">
            <div
              className={`h-full transition-[width] duration-100 linear ${meta.bar}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      );
    })}
  </div>
);
