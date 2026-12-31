import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  clearCompoundApiCaches,
  CompoundLookupError,
  fetchCompoundAiSummary,
  fetchPubChemAutocomplete,
  fetchPubChemCidPreview,
  getCachedAiSummary,
  getCompoundCacheStats,
  lookupCompound,
  parseDirectCidQuery,
} from './compoundApi.ts';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('compoundApi', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearCompoundApiCaches();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearCompoundApiCaches();
  });

  it('parses direct PubChem CID queries cleanly', () => {
    assert.equal(parseDirectCidQuery('CID 2244'), 2244);
    assert.equal(parseDirectCidQuery('cid: 7749'), 7749);
    assert.equal(parseDirectCidQuery('cid-2244'), 2244);
    assert.equal(parseDirectCidQuery('PubChem CID 2244'), 2244);
    assert.equal(parseDirectCidQuery('2244'), 2244);
    assert.equal(parseDirectCidQuery('2244-60-2'), null); // CAS number, not CID
    assert.equal(parseDirectCidQuery('50-78-2'), null); // CAS number, not CID
    assert.equal(parseDirectCidQuery('0'), null);
    assert.equal(parseDirectCidQuery('aspirin'), null);
  });

  it('never hits PubChem name/CAS autocomplete for direct CID queries', async () => {
    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls++;
      return jsonResponse({ dictionary_terms: { compound: ['2244-60-2'] } });
    }) as typeof fetch;

    assert.deepEqual(await fetchPubChemAutocomplete('CID 2244'), []);
    assert.deepEqual(await fetchPubChemAutocomplete('2244'), []);
    assert.deepEqual(await fetchPubChemAutocomplete('PubChem CID 2244'), []);
    assert.equal(fetchCalls, 0);
  });

  it('fetches and caches a lightweight PubChem CID preview', async () => {
    let previewCalls = 0;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/compound/cid/2244/property/Title,MolecularFormula,IUPACName/JSON')) {
        previewCalls++;
        return jsonResponse({
          PropertyTable: {
            Properties: [{ CID: 2244, Title: 'Aspirin', MolecularFormula: 'C9H8O4' }],
          },
        });
      }
      return jsonResponse({}, 404);
    }) as typeof fetch;

    const first = await fetchPubChemCidPreview(2244);
    assert.deepEqual(first, { cid: 2244, title: 'Aspirin', molecularFormula: 'C9H8O4' });
    assert.equal(previewCalls, 1);

    const second = await fetchPubChemCidPreview(2244);
    assert.deepEqual(second, first);
    assert.equal(previewCalls, 1);
  });

  it('supports direct CID lookup and caches the compound record', async () => {
    let propertyCalls = 0;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/compound/cid/2244/property/')) {
        propertyCalls++;
        return jsonResponse({
          PropertyTable: {
            Properties: [
              {
                CID: 2244,
                Title: 'Aspirin',
                MolecularFormula: 'C9H8O4',
                MolecularWeight: '180.16',
                IUPACName: '2-acetyloxybenzoic acid',
              },
            ],
          },
        });
      }
      return jsonResponse({}, 404);
    }) as typeof fetch;

    const first = await lookupCompound('CID 2244', 'vi');
    assert.equal(first.cid, 2244);
    assert.equal(first.title, 'Aspirin');
    assert.equal(propertyCalls, 1);

    const second = await lookupCompound('CID 2244', 'vi');
    assert.equal(second.cid, 2244);
    assert.equal(propertyCalls, 1); // Served from bounded cache
    assert.equal(getCompoundCacheStats().cids, 1);
  });

  it('invokes server AI resolver on PubChem 400 and 404 errors (Bug #2 regression)', async () => {
    let resolveCalled = 0;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/compound/name/thuoc%20giam%20dau%20%2F%20aspirin/property/')) {
        return jsonResponse({ Fault: { Code: 'PUGREST.BadRequest' } }, 400);
      }
      if (url.includes('/api/compound/resolve')) {
        resolveCalled++;
        return jsonResponse({ englishName: 'aspirin', isChemical: true });
      }
      if (url.includes('/compound/name/aspirin/property/')) {
        return jsonResponse({
          PropertyTable: {
            Properties: [
              {
                CID: 2244,
                Title: 'Aspirin',
                MolecularFormula: 'C9H8O4',
                MolecularWeight: '180.16',
              },
            ],
          },
        });
      }
      return jsonResponse({}, 404);
    }) as typeof fetch;

    const record = await lookupCompound('thuoc giam dau / aspirin', 'vi');
    assert.equal(resolveCalled, 1);
    assert.equal(record.cid, 2244);
    assert.equal(record.title, 'Aspirin');
  });

  it('throws typed not_found CompoundLookupError when both PubChem and AI fail', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/compound/resolve')) {
        return jsonResponse({ englishName: '', isChemical: false });
      }
      return jsonResponse({}, 404);
    }) as typeof fetch;

    await assert.rejects(
      () => lookupCompound('definitely-not-a-chemical-xyz', 'en'),
      (err: unknown) => err instanceof CompoundLookupError && err.kind === 'not_found',
    );
  });

  it('skips AI name resolver when a direct numeric CID returns 404', async () => {
    let aiResolveCalls = 0;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/compound/resolve')) aiResolveCalls++;
      return jsonResponse({}, 404);
    }) as typeof fetch;

    await assert.rejects(
      () => lookupCompound('CID 999999999', 'vi'),
      (err: unknown) => err instanceof CompoundLookupError && err.kind === 'not_found',
    );
    assert.equal(aiResolveCalls, 0);
  });

  it('caches AI compound summaries per CID and language', async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls++;
      return jsonResponse({
        model: 'gemini-2.5-flash-lite',
        summary: {
          lang: 'vi',
          displayName: 'Aspirin',
          overview: 'Thuốc giảm đau hạ sốt.',
          appearance: 'Tinh thể trắng',
          functionalGroups: ['Este', 'Carboxyl'],
          characteristics: ['Ít tan trong nước'],
          applications: ['Giảm đau'],
          safetySummary: 'Không dùng quá liều.',
          ghsTags: ['Cảnh báo'],
          storageNote: 'Nơi khô mát.',
        },
      });
    }) as typeof fetch;

    const mockRec = {
      cid: 2244,
      query: 'aspirin',
      title: 'Aspirin',
      molecularFormula: 'C9H8O4',
      molecularWeight: '180.16',
      pubchemUrl: 'https://pubchem.ncbi.nlm.nih.gov/compound/2244',
      image2dUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/2244/PNG',
      image3dFallbackUrl: 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/2244/PNG?record_type=3d',
      experimental: { ghsHazards: [] },
      molecule3d: null,
      wikiEn: null,
      wikiVi: null,
    };

    const first = await fetchCompoundAiSummary(mockRec, 'vi');
    assert.equal(first.status, 'ready');
    assert.equal(calls, 1);
    assert.ok(getCachedAiSummary(2244, 'vi'));

    const second = await fetchCompoundAiSummary(mockRec, 'vi');
    assert.equal(second.status, 'ready');
    assert.equal(calls, 1);
  });
});
