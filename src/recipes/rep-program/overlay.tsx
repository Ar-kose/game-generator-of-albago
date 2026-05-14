'use client';

import type { FitStep } from '@/lib/types';

interface FitChallengeOverlayProps {
  steps: FitStep[] | undefined;
  currentStepIndex: number;
  phaseElapsedMs: number;
  phase: string;
  lastEvent: string;
}

const MOTION_LABEL: Record<string, string> = {
  SQUAT: 'Squat',
  JUMPING_JACK: 'Jumping Jack',
  JUMP_ROPE: 'İp Atlama',
  PLANK_HOLD: 'Plank',
  LEFT_HAND_HIT: 'Sol Vuruş',
  RIGHT_HAND_HIT: 'Sağ Vuruş',
  STAND: 'Dinlenme',
};

export default function FitChallengeOverlay({
  steps, currentStepIndex, phaseElapsedMs, phase, lastEvent,
}: FitChallengeOverlayProps) {
  if (phase !== 'PLAYING' && phase !== 'COMPLETE') return null;
  if (!steps || steps.length === 0) return null;

  const currentStep = currentStepIndex < steps.length ? steps[currentStepIndex] : null;

  return (
    <div className="absolute inset-0 z-15 pointer-events-none flex flex-col">
      {/* Top: exercise list */}
      <div className="absolute top-4 left-4 right-4">
        <div className="flex gap-1.5 flex-wrap">
          {steps.map((step, i) => {
            const isCurrent = i === currentStepIndex;
            const isDone = i < currentStepIndex || phase === 'COMPLETE';
            return (
              <div
                key={i}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
                  isCurrent
                    ? 'bg-green-500 text-white border-green-400 scale-110'
                    : isDone
                    ? 'bg-gray-600/60 text-gray-400 border-gray-500 line-through'
                    : 'bg-gray-800/60 text-gray-500 border-gray-600'
                }`}
              >
                {step.title}
              </div>
            );
          })}
        </div>
      </div>

      {/* Center: current exercise */}
      {currentStep && phase === 'PLAYING' && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-black/70 rounded-2xl p-6 text-center backdrop-blur-sm">
            <p className="text-gray-400 text-xs mb-1">
              {currentStepIndex + 1}/{steps.length}
            </p>
            <p className="text-3xl font-extrabold text-white mb-2">
              {currentStep.title}
            </p>
            <p className="text-sm text-blue-300 mb-3">
              {MOTION_LABEL[currentStep.motion] || currentStep.motion}
              {currentStep.targetReps > 0 && ` • Hedef: ${currentStep.targetReps} tekrar`}
            </p>
            {/* Progress bar */}
            <div className="w-48 h-2 bg-gray-700 rounded-full overflow-hidden mx-auto">
              <div
                className="h-full bg-green-500 rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, (phaseElapsedMs / (currentStep.durationSec * 1000)) * 100)}%`,
                }}
              />
            </div>
            <p className="text-gray-400 text-xs mt-2">
              {Math.max(0, currentStep.durationSec - Math.floor(phaseElapsedMs / 1000))}s kaldı
            </p>
          </div>
        </div>
      )}

      {/* Bottom: event */}
      {lastEvent && (
        <div className="absolute bottom-12 left-4 right-4">
          <div className="bg-black/60 text-white text-xs px-3 py-1.5 rounded-full text-center">
            {lastEvent}
          </div>
        </div>
      )}

      {/* Complete summary */}
      {phase === 'COMPLETE' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60">
          <div className="bg-gray-800 p-6 rounded-xl text-center">
            <p className="text-2xl font-bold text-green-400 mb-2">Tamamlandı!</p>
            <p className="text-gray-300 text-sm">Tüm egzersizler bitti.</p>
          </div>
        </div>
      )}
    </div>
  );
}
