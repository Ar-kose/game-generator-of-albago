'use client';

import { useRef, useEffect } from 'react';
import { useCamera } from '@/hooks/useCamera';
import { useMotionDetection } from '@/hooks/useMotionDetection';
import MotionOverlay from './MotionOverlay';
import ScoreDisplay from './ScoreDisplay';
import type { AlbaGoGamePackage } from '@/lib/types';
import type { SimState } from '@/lib/game-simulator';
import type { MotionResult } from '@/lib/motion-classifier';

interface TestPanelProps {
  pkg: AlbaGoGamePackage | null;
  testActive: boolean;
  simState: SimState;
  onStartTest: () => void;
  onStopTest: () => void;
  onTick: (motionResult: MotionResult, deltaMs: number) => void;
}

export default function TestPanel({ pkg, testActive, simState, onStartTest, onStopTest, onTick }: TestPanelProps) {
  const { stream, error: camError, startCamera, stopCamera, videoRef } = useCamera();
  const { motionResult, landmarks, isLoaded, loadError } = useMotionDetection(videoRef, testActive);
  const lastTickRef = useRef<number>(0);

  // Game tick loop
  useEffect(() => {
    if (!testActive) return;

    let running = true;
    let frameId: number;

    const loop = (timestamp: number) => {
      if (!running) return;
      const delta = lastTickRef.current ? timestamp - lastTickRef.current : 33;
      lastTickRef.current = timestamp;
      onTick(motionResult, delta);
      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(frameId);
    };
  }, [testActive, motionResult, onTick]);

  const handleStart = async () => {
    await startCamera();
    onStartTest();
  };

  const handleStop = () => {
    stopCamera();
    onStopTest();
  };

  const motionLabel: Record<string, string> = {
    SQUAT: 'Squat',
    JUMPING_JACK: 'Jumping Jack',
    JUMP_ROPE: 'İp Atlama',
    PLANK_HOLD: 'Plank',
    LEFT_HAND_HIT: 'Sol Vuruş',
    RIGHT_HAND_HIT: 'Sağ Vuruş',
    BAD_FORM: 'Kötü Form',
    USER_OUT_OF_FRAME: 'Çerçeve Dışı',
  };

  return (
    <div className="flex flex-col h-full bg-gray-900">
      <div className="p-3 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Canlı Test</h2>
        {pkg && (
          <span className="text-xs text-gray-400">{pkg.game.template}</span>
        )}
      </div>

      <div className="flex-1 relative bg-black overflow-hidden">
        {/* Video element (hidden, used by MediaPipe) */}
        <video
          ref={videoRef as React.Ref<HTMLVideoElement>}
          className="absolute top-0 left-0 w-full h-full object-contain"
          playsInline
          muted
        />

        {/* Camera feed with skeleton overlay */}
        {testActive && (
          <div className="absolute inset-0 flex items-center justify-center">
            {!isLoaded && !loadError && (
              <div className="text-gray-400 text-sm">
                <div className="animate-spin h-6 w-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2" />
                MediaPipe yükleniyor...
              </div>
            )}
            {loadError && (
              <div className="text-red-400 text-sm text-center p-4">{loadError}</div>
            )}
            {isLoaded && (
              <>
                <MotionOverlay
                  landmarks={landmarks}
                  width={640}
                  height={480}
                />
                <ScoreDisplay state={simState} durationSec={pkg?.game.durationSec || 60} />
              </>
            )}
          </div>
        )}

        {!testActive && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-gray-500">
              <p className="text-4xl mb-3">📷</p>
              <p className="text-sm">Test başlatmak için önce bir paket üretin</p>
              <p className="text-xs text-gray-600 mt-1">ve sohbet panelindeki butona tıklayın</p>
            </div>
          </div>
        )}
      </div>

      {/* Motion indicator */}
      <div className="p-2 bg-gray-800 border-t border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] text-gray-400">Algılanan:</span>
            <span className={`ml-1 text-xs font-bold ${
              motionResult.motion ? 'text-green-400' : 'text-gray-500'
            }`}>
              {motionResult.motion ? motionLabel[motionResult.motion] || motionResult.motion : 'Yok'}
            </span>
            {motionResult.confidence > 0 && (
              <span className="text-[10px] text-gray-500 ml-1">
                (%{Math.round(motionResult.confidence * 100)})
              </span>
            )}
          </div>

          <div className="flex gap-2">
            {!testActive ? (
              <button
                onClick={handleStart}
                disabled={!pkg}
                className={`px-3 py-1 text-xs font-bold rounded transition-colors ${
                  pkg
                    ? 'bg-green-600 hover:bg-green-500 text-white cursor-pointer'
                    : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                }`}
              >
                Testi Başlat
              </button>
            ) : (
              <button
                onClick={handleStop}
                className="px-3 py-1 text-xs font-bold rounded bg-red-600 hover:bg-red-500 text-white transition-colors"
              >
                Durdur
              </button>
            )}
          </div>
        </div>

        {camError && (
          <p className="text-red-400 text-[10px] mt-1">{camError}</p>
        )}
        {motionResult.details && testActive && (
          <p className="text-gray-500 text-[10px] mt-1">{motionResult.details}</p>
        )}
      </div>
    </div>
  );
}
