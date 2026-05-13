'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Pose, type Results } from '@mediapipe/pose';
import { classifyMotion, resetHistory, type MotionResult } from '@/lib/motion-classifier';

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

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    const initPose = async () => {
      try {
        const pose = new Pose({
          locateFile: (file: string) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
        });

        pose.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        pose.onResults((results: Results) => {
          if (cancelled) return;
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

        await pose.initialize();
        if (!cancelled) {
          setIsLoaded(true);
          setLoadError(null);
        }
      } catch (err: any) {
        if (!cancelled) {
          setLoadError(`MediaPipe yüklenemedi: ${err.message}`);
        }
      }
    };

    initPose();

    return () => {
      cancelled = true;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (poseRef.current) {
        poseRef.current.close();
        poseRef.current = null;
      }
      resetHistory();
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !poseRef.current || !isLoaded) return;

    let running = true;

    const processFrame = async () => {
      if (!running) return;
      const video = videoRef.current;
      if (video && video.readyState >= 2 && poseRef.current) {
        try {
          await poseRef.current.send({ image: video });
        } catch {
          // ignore frame errors
        }
      }
      if (running) {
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
