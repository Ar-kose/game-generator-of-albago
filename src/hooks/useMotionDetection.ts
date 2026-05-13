'use client';

import { useEffect, useRef, useState } from 'react';
import * as poseDetection from '@tensorflow-models/pose-detection';
import '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import { classifyMotion, resetHistory, type MotionResult } from '@/lib/motion-classifier';

const DETECT_INTERVAL_MS = 50; // run detection every 50ms (20fps) to save CPU

interface UseMotionDetectionReturn {
  motionResult: MotionResult;
  landmarks: any[] | null;
  isLoaded: boolean;
  loadError: string | null;
}

export function useMotionDetection(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  enabled: boolean
): UseMotionDetectionReturn {
  const [motionResult, setMotionResult] = useState<MotionResult>({
    motion: null, confidence: 0, details: '',
  });
  const [landmarks, setLandmarks] = useState<any[] | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const detectorRef = useRef<poseDetection.PoseDetector | null>(null);
  const animFrameRef = useRef<number>(0);
  const cancelledRef = useRef(false);
  const lastDetectRef = useRef(0);

  // Initialize TF.js + MoveNet detector
  useEffect(() => {
    if (!enabled) return;

    cancelledRef.current = false;
    let timeout: ReturnType<typeof setTimeout>;

    const init = async () => {
      try {
        timeout = setTimeout(() => {
          if (!cancelledRef.current) {
            setLoadError('Model yüklenemedi (zaman aşımı). Sayfayı yenileyip tekrar dene.');
          }
        }, 25000);

        const detector = await poseDetection.createDetector(
          poseDetection.SupportedModels.MoveNet,
          {
            modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
          }
        );

        clearTimeout(timeout);

        if (!cancelledRef.current) {
          detectorRef.current = detector;
          setIsLoaded(true);
          setLoadError(null);
        }
      } catch (err: any) {
        clearTimeout(timeout);
        if (!cancelledRef.current) {
          const msg = err.message || '';
          if (msg.includes('WebGL') || msg.includes('backend')) {
            setLoadError('WebGL desteklenmiyor. Tarayıcı donanım hızlandırmayı açın veya farklı tarayıcı deneyin.');
          } else {
            setLoadError(`Model yüklenemedi: ${msg}`);
          }
        }
      }
    };

    init();

    return () => {
      cancelledRef.current = true;
      clearTimeout(timeout);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      detectorRef.current = null;
      resetHistory();
    };
  }, [enabled]);

  // Detection loop
  useEffect(() => {
    if (!enabled || !detectorRef.current || !isLoaded) return;

    let running = true;

    const detect = async (timestamp: number) => {
      if (!running || cancelledRef.current) return;

      const video = videoRef.current;
      if (video && video.readyState >= 2 && detectorRef.current) {
        // Throttle detection to save CPU
        if (timestamp - lastDetectRef.current >= DETECT_INTERVAL_MS) {
          lastDetectRef.current = timestamp;
          try {
            const poses = await detectorRef.current.estimatePoses(video);
            if (poses.length > 0 && poses[0].keypoints) {
              setLandmarks(poses[0].keypoints);
              const result = classifyMotion(poses[0].keypoints);
              setMotionResult(result);
            } else {
              setLandmarks(null);
              setMotionResult({
                motion: 'USER_OUT_OF_FRAME',
                confidence: 1.0,
                details: 'Vücut algılanamadı',
              });
            }
          } catch {
            // skip frame errors
          }
        }
      }

      if (running && !cancelledRef.current) {
        animFrameRef.current = requestAnimationFrame(detect);
      }
    };

    animFrameRef.current = requestAnimationFrame(detect);

    return () => {
      running = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [enabled, isLoaded, videoRef]);

  return { motionResult, landmarks, isLoaded, loadError };
}
