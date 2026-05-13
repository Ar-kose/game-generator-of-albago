'use client';

import { useEffect, useRef, useState } from 'react';

interface MotionOverlayProps {
  landmarks: any[] | null;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

// MoveNet COCO 17 keypoint skeleton connections
const CONNECTIONS = [
  [5, 6],   // shoulders
  [5, 7], [7, 9],   // left arm
  [6, 8], [8, 10],  // right arm
  [5, 11], [6, 12], // torso
  [11, 12], // hips
  [11, 13], [13, 15], // left leg
  [12, 14], [14, 16], // right leg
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

    if (!landmarks || landmarks.length < 17) return;

    // TF.js MoveNet keypoints are in pixel coords (videoWidth x videoHeight).
    // We need to scale them to canvas size.
    // Assuming video is 640x480 (standard webcam).
    const videoW = 640;
    const videoH = 480;
    const sx = size.w / videoW;
    const sy = size.h / videoH;
    const scale = Math.min(sx, sy);
    const ox = (size.w - videoW * scale) / 2;
    const oy = (size.h - videoH * scale) / 2;

    ctx.strokeStyle = 'rgba(0, 255, 100, 0.7)';
    ctx.lineWidth = Math.max(2, size.w / 300);

    for (const [i, j] of CONNECTIONS) {
      const a = landmarks[i];
      const b = landmarks[j];
      if (a && b && a.score > 0.3 && b.score > 0.3) {
        ctx.beginPath();
        // Mirror x to match video scale-x-[-1]
        ctx.moveTo((videoW - a.x) * scale + ox, a.y * scale + oy);
        ctx.lineTo((videoW - b.x) * scale + ox, b.y * scale + oy);
        ctx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(0, 255, 100, 0.9)';
    const dotRadius = Math.max(3, size.w / 180);
    for (const lm of landmarks) {
      if (lm && lm.score > 0.3) {
        ctx.beginPath();
        ctx.arc((videoW - lm.x) * scale + ox, lm.y * scale + oy, dotRadius, 0, 2 * Math.PI);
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
