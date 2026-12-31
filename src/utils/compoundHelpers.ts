export interface MoleculeAtom {
  id: number;
  z: number;
  x: number;
  y: number;
  zCoord: number;
}

export interface MoleculeBond {
  a1: number;
  a2: number;
  order: number;
}

export interface Molecule3DData {
  atoms: MoleculeAtom[];
  bonds: MoleculeBond[];
  radius: number;
  elementCounts: Array<{ z: number; symbol: string; count: number; color: string }>;
}

export interface CompoundExperimental {
  boilingPoint?: string;
  meltingPoint?: string;
  density?: string;
  solubility?: string;
  appearance?: string;
  cas?: string;
  ghsHazards: string[];
  ghsSignalWord?: string;
  uses?: string[];
}

export interface CompoundWikiSummary {
  lang: 'vi' | 'en';
  title: string;
  extract: string;
  pageUrl: string;
  thumbnailUrl?: string;
}

export interface CompoundRecord {
  cid: number;
  query: string;
  title: string;
  iupacName?: string;
  molecularFormula: string;
  molecularWeight?: string;
  exactMass?: string;
  smiles?: string;
  xLogP?: number;
  tpsa?: number;
  hBondDonor?: number;
  hBondAcceptor?: number;
  charge?: number;
  image2dUrl: string;
  image3dFallbackUrl: string;
  pubchemUrl: string;
  experimental: CompoundExperimental;
  molecule3d: Molecule3DData | null;
  wikiEn: CompoundWikiSummary | null;
  wikiVi: CompoundWikiSummary | null;
}

export interface CompoundAiSummary {
  lang: 'vi' | 'en';
  displayName: string;
  overview: string;
  appearance: string;
  solubility?: string;
  functionalGroups: string[];
  characteristics: string[];
  applications: string[];
  safetySummary: string;
  ghsTags: string[];
  storageNote: string;
}

export interface CompoundHistoryItem {
  cid: number;
  title: string;
  formula: string;
  query: string;
  viewedAt: number;
}

export interface CompoundPreset {
  query: string;
  labelVi: string;
  labelEn: string;
  formula: string;
}

export const COMPOUND_HISTORY_KEY = 'chematlas-compound-history-v1';
const MAX_HISTORY_ITEMS = 10;

export const COMPOUND_PRESETS: ReadonlyArray<CompoundPreset> = [
  { query: 'ethyl cyanoacetate', labelVi: 'Ethyl cyanoacetate', labelEn: 'Ethyl cyanoacetate', formula: 'C5H7NO2' },
  { query: 'aspirin', labelVi: 'Aspirin', labelEn: 'Aspirin', formula: 'C9H8O4' },
  { query: 'ethanol', labelVi: 'Ethanol (Rượu etylic)', labelEn: 'Ethanol', formula: 'C2H6O' },
  { query: 'caffeine', labelVi: 'Caffeine', labelEn: 'Caffeine', formula: 'C8H10N4O2' },
  { query: 'sulfuric acid', labelVi: 'Axit sunfuric', labelEn: 'Sulfuric acid', formula: 'H2SO4' },
  { query: 'glucose', labelVi: 'Glucose', labelEn: 'Glucose', formula: 'C6H12O6' },
];

const VI_ALIAS_ENTRIES: ReadonlyArray<[string, string]> = [
  ['axit sunfuric', 'sulfuric acid'],
  ['axit sulfuric', 'sulfuric acid'],
  ['acid sulfuric', 'sulfuric acid'],
  ['axit clohidric', 'hydrochloric acid'],
  ['axit nitric', 'nitric acid'],
  ['axit axetic', 'acetic acid'],
  ['axit photphoric', 'phosphoric acid'],
  ['axit fomic', 'formic acid'],
  ['axit citric', 'citric acid'],
  ['axit chanh', 'citric acid'],
  ['axit benzoic', 'benzoic acid'],
  ['axit oxalic', 'oxalic acid'],
  ['axit lactic', 'lactic acid'],
  ['giam an', 'acetic acid'],
  ['giam', 'acetic acid'],
  ['ruou etylic', 'ethanol'],
  ['con', 'ethanol'],
  ['etanol', 'ethanol'],
  ['ruou metylic', 'methanol'],
  ['metanol', 'methanol'],
  ['nuoc', 'water'],
  ['nuoc cat', 'water'],
  ['nuoc oxy gia', 'hydrogen peroxide'],
  ['oxy gia', 'hydrogen peroxide'],
  ['muoi an', 'sodium chloride'],
  ['xut', 'sodium hydroxide'],
  ['natri hidroxit', 'sodium hydroxide'],
  ['natri hydroxit', 'sodium hydroxide'],
  ['kali hidroxit', 'potassium hydroxide'],
  ['soda', 'sodium carbonate'],
  ['natri cacbonat', 'sodium carbonate'],
  ['natri bicacbonat', 'sodium bicarbonate'],
  ['baking soda', 'sodium bicarbonate'],
  ['da voi', 'calcium carbonate'],
  ['voi song', 'calcium oxide'],
  ['voi toi', 'calcium hydroxide'],
  ['amoniac', 'ammonia'],
  ['duong mia', 'sucrose'],
  ['glucozo', 'glucose'],
  ['glucoz', 'glucose'],
  ['fructozo', 'fructose'],
  ['benzon', 'benzene'],
  ['benzen', 'benzene'],
  ['toluen', 'toluene'],
  ['axeton', 'acetone'],
  ['anilin', 'aniline'],
  ['fomanhit', 'formaldehyde'],
  ['fomol', 'formaldehyde'],
  ['ure', 'urea'],
  ['paracetamol', 'acetaminophen'],
  ['vitamin c', 'ascorbic acid'],
  ['axit ascorbic', 'ascorbic acid'],
  ['khong khi', 'nitrogen'],
  ['khi metan', 'methane'],
  ['metan', 'methane'],
  ['etan', 'ethane'],
  ['etilen', 'ethylene'],
  ['axetilen', 'acetylene'],
  ['glyxerol', 'glycerol'],
  ['glixerol', 'glycerol'],
  ['phenol', 'phenol'],
  ['etyl axetat', 'ethyl acetate'],
  ['etyl xianoaxetat', 'ethyl cyanoacetate'],
  ['ethyl xianoaxetat', 'ethyl cyanoacetate'],
  ['dong sunfat', 'copper(II) sulfate'],
  ['sat sunfat', 'iron(II) sulfate'],
  ['bac nitrat', 'silver nitrate'],
  ['thuoc tim', 'potassium permanganate'],
  ['clorofom', 'chloroform'],
  ['cồn iot', 'iodine'],
  ['cafein', 'caffeine'],
  ['nicotin', 'nicotine'],
  ['adrenalin', 'epinephrine'],
  ['dopamin', 'dopamine'],
  ['insulin', 'insulin'],
  ['h2so4', 'sulfuric acid'],
  ['hcl', 'hydrochloric acid'],
  ['hno3', 'nitric acid'],
  ['naoh', 'sodium hydroxide'],
  ['koh', 'potassium hydroxide'],
  ['nacl', 'sodium chloride'],
  ['nahco3', 'sodium bicarbonate'],
  ['na2co3', 'sodium carbonate'],
  ['caco3', 'calcium carbonate'],
  ['nh3', 'ammonia'],
  ['h2o2', 'hydrogen peroxide'],
  ['ch3cooh', 'acetic acid'],
  ['c2h5oh', 'ethanol'],
  ['ch3oh', 'methanol'],
  ['c6h6', 'benzene'],
  ['c6h12o6', 'glucose'],
  ['c12h22o11', 'sucrose'],
  ['cuso4', 'copper(II) sulfate'],
  ['kmno4', 'potassium permanganate'],
  ['agno3', 'silver nitrate'],
  ['co2', 'carbon dioxide'],
  ['ch4', 'methane'],
];

const SUBSCRIPT_TO_ASCII: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

const ASCII_TO_SUBSCRIPT: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
};

export function stripVietnameseAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function normalizeCompoundQuery(raw: string): string {
  let text = raw.trim().slice(0, 140);
  text = text.replace(/[₀-₉]/g, (ch) => SUBSCRIPT_TO_ASCII[ch] ?? ch);
  return text.replace(/\s+/g, ' ').trim();
}

const VI_ALIAS_MAP = new Map<string, string>(
  VI_ALIAS_ENTRIES.map(([k, v]) => [stripVietnameseAccents(k).toLowerCase(), v]),
);

export function resolveLocalAlias(raw: string): string | null {
  const norm = stripVietnameseAccents(normalizeCompoundQuery(raw)).toLowerCase();
  if (!norm) return null;
  return VI_ALIAS_MAP.get(norm) ?? null;
}

export function formatFormulaSubscripts(formula: string): string {
  if (!formula) return '';
  return formula.replace(/([A-Za-z)\]])(\d+)/g, (_m, prefix: string, digits: string) => {
    const sub = digits
      .split('')
      .map((d) => ASCII_TO_SUBSCRIPT[d] ?? d)
      .join('');
    return `${prefix}${sub}`;
  });
}

const ASCII_TO_SUPERSCRIPT: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
  '+': '',
};

export function formatScientificUnits(raw: string): string {
  if (!raw) return raw;
  return raw
    .replace(/\bg\/cu\s*cm\b/gi, 'g/cm³')
    .replace(/\bcu\s*cm\b/gi, 'cm³')
    .replace(/\b(\d+(?:\.\d+)?)\s*[xX×]\s*10\^?([+-]?\d+)\b/g, (_m, base: string, exp: string) => {
      const sup = exp
        .split('')
        .map((ch) => ASCII_TO_SUPERSCRIPT[ch] ?? ch)
        .join('');
      return `${base} × 10${sup}`;
    });
}

const VI_EXACT_SIGNAL_MAP: Record<string, string> = {
  warning: 'Cảnh báo',
  danger: 'Nguy hiểm',
};

const VI_PHRASE_REPLACEMENTS: ReadonlyArray<[RegExp, string]> = [
  [/\bclear,?\s+colorless\s+liquid\b/gi, 'chất lỏng trong suốt, không màu'],
  [/\bcolorless\s+to\s+pale\s+yellow\s+liquid\b/gi, 'chất lỏng không màu đến vàng nhạt'],
  [/\bpale\s+yellow\s+liquid\b/gi, 'chất lỏng vàng nhạt'],
  [/\bcolorless\s+liquid\b/gi, 'chất lỏng không màu'],
  [/\bcolorless\s+gas\b/gi, 'chất khí không màu'],
  [/\bcolorless\s+solid\b/gi, 'chất rắn không màu'],
  [/\bwhite\s+crystalline\s+powder\b/gi, 'bột tinh thể màu trắng'],
  [/\bwhite\s+crystalline\s+solid\b/gi, 'chất rắn tinh thể màu trắng'],
  [/\bwhite\s+crystals\b/gi, 'tinh thể màu trắng'],
  [/\bwhite\s+powder\b/gi, 'bột màu trắng'],
  [/\bwhite\s+solid\b/gi, 'chất rắn màu trắng'],
  [/\byellow\s+liquid\b/gi, 'chất lỏng màu vàng'],
  [/\byellow\s+solid\b/gi, 'chất rắn màu vàng'],
  [/\bpractically\s+insoluble\s+in\s+water\b/gi, 'hầu như không tan trong nước'],
  [/\bvery\s+slightly\s+soluble\s+in\s+water\b/gi, 'rất ít tan trong nước'],
  [/\bslightly\s+soluble\s+in\s+water\b/gi, 'ít tan trong nước'],
  [/\bsparingly\s+soluble\s+in\s+water\b/gi, 'ít tan trong nước'],
  [/\bfreely\s+soluble\s+in\s+water\b/gi, 'tan rất tốt trong nước'],
  [/\bvery\s+soluble\s+in\s+water\b/gi, 'tan rất tốt trong nước'],
  [/\binsoluble\s+in\s+water\b/gi, 'không tan trong nước'],
  [/\bsoluble\s+in\s+water\b/gi, 'tan trong nước'],
  [/\bmiscible\s+with\s+water\b/gi, 'trộn lẫn được với nước'],
  [/\bpractically\s+insoluble\b/gi, 'hầu như không tan'],
  [/\bvery\s+slightly\s+soluble\b/gi, 'rất ít tan'],
  [/\bslightly\s+soluble\b/gi, 'ít tan'],
  [/\bsparingly\s+soluble\b/gi, 'ít tan'],
  [/\bfreely\s+soluble\b/gi, 'tan rất tốt'],
  [/\bvery\s+soluble\b/gi, 'tan rất tốt'],
  [/\binsoluble\s+in\b/gi, 'không tan trong'],
  [/\bsoluble\s+in\b/gi, 'tan trong'],
  [/\bmiscible\s+with\b/gi, 'trộn lẫn với'],
  [/\binsoluble\b/gi, 'không tan'],
  [/\bsoluble\b/gi, 'tan được'],
  [/\bmiscible\b/gi, 'trộn lẫn được'],
  [/\bin\s+water\b/gi, 'trong nước'],
  [/\bin\s+ethanol\b/gi, 'trong ethanol'],
  [/\bin\s+alcohol\b/gi, 'trong cồn'],
  [/\bin\s+ether\b/gi, 'trong ether'],
  [/\bin\s+acetone\b/gi, 'trong acetone'],
  [/\bin\s+benzene\b/gi, 'trong benzene'],
  [/\bin\s+chloroform\b/gi, 'trong chloroform'],
  [/\bless\s+dense\s+than\s+water\b/gi, 'nhẹ hơn nước'],
  [/\bdenser\s+than\s+water\b/gi, 'nặng hơn nước'],
  [/\blighter\s+than\s+water\b/gi, 'nhẹ hơn nước'],
  [/\bheavier\s+than\s+water\b/gi, 'nặng hơn nước'],
  [/\blighter\s+than\s+air\b/gi, 'nhẹ hơn không khí'],
  [/\bheavier\s+than\s+air\b/gi, 'nặng hơn không khí'],
  [/\bwill\s+sink\b/gi, 'sẽ chìm'],
  [/\bwill\s+float\b/gi, 'sẽ nổi'],
  [/\bsinks\s+in\s+water\b/gi, 'chìm trong nước'],
  [/\bfloats\s+(?:on|in)\s+water\b/gi, 'nổi trên nước'],
  [/\bdecomposes\s+on\s+heating\b/gi, 'phân hủy khi đun nóng'],
  [/\broom\s+temperature\b/gi, 'nhiệt độ thường'],
  [/\bdeg\s*C\b/gi, '°C'],
  [/\bdeg\s*F\b/gi, '°F'],
  [/\bmm\s+Hg\b/g, 'mmHg'],
  [/\bsublimes\b/gi, 'thăng hoa'],
  [/\bdecomposes\b/gi, 'phân hủy'],
  [/\bodorl?ess\b/gi, 'không mùi'],
  [/\bat\s+(?=-?\d|nhiệt\s+độ\s+thường)/gi, 'ở '],
];

export function localizePhysicalPhrase(
  raw: string | undefined,
  lang: 'vi' | 'en',
): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || lang === 'en') return trimmed;

  const exactSignal = VI_EXACT_SIGNAL_MAP[trimmed.toLowerCase()];
  if (exactSignal) return exactSignal;

  let out = trimmed;
  for (const [pattern, replacement] of VI_PHRASE_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  out = out.replace(/\s+/g, ' ').trim();
  if (/^[a-zà-ỹ]/.test(out) && /^[A-Z]/.test(trimmed)) {
    out = out.charAt(0).toUpperCase() + out.slice(1);
  }
  return out;
}

export interface CropBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function findContentBoundingBox(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  bgTolerance = 14,
  paddingRatio = 0.06,
): CropBounds | null {
  if (width <= 0 || height <= 0 || pixels.length < width * height * 4) return null;

  const bgR = pixels[0];
  const bgG = pixels[1];
  const bgB = pixels[2];
  const bgA = pixels[3];

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width * 4;
    for (let x = 0; x < width; x++) {
      const i = rowOffset + x * 4;
      const a = pixels[i + 3];
      if (bgA < 16) {
        if (a <= 16) continue;
      } else {
        if (a <= 16) continue;
        const dr = Math.abs(pixels[i] - bgR);
        const dg = Math.abs(pixels[i + 1] - bgG);
        const db = Math.abs(pixels[i + 2] - bgB);
        if (dr <= bgTolerance && dg <= bgTolerance && db <= bgTolerance) continue;
      }
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const contentW = maxX - minX + 1;
  const contentH = maxY - minY + 1;
  const pad = Math.max(8, Math.round(Math.max(contentW, contentH) * paddingRatio));

  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  const right = Math.min(width, maxX + 1 + pad);
  const bottom = Math.min(height, maxY + 1 + pad);

  return {
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, bottom - y),
  };
}

export function isSafeHttpsUrl(
  rawUrl: string | undefined | null,
  allowedHostSuffixes?: readonly string[],
): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (allowedHostSuffixes && allowedHostSuffixes.length > 0) {
      const host = parsed.hostname.toLowerCase();
      return allowedHostSuffixes.some(
        (suffix) => host === suffix || host.endsWith(`.${suffix}`),
      );
    }
    return true;
  } catch {
    return false;
  }
}

export function safeExternalUrl(rawUrl: string | undefined | null): string | undefined {
  return isSafeHttpsUrl(rawUrl) ? rawUrl! : undefined;
}

export function extractFirstCasNumber(texts: readonly string[]): string | undefined {
  const casRegex = /\b(\d{2,7}-\d{2}-\d)\b/;
  for (const t of texts) {
    const m = casRegex.exec(t);
    if (m) return m[1];
  }
  return undefined;
}

interface PugViewNode {
  TOCHeading?: string;
  Information?: Array<{
    Name?: string;
    Value?: {
      StringWithMarkup?: Array<{ String?: string }>;
      Number?: number[];
      Unit?: string;
    };
  }>;
  Section?: PugViewNode[];
}

export function collectPugViewStrings(
  root: unknown,
  headingFilter?: RegExp,
  maxItems = 12,
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();

  const pushStr = (s: string) => {
    const cleaned = s.replace(/\s+/g, ' ').trim();
    if (!cleaned || seen.has(cleaned) || out.length >= maxItems) return;
    seen.add(cleaned);
    out.push(cleaned);
  };

  const walk = (node: PugViewNode | undefined, matched: boolean) => {
    if (!node || out.length >= maxItems) return;
    const isMatch =
      matched ||
      !headingFilter ||
      (typeof node.TOCHeading === 'string' && headingFilter.test(node.TOCHeading));

    if (isMatch && Array.isArray(node.Information)) {
      for (const info of node.Information) {
        if (out.length >= maxItems) break;
        const val = info.Value;
        if (!val) continue;
        if (Array.isArray(val.StringWithMarkup)) {
          for (const item of val.StringWithMarkup) {
            if (typeof item?.String === 'string') {
              pushStr(item.String);
            }
          }
        } else if (Array.isArray(val.Number) && val.Number.length > 0) {
          const unit = val.Unit ? ` ${val.Unit}` : '';
          pushStr(`${val.Number[0]}${unit}`);
        }
      }
    }

    if (Array.isArray(node.Section)) {
      for (const child of node.Section) {
        walk(child, isMatch);
      }
    }
  };

  const record = (root as { Record?: PugViewNode } | null)?.Record;
  walk(record, !headingFilter);
  return out;
}

export function pickConciseProperty(values: readonly string[], maxLen = 72): string | undefined {
  if (values.length === 0) return undefined;
  const preferred =
    values.find((v) => /°C|°F|\bK\b|g\/cm|g\/mL|mg\/mL|g\/L/i.test(v) && v.length <= maxLen) ??
    values.find((v) => v.length <= maxLen) ??
    values[0];
  return preferred.length > maxLen ? `${preferred.slice(0, maxLen - 1).trim()}…` : preferred;
}

export function parseExperimentalFromPugView(payload: unknown): CompoundExperimental {
  const bpList = collectPugViewStrings(payload, /^Boiling Point$/i, 6).map(formatScientificUnits);
  const mpList = collectPugViewStrings(payload, /^Melting Point$/i, 6).map(formatScientificUnits);
  const densityList = collectPugViewStrings(payload, /^Density$/i, 6).map(formatScientificUnits);
  const solList = collectPugViewStrings(payload, /^Solubility$/i, 4).map(formatScientificUnits);
  const appList = collectPugViewStrings(payload, /^Color\/Form$/i, 4);
  const casList = collectPugViewStrings(payload, /^CAS$/i, 6);
  const ghsStatements = collectPugViewStrings(payload, /GHS Hazard Statements/i, 8);
  const ghsSignals = collectPugViewStrings(payload, /^Signal$/i, 2);
  const useList = collectPugViewStrings(payload, /^(?:Uses|Use and Manufacturing)$/i, 4)
    .map(formatScientificUnits)
    .map((s) => (s.length > 180 ? `${s.slice(0, 179).trim()}…` : s));

  return {
    boilingPoint: pickConciseProperty(bpList, 64),
    meltingPoint: pickConciseProperty(mpList, 64),
    density: pickConciseProperty(densityList, 64),
    solubility: pickConciseProperty(solList, 96),
    appearance: pickConciseProperty(appList, 96),
    cas: extractFirstCasNumber(casList) ?? pickConciseProperty(casList, 24),
    ghsHazards: ghsStatements.slice(0, 6).map((s) => (s.length > 140 ? `${s.slice(0, 139)}…` : s)),
    ghsSignalWord: ghsSignals[0],
    uses: useList.slice(0, 3),
  };
}

export interface CpkStyle {
  symbol: string;
  color: string;
  stroke: string;
  radius: number;
  /** Van der Waals radius in Ångströms for Space-Filling (CPK) mode */
  vdwRadius: number;
}

const CPK_TABLE: Record<number, CpkStyle> = {
  1: { symbol: 'H', color: '#f8fafc', stroke: '#94a3b8', radius: 0.28, vdwRadius: 1.2 },
  5: { symbol: 'B', color: '#fca5a5', stroke: '#b91c1c', radius: 0.42, vdwRadius: 1.92 },
  6: { symbol: 'C', color: '#475569', stroke: '#1e293b', radius: 0.44, vdwRadius: 1.7 },
  7: { symbol: 'N', color: '#2563eb', stroke: '#1e3a8a', radius: 0.41, vdwRadius: 1.55 },
  8: { symbol: 'O', color: '#dc2626', stroke: '#7f1d1d', radius: 0.4, vdwRadius: 1.52 },
  9: { symbol: 'F', color: '#22c55e', stroke: '#14532d', radius: 0.36, vdwRadius: 1.47 },
  11: { symbol: 'Na', color: '#8b5cf6', stroke: '#4c1d95', radius: 0.5, vdwRadius: 2.27 },
  12: { symbol: 'Mg', color: '#16a34a', stroke: '#14532d', radius: 0.48, vdwRadius: 1.73 },
  14: { symbol: 'Si', color: '#d97706', stroke: '#78350f', radius: 0.48, vdwRadius: 2.1 },
  15: { symbol: 'P', color: '#f97316', stroke: '#9a3412', radius: 0.46, vdwRadius: 1.8 },
  16: { symbol: 'S', color: '#eab308', stroke: '#854d0e', radius: 0.46, vdwRadius: 1.8 },
  17: { symbol: 'Cl', color: '#10b981', stroke: '#064e3b', radius: 0.44, vdwRadius: 1.75 },
  19: { symbol: 'K', color: '#7c3aed', stroke: '#4c1d95', radius: 0.52, vdwRadius: 2.75 },
  20: { symbol: 'Ca', color: '#059669', stroke: '#064e3b', radius: 0.52, vdwRadius: 2.31 },
  26: { symbol: 'Fe', color: '#ea580c', stroke: '#7c2d12', radius: 0.48, vdwRadius: 2.0 },
  29: { symbol: 'Cu', color: '#c2410c', stroke: '#7c2d12', radius: 0.48, vdwRadius: 1.4 },
  35: { symbol: 'Br', color: '#991b1b', stroke: '#450a0a', radius: 0.48, vdwRadius: 1.85 },
  53: { symbol: 'I', color: '#6b21a8', stroke: '#3b0764', radius: 0.52, vdwRadius: 1.98 },
};

const CPK_FALLBACK: CpkStyle = {
  symbol: 'X',
  color: '#0d9488',
  stroke: '#115e59',
  radius: 0.45,
  vdwRadius: 1.8,
};

export function getCpkStyle(atomicNumber: number): CpkStyle {
  return CPK_TABLE[atomicNumber] ?? { ...CPK_FALLBACK, symbol: `Z${atomicNumber}` };
}

export const MOLECULE_ZOOM_MIN = 0.6;
export const MOLECULE_ZOOM_MAX = 2.2;

export function clampMoleculeZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.max(MOLECULE_ZOOM_MIN, Math.min(MOLECULE_ZOOM_MAX, Math.round(zoom * 100) / 100));
}

export function computePinchZoom(startZoom: number, startDist: number, currentDist: number): number {
  if (!Number.isFinite(startDist) || startDist <= 4 || !Number.isFinite(currentDist) || currentDist <= 0) {
    return clampMoleculeZoom(startZoom);
  }
  return clampMoleculeZoom(startZoom * (currentDist / startDist));
}

export function parsePubChem3DConformer(payload: unknown): Molecule3DData | null {
  const compound = (
    payload as {
      PC_Compounds?: Array<{
        atoms?: { aid?: number[]; element?: number[] };
        bonds?: { aid1?: number[]; aid2?: number[]; order?: number[] };
        coords?: Array<{
          type?: number[];
          conformers?: Array<{ x?: number[]; y?: number[]; z?: number[] }>;
        }>;
      }>;
    } | null
  )?.PC_Compounds?.[0];

  if (!compound?.atoms?.aid || !compound.atoms.element) return null;
  const conformer = compound.coords?.[0]?.conformers?.[0];
  if (!conformer?.x || !conformer?.y) return null;

  const { aid, element } = compound.atoms;
  const xs = conformer.x;
  const ys = conformer.y;
  const zs = conformer.z ?? xs.map(() => 0);
  const count = Math.min(aid.length, element.length, xs.length, ys.length, zs.length);
  if (count === 0 || count > 240) return null;

  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < count; i++) {
    cx += xs[i];
    cy += ys[i];
    cz += zs[i];
  }
  cx /= count;
  cy /= count;
  cz /= count;

  const atoms: MoleculeAtom[] = [];
  const countsMap = new Map<number, number>();
  let maxR = 1;

  for (let i = 0; i < count; i++) {
    const x = xs[i] - cx;
    const y = ys[i] - cy;
    const zCoord = zs[i] - cz;
    const d = Math.hypot(x, y, zCoord);
    if (d > maxR) maxR = d;
    atoms.push({ id: aid[i], z: element[i], x, y, zCoord });
    countsMap.set(element[i], (countsMap.get(element[i]) ?? 0) + 1);
  }

  const bonds: MoleculeBond[] = [];
  if (compound.bonds?.aid1 && compound.bonds.aid2) {
    const bCount = Math.min(compound.bonds.aid1.length, compound.bonds.aid2.length);
    for (let i = 0; i < bCount; i++) {
      bonds.push({
        a1: compound.bonds.aid1[i],
        a2: compound.bonds.aid2[i],
        order: compound.bonds.order?.[i] ?? 1,
      });
    }
  }

  const elementCounts = Array.from(countsMap.entries())
    .sort((a, b) => {
      if (a[0] === 6) return -1;
      if (b[0] === 6) return 1;
      if (a[0] === 1) return 1;
      if (b[0] === 1) return -1;
      return b[1] - a[1];
    })
    .map(([z, cnt]) => {
      const style = getCpkStyle(z);
      return { z, symbol: style.symbol, count: cnt, color: style.color };
    });

  return { atoms, bonds, radius: maxR + 0.65, elementCounts };
}

export interface ProjectedPoint {
  sx: number;
  sy: number;
  rx: number;
  ry: number;
  z: number;
  scale: number;
}

export interface ClippedBondSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  sinTheta: number;
}

/**
 * Computes the exact 2D screen segment for a 3D bond connecting two projected
 * atom spheres so the stick emerges cleanly from the back sphere's visible
 * front surface (never overlapping across the sphere's face when viewed flat)
 * and terminates cleanly inside the front sphere (which draws on top).
 */
export function computeClippedBondSegment(
  p1: ProjectedPoint,
  r1: number,
  p2: ProjectedPoint,
  r2: number,
  lateralOffset: number,
  strokeWidth: number,
): ClippedBondSegment | null {
  // Orient from back atom (smaller z, drawn first) to front atom (larger z, drawn after bond)
  const firstIsBack = p1.z <= p2.z;
  const back = firstIsBack ? p1 : p2;
  const front = firstIsBack ? p2 : p1;
  const rb = firstIsBack ? r1 : r2;
  const rf = firstIsBack ? r2 : r1;
  const off = firstIsBack ? lateralOffset : -lateralOffset;

  const dx = front.sx - back.sx;
  const dy = front.sy - back.sy;
  const len2d = Math.hypot(dx, dy);
  if (len2d < 0.5) return null;

  const ux = dx / len2d;
  const uy = dy / len2d;
  const nx = -uy;
  const ny = ux;

  // 3D foreshortening angle: sin(theta) = 1 when bond lies flat in screen plane, 0 when pointing straight at viewer
  const dx3 = front.rx - back.rx;
  const dy3 = front.ry - back.ry;
  const dz3 = front.z - back.z;
  const len3d = Math.hypot(dx3, dy3, dz3);
  const sinTheta = len3d > 1e-6 ? Math.min(1, Math.hypot(dx3, dy3) / len3d) : 1;

  // Account for chord shortening when a double/triple bond rod is laterally offset from sphere center
  const effRb = Math.sqrt(Math.max(0, rb * rb - off * off));
  const effRf = Math.sqrt(Math.max(0, rf * rf - off * off));

  // Trim start so the round stroke cap kisses the back sphere's 3D surface without painting over its face
  const tStart = effRb * sinTheta + strokeWidth * 0.38 * Math.pow(sinTheta, 3);
  // Stop inside the front sphere (drawn later) so it never overshoots behind the front sphere
  const tEnd = len2d - Math.max(0, effRf * 0.35);

  if (tEnd <= tStart + 0.5) return null;

  return {
    x1: back.sx + nx * off + ux * tStart,
    y1: back.sy + ny * off + uy * tStart,
    x2: back.sx + nx * off + ux * tEnd,
    y2: back.sy + ny * off + uy * tEnd,
    sinTheta,
  };
}

export function rotatePoint3D(
  x: number,
  y: number,
  z: number,
  rotX: number,
  rotY: number,
): { rx: number; ry: number; rz: number } {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  return { rx: x1, ry: y2, rz: z2 };
}

export function projectMolecule3D(
  data: Molecule3DData,
  width: number,
  height: number,
  rotX: number,
  rotY: number,
  zoom = 1,
): Map<number, ProjectedPoint> {
  const safeZoom = clampMoleculeZoom(zoom);
  const fov = Math.max(data.radius * 3.4, 8);
  const baseScale = ((Math.min(width, height) * 0.44) / Math.max(data.radius, 1)) * safeZoom;
  const cx = width / 2;
  const cy = height / 2;
  const out = new Map<number, ProjectedPoint>();

  for (const atom of data.atoms) {
    const { rx, ry, rz } = rotatePoint3D(atom.x, atom.y, atom.zCoord, rotX, rotY);
    const perspective = fov / Math.max(fov - rz, 1.5);
    out.set(atom.id, {
      sx: cx + rx * baseScale * perspective,
      sy: cy - ry * baseScale * perspective,
      rx,
      ry,
      z: rz,
      scale: perspective * safeZoom,
    });
  }
  return out;
}

/**
 * Softly thickens thin ~1px anti-aliased strokes in white-background skeletal
 * formula PNGs so vertical/diagonal bonds never vanish when downscaled on mobile
 * screens or inverted for Dark Mode. Pure white regions stay untouched and true
 * CPK heteroatom hues (O red, N blue, S yellow, etc.) are preserved.
 */
export function reinforceThinStrokes(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  strength = 0.65,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(new ArrayBuffer(data.length));
  out.set(data);
  if (width < 3 || height < 3 || strength <= 0) return out;
  const k = Math.min(1, strength);
  const rowStride = width * 4;

  for (let y = 1; y < height - 1; y += 1) {
    const rowOff = y * rowStride;
    for (let x = 1; x < width - 1; x += 1) {
      const idx = rowOff + x * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const curLum = r * 0.299 + g * 0.587 + b * 0.114;
      // Already solid ink — leave as-is to preserve crisp atom letterforms.
      if (curLum < 60) continue;

      const neighbors = [idx - 4, idx + 4, idx - rowStride, idx + rowStride];
      let bestIdx = idx;
      let minLum = curLum;
      for (const nIdx of neighbors) {
        const nr = data[nIdx];
        const ng = data[nIdx + 1];
        const nb = data[nIdx + 2];
        const nLum = nr * 0.299 + ng * 0.587 + nb * 0.114;
        if (nLum < minLum) {
          minLum = nLum;
          bestIdx = nIdx;
        }
      }

      if (bestIdx !== idx && curLum - minLum > 24) {
        out[idx] = Math.round(r + (data[bestIdx] - r) * k);
        out[idx + 1] = Math.round(g + (data[bestIdx + 1] - g) * k);
        out[idx + 2] = Math.round(b + (data[bestIdx + 2] - b) * k);
      }
    }
  }
  return out;
}

export function loadCompoundHistory(): CompoundHistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(COMPOUND_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CompoundHistoryItem =>
          Boolean(item) &&
          typeof item.cid === 'number' &&
          Number.isFinite(item.cid) &&
          typeof item.title === 'string' &&
          typeof item.formula === 'string' &&
          typeof item.query === 'string',
      )
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function mergeCompoundHistory(
  existing: readonly CompoundHistoryItem[],
  entry: Omit<CompoundHistoryItem, 'viewedAt'>,
  now = Date.now(),
): CompoundHistoryItem[] {
  const next: CompoundHistoryItem = {
    cid: entry.cid,
    title: entry.title.slice(0, 80),
    formula: entry.formula.slice(0, 40),
    query: entry.query.slice(0, 120),
    viewedAt: now,
  };
  return [next, ...existing.filter((item) => item.cid !== entry.cid)].slice(0, MAX_HISTORY_ITEMS);
}

export function saveCompoundHistory(items: readonly CompoundHistoryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COMPOUND_HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // Ignore storage quota errors
  }
}

/* =====================================================================
   Offline-Ready Local Compound Favorites (max 30 lightweight snapshots)
   ===================================================================== */

export const COMPOUND_FAVORITES_KEY = 'chematlas-compound-favorites-v1';
export const MAX_FAVORITE_ITEMS = 30;

export interface CompoundFavoriteItem {
  cid: number;
  query: string;
  title: string;
  iupacName?: string;
  molecularFormula: string;
  molecularWeight?: string;
  exactMass?: string;
  smiles?: string;
  xLogP?: number;
  tpsa?: number;
  hBondDonor?: number;
  hBondAcceptor?: number;
  charge?: number;
  cas?: string;
  boilingPoint?: string;
  meltingPoint?: string;
  density?: string;
  appearance?: string;
  solubility?: string;
  ghsSignalWord?: string;
  ghsHazards: string[];
  savedAt: number;
}

export function toCompoundFavorite(
  record: CompoundRecord,
  displayName?: string,
  now = Date.now(),
): CompoundFavoriteItem {
  return {
    cid: record.cid,
    query: (record.query || record.title).slice(0, 120),
    title: (displayName?.trim() || record.title).slice(0, 100),
    iupacName: record.iupacName?.slice(0, 180),
    molecularFormula: record.molecularFormula.slice(0, 48),
    molecularWeight: record.molecularWeight?.slice(0, 32),
    exactMass: record.exactMass?.slice(0, 32),
    smiles: record.smiles?.slice(0, 260),
    xLogP: record.xLogP,
    tpsa: record.tpsa,
    hBondDonor: record.hBondDonor,
    hBondAcceptor: record.hBondAcceptor,
    charge: record.charge,
    cas: record.experimental.cas?.slice(0, 32),
    boilingPoint: record.experimental.boilingPoint?.slice(0, 64),
    meltingPoint: record.experimental.meltingPoint?.slice(0, 64),
    density: record.experimental.density?.slice(0, 64),
    appearance: record.experimental.appearance?.slice(0, 96),
    solubility: record.experimental.solubility?.slice(0, 96),
    ghsSignalWord: record.experimental.ghsSignalWord?.slice(0, 32),
    ghsHazards: record.experimental.ghsHazards.slice(0, 4).map((h) => h.slice(0, 120)),
    savedAt: now,
  };
}

export function favoriteToOfflineRecord(fav: CompoundFavoriteItem): CompoundRecord {
  const pubchemRest = 'https://pubchem.ncbi.nlm.nih.gov/rest';
  return {
    cid: fav.cid,
    query: fav.query,
    title: fav.title,
    iupacName: fav.iupacName,
    molecularFormula: fav.molecularFormula,
    molecularWeight: fav.molecularWeight,
    exactMass: fav.exactMass,
    smiles: fav.smiles,
    xLogP: fav.xLogP,
    tpsa: fav.tpsa,
    hBondDonor: fav.hBondDonor,
    hBondAcceptor: fav.hBondAcceptor,
    charge: fav.charge,
    image2dUrl: `${pubchemRest}/pug/compound/cid/${fav.cid}/PNG?record_type=2d&image_size=800x800`,
    image3dFallbackUrl: `${pubchemRest}/pug/compound/cid/${fav.cid}/PNG?record_type=3d&image_size=500x500`,
    pubchemUrl: `https://pubchem.ncbi.nlm.nih.gov/compound/${fav.cid}`,
    experimental: {
      cas: fav.cas,
      boilingPoint: fav.boilingPoint,
      meltingPoint: fav.meltingPoint,
      density: fav.density,
      appearance: fav.appearance,
      solubility: fav.solubility,
      ghsSignalWord: fav.ghsSignalWord,
      ghsHazards: Array.isArray(fav.ghsHazards) ? fav.ghsHazards : [],
    },
    molecule3d: null,
    wikiEn: null,
    wikiVi: null,
  };
}

export function isCompoundFavorited(
  favorites: readonly CompoundFavoriteItem[],
  cid: number | null | undefined,
): boolean {
  if (typeof cid !== 'number' || !Number.isFinite(cid)) return false;
  return favorites.some((item) => item.cid === cid);
}

export function toggleCompoundFavorite(
  existing: readonly CompoundFavoriteItem[],
  record: CompoundRecord,
  displayName?: string,
  now = Date.now(),
): { items: CompoundFavoriteItem[]; favorited: boolean } {
  if (existing.some((item) => item.cid === record.cid)) {
    return {
      items: existing.filter((item) => item.cid !== record.cid),
      favorited: false,
    };
  }
  const entry = toCompoundFavorite(record, displayName, now);
  return {
    items: [entry, ...existing.filter((item) => item.cid !== record.cid)].slice(0, MAX_FAVORITE_ITEMS),
    favorited: true,
  };
}

export function loadCompoundFavorites(storage?: Pick<Storage, 'getItem'> | null): CompoundFavoriteItem[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!store) return [];
  try {
    const raw = store.getItem(COMPOUND_FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<number>();
    const out: CompoundFavoriteItem[] = [];
    for (const item of parsed) {
      if (
        !item ||
        typeof item !== 'object' ||
        typeof item.cid !== 'number' ||
        !Number.isFinite(item.cid) ||
        item.cid <= 0 ||
        seen.has(item.cid) ||
        typeof item.title !== 'string' ||
        typeof item.molecularFormula !== 'string'
      ) {
        continue;
      }
      seen.add(item.cid);
      out.push({
        cid: item.cid,
        query: typeof item.query === 'string' && item.query.trim() ? item.query.slice(0, 120) : item.title.slice(0, 120),
        title: item.title.slice(0, 100),
        iupacName: typeof item.iupacName === 'string' ? item.iupacName.slice(0, 180) : undefined,
        molecularFormula: item.molecularFormula.slice(0, 48),
        molecularWeight: typeof item.molecularWeight === 'string' ? item.molecularWeight.slice(0, 32) : undefined,
        exactMass: typeof item.exactMass === 'string' ? item.exactMass.slice(0, 32) : undefined,
        smiles: typeof item.smiles === 'string' ? item.smiles.slice(0, 260) : undefined,
        xLogP: typeof item.xLogP === 'number' ? item.xLogP : undefined,
        tpsa: typeof item.tpsa === 'number' ? item.tpsa : undefined,
        hBondDonor: typeof item.hBondDonor === 'number' ? item.hBondDonor : undefined,
        hBondAcceptor: typeof item.hBondAcceptor === 'number' ? item.hBondAcceptor : undefined,
        charge: typeof item.charge === 'number' ? item.charge : undefined,
        cas: typeof item.cas === 'string' ? item.cas.slice(0, 32) : undefined,
        boilingPoint: typeof item.boilingPoint === 'string' ? item.boilingPoint.slice(0, 64) : undefined,
        meltingPoint: typeof item.meltingPoint === 'string' ? item.meltingPoint.slice(0, 64) : undefined,
        density: typeof item.density === 'string' ? item.density.slice(0, 64) : undefined,
        appearance: typeof item.appearance === 'string' ? item.appearance.slice(0, 96) : undefined,
        solubility: typeof item.solubility === 'string' ? item.solubility.slice(0, 96) : undefined,
        ghsSignalWord: typeof item.ghsSignalWord === 'string' ? item.ghsSignalWord.slice(0, 32) : undefined,
        ghsHazards: Array.isArray(item.ghsHazards)
          ? item.ghsHazards.filter((h: unknown): h is string => typeof h === 'string').slice(0, 4)
          : [],
        savedAt: typeof item.savedAt === 'number' && Number.isFinite(item.savedAt) ? item.savedAt : 0,
      });
      if (out.length >= MAX_FAVORITE_ITEMS) break;
    }
    return out;
  } catch {
    return [];
  }
}

export function saveCompoundFavorites(
  items: readonly CompoundFavoriteItem[],
  storage?: Pick<Storage, 'setItem'> | null,
): boolean {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!store) return false;
  const trimmed = items.slice(0, MAX_FAVORITE_ITEMS);
  try {
    store.setItem(COMPOUND_FAVORITES_KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    // Quota fallback: keep most recent 12 items with compact fields
    try {
      const compact = trimmed.slice(0, 12).map((item) => ({
        cid: item.cid,
        query: item.query,
        title: item.title,
        molecularFormula: item.molecularFormula,
        molecularWeight: item.molecularWeight,
        cas: item.cas,
        ghsHazards: [],
        savedAt: item.savedAt,
      }));
      store.setItem(COMPOUND_FAVORITES_KEY, JSON.stringify(compact));
      return true;
    } catch {
      return false;
    }
  }
}

/* =====================================================================
   Unified Quick Search Compound Matcher (Favorites + History + Aliases)
   ===================================================================== */

export interface LocalCompoundMatch {
  query: string;
  label: string;
  formula?: string;
  cid?: number;
  source: 'favorite' | 'history' | 'preset' | 'alias';
}

export function searchLocalCompounds(
  rawQuery: string,
  favorites: readonly CompoundFavoriteItem[],
  history: readonly CompoundHistoryItem[],
  lang: 'vi' | 'en',
  limit = 5,
): LocalCompoundMatch[] {
  const normalized = normalizeCompoundQuery(rawQuery);
  const needle = stripVietnameseAccents(normalized).toLowerCase();
  if (!needle) return [];

  const results: Array<{ score: number; match: LocalCompoundMatch }> = [];
  const seenKeys = new Set<string>();

  const pushUnique = (key: string, score: number, match: LocalCompoundMatch) => {
    const dedup = key.toLowerCase();
    if (seenKeys.has(dedup)) return;
    seenKeys.add(dedup);
    results.push({ score, match });
  };

  const scoreText = (haystack: string): number => {
    const norm = stripVietnameseAccents(haystack).toLowerCase();
    if (!norm) return 0;
    if (norm === needle) return 100;
    if (norm.startsWith(needle)) return 80;
    if (norm.includes(needle)) return 50;
    return 0;
  };

  // 1. Saved Favorites (highest priority)
  for (const fav of favorites) {
    const s = Math.max(
      scoreText(fav.title),
      scoreText(fav.query),
      scoreText(fav.molecularFormula),
      scoreText(fav.cas ?? ''),
      scoreText(fav.iupacName ?? ''),
    );
    if (s > 0) {
      pushUnique(`cid:${fav.cid}`, s + 30, {
        query: fav.query || fav.title,
        label: fav.title,
        formula: fav.molecularFormula,
        cid: fav.cid,
        source: 'favorite',
      });
    }
  }

  // 2. Recent History
  for (const item of history) {
    const s = Math.max(scoreText(item.title), scoreText(item.query), scoreText(item.formula));
    if (s > 0) {
      pushUnique(`cid:${item.cid}`, s + 20, {
        query: item.query || item.title,
        label: item.title,
        formula: item.formula,
        cid: item.cid,
        source: 'history',
      });
    }
  }

  // 3. Curated Presets
  for (const preset of COMPOUND_PRESETS) {
    const s = Math.max(
      scoreText(preset.labelVi),
      scoreText(preset.labelEn),
      scoreText(preset.query),
      scoreText(preset.formula),
    );
    if (s > 0) {
      pushUnique(`q:${preset.query}`, s + 12, {
        query: preset.query,
        label: lang === 'en' ? preset.labelEn : preset.labelVi,
        formula: preset.formula,
        source: 'preset',
      });
    }
  }

  // 4. Local Vietnamese/English/Formula Aliases
  for (const [alias, englishName] of VI_ALIAS_ENTRIES) {
    const s = Math.max(scoreText(alias), scoreText(englishName));
    if (s > 0) {
      const displayLabel =
        lang === 'en'
          ? englishName.charAt(0).toUpperCase() + englishName.slice(1)
          : alias.length <= 8 && /^[a-z0-9]+$/i.test(alias)
            ? `${englishName.charAt(0).toUpperCase() + englishName.slice(1)} (${alias.toUpperCase()})`
            : `${alias.charAt(0).toUpperCase() + alias.slice(1)} · ${englishName}`;
      pushUnique(`q:${englishName}`, s, {
        query: englishName,
        label: displayLabel,
        source: 'alias',
      });
    }
  }

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.match);
}
