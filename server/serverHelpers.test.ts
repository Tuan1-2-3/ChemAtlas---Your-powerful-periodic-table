import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  extractJsonArray,
  extractJsonObject,
  resolveClientRateLimitKey,
} from './serverHelpers.ts';

describe('serverHelpers', () => {
  it('derives rate-limit client key from req.ip rather than spoofable raw headers', () => {
    assert.equal(
      resolveClientRateLimitKey({ ip: '203.0.113.42', socket: { remoteAddress: '10.0.0.1' } }),
      '203.0.113.42',
    );
    assert.equal(
      resolveClientRateLimitKey({ ip: '', socket: { remoteAddress: '127.0.0.1' } }),
      '127.0.0.1',
    );
    assert.equal(resolveClientRateLimitKey({}), 'unknown');
  });

  it('extracts JSON arrays cleanly even with markdown fences or trailing text containing brackets', () => {
    const fenced = '```json\n[{"a":1},{"a":2}]\n```';
    assert.deepEqual(extractJsonArray(fenced), [{ a: 1 }, { a: 2 }]);

    const noisy = 'Here is the result:\n[{"prompt":"H2O [liquid]"}] Note: [end]';
    assert.deepEqual(extractJsonArray(noisy), [{ prompt: 'H2O [liquid]' }]);

    assert.throws(() => extractJsonArray('no array here'));
  });

  it('extracts JSON objects cleanly even with trailing commentary containing braces', () => {
    const fenced = '```json\n{"englishName":"aspirin","isChemical":true}\n```';
    assert.deepEqual(extractJsonObject(fenced), { englishName: 'aspirin', isChemical: true });

    const noisy = 'Output: {"name":"H2O {pure}","ok":true} extra {ignored}';
    assert.deepEqual(extractJsonObject(noisy), { name: 'H2O {pure}', ok: true });

    assert.throws(() => extractJsonObject('plain text without json'));
  });
});
