import OpenAI from 'openai';
import type { AlbaGoGamePackage, TestPlan } from './types';
import { validatePackage } from './validator';
import { buildSystemPrompt } from './agent-prompt-builder';
import { getRecipeByTemplate } from '@/recipes/registry';
import '@/recipes/init';

function getSystemPrompt(): string {
  return buildSystemPrompt();
}

export interface GenerateResult {
  success: boolean;
  package?: AlbaGoGamePackage;
  error?: string;
  suggestion?: string;
  rawResponse?: string;
}

function createClient(apiKey: string) {
  return new OpenAI({
    apiKey,
    baseURL: 'https://api.deepseek.com',
  });
}

async function callDeepSeek(
  openai: OpenAI,
  messages: { role: 'system' | 'user'; content: string }[]
): Promise<string> {
  const response = await openai.chat.completions.create({
    model: 'deepseek-chat',
    max_tokens: 4096,
    temperature: 0.3,
    messages,
  });
  return response.choices[0]?.message?.content?.trim() || '';
}

function extractJSON(text: string): string {
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) return jsonMatch[1].trim();
  // Try to find JSON object directly
  const objMatch = text.match(/\{[\s\S]*\}/);
  if (objMatch) return objMatch[0].trim();
  return text.trim();
}

function clampScoring(pkg: any) {
  if (!pkg.scoring) pkg.scoring = {};
  const s = pkg.scoring;
  s.baseCorrect = Math.max(1, Math.min(50, Number(s.baseCorrect) || 10));
  s.comboBonus = Math.max(0, Math.min(10, Number(s.comboBonus) || 2));
  s.wrongPenalty = Math.max(-20, Math.min(0, Number(s.wrongPenalty) || -5));
  s.badFormPenalty = Math.max(-20, Math.min(0, Number(s.badFormPenalty) || -5));
  s.outOfFramePenalty = Math.max(-20, Math.min(0, Number(s.outOfFramePenalty) || 0));
  s.maxCombo = Math.max(3, Math.min(20, Number(s.maxCombo) || 10));
}

function fillTestPlan(pkg: any) {
  const template = pkg.game?.template || 'FRUIT_SLASH';
  const title = pkg.game?.title || 'Oyun';
  const motions = pkg.validation?.requiredMotions || [];

  if (!pkg.testPlan) pkg.testPlan = {};

  const plans: Record<string, TestPlan> = {
    FRUIT_SLASH: {
      webPreview: [
        'Paketi web panele import et ve schema validation PASS olmalı.',
        'Preview ekranında hedef objelerinin göründüğünü kontrol et.',
        `Mock hareketlerle (${motions.slice(0, 2).join(', ')}) skor artışını doğrula.`,
      ],
      pcCamera: [
        'Bilgisayar kamerasında tüm vücudu kadraja al.',
        'Countdown 3-2-1 sonrası oyun başlamalı.',
        `${motions[0] || 'JUMPING_JACK'} yaparak hedef vurmayı ve skor artışını doğrula.`,
        `${motions[1] || 'SQUAT'} yaparak bonus hedefi tetiklemeyi doğrula.`,
      ],
      mobile: [
        'Test channel\'a publish et.',
        `Mobilde ${pkg.game?.category || 'FUN'} kategorisinde "${title}" oyununu bul.`,
        'Cover görselini ve oyun kartını kontrol et.',
        'Body gate ve countdown çalışıyor mu kontrol et.',
        'Hareketlerin beklenen aksiyonları tetiklediğini doğrula.',
      ],
    },
    SCENE_PLAY: {
      webPreview: [
        'Paketi web panele import et ve schema validation PASS olmalı.',
        'Preview ekranında komut promptlarının sırayla göründüğünü kontrol et.',
        'Doğru/yanlış cevap durumunda skor değişimini doğrula.',
      ],
      pcCamera: [
        'Bilgisayar kamerasında tüm vücudu kadraja al.',
        'Countdown 3-2-1 sonrası ilk komutun göründüğünü doğrula.',
        'Doğru hareketi yaparak skor artışını kontrol et.',
        'Yanlış hareket yaparak ceza puanını kontrol et.',
      ],
      mobile: [
        'Test channel\'a publish et.',
        `Mobilde ${pkg.game?.category || 'FUN'} kategorisinde "${title}" oyununu bul.`,
        'Cover görselini kontrol et.',
        'Komut takibinin doğru çalıştığını doğrula.',
        'Session submit başarılı olmalı.',
      ],
    },
    DODGE_RUN: {
      webPreview: [
        'Paketi web panele import et ve schema validation PASS olmalı.',
        'Preview ekranında engellerin ve lane sisteminin göründüğünü kontrol et.',
        'Mock hareketlerle dodge mekaniğini doğrula.',
      ],
      pcCamera: [
        'Bilgisayar kamerasında tüm vücudu kadraja al.',
        'Countdown 3-2-1 sonrası engellerin gelmeye başladığını kontrol et.',
        'SQUAT yaparak alçak engelden kaçışı doğrula.',
        'JUMPING_JACK yaparak geniş engelden kaçışı doğrula.',
      ],
      mobile: [
        'Test channel\'a publish et.',
        `Mobilde ${pkg.game?.category || 'FUN'} kategorisinde "${title}" oyununu bul.`,
        'Cover görselini kontrol et.',
        'Engel kaçış mekaniğini doğrula.',
        'Can sistemi ve skor takibini kontrol et.',
      ],
    },
    FIT_CHALLENGE: {
      webPreview: [
        'Paketi web panele import et ve schema validation PASS olmalı.',
        'Preview ekranında egzersiz adımlarının sırayla göründüğünü kontrol et.',
        'Her adım için süre ve tekrar sayısının doğru olduğunu doğrula.',
      ],
      pcCamera: [
        'Bilgisayar kamerasında tüm vücudu kadraja al.',
        'Countdown 3-2-1 sonrası ilk egzersizin başladığını doğrula.',
        `${motions[0] || 'SQUAT'} yaparak doğru hareketin skor getirdiğini kontrol et.`,
        'Adımlar arası geçişi ve rest süresini kontrol et.',
      ],
      mobile: [
        'Test channel\'a publish et.',
        `Mobilde SPORT kategorisinde "${title}" oyununu bul.`,
        'Cover görselini kontrol et.',
        'Egzersiz akışının doğru çalıştığını doğrula.',
        'Session submit başarılı olmalı.',
      ],
    },
  };

  const templatePlan = plans[template] || plans.FRUIT_SLASH;

  if (!pkg.testPlan.webPreview || pkg.testPlan.webPreview.length === 0) {
    pkg.testPlan.webPreview = templatePlan.webPreview;
  }
  if (!pkg.testPlan.pcCamera || pkg.testPlan.pcCamera.length === 0) {
    pkg.testPlan.pcCamera = templatePlan.pcCamera;
  }
  if (!pkg.testPlan.mobile || pkg.testPlan.mobile.length === 0) {
    pkg.testPlan.mobile = templatePlan.mobile;
  }
}

function fillValidation(pkg: any) {
  if (!pkg.validation) pkg.validation = {};

  const motions: string[] = [];
  const bindings = pkg.rules?.motionBindings || [];
  for (const b of bindings) {
    if (b.motion && !motions.includes(b.motion)) motions.push(b.motion);
  }
  const commands = pkg.rules?.commands || [];
  for (const c of commands) {
    if (c.expectedMotion && c.expectedMotion !== 'STAND' && !motions.includes(c.expectedMotion)) {
      motions.push(c.expectedMotion);
    }
  }
  const steps = pkg.rules?.steps || [];
  for (const s of steps) {
    if (s.motion && !motions.includes(s.motion)) motions.push(s.motion);
  }

  if (motions.length === 0) {
    const defaults: Record<string, string[]> = {
      FRUIT_SLASH: ['JUMPING_JACK', 'SQUAT'],
      SCENE_PLAY: ['SQUAT'],
      DODGE_RUN: ['SQUAT', 'JUMPING_JACK'],
      FIT_CHALLENGE: ['SQUAT', 'JUMPING_JACK'],
    };
    motions.push(...(defaults[pkg.game?.template] || ['JUMPING_JACK']));
  }

  pkg.validation.runtimeCompatible = true;
  pkg.validation.templateSupported = true;
  pkg.validation.requiredMotions = Array.from(new Set(motions));
  pkg.validation.supportedMotions = Array.from(new Set(motions));
  pkg.validation.unsupportedFeatures = pkg.validation.unsupportedFeatures || [];
  pkg.validation.missingAssets = pkg.validation.missingAssets || [];
  pkg.validation.warnings = pkg.validation.warnings || [];
}

function fillTemplateRules(pkg: any) {
  const template = pkg.game?.template;
  if (!template) return;

  const recipe = getRecipeByTemplate(template);
  if (recipe) {
    recipe.fillDefaults(pkg);
  }
}

function fixPackage(pkg: any): void {
  // Fill missing template-specific rules FIRST
  fillTemplateRules(pkg);

  // Clamp scoring to valid ranges
  clampScoring(pkg);

  // Fill missing test plans
  fillTestPlan(pkg);

  // Fill missing validation
  fillValidation(pkg);

  // Ensure ISO-8601 timestamp
  if (!pkg.createdAt || pkg.createdAt === 'ISO-8601-timestamp') {
    pkg.createdAt = new Date().toISOString();
  }

  // Ensure runtimeTarget
  if (!pkg.runtimeTarget) {
    pkg.runtimeTarget = {
      minAppVersion: '0.2.0',
      template: pkg.game?.template || 'FRUIT_SLASH',
    };
  }
}

async function tryGenerate(
  openai: OpenAI,
  messages: { role: 'system' | 'user'; content: string }[],
  apiKey: string,
  retriesLeft: number
): Promise<GenerateResult> {
  const text = await callDeepSeek(openai, messages);
  const jsonStr = extractJSON(text);

  let pkg: any;
  try {
    pkg = JSON.parse(jsonStr);
  } catch {
    if (retriesLeft > 0) {
      // Ask AI to fix the JSON
      return tryGenerate(openai, [
        { role: 'system', content: getSystemPrompt() },
        {
          role: 'user',
          content: `Verdiğin yanıt geçerli JSON değil. Lütfen SADECE geçerli, eksiksiz bir JSON döndür. Önceki yanıtın:\n${text.slice(0, 500)}`,
        },
      ], apiKey, retriesLeft - 1);
    }
    return {
      success: false,
      error: 'AI yanıtı geçerli JSON değil.',
      rawResponse: text,
      suggestion: 'Lütfen oyun fikrini daha net tarif edin.',
    };
  }

  // Auto-fix missing/incorrect fields
  fixPackage(pkg);

  const { valid, errors } = validatePackage(pkg);

  if (!valid && retriesLeft > 0) {
    // Send exact errors back to AI for correction
    const fixPrompt = `Ürettiğin JSON paketi şu validasyon hatalarını aldı:\n${errors.map((e, i) => `${i + 1}. ${e}`).join('\n')}\n\nMevcut paket:\n${JSON.stringify(pkg, null, 2)}\n\nLütfen TÜM bu hataları düzelterek eksiksiz JSON'u tekrar üret. SADECE JSON döndür.`;
    return tryGenerate(openai, [
      { role: 'system', content: getSystemPrompt() },
      { role: 'user', content: fixPrompt },
    ], apiKey, retriesLeft - 1);
  }

  if (!valid) {
    return {
      success: false,
      error: `Validasyon başarısız (${retriesLeft + 1} deneme yapıldı): ${errors.join('; ')}`,
      rawResponse: text,
      suggestion: generateSuggestion(errors),
    };
  }

  return {
    success: true,
    package: pkg as AlbaGoGamePackage,
    rawResponse: text,
  };
}

export async function generateGamePackage(
  userPrompt: string,
  apiKey: string
): Promise<GenerateResult> {
  const openai = createClient(apiKey);

  try {
    return await tryGenerate(openai, [
      { role: 'system', content: getSystemPrompt() },
      { role: 'user', content: userPrompt },
    ], apiKey, 2);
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
  const openai = createClient(apiKey);

  try {
    return await tryGenerate(openai, [
      { role: 'system', content: getSystemPrompt() },
      {
        role: 'user',
        content: `Mevcut oyun paketi:\n${currentJson}\n\nKullanıcı düzeltme isteği: ${feedback}\n\nLütfen paketi düzelt ve SADECE güncellenmiş JSON'u döndür.`,
      },
    ], apiKey, 2);
  } catch (error: any) {
    return {
      success: false,
      error: `API hatası: ${error.message || 'Bilinmeyen hata'}`,
    };
  }
}

function generateSuggestion(errors: string[]): string {
  if (errors.some(e => e.includes('template'))) {
    return 'Desteklenen template\'ler: SCENE_PLAY, FRUIT_SLASH, DODGE_RUN, FIT_CHALLENGE. Oyun fikrinizi bunlardan birine uyarlayın.';
  }
  if (errors.some(e => e.includes('cover'))) {
    return 'Oyun için bir cover görseli URL\'si belirtin (https://albago.tr/assets/covers/...).';
  }
  if (errors.some(e => e.includes('hareket'))) {
    return 'Desteklenen hareketler: SQUAT, JUMPING_JACK, JUMP_ROPE, PLANK_HOLD, LEFT_HAND_HIT, RIGHT_HAND_HIT.';
  }
  return 'Lütfen oyun fikrini daha detaylı tarif edin.';
}
