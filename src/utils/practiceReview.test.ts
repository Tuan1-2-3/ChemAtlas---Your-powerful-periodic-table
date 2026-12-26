import test from 'node:test';
import assert from 'node:assert/strict';
import { generateQuizQuestions } from './practice';
import {
  buildReviewEntries,
  countSessionMistakes,
  extractIncorrectQuestions,
  filterReviewEntries,
  resolveSafeScope,
  updateMistakeZs,
} from './practiceReview';

const sampleQuestions = [
  { id: 'q1', prompt: 'Q1', options: ['A', 'B', 'C', 'D'], correctIndex: 1, elementZ: 6 },
  { id: 'q2', prompt: 'Q2', options: ['A', 'B', 'C', 'D'], correctIndex: 0, elementZ: undefined },
  { id: 'q3', prompt: 'Q3', options: ['A', 'B', 'C', 'D'], correctIndex: 3, elementZ: 26 },
  { id: 'q4', prompt: 'Q4', options: ['A', 'B', 'C', 'D'], correctIndex: 2, elementZ: 11 },
];

test('buildReviewEntries and filterReviewEntries separate all vs incorrect answers cleanly', () => {
  const answers = [1, 2, 3, 0]; // q1 right, q2 wrong, q3 right, q4 wrong
  const entries = buildReviewEntries(sampleQuestions, answers);

  assert.equal(entries.length, 4);
  assert.equal(entries[0].isCorrect, true);
  assert.equal(entries[1].isCorrect, false);
  assert.equal(entries[1].selectedIndex, 2);
  assert.equal(entries[2].isCorrect, true);
  assert.equal(entries[3].isCorrect, false);

  assert.equal(filterReviewEntries(entries, 'all').length, 4);
  const incorrectOnly = filterReviewEntries(entries, 'incorrect');
  assert.deepEqual(
    incorrectOnly.map((e) => e.question.id),
    ['q2', 'q4'],
  );
  assert.equal(countSessionMistakes(sampleQuestions, answers), 2);
});

test('extractIncorrectQuestions preserves exact missed questions including multi-element AI questions', () => {
  const answers = [0, 2, 3, 1]; // q1, q2, q4 wrong; q3 right
  const missed = extractIncorrectQuestions(sampleQuestions, answers);
  assert.deepEqual(
    missed.map((q) => q.id),
    ['q1', 'q2', 'q4'],
  );
  assert.equal(missed[1].elementZ, undefined);
});

test('updateMistakeZs deduplicates, validates 1..118, prepends misses, and removes mastered elements', () => {
  let list: number[] = [];
  list = updateMistakeZs(list, 26, false);
  list = updateMistakeZs(list, 11, false);
  list = updateMistakeZs(list, 0, false); // invalid Z=0 (multi-element) ignored
  list = updateMistakeZs(list, undefined, false); // undefined ignored
  list = updateMistakeZs(list, 26, false); // duplicate moves to front
  assert.deepEqual(list, [26, 11]);

  list = updateMistakeZs(list, 26, true); // answered correctly -> removed
  assert.deepEqual(list, [11]);
});

test('resolveSafeScope falls back when mistakes list is empty', () => {
  assert.equal(resolveSafeScope('mistakes', [], 'common36'), 'common36');
  assert.equal(resolveSafeScope('mistakes', [8], 'common36'), 'mistakes');
  assert.equal(resolveSafeScope('first20', [], 'common36'), 'first20');
});

test('mistakes scope offline quiz strictly targets the missed elements (non-cation and cation)', () => {
  const neonOnly = generateQuizQuestions('mistakes', 'mixed', 10, [10], () => 0.35, 'vi');
  assert.equal(neonOnly.length, 10);
  assert.ok(neonOnly.every((q) => q.elementZ === 10));

  const ironOnly = generateQuizQuestions('mistakes', 'mixed', 12, [26], () => 0.25, 'en');
  assert.equal(ironOnly.length, 12);
  assert.ok(ironOnly.every((q) => q.elementZ === 26));
});
