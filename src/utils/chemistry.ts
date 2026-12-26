import {
  GROUP_LABELS,
  NOBLE_CORES,
  SOLUBILITY_NOTES,
  SOLUBILITY_ROWS,
  SOLUBILITY_SPECIAL_REACTIONS,
  SOLUBILITY_CATIONS,
} from '../data/appendix';
import type {
  ChemicalElement,
  ElementCategory,
  ElementOrigin,
  ElementState,
  ElementTuple,
  SolubilityCode,
  SortDir,
  SortKey,
  TemperatureUnit,
} from '../types/chemistry';

export const TEMP_MIN_C = -273;
export const TEMP_MAX_C = 6000;
export const PRESSURE_MIN_ATM = 0.01;
export const PRESSURE_MAX_ATM = 100;
export const ONE_BAR_IN_ATM = 100 / 101.325;
const TROUTON_K = 10.5;

export interface CurriculumCondition {
  id: 'dkc' | 'dktc';
  label: string;
  context: string;
  tempC: number;
  tempKLabel: string;
  pressureAtm: number;
  pressureLabel: string;
  molarVolume: string;
}

export const CURRICULUM_CONDITIONS: ReadonlyArray<CurriculumCondition> = [
  {
    id: 'dkc',
    label: 'ĐKC',
    context: 'SGK mới',
    tempC: 25,
    tempKLabel: '298,15 K',
    pressureAtm: ONE_BAR_IN_ATM,
    pressureLabel: '1 bar (100 kPa ≈ 0,9869 atm)',
    molarVolume: '24,79 L/mol',
  },
  {
    id: 'dktc',
    label: 'ĐKTC',
    context: 'Cũ',
    tempC: 0,
    tempKLabel: '273,15 K',
    pressureAtm: 1,
    pressureLabel: '1 atm (101,325 kPa)',
    molarVolume: '22,4 L/mol',
  },
];

export const PRESSURE_PRESETS: ReadonlyArray<{
  value: number;
  label: string;
  title: string;
  titleEn: string;
}> = [
  { value: 0.01, label: '0.01', title: 'Chân không (0.01 atm)', titleEn: 'High vacuum (0.01 atm)' },
  { value: 0.1, label: '0.1', title: 'Áp suất thấp (0.1 atm)', titleEn: 'Low pressure (0.1 atm)' },
  { value: 1, label: '1', title: 'Áp suất chuẩn (1 atm = 101.325 kPa)', titleEn: 'Standard pressure (1 atm = 101.325 kPa)' },
  { value: 10, label: '10', title: 'Cao áp (10 atm)', titleEn: 'High pressure (10 atm)' },
  { value: 25, label: '25 He', title: 'Mốc Helium có thể hóa rắn gần 0 K (25 atm)', titleEn: 'Helium can solidify near 0 K (25 atm)' },
  { value: 37, label: '37 As', title: 'Điểm ba Arsenic — xuất hiện pha lỏng ở 817°C (37 atm)', titleEn: 'Arsenic triple point — liquid phase appears at 817°C (37 atm)' },
  { value: 100, label: '100', title: 'Siêu áp (100 atm)', titleEn: 'Ultra-high pressure (100 atm)' },
];

export type ElectronBlockFilter = 'all' | 's' | 'p' | 'd' | 'f';
export type ElementOriginFilter = 'all' | ElementOrigin;

export interface ElementFilterOptions {
  query?: string;
  category?: ElementCategory | null;
  block?: ElectronBlockFilter;
  origin?: ElementOriginFilter;
  exceptionsOnly?: boolean;
  period?: number | null;
}

export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function parseNumericValue(raw: string): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed === '—' || trimmed.startsWith('— ')) return null;
  if (/cổ đại/i.test(trimmed)) return -3000;

  // Handle ranges like "(23–24)" or "(27–29)"
  const rangeMatch = trimmed.match(/\(?([+-]?\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\)?/);
  if (rangeMatch && !trimmed.startsWith('-')) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return (a + b) / 2;
    }
  }

  // Handle "[97]", "~3550†", "817 (37 atm)", "(2100)", "0.0899 g/L"
  const numMatch = trimmed.match(/^[\[(~]*\s*([+-]?\d+(?:\.\d+)?)/);
  if (!numMatch) return null;
  const val = Number(numMatch[1]);
  return Number.isFinite(val) ? val : null;
}

export function expandElectronConfig(eConfig: string): {
  fullConfig: string;
  shells: number[];
} {
  const clean = eConfig.replace(/‡/g, '').trim();
  const coreMatch = clean.match(/^\[([A-Za-z]+)\]\s*(.*)$/);
  const fullConfig = coreMatch
    ? `${NOBLE_CORES[coreMatch[1]] ?? ''} ${coreMatch[2]}`.trim()
    : clean;

  const shellMap = new Map<number, number>();
  for (const token of fullConfig.split(/\s+/)) {
    const m = token.match(/^(\d+)([spdf])(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      const count = Number(m[3]);
      shellMap.set(n, (shellMap.get(n) ?? 0) + count);
    }
  }

  const maxShell = shellMap.size > 0 ? Math.max(...shellMap.keys()) : 0;
  const shells: number[] = [];
  for (let i = 1; i <= maxShell; i++) {
    shells.push(shellMap.get(i) ?? 0);
  }
  return { fullConfig, shells };
}

export function getPeriodFromTuple(row: number): number {
  return row <= 7 ? row : row - 2;
}

export function getGroupLabel(z: number, col: number): string {
  if (z === 57) return 'IIIB (3) · Ln';
  if (z >= 58 && z <= 71) return 'Họ Ln';
  if (z === 89) return 'IIIB (3) · An';
  if (z >= 90 && z <= 103) return 'Họ An';
  return GROUP_LABELS[col] ?? String(col);
}

export function buildChemicalElement(tuple: ElementTuple): ChemicalElement {
  const [
    z,
    row,
    col,
    symbol,
    iupac,
    vnName,
    mass,
    category,
    block,
    valence,
    oxidation,
    eConfig,
    en,
    state25,
    mpC,
    bpC,
    density,
    year,
    origin,
  ] = tuple;

  const { fullConfig, shells } = expandElectronConfig(eConfig);
  const densityUnit: 'g/cm³' | 'g/L' | '' = density.includes('g/L')
    ? 'g/L'
    : density === '—'
      ? ''
      : 'g/cm³';
  const searchRaw = `${z} ${symbol} ${iupac} ${vnName} ${category} ${block}`;

  return {
    z,
    row,
    col,
    period: getPeriodFromTuple(row),
    groupLabel: getGroupLabel(z, col),
    symbol,
    iupac,
    vnName,
    mass,
    massNum: parseNumericValue(mass),
    category,
    block,
    valence,
    valencePlain: valence.replace(/\*/g, ''),
    isPredicted: valence.startsWith('('),
    oxidation,
    eConfig,
    isConfigException: eConfig.includes('‡'),
    en,
    enNum: parseNumericValue(en),
    state25,
    mpC,
    mpNum: parseNumericValue(mpC),
    isSublimating: mpC.includes('†') || bpC.includes('†'),
    bpC,
    bpNum: parseNumericValue(bpC),
    density,
    densityNum: parseNumericValue(density),
    densityUnit,
    year,
    yearNum: parseNumericValue(year),
    origin,
    fullConfig,
    shells,
    searchText: `${searchRaw.toLowerCase()} ${stripVietnameseDiacritics(searchRaw)}`,
  };
}

export function clampTempC(tempC: number): number {
  if (!Number.isFinite(tempC)) return 25;
  return Math.round(Math.max(TEMP_MIN_C, Math.min(TEMP_MAX_C, tempC)));
}

export function clampPressureAtm(pressureAtm: number): number {
  if (!Number.isFinite(pressureAtm)) return 1;
  const clamped = Math.max(PRESSURE_MIN_ATM, Math.min(PRESSURE_MAX_ATM, pressureAtm));
  return Number(clamped.toFixed(4));
}

export function convertTempFromC(tempC: number, unit: TemperatureUnit): number {
  switch (unit) {
    case 'C':
      return tempC;
    case 'F':
      return (tempC * 9) / 5 + 32;
    case 'K':
      return tempC + 273.15;
  }
}

export function convertTempToC(value: number, unit: TemperatureUnit): number {
  switch (unit) {
    case 'C':
      return value;
    case 'F':
      return ((value - 32) * 5) / 9;
    case 'K':
      return value - 273.15;
  }
}

export function getTempUnitSymbol(unit: TemperatureUnit): string {
  switch (unit) {
    case 'C':
      return '°C';
    case 'F':
      return '°F';
    case 'K':
      return 'K';
  }
}

export function getTempBoundsForUnit(unit: TemperatureUnit): { min: number; max: number } {
  return {
    min: Math.round(convertTempFromC(TEMP_MIN_C, unit)),
    max: Math.round(convertTempFromC(TEMP_MAX_C, unit)),
  };
}

function normalizeZero(n: number): number {
  return Object.is(n, -0) ? 0 : n;
}

export function formatTempValue(tempC: number, unit: TemperatureUnit): string {
  const converted = normalizeZero(Math.round(convertTempFromC(tempC, unit)));
  return unit === 'K' ? `${converted} K` : `${converted}${getTempUnitSymbol(unit)}`;
}

export function formatSecondaryTemps(tempC: number, activeUnit: TemperatureUnit): string {
  const order: TemperatureUnit[] =
    activeUnit === 'C' ? ['F', 'K'] : activeUnit === 'F' ? ['C', 'K'] : ['C', 'F'];
  return order.map((u) => formatTempValue(tempC, u)).join(' · ');
}

export function formatPressureAtm(pressureAtm: number): string {
  const p = clampPressureAtm(pressureAtm);
  if (Math.abs(p - ONE_BAR_IN_ATM) < 0.0005) return '0.9869';
  if (p < 0.1) return String(Number(p.toFixed(3)));
  if (p < 1) return String(Number(p.toFixed(2)));
  if (p < 10) return String(Number(p.toFixed(2)));
  return String(Number(p.toFixed(1)));
}

export function pressureToSliderPos(pressureAtm: number): number {
  const p = clampPressureAtm(pressureAtm);
  const ratio = (Math.log10(p) + 2) / 4;
  return Math.round(Math.max(0, Math.min(1000, ratio * 1000)));
}

export function sliderPosToPressure(pos: number): number {
  const safePos = Math.max(0, Math.min(1000, pos));
  const raw = 10 ** (-2 + (4 * safePos) / 1000);
  if (raw < 0.1) return Number(raw.toFixed(4));
  if (raw < 1) return Number(raw.toFixed(3));
  if (raw < 10) return Number(raw.toFixed(2));
  return Number(raw.toFixed(1));
}

export function getPressureStepAtm(pressureAtm: number, direction: -1 | 1 = 1): number {
  const p = clampPressureAtm(pressureAtm);
  if (direction === -1) {
    if (p <= 0.1) return 0.01;
    if (p <= 1) return 0.05;
    if (p <= 10) return 0.5;
    return 1;
  }
  if (p < 0.1) return 0.01;
  if (p < 1) return 0.05;
  if (p < 10) return 0.5;
  return 1;
}

export function nudgePressureAtm(
  pressureAtm: number,
  direction: -1 | 1,
  multiply10: boolean,
): number {
  const base = clampPressureAtm(pressureAtm);
  const delta = getPressureStepAtm(base, direction) * (multiply10 ? 10 : 1) * direction;
  return clampPressureAtm(base + delta);
}

export function isMatchingCurriculumCondition(
  tempC: number,
  pressureAtm: number,
): 'dkc' | 'dktc' | null {
  if (tempC === 25 && Math.abs(pressureAtm - ONE_BAR_IN_ATM) < 0.002) return 'dkc';
  if (tempC === 0 && Math.abs(pressureAtm - 1) < 0.0005) return 'dktc';
  return null;
}

export function estimateBoilingPointC(bpC1Atm: number, pressureAtm: number): number {
  const p = clampPressureAtm(pressureAtm);
  if (Math.abs(p - 1) < 1e-4) return bpC1Atm;
  const tb1K = bpC1Atm + 273.15;
  if (tb1K <= 0) return bpC1Atm;
  const denom = Math.max(0.25, 1 - Math.log(p) / TROUTON_K);
  return tb1K / denom - 273.15;
}

export function getStateAtCondition(
  el: Pick<ChemicalElement, 'z' | 'state25' | 'mpNum' | 'bpNum' | 'isSublimating'>,
  tempC: number,
  pressureAtm = 1,
): ElementState {
  const p = clampPressureAtm(pressureAtm);
  const isOneAtm = Math.abs(p - 1) < 1e-4;

  if (isOneAtm && tempC === 25) return el.state25;
  if (el.mpNum === null && el.bpNum === null) return '?';

  const effectiveBp =
    el.bpNum !== null ? estimateBoilingPointC(el.bpNum, p) : null;

  // Helium (Z=2) solidifies near absolute zero only at pressures >= 25 atm
  if (el.z === 2 && el.mpNum === null && effectiveBp !== null) {
    if (p >= 25 && tempC < -272) return 'r';
    return tempC < effectiveBp ? 'l' : 'k';
  }

  // Arsenic (Z=33) reaches its triple point at ~37 atm / 817°C
  if (el.z === 33 && el.mpNum !== null && effectiveBp !== null) {
    if (p < 37) {
      return tempC < effectiveBp ? 'r' : 'k';
    }
    const liquidTop = Math.max(el.mpNum, effectiveBp);
    if (tempC < el.mpNum) return 'r';
    if (tempC < liquidTop) return 'l';
    return 'k';
  }

  // Other elements with unknown melting point
  if (el.mpNum === null && effectiveBp !== null) {
    return tempC < effectiveBp ? 'l' : 'k';
  }

  // Known mp only (bp unknown for some heavy/synthetic elements)
  if (el.mpNum !== null && effectiveBp === null) {
    return tempC < el.mpNum ? 'r' : 'l';
  }

  const mp = el.mpNum!;
  const bp = effectiveBp!;

  // Sublimation case (e.g., low pressure dropping boiling point below melting point)
  if (bp <= mp) {
    return tempC < bp ? 'r' : 'k';
  }

  if (tempC < mp) return 'r';
  if (tempC < bp) return 'l';
  return 'k';
}

export function getStateAtTemperature(
  el: Pick<ChemicalElement, 'z' | 'state25' | 'mpNum' | 'bpNum' | 'isSublimating'>,
  tempC: number,
): ElementState {
  return getStateAtCondition(el, tempC, 1);
}

export function getElectronegativityRatio(enNum: number | null): number | null {
  if (enNum === null) return null;
  const min = 0.79; // Fr / Cs
  const max = 3.98; // F
  return Math.max(0, Math.min(1, (enNum - min) / (max - min)));
}

export function formatConfigParts(
  eConfig: string,
  compact = false,
): Array<{ text: string; sup?: string; isExc?: boolean }> {
  const source = compact ? eConfig.replace(/\s+/g, '') : eConfig;
  const parts: Array<{ text: string; sup?: string; isExc?: boolean }> = [];
  const regex = /([spdf])(\d+)|‡/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(source)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: source.slice(lastIndex, match.index) });
    }
    if (match[0] === '‡') {
      parts.push({ text: '‡', isExc: true });
    } else {
      parts.push({ text: match[1], sup: match[2] });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < source.length) {
    parts.push({ text: source.slice(lastIndex) });
  }
  return parts;
}

export function parseEmphasisTokens(raw: string): Array<{ text: string; bold: boolean }> {
  const tokens: Array<{ text: string; bold: boolean }> = [];
  const regex = /([+\-−]?[A-Z0-9]+|[IVX0]+)\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: raw.slice(lastIndex, match.index), bold: false });
    }
    tokens.push({ text: match[1], bold: true });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < raw.length) {
    tokens.push({ text: raw.slice(lastIndex), bold: false });
  }
  return tokens;
}

export function filterElements(
  elements: readonly ChemicalElement[],
  opts: ElementFilterOptions,
): ChemicalElement[] {
  const rawQuery = (opts.query ?? '').trim().toLowerCase();
  const normalizedQuery = stripVietnameseDiacritics(rawQuery);

  return elements.filter((el) => {
    if (opts.category && el.category !== opts.category) return false;
    if (opts.block && opts.block !== 'all' && el.block !== opts.block) return false;
    if (opts.origin && opts.origin !== 'all' && el.origin !== opts.origin) return false;
    if (opts.exceptionsOnly && !el.isConfigException) return false;
    if (opts.period && el.period !== opts.period) return false;
    if (!rawQuery) return true;

    // Exact numeric Z query shortcut (e.g. "6" matches Z=6 first, or substring)
    if (String(el.z) === rawQuery) return true;
    return el.searchText.includes(rawQuery) || el.searchText.includes(normalizedQuery);
  });
}

export function formatTempC(raw: string): string {
  if (!raw) return '—';
  const trimmed = raw.trim();
  if (trimmed === '—' || trimmed.startsWith('—')) return trimmed;
  return `${trimmed}°C`;
}

export function formatTempRawInUnit(raw: string, unit: TemperatureUnit): string {
  if (unit === 'C') return formatTempC(raw);
  if (!raw) return '—';
  const trimmed = raw.trim();
  if (trimmed === '—' || trimmed.startsWith('—')) return trimmed;
  const parsed = parseNumericValue(trimmed);
  if (parsed === null) return trimmed;
  const converted = formatTempValue(parsed, unit);
  const approxPrefix = trimmed.startsWith('~') ? '~' : '';
  const isPredicted = trimmed.startsWith('(') && trimmed.endsWith(')');
  const subMark = trimmed.includes('†') ? '†' : '';
  const pressureNote = trimmed.match(/\([^)]*atm\)/i)?.[0];
  const core = `${approxPrefix}${converted}${subMark}`;
  if (isPredicted) return `(${core})`;
  return pressureNote ? `${core} ${pressureNote}` : core;
}

export function getElementSortValue(el: ChemicalElement, key: SortKey): number | null {
  switch (key) {
    case 'z':
      return el.z;
    case 'mass':
      return el.massNum;
    case 'en':
      return el.enNum;
    case 'mp':
      return el.mpNum;
    case 'bp':
      return el.bpNum;
    case 'density':
      if (el.densityNum === null) return null;
      return el.densityUnit === 'g/L' ? el.densityNum / 1000 : el.densityNum;
    case 'year':
      return el.yearNum;
  }
}

export function sortElements(
  elements: readonly ChemicalElement[],
  key: SortKey,
  dir: SortDir,
): ChemicalElement[] {
  return [...elements].sort((a, b) => {
    const va = getElementSortValue(a, key);
    const vb = getElementSortValue(b, key);
    if (va === null && vb === null) return a.z - b.z;
    if (va === null) return 1;
    if (vb === null) return -1;
    return dir === 'asc' ? va - vb : vb - va;
  });
}

export function getSolubilityEntry(
  anion: string,
  cationLabel: string,
): {
  code: SolubilityCode;
  note: string;
  specialEquation: string | null;
} | null {
  const row = SOLUBILITY_ROWS.find((r) => r.anion === anion);
  const colIndex = SOLUBILITY_CATIONS.findIndex((c) => c.label === cationLabel);
  if (!row || colIndex === -1) return null;
  const code = row.values[colIndex];
  const special = SOLUBILITY_SPECIAL_REACTIONS.find(
    (s) => s.key === `${anion}|${cationLabel}`,
  );
  return {
    code,
    note: SOLUBILITY_NOTES[code],
    specialEquation: special?.equation ?? null,
  };
}

export type ActivityReagent = 'H2O' | 'HCl' | 'CuSO4' | 'CO';

const SERIES_ORDER = [
  'K',
  'Ba',
  'Ca',
  'Na',
  'Mg',
  'Al',
  'Zn',
  'Cr',
  'Fe',
  'Ni',
  'Sn',
  'Pb',
  'H',
  'Cu',
  'Hg',
  'Ag',
  'Pt',
  'Au',
] as const;

export function predictMetalReaction(
  symbol: string,
  reagent: ActivityReagent,
): {
  reacts: boolean;
  ruleId: 'water' | 'beforeH' | 'afterAl' | 'afterH';
  summary: string;
} {
  const idx = SERIES_ORDER.indexOf(symbol as (typeof SERIES_ORDER)[number]);
  const hIdx = SERIES_ORDER.indexOf('H');
  const alIdx = SERIES_ORDER.indexOf('Al');
  const cuIdx = SERIES_ORDER.indexOf('Cu');

  if (idx === -1 || symbol === 'H') {
    return {
      reacts: false,
      ruleId: 'beforeH',
      summary: 'Chọn một kim loại trong dãy hoạt động để tra cứu quy tắc phản ứng.',
    };
  }

  if (reagent === 'H2O') {
    const reacts = idx <= 3; // K, Ba, Ca, Na
    return {
      reacts,
      ruleId: 'water',
      summary: reacts
        ? `${symbol} tác dụng mạnh với H₂O ở nhiệt độ thường tạo kiềm + khí H₂↑.`
        : `${symbol} không phản ứng mạnh với H₂O ở nhiệt độ thường.`,
    };
  }

  if (reagent === 'HCl') {
    const reacts = idx < hIdx;
    return {
      reacts,
      ruleId: reacts ? 'beforeH' : 'afterH',
      summary: reacts
        ? `${symbol} đứng trước (H), đẩy được khí H₂↑ khỏi dung dịch HCl / H₂SO₄ loãng.`
        : `${symbol} đứng sau (H), không tan trong HCl / H₂SO₄ loãng.`,
    };
  }

  if (reagent === 'CuSO4') {
    if (idx <= 3) {
      return {
        reacts: true,
        ruleId: 'water',
        summary: `${symbol} phản ứng với nước trong dd muối trước để tạo kiềm + H₂↑, không đẩy trực tiếp Cu ra.`,
      };
    }
    if (idx < cuIdx) {
      return {
        reacts: true,
        ruleId: 'beforeH',
        summary: `${symbol} đứng sau Na và trước Cu, đẩy được Cu ra khỏi dung dịch CuSO₄.`,
      };
    }
    return {
      reacts: false,
      ruleId: 'afterH',
      summary: `${symbol} không đứng trước Cu nên không đẩy được Cu khỏi dung dịch CuSO₄.`,
    };
  }

  // reagent === 'CO' (khử oxide bằng CO/H₂/C ở t° cao)
  const reduces = idx > alIdx && symbol !== 'H';
  return {
    reacts: reduces,
    ruleId: 'afterAl',
    summary: reduces
      ? `Oxide của ${symbol} bị khử bởi H₂, CO, C ở nhiệt độ cao tạo kim loại (nhiệt luyện).`
      : `Oxide của ${symbol} (từ K đến Al) không bị khử bởi CO hoặc H₂ ở nhiệt độ cao.`,
  };
}
