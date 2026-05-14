export const WHACK_A_MOLE_EXAMPLE = `# WHACK_A_MOLE (Hedefe Vur):

{
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "TARGET_HIT" },
  "game": {
    "title": "Hedefe Vur", "slug": "hedefe-vur",
    "description": "Ekranda beliren hedefleri hizla vur!",
    "category": "FUN", "template": "TARGET_HIT", "orientation": "LANDSCAPE",
    "difficulty": "EASY", "durationSec": 60, "cameraRequirement": "UPPER_BODY"
  },
  "rules": {
    "targets": [
      { "targetId": "left", "label": "Sol", "x": 0.2, "y": 0.78, "radius": 0.1, "hitBy": ["LEFT_WRIST", "RIGHT_WRIST"], "points": 10 },
      { "targetId": "center", "label": "Orta", "x": 0.5, "y": 0.78, "radius": 0.1, "hitBy": ["LEFT_WRIST", "RIGHT_WRIST"], "points": 10 },
      { "targetId": "right", "label": "Sağ", "x": 0.8, "y": 0.78, "radius": 0.1, "hitBy": ["LEFT_WRIST", "RIGHT_WRIST"], "points": 10 }
    ],
    "spawn": { "spawnMode": "RANDOM", "intervalMs": 1500, "visibleMs": 2000, "maxActiveTargets": 2 }
  }
}`;

export const WHACK_A_MOLE_RULES = `- TARGET_HIT: rules.targets[] (targetId, label, x 0-1, y 0-1, radius 0.02-0.35, hitBy[], points) ZORUNLU.
- rules.spawn (spawnMode: RANDOM|STATIC|SEQUENCE, intervalMs, visibleMs, maxActiveTargets) ZORUNLU.
- CameraRequirement: UPPER_BODY (ust vucut takibi yeterli).`;
