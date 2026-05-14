export const SCENE_PLAY_EXAMPLE = `# SCENE_PLAY (Komut Tepki / Command Reaction):

{
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "SCENE_PLAY" },
  "game": {
    "title": "Deve Cüce", "slug": "deve-cuce",
    "description": "Deve deyince zıpla, cüce deyince çömel.",
    "category": "FUN", "template": "SCENE_PLAY", "orientation": "PORTRAIT",
    "difficulty": "EASY", "durationSec": 60, "cameraRequirement": "FULL_BODY"
  },
  "assets": {
    "cover": "https://albago.tr/assets/covers/deve-cuce.png",
    "background": "https://albago.tr/assets/backgrounds/game-bg.png"
  },
  "rules": {
    "commands": [
      { "prompt": "DEVE!", "expectedMotion": "JUMPING_JACK", "successScore": 10, "failPenalty": -5 },
      { "prompt": "CÜCE!", "expectedMotion": "SQUAT", "successScore": 10, "failPenalty": -5 }
    ],
    "commandEveryMs": 3000
  }
}`;

export const SCENE_PLAY_RULES = `- SCENE_PLAY: rules.commands[] (prompt, expectedMotion, successScore, failPenalty) dizisi ZORUNLU.
- rules.commandEveryMs (ms cinsinden periyot) ZORUNLU.
- CameraRequirement: FULL_BODY (tüm vücut takibi gerekli).`;
