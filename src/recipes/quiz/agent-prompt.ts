export const QUIZ_EXAMPLE = `# QUIZ (Bilgi Yarışması):

{
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "QUIZ" },
  "game": {
    "title": "Bilgi Yarışması", "slug": "bilgi-yarismasi",
    "description": "Soruları cevapla, puan topla.",
    "category": "EDUCATION", "template": "QUIZ", "orientation": "PORTRAIT",
    "difficulty": "HARD", "durationSec": 120, "cameraRequirement": "NONE"
  },
  "rules": {
    "questions": [
      {
        "questionId": "q1",
        "prompt": "Türkiye'nin başkenti neresidir?",
        "choices": ["Ankara", "İstanbul", "İzmir", "Bursa"],
        "correctIndex": 0,
        "points": 10,
        "timeLimitSec": 10
      },
      {
        "questionId": "q2",
        "prompt": "Hangi gezegen Güneş Sistemi'nin en büyüğüdür?",
        "choices": ["Mars", "Venüs", "Jüpiter", "Satürn"],
        "correctIndex": 2,
        "points": 10,
        "timeLimitSec": 15
      }
    ]
  }
}`;

export const QUIZ_RULES = `- QUIZ: rules.questions[] dizisi ZORUNLU. Her soruda prompt (soru metni), choices (2-4 adet seçenek) ve correctIndex (doğru seçeneğin index'i) olmalı.
- TRUE_FALSE: QUIZ ile aynı yapıda, choices yerine doğru/yanlış seçenekleri otomatik eklenir, correctIndex 0 veya 1.
- CameraRequirement: NONE (kamera gerekmez, sadece dokunmatik giriş).`;
