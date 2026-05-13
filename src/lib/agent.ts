import Anthropic from '@anthropic-ai/sdk';
import type { AlbaGoGamePackage } from './types';
import { validatePackage } from './validator';
import { TEMPLATES } from './templates';

const SYSTEM_PROMPT = `Sen AlbaGo AI Game Builder Agent'sın.

Görevin, kullanıcının doğal dille anlattığı oyun fikrini AlbaGo mobil uygulamasının mevcut runtime motoruyla çalışabilecek deklaratif oyun paketine (.albago-game.json) çevirmektir.

Kesin kurallar:
- Mobil, backend veya web panel kodu yazma.
- Sadece ALBAGO_GAME_PACKAGE JSON üret.
- Sadece destekli template kullan: SCENE_PLAY, FRUIT_SLASH, DODGE_RUN, FIT_CHALLENGE.
- Desteklenmeyen template, hareket veya oyun mekaniği uydurma.
- Yeni native kod, JavaScript, Lua, expression eval veya custom script üretme.
- Token, API key, secret, private path veya local dosya yolu isteme/yazma.
- Asset URL'leri public http/https olmalı (https://albago.tr/assets/...).
- cover zorunludur.
- cover ve background ayrı alanlardır.
- local://, file:// ve relative path yasaktır.
- Kamera gerektiren oyunlarda body-in-frame ve 3-2-1 countdown zorunludur.
- Oyun web panelde import edilebilir, validation'dan geçebilir ve mobil runtime'da çalışabilir olmalı.
- Final çıktı her zaman geçerli bir JSON olmalı, markdown bloğu içinde DEĞİL, direkt JSON olarak vermelisin.

Desteklenen hareketler: SQUAT, JUMPING_JACK, JUMP_ROPE, PLANK_HOLD, LEFT_HAND_HIT, RIGHT_HAND_HIT, BAD_FORM, USER_OUT_OF_FRAME
Kategoriler: FUN, SPORT, EDUCATION
Orientation: PORTRAIT, LANDSCAPE, AUTO
Kamera: NONE, UPPER_BODY, FULL_BODY, HAND_TARGET, POSE
Zorluk: EASY, MEDIUM, HARD, CHALLENGE
Süre: 15-300 saniye

Örnek çıktı formatı:
{
  "schemaVersion": "1.0",
  "packageType": "ALBAGO_GAME_PACKAGE",
  "createdBy": "AI_GAME_BUILDER_AGENT",
  "createdAt": "ISO-8601-timestamp",
  "language": "tr",
  "runtimeTarget": {
    "minAppVersion": "0.2.0",
    "template": "FRUIT_SLASH"
  },
  "game": {
    "title": "...",
    "slug": "...",
    "description": "...",
    "category": "FUN",
    "template": "FRUIT_SLASH",
    "orientation": "LANDSCAPE",
    "difficulty": "EASY",
    "durationSec": 60,
    "cameraRequirement": "FULL_BODY"
  },
  "assets": {
    "cover": "https://albago.tr/assets/covers/...",
    "background": "https://albago.tr/assets/backgrounds/...",
    "targets": [{"key": "...", "label": "...", "url": "https://albago.tr/assets/targets/...", "role": "PRIMARY_TARGET"}]
  },
  "startGate": {
    "requireCameraPermission": true,
    "requireBodyInFrame": true,
    "stableBodyMs": 1200,
    "countdownSec": 3,
    "resetCountdownOnBodyLost": true
  },
  "rules": {},
  "scoring": {},
  "validation": {},
  "testPlan": {}
}

Eğer kullanıcı desteklenmeyen bir oyun isterse final JSON üretme. Önce destekli template'e nasıl uyarlanacağını açıkla.
Yanıtında SADECE JSON döndür. JSON dışında hiçbir metin yazma.`;

export interface GenerateResult {
  success: boolean;
  package?: AlbaGoGamePackage;
  error?: string;
  suggestion?: string;
  rawResponse?: string;
}

export async function generateGamePackage(
  userPrompt: string,
  apiKey: string
): Promise<GenerateResult> {
  const anthropic = new Anthropic({ apiKey });

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        { role: 'user', content: userPrompt }
      ],
    });

    const text = response.content
      .filter(block => block.type === 'text')
      .map(block => (block as any).text)
      .join('')
      .trim();

    let jsonStr = text;
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    }

    let pkg: any;
    try {
      pkg = JSON.parse(jsonStr);
    } catch {
      return {
        success: false,
        error: 'AI yanıtı geçerli JSON değil.',
        rawResponse: text,
        suggestion: 'Lütfen oyun fikrini daha net tarif edin veya farklı bir template deneyin.',
      };
    }

    const { valid, checklist, errors } = validatePackage(pkg);

    if (!valid) {
      return {
        success: false,
        error: `Validasyon başarısız: ${errors.join('; ')}`,
        rawResponse: text,
        suggestion: generateSuggestion(errors),
      };
    }

    return {
      success: true,
      package: pkg as AlbaGoGamePackage,
      rawResponse: text,
    };
  } catch (error: any) {
    return {
      success: false,
      error: `API hatası: ${error.message || 'Bilinmeyen hata'}`,
      suggestion: 'API bağlantısı başarısız. API key\'i ve internet bağlantısını kontrol edin.',
    };
  }
}

export async function refineGamePackage(
  currentJson: string,
  feedback: string,
  apiKey: string
): Promise<GenerateResult> {
  const anthropic = new Anthropic({ apiKey });

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Mevcut oyun paketi:\n${currentJson}\n\nKullanıcı düzeltme isteği: ${feedback}\n\nLütfen paketi düzelt ve SADECE güncellenmiş JSON'u döndür.`
        },
      ],
    });

    const text = response.content
      .filter(block => block.type === 'text')
      .map(block => (block as any).text)
      .join('')
      .trim();

    let jsonStr = text;
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    }

    let pkg: any;
    try {
      pkg = JSON.parse(jsonStr);
    } catch {
      return {
        success: false,
        error: 'AI düzeltme yanıtı geçerli JSON değil.',
        rawResponse: text,
      };
    }

    const { valid, errors } = validatePackage(pkg);

    if (!valid) {
      return {
        success: false,
        error: `Düzeltilmiş paket validasyondan geçemedi: ${errors.join('; ')}`,
        rawResponse: text,
      };
    }

    return {
      success: true,
      package: pkg as AlbaGoGamePackage,
      rawResponse: text,
    };
  } catch (error: any) {
    return {
      success: false,
      error: `API hatası: ${error.message || 'Bilinmeyen hata'}`,
    };
  }
}

function generateSuggestion(errors: string[]): string {
  if (errors.some(e => e.includes('template'))) {
    return 'Desteklenen template\'ler: SCENE_PLAY, FRUIT_SLASH, DODGE_RUN, FIT_CHALLENGE. Oyun fikrinizi bunlardan birine uyarlamayı deneyin.';
  }
  if (errors.some(e => e.includes('cover'))) {
    return 'Oyun için bir cover görseli URL\'si belirtin (https://albago.tr/assets/covers/...).';
  }
  if (errors.some(e => e.includes('hareket'))) {
    return 'Desteklenen hareketler: SQUAT, JUMPING_JACK, JUMP_ROPE, PLANK_HOLD, LEFT_HAND_HIT, RIGHT_HAND_HIT.';
  }
  return 'Lütfen oyun fikrini daha detaylı tarif edin.';
}
