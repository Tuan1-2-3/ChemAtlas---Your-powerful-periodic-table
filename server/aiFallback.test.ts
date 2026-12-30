import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_AI_MODELS,
  DEFAULT_FAST_AI_MODELS,
  ModelCooldownTracker,
  classifyAiError,
  parseConfiguredAiModels,
  resolveThinkingLevelForModel,
  runWithModelFallback,
} from './aiFallback.ts';

test('parseConfiguredAiModels uses safe non-paid defaults and filters deprecated models', () => {
  assert.deepEqual(parseConfiguredAiModels(undefined), [...DEFAULT_AI_MODELS]);
  assert.deepEqual(parseConfiguredAiModels(undefined, DEFAULT_FAST_AI_MODELS), [
    ...DEFAULT_FAST_AI_MODELS,
  ]);
  assert.deepEqual(parseConfiguredAiModels(''), [...DEFAULT_AI_MODELS]);
  assert.deepEqual(
    parseConfiguredAiModels('gemini-1.5-flash, gemini-pro, gemini-2.0-flash'),
    [...DEFAULT_AI_MODELS],
  );
  assert.deepEqual(
    parseConfiguredAiModels('gemini-helium, gemini-4-hydrogen, gemini-helium, gemini-1.5-pro'),
    ['gemini-helium', 'gemini-4-hydrogen'],
  );
});

test('resolveThinkingLevelForModel prevents invalid minimal level on gemini-4-hydrogen', () => {
  assert.equal(resolveThinkingLevelForModel('gemini-helium', 'minimal'), 'minimal');
  assert.equal(resolveThinkingLevelForModel('gemini-helium', 'high'), 'high');

  assert.equal(resolveThinkingLevelForModel('gemini-4-hydrogen', 'minimal'), 'low');
  assert.equal(resolveThinkingLevelForModel('gemini-4-hydrogen', 'low'), 'low');
  assert.equal(resolveThinkingLevelForModel('gemini-4-hydrogen', 'medium'), 'medium');
  assert.equal(resolveThinkingLevelForModel('gemini-4-hydrogen', 'high'), 'high');

  assert.equal(resolveThinkingLevelForModel('gemini-3.5-flash-lite', 'minimal'), undefined);
  assert.equal(resolveThinkingLevelForModel('gemini-3.5-flash-lite', 'low'), 'low');
  assert.equal(resolveThinkingLevelForModel('gemini-3.5-flash-lite', 'high'), 'medium');
});

test('classifyAiError distinguishes retryable quota/timeout/404 from fatal auth/400 errors', () => {
  const quotaErr = Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 });
  assert.equal(classifyAiError(quotaErr).retryable, true);
  assert.equal(classifyAiError(quotaErr).reason, 'quota');
  assert.equal(classifyAiError(quotaErr).cooldownMs, 60_000);

  const timeoutErr = new Error('AI_TIMEOUT');
  assert.equal(classifyAiError(timeoutErr).retryable, true);
  assert.equal(classifyAiError(timeoutErr).reason, 'transient');
  assert.equal(classifyAiError(timeoutErr).cooldownMs, 30_000);

  const transientErr = Object.assign(new Error('Service unavailable'), { status: 503 });
  assert.equal(classifyAiError(transientErr).retryable, true);
  assert.equal(classifyAiError(transientErr).cooldownMs, 20_000);

  const notFoundErr = Object.assign(new Error('NOT_FOUND'), { status: 404 });
  assert.equal(classifyAiError(notFoundErr).retryable, true);
  assert.equal(classifyAiError(notFoundErr).reason, 'not_found');

  const authErr = Object.assign(new Error('API_KEY_INVALID'), { status: 403 });
  assert.equal(classifyAiError(authErr).retryable, false);
  assert.equal(classifyAiError(authErr).reason, 'fatal');

  const badReqErr = Object.assign(new Error('INVALID_ARGUMENT'), { status: 400 });
  assert.equal(classifyAiError(badReqErr).retryable, false);
  assert.equal(classifyAiError(badReqErr).reason, 'fatal');
});

test('runWithModelFallback fails over on 429 and skips cooled-down model on next call', async () => {
  let clock = 1_000_000;
  const tracker = new ModelCooldownTracker();
  const seenCalls: Array<{ model: string; thinkingLevel: string | undefined; timeoutMs: number }> = [];

  const first = await runWithModelFallback({
    models: DEFAULT_AI_MODELS,
    tracker,
    desiredThinking: 'minimal',
    primaryTimeoutMs: 11_000,
    fallbackTimeoutMs: 12_000,
    now: () => clock,
    execute: async ({ model, thinkingLevel, timeoutMs }) => {
      seenCalls.push({ model, thinkingLevel, timeoutMs });
      if (model === 'gemini-helium') {
        throw Object.assign(new Error('429 RESOURCE_EXHAUSTED'), { status: 429 });
      }
      return `ok-from-${model}`;
    },
  });

  assert.equal(first.value, 'ok-from-gemini-4-hydrogen');
  assert.equal(first.model, 'gemini-4-hydrogen');
  assert.equal(first.fallbackUsed, true);
  assert.equal(first.attempts, 2);
  assert.deepEqual(seenCalls, [
    { model: 'gemini-helium', thinkingLevel: 'minimal', timeoutMs: 11_000 },
    { model: 'gemini-4-hydrogen', thinkingLevel: 'low', timeoutMs: 12_000 },
  ]);

  // Next call within 60s goes straight to gemini-4-hydrogen without waiting on gemini-helium.
  clock += 10_000;
  const secondModels: string[] = [];
  const second = await runWithModelFallback({
    models: DEFAULT_AI_MODELS,
    tracker,
    desiredThinking: 'minimal',
    primaryTimeoutMs: 11_000,
    fallbackTimeoutMs: 12_000,
    now: () => clock,
    execute: async ({ model }) => {
      secondModels.push(model);
      return `ok-from-${model}`;
    },
  });
  assert.deepEqual(secondModels, ['gemini-4-hydrogen']);
  assert.equal(second.model, 'gemini-4-hydrogen');
  assert.equal(second.fallbackUsed, true);

  // After cooldown expires (>60s), primary gemini-helium is tried again first.
  clock += 60_000;
  const thirdModels: string[] = [];
  const third = await runWithModelFallback({
    models: DEFAULT_AI_MODELS,
    tracker,
    desiredThinking: 'minimal',
    primaryTimeoutMs: 11_000,
    now: () => clock,
    execute: async ({ model }) => {
      thirdModels.push(model);
      return `ok-from-${model}`;
    },
  });
  assert.deepEqual(thirdModels, ['gemini-helium']);
  assert.equal(third.model, 'gemini-helium');
  assert.equal(third.fallbackUsed, false);
});

test('runWithModelFallback cascades through double failure to gemini-3.5-flash-lite', async () => {
  const tracker = new ModelCooldownTracker();
  const attempted: string[] = [];

  const result = await runWithModelFallback({
    models: DEFAULT_AI_MODELS,
    tracker,
    desiredThinking: 'minimal',
    primaryTimeoutMs: 10_000,
    fallbackTimeoutMs: 12_000,
    execute: async ({ model }) => {
      attempted.push(model);
      if (model === 'gemini-helium') throw new Error('AI_TIMEOUT');
      if (model === 'gemini-4-hydrogen') {
        throw Object.assign(new Error('Service unavailable'), { status: 503 });
      }
      return { ok: true };
    },
  });

  assert.deepEqual(attempted, [
    'gemini-helium',
    'gemini-4-hydrogen',
    'gemini-3.5-flash-lite',
  ]);
  assert.equal(result.model, 'gemini-3.5-flash-lite');
  assert.equal(result.attempts, 3);
  assert.equal(result.fallbackUsed, true);
});

test('runWithModelFallback aborts immediately on 403 API key error', async () => {
  const tracker = new ModelCooldownTracker();
  const attempted: string[] = [];

  await assert.rejects(
    () =>
      runWithModelFallback({
        models: DEFAULT_AI_MODELS,
        tracker,
        desiredThinking: 'medium',
        primaryTimeoutMs: 10_000,
        execute: async ({ model }) => {
          attempted.push(model);
          throw Object.assign(new Error('API_KEY_INVALID'), { status: 403 });
        },
      }),
    /API_KEY_INVALID/,
  );

  assert.deepEqual(attempted, ['gemini-helium']);
});

test('runWithModelFallback still retries soonest-expiring model when all are cooling down', async () => {
  const clock = 5_000;
  const tracker = new ModelCooldownTracker();
  tracker.markFailed('gemini-helium', 60_000, clock);
  tracker.markFailed('gemini-4-hydrogen', 15_000, clock);
  tracker.markFailed('gemini-3.5-flash-lite', 30_000, clock);

  const ordered = tracker.orderCandidates(DEFAULT_AI_MODELS, clock);
  assert.deepEqual(ordered, [
    'gemini-4-hydrogen',
    'gemini-3.5-flash-lite',
    'gemini-helium',
  ]);
});
