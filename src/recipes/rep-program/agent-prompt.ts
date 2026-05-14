export const FIT_CHALLENGE_EXAMPLE = `# FIT_CHALLENGE (Tekrar Programı / Egzersiz Rutini):

{
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "FIT_CHALLENGE" },
  "game": {
    "title": "Temel Egzersiz", "slug": "temel-egzersiz",
    "description": "Squat ve jumping jack ile temel egzersiz rutini.",
    "category": "SPORT", "template": "FIT_CHALLENGE", "orientation": "PORTRAIT",
    "difficulty": "EASY", "durationSec": 50, "cameraRequirement": "FULL_BODY"
  },
  "assets": {
    "cover": "https://albago.tr/assets/covers/temel-egzersiz.png",
    "background": "https://albago.tr/assets/backgrounds/workout-bg.png"
  },
  "rules": {
    "restSec": 5,
    "steps": [
      { "title": "Squat", "motion": "SQUAT", "durationSec": 20, "targetReps": 15 },
      { "title": "Jumping Jack", "motion": "JUMPING_JACK", "durationSec": 20, "targetReps": 15 },
      { "title": "Dinlenme", "motion": "STAND", "durationSec": 10, "targetReps": 0 }
    ]
  }
}`;

export const FIT_CHALLENGE_RULES = `- FIT_CHALLENGE: rules.steps[] dizisi ZORUNLU. Her adım { title, motion, durationSec, targetReps } içerir.
- Dinlenme adımları için motion: "STAND", targetReps: 0 kullanılır.
- rules.restSec opsiyoneldir (dinlenme adımları arasındaki mola süresi).
- CameraRequirement: FULL_BODY (tüm vücut takibi gerekli).
- Orientation: PORTRAIT (dikey ekran).`;
