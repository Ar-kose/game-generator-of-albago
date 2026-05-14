'use client';

import type { SpawnedTarget } from '@/lib/types';

interface DodgeRunOverlayProps {
  targets: SpawnedTarget[];
  lanes: number;
  phase: string;
}

export default function DodgeRunOverlay({ targets, lanes, phase }: DodgeRunOverlayProps) {
  if (phase !== 'PLAYING') return null;

  const laneWidth = 100 / lanes;

  return (
    <div className="absolute inset-0 z-15 pointer-events-none overflow-hidden">
      {/* Lane lines */}
      {Array.from({ length: lanes - 1 }).map((_, i) => (
        <div
          key={`lane-${i}`}
          className="absolute top-0 bottom-0 border-l border-dashed border-white/20"
          style={{ left: `${(i + 1) * laneWidth}%` }}
        />
      ))}

      {/* Obstacles */}
      {targets.map(t => {
        if (t.hit) {
          return (
            <div
              key={t.id}
              className="absolute"
              style={{
                left: `${t.x}%`,
                top: `${t.y}%`,
                transform: 'translate(-50%, -50%) scale(1.3)',
                opacity: 0,
                animation: 'dodge-hit 0.4s ease-out forwards',
              }}
            >
              <span className="text-4xl">💥</span>
            </div>
          );
        }

        if (t.miss) return null;

        const laneX = (t.lane || 0) * laneWidth + laneWidth / 2;
        return (
          <div
            key={t.id}
            className="absolute flex flex-col items-center"
            style={{
              left: `${laneX}%`,
              top: `${t.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <div className="bg-red-500/40 border-2 border-red-400 rounded-lg w-14 h-14 flex items-center justify-center shadow-lg"
              style={{ boxShadow: '0 0 15px rgba(255,0,0,0.4)' }}
            >
              <span className="text-2xl">🪨</span>
            </div>
            <span className="text-[10px] text-red-300 mt-0.5 font-bold">{t.label}</span>
          </div>
        );
      })}

      <style jsx>{`
        @keyframes dodge-hit {
          0% { transform: translate(-50%, -50%) scale(0.5); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(2); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
