import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  generateQuizQuestions,
  getElementsForScope,
  type QuizScope,
  type QuizTopic,
} from './practice.ts';

function createSeededRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('practice quiz generator', () => {
  it('returns expected element counts for each scope', () => {
    assert.equal(getElementsForScope('first20').length, 20);
    assert.equal(getElementsForScope('common36').length, 36);
    assert.equal(getElementsForScope('all118').length, 118);
    assert.ok(getElementsForScope('groupA').length > 40);
    // Empty mistakes falls back to first20
    assert.equal(getElementsForScope('mistakes', []).length, 20);
    assert.equal(getElementsForScope('mistakes', [11, 17, 26]).length, 3);
  });

  it('generates valid 4-unique-option questions across all topics, scopes, and languages', () => {
    const topics: QuizTopic[] = [
      'mixed',
      'symbol_name',
      'atomic_num',
      'config',
      'position',
      'valence_state',
      'solubility',
    ];
    const scopes: QuizScope[] = ['first20', 'common36', 'groupA', 'all118', 'mistakes'];

    for (const lang of ['vi', 'en'] as const) {
      for (const scope of scopes) {
        for (const topic of topics) {
          const qs = generateQuizQuestions(
            scope,
            topic,
            6,
            [6, 11, 17, 26, 29],
            createSeededRng(101),
            lang,
          );
          assert.equal(qs.length, 6);
          for (const q of qs) {
            assert.ok(q.prompt.trim().length > 0);
            assert.ok(q.explanation.trim().length > 0);
            assert.ok(!q.prompt.includes('NaN'));
            assert.ok(!q.explanation.includes('undefined'));
            assert.equal(q.options.length, 4, `Expected 4 options for ${q.id}`);
            assert.equal(new Set(q.options).size, 4, `Expected 4 unique options for ${q.id}`);
            assert.ok(
              Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4,
              `Invalid correctIndex for ${q.id}`,
            );
          }
        }
      }
    }
  });
});
