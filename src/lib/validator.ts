import type { AlbaGoGamePackage, Checklist, Template } from './types';
import { TEMPLATES, VALID_CATEGORIES, VALID_ORIENTATIONS, VALID_DIFFICULTIES, VALID_CAMERA_REQUIREMENTS, VALID_MOTIONS, SCORING_LIMITS } from './templates';
import { getRecipeByTemplate } from '@/recipes/registry';
import '@/recipes/init';

export function validatePackage(pkg: any): { valid: boolean; checklist: Checklist; errors: string[] } {
  const checklist: Checklist = [];
  const errors: string[] = [];

  const check = (key: string, label: string, passed: boolean, errorMsg?: string) => {
    checklist.push({ key, label, passed });
    if (!passed && errorMsg) errors.push(errorMsg);
  };

  // 1. schemaVersion
  check('schemaVersion', 'schemaVersion var', !!pkg.schemaVersion,
    'schemaVersion eksik');
  check('schemaVersion_value', 'schemaVersion "1.0"', pkg.schemaVersion === '1.0',
    'schemaVersion "1.0" olmalı');

  // 2. packageType
  check('packageType', 'packageType ALBAGO_GAME_PACKAGE',
    pkg.packageType === 'ALBAGO_GAME_PACKAGE',
    'packageType tam olarak ALBAGO_GAME_PACKAGE olmalı');

  // 3. template
  const template = pkg.game?.template;
  const templateDef = template ? TEMPLATES[template as Template] : null;
  check('template', 'template destekli', !!templateDef,
    `'${template}' desteklenen bir template değil. Desteklenenler: SCENE_PLAY, FRUIT_SLASH, DODGE_RUN, FIT_CHALLENGE`);

  // 4. category
  check('category', 'category geçerli', VALID_CATEGORIES.includes(pkg.game?.category as any),
    `'${pkg.game?.category}' geçersiz kategori. Geçerli: FUN, SPORT, EDUCATION`);

  // 5. orientation
  check('orientation', 'orientation geçerli', VALID_ORIENTATIONS.includes(pkg.game?.orientation as any),
    `'${pkg.game?.orientation}' geçersiz orientation. Geçerli: PORTRAIT, LANDSCAPE, AUTO`);

  // 6. cameraRequirement
  check('cameraRequirement', 'cameraRequirement geçerli',
    VALID_CAMERA_REQUIREMENTS.includes(pkg.game?.cameraRequirement as any),
    `'${pkg.game?.cameraRequirement}' geçersiz. Geçerli: NONE, UPPER_BODY, FULL_BODY, HAND_TARGET, POSE`);

  // 7. cover var
  check('cover', 'cover var', !!pkg.assets?.cover, 'cover zorunludur');

  // 8. cover public URL
  const coverUrl = pkg.assets?.cover || '';
  check('cover_public', 'cover public URL',
    (coverUrl.startsWith('https://') || coverUrl.startsWith('http://'))
    && !coverUrl.startsWith('local://')
    && !coverUrl.startsWith('file://'),
    'cover public http/https URL olmalı, local:// veya file:// yasak');

  // 9. local:// yok
  const jsonStr = JSON.stringify(pkg);
  check('no_local', 'local:// yok', !jsonStr.includes('local://'),
    'local:// path yasaktır');

  // 10. file:// yok
  check('no_file', 'file:// yok', !jsonStr.includes('file://'),
    'file:// path yasaktır');

  // 11. hareketler destekli
  const requiredMotions = pkg.validation?.requiredMotions || [];
  const unsupported = requiredMotions.filter((m: string) => !VALID_MOTIONS.includes(m as any));
  check('motions', 'hareketler destekli', unsupported.length === 0,
    `Desteklenmeyen hareketler: ${unsupported.join(', ')}`);

  // 12. scoring sınırlar içinde
  const scoring = pkg.scoring || {};
  const scoringOk =
    scoring.baseCorrect >= SCORING_LIMITS.baseCorrect.min &&
    scoring.baseCorrect <= SCORING_LIMITS.baseCorrect.max &&
    scoring.wrongPenalty >= SCORING_LIMITS.wrongPenalty.min &&
    scoring.wrongPenalty <= SCORING_LIMITS.wrongPenalty.max &&
    scoring.badFormPenalty >= SCORING_LIMITS.badFormPenalty.min &&
    scoring.badFormPenalty <= SCORING_LIMITS.badFormPenalty.max;
  check('scoring', 'scoring sınırlar içinde', scoringOk,
    'Scoring değerleri belirtilen sınırlar dışında');

  // 13. duration makul
  const dur = pkg.game?.durationSec;
  check('duration', `duration makul (${dur}s)`, dur >= 15 && dur <= 300,
    `durationSec 15-300 arası olmalı, şu an: ${dur}`);

  // 14. body gate kamera oyunlarında var
  const camReq = pkg.game?.cameraRequirement;
  if (camReq && camReq !== 'NONE') {
    check('body_gate', 'body gate kamera oyunlarında var',
      pkg.startGate?.requireBodyInFrame === true,
      'Kamera gerektiren oyunda requireBodyInFrame true olmalı');
  } else {
    check('body_gate', 'body gate gerekmiyor (kamera NONE)', true);
  }

  // 15. countdown var
  if (camReq && camReq !== 'NONE') {
    check('countdown', 'countdown var',
      typeof pkg.startGate?.countdownSec === 'number' && pkg.startGate.countdownSec >= 2,
      'Kamera gerektiren oyunda countdownSec en az 2 olmalı');
  } else {
    check('countdown', 'countdown gerekmiyor (kamera NONE)', true);
  }

  // 16. web preview test planı var
  check('test_web', 'web preview test planı var',
    Array.isArray(pkg.testPlan?.webPreview) && pkg.testPlan.webPreview.length > 0,
    'testPlan.webPreview boş olamaz');

  // 17. mobil test planı var
  check('test_mobile', 'mobil test planı var',
    Array.isArray(pkg.testPlan?.mobile) && pkg.testPlan.mobile.length > 0,
    'testPlan.mobile boş olamaz');

  // 18. secret/token yok
  const hasSecret = /token|secret|password|api_key|private_key|bearer/i.test(jsonStr);
  check('no_secret', 'secret/token yok', !hasSecret,
    'Pakette secret, token, API key veya password bulunamaz');

  // 19. Template-specific rules validation (delegated to recipes)
    const tpl = pkg.game?.template;
    const recipe = tpl ? getRecipeByTemplate(tpl) : undefined;
    if (recipe) {
      const recipeItems = recipe.validate(pkg);
      for (const item of recipeItems) {
        checklist.push(item);
      }
    }

  // Additional validations
  if (pkg.game?.title) {
    check('title_length', 'title 3-80 karakter',
      pkg.game.title.length >= 3 && pkg.game.title.length <= 80);
  }
  if (pkg.game?.description) {
    check('desc_length', 'description 10-240 karakter',
      pkg.game.description.length >= 10 && pkg.game.description.length <= 240);
  }
  if (pkg.game?.slug) {
    check('slug', 'slug lowercase-kebab-case',
      /^[a-z0-9]+(-[a-z0-9]+)*$/.test(pkg.game.slug));
  }

  const valid = errors.length === 0;

  return { valid, checklist, errors };
}
