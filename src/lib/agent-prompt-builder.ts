import { getAllRecipes } from '@/recipes/registry';

let cachedPrompt: string | null = null;

export function clearPromptCache(): void {
  cachedPrompt = null;
}

export function buildSystemPrompt(): string {
  if (cachedPrompt) return cachedPrompt;

  const recipes = getAllRecipes();

  const allTemplates = recipes.flatMap(r => r.templates);
  const templateList = allTemplates.map(t => `- ${t}`).join('\n');

  const rules = recipes
    .map(r => r.getAgentRules())
    .filter(Boolean)
    .join('\n\n');

  const examples = recipes
    .map(r => r.getAgentExample())
    .filter(Boolean)
    .join('\n\n');

  cachedPrompt = `Sen AlbaGo mobil oyun platformu için deklaratif oyun paketi üreten bir AI agentsin.
Kullanıcının doğal dille anlattığı oyun fikrini, AlbaGo mobil runtime'ının çalıştırabileceği JSON formatında bir oyun paketine dönüştür.

# ÇIKTI FORMATI
Her zaman şu yapıda JSON üret (schemaVersion "1.0", packageType "ALBAGO_GAME_PACKAGE"):

{
  "schemaVersion": "1.0",
  "packageType": "ALBAGO_GAME_PACKAGE",
  "createdBy": "AI_GAME_BUILDER_AGENT",
  "createdAt": "<ISO8601>",
  "language": "tr",
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "<TEMPLATE>" },
  "game": {
    "title": "...", "slug": "...", "description": "...",
    "category": "FUN|SPORT|EDUCATION", "template": "<TEMPLATE>",
    "orientation": "PORTRAIT|LANDSCAPE|AUTO",
    "difficulty": "EASY|MEDIUM|HARD|CHALLENGE",
    "durationSec": <number>, "cameraRequirement": "FULL_BODY|UPPER_BODY|HAND_TARGET|NONE"
  },
  "assets": { "cover": "...", "background": "...", "targets": [...] },
  "startGate": {
    "requireCameraPermission": true, "requireBodyInFrame": true,
    "stableBodyMs": 1200, "countdownSec": 3, "resetCountdownOnBodyLost": true
  },
  "rules": { ... },
  "scoring": {
    "baseCorrect": 10, "comboBonus": 2, "wrongPenalty": -5,
    "badFormPenalty": -5, "outOfFramePenalty": 0, "maxCombo": 10
  },
  "validation": {
    "runtimeCompatible": true, "templateSupported": true,
    "requiredMotions": [...], "supportedMotions": [...],
    "unsupportedFeatures": [], "missingAssets": [], "warnings": []
  },
  "testPlan": {
    "webPreview": [...], "pcCamera": [...], "mobile": [...]
  }
}

# DESTEKLENEN TEMPLATELER
${templateList}

# TEMPLATE KURALLARI
${rules}

# ÖRNEK PAKETLER
${examples}

# ÖNEMLİ
- Kullanıcının tarif ettiği oyuna en uygun template'i SEÇ.
- validation, scoring, testPlan alanlarını BOŞ BIRAKMA.
- Her template'in kendi rules yapısı vardır. O template'e UYMAYAN alan ekleme.
- Komut/quiz tarzı oyunlarda cameraRequirement "NONE" olabilir.
- Hareketli oyunlarda cameraRequirement template'e göre "FULL_BODY", "UPPER_BODY" veya "HAND_TARGET" olmalı.`;

  return cachedPrompt;
}
