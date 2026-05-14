export const MEMORY_MATCH_EXAMPLE = `# MEMORY_MATCH / MATCH_PAIRS (Hafıza Eşleştirme):

\`\`\`json
{
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "MEMORY_MATCH" },
  "game": {
    "title": "Başkentler", "slug": "baskentler",
    "description": "Ülkeleri başkentleriyle eşleştir.",
    "category": "EDUCATION", "template": "MEMORY_MATCH", "orientation": "PORTRAIT",
    "difficulty": "EASY", "durationSec": 60, "cameraRequirement": "NONE"
  },
  "rules": {
    "pairs": [
      { "pairId": "p1", "left": { "text": "Türkiye" }, "right": { "text": "Ankara" } },
      { "pairId": "p2", "left": { "text": "Fransa" }, "right": { "text": "Paris" } },
      { "pairId": "p3", "left": { "text": "Almanya" }, "right": { "text": "Berlin" } },
      { "pairId": "p4", "left": { "text": "İngiltere" }, "right": { "text": "Londra" } },
      { "pairId": "p5", "left": { "text": "İtalya" }, "right": { "text": "Roma" } }
    ]
  }
}
\`\`\`

# FLASHCARD (Bilgi Kartı):

\`\`\`json
{
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "FLASHCARD" },
  "game": {
    "title": "İngilizce Kelimeler", "slug": "ingilizce-kelimeler",
    "description": "İngilizce kelimeleri Türkçe anlamlarıyla öğren.",
    "category": "EDUCATION", "template": "FLASHCARD", "orientation": "PORTRAIT",
    "difficulty": "EASY", "durationSec": 120, "cameraRequirement": "NONE"
  },
  "rules": {
    "cards": [
      { "cardId": "c1", "frontText": "Apple", "backText": "Elma" },
      { "cardId": "c2", "frontText": "Book", "backText": "Kitap" },
      { "cardId": "c3", "frontText": "Cat", "backText": "Kedi" },
      { "cardId": "c4", "frontText": "Dog", "backText": "Köpek" },
      { "cardId": "c5", "frontText": "Elephant", "backText": "Fil" }
    ]
  }
}
\`\`\``;

export const MEMORY_MATCH_RULES = `- MEMORY_MATCH/MATCH_PAIRS: rules.pairs[] dizisi ZORUNLU. Her pair'de pairId, left.text, right.text tanımlı olmalı.
- FLASHCARD: rules.cards[] dizisi ZORUNLU. Her card'da cardId, frontText, backText tanımlı olmalı.
- CameraRequirement: NONE (kamera gerektirmez).`;
