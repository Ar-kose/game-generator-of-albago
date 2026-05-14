'use client';

import type { SpawnedTarget } from '@/lib/types';

interface FruitSlashOverlayProps {
  targets: SpawnedTarget[];
  phase: string;
}

const FRUIT_EMOJI: Record<string, string> = {
  fruit: '🍎', elma: '🍎', apple: '🍎', muz: '🍌', banana: '🍌',
  portakal: '🍊', orange: '🍊', karpuz: '🍉', watermelon: '🍉',
  kiraz: '🍒', cherry: '🍒', üzüm: '🍇', grape: '🍇',
};

const BONUS_EMOJI: Record<string, string> = {
  bonus: '⭐', yıldız: '⭐', star: '⭐', altın: '🪙', coin: '🪙', elmas: '💎', diamond: '💎',
};

function getEmoji(target: SpawnedTarget): string {
  if (target.role === 'BONUS_TARGET') {
    const key = target.key.toLowerCase();
    for (const [k, v] of Object.entries(BONUS_EMOJI)) {
      if (key.includes(k)) return v;
    }
    return '⭐';
  }
  const key = target.key.toLowerCase();
  for (const [k, v] of Object.entries(FRUIT_EMOJI)) {
    if (key.includes(k)) return v;
  }
  return '🎯';
}

export default function FruitSlashOverlay({ targets, phase }: FruitSlashOverlayProps) {
  if (phase !== 'PLAYING') return null;

  return (
    <div className="absolute inset-0 z-15 pointer-events-none overflow-hidden">
      {targets.map(t => {
        const emoji = getEmoji(t);
        const isBonus = t.role === 'BONUS_TARGET';

        if (t.hit) {
          return (
            <div
              key={t.id}
              className="absolute flex flex-col items-center"
              style={{
                left: `${t.x}%`, top: `${t.y}%`,
                transform: 'translate(-50%, -50%) scale(1.5)',
                opacity: 0,
                animation: 'fruit-hit 0.5s ease-out forwards',
              }}
            >
              <span className="text-4xl">💥</span>
              <span className="text-green-400 font-bold text-xs mt-1 drop-shadow-lg">+10</span>
            </div>
          );
        }

        return (
          <div
            key={t.id}
            className={`absolute flex flex-col items-center ${isBonus ? 'animate-pulse' : ''}`}
            style={{
              left: `${t.x}%`, top: `${t.y}%`,
              transform: 'translate(-50%, -50%)',
              animation: t.spawnedAtMs > 0 ? 'fruit-pop-in 0.3s ease-out' : undefined,
            }}
          >
            {isBonus && (
              <div className="absolute rounded-full" style={{
                width: '70px', height: '70px',
                background: 'radial-gradient(circle, rgba(255,215,0,0.4) 0%, transparent 70%)',
                animation: 'bonus-glow 1s ease-in-out infinite',
              }} />
            )}
            <div className={`rounded-full flex items-center justify-center shadow-lg ${
              isBonus
                ? 'bg-yellow-500/30 border-2 border-yellow-400 w-16 h-16'
                : 'bg-white/15 border-2 border-white/30 w-16 h-16'
            }`} style={{
              boxShadow: isBonus ? '0 0 20px rgba(255,215,0,0.5)' : '0 0 10px rgba(255,255,255,0.2)',
            }}>
              <span className="text-3xl drop-shadow-lg">{emoji}</span>
            </div>
            <span className={`text-[10px] mt-1 font-bold drop-shadow-lg ${
              isBonus ? 'text-yellow-300' : 'text-white/80'
            }`}>{t.label}</span>
          </div>
        );
      })}

      <style jsx>{`
        @keyframes fruit-pop-in {
          0% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
          70% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        }
        @keyframes fruit-hit {
          0% { transform: translate(-50%, -50%) scale(0.5); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(2); opacity: 0; }
        }
        @keyframes bonus-glow {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.3); }
        }
      `}</style>
    </div>
  );
}
