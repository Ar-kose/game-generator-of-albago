'use client';

import type { SimState } from '@/lib/game-simulator';
import type { Template, SceneCommand } from '@/lib/types';

interface ScoreDisplayProps {
  state: SimState;
  durationSec: number;
  template?: Template;
  commands?: SceneCommand[];
}

export default function ScoreDisplay({ state, durationSec, template, commands }: ScoreDisplayProps) {
  const phaseSec = Math.floor(state.phaseElapsedMs / 1000);
  const remaining = state.phase === 'PLAYING'
    ? Math.max(0, durationSec - phaseSec)
    : durationSec;

  const phaseLabel: Record<string, string> = {
    IDLE: 'Hazır',
    BODY_CHECK: 'Vücut Algılanıyor...',
    BODY_LOST: 'Kadrajdan Çıktınız!',
    COUNTDOWN: 'Geri Sayım',
    PLAYING: 'OYUNDA',
    COMPLETE: 'Tamamlandı!',
  };

  const currentCmd = template === 'SCENE_PLAY' && commands && commands.length > 0
    ? commands[state.currentCommandIndex % commands.length]
    : null;

  return (
    <div className="absolute top-2 left-2 right-2 z-20 pointer-events-none">
      {/* Status Bar */}
      <div className="flex items-center justify-between mb-2">
        <div className={`px-3 py-1 rounded-full text-xs font-bold ${
          state.phase === 'PLAYING' ? 'bg-green-600 text-white' :
          state.phase === 'COMPLETE' ? 'bg-blue-600 text-white' :
          state.phase === 'BODY_LOST' ? 'bg-red-600 text-white' :
          'bg-gray-800 text-gray-300'
        }`}>
          {phaseLabel[state.phase] || state.phase}
        </div>

        {state.phase === 'PLAYING' && (
          <div className="text-white font-mono text-sm bg-black/50 px-2 py-1 rounded">
            {remaining}s
          </div>
        )}
      </div>

      {/* SCENE_PLAY command prompt — large centered text */}
      {state.phase === 'PLAYING' && currentCmd && (
        <div className="absolute inset-0 flex items-center justify-center z-30" style={{ top: '-60px' }}>
          <div className="bg-black/70 text-white px-8 py-4 rounded-xl text-center animate-pulse">
            <p className="text-4xl font-extrabold tracking-wider">{currentCmd.prompt}</p>
          </div>
        </div>
      )}

      {/* Countdown Overlay */}
      {state.phase === 'COUNTDOWN' && (
        <div className="absolute inset-0 flex items-center justify-center z-30" style={{ top: '-60px' }}>
          <div className="text-8xl font-bold text-white animate-pulse drop-shadow-lg">
            {Math.ceil(state.countdownValue)}
          </div>
        </div>
      )}

      {/* Score */}
      {(state.phase === 'PLAYING' || state.phase === 'COMPLETE') && (
        <div className="flex items-center gap-4">
          <div className="bg-black/60 px-3 py-1.5 rounded">
            <span className="text-gray-400 text-[10px] block">SKOR</span>
            <span className="text-white font-bold text-xl">{state.score}</span>
          </div>
          <div className="bg-black/60 px-3 py-1.5 rounded">
            <span className="text-gray-400 text-[10px] block">COMBO</span>
            <span className="text-yellow-400 font-bold text-xl">x{state.combo}</span>
          </div>
          <div className="bg-black/60 px-3 py-1.5 rounded">
            <span className="text-gray-400 text-[10px] block">MAKS</span>
            <span className="text-purple-400 font-bold text-xl">x{state.maxCombo}</span>
          </div>
        </div>
      )}

      {/* Body-in-frame indicator */}
      <div className="absolute top-2 right-2">
        <div className={`w-3 h-3 rounded-full ${
          state.bodyInFrame ? 'bg-green-500' : 'bg-red-500'
        }`} />
      </div>

      {/* Last event */}
      {state.lastEvent && (
        <div className="absolute bottom-2 left-2 right-2 bg-black/70 text-white text-xs px-3 py-1.5 rounded text-center">
          {state.lastEvent}
        </div>
      )}

      {/* Complete summary */}
      {state.phase === 'COMPLETE' && state.summary && (
        <div className="absolute inset-0 flex items-center justify-center z-30 bg-black/60" style={{ top: '-60px' }}>
          <div className="bg-gray-800 p-6 rounded-xl text-center">
            <p className="text-2xl font-bold text-green-400 mb-2">Tamamlandı!</p>
            <p className="text-white text-lg">Skor: {state.score}</p>
            <p className="text-yellow-400">Maks Combo: x{state.maxCombo}</p>
            <p className="text-gray-400 text-sm mt-1">{state.summary}</p>
          </div>
        </div>
      )}
    </div>
  );
}
