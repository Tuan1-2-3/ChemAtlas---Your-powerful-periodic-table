import { ELEMENT_BY_SYMBOL } from '../data/elements';
import {
  type BalancedSpecies,
  type BalanceSuccess,
  type FormulaToken,
  parseSpecies,
} from './balancer';

export const AVOGADRO_CONSTANT = 6.02214076e23;
export const IDEAL_GAS_CONSTANT_ATM = 0.082057366; // L·atm/(mol·K)
export const MOLAR_VOLUME_DKC = 24.79; // 25°C, 1 bar (GDPT 2018)
export const MOLAR_VOLUME_DKTC = 22.4; // 0°C, 1 atm (chương trình cũ)
export const STOICH_TEMP_MIN_C = -200;
export const STOICH_TEMP_MAX_C = 1000;
export const STOICH_PRESSURE_MIN_ATM = 0.01;
export const STOICH_PRESSURE_MAX_ATM = 100;

export type GasConditionMode = 'dkc' | 'dktc' | 'custom';
export type CalcLang = 'vi' | 'en';

export interface CustomGasCondition {
  tempC: number;
  pressureAtm: number;
}

export interface NonIdealGasWarning {
  isHighPressure: boolean;
  isLowTemp: boolean;
  showWarning: boolean;
}

export function clampStoichTempC(tempC: number): number {
  if (!Number.isFinite(tempC)) return 25;
  return Math.max(STOICH_TEMP_MIN_C, Math.min(STOICH_TEMP_MAX_C, tempC));
}

export function clampStoichPressureAtm(pressureAtm: number): number {
  if (!Number.isFinite(pressureAtm) || pressureAtm <= 0) return 1;
  return Math.max(STOICH_PRESSURE_MIN_ATM, Math.min(STOICH_PRESSURE_MAX_ATM, pressureAtm));
}

export function computeIdealMolarVolume(tempC: number, pressureAtm: number): number {
  const tK = clampStoichTempC(tempC) + 273.15;
  const p = clampStoichPressureAtm(pressureAtm);
  return (IDEAL_GAS_CONSTANT_ATM * tK) / p;
}

export function isNonIdealGasCondition(
  tempC: number,
  pressureAtm: number,
): NonIdealGasWarning {
  const t = clampStoichTempC(tempC);
  const p = clampStoichPressureAtm(pressureAtm);
  const isHighPressure = p >= 10;
  const isLowTemp = t <= -100;
  return { isHighPressure, isLowTemp, showWarning: isHighPressure || isLowTemp };
}

export function getMolarVolume(
  mode: GasConditionMode,
  custom?: CustomGasCondition,
): number {
  if (mode === 'dkc') return MOLAR_VOLUME_DKC;
  if (mode === 'dktc') return MOLAR_VOLUME_DKTC;
  return computeIdealMolarVolume(custom?.tempC ?? 25, custom?.pressureAtm ?? 1);
}

export function getGasConditionLabel(
  mode: GasConditionMode,
  lang: CalcLang = 'vi',
  custom?: CustomGasCondition,
): string {
  if (mode === 'custom') {
    const t = clampStoichTempC(custom?.tempC ?? 25);
    const p = clampStoichPressureAtm(custom?.pressureAtm ?? 1);
    const vm = computeIdealMolarVolume(t, p);
    const fmt = (n: number, d: number) => formatChemNumber(n, d, lang);
    return lang === 'en'
      ? `Custom (${fmt(t, 1)}°C, ${fmt(p, 3)} atm · Vₘ = ${fmt(vm, 2)} L/mol)`
      : `Tùy chỉnh (${fmt(t, 1)}°C, ${fmt(p, 3)} atm · Vₘ = ${fmt(vm, 2)} L/mol)`;
  }
  if (lang === 'en') {
    return mode === 'dkc'
      ? 'SATP (25°C, 1 bar · Vₘ = 24.79 L/mol)'
      : 'STP (0°C, 1 atm · Vₘ = 22.4 L/mol)';
  }
  return mode === 'dkc'
    ? 'ĐKC (25°C, 1 bar · Vₘ = 24,79 L/mol)'
    : 'ĐKTC (0°C, 1 atm · Vₘ = 22,4 L/mol)';
}

export interface MassBreakdownItem {
  symbol: string;
  z: number;
  vnName: string;
  iupac: string;
  count: number;
  atomicMass: number;
  contribution: number;
  percent: number;
  isIsotopeMass: boolean;
}

export type MolarMassResult =
  | {
      ok: true;
      raw: string;
      unicodeText: string;
      tokens: FormulaToken[];
      isIon: boolean;
      charge: number;
      molarMass: number;
      totalAtoms: number;
      hasIsotopeMass: boolean;
      breakdown: MassBreakdownItem[];
    }
  | {
      ok: false;
      error: string;
    };

const SUB_TO_DIGIT: Record<string, string> = {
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

const SUP_TO_ASCII: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '-',
  '−': '-',
};

function normalizeFormulaInput(raw: string): string {
  return raw
    .trim()
    .replace(/[₀-₉]/g, (ch) => SUB_TO_DIGIT[ch] ?? ch)
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻−]/g, (ch) => SUP_TO_ASCII[ch] ?? ch)
    .replace(/\*/g, '·');
}

export function computeMolarMass(rawFormula: string, lang: CalcLang = 'vi'): MolarMassResult {
  const isEn = lang === 'en';
  const trimmed = normalizeFormulaInput(rawFormula);
  if (!trimmed) {
    return {
      ok: false,
      error: isEn
        ? 'Enter a chemical formula (e.g., CuSO4·5H2O).'
        : 'Hãy nhập một công thức hóa học (ví dụ: CuSO4·5H2O).',
    };
  }

  const parsed = parseSpecies(trimmed, lang);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  const { species } = parsed;
  if (species.isElectron) {
    return {
      ok: false,
      error: isEn
        ? 'Electrons (e⁻) have negligible mass and no molar mass is calculated.'
        : 'Electron (e⁻) có khối lượng không đáng kể, không tính phân tử khối.',
    };
  }

  const entries = Object.entries(species.counts);
  if (entries.length === 0) {
    return {
      ok: false,
      error: isEn
        ? 'The formula contains no valid elements.'
        : 'Công thức không chứa nguyên tố hợp lệ.',
    };
  }

  let molarMass = 0;
  let totalAtoms = 0;
  let hasIsotopeMass = false;
  const rawItems: Omit<MassBreakdownItem, 'percent'>[] = [];

  for (const [symbol, count] of entries) {
    const el = ELEMENT_BY_SYMBOL.get(symbol);
    if (!el || el.massNum === null) {
      return {
        ok: false,
        error: isEn
          ? `No atomic mass data available for symbol "${symbol}".`
          : `Không có dữ liệu nguyên tử khối cho ký hiệu "${symbol}".`,
      };
    }
    const isIsotopeMass = el.mass.trim().startsWith('[');
    if (isIsotopeMass) hasIsotopeMass = true;
    const contribution = el.massNum * count;
    molarMass += contribution;
    totalAtoms += count;
    rawItems.push({
      symbol,
      z: el.z,
      vnName: el.vnName,
      iupac: el.iupac,
      count,
      atomicMass: el.massNum,
      contribution,
      isIsotopeMass,
    });
  }

  const breakdown: MassBreakdownItem[] = rawItems.map((item) => ({
    ...item,
    percent: molarMass > 0 ? (item.contribution / molarMass) * 100 : 0,
  }));

  return {
    ok: true,
    raw: trimmed,
    unicodeText: species.unicodeText,
    tokens: species.tokens,
    isIon: species.charge !== 0,
    charge: species.charge,
    molarMass,
    totalAtoms,
    hasIsotopeMass,
    breakdown,
  };
}

export function getSpeciesMolarMass(sp: BalancedSpecies): number | null {
  if (sp.isElectron) return null;
  let total = 0;
  const entries = Object.entries(sp.counts);
  if (entries.length === 0) return null;
  for (const [symbol, count] of entries) {
    const el = ELEMENT_BY_SYMBOL.get(symbol);
    if (!el || el.massNum === null) return null;
    total += el.massNum * count;
  }
  return total;
}

export function formatChemNumber(val: number, maxDecimals = 4, lang: CalcLang = 'vi'): string {
  if (!Number.isFinite(val)) return '—';
  const cleaned = Math.abs(val) < 1e-12 ? 0 : val;
  if (cleaned === 0) return '0';
  const abs = Math.abs(cleaned);
  const sep = lang === 'en' ? '.' : ',';
  if (abs >= 10000 || (abs > 0 && abs < 1e-4)) {
    return cleaned.toExponential(3).replace('.', sep);
  }
  const fixed =
    abs >= 100 ? cleaned.toFixed(Math.min(2, maxDecimals)) : cleaned.toFixed(maxDecimals);
  return fixed.replace(/\.?0+$/, '').replace('.', sep);
}

/** Swap decimal separator inside user-editable numeric strings when language switches. */
export function localizeDecimal(raw: string, lang: CalcLang): string {
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  if (!/^[+-]?\d*[.,]?\d*(?:[eE][+-]?\d+)?$/.test(trimmed)) return raw;
  return lang === 'en' ? raw.replace(',', '.') : raw.replace('.', ',');
}

export type StoichUnit = 'mol' | 'g' | 'L' | 'mL_density' | 'L_solution';
export type StoichMode = 'single' | 'limiting';

export type SpeciesPhase =
  | 'gas'
  | 'solid'
  | 'liquid'
  | 'aqueous'
  | 'ion'
  | 'electron'
  | 'unknown';

export type VolumeFormulaKind = 'gas' | 'density' | 'solution' | 'none';

export interface SpeciesPhaseInfo {
  phase: SpeciesPhase;
  defaultDensity: number | null; // g/cm³ (g/mL) for pure solids/liquids
  fromExplicitTag: boolean;
}

export interface StoichVolumeOverride {
  density?: string; // g/cm³ (for V = m / D)
  molarity?: string; // mol/L (for V = n / Cₘ)
}

export interface StoichVolumeResult {
  value: number | null;
  unit: 'L' | 'mL' | null;
  kind: VolumeFormulaKind;
  mL: number | null;
  liters: number | null;
  densityUsed: number | null;
  molarityUsed: number | null;
  isCustomOverride: boolean;
}

export interface StoichInputValue {
  value: string;
  unit: StoichUnit;
}

export interface StoichRowResult {
  key: string;
  side: 'left' | 'right';
  coefficient: number;
  unicodeText: string;
  tokens: FormulaToken[];
  molarMass: number | null;
  isElectron: boolean;
  phase: SpeciesPhase;
  phaseInfo: SpeciesPhaseInfo;
  inputMoles: number | null;
  reactedMoles: number;
  finalMoles: number;
  finalMass: number | null;
  finalGasVolume: number | null;
  volume: StoichVolumeResult;
  status: 'limiting' | 'excess' | 'exact' | 'produced' | 'given' | 'neutral';
  excessMoles: number;
}

export type StoichResult =
  | {
      ok: true;
      mode: StoichMode;
      gasCondition: GasConditionMode;
      molarVolume: number;
      extentXi: number;
      hasLimitingReagent: boolean;
      limitingKeys: string[];
      rows: StoichRowResult[];
    }
  | {
      ok: false;
      error: string;
    };

const AMBIENT_GAS_FORMULAS = new Set<string>([
  'H2',
  'O2',
  'O3',
  'N2',
  'F2',
  'Cl2',
  'He',
  'Ne',
  'Ar',
  'Kr',
  'Xe',
  'Rn',
  'CO',
  'CO2',
  'SO2',
  'NO',
  'NO2',
  'N2O',
  'NH3',
  'H2S',
  'HCl',
  'HBr',
  'HI',
  'HF',
  'PH3',
  'SiH4',
  'AsH3',
  'BF3',
  'BCl3',
  'SF6',
  'CF4',
  'COCl2',
  'HCN',
  'NOCl',
  'ClO2',
  'F2O',
  'CH4',
  'C2H6',
  'C2H4',
  'C2H2',
  'C3H8',
  'C3H6',
  'C3H4',
  'C4H10',
  'C4H8',
  'C4H6',
  'CH3Cl',
  'CH3F',
  'CH3Br',
  'C2H5Cl',
  'CH3OCH3',
  'CH2O',
]);

const KNOWN_LIQUID_DENSITIES: Record<string, number> = {
  H2O: 1.0,
  H2O2: 1.45,
  H2SO4: 1.84,
  HNO3: 1.51,
  CH3COOH: 1.049,
  HCOOH: 1.22,
  C2H5OH: 0.789,
  CH3CH2OH: 0.789,
  CH3OH: 0.792,
  C6H6: 0.876,
  CCl4: 1.594,
  CHCl3: 1.489,
  CS2: 1.26,
  C6H5CH3: 0.867,
  C6H14: 0.659,
  C6H12: 0.779,
};

const KNOWN_SOLID_DENSITIES: Record<string, number> = {
  NaCl: 2.165,
  KCl: 1.984,
  CaCO3: 2.71,
  CaO: 3.34,
  'Ca(OH)2': 2.21,
  NaOH: 2.13,
  KOH: 2.044,
  MgO: 3.58,
  'Mg(OH)2': 2.34,
  Al2O3: 3.95,
  'Al(OH)3': 2.42,
  SiO2: 2.65,
  Fe3O4: 5.17,
  Fe2O3: 5.24,
  FeO: 5.74,
  FeS: 4.84,
  FeS2: 5.01,
  'Fe(OH)3': 3.4,
  'Fe(OH)2': 3.4,
  CuO: 6.31,
  Cu2O: 6.0,
  CuSO4: 3.6,
  'CuSO4·5H2O': 2.286,
  ZnO: 5.61,
  AgCl: 5.56,
  AgBr: 6.47,
  AgI: 5.68,
  BaSO4: 4.49,
  PbO: 9.53,
  MnO2: 5.03,
  KMnO4: 2.703,
  K2Cr2O7: 2.676,
  KClO3: 2.32,
  Na2CO3: 2.54,
  NaHCO3: 2.2,
  KHCO3: 2.17,
  K2CO3: 2.43,
  NH4Cl: 1.527,
  NH4NO3: 1.72,
  P2O5: 2.39,
  P4O10: 2.39,
  C6H12O6: 1.54,
  C12H22O11: 1.587,
};

function getFormulaLookupKey(body: string): string {
  return normalizeFormulaInput(body).replace(/\s+/g, '');
}

function getElementDensityIfPure(sp: BalancedSpecies): { phase: SpeciesPhase; density: number | null } | null {
  if (sp.isElectron || sp.charge !== 0) return null;
  const entries = Object.entries(sp.counts);
  if (entries.length !== 1) return null;
  const sym = entries[0][0];
  const el = ELEMENT_BY_SYMBOL.get(sym);
  if (!el) return null;
  const density = el.densityUnit === 'g/cm³' && el.densityNum !== null && el.densityNum > 0 ? el.densityNum : null;
  if (el.state25 === 'k') return { phase: 'gas', density: null };
  if (el.state25 === 'l') return { phase: 'liquid', density };
  if (el.state25 === 'r') return { phase: 'solid', density };
  return { phase: 'unknown', density };
}

function lookupKnownDensity(sp: BalancedSpecies, filter?: 'liquid' | 'solid'): number | null {
  const key = getFormulaLookupKey(sp.body);
  if (filter === 'liquid') {
    if (key in KNOWN_LIQUID_DENSITIES) return KNOWN_LIQUID_DENSITIES[key];
    const elInfo = getElementDensityIfPure(sp);
    if (elInfo && elInfo.phase === 'liquid') return elInfo.density;
    return null;
  }
  if (filter === 'solid') {
    if (key in KNOWN_SOLID_DENSITIES) return KNOWN_SOLID_DENSITIES[key];
    const elInfo = getElementDensityIfPure(sp);
    if (elInfo && elInfo.phase === 'solid') return elInfo.density;
    return null;
  }
  if (key in KNOWN_LIQUID_DENSITIES) return KNOWN_LIQUID_DENSITIES[key];
  if (key in KNOWN_SOLID_DENSITIES) return KNOWN_SOLID_DENSITIES[key];
  const elInfo = getElementDensityIfPure(sp);
  return elInfo?.density ?? null;
}

/**
 * Determine species physical phase at standard ambient conditions (25°C, 1 bar),
 * honoring explicit state annotations (s/r, l, g/k, aq/dd) first.
 */
export function classifySpeciesPhase(sp: BalancedSpecies): SpeciesPhaseInfo {
  if (sp.isElectron) {
    return { phase: 'electron', defaultDensity: null, fromExplicitTag: false };
  }

  // Explicit state tags always override ambient heuristics
  if (sp.stateTag === 'g') {
    return { phase: 'gas', defaultDensity: null, fromExplicitTag: true };
  }
  if (sp.stateTag === 'aq') {
    return { phase: 'aqueous', defaultDensity: null, fromExplicitTag: true };
  }
  if (sp.stateTag === 'l') {
    return {
      phase: 'liquid',
      defaultDensity: sp.charge === 0 ? lookupKnownDensity(sp, 'liquid') : null,
      fromExplicitTag: true,
    };
  }
  if (sp.stateTag === 's') {
    return {
      phase: 'solid',
      defaultDensity: sp.charge === 0 ? lookupKnownDensity(sp, 'solid') : null,
      fromExplicitTag: true,
    };
  }

  if (sp.charge !== 0) {
    return { phase: 'ion', defaultDensity: null, fromExplicitTag: false };
  }

  const key = getFormulaLookupKey(sp.body);
  if (AMBIENT_GAS_FORMULAS.has(key)) {
    return { phase: 'gas', defaultDensity: null, fromExplicitTag: false };
  }
  if (key in KNOWN_LIQUID_DENSITIES) {
    return { phase: 'liquid', defaultDensity: KNOWN_LIQUID_DENSITIES[key], fromExplicitTag: false };
  }
  if (key in KNOWN_SOLID_DENSITIES) {
    return { phase: 'solid', defaultDensity: KNOWN_SOLID_DENSITIES[key], fromExplicitTag: false };
  }

  const elInfo = getElementDensityIfPure(sp);
  if (elInfo) {
    return { phase: elInfo.phase, defaultDensity: elInfo.density, fromExplicitTag: false };
  }

  return { phase: 'unknown', defaultDensity: null, fromExplicitTag: false };
}

function parsePositiveOverride(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

export function getEffectiveDensity(
  phaseInfo: SpeciesPhaseInfo,
  override?: StoichVolumeOverride,
): { value: number | null; isCustom: boolean } {
  const custom = parsePositiveOverride(override?.density);
  if (custom !== null) return { value: custom, isCustom: true };
  if (phaseInfo.defaultDensity !== null && phaseInfo.defaultDensity > 0) {
    return { value: phaseInfo.defaultDensity, isCustom: false };
  }
  return { value: null, isCustom: false };
}

export function getEffectiveMolarity(override?: StoichVolumeOverride): number | null {
  return parsePositiveOverride(override?.molarity);
}

function computeRowVolume(
  moles: number,
  molarMass: number | null,
  molarVolume: number,
  phaseInfo: SpeciesPhaseInfo,
  override?: StoichVolumeOverride,
): StoichVolumeResult {
  const empty: StoichVolumeResult = {
    value: null,
    unit: null,
    kind: 'none',
    mL: null,
    liters: null,
    densityUsed: null,
    molarityUsed: null,
    isCustomOverride: false,
  };

  if (phaseInfo.phase === 'electron') return empty;

  const customMolarity = parsePositiveOverride(override?.molarity);
  if (customMolarity !== null) {
    const liters = moles / customMolarity;
    const mL = liters * 1000;
    const useML = liters > 0 && liters < 1;
    return {
      value: useML ? mL : liters,
      unit: useML ? 'mL' : 'L',
      kind: 'solution',
      mL,
      liters,
      densityUsed: null,
      molarityUsed: customMolarity,
      isCustomOverride: true,
    };
  }

  const customDensity = parsePositiveOverride(override?.density);
  if (customDensity !== null && molarMass !== null && molarMass > 0) {
    const mL = (moles * molarMass) / customDensity;
    const liters = mL / 1000;
    const useL = mL >= 1000;
    return {
      value: useL ? liters : mL,
      unit: useL ? 'L' : 'mL',
      kind: 'density',
      mL,
      liters,
      densityUsed: customDensity,
      molarityUsed: null,
      isCustomOverride: true,
    };
  }

  if (phaseInfo.phase === 'gas') {
    const liters = moles * molarVolume;
    return {
      value: liters,
      unit: 'L',
      kind: 'gas',
      mL: liters * 1000,
      liters,
      densityUsed: null,
      molarityUsed: null,
      isCustomOverride: false,
    };
  }

  if (phaseInfo.defaultDensity !== null && phaseInfo.defaultDensity > 0 && molarMass !== null && molarMass > 0) {
    const mL = (moles * molarMass) / phaseInfo.defaultDensity;
    const liters = mL / 1000;
    const useL = mL >= 1000;
    return {
      value: useL ? liters : mL,
      unit: useL ? 'L' : 'mL',
      kind: 'density',
      mL,
      liters,
      densityUsed: phaseInfo.defaultDensity,
      molarityUsed: null,
      isCustomOverride: false,
    };
  }

  return empty;
}

function convertToMoles(
  rawValue: number,
  unit: StoichUnit,
  molarMass: number | null,
  molarVolume: number,
  phaseInfo: SpeciesPhaseInfo,
  override: StoichVolumeOverride | undefined,
  lang: CalcLang = 'vi',
): { ok: true; moles: number } | { ok: false; error: string } {
  const isEn = lang === 'en';
  if (!Number.isFinite(rawValue) || rawValue < 0) {
    return {
      ok: false,
      error: isEn
        ? 'Input amount must be a valid non-negative number.'
        : 'Số lượng nhập vào không được âm hoặc không hợp lệ.',
    };
  }
  if (unit === 'mol') return { ok: true, moles: rawValue };
  if (unit === 'L') {
    if (phaseInfo.phase !== 'gas') {
      return {
        ok: false,
        error: isEn
          ? 'Gas volume (L) applies only to gaseous species. Use mol, g, mL (m/D), or solution L (Cₘ).'
          : 'Đơn vị lít khí (L) chỉ áp dụng cho chất khí. Hãy dùng mol, g, mL (m/D) hoặc L dd (Cₘ).',
      };
    }
    return { ok: true, moles: rawValue / molarVolume };
  }
  if (unit === 'mL_density') {
    const { value: density } = getEffectiveDensity(phaseInfo, override);
    if (density === null || density <= 0) {
      return {
        ok: false,
        error: isEn
          ? 'Enter a valid density D (g/cm³) before converting from mL.'
          : 'Hãy nhập khối lượng riêng D (g/cm³) hợp lệ trước khi quy đổi từ mL.',
      };
    }
    if (molarMass === null || molarMass <= 0) {
      return {
        ok: false,
        error: isEn
          ? 'Cannot convert volume via density without a molar mass.'
          : 'Không thể quy đổi mL theo khối lượng riêng khi thiếu phân tử khối.',
      };
    }
    return { ok: true, moles: (rawValue * density) / molarMass };
  }
  if (unit === 'L_solution') {
    const molarity = getEffectiveMolarity(override);
    if (molarity === null || molarity <= 0) {
      return {
        ok: false,
        error: isEn
          ? 'Enter a valid molarity Cₘ (mol/L) before converting from solution volume.'
          : 'Hãy nhập nồng độ mol Cₘ (mol/L) hợp lệ trước khi quy đổi từ thể tích dung dịch.',
      };
    }
    return { ok: true, moles: rawValue * molarity };
  }
  if (molarMass === null || molarMass <= 0) {
    return {
      ok: false,
      error: isEn
        ? 'Cannot convert grams for a species without a molar mass.'
        : 'Không thể quy đổi gram cho chất không có phân tử khối.',
    };
  }
  return { ok: true, moles: rawValue / molarMass };
}

export function getSpeciesKey(sp: BalancedSpecies, indexInSide: number): string {
  return `${sp.side}-${indexInSide}`;
}

export function computeStoichiometry(
  balance: BalanceSuccess,
  mode: StoichMode,
  gasCondition: GasConditionMode,
  inputs: Record<string, StoichInputValue>,
  selectedKey?: string,
  lang: CalcLang = 'vi',
  volumeOverrides: Record<string, StoichVolumeOverride> = {},
  customGas?: CustomGasCondition,
): StoichResult {
  const isEn = lang === 'en';
  const molarVolume = getMolarVolume(gasCondition, customGas);
  const allSpecies: Array<{
    key: string;
    sp: BalancedSpecies;
    molarMass: number | null;
    phaseInfo: SpeciesPhaseInfo;
    override?: StoichVolumeOverride;
  }> = [
    ...balance.reactants.map((sp, i) => {
      const key = getSpeciesKey(sp, i);
      return {
        key,
        sp,
        molarMass: getSpeciesMolarMass(sp),
        phaseInfo: classifySpeciesPhase(sp),
        override: volumeOverrides[key],
      };
    }),
    ...balance.products.map((sp, i) => {
      const key = getSpeciesKey(sp, i);
      return {
        key,
        sp,
        molarMass: getSpeciesMolarMass(sp),
        phaseInfo: classifySpeciesPhase(sp),
        override: volumeOverrides[key],
      };
    }),
  ];

  // Validate any user-supplied non-empty D / Cₘ override
  for (const item of allSpecies) {
    const ov = item.override;
    if (!ov) continue;
    if (ov.density && ov.density.trim() !== '') {
      const parsedD = parsePositiveOverride(ov.density);
      if (parsedD === null) {
        return {
          ok: false,
          error: isEn
            ? `Density D for ${item.sp.unicodeText} must be a positive number (g/cm³).`
            : `Khối lượng riêng D của ${item.sp.unicodeText} phải là số dương (g/cm³).`,
        };
      }
    }
    if (ov.molarity && ov.molarity.trim() !== '') {
      const parsedCm = parsePositiveOverride(ov.molarity);
      if (parsedCm === null) {
        return {
          ok: false,
          error: isEn
            ? `Molarity Cₘ for ${item.sp.unicodeText} must be a positive number (mol/L).`
            : `Nồng độ mol Cₘ của ${item.sp.unicodeText} phải là số dương (mol/L).`,
        };
      }
    }
  }

  const parseInput = (item: (typeof allSpecies)[number]) => {
    const raw = inputs[item.key];
    if (!raw) return { provided: false as const };
    const normalized = raw.value.trim().replace(',', '.');
    if (normalized === '') return { provided: false as const };
    const num = Number(normalized);
    if (!Number.isFinite(num)) {
      return {
        provided: true as const,
        ok: false as const,
        error: isEn
          ? `The value for ${item.sp.unicodeText} is not a valid number.`
          : `Giá trị của ${item.sp.unicodeText} không phải là số hợp lệ.`,
      };
    }
    const conv = convertToMoles(
      num,
      raw.unit,
      item.molarMass,
      molarVolume,
      item.phaseInfo,
      item.override,
      lang,
    );
    if (!conv.ok) {
      return {
        provided: true as const,
        ok: false as const,
        error: `${item.sp.unicodeText}: ${conv.error}`,
      };
    }
    return { provided: true as const, ok: true as const, moles: conv.moles };
  };

  if (mode === 'single') {
    const target =
      allSpecies.find((it) => it.key === selectedKey) ?? allSpecies[0];
    if (!target) {
      return {
        ok: false,
        error: isEn
          ? 'This equation has no species to calculate.'
          : 'Phương trình không có chất để tính.',
      };
    }
    const parsed = parseInput(target);
    if (!parsed.provided) {
      return {
        ok: false,
        error: isEn
          ? `Enter moles, mass (g), or valid volume for ${target.sp.unicodeText} to calculate.`
          : `Nhập số mol, khối lượng (g) hoặc thể tích hợp lệ của ${target.sp.unicodeText} để tính.`,
      };
    }
    if (!parsed.ok) return { ok: false, error: parsed.error };
    const extentXi = parsed.moles / target.sp.coefficient;

    const rows: StoichRowResult[] = allSpecies.map((item) => {
      const moles = extentXi * item.sp.coefficient;
      const volume = computeRowVolume(moles, item.molarMass, molarVolume, item.phaseInfo, item.override);
      return {
        key: item.key,
        side: item.sp.side,
        coefficient: item.sp.coefficient,
        unicodeText: item.sp.unicodeText,
        tokens: item.sp.tokens,
        molarMass: item.molarMass,
        isElectron: item.sp.isElectron,
        phase: item.phaseInfo.phase,
        phaseInfo: item.phaseInfo,
        inputMoles: item.key === target.key ? parsed.moles : null,
        reactedMoles: moles,
        finalMoles: moles,
        finalMass: item.molarMass !== null ? moles * item.molarMass : null,
        finalGasVolume: volume.kind === 'gas' ? volume.liters : null,
        volume,
        status: item.key === target.key ? 'given' : item.sp.side === 'right' ? 'produced' : 'neutral',
        excessMoles: 0,
      };
    });

    return {
      ok: true,
      mode,
      gasCondition,
      molarVolume,
      extentXi,
      hasLimitingReagent: false,
      limitingKeys: [],
      rows,
    };
  }

  // Limiting reagent mode across reactants
  const reactants = allSpecies.filter((it) => it.sp.side === 'left');
  const providedReactants: Array<{
    item: (typeof allSpecies)[number];
    moles: number;
    ratio: number;
  }> = [];

  for (const item of reactants) {
    const parsed = parseInput(item);
    if (!parsed.provided) continue;
    if (!parsed.ok) return { ok: false, error: parsed.error };
    providedReactants.push({
      item,
      moles: parsed.moles,
      ratio: parsed.moles / item.sp.coefficient,
    });
  }

  if (providedReactants.length < 2) {
    return {
      ok: false,
      error: isEn
        ? 'Enter amounts for at least 2 reactants to identify the limiting and excess reagents.'
        : 'Hãy nhập lượng cho ít nhất 2 chất tham gia để xác định chất hết và chất dư.',
    };
  }

  const extentXi = Math.min(...providedReactants.map((r) => r.ratio));
  const eps = Math.max(1e-9, extentXi * 1e-6);
  const limitingKeys = providedReactants
    .filter((r) => Math.abs(r.ratio - extentXi) <= eps)
    .map((r) => r.item.key);
  const allEqual = limitingKeys.length === providedReactants.length;

  const providedMap = new Map(providedReactants.map((r) => [r.item.key, r.moles]));

  const rows: StoichRowResult[] = allSpecies.map((item) => {
    const reactedMoles = extentXi * item.sp.coefficient;
    const inputMoles = providedMap.get(item.key) ?? null;
    let status: StoichRowResult['status'] = item.sp.side === 'right' ? 'produced' : 'neutral';
    let excessMoles = 0;

    if (item.sp.side === 'left' && inputMoles !== null) {
      excessMoles = Math.max(0, inputMoles - reactedMoles);
      if (allEqual) {
        status = 'exact';
        excessMoles = 0;
      } else if (limitingKeys.includes(item.key)) {
        status = 'limiting';
        excessMoles = 0;
      } else {
        status = 'excess';
      }
    }

    const displayMoles = reactedMoles;
    const volume = computeRowVolume(displayMoles, item.molarMass, molarVolume, item.phaseInfo, item.override);
    return {
      key: item.key,
      side: item.sp.side,
      coefficient: item.sp.coefficient,
      unicodeText: item.sp.unicodeText,
      tokens: item.sp.tokens,
      molarMass: item.molarMass,
      isElectron: item.sp.isElectron,
      phase: item.phaseInfo.phase,
      phaseInfo: item.phaseInfo,
      inputMoles,
      reactedMoles,
      finalMoles: displayMoles,
      finalMass: item.molarMass !== null ? displayMoles * item.molarMass : null,
      finalGasVolume: volume.kind === 'gas' ? volume.liters : null,
      volume,
      status,
      excessMoles,
    };
  });

  return {
    ok: true,
    mode,
    gasCondition,
    molarVolume,
    extentXi,
    hasLimitingReagent: !allEqual,
    limitingKeys,
    rows,
  };
}

/** Heuristic reaction classifier using parsed reactants/products. */
export function classifyReaction(balance: BalanceSuccess): string[] {
  const tags: string[] = [];
  const { reactants, products, isIonic } = balance;
  const hasElectron =
    reactants.some((sp) => sp.isElectron) || products.some((sp) => sp.isElectron);

  if (hasElectron) {
    return ['Bán phản ứng ion – electron'];
  }

  const isElemental = (sp: BalancedSpecies) =>
    !sp.isElectron && sp.charge === 0 && Object.keys(sp.counts).length === 1;

  const leftElemental = reactants.some(isElemental);
  const rightElemental = products.some(isElemental);

  if (reactants.length >= 2 && products.length === 1) {
    tags.push('Hóa hợp');
  } else if (reactants.length === 1 && products.length >= 2) {
    tags.push('Phân hủy');
  } else if (
    reactants.length === 2 &&
    products.length === 2 &&
    leftElemental &&
    rightElemental
  ) {
    tags.push('Thế');
  } else if (
    reactants.length === 2 &&
    products.length === 2 &&
    !leftElemental &&
    !rightElemental
  ) {
    const hasAcidOrH = reactants.some((sp) => sp.counts.H > 0 && sp.body.startsWith('H'));
    const hasBaseOH = reactants.some((sp) => /OH/.test(sp.body));
    const hasWater = products.some((sp) => sp.body === 'H2O' || sp.body === 'H₂O');
    if (hasAcidOrH && hasBaseOH && hasWater) {
      tags.push('Trung hòa (Trao đổi)');
    } else {
      tags.push('Trao đổi');
    }
  }

  if (leftElemental || rightElemental) {
    // Any reaction creating or consuming a free element (not pure H+ acid/base swap) is redox
    tags.push('Oxi hóa – khử');
  } else if (isIonic && reactants.length >= 2 && products.length >= 2) {
    // Ionic equations with classic oxidizers or charge-changing monoatomic pairs
    const leftSet = new Set(reactants.map((sp) => `${sp.body}:${sp.charge}`));
    const rightSet = new Set(products.map((sp) => `${sp.body}:${sp.charge}`));
    const chargeChanged = reactants.some((r) => {
      if (r.charge === 0 || Object.keys(r.counts).length !== 1) return false;
      const sym = Object.keys(r.counts)[0];
      return products.some(
        (p) =>
          p.charge !== r.charge &&
          Object.keys(p.counts).length === 1 &&
          p.counts[sym] !== undefined,
      );
    });
    if (
      chargeChanged ||
      [...leftSet].some((k) => /MnO4|Cr2O7|ClO/.test(k)) ||
      [...rightSet].some((k) => /Mn\^?2|Cr\^?3/.test(k))
    ) {
      tags.push('Oxi hóa – khử');
    }
  }

  if (isIonic && !tags.includes('Ion')) {
    tags.push('Ion');
  }
  if (balance.isReversible) {
    tags.push('Thuận nghịch');
  }

  return tags.length > 0 ? tags : ['Phản ứng hóa học'];
}

export interface CalcResult {
  ok: true;
  primaryLabel: string;
  primaryValue: string;
  primaryUnit: string;
  steps: string[];
}

export interface CalcError {
  ok: false;
  error: string;
}

export function computeSolutionMolarity(
  nVal: number | null,
  vLiter: number | null,
  cmVal: number | null,
  lang: CalcLang = 'vi',
): CalcResult | CalcError {
  const isEn = lang === 'en';
  const fmt = (val: number, maxDec = 4) =>
    isEn ? formatChemNumber(val, maxDec).replace(',', '.') : formatChemNumber(val, maxDec);
  const provided = [nVal, vLiter, cmVal].filter((v) => v !== null).length;
  if (provided < 2) {
    return {
      ok: false,
      error: isEn
        ? 'Enter any 2 of the 3 values (n, solution V, Cₘ).'
        : 'Nhập 2 trong 3 đại lượng (n, V dung dịch, Cₘ).',
    };
  }
  if ((nVal !== null && nVal < 0) || (vLiter !== null && vLiter <= 0) || (cmVal !== null && cmVal < 0)) {
    return {
      ok: false,
      error: isEn
        ? 'Volume V must be greater than 0; n and Cₘ cannot be negative.'
        : 'Thể tích V phải lớn hơn 0; số mol n và Cₘ không được âm.',
    };
  }

  if (cmVal === null && nVal !== null && vLiter !== null) {
    const cm = nVal / vLiter;
    return {
      ok: true,
      primaryLabel: isEn ? 'Molarity (Cₘ)' : 'Nồng độ mol (Cₘ)',
      primaryValue: fmt(cm, 4),
      primaryUnit: 'mol/L (M)',
      steps: [
        'Cₘ = n / V',
        `Cₘ = ${fmt(nVal)} / ${fmt(vLiter)} = ${fmt(cm, 4)} mol/L`,
      ],
    };
  }
  if (nVal === null && cmVal !== null && vLiter !== null) {
    const n = cmVal * vLiter;
    return {
      ok: true,
      primaryLabel: isEn ? 'Solute moles (n)' : 'Số mol chất tan (n)',
      primaryValue: fmt(n, 4),
      primaryUnit: 'mol',
      steps: [
        'n = Cₘ × V',
        `n = ${fmt(cmVal)} × ${fmt(vLiter)} = ${fmt(n, 4)} mol`,
      ],
    };
  }
  if (vLiter === null && nVal !== null && cmVal !== null) {
    if (cmVal === 0) {
      return {
        ok: false,
        error: isEn
          ? 'Cₘ must be greater than 0 to compute solution volume.'
          : 'Cₘ phải lớn hơn 0 để tính thể tích dung dịch.',
      };
    }
    const v = nVal / cmVal;
    return {
      ok: true,
      primaryLabel: isEn ? 'Solution volume (V)' : 'Thể tích dung dịch (V)',
      primaryValue: fmt(v, 4),
      primaryUnit: 'L',
      steps: [
        'V = n / Cₘ',
        `V = ${fmt(nVal)} / ${fmt(cmVal)} = ${fmt(v, 4)} L (= ${fmt(v * 1000, 2)} mL)`,
      ],
    };
  }

  return {
    ok: false,
    error: isEn ? 'Leave exactly 1 field blank to solve.' : 'Để trống đúng 1 ô cần tính.',
  };
}

export function computeSolutionPercent(
  mCt: number | null,
  mDd: number | null,
  cPercent: number | null,
  lang: CalcLang = 'vi',
): CalcResult | CalcError {
  const isEn = lang === 'en';
  const fmt = (val: number, maxDec = 4) =>
    isEn ? formatChemNumber(val, maxDec).replace(',', '.') : formatChemNumber(val, maxDec);
  const provided = [mCt, mDd, cPercent].filter((v) => v !== null).length;
  if (provided < 2) {
    return {
      ok: false,
      error: isEn
        ? 'Enter any 2 of the 3 values (solute mass, solution mass, C%).'
        : 'Nhập 2 trong 3 đại lượng (m chất tan, m dung dịch, C%).',
    };
  }
  if (
    (mCt !== null && mCt < 0) ||
    (mDd !== null && mDd <= 0) ||
    (cPercent !== null && (cPercent < 0 || cPercent > 100))
  ) {
    return {
      ok: false,
      error: isEn
        ? 'Solution mass > 0, solute mass ≥ 0, and C% must be between 0–100%.'
        : 'm dung dịch > 0, m chất tan ≥ 0 và nồng độ C% phải nằm trong khoảng 0–100%.',
    };
  }

  if (cPercent === null && mCt !== null && mDd !== null) {
    if (mCt > mDd) {
      return {
        ok: false,
        error: isEn
          ? 'Solute mass cannot exceed solution mass.'
          : 'Khối lượng chất tan không thể lớn hơn khối lượng dung dịch.',
      };
    }
    const c = (mCt / mDd) * 100;
    const mWater = mDd - mCt;
    return {
      ok: true,
      primaryLabel: isEn ? 'Mass percent (C%)' : 'Nồng độ phần trăm (C%)',
      primaryValue: fmt(c, 3),
      primaryUnit: '%',
      steps: isEn
        ? [
            'C% = (m solute / m solution) × 100%',
            `C% = (${fmt(mCt)} / ${fmt(mDd)}) × 100% = ${fmt(c, 3)}%`,
            `Solvent mass (water): m H₂O = ${fmt(mDd)} − ${fmt(mCt)} = ${fmt(mWater, 3)} g`,
          ]
        : [
            'C% = (m chất tan / m dung dịch) × 100%',
            `C% = (${fmt(mCt)} / ${fmt(mDd)}) × 100% = ${fmt(c, 3)}%`,
            `Khối lượng dung môi (nước): m H₂O = ${fmt(mDd)} − ${fmt(mCt)} = ${fmt(mWater, 3)} g`,
          ],
    };
  }
  if (mCt === null && mDd !== null && cPercent !== null) {
    const m = (mDd * cPercent) / 100;
    return {
      ok: true,
      primaryLabel: isEn ? 'Solute mass' : 'Khối lượng chất tan',
      primaryValue: fmt(m, 4),
      primaryUnit: 'g',
      steps: isEn
        ? [
            'm solute = (m solution × C%) / 100%',
            `m solute = (${fmt(mDd)} × ${fmt(cPercent)}) / 100 = ${fmt(m, 4)} g`,
          ]
        : [
            'm chất tan = (m dung dịch × C%) / 100%',
            `m chất tan = (${fmt(mDd)} × ${fmt(cPercent)}) / 100 = ${fmt(m, 4)} g`,
          ],
    };
  }
  if (mDd === null && mCt !== null && cPercent !== null) {
    if (cPercent === 0) {
      return {
        ok: false,
        error: isEn
          ? 'C% must be greater than 0 to compute solution mass.'
          : 'C% phải lớn hơn 0 để tính khối lượng dung dịch.',
      };
    }
    const m = (mCt * 100) / cPercent;
    return {
      ok: true,
      primaryLabel: isEn ? 'Solution mass' : 'Khối lượng dung dịch',
      primaryValue: fmt(m, 4),
      primaryUnit: 'g',
      steps: isEn
        ? [
            'm solution = (m solute × 100%) / C%',
            `m solution = (${fmt(mCt)} × 100) / ${fmt(cPercent)} = ${fmt(m, 4)} g`,
            `Solvent mass (water): m H₂O = ${fmt(m - mCt, 4)} g`,
          ]
        : [
            'm dung dịch = (m chất tan × 100%) / C%',
            `m dung dịch = (${fmt(mCt)} × 100) / ${fmt(cPercent)} = ${fmt(m, 4)} g`,
            `Khối lượng dung môi (nước): m H₂O = ${fmt(m - mCt, 4)} g`,
          ],
    };
  }

  return {
    ok: false,
    error: isEn ? 'Leave exactly 1 field blank to solve.' : 'Để trống đúng 1 ô cần tính.',
  };
}

export function computeDilution(
  c1: number | null,
  v1: number | null,
  c2: number | null,
  v2: number | null,
  lang: CalcLang = 'vi',
): CalcResult | CalcError {
  const isEn = lang === 'en';
  const fmt = (val: number, maxDec = 4) =>
    isEn ? formatChemNumber(val, maxDec).replace(',', '.') : formatChemNumber(val, maxDec);
  const missing = [
    c1 === null ? 'c1' : null,
    v1 === null ? 'v1' : null,
    c2 === null ? 'c2' : null,
    v2 === null ? 'v2' : null,
  ].filter(Boolean) as string[];

  if (missing.length !== 1) {
    return {
      ok: false,
      error: isEn
        ? 'Enter exactly 3 of the 4 values (C₁, V₁, C₂, V₂) and leave the target blank.'
        : 'Nhập đúng 3 trong 4 đại lượng (C₁, V₁, C₂, V₂) và để trống ô cần tìm.',
    };
  }
  if (
    (c1 !== null && c1 <= 0) ||
    (v1 !== null && v1 <= 0) ||
    (c2 !== null && c2 <= 0) ||
    (v2 !== null && v2 <= 0)
  ) {
    return {
      ok: false,
      error: isEn
        ? 'All values C₁, V₁, C₂, and V₂ must be greater than 0.'
        : 'Mọi giá trị C₁, V₁, C₂, V₂ phải lớn hơn 0.',
    };
  }

  const key = missing[0];
  if (key === 'v2' && c1 !== null && v1 !== null && c2 !== null) {
    const out = (c1 * v1) / c2;
    const added = out - v1;
    if (added < -1e-9) {
      return {
        ok: false,
        error: isEn
          ? 'For dilution, final concentration C₂ must be ≤ C₁ (so V₂ ≥ V₁).'
          : 'Khi pha loãng, nồng độ C₂ phải nhỏ hơn hoặc bằng C₁ (vì V₂ ≥ V₁).',
      };
    }
    return {
      ok: true,
      primaryLabel: isEn ? 'Final solution volume (V₂)' : 'Thể tích dung dịch sau (V₂)',
      primaryValue: fmt(out, 4),
      primaryUnit: isEn ? 'L (or same unit as V₁)' : 'L (hoặc cùng đơn vị V₁)',
      steps: [
        'C₁ × V₁ = C₂ × V₂  ⇒  V₂ = (C₁ × V₁) / C₂',
        `V₂ = (${fmt(c1)} × ${fmt(v1)}) / ${fmt(c2)} = ${fmt(out, 4)}`,
        isEn
          ? `Solvent to add: ΔV = V₂ − V₁ = ${fmt(Math.max(0, added), 4)}`
          : `Lượng dung môi cần thêm: ΔV = V₂ − V₁ = ${fmt(Math.max(0, added), 4)}`,
      ],
    };
  }
  if (key === 'c2' && c1 !== null && v1 !== null && v2 !== null) {
    const out = (c1 * v1) / v2;
    return {
      ok: true,
      primaryLabel: isEn ? 'Final concentration (C₂)' : 'Nồng độ sau (C₂)',
      primaryValue: fmt(out, 4),
      primaryUnit: isEn ? 'same unit as C₁' : 'cùng đơn vị C₁',
      steps: [
        'C₂ = (C₁ × V₁) / V₂',
        `C₂ = (${fmt(c1)} × ${fmt(v1)}) / ${fmt(v2)} = ${fmt(out, 4)}`,
      ],
    };
  }
  if (key === 'v1' && c1 !== null && c2 !== null && v2 !== null) {
    const out = (c2 * v2) / c1;
    if (out > v2 + 1e-9) {
      return {
        ok: false,
        error: isEn
          ? 'For dilution, V₁ must be ≤ V₂ (i.e., C₁ ≥ C₂).'
          : 'Cần lấy V₁ ≤ V₂ khi pha loãng (tức là C₁ ≥ C₂).',
      };
    }
    return {
      ok: true,
      primaryLabel: isEn ? 'Initial stock volume (V₁)' : 'Thể tích dung dịch đầu cần lấy (V₁)',
      primaryValue: fmt(out, 4),
      primaryUnit: isEn ? 'same unit as V₂' : 'cùng đơn vị V₂',
      steps: [
        'V₁ = (C₂ × V₂) / C₁',
        `V₁ = (${fmt(c2)} × ${fmt(v2)}) / ${fmt(c1)} = ${fmt(out, 4)}`,
        isEn
          ? `Dilute with distilled water to V₂ (add ≈ ${fmt(Math.max(0, v2 - out), 4)})`
          : `Thêm nước cất vừa đủ đến V₂ (≈ ${fmt(Math.max(0, v2 - out), 4)})`,
      ],
    };
  }
  if (key === 'c1' && v1 !== null && c2 !== null && v2 !== null) {
    const out = (c2 * v2) / v1;
    return {
      ok: true,
      primaryLabel: isEn ? 'Initial concentration (C₁)' : 'Nồng độ dung dịch ban đầu (C₁)',
      primaryValue: fmt(out, 4),
      primaryUnit: isEn ? 'same unit as C₂' : 'cùng đơn vị C₂',
      steps: [
        'C₁ = (C₂ × V₂) / V₁',
        `C₁ = (${fmt(c2)} × ${fmt(v2)}) / ${fmt(v1)} = ${fmt(out, 4)}`,
      ],
    };
  }

  return {
    ok: false,
    error: isEn
      ? 'Cannot compute with the current values.'
      : 'Không thể tính toán với dữ liệu hiện tại.',
  };
}

export type PressureUnitId = 'atm' | 'bar' | 'kPa' | 'mmHg' | 'Torr';

export const PRESSURE_FACTOR_TO_ATM: Record<PressureUnitId, number> = {
  atm: 1,
  bar: 100 / 101.325,
  kPa: 1 / 101.325,
  mmHg: 1 / 760,
  Torr: 1 / 760,
};

export function convertPressureUnits(
  value: number,
  fromUnit: PressureUnitId,
): Record<PressureUnitId, number> {
  const atm = value * PRESSURE_FACTOR_TO_ATM[fromUnit];
  return {
    atm,
    bar: atm / PRESSURE_FACTOR_TO_ATM.bar,
    kPa: atm / PRESSURE_FACTOR_TO_ATM.kPa,
    mmHg: atm / PRESSURE_FACTOR_TO_ATM.mmHg,
    Torr: atm / PRESSURE_FACTOR_TO_ATM.Torr,
  };
}

export type OrbitalSpin = 'empty' | 'up' | 'up-down';

export interface SubshellOrbitalData {
  label: string; // e.g. '3d', '4s'
  n: number;
  subshell: 's' | 'p' | 'd' | 'f';
  electrons: number;
  capacity: number;
  boxes: OrbitalSpin[];
  unpaired: number;
  isValence: boolean;
}

export interface OrbitalDiagramData {
  subshells: SubshellOrbitalData[];
  valenceSubshells: SubshellOrbitalData[];
  unpairedCount: number;
  valenceElectrons: number;
  maxN: number;
}

const SUBSHELL_BOX_COUNT: Record<'s' | 'p' | 'd' | 'f', number> = {
  s: 1,
  p: 3,
  d: 5,
  f: 7,
};

function fillHundBoxes(subshell: 's' | 'p' | 'd' | 'f', electrons: number): OrbitalSpin[] {
  const boxCount = SUBSHELL_BOX_COUNT[subshell];
  const boxes: OrbitalSpin[] = Array.from({ length: boxCount }, () => 'empty');
  const clamped = Math.max(0, Math.min(boxCount * 2, electrons));

  for (let i = 0; i < Math.min(boxCount, clamped); i++) {
    boxes[i] = 'up';
  }
  const pairs = Math.max(0, clamped - boxCount);
  for (let i = 0; i < pairs; i++) {
    boxes[i] = 'up-down';
  }
  return boxes;
}

/**
 * Derive subshell orbital box diagrams directly from an element's real `fullConfig`
 * (including Aufbau exceptions like Cr, Cu, Mo, Pd, Ag, Pt, Au).
 */
export function buildOrbitalDiagram(fullConfig: string): OrbitalDiagramData {
  const regex = /(\d)([spdf])(\d+)/g;
  const parsed: Array<{
    n: number;
    subshell: 's' | 'p' | 'd' | 'f';
    electrons: number;
  }> = [];

  let match: RegExpExecArray | null;
  while ((match = regex.exec(fullConfig)) !== null) {
    parsed.push({
      n: Number(match[1]),
      subshell: match[2] as 's' | 'p' | 'd' | 'f',
      electrons: Number(match[3]),
    });
  }

  const maxN = parsed.reduce((acc, item) => Math.max(acc, item.n), 1);

  const subshells: SubshellOrbitalData[] = parsed.map((item) => {
    const boxes = fillHundBoxes(item.subshell, item.electrons);
    const capacity = SUBSHELL_BOX_COUNT[item.subshell] * 2;
    const unpaired = boxes.filter((b) => b === 'up').length;
    const isOuterShell = item.n === maxN;
    const isUnfilledInner = item.electrons < capacity;
    const isTransitionD = item.subshell === 'd' && item.n === maxN - 1;
    const isValence = isOuterShell || isUnfilledInner || isTransitionD;

    return {
      label: `${item.n}${item.subshell}`,
      n: item.n,
      subshell: item.subshell,
      electrons: item.electrons,
      capacity,
      boxes,
      unpaired,
      isValence,
    };
  });

  // For heavier post-transition / p-block elements where (n-1)d is completely full,
  // still keep outer s/p + (n-1)d compact, while avoiding showing completely full (n-2)f.
  const valenceSubshells = subshells.filter(
    (s) => s.n === maxN || s.unpaired > 0 || (s.subshell === 'd' && s.n === maxN - 1),
  );
  // Ensure at least the final subshell is shown (e.g. Pd [Kr]4d10 has maxN=4)
  if (valenceSubshells.length === 0 && subshells.length > 0) {
    valenceSubshells.push(subshells[subshells.length - 1]);
  }

  const unpairedCount = subshells.reduce((sum, s) => sum + s.unpaired, 0);
  const valenceElectrons = subshells
    .filter((s) => s.n === maxN || s.unpaired > 0)
    .reduce((sum, s) => sum + s.electrons, 0);

  return {
    subshells,
    valenceSubshells,
    unpairedCount,
    valenceElectrons,
    maxN,
  };
}
