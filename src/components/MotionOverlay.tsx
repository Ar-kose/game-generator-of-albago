'use client';

import { useEffect, useRef, useState } from 'react';

interface MotionOverlayProps {
  landmarks: any[] | null;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const CONNECTIONS = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [12, 14], [14, 16],
  [23, 25], [25, 27], [24, 26], [26, 28],
];

export default function MotionOverlay({ landmarks, containerRef }: MotionOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 640, h: 480 });

  // Track container size
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setSize({ w: rect.width, h: rect.height });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  // Draw skeleton
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = size.w;
    canvas.height = size.h;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, size.w, size.h);

    if (!landmarks) return;

    // Mirror the x-coordinates to match video scale-x-[-1]
    ctx.strokeStyle = 'rgba(0, 255, 100, 0.7)';
    ctx.lineWidth = Math.max(2, size.w / 300);
    for (const [i, j] of CONNECTIONS) {
      if (landmarks[i] && landmarks[j]) {
        ctx.beginPath();
        ctx.moveTo((1 - landmarks[i].x) * size.w, landmarks[i].y * size.h);
        ctx.lineTo((1 - landmarks[j].x) * size.w, landmarks[j].y * size.h);
        ctx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(0, 255, 100, 0.9)';
    const dotRadius = Math.max(3, size.w / 180);
    for (const lm of landmarks) {
      if (lm) {
        ctx.beginPath();
        ctx.arc((1 - lm.x) * size.w, lm.y * size.h, dotRadius, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }, [landmarks, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size.w}
      height={size.h}
      className="absolute inset-0 z-10 pointer-events-none"
      style={{ width: size.w, height: size.h }}
    />
  );
}
