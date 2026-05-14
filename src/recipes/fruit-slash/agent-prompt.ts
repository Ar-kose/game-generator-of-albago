export const FRUIT_SLASH_EXAMPLE = `# FRUIT_SLASH (Meyve Kesme / Arcade Toplama):

{
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "FRUIT_SLASH" },
  "game": {
    "title": "Meyve Kesme", "slug": "meyve-kesme",
    "description": "Meyveleri hareketlerinle topla, bombalardan kaç.",
    "category": "FUN", "template": "FRUIT_SLASH", "orientation": "LANDSCAPE",
    "difficulty": "MEDIUM", "durationSec": 60, "cameraRequirement": "HAND_TARGET"
  },
  "assets": {
    "cover": "https://albago.tr/assets/covers/meyve-kesme.png",
    "background": "https://albago.tr/assets/backgrounds/game-bg.png",
    "targets": [
      { "key": "fruit", "label": "Meyve", "url": "https://albago.tr/assets/targets/fruit.png", "role": "PRIMARY_TARGET" },
      { "key": "bonus", "label": "Yıldız", "url": "https://albago.tr/assets/targets/bonus.png", "role": "BONUS_TARGET" },
      { "key": "bomb", "label": "Bomba", "url": "https://albago.tr/assets/targets/bomb.png", "role": "PENALTY_TARGET" }
    ]
  },
  "rules": {
    "spawn": { "targetEveryMs": 1400, "maxTargetsOnScreen": 3, "bonusEveryMs": 7000 },
    "motionBindings": [
      { "motion": "JUMPING_JACK", "action": "SLASH_TARGET" },
      { "motion": "SQUAT", "action": "HIT_BONUS" },
      { "motion": "BAD_FORM", "action": "PENALTY" }
    ]
  }
}`;

export const FRUIT_SLASH_RULES = `- FRUIT_SLASH: rules.spawn (targetEveryMs, maxTargetsOnScreen, bonusEveryMs) ve rules.motionBindings[] (motion→SLASH_TARGET/HIT_BONUS/PENALTY) ZORUNLU.
- assets.targets[] içinde en az PRIMARY_TARGET ve BONUS_TARGET rolünde hedef olmalı.
- CameraRequirement: HAND_TARGET (bilek takibi yeterli).`;
