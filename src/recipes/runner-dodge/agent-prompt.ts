export const RUNNER_DODGE_EXAMPLE = `# DODGE_RUN (Engel Kaçış / Runner Dodge):

{
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "DODGE_RUN" },
  "game": {
    "title": "Engel Kaçış", "slug": "engel-kacis",
    "description": "Engellerden kaçarak koş, ne kadar uzağa gidebileceğini gör.",
    "category": "FUN", "template": "DODGE_RUN", "orientation": "LANDSCAPE",
    "difficulty": "MEDIUM", "durationSec": 60, "cameraRequirement": "FULL_BODY"
  },
  "assets": {
    "cover": "https://albago.tr/assets/covers/engel-kacis.png",
    "background": "https://albago.tr/assets/backgrounds/run-bg.png",
    "targets": [
      { "key": "obstacle_low", "label": "Alçak Engel", "url": "https://albago.tr/assets/targets/obstacle_low.png", "role": "OBSTACLE" },
      { "key": "obstacle_wide", "label": "Geniş Engel", "url": "https://albago.tr/assets/targets/obstacle_wide.png", "role": "OBSTACLE" },
      { "key": "penalty", "label": "Ceza", "url": "https://albago.tr/assets/targets/penalty.png", "role": "PENALTY_TARGET" }
    ]
  },
  "rules": {
    "lanes": 3,
    "obstacleEveryMs": 1500,
    "motionBindings": [
      { "motion": "SQUAT", "action": "DODGE_LOW" },
      { "motion": "JUMPING_JACK", "action": "DODGE_WIDE" },
      { "motion": "BAD_FORM", "action": "PENALTY" }
    ]
  }
}`;

export const RUNNER_DODGE_RULES = `- DODGE_RUN: rules.lanes (>=1), rules.obstacleEveryMs, ve rules.motionBindings[] (motion→DODGE_LOW/DODGE_WIDE/PENALTY) ZORUNLU.
- CameraRequirement: FULL_BODY (tüm vücut takibi gerekli).
- Oyuncu 3 şeritli bir parkurda engellerden kaçar. SQUAT → alçak engelden kaç, JUMPING_JACK → geniş engelden kaç.`;
