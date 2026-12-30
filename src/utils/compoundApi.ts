import {
  isSafeHttpsUrl,
  normalizeCompoundQuery,
  parseExperimentalFromPugView,
  parsePubChem3DConformer,
  resolveLocalAlias,
  safeExternalUrl,
  type CompoundAiSummary,
  type CompoundRecord,
  type CompoundWikiSummary,
} from './compoundHelpers';
import {
  buildApiUrl,
  canUseAiQuizEndpoint,
  getEffectiveApiBaseUrl,
  normalizeApiBaseUrl,
} from './platform';

const ENV_API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL as string | undefined) ?? '';

export function getConfiguredApiBaseUrl(): string {
  return getEffectiveApiBaseUrl(undefined, ENV_API_BASE_URL);
}

export async function testAiServerHealth(
  candidateUrl: string,
  lang: 'vi' | 'en',
  signal?: AbortSignal,
): Promise<{ ok: boolean; baseUrl?: string; message?: string }> {
  const normalized = normalizeApiBaseUrl(candidateUrl);
  if (!normalized) {
    return {
      ok: false,
      message:
        lang === 'en'
          ? 'Please enter a valid http:// or https:// server URL.'
          : 'Vui lòng nhập URL máy chủ hợp lệ bắt đầu bằng https:// hoặc http://.',
    };
  }

  const res = await fetchJsonWithTimeout<{ ok?: boolean; service?: string }>(
    buildApiUrl('/api/health', normalized),
    { signal },
    7000,
  );
  if (res.ok && res.data?.ok && res.data?.service === 'chematlas-api') {
    return { ok: true, baseUrl: normalized };
  }

  if (res.status === 401 || res.status === 403 || res.status === 404) {
    return {
      ok: false,
      message:
        lang === 'en'
          ? `Server responded HTTP ${res.status}. Make sure you deployed ChemAtlas publicly with /api/health enabled.`
          : `Máy chủ trả về mã ${res.status}. Hãy dùng URL ChemAtlas đã Publish/Deploy công khai có bật /api/health.`,
    };
  }

  return {
    ok: false,
    message:
      lang === 'en'
        ? 'Could not reach the ChemAtlas AI server. Check your URL or internet connection.'
        : 'Không kết nối được tới máy chủ AI ChemAtlas. Hãy kiểm tra lại URL hoặc mạng.',
  };
}

const PUBCHEM_BASE = 'https://pubchem.ncbi.nlm.nih.gov/rest';
const ALLOWED_WIKI_HOSTS = ['wikipedia.org', 'wikimedia.org'] as const;

const recordCacheByQuery = new Map<string, CompoundRecord>();
const recordCacheByCid = new Map<number, CompoundRecord>();
const aiSummaryCache = new Map<string, CompoundAiSummary>();

async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 12000,
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      return { ok: false, status: res.status, data: null };
    }
    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data };
  } catch (err) {
    if (externalSignal?.aborted) {
      throw err;
    }
    return { ok: false, status: 0, data: null };
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function fetchPubChemAutocomplete(
  rawQuery: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const query = normalizeCompoundQuery(rawQuery);
  if (query.length < 2) return [];
  const lookup = resolveLocalAlias(query) ?? query;
  const url = `${PUBCHEM_BASE}/autocomplete/compound/${encodeURIComponent(lookup)}/json?limit=6`;
  const res = await fetchJsonWithTimeout<{
    dictionary_terms?: { compound?: string[] };
  }>(url, { signal }, 6000);
  if (!res.ok || !Array.isArray(res.data?.dictionary_terms?.compound)) return [];
  return res.data.dictionary_terms.compound.slice(0, 6);
}

interface PubChemPropertyTable {
  PropertyTable?: {
    Properties?: Array<{
      CID?: number;
      Title?: string;
      IUPACName?: string;
      MolecularFormula?: string;
      MolecularWeight?: string | number;
      ExactMass?: string | number;
      CanonicalSMILES?: string;
      ConnectivitySMILES?: string;
      XLogP?: number;
      TPSA?: number;
      HBondDonorCount?: number;
      HBondAcceptorCount?: number;
      Charge?: number;
    }>;
  };
}

async function fetchPubChemCore(query: string, signal?: AbortSignal) {
  const props = [
    'Title',
    'IUPACName',
    'MolecularFormula',
    'MolecularWeight',
    'ExactMass',
    'CanonicalSMILES',
    'ConnectivitySMILES',
    'XLogP',
    'TPSA',
    'HBondDonorCount',
    'HBondAcceptorCount',
    'Charge',
  ].join(',');
  const url = `${PUBCHEM_BASE}/pug/compound/name/${encodeURIComponent(query)}/property/${props}/JSON`;
  const res = await fetchJsonWithTimeout<PubChemPropertyTable>(url, { signal }, 12000);
  if (!res.ok) return { status: res.status, prop: null };
  const prop = res.data?.PropertyTable?.Properties?.[0] ?? null;
  return { status: res.status, prop };
}

async function fetchWikipediaSummaryByExactTitle(
  exactTitle: string,
  lang: 'en' | 'vi',
  signal?: AbortSignal,
): Promise<CompoundWikiSummary | null> {
  const normalizedTitle = exactTitle.trim().replace(/\s+/g, '_');
  if (!normalizedTitle) return null;
  const directUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(normalizedTitle)}`;
  const direct = await fetchJsonWithTimeout<{
    type?: string;
    title?: string;
    extract?: string;
    content_urls?: { desktop?: { page?: string } };
    thumbnail?: { source?: string };
  }>(directUrl, { signal }, 7000);

  const data = direct.ok && direct.data?.type !== 'disambiguation' ? direct.data : null;
  if (!data?.extract?.trim()) return null;
  const pageUrl = data.content_urls?.desktop?.page;
  const thumb = data.thumbnail?.source;

  return {
    lang,
    title: data.title ?? exactTitle,
    extract: data.extract.trim(),
    pageUrl: isSafeHttpsUrl(pageUrl, ALLOWED_WIKI_HOSTS)
      ? pageUrl!
      : `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(normalizedTitle)}`,
    thumbnailUrl: isSafeHttpsUrl(thumb, ALLOWED_WIKI_HOSTS) ? thumb : undefined,
  };
}

async function fetchVietnameseWikiLanglinkTitle(
  enTitle: string,
  signal?: AbortSignal,
): Promise<string | null> {
  if (!enTitle.trim()) return null;
  const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(enTitle.trim())}&prop=langlinks&lllang=vi&format=json&origin=*`;
  const res = await fetchJsonWithTimeout<{
    query?: {
      pages?: Record<string, { langlinks?: Array<{ lang?: string; '*'?: string }> }>;
    };
  }>(url, { signal }, 5000);
  if (!res.ok || !res.data?.query?.pages) return null;
  for (const page of Object.values(res.data.query.pages)) {
    const viLink = page?.langlinks?.find((link) => link.lang === 'vi');
    if (viLink && typeof viLink['*'] === 'string' && viLink['*'].trim()) {
      return viLink['*'].trim();
    }
  }
  return null;
}

async function fetchWikipediaSummary(
  title: string,
  lang: 'en' | 'vi',
  signal?: AbortSignal,
): Promise<CompoundWikiSummary | null> {
  if (!title.trim()) return null;
  // Query opensearch first (returns HTTP 200 even when no article exists) to avoid 404 console errors
  const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(title.trim())}&limit=3&namespace=0&format=json&origin=*`;
  const search = await fetchJsonWithTimeout<[string, string[]]>(searchUrl, { signal }, 6000);
  const candidates = search.ok && Array.isArray(search.data?.[1]) ? search.data[1] : [];
  if (candidates.length === 0) return null;

  const targetLower = title.trim().toLowerCase();
  const exactTitle =
    candidates.find((c) => c.toLowerCase() === targetLower) ?? candidates[0];
  if (!exactTitle) return null;

  // Ensure Vietnamese search hits actually relate to the queried English/compound term
  if (lang === 'vi' && exactTitle.toLowerCase() !== targetLower) {
    const firstWord = targetLower.split(/\s+/)[0] ?? '';
    if (firstWord.length >= 4 && !exactTitle.toLowerCase().includes(firstWord)) {
      return null;
    }
  }

  return fetchWikipediaSummaryByExactTitle(exactTitle, lang, signal);
}

async function resolveNameViaServer(
  rawQuery: string,
  lang: 'vi' | 'en',
  signal?: AbortSignal,
): Promise<string | null> {
  const baseUrl = getConfiguredApiBaseUrl();
  if (!canUseAiQuizEndpoint(undefined, baseUrl)) return null;
  const res = await fetchJsonWithTimeout<{ englishName?: string; isChemical?: boolean }>(
    buildApiUrl('/api/compound/resolve', baseUrl),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: rawQuery, lang }),
      signal,
    },
    19000,
  );
  if (!res.ok || !res.data?.isChemical || !res.data.englishName?.trim()) return null;
  return res.data.englishName.trim();
}

export type LookupErrorKind = 'empty' | 'not_found' | 'network';

export class CompoundLookupError extends Error {
  kind: LookupErrorKind;
  constructor(kind: LookupErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

export async function lookupCompound(
  rawQuery: string,
  lang: 'vi' | 'en',
  signal?: AbortSignal,
): Promise<CompoundRecord> {
  const normalized = normalizeCompoundQuery(rawQuery);
  if (!normalized) {
    throw new CompoundLookupError(
      'empty',
      lang === 'en' ? 'Please enter a compound name or formula.' : 'Vui lòng nhập tên chất hoặc công thức hóa học.',
    );
  }

  const cacheKey = normalized.toLowerCase();
  const cached = recordCacheByQuery.get(cacheKey);
  if (cached) return cached;

  const candidate = resolveLocalAlias(normalized) ?? normalized;
  let core = await fetchPubChemCore(candidate, signal);

  if (!core.prop && core.status === 404) {
    // Ask server AI to translate Vietnamese/colloquial name into PubChem English name
    const aiEnglish = await resolveNameViaServer(normalized, lang, signal);
    if (aiEnglish && aiEnglish.toLowerCase() !== candidate.toLowerCase()) {
      core = await fetchPubChemCore(aiEnglish, signal);
    }
  }

  if (!core.prop) {
    if (core.status === 0) {
      throw new CompoundLookupError(
        'network',
        lang === 'en'
          ? 'Could not reach PubChem right now. Check your internet connection and try again.'
          : 'Không thể kết nối PubChem lúc này. Vui lòng kiểm tra mạng và thử lại.',
      );
    }
    throw new CompoundLookupError(
      'not_found',
      lang === 'en'
        ? `No compound found for "${normalized}". Try an English name, IUPAC name, or CAS number.`
        : `Không tìm thấy hợp chất "${normalized}". Hãy thử tên tiếng Anh, tên IUPAC hoặc số CAS.`,
    );
  }

  const prop = core.prop;
  const cid = Number(prop.CID);
  if (!Number.isFinite(cid) || cid <= 0) {
    throw new CompoundLookupError(
      'not_found',
      lang === 'en' ? 'Invalid compound record returned.' : 'Dữ liệu hợp chất không hợp lệ.',
    );
  }

  const byCid = recordCacheByCid.get(cid);
  if (byCid) {
    recordCacheByQuery.set(cacheKey, byCid);
    return byCid;
  }

  const displayTitle = prop.Title?.trim() || prop.IUPACName?.trim() || candidate;

  // Fetch experimental annotations, 3D conformer, and Wikipedia summaries in parallel
  const [pugViewRes, conformerRes, wikiEn, initialWikiVi] = await Promise.all([
    fetchJsonWithTimeout<unknown>(
      `${PUBCHEM_BASE}/pug_view/data/compound/${cid}/JSON`,
      { signal },
      12000,
    ),
    fetchJsonWithTimeout<unknown>(
      `${PUBCHEM_BASE}/pug/compound/cid/${cid}/record/JSON?record_type=3d`,
      { signal },
      10000,
    ),
    fetchWikipediaSummary(displayTitle, 'en', signal),
    fetchWikipediaSummary(displayTitle, 'vi', signal),
  ]);

  let wikiVi = initialWikiVi;
  if (!wikiVi && wikiEn?.title) {
    const viTitle = await fetchVietnameseWikiLanglinkTitle(wikiEn.title, signal);
    if (viTitle) {
      wikiVi = await fetchWikipediaSummaryByExactTitle(viTitle, 'vi', signal);
    }
  }

  const experimental = pugViewRes.ok && pugViewRes.data
    ? parseExperimentalFromPugView(pugViewRes.data)
    : { ghsHazards: [] };

  const molecule3d = conformerRes.ok && conformerRes.data
    ? parsePubChem3DConformer(conformerRes.data)
    : null;

  const mwRaw = prop.MolecularWeight;
  const molecularWeight =
    typeof mwRaw === 'number'
      ? mwRaw.toFixed(2)
      : typeof mwRaw === 'string' && mwRaw.trim()
        ? mwRaw.trim()
        : undefined;

  const exactRaw = prop.ExactMass;
  const exactMass =
    typeof exactRaw === 'number'
      ? exactRaw.toFixed(4)
      : typeof exactRaw === 'string' && exactRaw.trim()
        ? exactRaw.trim()
        : undefined;

  const record: CompoundRecord = {
    cid,
    query: normalized,
    title: displayTitle,
    iupacName: prop.IUPACName?.trim() || undefined,
    molecularFormula: prop.MolecularFormula?.trim() || '',
    molecularWeight,
    exactMass,
    smiles: prop.CanonicalSMILES?.trim() || prop.ConnectivitySMILES?.trim() || undefined,
    xLogP: typeof prop.XLogP === 'number' ? prop.XLogP : undefined,
    tpsa: typeof prop.TPSA === 'number' ? prop.TPSA : undefined,
    hBondDonor: typeof prop.HBondDonorCount === 'number' ? prop.HBondDonorCount : undefined,
    hBondAcceptor: typeof prop.HBondAcceptorCount === 'number' ? prop.HBondAcceptorCount : undefined,
    charge: typeof prop.Charge === 'number' ? prop.Charge : undefined,
    image2dUrl: `${PUBCHEM_BASE}/pug/compound/cid/${cid}/PNG?record_type=2d&image_size=800x800`,
    image3dFallbackUrl: `${PUBCHEM_BASE}/pug/compound/cid/${cid}/PNG?record_type=3d&image_size=500x500`,
    pubchemUrl: safeExternalUrl(`https://pubchem.ncbi.nlm.nih.gov/compound/${cid}`) ?? 'https://pubchem.ncbi.nlm.nih.gov',
    experimental,
    molecule3d,
    wikiEn,
    wikiVi,
  };

  recordCacheByQuery.set(cacheKey, record);
  recordCacheByCid.set(cid, record);
  return record;
}

export function getCachedAiSummary(cid: number, lang: 'vi' | 'en'): CompoundAiSummary | null {
  return aiSummaryCache.get(`${cid}:${lang}`) ?? null;
}

export async function fetchCompoundAiSummary(
  record: CompoundRecord,
  lang: 'vi' | 'en',
  signal?: AbortSignal,
): Promise<{
  summary: CompoundAiSummary | null;
  status: 'ready' | 'unavailable';
  needsServerConfig?: boolean;
  errorMessage?: string;
}> {
  const key = `${record.cid}:${lang}`;
  const cached = aiSummaryCache.get(key);
  if (cached) {
    return { summary: cached, status: 'ready' };
  }

  const baseUrl = getConfiguredApiBaseUrl();
  if (!canUseAiQuizEndpoint(undefined, baseUrl)) {
    return {
      summary: null,
      status: 'unavailable',
      needsServerConfig: true,
      errorMessage:
        lang === 'en'
          ? 'AI summary requires connecting your ChemAtlas web server URL. Showing PubChem & Wikipedia data.'
          : 'Bản app Android offline chưa gắn URL máy chủ AI. Đang hiển thị dữ liệu gốc từ PubChem & Wikipedia.',
    };
  }

  const wikiExtract =
    lang === 'vi'
      ? record.wikiVi?.extract || record.wikiEn?.extract || ''
      : record.wikiEn?.extract || record.wikiVi?.extract || '';

  try {
    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) controller.abort();
      else signal.addEventListener('abort', onExternalAbort, { once: true });
    }
    const timer = setTimeout(() => controller.abort(), 55000);
    try {
      const res = await fetch(buildApiUrl('/api/compound/summarize', baseUrl), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          lang,
          compound: {
            title: record.title,
            iupacName: record.iupacName,
            molecularFormula: record.molecularFormula,
            molecularWeight: record.molecularWeight,
            cas: record.experimental.cas,
            boilingPoint: record.experimental.boilingPoint,
            meltingPoint: record.experimental.meltingPoint,
            density: record.experimental.density,
            solubility: record.experimental.solubility,
            appearance: record.experimental.appearance,
            ghsSignalWord: record.experimental.ghsSignalWord,
            ghsHazards: record.experimental.ghsHazards,
            wikiExtract,
          },
        }),
      });

      const payload = (await res.json().catch(() => null)) as
        | { summary?: CompoundAiSummary; error?: string }
        | null;

      if (!res.ok || !payload?.summary) {
        return {
          summary: null,
          status: 'unavailable',
          errorMessage:
            payload?.error ||
            (lang === 'en'
              ? 'AI summary is temporarily unavailable.'
              : 'Tạm thời chưa thể tạo bản tóm tắt AI.'),
        };
      }

      aiSummaryCache.set(key, payload.summary);
      return { summary: payload.summary, status: 'ready' };
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onExternalAbort);
    }
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    return {
      summary: null,
      status: 'unavailable',
      errorMessage:
        lang === 'en'
          ? 'Could not connect to AI summary service. Showing PubChem & Wikipedia data.'
          : 'Không kết nối được dịch vụ tóm tắt AI. Đang hiển thị dữ liệu gốc từ PubChem & Wikipedia.',
    };
  }
}
