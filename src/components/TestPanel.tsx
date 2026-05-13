'use client';

import { useRef, useEffect, useCallback } from 'react';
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

const MAX_DELTA_MS = 100; // cap delta to prevent huge jumps

export default function TestPanel({ pkg, testActive, simState, onStartTest, onStopTest, onTick }: TestPanelProps) {
  const { stream, error: camError, startCamera, stopCamera, videoRef } = useCamera();
  const { motionResult, landmarks, isLoaded, loadError } = useMotionDetection(videoRef, testActive);

  // Container ref for sizing the overlay
  const containerRef = useRef<HTMLDivElement>(null);

  // Use refs to avoid restarting the tick loop on every motion change
  const lastTickRef = useRef<number>(0);
  const motionRef = useRef<MotionResult>(motionResult);
  const onTickRef = useRef(onTick);
  const simStateRef = useRef(simState);

  motionRef.current = motionResult;
  onTickRef.current = onTick;
  simStateRef.current = simState;

  // Reset tick timer when test starts
  useEffect(() => {
    if (testActive) {
      lastTickRef.current = 0;
    }
  }, [testActive]);

  // Game tick loop — only runs when testActive AND MediaPipe is loaded
  useEffect(() => {
    if (!testActive || !isLoaded) return;

    let running = true;
    let frameId: number;

    const loop = (timestamp: number) => {
      if (!running) return;

      let delta: number;
      if (lastTickRef.current === 0) {
        delta = 16; // first frame: assume 60fps
      } else {
        delta = timestamp - lastTickRef.current;
      }

      if (delta <= 0) delta = 16;
      if (delta > MAX_DELTA_MS) delta = MAX_DELTA_MS;

      lastTickRef.current = timestamp;
      onTickRef.current(motionRef.current, delta);
      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(frameId);
      lastTickRef.current = 0;
    };
  }, [testActive, isLoaded]);

  const handleStart = async () => {
    const ok = await startCamera();
    if (ok) {
      onStartTest();
    }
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

      <div ref={containerRef} className="flex-1 relative bg-black overflow-hidden">
        {/* Video element — always visible when test is active */}
        <video
          ref={videoRef as React.Ref<HTMLVideoElement>}
          className={`absolute top-0 left-0 w-full h-full object-cover scale-x-[-1] ${testActive ? 'opacity-100' : 'opacity-0'}`}
          playsInline
          muted
        />

        {/* Skeleton overlay (only when MediaPipe loaded) */}
        {testActive && isLoaded && (
          <MotionOverlay
            landmarks={landmarks}
            containerRef={containerRef}
          />
        )}

        {/* Score HUD (only when MediaPipe loaded) */}
        {testActive && isLoaded && (
          <ScoreDisplay
            state={simState}
            durationSec={pkg?.game.durationSec || 60}
          />
        )}

        {/* SCENE_PLAY command prompt — full screen center */}
        {testActive && isLoaded && simState.phase === 'PLAYING' && pkg?.game.template === 'SCENE_PLAY' && pkg?.rules.commands && (() => {
          const cmds = pkg.rules.commands;
          const cmd = cmds[simState.currentCommandIndex % cmds.length];
          return cmd ? (
            <div className="absolute inset-0 z-25 flex items-center justify-center pointer-events-none">
              <div className="bg-yellow-400 text-black px-10 py-5 rounded-2xl text-center shadow-2xl animate-pulse">
                <p className="text-5xl font-extrabold tracking-widest uppercase">{cmd.prompt}</p>
              </div>
            </div>
          ) : null;
        })()}

        {/* Waiting for MediaPipe overlay */}
        {testActive && !isLoaded && !loadError && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 bg-black/60 text-white text-sm px-4 py-2 rounded-full">
            Kamera hazır, hareket algılama başlatılıyor...
          </div>
        )}

        {/* Corner status badge */}
        {testActive && !isLoaded && !loadError && (
          <div className="absolute top-3 left-3 z-20 bg-black/70 text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-2">
            <div className="animate-spin h-3 w-3 border-2 border-blue-500 border-t-transparent rounded-full" />
            <span>MediaPipe yükleniyor...</span>
          </div>
        )}

        {/* Error overlay */}
        {testActive && loadError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 p-6">
            <p className="text-red-400 text-sm text-center mb-2">MediaPipe yüklenemedi</p>
            <p className="text-gray-400 text-xs text-center mb-4">{loadError}</p>
            <button
              onClick={handleStop}
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm rounded"
            >
              Testi Kapat
            </button>
          </div>
        )}

        {/* Camera not streaming warning */}
        {testActive && !stream && !isLoaded && !loadError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80">
            <div className="text-center p-6">
              <p className="text-red-400 text-sm mb-2">📷 Kamera başlatılamadı</p>
              <p className="text-gray-400 text-xs mb-4">Kamera izni verdiğinden emin ol ve sayfayı yenileyip tekrar dene.</p>
              <button onClick={handleStop} className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm rounded">Kapat</button>
            </div>
          </div>
        )}

        {/* Camera error */}
        {testActive && camError && (
          <div className="absolute bottom-12 left-3 z-20 bg-red-900/80 text-red-300 text-xs px-3 py-1.5 rounded">
            {camError}
          </div>
        )}

        {/* Idle state */}
        {!testActive && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="text-center text-gray-400">
              <p className="text-4xl mb-3">📷</p>
              <p className="text-sm">Test başlatmak için önce bir paket üretin</p>
              <p className="text-xs text-gray-500 mt-1">ve ardından "Testi Başlat" butonuna tıklayın</p>
            </div>
          </div>
        )}
      </div>

      {/* Motion indicator bar */}
      <div className="p-2 bg-gray-800 border-t border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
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
            {!isLoaded && testActive && !loadError && (
              <span className="text-yellow-400 text-[10px]">model indiriliyor...</span>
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
        {motionResult.details && testActive && isLoaded && (
          <p className="text-gray-500 text-[10px] mt-1">{motionResult.details}</p>
        )}
      </div>
    </div>
  );
}
