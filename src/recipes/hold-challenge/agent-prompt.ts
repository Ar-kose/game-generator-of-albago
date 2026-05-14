export const POSE_HOLD_EXAMPLE = `# POSE_HOLD (Duruş Tutma / Plank Challenge):

{
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "POSE_HOLD" },
  "game": {
    "title": "Plank Challenge",
    "slug": "plank-challenge",
    "description": "30 saniye boyunca plank pozisyonunu koru!",
    "category": "SPORT",
    "template": "POSE_HOLD",
    "orientation": "PORTRAIT",
    "difficulty": "MEDIUM",
    "durationSec": 35,
    "cameraRequirement": "FULL_BODY"
  },
  "rules": {
    "hold": {
      "poseType": "PLANK",
      "targetHoldSec": 30,
      "graceMs": 500,
      "minConfidence": 0.6
    }
  }
}`;

export const POSE_HOLD_RULES = `- POSE_HOLD: rules.hold (poseType, targetHoldSec, graceMs, minConfidence) ZORUNLU.
- poseType: "PLANK" | "BALANCE" | "CUSTOM".
- targetHoldSec 3-300 saniye arasında olmalı.
- CameraRequirement: FULL_BODY (tüm vücut takibi gerekli).`;
