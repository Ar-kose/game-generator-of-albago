'use client';

interface HoldChallengeOverlayProps {
  hold: { poseType: string; targetHoldSec: number } | undefined;
  holdPhase: string;
  holdTimer: number;
  phase: string;
}

export default function HoldChallengeOverlay({
  hold,
  holdPhase,
  holdTimer,
  phase,
}: HoldChallengeOverlayProps) {
  if (phase !== 'PLAYING' || !hold) return null;

  const targetMs = hold.targetHoldSec * 1000;
  const progress = Math.min(holdTimer / targetMs, 1);
  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference * (1 - progress);

  const isHolding = holdPhase === 'HOLDING';
  const isBroken = holdPhase === 'BROKEN';
  const isNotStarted = holdPhase === 'NOT_STARTED';

  const ringColor = isHolding ? '#22c55e' : isBroken ? '#ef4444' : '#6b7280';
  const bgRingColor = isHolding ? '#166534' : isBroken ? '#7f1d1d' : '#374151';

  const timerDisplay = `${(holdTimer / 1000).toFixed(1)}s / ${hold.targetHoldSec}s`;
  const poseDisplay =
    hold.poseType === 'PLANK' ? 'Plank'
    : hold.poseType === 'BALANCE' ? 'Denge'
    : hold.poseType === 'CUSTOM' ? 'Durus'
    : hold.poseType;

  let encouragement = 'Pozisyona gec!';
  if (isHolding) {
    const pct = Math.round(progress * 100);
    if (pct < 25) encouragement = 'Harika! Devam et!';
    else if (pct < 50) encouragement = 'Iyi gidiyorsun!';
    else if (pct < 75) encouragement = 'Neredeyse yari yoldasin!';
    else if (pct < 90) encouragement = 'Cok az kaldi!';
    else encouragement = 'Son bir gayret!';
  } else if (isBroken) {
    encouragement = 'Pozisyon kaybedildi!';
  }

  return (
    <div className="absolute inset-0 z-15 pointer-events-none flex flex-col items-center justify-center">
      <style jsx>{`
        @keyframes hold-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
      `}</style>

      {/* Pose name badge */}
      <div className="mb-4 px-6 py-2 rounded-full bg-black/50 backdrop-blur-sm border border-white/20 text-white font-bold text-lg tracking-wider">
        {poseDisplay}
      </div>

      {/* Circular progress ring */}
      <div className="relative w-40 h-40 mb-4">
        <svg className="w-full h-full" viewBox="0 0 120 120">
          {/* Background ring */}
          <circle
            cx="60" cy="60" r="54"
            fill="none"
            stroke={bgRingColor}
            strokeWidth="8"
          />
          {/* Progress ring */}
          <circle
            cx="60" cy="60" r="54"
            fill="none"
            stroke={ringColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 60 60)"
            style={{ transition: 'stroke-dashoffset 0.3s ease, stroke 0.3s ease' }}
          />
        </svg>
        {/* Timer text in center */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-2xl font-bold drop-shadow-lg ${
            isBroken ? 'text-red-400' : 'text-white'
          }`}>
            {timerDisplay}
          </span>
        </div>
      </div>

      {/* Encouragement text */}
      <div
        className={`px-6 py-2 rounded-xl text-center font-bold text-lg backdrop-blur-sm ${
          isHolding
            ? 'bg-green-500/20 border border-green-400/40 text-green-300'
            : isBroken
              ? 'bg-red-500/20 border border-red-400/40 text-red-300'
              : 'bg-gray-500/20 border border-gray-400/40 text-gray-300'
        }`}
        style={{
          animation: isHolding ? 'hold-pulse 2s ease-in-out infinite' : undefined,
        }}
      >
        {encouragement}
      </div>
    </div>
  );
}
