import type { Motion } from './types';

// MediaPipe Pose landmark indices
const LANDMARKS = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  NOSE: 0,
};

interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

export interface MotionResult {
  motion: Motion | null;
  confidence: number;
  details: string;
}

// History buffer for stabilizing detection
const HISTORY_SIZE = 5;
const detectionHistory: MotionResult[] = [];

function getLandmark(lm: Landmark[], idx: number): Landmark | null {
  if (!lm[idx] || lm[idx].visibility < 0.5) return null;
  return lm[idx];
}

function angleBetween(a: Landmark, b: Landmark, c: Landmark): number {
  const ab = Math.atan2(b.y - a.y, b.x - a.x);
  const bc = Math.atan2(c.y - b.y, c.x - b.x);
  let angle = Math.abs(ab - bc) * (180 / Math.PI);
  if (angle > 180) angle = 360 - angle;
  return angle;
}

export function classifyMotion(landmarks: Landmark[] | null): MotionResult {
  if (!landmarks || landmarks.length < 25) {
    return { motion: 'USER_OUT_OF_FRAME', confidence: 1.0, details: 'Vücut algılanamadı' };
  }

  const leftHip = getLandmark(landmarks, LANDMARKS.LEFT_HIP);
  const rightHip = getLandmark(landmarks, LANDMARKS.RIGHT_HIP);
  const leftKnee = getLandmark(landmarks, LANDMARKS.LEFT_KNEE);
  const rightKnee = getLandmark(landmarks, LANDMARKS.RIGHT_KNEE);
  const leftAnkle = getLandmark(landmarks, LANDMARKS.LEFT_ANKLE);
  const rightAnkle = getLandmark(landmarks, LANDMARKS.RIGHT_ANKLE);
  const leftShoulder = getLandmark(landmarks, LANDMARKS.LEFT_SHOULDER);
  const rightShoulder = getLandmark(landmarks, LANDMARKS.RIGHT_SHOULDER);
  const leftWrist = getLandmark(landmarks, LANDMARKS.LEFT_WRIST);
  const rightWrist = getLandmark(landmarks, LANDMARKS.RIGHT_WRIST);
  const leftElbow = getLandmark(landmarks, LANDMARKS.LEFT_ELBOW);
  const rightElbow = getLandmark(landmarks, LANDMARKS.RIGHT_ELBOW);

  if (!leftHip || !rightHip || !leftKnee || !rightKnee || !leftShoulder || !rightShoulder) {
    return { motion: 'USER_OUT_OF_FRAME', confidence: 0.8, details: 'Kritik landmark eksik' };
  }

  const hipY = (leftHip.y + rightHip.y) / 2;
  const kneeY = (leftKnee.y + rightKnee.y) / 2;
  const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
  const ankleY = leftAnkle && rightAnkle ? (leftAnkle.y + rightAnkle.y) / 2 : null;
  const bodyHeight = ankleY ? Math.abs(shoulderY - ankleY) : Math.abs(shoulderY - kneeY);

  // ---- SQUAT Detection ----
  const hipToKnee = Math.abs(hipY - kneeY);
  const hipDropRatio = hipY / kneeY;

  if (hipDropRatio > 0.85 && hipToKnee < bodyHeight * 0.25) {
    const leftKneeAngle = leftAnkle ? angleBetween(leftHip, leftKnee, leftAnkle) : null;
    const rightKneeAngle = rightAnkle ? angleBetween(rightHip, rightKnee, rightAnkle) : null;
    const avgKneeAngle = (leftKneeAngle || rightKneeAngle || 0);

    if (avgKneeAngle < 100 || (leftKneeAngle && leftKneeAngle < 100) || (rightKneeAngle && rightKneeAngle < 100)) {
      const result: MotionResult = {
        motion: 'SQUAT',
        confidence: Math.min(0.95, 1 - hipToKnee / bodyHeight),
        details: `Squat algılandı (diz açısı: ${avgKneeAngle.toFixed(0)}°)`,
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- PLANK_HOLD Detection ----
  if (leftWrist && rightWrist && leftElbow && rightElbow) {
    const shoulderWristY = Math.abs(shoulderY - (leftWrist.y + rightWrist.y) / 2);
    const hipShoulderY = Math.abs(hipY - shoulderY);
    const isHorizontal = shoulderWristY < bodyHeight * 0.15 && hipShoulderY < bodyHeight * 0.15;

    if (isHorizontal && hipDropRatio < 0.5) {
      const result: MotionResult = {
        motion: 'PLANK_HOLD',
        confidence: 0.85,
        details: 'Plank pozisyonu algılandı',
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- JUMPING_JACK Detection ----
  if (leftWrist && rightWrist && leftAnkle && rightAnkle) {
    const wristsUp = leftWrist.y < shoulderY && rightWrist.y < shoulderY;
    const wristsUpScore = wristsUp ? 1 : (leftWrist.y < shoulderY || rightWrist.y < shoulderY ? 0.5 : 0);

    const hipWidth = Math.abs(leftHip.x - rightHip.x);
    const ankleWidth = Math.abs(leftAnkle.x - rightAnkle.x);
    const legsApart = ankleWidth > hipWidth * 1.5;
    const legsApartScore = legsApart ? 1 : (ankleWidth > hipWidth * 1.2 ? 0.5 : 0);

    const jjScore = wristsUpScore * 0.5 + legsApartScore * 0.5;

    if (jjScore > 0.6) {
      const result: MotionResult = {
        motion: 'JUMPING_JACK',
        confidence: jjScore,
        details: `Jumping Jack (kollar: ${wristsUpScore > 0.5 ? 'yukarı' : 'orta'}, bacaklar: ${legsApartScore > 0.5 ? 'açık' : 'orta'})`,
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- LEFT_HAND_HIT Detection ----
  if (leftWrist && leftElbow && leftShoulder) {
    const wristForward = leftWrist.x > leftShoulder.x + bodyHeight * 0.1;
    const elbowExtended = angleBetween(leftShoulder, leftElbow, leftWrist) > 140;

    if (wristForward && elbowExtended) {
      const result: MotionResult = {
        motion: 'LEFT_HAND_HIT',
        confidence: 0.8,
        details: 'Sol el vuruşu algılandı',
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- RIGHT_HAND_HIT Detection ----
  if (rightWrist && rightElbow && rightShoulder) {
    const wristForward = rightWrist.x < rightShoulder.x - bodyHeight * 0.1;
    const elbowExtended = angleBetween(rightShoulder, rightElbow, rightWrist) > 140;

    if (wristForward && elbowExtended) {
      const result: MotionResult = {
        motion: 'RIGHT_HAND_HIT',
        confidence: 0.8,
        details: 'Sağ el vuruşu algılandı',
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- JUMP_ROPE Detection ----
  if (leftAnkle && rightAnkle && leftWrist && rightWrist) {
    const ankleOscillation = Math.abs(leftAnkle.y - rightAnkle.y);
    const wristClose = Math.abs(leftWrist.y - rightWrist.y) < bodyHeight * 0.2;

    if (ankleOscillation < bodyHeight * 0.05 && wristClose) {
      const result: MotionResult = {
        motion: 'JUMP_ROPE',
        confidence: 0.6,
        details: 'İp atlama benzeri hareket',
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- BAD_FORM Detection ----
  const leftRightAsymmetry = Math.abs(leftShoulder.y - rightShoulder.y) / bodyHeight;
  if (leftRightAsymmetry > 0.3) {
    const result: MotionResult = {
      motion: 'BAD_FORM',
      confidence: 0.7,
      details: 'Kötü form (asimetrik duruş)',
    };
    updateHistory(result);
    return getStableResult();
  }

  return { motion: null, confidence: 0, details: 'Hareket algılanmadı' };
}

function updateHistory(result: MotionResult) {
  detectionHistory.push(result);
  if (detectionHistory.length > HISTORY_SIZE) {
    detectionHistory.shift();
  }
}

function getStableResult(): MotionResult {
  if (detectionHistory.length < 2) return detectionHistory[detectionHistory.length - 1];

  const counts: Record<string, number> = {};
  for (const r of detectionHistory) {
    const key = r.motion || 'none';
    counts[key] = (counts[key] || 0) + 1;
  }

  let maxKey = '';
  let maxCount = 0;
  for (const [k, c] of Object.entries(counts)) {
    if (c > maxCount) { maxKey = k; maxCount = c; }
  }

  const confidence = maxCount / detectionHistory.length;
  const latest = detectionHistory[detectionHistory.length - 1];

  return {
    motion: maxKey === 'none' ? null : (maxKey as Motion),
    confidence,
    details: latest.details,
  };
}

export function resetHistory() {
  detectionHistory.length = 0;
}
