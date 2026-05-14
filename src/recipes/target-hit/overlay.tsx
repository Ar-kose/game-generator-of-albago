'use client';

interface ActiveTarget {
  id: number;
  targetId: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  points: number;
  spawnedAtMs: number;
  hit: boolean;
  hitAtMs: number;
}

interface TargetHitOverlayProps {
  targets: ActiveTarget[];
  phase: string;
}

export default function TargetHitOverlay({ targets, phase }: TargetHitOverlayProps) {
  if (phase !== 'PLAYING') return null;

  return (
    <div className="absolute inset-0 z-15 pointer-events-none overflow-hidden">
      {targets.map(t => {
        const size = Math.max(40, Math.round(t.radius * 400));
        const glowSize = size + 20;

        if (t.hit) {
          return (
            <div
              key={t.id}
              className="absolute flex flex-col items-center"
              style={{
                left: `${t.x * 100}%`,
                top: `${t.y * 100}%`,
                transform: 'translate(-50%, -50%) scale(1.5)',
                opacity: 0,
                animation: 'target-hit-explosion 0.5s ease-out forwards',
              }}
            >
              <span className="text-4xl">💥</span>
              <span className="text-green-400 font-bold text-xs mt-1 drop-shadow-lg">
                +{t.points}
              </span>
            </div>
          );
        }

        return (
          <div
            key={t.id}
            className="absolute flex flex-col items-center"
            style={{
              left: `${t.x * 100}%`,
              top: `${t.y * 100}%`,
              transform: 'translate(-50%, -50%)',
              animation: 'target-pop-in 0.3s ease-out',
            }}
          >
            {/* Glow ring */}
            <div
              className="absolute rounded-full"
              style={{
                width: `${glowSize}px`,
                height: `${glowSize}px`,
                background: 'radial-gradient(circle, rgba(255,100,50,0.4) 0%, transparent 70%)',
                animation: 'target-glow 1s ease-in-out infinite',
              }}
            />
            {/* Target circle */}
            <div
              className="rounded-full flex items-center justify-center border-2 border-red-400 bg-red-500/20 shadow-lg"
              style={{
                width: `${size}px`,
                height: `${size}px`,
                boxShadow: '0 0 15px rgba(255,50,0,0.5)',
              }}
            >
              <span className="text-xl drop-shadow-lg">🎯</span>
            </div>
            <span className="text-[10px] mt-1 font-bold text-white/80 drop-shadow-lg">
              {t.label}
            </span>
          </div>
        );
      })}

      <style jsx>{`
        @keyframes target-pop-in {
          0% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
          70% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        }
        @keyframes target-hit-explosion {
          0% { transform: translate(-50%, -50%) scale(0.5); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(2); opacity: 0; }
        }
        @keyframes target-glow {
          0%, 100% { opacity: 0.4; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
}
