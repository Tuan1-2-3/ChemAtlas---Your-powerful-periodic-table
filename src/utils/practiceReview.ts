import type { QuizScope } from './practice';

export type ReviewFilter = 'all' | 'incorrect';
export type QuizStage = 'playing' | 'result' | 'review';

export interface ReviewEntry<T extends { correctIndex: number }> {
  index: number;
  question: T;
  selectedIndex: number | null;
  isCorrect: boolean;
}

export function buildReviewEntries<T extends { correctIndex: number }>(
  questions: readonly T[],
  userAnswers: readonly (number | null)[],
): ReviewEntry<T>[] {
  return questions.map((question, index) => {
    const raw = userAnswers[index];
    const selectedIndex = typeof raw === 'number' && Number.isInteger(raw) ? raw : null;
    const isCorrect = selectedIndex !== null && selectedIndex === question.correctIndex;
    return {
      index,
      question,
      selectedIndex,
      isCorrect,
    };
  });
}

export function filterReviewEntries<T extends { correctIndex: number }>(
  entries: readonly ReviewEntry<T>[],
  filter: ReviewFilter,
): ReviewEntry<T>[] {
  if (filter === 'incorrect') {
    return entries.filter((entry) => !entry.isCorrect);
  }
  return [...entries];
}

export function countSessionMistakes<T extends { correctIndex: number }>(
  questions: readonly T[],
  userAnswers: readonly (number | null)[],
): number {
  return buildReviewEntries(questions, userAnswers).filter((entry) => !entry.isCorrect).length;
}

export function extractIncorrectQuestions<T extends { correctIndex: number }>(
  questions: readonly T[],
  userAnswers: readonly (number | null)[],
): T[] {
  return buildReviewEntries(questions, userAnswers)
    .filter((entry) => !entry.isCorrect)
    .map((entry) => entry.question);
}

export function updateMistakeZs(
  current: readonly number[],
  elementZ: number | undefined,
  isCorrect: boolean,
  maxItems = 30,
): number[] {
  const validCurrent = Array.from(
    new Set(current.filter((z) => Number.isInteger(z) && z >= 1 && z <= 118)),
  );
  if (
    typeof elementZ !== 'number' ||
    !Number.isInteger(elementZ) ||
    elementZ < 1 ||
    elementZ > 118
  ) {
    return validCurrent;
  }
  const withoutTarget = validCurrent.filter((z) => z !== elementZ);
  if (isCorrect) {
    return withoutTarget;
  }
  return [elementZ, ...withoutTarget].slice(0, maxItems);
}

export function resolveSafeScope(
  scope: QuizScope,
  mistakeZs: readonly number[],
  fallback: QuizScope,
): QuizScope {
  if (scope === 'mistakes' && mistakeZs.length === 0) {
    return fallback;
  }
  return scope;
}
