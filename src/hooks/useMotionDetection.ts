'use client';

import { useEffect, useRef, useState } from 'react';
import { Pose, type Results } from '@mediapipe/pose';
import { classifyMotion, resetHistory, type MotionResult } from '@/lib/motion-classifier';

const INIT_TIMEOUT_MS = 20000;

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
  const poseRef = useRef<any>(null);
  const animFrameRef = useRef<number>(0);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    cancelledRef.current = false;
    let initTimeout: ReturnType<typeof setTimeout>;

    const initPose = async () => {
      try {
        const pose = new Pose({
          locateFile: (file: string) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
        });

        poseRef.current = pose;

        pose.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        pose.onResults((results: Results) => {
          if (cancelledRef.current) return;
          const lm = results.poseLandmarks;
          if (lm && lm.length >= 25) {
            setLandmarks(lm);
            const result = classifyMotion(lm as any);
            setMotionResult(result);
          } else {
            setLandmarks(null);
            setMotionResult({
              motion: 'USER_OUT_OF_FRAME',
              confidence: 1.0,
              details: 'Vücut algılanamadı',
            });
          }
        });

        // Timeout: if init takes too long, show error
        initTimeout = setTimeout(() => {
          if (!cancelledRef.current && !isLoaded) {
            setLoadError('MediaPipe modeli yüklenemedi (zaman aşımı). İnternet bağlantını kontrol edip sayfayı yenile.');
          }
        }, INIT_TIMEOUT_MS);

        await pose.initialize();

        clearTimeout(initTimeout);

        if (!cancelledRef.current) {
          setIsLoaded(true);
          setLoadError(null);
        }
      } catch (err: any) {
        clearTimeout(initTimeout);
        if (!cancelledRef.current) {
          const msg = err.message || 'Bilinmeyen hata';
          if (msg.includes('NetworkError') || msg.includes('Failed to fetch')) {
            setLoadError('MediaPipe model dosyaları indirilemedi. İnternet bağlantını kontrol et ve sayfayı yenile.');
          } else {
            setLoadError(`MediaPipe yüklenemedi: ${msg}`);
          }
        }
      }
    };

    initPose();

    return () => {
      cancelledRef.current = true;
      clearTimeout(initTimeout);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (poseRef.current) {
        try { poseRef.current.close(); } catch {}
        poseRef.current = null;
      }
      resetHistory();
    };
  }, [enabled]);

  // Frame processing loop
  useEffect(() => {
    if (!enabled || !poseRef.current || !isLoaded) return;

    let running = true;

    const processFrame = async () => {
      if (!running || cancelledRef.current) return;
      const video = videoRef.current;
      if (video && video.readyState >= 2 && poseRef.current) {
        try {
          await poseRef.current.send({ image: video });
        } catch {
          // ignore per-frame errors
        }
      }
      if (running && !cancelledRef.current) {
        animFrameRef.current = requestAnimationFrame(processFrame);
      }
    };

    processFrame();

    return () => {
      running = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [enabled, isLoaded, videoRef]);

  return { motionResult, landmarks, isLoaded, loadError };
}
