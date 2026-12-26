import type {
  ElementCategory,
  ElementOrigin,
  ElementState,
  SolubilityCode,
} from '../types/chemistry';

export const GROUPS_HEADER: ReadonlyArray<{ number: string; roman: string }> = [
  { number: '1', roman: 'IA' },
  { number: '2', roman: 'IIA' },
  { number: '3', roman: 'IIIB' },
  { number: '4', roman: 'IVB' },
  { number: '5', roman: 'VB' },
  { number: '6', roman: 'VIB' },
  { number: '7', roman: 'VIIB' },
  { number: '8', roman: 'VIIIB' },
  { number: '9', roman: 'VIIIB' },
  { number: '10', roman: 'VIIIB' },
  { number: '11', roman: 'IB' },
  { number: '12', roman: 'IIB' },
  { number: '13', roman: 'IIIA' },
  { number: '14', roman: 'IVA' },
  { number: '15', roman: 'VA' },
  { number: '16', roman: 'VIA' },
  { number: '17', roman: 'VIIA' },
  { number: '18', roman: 'VIIIA' },
];

export const CATEGORIES: ReadonlyArray<{
  key: ElementCategory;
  label: string;
  shortLabel: string;
}> = [
  { key: 'am', label: 'Kim loại kiềm (IA)', shortLabel: 'KL kiềm' },
  { key: 'ae', label: 'Kim loại kiềm thổ (IIA)', shortLabel: 'Kiềm thổ' },
  { key: 'tm', label: 'Kim loại chuyển tiếp', shortLabel: 'Chuyển tiếp' },
  { key: 'pt', label: 'Kim loại yếu (sau CT)', shortLabel: 'KL yếu' },
  { key: 'md', label: 'Á kim', shortLabel: 'Á kim' },
  { key: 'nm', label: 'Phi kim', shortLabel: 'Phi kim' },
  { key: 'ha', label: 'Halogen (VIIA)', shortLabel: 'Halogen' },
  { key: 'ng', label: 'Khí hiếm (VIIIA)', shortLabel: 'Khí hiếm' },
  { key: 'la', label: 'Họ Lanthanide (57–71)', shortLabel: 'Lanthanide' },
  { key: 'ac', label: 'Họ Actinide (89–103)', shortLabel: 'Actinide' },
];

export const CATEGORY_LABELS: Record<ElementCategory, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c.label]),
) as Record<ElementCategory, string>;

export const STATE_LABELS: Record<ElementState, string> = {
  r: 'Rắn',
  l: 'Lỏng',
  k: 'Khí',
  '?': 'Chưa rõ',
};

export const ORIGIN_LABELS: Record<ElementOrigin, string> = {
  tn: 'Tự nhiên',
  pr: 'Phân rã phóng xạ',
  nt: 'Nhân tạo',
};

export const ORIGIN_SHORT: Record<ElementOrigin, string> = {
  tn: 'TN',
  pr: 'PR',
  nt: 'NT',
};

export const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'] as const;

export const NOBLE_CORES: Record<string, string> = {
  He: '1s2',
  Ne: '1s2 2s2 2p6',
  Ar: '1s2 2s2 2p6 3s2 3p6',
  Kr: '1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6',
  Xe: '1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6',
  Rn: '1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 4f14 5s2 5p6 5d10 6s2 6p6',
};

export const GROUP_LABELS: Record<number, string> = {
  1: 'IA (1)',
  2: 'IIA (2)',
  3: 'IIIB (3)',
  4: 'IVB (4)',
  5: 'VB (5)',
  6: 'VIB (6)',
  7: 'VIIB (7)',
  8: 'VIIIB (8)',
  9: 'VIIIB (9)',
  10: 'VIIIB (10)',
  11: 'IB (11)',
  12: 'IIB (12)',
  13: 'IIIA (13)',
  14: 'IVA (14)',
  15: 'VA (15)',
  16: 'VIA (16)',
  17: 'VIIA (17)',
  18: 'VIIIA (18)',
};

// A. Dãy hoạt động hóa học của kim loại (từ tệp đính kèm trang 7)
export interface ActivityMetal {
  symbol: string;
  z: number;
  tier: 'hi' | 'md' | 'hyd' | 'lo';
  display: string;
}

export const ACTIVITY_SERIES: ReadonlyArray<ActivityMetal> = [
  { symbol: 'K', z: 19, tier: 'hi', display: 'K' },
  { symbol: 'Ba', z: 56, tier: 'hi', display: 'Ba' },
  { symbol: 'Ca', z: 20, tier: 'hi', display: 'Ca' },
  { symbol: 'Na', z: 11, tier: 'hi', display: 'Na' },
  { symbol: 'Mg', z: 12, tier: 'md', display: 'Mg' },
  { symbol: 'Al', z: 13, tier: 'md', display: 'Al' },
  { symbol: 'Zn', z: 30, tier: 'md', display: 'Zn' },
  { symbol: 'Cr', z: 24, tier: 'md', display: 'Cr' },
  { symbol: 'Fe', z: 26, tier: 'md', display: 'Fe' },
  { symbol: 'Ni', z: 28, tier: 'md', display: 'Ni' },
  { symbol: 'Sn', z: 50, tier: 'md', display: 'Sn' },
  { symbol: 'Pb', z: 82, tier: 'md', display: 'Pb' },
  { symbol: 'H', z: 1, tier: 'hyd', display: '(H)' },
  { symbol: 'Cu', z: 29, tier: 'lo', display: 'Cu' },
  { symbol: 'Hg', z: 80, tier: 'lo', display: 'Hg' },
  { symbol: 'Ag', z: 47, tier: 'lo', display: 'Ag' },
  { symbol: 'Pt', z: 78, tier: 'lo', display: 'Pt' },
  { symbol: 'Au', z: 79, tier: 'lo', display: 'Au' },
];

export const ACTIVITY_RULES: ReadonlyArray<{
  id: 'water' | 'beforeH' | 'afterAl' | 'afterH';
  title: string;
  body: string;
  tone: string;
}> = [
  {
    id: 'water',
    title: 'K, Ba, Ca, Na',
    body: 'Tác dụng mạnh với H₂O ở nhiệt độ thường tạo kiềm + H₂↑. Không dùng để đẩy kim loại khác trực tiếp trong dd muối.',
    tone: 'rose',
  },
  {
    id: 'beforeH',
    title: 'Trước (H): K → Pb',
    body: 'Đẩy được H₂↑ từ HCl, H₂SO₄ loãng. Từ Mg → Pb đứng trước đẩy đứng sau ra khỏi dd muối.',
    tone: 'amber',
  },
  {
    id: 'afterAl',
    title: 'Sau Al: Zn → Au',
    body: 'Oxide bị khử bởi H₂, CO, C ở nhiệt độ cao thành kim loại (nhiệt luyện). Oxide K→Al không bị khử bởi CO/H₂.',
    tone: 'teal',
  },
  {
    id: 'afterH',
    title: 'Sau (H): Cu → Au',
    body: 'Không tan trong HCl, H₂SO₄ loãng. Cu, Hg, Ag tan trong HNO₃, H₂SO₄ đặc nóng; Au, Pt chỉ tan trong nước cường toan.',
    tone: 'slate',
  },
];

// B. Bảng tính tan (25°C, 1 atm)
export const SOLUBILITY_CATIONS: ReadonlyArray<{ label: string; z: number; symbol: string }> = [
  { label: 'H⁺', z: 1, symbol: 'H' },
  { label: 'NH₄⁺', z: 7, symbol: 'N' },
  { label: 'K⁺', z: 19, symbol: 'K' },
  { label: 'Na⁺', z: 11, symbol: 'Na' },
  { label: 'Ba²⁺', z: 56, symbol: 'Ba' },
  { label: 'Ca²⁺', z: 20, symbol: 'Ca' },
  { label: 'Mg²⁺', z: 12, symbol: 'Mg' },
  { label: 'Al³⁺', z: 13, symbol: 'Al' },
  { label: 'Zn²⁺', z: 30, symbol: 'Zn' },
  { label: 'Fe²⁺', z: 26, symbol: 'Fe' },
  { label: 'Fe³⁺', z: 26, symbol: 'Fe' },
  { label: 'Cu²⁺', z: 29, symbol: 'Cu' },
  { label: 'Pb²⁺', z: 82, symbol: 'Pb' },
  { label: 'Ag⁺', z: 47, symbol: 'Ag' },
  { label: 'Hg²⁺', z: 80, symbol: 'Hg' },
];

export const SOLUBILITY_ROWS: ReadonlyArray<{
  anion: string;
  values: ReadonlyArray<SolubilityCode>;
}> = [
  { anion: 'OH⁻', values: ['T', 'T', 'T', 'T', 'T', 'I', 'K', 'K', 'K', 'K', 'K', 'K', 'K', '–', '–'] },
  { anion: 'Cl⁻', values: ['T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'I', 'K', 'T'] },
  { anion: 'Br⁻', values: ['T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'I', 'K', 'I'] },
  { anion: 'I⁻', values: ['T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', '–', '–', 'I', 'K', 'K'] },
  { anion: 'NO₃⁻', values: ['T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T'] },
  { anion: 'SO₄²⁻', values: ['T', 'T', 'T', 'T', 'K', 'I', 'T', 'T', 'T', 'T', 'T', 'T', 'K', 'I', '–'] },
  { anion: 'SO₃²⁻', values: ['T', 'T', 'T', 'T', 'K', 'K', 'I', '–', 'K', 'K', '–', 'K', 'K', 'K', '–'] },
  { anion: 'CO₃²⁻', values: ['T', 'T', 'T', 'T', 'K', 'K', 'K', '–', 'K', 'K', '–', '–', 'K', 'K', '–'] },
  { anion: 'PO₄³⁻', values: ['T', 'T', 'T', 'T', 'K', 'K', 'K', 'K', 'K', 'K', 'K', 'K', 'K', 'K', 'K'] },
  { anion: 'S²⁻', values: ['I', 'T', 'T', 'T', 'T', 'I', '–', '–', 'K', 'K', '–', 'K', 'K', 'K', 'K'] },
  { anion: 'SiO₃²⁻', values: ['K', '–', 'T', 'T', 'K', 'K', 'K', 'K', 'K', 'K', 'K', 'K', 'K', 'K', 'K'] },
  { anion: 'CH₃COO⁻', values: ['T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'I', 'T'] },
];

export const SOLUBILITY_NOTES: Record<SolubilityCode, string> = {
  T: 'Tan tốt trong nước',
  I: 'Ít tan',
  K: 'Không tan (kết tủa)',
  '–': 'Không tồn tại / bị thủy phân trong nước',
};

export const SOLUBILITY_SPECIAL_REACTIONS: ReadonlyArray<{
  key: string;
  label: string;
  equation: string;
}> = [
  { key: 'OH⁻|Ag⁺', label: 'AgOH', equation: 'AgOH → Ag₂O↓ + H₂O' },
  { key: 'OH⁻|Hg²⁺', label: 'Hg(OH)₂', equation: 'Hg(OH)₂ → HgO↓ + H₂O' },
  { key: 'Cl⁻|Pb²⁺', label: 'PbCl₂', equation: 'PbCl₂ ít tan lạnh, tan tốt nước nóng' },
  { key: 'CO₃²⁻|H⁺', label: 'H₂CO₃', equation: 'H₂CO₃ dễ phân hủy thành CO₂↑ + H₂O' },
  { key: 'SO₃²⁻|H⁺', label: 'H₂SO₃', equation: 'H₂SO₃ dễ phân hủy thành SO₂↑ + H₂O' },
  { key: 'I⁻|Fe³⁺', label: 'Fe³⁺ + I⁻', equation: 'Fe³⁺ + I⁻ → Fe²⁺ + I₂' },
  { key: 'I⁻|Cu²⁺', label: 'Cu²⁺ + I⁻', equation: 'Cu²⁺ + I⁻ → CuI↓ + I₂' },
  { key: 'S²⁻|Fe³⁺', label: 'Fe³⁺ + S²⁻', equation: 'Fe³⁺ + S²⁻ → FeS↓ + S↓' },
];

// C. Hóa trị, điện tích & tên IUPAC gốc acid / ion thường gặp
export interface IonItem {
  formula: string;
  name: string;
  valence: 'I' | 'II' | 'III' | 'IV';
  charge: string;
  note?: string;
}

export const ION_ITEMS: ReadonlyArray<IonItem> = [
  { formula: '–F', name: 'fluoride', valence: 'I', charge: '1−' },
  { formula: '–Cl', name: 'chloride', valence: 'I', charge: '1−' },
  { formula: '–Br', name: 'bromide', valence: 'I', charge: '1−' },
  { formula: '–I', name: 'iodide', valence: 'I', charge: '1−' },
  { formula: '–OH', name: 'hydroxide', valence: 'I', charge: '1−' },
  { formula: '–NO₃', name: 'nitrate', valence: 'I', charge: '1−' },
  { formula: '–NO₂', name: 'nitrite', valence: 'I', charge: '1−' },
  { formula: '–ClO', name: 'hypochlorite', valence: 'I', charge: '1−' },
  { formula: '–ClO₃', name: 'chlorate', valence: 'I', charge: '1−' },
  { formula: '–ClO₄', name: 'perchlorate', valence: 'I', charge: '1−' },
  { formula: '–HCO₃', name: 'hydrogencarbonate', valence: 'I', charge: '1−' },
  { formula: '–HSO₄', name: 'hydrogensulfate', valence: 'I', charge: '1−' },
  { formula: '–HSO₃', name: 'hydrogensulfite', valence: 'I', charge: '1−' },
  { formula: '–H₂PO₄', name: 'dihydrogenphosphate', valence: 'I', charge: '1−' },
  { formula: '–CH₃COO', name: 'acetate', valence: 'I', charge: '1−' },
  { formula: '–MnO₄', name: 'permanganate', valence: 'I', charge: '1−' },
  { formula: '–CN', name: 'cyanide', valence: 'I', charge: '1−' },
  { formula: 'NH₄–', name: 'ammonium', valence: 'I', charge: '1+', note: 'Cation' },
  { formula: '=O', name: 'oxide', valence: 'II', charge: '2−' },
  { formula: '=S', name: 'sulfide', valence: 'II', charge: '2−' },
  { formula: '=SO₄', name: 'sulfate', valence: 'II', charge: '2−' },
  { formula: '=SO₃', name: 'sulfite', valence: 'II', charge: '2−' },
  { formula: '=S₂O₃', name: 'thiosulfate', valence: 'II', charge: '2−' },
  { formula: '=CO₃', name: 'carbonate', valence: 'II', charge: '2−' },
  { formula: '=SiO₃', name: 'silicate', valence: 'II', charge: '2−' },
  { formula: '=HPO₄', name: 'hydrogenphosphate', valence: 'II', charge: '2−' },
  { formula: '=CrO₄', name: 'chromate', valence: 'II', charge: '2−', note: 'vàng' },
  { formula: '=Cr₂O₇', name: 'dichromate', valence: 'II', charge: '2−', note: 'da cam' },
  { formula: '≡PO₄', name: 'phosphate', valence: 'III', charge: '3−' },
  { formula: '≡[Fe(CN)₆]', name: 'hexacyanoferrate(III)', valence: 'III', charge: '3−' },
  { formula: '[Fe(CN)₆]⁴⁻', name: 'hexacyanoferrate(II)', valence: 'IV', charge: '4−' },
];

// D. Quy luật biến đổi tuần hoàn
export const PERIODIC_TRENDS: ReadonlyArray<{
  property: string;
  acrossPeriod: string;
  downGroup: string;
  linkedOverlay?: 'electronegativity';
}> = [
  { property: 'Bán kính nguyên tử', acrossPeriod: 'Giảm dần ↓', downGroup: 'Tăng dần ↑' },
  {
    property: 'Độ âm điện (χ)',
    acrossPeriod: 'Tăng dần ↑',
    downGroup: 'Giảm dần ↓',
    linkedOverlay: 'electronegativity',
  },
  { property: 'Năng lượng ion hóa (I₁)', acrossPeriod: 'Nhìn chung tăng ↑', downGroup: 'Giảm dần ↓' },
  { property: 'Tính kim loại', acrossPeriod: 'Giảm dần ↓', downGroup: 'Tăng dần ↑' },
  { property: 'Tính phi kim', acrossPeriod: 'Tăng dần ↑', downGroup: 'Giảm dần ↓' },
  { property: 'Oxide & Hydroxide cao nhất', acrossPeriod: 'Base ↓ → Acid ↑', downGroup: 'Base ↑ → Acid ↓' },
];

// E. Ghi chú vàng khi học & tra cứu (trang 7)
export const GOLDEN_NOTES: ReadonlyArray<{
  title: string;
  summary: string;
  elements: ReadonlyArray<{ symbol: string; z: number }>;
}> = [
  {
    title: 'Hóa trị ≠ Số oxi hóa',
    summary:
      'Hóa trị là số liên kết cộng hóa trị / điện hóa trị (luôn dương, chữ La Mã). Số oxi hóa là điện tích quy ước (có dấu +, −, 0). VD: trong HNO₃, N có hóa trị IV nhưng số oxi hóa +5; trong H₂O₂, O có hóa trị II nhưng số oxi hóa −1; trong N₂, N có hóa trị III nhưng số oxh 0.',
    elements: [
      { symbol: 'N', z: 7 },
      { symbol: 'O', z: 8 },
    ],
  },
  {
    title: 'Ngoại lệ cấu hình electron (‡)',
    summary:
      'Do cấu hình bán bão hòa (d⁵) hoặc bão hòa (d¹⁰) bền hơn: Cr ([Ar]3d⁵4s¹), Cu ([Ar]3d¹⁰4s¹), Mo ([Kr]4d⁵5s¹), Ag ([Kr]4d¹⁰5s¹), Pd ([Kr]4d¹⁰), Au ([Xe]4f¹⁴5d¹⁰6s¹), Pt ([Xe]4f¹⁴5d⁹6s¹), cùng các ngoại lệ họ f (La, Ce, Gd, Ac, Th, Pa, U, Np, Cm, Lr).',
    elements: [
      { symbol: 'Cr', z: 24 },
      { symbol: 'Cu', z: 29 },
      { symbol: 'Mo', z: 42 },
      { symbol: 'Ag', z: 47 },
      { symbol: 'Pd', z: 46 },
      { symbol: 'Pt', z: 78 },
      { symbol: 'Au', z: 79 },
    ],
  },
  {
    title: 'Vị trí đặc biệt',
    summary:
      'H xếp ở IA vì có 1e⁻ lớp ngoài cùng nhưng là phi kim. He có 2e⁻ lớp ngoài cùng (bão hòa) nên xếp ở VIIIA. Mn²⁺/Fe³⁺ đều có 3d⁵ nên tương đối bền.',
    elements: [
      { symbol: 'H', z: 1 },
      { symbol: 'He', z: 2 },
      { symbol: 'Mn', z: 25 },
      { symbol: 'Fe', z: 26 },
    ],
  },
  {
    title: 'Quy ước dữ liệu',
    summary:
      'Dạng chuẩn khi đo T°nc/sôi: C (than chì), P (phôtpho trắng), S (lưu huỳnh tà phương). [Số] là số khối đồng vị sống lâu nhất. (...) là giá trị dự đoán lý thuyết. † là thăng hoa (C, As).',
    elements: [
      { symbol: 'C', z: 6 },
      { symbol: 'P', z: 15 },
      { symbol: 'S', z: 16 },
      { symbol: 'As', z: 33 },
    ],
  },
];

// E. Dãy điện hóa & thế điện cực chuẩn E° (298 K, 1 bar, 1 M)
export interface RedoxCouple {
  id: string;
  ox: string;
  red: string;
  halfEquation: string;
  e0: number; // Volt vs SHE
  note?: string;
  elementZ?: number;
}

export const ELECTROCHEMICAL_SERIES: ReadonlyArray<RedoxCouple> = [
  { id: 'Li', ox: 'Li⁺', red: 'Li', halfEquation: 'Li⁺ + e⁻ ⇌ Li', e0: -3.04, elementZ: 3 },
  { id: 'K', ox: 'K⁺', red: 'K', halfEquation: 'K⁺ + e⁻ ⇌ K', e0: -2.93, elementZ: 19 },
  { id: 'Ba', ox: 'Ba²⁺', red: 'Ba', halfEquation: 'Ba²⁺ + 2e⁻ ⇌ Ba', e0: -2.91, elementZ: 56 },
  { id: 'Ca', ox: 'Ca²⁺', red: 'Ca', halfEquation: 'Ca²⁺ + 2e⁻ ⇌ Ca', e0: -2.87, elementZ: 20 },
  { id: 'Na', ox: 'Na⁺', red: 'Na', halfEquation: 'Na⁺ + e⁻ ⇌ Na', e0: -2.71, elementZ: 11 },
  { id: 'Mg', ox: 'Mg²⁺', red: 'Mg', halfEquation: 'Mg²⁺ + 2e⁻ ⇌ Mg', e0: -2.37, elementZ: 12 },
  { id: 'Al', ox: 'Al³⁺', red: 'Al', halfEquation: 'Al³⁺ + 3e⁻ ⇌ Al', e0: -1.66, elementZ: 13 },
  { id: 'Zn', ox: 'Zn²⁺', red: 'Zn', halfEquation: 'Zn²⁺ + 2e⁻ ⇌ Zn', e0: -0.76, elementZ: 30 },
  { id: 'Cr3', ox: 'Cr³⁺', red: 'Cr', halfEquation: 'Cr³⁺ + 3e⁻ ⇌ Cr', e0: -0.74, elementZ: 24 },
  { id: 'Fe2', ox: 'Fe²⁺', red: 'Fe', halfEquation: 'Fe²⁺ + 2e⁻ ⇌ Fe', e0: -0.44, elementZ: 26 },
  { id: 'Ni', ox: 'Ni²⁺', red: 'Ni', halfEquation: 'Ni²⁺ + 2e⁻ ⇌ Ni', e0: -0.26, elementZ: 28 },
  { id: 'Sn', ox: 'Sn²⁺', red: 'Sn', halfEquation: 'Sn²⁺ + 2e⁻ ⇌ Sn', e0: -0.14, elementZ: 50 },
  { id: 'Pb', ox: 'Pb²⁺', red: 'Pb', halfEquation: 'Pb²⁺ + 2e⁻ ⇌ Pb', e0: -0.13, elementZ: 82 },
  { id: 'H', ox: '2H⁺', red: 'H₂', halfEquation: '2H⁺ + 2e⁻ ⇌ H₂', e0: 0.0, note: 'Điện cực chuẩn SHE', elementZ: 1 },
  { id: 'Cu', ox: 'Cu²⁺', red: 'Cu', halfEquation: 'Cu²⁺ + 2e⁻ ⇌ Cu', e0: 0.34, elementZ: 29 },
  { id: 'I2', ox: 'I₂', red: '2I⁻', halfEquation: 'I₂ + 2e⁻ ⇌ 2I⁻', e0: 0.54, elementZ: 53 },
  { id: 'Fe32', ox: 'Fe³⁺', red: 'Fe²⁺', halfEquation: 'Fe³⁺ + e⁻ ⇌ Fe²⁺', e0: 0.77, note: 'Cặp ion chuyển tiếp', elementZ: 26 },
  { id: 'Ag', ox: 'Ag⁺', red: 'Ag', halfEquation: 'Ag⁺ + e⁻ ⇌ Ag', e0: 0.8, elementZ: 47 },
  { id: 'Hg', ox: 'Hg²⁺', red: 'Hg', halfEquation: 'Hg²⁺ + 2e⁻ ⇌ Hg', e0: 0.85, elementZ: 80 },
  { id: 'Br2', ox: 'Br₂', red: '2Br⁻', halfEquation: 'Br₂ + 2e⁻ ⇌ 2Br⁻', e0: 1.07, elementZ: 35 },
  { id: 'O2', ox: 'O₂/4H⁺', red: '2H₂O', halfEquation: 'O₂ + 4H⁺ + 4e⁻ ⇌ 2H₂O', e0: 1.23, elementZ: 8 },
  { id: 'Cl2', ox: 'Cl₂', red: '2Cl⁻', halfEquation: 'Cl₂ + 2e⁻ ⇌ 2Cl⁻', e0: 1.36, elementZ: 17 },
  { id: 'Au', ox: 'Au³⁺', red: 'Au', halfEquation: 'Au³⁺ + 3e⁻ ⇌ Au', e0: 1.5, elementZ: 79 },
  { id: 'MnO4', ox: 'MnO₄⁻/H⁺', red: 'Mn²⁺', halfEquation: 'MnO₄⁻ + 8H⁺ + 5e⁻ ⇌ Mn²⁺ + 4H₂O', e0: 1.51, note: 'Môi trường acid', elementZ: 25 },
  { id: 'F2', ox: 'F₂', red: '2F⁻', halfEquation: 'F₂ + 2e⁻ ⇌ 2F⁻', e0: 2.87, note: 'Chất oxi hóa mạnh nhất', elementZ: 9 },
];

// F. Màu sắc chỉ thị acid – base & thang pH (0–14)
export interface PhIndicatorInfo {
  name: string;
  transitionRange: string;
  getState: (ph: number) => { label: string; color: string; textDark: boolean };
}

export const UNIVERSAL_PH_COLORS: ReadonlyArray<{ ph: number; hex: string; desc: string }> = [
  { ph: 0, hex: '#dc2626', desc: 'Acid rất mạnh' },
  { ph: 1, hex: '#ea3b27', desc: 'Acid mạnh' },
  { ph: 2, hex: '#f05a28', desc: 'Acid mạnh' },
  { ph: 3, hex: '#f58220', desc: 'Acid khá mạnh' },
  { ph: 4, hex: '#f9a825', desc: 'Acid yếu' },
  { ph: 5, hex: '#ecc94b', desc: 'Acid yếu' },
  { ph: 6, hex: '#a3cf62', desc: 'Acid rất yếu' },
  { ph: 7, hex: '#16a34a', desc: 'Trung tính' },
  { ph: 8, hex: '#0d9488', desc: 'Base rất yếu' },
  { ph: 9, hex: '#0891b2', desc: 'Base yếu' },
  { ph: 10, hex: '#0284c7', desc: 'Base yếu' },
  { ph: 11, hex: '#2563eb', desc: 'Base khá mạnh' },
  { ph: 12, hex: '#4f46e5', desc: 'Base mạnh' },
  { ph: 13, hex: '#6d28d9', desc: 'Base mạnh' },
  { ph: 14, hex: '#7e22ce', desc: 'Base rất mạnh' },
];

export const PH_INDICATORS: ReadonlyArray<PhIndicatorInfo> = [
  {
    name: 'Quỳ tím',
    transitionRange: 'pH 5,0 – 8,0',
    getState: (ph) =>
      ph < 6
        ? { label: 'Đỏ (môi trường acid)', color: '#dc2626', textDark: false }
        : ph > 8
          ? { label: 'Xanh (môi trường base)', color: '#2563eb', textDark: false }
          : { label: 'Tím (trung tính)', color: '#7c3aed', textDark: false },
  },
  {
    name: 'Phenolphtalein',
    transitionRange: 'pH 8,2 – 10,0',
    getState: (ph) =>
      ph < 8.2
        ? { label: 'Không màu', color: '#e2e8f0', textDark: true }
        : ph < 9.5
          ? { label: 'Hồng nhạt (bắt đầu chuyển)', color: '#f9a8d4', textDark: true }
          : { label: 'Hồng / Đỏ tía', color: '#db2777', textDark: false },
  },
  {
    name: 'Methyl da cam',
    transitionRange: 'pH 3,1 – 4,4',
    getState: (ph) =>
      ph <= 3.1
        ? { label: 'Đỏ', color: '#ef4444', textDark: false }
        : ph < 4.4
          ? { label: 'Da cam (vùng chuyển)', color: '#f97316', textDark: false }
          : { label: 'Vàng', color: '#eab308', textDark: true },
  },
];

// G. Nhận biết ion, chất khí & màu ngọn lửa
export interface QualitativeTestRow {
  target: string;
  reagent: string;
  phenomenon: string;
  note?: string;
}

export const ION_TESTS: ReadonlyArray<QualitativeTestRow> = [
  { target: 'Cl⁻', reagent: 'dd AgNO₃', phenomenon: 'Kết tủa trắng AgCl↓', note: 'Không tan trong HNO₃' },
  { target: 'Br⁻', reagent: 'dd AgNO₃', phenomenon: 'Kết tủa vàng nhạt AgBr↓' },
  { target: 'I⁻', reagent: 'dd AgNO₃', phenomenon: 'Kết tủa vàng đậm AgI↓' },
  { target: 'SO₄²⁻', reagent: 'dd BaCl₂ / Ba(NO₃)₂', phenomenon: 'Kết tủa trắng BaSO₄↓', note: 'Không tan trong acid mạnh' },
  { target: 'CO₃²⁻', reagent: 'dd acid (HCl)', phenomenon: 'Sủi bọt khí CO₂↑ làm đục nước vôi trong' },
  { target: 'SO₃²⁻', reagent: 'dd acid (HCl)', phenomenon: 'Khí SO₂↑ mùi hắc, làm mất màu dd Br₂' },
  { target: 'PO₄³⁻', reagent: 'dd AgNO₃ (môi trường trung tính)', phenomenon: 'Kết tủa vàng Ag₃PO₄↓', note: 'Tan trong HNO₃' },
  { target: 'NH₄⁺', reagent: 'dd kiềm (NaOH, t°)', phenomenon: 'Khí NH₃↑ mùi khai, xanh quỳ tím ẩm' },
  { target: 'Fe²⁺', reagent: 'dd NaOH', phenomenon: 'Kết tủa trắng xanh → hóa nâu đỏ ngoài khí', note: 'Fe(OH)₂ → Fe(OH)₃' },
  { target: 'Fe³⁺', reagent: 'dd NaOH hoặc KSCN', phenomenon: 'Kết tủa nâu đỏ Fe(OH)₃↓; đỏ máu với KSCN' },
  { target: 'Cu²⁺', reagent: 'dd NaOH / dd NH₃', phenomenon: 'Kết tủa xanh lam Cu(OH)₂↓; tan trong NH₃ dư tạo phức xanh thẫm' },
  { target: 'Al³⁺ / Zn²⁺', reagent: 'dd NaOH nhỏ từ từ đến dư', phenomenon: 'Kết tủa keo trắng, sau đó tan trong kiềm dư' },
  { target: 'Ba²⁺', reagent: 'dd H₂SO₄ / K₂CrO₄', phenomenon: 'Kết tủa trắng BaSO₄↓ / vàng BaCrO₄↓' },
];

export const GAS_TESTS: ReadonlyArray<QualitativeTestRow> = [
  { target: 'H₂', reagent: 'Que đóm cháy / CuO (t°)', phenomenon: 'Cháy với tiếng nổ nhỏ; khử CuO đen → Cu đỏ' },
  { target: 'O₂', reagent: 'Que đóm còn tàn đỏ', phenomenon: 'Làm tàn đóm bùng cháy trở lại' },
  { target: 'CO₂', reagent: 'dd Ca(OH)₂ dư', phenomenon: 'Làm đục nước vôi trong (CaCO₃↓)' },
  { target: 'SO₂', reagent: 'dd Br₂ / KMnO₄', phenomenon: 'Mùi hắc, làm mất màu dung dịch Br₂ / thuốc tím' },
  { target: 'NH₃', reagent: 'Giấy quỳ tím ẩm / HCl đặc', phenomenon: 'Hóa xanh quỳ ẩm; tạo khói trắng NH₄Cl' },
  { target: 'HCl', reagent: 'Quỳ tím ẩm / dd NH₃', phenomenon: 'Hóa đỏ quỳ ẩm; tạo khói trắng NH₄Cl' },
  { target: 'Cl₂', reagent: 'Hồ tinh bột + KI ẩm', phenomenon: 'Vàng lục, mùi xốc, hóa xanh giấy KI–hồ tinh bột' },
  { target: 'H₂S', reagent: 'dd Pb(NO₃)₂ / CuSO₄', phenomenon: 'Mùi trứng thối, tạo kết tủa đen PbS↓ / CuS↓' },
  { target: 'NO', reagent: 'Không khí (O₂)', phenomenon: 'Không màu → hóa nâu đỏ NO₂ ngoài không khí' },
  { target: 'NO₂', reagent: 'Quan sát trực tiếp', phenomenon: 'Khí màu nâu đỏ, mùi hắc, độc' },
];

export const FLAME_TESTS: ReadonlyArray<{
  ion: string;
  colorName: string;
  hex: string;
  elementZ: number;
}> = [
  { ion: 'Li⁺', colorName: 'Đỏ tía', hex: '#e11d48', elementZ: 3 },
  { ion: 'Na⁺', colorName: 'Vàng tươi', hex: '#eab308', elementZ: 11 },
  { ion: 'K⁺', colorName: 'Tím hoa cà', hex: '#a855f7', elementZ: 19 },
  { ion: 'Ca²⁺', colorName: 'Đỏ cam (gạch)', hex: '#f97316', elementZ: 20 },
  { ion: 'Sr²⁺', colorName: 'Đỏ son', hex: '#dc2626', elementZ: 38 },
  { ion: 'Ba²⁺', colorName: 'Xanh lục vàng', hex: '#84cc16', elementZ: 56 },
  { ion: 'Cu²⁺', colorName: 'Xanh lục lam', hex: '#06b6d4', elementZ: 29 },
];

// H. Danh sách đơn vị áp suất (quy đổi trong Phụ lục)
export const PRESSURE_UNIT_META: ReadonlyArray<{
  id: 'atm' | 'bar' | 'kPa' | 'mmHg' | 'Torr';
  label: string;
  desc: string;
}> = [
  { id: 'atm', label: 'atm', desc: 'Atmosphere chuẩn (ĐKTC)' },
  { id: 'bar', label: 'bar', desc: 'Bar (ĐKC GDPT 2018)' },
  { id: 'kPa', label: 'kPa', desc: 'Kilopascal (SI)' },
  { id: 'mmHg', label: 'mmHg', desc: 'Milimet thủy ngân' },
  { id: 'Torr', label: 'Torr', desc: 'Torricelli (≈ mmHg)' },
];

