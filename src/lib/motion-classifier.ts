import type { Motion } from './types';

// MoveNet (COCO 17) keypoint indices
const KP = {
  NOSE: 0, LEFT_EYE: 1, RIGHT_EYE: 2,
  LEFT_EAR: 3, RIGHT_EAR: 4,
  LEFT_SHOULDER: 5, RIGHT_SHOULDER: 6,
  LEFT_ELBOW: 7, RIGHT_ELBOW: 8,
  LEFT_WRIST: 9, RIGHT_WRIST: 10,
  LEFT_HIP: 11, RIGHT_HIP: 12,
  LEFT_KNEE: 13, RIGHT_KNEE: 14,
  LEFT_ANKLE: 15, RIGHT_ANKLE: 16,
};

export interface MotionResult {
  motion: Motion | null;
  confidence: number;
  details: string;
}

interface Keypoint {
  x: number;
  y: number;
  score?: number;
}

const HISTORY_SIZE = 5;
const detectionHistory: MotionResult[] = [];

function kp(kps: Keypoint[], idx: number): Keypoint | null {
  if (!kps[idx] || (kps[idx].score || 0) < 0.3) return null;
  return kps[idx];
}

function angle(a: Keypoint, b: Keypoint, c: Keypoint): number {
  const ab = Math.atan2(b.y - a.y, b.x - a.x);
  const bc = Math.atan2(c.y - b.y, c.x - b.x);
  let ang = Math.abs(ab - bc) * (180 / Math.PI);
  if (ang > 180) ang = 360 - ang;
  return ang;
}

export function classifyMotion(kps: Keypoint[] | null): MotionResult {
  if (!kps || kps.length < 17) {
    return { motion: 'USER_OUT_OF_FRAME', confidence: 1.0, details: 'Vücut algılanamadı' };
  }

  const ls = kp(kps, KP.LEFT_SHOULDER);
  const rs = kp(kps, KP.RIGHT_SHOULDER);
  const le = kp(kps, KP.LEFT_ELBOW);
  const re = kp(kps, KP.RIGHT_ELBOW);
  const lw = kp(kps, KP.LEFT_WRIST);
  const rw = kp(kps, KP.RIGHT_WRIST);
  const lh = kp(kps, KP.LEFT_HIP);
  const rh = kp(kps, KP.RIGHT_HIP);
  const lk = kp(kps, KP.LEFT_KNEE);
  const rk = kp(kps, KP.RIGHT_KNEE);
  const la = kp(kps, KP.LEFT_ANKLE);
  const ra = kp(kps, KP.RIGHT_ANKLE);

  if (!ls || !rs || !lh || !rh) {
    return { motion: 'USER_OUT_OF_FRAME', confidence: 0.8, details: 'Kritik nokta algılanamadı' };
  }

  const hipY = (lh.y + rh.y) / 2;
  const shoulderY = (ls.y + rs.y) / 2;
  const ankleY = la && ra ? (la.y + ra.y) / 2 : null;
  const bodyH = ankleY ? Math.abs(shoulderY - ankleY) : Math.abs(shoulderY - hipY) * 2;
  if (bodyH < 20) return { motion: 'USER_OUT_OF_FRAME', confidence: 0.7, details: 'Çok yakın/uzak' };

  // SQUAT
  if (lk && rk && hipY > (lk.y + rk.y) / 2 - bodyH * 0.15) {
    const lAng = la ? angle(lh, lk, la) : null;
    const rAng = ra ? angle(rh, rk, ra) : null;
    const avg = (lAng || rAng || 0);
    if (avg < 105) {
      const r: MotionResult = { motion: 'SQUAT', confidence: 0.85, details: `Squat (${avg.toFixed(0)}°)` };
      updateHistory(r);
      return getStable();
    }
  }

  // PLANK
  if (lw && rw) {
    const wsy = Math.abs((lw.y + rw.y) / 2 - shoulderY);
    const hsy = Math.abs(hipY - shoulderY);
    if (wsy < bodyH * 0.2 && hsy < bodyH * 0.2) {
      const r: MotionResult = { motion: 'PLANK_HOLD', confidence: 0.8, details: 'Plank' };
      updateHistory(r);
      return getStable();
    }
  }

  // JUMPING_JACK
  if (lw && rw && la && ra) {
    const wUp = lw.y < shoulderY && rw.y < shoulderY ? 1 : (lw.y < shoulderY || rw.y < shoulderY ? 0.5 : 0);
    const hipW = Math.abs(lh.x - rh.x);
    const ankW = Math.abs(la.x - ra.x);
    const lWide = ankW > hipW * 1.5 ? 1 : (ankW > hipW * 1.2 ? 0.5 : 0);
    const jj = wUp * 0.5 + lWide * 0.5;
    if (jj > 0.6) {
      const r: MotionResult = { motion: 'JUMPING_JACK', confidence: jj, details: 'Jumping Jack' };
      updateHistory(r);
      return getStable();
    }
  }

  // LEFT_HAND_HIT
  if (lw && le && ls && lw.x < ls.x - bodyH * 0.08 && angle(ls, le, lw) > 140) {
    const r: MotionResult = { motion: 'LEFT_HAND_HIT', confidence: 0.8, details: 'Sol vuruş' };
    updateHistory(r);
    return getStable();
  }

  // RIGHT_HAND_HIT
  if (rw && re && rs && rw.x > rs.x + bodyH * 0.08 && angle(rs, re, rw) > 140) {
    const r: MotionResult = { motion: 'RIGHT_HAND_HIT', confidence: 0.8, details: 'Sağ vuruş' };
    updateHistory(r);
    return getStable();
  }

  // JUMP_ROPE
  if (la && ra && lw && rw) {
    if (Math.abs(la.y - ra.y) < bodyH * 0.06 && Math.abs(lw.y - rw.y) < bodyH * 0.25) {
      const r: MotionResult = { motion: 'JUMP_ROPE', confidence: 0.55, details: 'İp atlama' };
      updateHistory(r);
      return getStable();
    }
  }

  // BAD_FORM
  if (Math.abs(ls.y - rs.y) / bodyH > 0.3) {
    const r: MotionResult = { motion: 'BAD_FORM', confidence: 0.7, details: 'Asimetrik duruş' };
    updateHistory(r);
    return getStable();
  }

  return { motion: null, confidence: 0, details: 'Ayakta' };
}

function updateHistory(r: MotionResult) {
  detectionHistory.push(r);
  if (detectionHistory.length > HISTORY_SIZE) detectionHistory.shift();
}

function getStable(): MotionResult {
  if (detectionHistory.length < 2) return detectionHistory[detectionHistory.length - 1];
  const counts: Record<string, number> = {};
  for (const r of detectionHistory) {
    const k = r.motion || 'none';
    counts[k] = (counts[k] || 0) + 1;
  }
  let mk = '', mc = 0;
  for (const [k, c] of Object.entries(counts)) {
    if (c > mc) { mk = k; mc = c; }
  }
  return {
    motion: mk === 'none' ? null : (mk as Motion),
    confidence: mc / detectionHistory.length,
    details: detectionHistory[detectionHistory.length - 1].details,
  };
}

export function resetHistory() {
  detectionHistory.length = 0;
}
