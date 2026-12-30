export type SupportedThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

export const DEFAULT_AI_MODELS = [
  'gemini-helium',
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
] as const;

export const DEFAULT_FAST_AI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-helium',
  'gemini-4-hydrogen',
] as const;

const DEPRECATED_MODEL_PATTERNS = [
  /^gemini-1\.5-/i,
  /^gemini-2\.0-/i,
  /^gemini-pro$/i,
];

export type FallbackErrorReason = 'quota' | 'not_found' | 'transient' | 'fatal';

export interface ErrorClassification {
  retryable: boolean;
  reason: FallbackErrorReason;
  cooldownMs: number;
}

const QUOTA_COOLDOWN_MS = 60_000;
const TIMEOUT_COOLDOWN_MS = 30_000;
const TRANSIENT_COOLDOWN_MS = 20_000;
const NOT_FOUND_COOLDOWN_MS = 5 * 60_000;

export function isDeprecatedModelName(model: string): boolean {
  const trimmed = model.trim();
  if (!trimmed) return true;
  return DEPRECATED_MODEL_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * Parses an optional comma-separated override env var while preserving uniqueness
 * and rejecting deprecated/prohibited model names.
 */
export function parseConfiguredAiModels(
  envValue?: string,
  defaults: readonly string[] = DEFAULT_AI_MODELS,
): string[] {
  const rawList = (envValue ?? '')
    .split(',')
    .map((m) => m.trim())
    .filter((m) => m.length > 0 && !isDeprecatedModelName(m));

  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const model of rawList) {
    if (!seen.has(model)) {
      seen.add(model);
      deduped.push(model);
    }
  }
  return deduped.length > 0 ? deduped : [...defaults];
}

/**
 * Adapts the requested thinking_level to what each model safely accepts so
 * failover never triggers HTTP 400 INVALID_ARGUMENT (e.g. gemini-4-hydrogen does
 * not accept 'minimal').
 */
export function resolveThinkingLevelForModel(
  model: string,
  desired: SupportedThinkingLevel,
): SupportedThinkingLevel | undefined {
  const lower = model.trim().toLowerCase();
  if (
    lower === 'gemini-4-hydrogen' ||
    lower === 'gemini-4-neon' ||
    lower === 'gemini-4-argon' ||
    lower === 'gemini-4-carbon'
  ) {
    return desired === 'minimal' ? 'low' : desired;
  }
  if (lower === 'gemini-3.5-flash-lite') {
    if (desired === 'minimal') return undefined;
    if (desired === 'low') return 'low';
    return 'medium';
  }
  return desired;
}

export function classifyAiError(err: unknown): ErrorClassification {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  if (
    status === 401 ||
    status === 403 ||
    /PERMISSION_DENIED|API_KEY_INVALID|UNAUTHENTICATED/i.test(raw)
  ) {
    return { retryable: false, reason: 'fatal', cooldownMs: 0 };
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit|too many requests/i.test(raw)) {
    return { retryable: true, reason: 'quota', cooldownMs: QUOTA_COOLDOWN_MS };
  }

  if (status === 404 || /NOT_FOUND/i.test(raw)) {
    return { retryable: true, reason: 'not_found', cooldownMs: NOT_FOUND_COOLDOWN_MS };
  }

  if (
    status === 408 ||
    status === 504 ||
    /AI_TIMEOUT|DEADLINE_EXCEEDED|timeout|timed out|ETIMEDOUT/i.test(raw)
  ) {
    return { retryable: true, reason: 'transient', cooldownMs: TIMEOUT_COOLDOWN_MS };
  }

  if (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    /UNAVAILABLE|INTERNAL|overloaded|ECONNRESET|fetch failed/i.test(raw)
  ) {
    return { retryable: true, reason: 'transient', cooldownMs: TRANSIENT_COOLDOWN_MS };
  }

  if (status === 400 || /INVALID_ARGUMENT/i.test(raw)) {
    return { retryable: false, reason: 'fatal', cooldownMs: 0 };
  }

  return { retryable: true, reason: 'transient', cooldownMs: TRANSIENT_COOLDOWN_MS };
}

export class ModelCooldownTracker {
  private readonly cooldownUntil = new Map<string, number>();

  isCoolingDown(model: string, now = Date.now()): boolean {
    const until = this.cooldownUntil.get(model);
    if (until === undefined) return false;
    if (now >= until) {
      this.cooldownUntil.delete(model);
      return false;
    }
    return true;
  }

  markFailed(model: string, cooldownMs: number, now = Date.now()): void {
    if (cooldownMs <= 0) return;
    this.cooldownUntil.set(model, now + cooldownMs);
  }

  markHealthy(model: string): void {
    this.cooldownUntil.delete(model);
  }

  getRemainingMs(model: string, now = Date.now()): number {
    const until = this.cooldownUntil.get(model);
    if (until === undefined) return 0;
    const remaining = until - now;
    if (remaining <= 0) {
      this.cooldownUntil.delete(model);
      return 0;
    }
    return remaining;
  }

  orderCandidates(models: readonly string[], now = Date.now()): string[] {
    const healthy: string[] = [];
    const cooling: Array<{ model: string; remainingMs: number }> = [];

    for (const model of models) {
      const remainingMs = this.getRemainingMs(model, now);
      if (remainingMs === 0) {
        healthy.push(model);
      } else {
        cooling.push({ model, remainingMs });
      }
    }

    if (healthy.length > 0) {
      return healthy;
    }

    // Safety net: if every model is cooling down, still try them ordered by soonest expiry.
    cooling.sort((a, b) => a.remainingMs - b.remainingMs);
    return cooling.map((entry) => entry.model);
  }
}

export interface FallbackAttemptContext {
  model: string;
  attemptIndex: number;
  thinkingLevel: SupportedThinkingLevel | undefined;
  timeoutMs: number;
}

export interface FallbackResult<T> {
  value: T;
  model: string;
  fallbackUsed: boolean;
  attempts: number;
}

export interface RunWithFallbackOptions<T> {
  models: readonly string[];
  tracker: ModelCooldownTracker;
  desiredThinking: SupportedThinkingLevel;
  primaryTimeoutMs: number;
  fallbackTimeoutMs?: number;
  now?: () => number;
  onFailover?: (info: {
    failedModel: string;
    nextModel?: string;
    reason: FallbackErrorReason;
    cooldownMs: number;
    error: unknown;
  }) => void;
  execute: (ctx: FallbackAttemptContext) => Promise<T>;
}

export async function runWithModelFallback<T>(
  options: RunWithFallbackOptions<T>,
): Promise<FallbackResult<T>> {
  const nowFn = options.now ?? Date.now;
  const startNow = nowFn();
  const candidates = options.tracker.orderCandidates(options.models, startNow);
  if (candidates.length === 0) {
    throw new Error('No AI models configured.');
  }

  const fallbackTimeoutMs = options.fallbackTimeoutMs ?? options.primaryTimeoutMs;
  const primaryModel = options.models[0];
  let lastError: unknown;

  for (let i = 0; i < candidates.length; i += 1) {
    const model = candidates[i];
    const thinkingLevel = resolveThinkingLevelForModel(model, options.desiredThinking);
    const timeoutMs = i === 0 ? options.primaryTimeoutMs : fallbackTimeoutMs;

    try {
      const value = await options.execute({
        model,
        attemptIndex: i,
        thinkingLevel,
        timeoutMs,
      });
      options.tracker.markHealthy(model);
      return {
        value,
        model,
        fallbackUsed: model !== primaryModel || i > 0,
        attempts: i + 1,
      };
    } catch (err) {
      lastError = err;
      const classification = classifyAiError(err);
      if (!classification.retryable) {
        throw err;
      }
      options.tracker.markFailed(model, classification.cooldownMs, nowFn());
      const nextModel = candidates[i + 1];
      options.onFailover?.({
        failedModel: model,
        nextModel,
        reason: classification.reason,
        cooldownMs: classification.cooldownMs,
        error: err,
      });
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError ?? 'All AI models failed.'));
}
