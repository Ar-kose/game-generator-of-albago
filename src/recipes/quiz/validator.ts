import type { ChecklistItem } from '@/lib/types';

export function validateQuiz(pkg: any): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  const questions = pkg.rules?.questions;
  const hasQuestions = Array.isArray(questions) && questions.length > 0;
  items.push({
    key: 'quiz_questions',
    label: 'QUIZ: rules.questions dizisi var ve en az 1 soru içeriyor',
    passed: hasQuestions,
  });

  if (hasQuestions) {
    let allValid = true;
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const hasPrompt = typeof q.prompt === 'string' && q.prompt.trim().length > 0;
      const hasChoices = Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.length <= 4;
      const validIndex = hasChoices && typeof q.correctIndex === 'number'
        && q.correctIndex >= 0 && q.correctIndex < q.choices.length;
      if (!hasPrompt || !hasChoices || !validIndex) {
        allValid = false;
        break;
      }
    }
    items.push({
      key: 'quiz_questions_valid',
      label: 'QUIZ: Her soruda prompt (metin), choices (2-4 adet) ve geçerli correctIndex mevcut',
      passed: allValid,
    });
  }

  return items;
}
