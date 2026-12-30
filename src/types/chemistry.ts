export type ElementCategory =
  | 'am'
  | 'ae'
  | 'tm'
  | 'pt'
  | 'md'
  | 'nm'
  | 'ha'
  | 'ng'
  | 'la'
  | 'ac';

export type ElectronBlock = 's' | 'p' | 'd' | 'f';
export type ElementState = 'r' | 'l' | 'k' | '?';
export type ElementOrigin = 'tn' | 'pr' | 'nt';

export type ElementTuple = [
  z: number,
  row: number,
  col: number,
  symbol: string,
  iupac: string,
  vnName: string,
  mass: string,
  category: ElementCategory,
  block: ElectronBlock,
  valence: string,
  oxidation: string,
  eConfig: string,
  en: string,
  state25: ElementState,
  mpC: string,
  bpC: string,
  density: string,
  year: string,
  origin: ElementOrigin,
];

export interface ChemicalElement {
  z: number;
  row: number;
  col: number;
  period: number;
  groupLabel: string;
  symbol: string;
  iupac: string;
  vnName: string;
  mass: string;
  massNum: number | null;
  category: ElementCategory;
  block: ElectronBlock;
  valence: string;
  valencePlain: string;
  isPredicted: boolean;
  oxidation: string;
  eConfig: string;
  isConfigException: boolean;
  en: string;
  enNum: number | null;
  state25: ElementState;
  mpC: string;
  mpNum: number | null;
  isSublimating: boolean;
  bpC: string;
  bpNum: number | null;
  density: string;
  densityNum: number | null;
  densityUnit: 'g/cm³' | 'g/L' | '';
  year: string;
  yearNum: number | null;
  origin: ElementOrigin;
  fullConfig: string;
  shells: number[];
  searchText: string;
}

export type AppView =
  | 'table'
  | 'handbook'
  | 'compare'
  | 'compounds'
  | 'balancer'
  | 'calculator'
  | 'formulas'
  | 'practice'
  | 'appendix'
  | 'guide';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type PaletteId =
  | 'ocean'
  | 'emerald'
  | 'lavender'
  | 'rose'
  | 'amber'
  | 'teal'
  | 'indigo'
  | 'mono'
  | 'dynamic';

export type TemperatureUnit = 'C' | 'F' | 'K';

export type TableOverlay =
  | 'category'
  | 'block'
  | 'electronegativity'
  | 'temperature'
  | 'origin';

export type SortKey = 'z' | 'mass' | 'en' | 'mp' | 'bp' | 'density' | 'year';
export type SortDir = 'asc' | 'desc';

export type SolubilityCode = 'T' | 'I' | 'K' | '–';
