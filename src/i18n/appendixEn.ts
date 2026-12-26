import type {
  ElementCategory,
  ElementOrigin,
  ElementState,
  SolubilityCode,
} from '../types/chemistry';
import type { Language } from './I18nContext';
import {
  CATEGORIES,
  ORIGIN_LABELS,
  ORIGIN_SHORT,
  SOLUBILITY_NOTES,
  STATE_LABELS,
  type IonItem,
} from '../data/appendix';

export const CATEGORY_LABELS_EN: Record<ElementCategory, { label: string; shortLabel: string }> = {
  am: { label: 'Alkali metals (IA)', shortLabel: 'Alkali' },
  ae: { label: 'Alkaline earth metals (IIA)', shortLabel: 'Alk. earth' },
  tm: { label: 'Transition metals', shortLabel: 'Transition' },
  pt: { label: 'Post-transition metals', shortLabel: 'Post-trans.' },
  md: { label: 'Metalloids', shortLabel: 'Metalloid' },
  nm: { label: 'Reactive nonmetals', shortLabel: 'Nonmetal' },
  ha: { label: 'Halogens (VIIA)', shortLabel: 'Halogen' },
  ng: { label: 'Noble gases (VIIIA)', shortLabel: 'Noble gas' },
  la: { label: 'Lanthanides (57–71)', shortLabel: 'Lanthanide' },
  ac: { label: 'Actinides (89–103)', shortLabel: 'Actinide' },
};

export const STATE_LABELS_EN: Record<ElementState, string> = {
  r: 'Solid',
  l: 'Liquid',
  k: 'Gas',
  '?': 'Unknown',
};

export const ORIGIN_LABELS_EN: Record<ElementOrigin, string> = {
  tn: 'Natural',
  pr: 'Decay product',
  nt: 'Synthetic',
};

export const ORIGIN_SHORT_EN: Record<ElementOrigin, string> = {
  tn: 'Nat.',
  pr: 'Dec.',
  nt: 'Syn.',
};

export const SOLUBILITY_NOTES_EN: Record<SolubilityCode, string> = {
  T: 'Soluble in water',
  I: 'Slightly soluble',
  K: 'Insoluble (precipitate)',
  '–': 'Decomposes / does not exist in water',
};

export function getCategoryLabel(key: ElementCategory, lang: Language): string {
  if (lang === 'en') return CATEGORY_LABELS_EN[key].label;
  return CATEGORIES.find((c) => c.key === key)?.label ?? key;
}

export function getCategoryShortLabel(key: ElementCategory, lang: Language): string {
  if (lang === 'en') return CATEGORY_LABELS_EN[key].shortLabel;
  return CATEGORIES.find((c) => c.key === key)?.shortLabel ?? key;
}

export function getStateLabel(state: ElementState, lang: Language): string {
  return lang === 'en' ? STATE_LABELS_EN[state] : STATE_LABELS[state];
}

export function getOriginLabel(origin: ElementOrigin, lang: Language): string {
  return lang === 'en' ? ORIGIN_LABELS_EN[origin] : ORIGIN_LABELS[origin];
}

export function getOriginShort(origin: ElementOrigin, lang: Language): string {
  return lang === 'en' ? ORIGIN_SHORT_EN[origin] : ORIGIN_SHORT[origin];
}

export function getSolubilityNote(code: SolubilityCode, lang: Language): string {
  return lang === 'en' ? SOLUBILITY_NOTES_EN[code] : SOLUBILITY_NOTES[code];
}

export function getDisplayGroupLabel(groupLabel: string, lang: Language): string {
  if (lang === 'vi') return groupLabel;
  return groupLabel.replace('Họ Ln', 'Lanthanides').replace('Họ An', 'Actinides');
}

export function getDisplayYear(year: string, lang: Language): string {
  if (lang === 'vi') return year;
  if (/cổ đại/i.test(year)) return 'Ancient';
  return year;
}

export function getLocalizedIonNote(note: string | undefined, lang: Language): string | undefined {
  if (!note || lang === 'vi') return note;
  const map: Record<string, string> = {
    Cation: 'Cation',
    vàng: 'yellow',
    'da cam': 'orange',
  };
  return map[note] ?? note;
}

export function getIonDisplayName(ion: IonItem, lang: Language): string {
  // Ion names are already IUPAC English (chloride, sulfate, etc.)
  return lang === 'en' ? ion.name : ion.name;
}

export const ACTIVITY_RULES_EN: Record<
  'water' | 'beforeH' | 'afterAl' | 'afterH',
  { title: string; body: string }
> = {
  water: {
    title: 'K, Ba, Ca, Na',
    body: 'React vigorously with H₂O at room temperature to form alkali + H₂↑. Cannot directly displace other metals from aqueous salt solutions.',
  },
  beforeH: {
    title: 'Before (H): K → Pb',
    body: 'Displace H₂↑ from dilute HCl or H₂SO₄. From Mg → Pb, a more active metal displaces a less active one from salt solutions.',
  },
  afterAl: {
    title: 'After Al: Zn → Au',
    body: 'Their oxides are reduced by H₂, CO, or C at high temperature to form the metal (pyrometallurgy). Oxides of K → Al are not reduced by CO/H₂.',
  },
  afterH: {
    title: 'After (H): Cu → Au',
    body: 'Do not dissolve in dilute HCl or H₂SO₄. Cu, Hg, Ag dissolve in HNO₃ or hot conc. H₂SO₄; Au and Pt dissolve only in aqua regia.',
  },
};

export const SOLUBILITY_SPECIAL_EN: Record<string, string> = {
  'OH⁻|Ag⁺': 'AgOH → Ag₂O↓ + H₂O',
  'OH⁻|Hg²⁺': 'Hg(OH)₂ → HgO↓ + H₂O',
  'Cl⁻|Pb²⁺': 'PbCl₂ is sparingly soluble in cold water, soluble in hot water',
  'CO₃²⁻|H⁺': 'H₂CO₃ readily decomposes into CO₂↑ + H₂O',
  'SO₃²⁻|H⁺': 'H₂SO₃ readily decomposes into SO₂↑ + H₂O',
  'I⁻|Fe³⁺': 'Fe³⁺ + I⁻ → Fe²⁺ + I₂',
  'I⁻|Cu²⁺': 'Cu²⁺ + I⁻ → CuI↓ + I₂',
  'S²⁻|Fe³⁺': 'Fe³⁺ + S²⁻ → FeS↓ + S↓',
};

export const PERIODIC_TRENDS_EN: ReadonlyArray<{
  property: string;
  acrossPeriod: string;
  downGroup: string;
}> = [
  { property: 'Atomic radius', acrossPeriod: 'Decreases ↓', downGroup: 'Increases ↑' },
  { property: 'Electronegativity (χ)', acrossPeriod: 'Increases ↑', downGroup: 'Decreases ↓' },
  { property: 'Ionization energy (I₁)', acrossPeriod: 'Generally increases ↑', downGroup: 'Decreases ↓' },
  { property: 'Metallic character', acrossPeriod: 'Decreases ↓', downGroup: 'Increases ↑' },
  { property: 'Nonmetallic character', acrossPeriod: 'Increases ↑', downGroup: 'Decreases ↓' },
  { property: 'Highest oxide & hydroxide', acrossPeriod: 'Base ↓ → Acid ↑', downGroup: 'Base ↑ → Acid ↓' },
];

export const GOLDEN_NOTES_EN: ReadonlyArray<{ title: string; summary: string }> = [
  {
    title: 'Valence ≠ Oxidation state',
    summary:
      'Valence counts covalent/ionic bonds (always positive, Roman numerals). Oxidation state is a formal signed charge (+, −, 0). E.g., in HNO₃, N has valence IV but oxidation state +5; in H₂O₂, O has valence II but oxidation state −1; in N₂, N has valence III but oxidation state 0.',
  },
  {
    title: 'Electron configuration exceptions (‡)',
    summary:
      'Due to extra stability of half-filled (d⁵) or fully filled (d¹⁰) subshells: Cr ([Ar]3d⁵4s¹), Cu ([Ar]3d¹⁰4s¹), Mo ([Kr]4d⁵5s¹), Ag ([Kr]4d¹⁰5s¹), Pd ([Kr]4d¹⁰), Au ([Xe]4f¹⁴5d¹⁰6s¹), Pt ([Xe]4f¹⁴5d⁹6s¹), plus f-block exceptions (La, Ce, Gd, Ac, Th, Pa, U, Np, Cm, Lr).',
  },
  {
    title: 'Special positions',
    summary:
      'H sits in group IA because it has 1 outer electron, though it is a nonmetal. He has a filled 1s² shell (2 valence e⁻) so it sits in VIIIA. Mn²⁺ and Fe³⁺ both have stable half-filled 3d⁵ subshells.',
  },
  {
    title: 'Data conventions',
    summary:
      'Standard reference forms for mp/bp: C (graphite), P (white phosphorus), S (rhombic sulfur). [Number] is the mass number of the longest-lived isotope. (...) denotes a predicted theoretical value. † indicates sublimation (C, As).',
  },
];

export const REDOX_NOTES_EN: Record<string, string> = {
  H: 'Standard Hydrogen Electrode (SHE)',
  Fe32: 'Transition-ion couple',
  MnO4: 'Acidic medium',
  F2: 'Strongest oxidizing agent',
};

export const UNIVERSAL_PH_DESC_EN: Record<number, string> = {
  0: 'Very strong acid',
  1: 'Strong acid',
  2: 'Strong acid',
  3: 'Moderately strong acid',
  4: 'Weak acid',
  5: 'Weak acid',
  6: 'Very weak acid',
  7: 'Neutral',
  8: 'Very weak base',
  9: 'Weak base',
  10: 'Weak base',
  11: 'Moderately strong base',
  12: 'Strong base',
  13: 'Strong base',
  14: 'Very strong base',
};

export function getPhIndicatorEn(
  name: string,
  ph: number,
): { name: string; transitionRange: string; label: string } {
  if (name === 'Quỳ tím') {
    return {
      name: 'Litmus',
      transitionRange: 'pH 5.0 – 8.0',
      label: ph < 6 ? 'Red (acidic)' : ph > 8 ? 'Blue (basic)' : 'Violet (neutral)',
    };
  }
  if (name === 'Phenolphtalein') {
    return {
      name: 'Phenolphthalein',
      transitionRange: 'pH 8.2 – 10.0',
      label: ph < 8.2 ? 'Colorless' : ph < 9.5 ? 'Pale pink (transition)' : 'Pink / Magenta',
    };
  }
  return {
    name: 'Methyl orange',
    transitionRange: 'pH 3.1 – 4.4',
    label: ph <= 3.1 ? 'Red' : ph < 4.4 ? 'Orange (transition)' : 'Yellow',
  };
}

export const ION_TESTS_EN: ReadonlyArray<{ reagent: string; phenomenon: string; note?: string }> = [
  { reagent: 'aq. AgNO₃', phenomenon: 'White precipitate AgCl↓', note: 'Insoluble in HNO₃' },
  { reagent: 'aq. AgNO₃', phenomenon: 'Pale yellow precipitate AgBr↓' },
  { reagent: 'aq. AgNO₃', phenomenon: 'Deep yellow precipitate AgI↓' },
  { reagent: 'aq. BaCl₂ / Ba(NO₃)₂', phenomenon: 'White precipitate BaSO₄↓', note: 'Insoluble in strong acids' },
  { reagent: 'Acid (HCl)', phenomenon: 'Effervescence of CO₂↑ turning limewater milky' },
  { reagent: 'Acid (HCl)', phenomenon: 'Pungent SO₂↑ gas decolorizing aq. Br₂' },
  { reagent: 'aq. AgNO₃ (neutral)', phenomenon: 'Yellow precipitate Ag₃PO₄↓', note: 'Soluble in HNO₃' },
  { reagent: 'Alkali (NaOH, heat)', phenomenon: 'Pungent NH₃↑ gas turning moist litmus blue' },
  { reagent: 'aq. NaOH', phenomenon: 'Greenish-white ppt → reddish-brown in air', note: 'Fe(OH)₂ → Fe(OH)₃' },
  { reagent: 'aq. NaOH or KSCN', phenomenon: 'Reddish-brown Fe(OH)₃↓; blood-red with KSCN' },
  { reagent: 'aq. NaOH / NH₃', phenomenon: 'Light blue Cu(OH)₂↓; dissolves in excess NH₃ to deep blue' },
  { reagent: 'aq. NaOH (dropwise → excess)', phenomenon: 'White gelatinous ppt, dissolves in excess alkali' },
  { reagent: 'aq. H₂SO₄ / K₂CrO₄', phenomenon: 'White BaSO₄↓ / yellow BaCrO₄↓' },
];

export const GAS_TESTS_EN: ReadonlyArray<{ reagent: string; phenomenon: string; note?: string }> = [
  { reagent: 'Lit splint / heated CuO', phenomenon: 'Burns with a squeaky pop; reduces black CuO → red Cu' },
  { reagent: 'Glowing splint', phenomenon: 'Relights the glowing splint' },
  { reagent: 'Excess Ca(OH)₂(aq)', phenomenon: 'Turns limewater milky (CaCO₃↓)' },
  { reagent: 'aq. Br₂ / KMnO₄', phenomenon: 'Pungent odor; decolorizes Br₂ / purple KMnO₄' },
  { reagent: 'Moist litmus / conc. HCl', phenomenon: 'Turns litmus blue; dense white NH₄Cl fumes' },
  { reagent: 'Moist litmus / aq. NH₃', phenomenon: 'Turns litmus red; dense white NH₄Cl fumes' },
  { reagent: 'Moist KI–starch paper', phenomenon: 'Yellow-green, choking gas; turns paper blue-black' },
  { reagent: 'aq. Pb(NO₃)₂ / CuSO₄', phenomenon: 'Rotten-egg smell; black PbS↓ / CuS↓ precipitate' },
  { reagent: 'Air (O₂)', phenomenon: 'Colorless → turns reddish-brown NO₂ in air' },
  { reagent: 'Direct observation', phenomenon: 'Reddish-brown gas, pungent and toxic' },
];

export const FLAME_COLORS_EN: Record<string, string> = {
  'Li⁺': 'Crimson red',
  'Na⁺': 'Bright yellow',
  'K⁺': 'Lilac violet',
  'Ca²⁺': 'Brick orange-red',
  'Sr²⁺': 'Scarlet red',
  'Ba²⁺': 'Yellow-green',
  'Cu²⁺': 'Blue-green',
};

export const PRESSURE_UNIT_DESC_EN: Record<string, string> = {
  atm: 'Standard atmosphere (STP)',
  bar: 'Bar (SATP / GDPT 2018)',
  kPa: 'Kilopascal (SI)',
  mmHg: 'Millimeter of mercury',
  Torr: 'Torricelli (≈ mmHg)',
};
