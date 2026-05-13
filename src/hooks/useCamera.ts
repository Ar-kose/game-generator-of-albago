'use client';

import { useState, useRef, useCallback } from 'react';

interface UseCameraReturn {
  stream: MediaStream | null;
  error: string | null;
  startCamera: () => Promise<boolean>;
  stopCamera: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

export function useCamera(): UseCameraReturn {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = useCallback(async (): Promise<boolean> => {
    try {
      setError(null);
      const s = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = s;
      setStream(s);

      if (videoRef.current) {
        videoRef.current.srcObject = s;
        await videoRef.current.play();
      }
      return true;
    } catch (err: any) {
      const msg = err.name === 'NotAllowedError'
        ? 'Kamera izni reddedildi. Tarayıcı ayarlarından kameraya izin ver.'
        : err.name === 'NotFoundError'
        ? 'Kamera bulunamadı. Bilgisayarına kamera takılı olduğundan emin ol.'
        : `Kamera hatası: ${err.message}`;
      setError(msg);
      return false;
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  return { stream, error, startCamera, stopCamera, videoRef };
}
