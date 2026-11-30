import React, { useEffect, useRef } from 'react';
import { EnemyRadarDot, GridPoint } from '../game/types';

interface MiniRadarProps {
  gridSample: string[];
  width: number;
  height: number;
  playerGrid: GridPoint;
  portalGrid: GridPoint;
  sealGrid: GridPoint | null;
  sealBroken: boolean;
  portalUnlocked: boolean;
  escapeActive: boolean;
  enemyDots: EnemyRadarDot[];
}

export const MiniRadar: React.FC<MiniRadarProps> = ({
  gridSample,
  width,
  height,
  playerGrid,
  portalGrid,
  sealGrid,
  sealBroken,
  portalUnlocked,
  escapeActive,
  enemyDots,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || gridSample.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cell = 4;
    canvas.width = width * cell;
    canvas.height = height * cell;

    ctx.fillStyle = '#080613';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let z = 0; z < gridSample.length; z++) {
      const row = gridSample[z];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '#') continue;
        if (ch === 'C') {
          ctx.fillStyle = '#a855f7';
        } else if (ch === 'W') {
          ctx.fillStyle = '#0e4d64';
        } else if (ch === '+') {
          ctx.fillStyle = '#25294a';
        } else {
          ctx.fillStyle = '#1b1f3b';
        }
        ctx.fillRect(x * cell, z * cell, cell, cell);
      }
    }

    // Escape Seal Shrine ('S')
    if (sealGrid && !sealBroken) {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(
        sealGrid.x * cell - 1,
        sealGrid.z * cell - 1,
        cell + 2,
        cell + 2,
      );
    }

    // Portal / Escape Extraction Gate
    ctx.fillStyle = escapeActive
      ? '#34d399'
      : portalUnlocked
        ? '#38bdf8'
        : '#f43f5e';
    ctx.fillRect(
      portalGrid.x * cell - 1,
      portalGrid.z * cell - 1,
      cell + 2,
      cell + 2,
    );

    // Enemies
    for (const en of enemyDots) {
      if (en.isBoss) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(en.x * cell - 1, en.z * cell - 1, cell + 2, cell + 2);
      } else {
        ctx.fillStyle =
          en.state === 'ATTACK'
            ? '#fb7185'
            : en.state === 'CHASE'
              ? '#f97316'
              : en.state === 'COVER' || en.state === 'FLEE'
                ? '#c084fc'
                : '#94a3b8';
        ctx.fillRect(en.x * cell, en.z * cell, cell, cell);
      }
    }

    // Player
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(
      playerGrid.x * cell - 1,
      playerGrid.z * cell - 1,
      cell + 2,
      cell + 2,
    );
  }, [
    gridSample,
    width,
    height,
    playerGrid,
    portalGrid,
    sealGrid,
    sealBroken,
    portalUnlocked,
    escapeActive,
    enemyDots,
  ]);

  return (
    <div className="rounded-xl border border-indigo-400/30 bg-[#090816]/94 p-1.5 shadow-[0_8px_24px_rgba(6,5,14,0.72)]">
      <canvas
        ref={canvasRef}
        className="block h-[84px] w-[84px] rounded-md border border-slate-800/80 sm:h-[116px] sm:w-[116px]"
        style={{ imageRendering: 'pixelated' }}
      />
      <div className="mt-1 flex items-center justify-between px-0.5 text-[9px] sm:text-[10px] font-mono-tech font-semibold text-slate-300/85">
        <span>{sealBroken ? 'ESCAPE' : 'SEAL [S]'}</span>
        <span
          className={
            escapeActive
              ? 'text-emerald-300'
              : portalUnlocked
                ? 'text-cyan-300'
                : 'text-rose-400'
          }
        >
          {escapeActive ? 'EXTRACT!' : portalUnlocked ? 'GATE OPEN' : 'SEALED'}
        </span>
      </div>
    </div>
  );
};
