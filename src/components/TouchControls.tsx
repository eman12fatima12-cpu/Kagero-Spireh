import React, { useRef, useState } from 'react';
import {
  Flame,
  KeyRound,
  ShieldPlus,
  Sparkles,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';

interface TouchControlsProps {
  cooldowns: {
    melee: number;
    fire: number;
    ranged: number;
    dash: number;
    tempest: number;
    aegis: number;
  };
  spirit: number;
  nearSeal: boolean;
  sealBroken: boolean;
  onMove: (vx: number, vz: number) => void;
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

const MAX_RADIUS = 40;

export const TouchControls: React.FC<TouchControlsProps> = ({
  cooldowns,
  spirit,
  nearSeal,
  sealBroken,
  onMove,
  onTriggerSkill,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy, active: true });
    onMove(dx / MAX_RADIUS, dy / MAX_RADIUS);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-4 sm:px-6 sm:pb-6">
      {/* Left Virtual Analog Joystick */}
      <div
        ref={padRef}
        role="application"
        aria-label="Movement joystick"
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (activePointerId.current !== null) return;
          activePointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          e.preventDefault();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          e.preventDefault();
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          resetStick();
        }}
        style={{ touchAction: 'none' }}
        className="pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full border border-cyan-400/45 bg-[#0a0818]/85 shadow-[0_0_24px_rgba(34,211,238,0.2)]"
      >
        <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-cyan-300/25" />
        <div
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
          className={`pointer-events-none h-11 w-11 rounded-full border transition-colors ${
            knob.active
              ? 'border-cyan-200 bg-cyan-400/45 shadow-[0_0_16px_rgba(34,211,238,0.65)]'
              : 'border-cyan-400/65 bg-cyan-500/25'
          }`}
        />
        <span className="pointer-events-none absolute -bottom-4 font-mono-tech text-[9px] tracking-widest text-cyan-200/75">
          MOVE
        </span>
      </div>

      {/* Right Ergonomic Combat Cluster */}
      <div
        style={{ touchAction: 'none' }}
        className="pointer-events-auto flex flex-col items-end gap-2"
      >
        {nearSeal && !sealBroken && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onTriggerSkill('interact');
            }}
            className="flex items-center gap-1.5 rounded-full border border-emerald-400/80 bg-[#07291e]/95 px-3.5 py-2 font-mono-tech text-[11px] font-bold tracking-wider text-emerald-200 shadow-lg active:scale-95"
          >
            <KeyRound size={14} />
            <span>SHATTER SEAL</span>
          </button>
        )}

        <div className="grid grid-cols-3 gap-2 items-center justify-items-center">
          <TouchActionBtn
            label="TEMPEST"
            cooldown={cooldowns.tempest}
            lowSpirit={spirit < 32}
            accent="border-amber-400/65 text-amber-200 bg-[#1e1508]/92"
            icon={<Zap size={17} />}
            onFire={() => onTriggerSkill('tempest')}
          />
          <TouchActionBtn
            label="FIRE"
            cooldown={cooldowns.fire}
            lowSpirit={spirit < 28}
            accent="border-orange-400/65 text-orange-200 bg-[#1c0f0b]/92"
            icon={<Flame size={17} />}
            onFire={() => onTriggerSkill('fire')}
          />
          <TouchActionBtn
            label="KUNAI"
            cooldown={cooldowns.ranged}
            lowSpirit={spirit < 14}
            accent="border-violet-400/65 text-violet-200 bg-[#150d26]/92"
            icon={<Sparkles size={17} />}
            onFire={() => onTriggerSkill('ranged')}
          />
          <TouchActionBtn
            label="AEGIS"
            cooldown={cooldowns.aegis}
            lowSpirit={spirit < 36}
            accent="border-emerald-400/65 text-emerald-200 bg-[#072118]/92"
            icon={<ShieldPlus size={17} />}
            onFire={() => onTriggerSkill('aegis')}
          />
          <TouchActionBtn
            label="DASH"
            cooldown={cooldowns.dash}
            lowSpirit={false}
            accent="border-sky-400/65 text-sky-200 bg-[#0b1726]/92"
            icon={<Wind size={17} />}
            onFire={() => onTriggerSkill('dash')}
          />
          <TouchActionBtn
            label="SLASH"
            cooldown={cooldowns.melee}
            lowSpirit={false}
            accent="border-cyan-300/85 text-cyan-100 bg-[#0c2330]/94"
            icon={<Swords size={22} />}
            large
            onFire={() => onTriggerSkill('melee')}
          />
        </div>
      </div>
    </div>
  );
};

interface TouchActionBtnProps {
  label: string;
  cooldown: number;
  lowSpirit: boolean;
  accent: string;
  icon: React.ReactNode;
  large?: boolean;
  onFire: () => void;
}

const TouchActionBtn: React.FC<TouchActionBtnProps> = ({
  label,
  cooldown,
  lowSpirit,
  accent,
  icon,
  large,
  onFire,
}) => (
  <button
    type="button"
    onPointerDown={(e) => {
      e.preventDefault();
      e.stopPropagation();
      onFire();
    }}
    className={`relative flex flex-col items-center justify-center overflow-hidden rounded-full border shadow-lg transition-opacity active:scale-90 ${
      large ? 'h-16 w-16' : 'h-14 w-14'
    } ${accent} ${lowSpirit ? 'opacity-55' : ''}`}
  >
    {cooldown > 0 && (
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/70"
        style={{ height: `${Math.round(cooldown * 100)}%` }}
      />
    )}
    <span className="relative z-10">{icon}</span>
    <span className="relative z-10 mt-0.5 font-mono-tech text-[9px] font-bold tracking-wider">
      {label}
    </span>
  </button>
);
