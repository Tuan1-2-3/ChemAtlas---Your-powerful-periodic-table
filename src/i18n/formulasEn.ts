import type {
  ChemistryConstantItem,
  ChemistryFormulaItem,
  FormulaCategory,
  FormulaVariantLatex,
} from '../data/formulas';
import type { Language } from './I18nContext';

export const FORMULA_CATEGORY_LABELS_EN: Record<'all' | FormulaCategory, string> = {
  all: 'All',
  mol_gas: 'Moles & Gases',
  concentration: 'Concentration & Solubility',
  conservation: 'Yield & Conservation',
  acid_base: 'pH & Titration',
  thermo: 'Thermochemistry',
  kinetics_electro: 'Kinetics, Equilibrium & Cells',
};

export const QUICK_FORMULA_CHIPS_EN: ReadonlyArray<{ label: string; query: string }> = [
  { label: 'w% (C%)', query: 'C%' },
  { label: 'Molarity Cₘ', query: 'Molarity' },
  { label: 'Yield H%', query: 'Yield' },
  { label: 'n = m / M', query: 'm / M' },
  { label: 'SATP 24.79', query: '24.79' },
  { label: 'STP 22.4', query: '22.4' },
  { label: 'Dilution', query: 'Dilution' },
  { label: 'Solubility S', query: 'Solubility' },
  { label: 'pH', query: 'pH' },
  { label: 'Faraday', query: 'Faraday' },
];

interface ConstantEnOverride {
  symbol: string;
  symbolLatex: string;
  name: string;
  value: string;
  valueLatex: string;
  note: string;
}

const CONSTANT_EN_MAP: Record<string, ConstantEnOverride> = {
  'Vₘ (ĐKC)': {
    symbol: 'Vₘ (SATP)',
    symbolLatex: 'V_m\\ (\\text{SATP})',
    name: 'Molar gas volume at standard ambient conditions',
    value: '24.79 L/mol',
    valueLatex: '24{.}79\\ \\text{L/mol}',
    note: '25°C (298.15 K), 1 bar (100 kPa) · IUPAC / GDPT 2018',
  },
  'Vₘ (ĐKTC)': {
    symbol: 'Vₘ (STP)',
    symbolLatex: 'V_m\\ (\\text{STP})',
    name: 'Molar gas volume at classic standard conditions',
    value: '22.4 L/mol',
    valueLatex: '22{.}4\\ \\text{L/mol}',
    note: '0°C (273.15 K), 1 atm (101.325 kPa) · classic STP',
  },
  'Nₐ': {
    symbol: 'Nₐ',
    symbolLatex: 'N_A',
    name: 'Avogadro constant',
    value: '6.022 × 10²³ mol⁻¹',
    valueLatex: '6{.}022 \\times 10^{23}\\ \\text{mol}^{-1}',
    note: 'Number of particles in 1 mol of substance',
  },
  R: {
    symbol: 'R',
    symbolLatex: 'R',
    name: 'Ideal gas constant',
    value: '0.082 L·atm/(mol·K) · 8.314 J/(mol·K)',
    valueLatex: '0{.}082\\ \\tfrac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}} \\;\\cdot\\; 8{.}314\\ \\tfrac{\\text{J}}{\\text{mol}\\cdot\\text{K}}',
    note: 'Depends on units of P and V in PV = nRT',
  },
  F: {
    symbol: 'F',
    symbolLatex: 'F',
    name: 'Faraday constant',
    value: '96,485 C/mol',
    valueLatex: '96{,}485\\ \\text{C/mol}',
    note: 'Often rounded to 96,500 in electrolysis problems',
  },
  'Kw (25°C)': {
    symbol: 'Kw (25°C)',
    symbolLatex: 'K_w\\ (25^\\circ\\text{C})',
    name: 'Ion product of water',
    value: '1.0 × 10⁻¹⁴ M²',
    valueLatex: '1{.}0 \\times 10^{-14}\\ \\text{M}^2',
    note: 'Gives pH + pOH = 14 at 25°C',
  },
  'M̄ (kk)': {
    symbol: 'M̄ (air)',
    symbolLatex: '\\overline{M}_{\\text{air}}',
    name: 'Average molar mass of dry air',
    value: '≈ 29 g/mol',
    valueLatex: '\\approx 29\\ \\text{g/mol}',
    note: 'Roughly 78% N₂, 21% O₂, 1% other gases',
  },
};

interface FormulaEnOverride {
  title: string;
  equation?: string;
  latex?: string;
  variants?: ReadonlyArray<string>;
  latexVariants?: ReadonlyArray<FormulaVariantLatex>;
  variables: string;
  variablesRich: string;
  tip?: string;
  tipRich?: string;
  example: string;
  exampleRich: string;
  keywords?: ReadonlyArray<string>;
  actionLabel?: string;
}

const FORMULA_EN_MAP: Record<string, FormulaEnOverride> = {
  'mol-mass': {
    title: 'Moles from mass',
    variables: 'n: amount of substance (mol) · m: mass (g) · M: molar mass (g/mol)',
    variablesRich: '$n$: moles (mol) · $m$: mass (g) · $M$: molar mass (g/mol)',
    example: '9.8 g H₂SO₄ (M = 98) ⇒ n = 9.8 / 98 = 0.1 mol',
    exampleRich: '9.8 g $\\text{H}_2\\text{SO}_4$ ($M = 98$) $\\Rightarrow n = \\frac{9.8}{98} = 0.1\\ \\text{mol}$',
    keywords: ['mole', 'molar mass', 'mass', 'n=m/M'],
    actionLabel: 'Calculate',
  },
  'mol-particles': {
    title: 'Number of particles (atoms / molecules)',
    equation: 'N = n × Nₐ   (Nₐ ≈ 6.022 × 10²³)',
    latex: 'N = n \\times N_A \\qquad (N_A \\approx 6.022 \\times 10^{23})',
    variables: 'N: number of atoms or molecules · Nₐ: Avogadro constant (mol⁻¹)',
    variablesRich: '$N$: number of atoms or molecules · $N_A$: Avogadro constant (mol⁻¹)',
    example: '0.5 mol CO₂ contains 0.5 × 6.022×10²³ = 3.011×10²³ molecules',
    exampleRich: '0.5 mol $\\text{CO}_2$ contains $0.5 \\times 6.022\\times 10^{23} = 3.011\\times 10^{23}$ molecules',
    keywords: ['avogadro', 'particles', 'molecules', 'atoms', 'NA'],
    actionLabel: 'Count particles',
  },
  'gas-dkc': {
    title: 'Gas volume at SATP (25°C, 1 bar)',
    equation: 'V = n × 24.79',
    latex: 'V = n \\times 24.79',
    variants: ['n = V / 24.79'],
    latexVariants: [{ tex: 'n = \\frac{V}{24.79}' }],
    variables: 'V: gas volume (L) · Standard ambient (ĐKC / GDPT 2018): 25°C (298.15 K), 1 bar (100 kPa)',
    variablesRich: '$V$: gas volume (L) · Standard ambient (25°C / 298.15 K, 1 bar / 100 kPa)',
    tip: 'Modern IUPAC / GDPT 2018 problems default to 24.79 L/mol.',
    tipRich: 'Modern IUPAC / GDPT 2018 problems default to $24.79\\ \\text{L/mol}$.',
    example: '0.2 mol O₂ at SATP occupies V = 0.2 × 24.79 = 4.958 L',
    exampleRich: '0.2 mol $\\text{O}_2$ at SATP occupies $V = 0.2 \\times 24.79 = 4.958\\ \\text{L}$',
    keywords: ['satp', 'dkc', '24.79', 'standard ambient', 'gas volume'],
    actionLabel: 'Convert SATP',
  },
  'gas-dktc': {
    title: 'Gas volume at classic STP (0°C, 1 atm)',
    equation: 'V = n × 22.4',
    latex: 'V = n \\times 22.4',
    variants: ['n = V / 22.4'],
    latexVariants: [{ tex: 'n = \\frac{V}{22.4}' }],
    variables: 'V: gas volume (L) · Classic STP (ĐKTC): 0°C (273.15 K), 1 atm (101.325 kPa)',
    variablesRich: '$V$: gas volume (L) · Classic STP (0°C / 273.15 K, 1 atm / 101.325 kPa)',
    tip: 'Use 22.4 L/mol only when the problem explicitly specifies STP (0°C, 1 atm).',
    tipRich: 'Use $22.4\\ \\text{L/mol}$ only when the problem explicitly specifies classic STP (0°C, 1 atm).',
    example: '4.48 L H₂ at STP ⇒ n = 4.48 / 22.4 = 0.2 mol',
    exampleRich: '4.48 L $\\text{H}_2$ at STP $\\Rightarrow n = \\frac{4.48}{22.4} = 0.2\\ \\text{mol}$',
    keywords: ['stp', 'dktc', '22.4', 'gas volume'],
    actionLabel: 'Convert STP',
  },
  'ideal-gas': {
    title: 'Ideal gas law',
    variables: 'T(K) = t(°C) + 273.15 · P (atm), V (L) ⇒ R = 0.082 · P (Pa), V (m³) ⇒ R = 8.314',
    variablesRich: '$T(\\text{K}) = t(^\\circ\\text{C}) + 273.15$ · $P$ (atm), $V$ (L) $\\Rightarrow R = 0.082$ · $P$ (Pa), $V$ (m³) $\\Rightarrow R = 8.314$',
    tip: 'Always convert temperature to Kelvin (K) before substituting.',
    tipRich: 'Always convert temperature to Kelvin (K) before substituting.',
    example: '1 mol gas at 298.15 K, 0.9869 atm (1 bar) ⇒ V ≈ 24.79 L',
    exampleRich: '1 mol gas at $298.15\\ \\text{K}$, $0.9869\\ \\text{atm}$ (1 bar) $\\Rightarrow V \\approx 24.79\\ \\text{L}$',
    keywords: ['ideal gas', 'clapeyron', 'pv=nrt', 'pressure'],
  },
  'gas-density': {
    title: 'Relative gas density',
    variants: ['d(A/air) = Mₐ / 29', 'Mₐ = 29 × d(A/air)'],
    latexVariants: [
      { tex: 'd_{A/\\text{air}} = \\frac{M_A}{29}' },
      { tex: 'M_A = 29 \\times d_{A/\\text{air}}' },
    ],
    variables: 'Mₐ, Mᵦ: molar masses of gases A, B (g/mol) · Dry air uses M̄ ≈ 29 g/mol',
    variablesRich: '$M_A, M_B$: molar masses of gases A, B (g/mol) · Dry air uses $\\overline{M}_{\\text{air}} \\approx 29\\ \\text{g/mol}$',
    example: 'CO₂ (M = 44) is 44 / 29 ≈ 1.52× denser than air',
    exampleRich: '$\\text{CO}_2$ ($M = 44$) is $\\frac{44}{29} \\approx 1.52\\times$ denser than air',
    keywords: ['relative density', 'vapor density', 'air', '29'],
  },
  'avg-molar-mass': {
    title: 'Average molar mass of a gas mixture',
    variants: ['M̄ = (n₁M₁ + n₂M₂) / (n₁ + n₂)', 'n₁ / n₂ = |M₂ − M̄| / |M̄ − M₁|  (alligation)'],
    latexVariants: [
      { tex: '\\overline{M} = \\frac{n_1 M_1 + n_2 M_2}{n_1 + n_2}' },
      { label: 'Alligation rule:', tex: '\\frac{n_1}{n_2} = \\frac{|M_2 - \\overline{M}|}{|\\overline{M} - M_1|}' },
    ],
    variables: 'For non-reacting gas mixtures (M̄ always lies between M₁ and M₂)',
    variablesRich: 'For non-reacting gas mixtures ($\\overline{M}$ always lies between $M_1$ and $M_2$)',
    example: '1 mol O₂ (32) + 1 mol N₂ (28) ⇒ M̄ = (32 + 28) / 2 = 30 g/mol',
    exampleRich: '1 mol $\\text{O}_2$ ($32$) + 1 mol $\\text{N}_2$ ($28$) $\\Rightarrow \\overline{M} = \\frac{32 + 28}{2} = 30\\ \\text{g/mol}$',
    keywords: ['average molar mass', 'gas mixture', 'alligation'],
  },
  'mass-percent-el': {
    title: 'Mass percent of an element in a compound',
    variables: 'x: number of X atoms in the formula · Mₓ: atomic mass of X · M: molar mass of compound',
    variablesRich: '$x$: atoms of X in the formula · $M_X$: atomic mass of X · $M$: compound molar mass',
    example: 'In H₂O (M = 18.015): %O = (15.999 / 18.015) × 100% ≈ 88.8%',
    exampleRich: 'In $\\text{H}_2\\text{O}$ ($M = 18.015$): $\\%\\text{O} = \\frac{15.999}{18.015} \\times 100\\% \\approx 88.8\\%$',
    keywords: ['mass percent', 'percent composition', '%m', 'empirical'],
    actionLabel: 'Compute %m',
  },
  molarity: {
    title: 'Molarity of a solution (Cₘ)',
    variables: 'Cₘ: mol/L (M) · n: moles of solute (mol) · V: solution volume (L, 1 L = 1000 mL)',
    variablesRich: '$C_M$: molarity (mol/L or M) · $n$: moles of solute (mol) · $V$: solution volume (L, $1\\ \\text{L} = 1000\\ \\text{mL}$)',
    tip: 'Remember to convert mL to L (divide by 1000) before calculating n or Cₘ.',
    tipRich: 'Convert mL to L (divide by $1000$) before calculating $n$ or $C_M$.',
    example: '0.2 mol NaOH in 500 mL (0.5 L) solution ⇒ Cₘ = 0.2 / 0.5 = 0.4 M',
    exampleRich: '0.2 mol $\\text{NaOH}$ in 500 mL ($0.5\\ \\text{L}$) solution $\\Rightarrow C_M = \\frac{0.2}{0.5} = 0.4\\ \\text{M}$',
    keywords: ['molarity', 'concentration', 'mol/L', 'cm'],
    actionLabel: 'Compute Cₘ',
  },
  'percent-conc': {
    title: 'Mass percent concentration (C%)',
    equation: 'C% = (m solute / m solution) × 100%',
    latex: 'C\\% = \\frac{m_{\\text{solute}}}{m_{\\text{solution}}} \\times 100\\%',
    variants: ['m solute = (C% × m solution) / 100', 'm solution = (m solute × 100) / C%'],
    latexVariants: [
      { tex: 'm_{\\text{solute}} = \\frac{C\\% \\times m_{\\text{solution}}}{100}' },
      { tex: 'm_{\\text{solution}} = \\frac{m_{\\text{solute}} \\times 100}{C\\%}' },
    ],
    variables: 'm solute: mass of solute (g) · m solution = m solute + m solvent (g)',
    variablesRich: '$m_{\\text{solute}}$: mass of solute (g) · $m_{\\text{solution}} = m_{\\text{solute}} + m_{\\text{solvent}}$ (g)',
    tip: 'If gas escapes or a precipitate forms: m solution(final) = ∑m(initial) − m gas − m ppt.',
    tipRich: 'If gas escapes or a precipitate forms: $m_{\\text{sol (final)}} = \\sum m_{\\text{initial}} - m_{\\text{gas}} - m_{\\text{ppt}}$.',
    example: '20 g NaCl dissolved in 80 g H₂O ⇒ m solution = 100 g ⇒ C% = 20%',
    exampleRich: '20 g $\\text{NaCl}$ in 80 g $\\text{H}_2\\text{O} \\Rightarrow m_{\\text{solution}} = 100\\ \\text{g} \\Rightarrow C\\% = 20\\%$',
    keywords: ['c%', 'w%', 'mass percent', 'solute', 'solution'],
    actionLabel: 'Compute C%',
  },
  'cm-c-density': {
    title: 'Converting between Cₘ, C% and density D',
    variants: ['C% = (Cₘ × M) / (10 × D)', 'm solution = D × V(mL)'],
    latexVariants: [
      { tex: 'C\\% = \\frac{C_M \\cdot M}{10 \\cdot D}' },
      { tex: 'm_{\\text{solution}} = D \\times V\\ (\\text{mL})' },
    ],
    variables: 'D: solution density (g/mL or g/cm³) · C%: percentage value (e.g. enter 10 for 10%) · M: g/mol',
    variablesRich: '$D$: solution density (g/mL or g/cm³) · $C\\%$: percentage value (e.g. 10 for 10%) · $M$: g/mol',
    example: '98% H₂SO₄ (D = 1.84 g/mL, M = 98) ⇒ Cₘ = 10 × 1.84 × 98 / 98 = 18.4 M',
    exampleRich: '98% $\\text{H}_2\\text{SO}_4$ ($D = 1.84\\ \\text{g/mL},\\ M = 98$) $\\Rightarrow C_M = \\frac{10 \\times 1.84 \\times 98}{98} = 18.4\\ \\text{M}$',
    keywords: ['density', 'convert', 'molarity', 'percent', '10DC%/M'],
  },
  dilution: {
    title: 'Solution dilution',
    variants: ['m₁ × C₁% = m₂ × C₂%', 'V(H₂O added) ≈ V₂ − V₁'],
    latexVariants: [
      { tex: 'm_1 \\cdot C_1\\% = m_2 \\cdot C_2\\%' },
      { label: 'Water added:', tex: 'V_{\\text{H}_2\\text{O}} \\approx V_2 - V_1' },
    ],
    variables: 'V₁, V₂ in the same unit (mL or L) · Moles (or mass) of solute stay constant upon dilution',
    variablesRich: '$V_1, V_2$ in the same unit (mL or L) · Moles (or mass) of solute remain constant',
    example: 'Dilute 100 mL of 2 M HCl to 0.5 M ⇒ V₂ = (2 × 100) / 0.5 = 400 mL',
    exampleRich: 'Dilute 100 mL of 2 M $\\text{HCl}$ to 0.5 M $\\Rightarrow V_2 = \\frac{2 \\times 100}{0.5} = 400\\ \\text{mL}$',
    keywords: ['dilution', 'c1v1=c2v2', 'add water'],
    actionLabel: 'Compute dilution',
  },
  'mixing-solutions': {
    title: 'Mixing two solutions of the same solute',
    equation: 'Cₘ(mix) = (C₁V₁ + C₂V₂) / (V₁ + V₂)',
    latex: 'C_{M\\ (\\text{mix})} = \\frac{C_1 V_1 + C_2 V_2}{V_1 + V_2}',
    variants: ['C%(mix) = (m₁C₁% + m₂C₂%) / (m₁ + m₂)', 'V₁ / V₂ = |C₂ − C| / |C − C₁|  (alligation)'],
    latexVariants: [
      { tex: 'C\\%_{\\text{mix}} = \\frac{m_1 C_1\\% + m_2 C_2\\%}{m_1 + m_2}' },
      { label: 'Alligation rule:', tex: '\\frac{V_1}{V_2} = \\frac{|C_2 - C|}{|C - C_1|}' },
    ],
    variables: 'C₁, C₂, C: concentrations of solution 1, solution 2, and final mixture (same unit)',
    variablesRich: '$C_1, C_2, C$: concentrations of solution 1, solution 2, and mixture (same unit)',
    example: 'Mix 100 mL 1 M NaOH with 100 mL 3 M NaOH ⇒ Cₘ = (0.1 + 0.3) / 0.2 = 2 M',
    exampleRich: 'Mix 100 mL 1 M $\\text{NaOH}$ + 100 mL 3 M $\\text{NaOH} \\Rightarrow C_M = \\frac{0.1 + 0.3}{0.2} = 2\\ \\text{M}$',
    keywords: ['mixing', 'alligation', 'same solute'],
  },
  solubility: {
    title: 'Solubility S & saturated solution concentration',
    equation: 'S = (m solute / m H₂O) × 100',
    latex: 'S = \\frac{m_{\\text{solute}}}{m_{\\text{H}_2\\text{O}}} \\times 100',
    variants: ['C% sat = S / (100 + S) × 100%', 'S = (100 × C% sat) / (100 − C% sat)'],
    latexVariants: [
      { tex: 'C\\%_{\\text{sat}} = \\frac{S}{100 + S} \\times 100\\%' },
      { tex: 'S = \\frac{100 \\cdot C\\%_{\\text{sat}}}{100 - C\\%_{\\text{sat}}}' },
    ],
    variables: 'S: maximum grams of solute dissolving in 100 g of water at a given temperature',
    variablesRich: '$S$: maximum grams of solute per 100 g of water at a given temperature',
    tip: 'When a saturated solution cools, solute exceeding the lower solubility crystallizes out.',
    tipRich: 'When a saturated solution cools, excess solute crystallizes out.',
    example: 'At 20°C, S(NaCl) = 36 g ⇒ C% sat = 36 / 136 × 100% ≈ 26.47%',
    exampleRich: 'At 20°C, $S(\\text{NaCl}) = 36\\ \\text{g} \\Rightarrow C\\%_{\\text{sat}} = \\frac{36}{136} \\times 100\\% \\approx 26.47\\%$',
    keywords: ['solubility', 'saturated', 'crystallize', 'S'],
  },
  'density-ppm': {
    title: 'Density D & parts per million (ppm)',
    equation: 'D = m / V   ·   ppm = (m solute / m solution) × 10⁶',
    latex: 'D = \\frac{m}{V} \\qquad \\text{ppm} = \\frac{m_{\\text{solute}}}{m_{\\text{solution}}} \\times 10^6',
    variants: ['m = D × V', '1 ppm ≈ 1 mg/L  (dilute aqueous solution)'],
    latexVariants: [
      { tex: 'm = D \\times V' },
      { label: 'Dilute aqueous solution:', tex: '1\\ \\text{ppm} \\approx 1\\ \\text{mg/L}' },
    ],
    variables: 'D: g/mL (or g/cm³) · ppm: parts per million (trace analysis, water hardness, pollution)',
    variablesRich: '$D$: density (g/mL or g/cm³) · $\\text{ppm}$: parts per million (trace ions, pollution, water hardness)',
    example: '500 mL solution with D = 1.2 g/mL ⇒ m = 1.2 × 500 = 600 g',
    exampleRich: '500 mL solution with $D = 1.2\\ \\text{g/mL} \\Rightarrow m_{\\text{solution}} = 1.2 \\times 500 = 600\\ \\text{g}$',
    keywords: ['density', 'ppm', 'parts per million', 'D=m/V'],
  },
  yield: {
    title: 'Percent reaction yield (H%)',
    equation: 'H% = (n actual / n theoretical) × 100% = (m actual / m theoretical) × 100%',
    latex: 'H\\% = \\frac{n_{\\text{actual}}}{n_{\\text{theo}}} \\times 100\\% = \\frac{m_{\\text{actual}}}{m_{\\text{theo}}} \\times 100\\%',
    variants: [
      'Forward (find product): m product actual = m theoretical × (H / 100)',
      'Reverse (find reactant): m reactant needed = m theoretical × (100 / H)',
    ],
    latexVariants: [
      { label: 'Forward (product):', tex: 'm_{\\text{prod (actual)}} = m_{\\text{prod (theo)}} \\times \\frac{H}{100}' },
      { label: 'Reverse (reactant):', tex: 'm_{\\text{react (needed)}} = m_{\\text{react (theo)}} \\times \\frac{100}{H}' },
    ],
    variables: 'actual: obtained yield · theo: theoretical yield from balanced equation (limiting reagent)',
    variablesRich: '$\\text{actual}$: obtained amount · $\\text{theo}$: theoretical amount from the limiting reagent',
    tip: 'Multi-step reaction: H = (H₁ × H₂ × …) / 100^(k−1).',
    tipRich: 'Across $k$ sequential steps: $H = \\dfrac{H_1 \\cdot H_2 \\cdots H_k}{100^{\\,k-1}}$.',
    example: 'Theoretical 10 g CaCO₃, actual 8.5 g ⇒ H = (8.5 / 10) × 100% = 85%',
    exampleRich: 'Theoretical 10 g $\\text{CaCO}_3$, actual 8.5 g $\\Rightarrow H = \\frac{8.5}{10} \\times 100\\% = 85\\%$',
    keywords: ['yield', 'percent yield', 'actual', 'theoretical', 'multi-step'],
    actionLabel: 'Open Balancer',
  },
  purity: {
    title: 'Sample purity (% pure mass)',
    equation: '%purity = (m pure / m sample) × 100%',
    latex: '\\%\\text{purity} = \\frac{m_{\\text{pure}}}{m_{\\text{sample}}} \\times 100\\%',
    variants: ['m pure = m sample × (100 − %impurity) / 100'],
    latexVariants: [
      { tex: 'm_{\\text{pure}} = m_{\\text{sample}} \\times \\frac{100 - \\%\\text{impurity}}{100}' },
    ],
    variables: 'm sample: total initial sample mass (pure substance + inert impurities)',
    variablesRich: '$m_{\\text{sample}}$: total sample mass (pure substance + inert impurities)',
    tip: 'Calculate reacting moles only from the pure fraction, never from raw ore mass.',
    tipRich: 'Compute reacting moles solely from the pure mass, never from inert impurities.',
    example: '200 g limestone containing 80% CaCO₃ ⇒ m CaCO₃ = 200 × 80 / 100 = 160 g (1.6 mol)',
    exampleRich: '200 g limestone (80% $\\text{CaCO}_3$) $\\Rightarrow m_{\\text{CaCO}_3} = 200 \\times \\frac{80}{100} = 160\\ \\text{g}$ (1.6 mol)',
    keywords: ['purity', 'impurity', 'ore', 'limestone'],
  },
  'mass-cons': {
    title: 'Law of conservation of mass',
    equation: '∑m(before) = ∑m(after)',
    latex: '\\sum m_{\\text{before}} = \\sum m_{\\text{after}}',
    variants: ['m reactants = m products', 'm solution(after) = ∑m(in) − m gas − m ppt'],
    latexVariants: [
      { tex: 'm_{\\text{reactants}} = m_{\\text{products}}' },
      { tex: 'm_{\\text{sol (after)}} = \\sum m_{\\text{in}} - m_{\\text{gas}} - m_{\\text{ppt}}' },
    ],
    variables: 'Applies to every chemical reaction in a closed system (including gases, precipitates, excess)',
    variablesRich: 'Applies to every reaction in a closed system (including gases, precipitates, and excess reagents)',
    example: 'Fe + H₂SO₄ → FeSO₄ + H₂↑ ⇒ m Fe + m H₂SO₄ = m FeSO₄ + m H₂',
    exampleRich: '$\\text{Fe} + \\text{H}_2\\text{SO}_4 \\rightarrow \\text{FeSO}_4 + \\text{H}_2\\uparrow \\Rightarrow m_{\\text{Fe}} + m_{\\text{H}_2\\text{SO}_4} = m_{\\text{FeSO}_4} + m_{\\text{H}_2}$',
    keywords: ['conservation of mass', 'closed system'],
    actionLabel: 'Try Stoichiometry',
  },
  'atom-cons': {
    title: 'Law of conservation of elements (atoms)',
    equation: '∑n(element X before) = ∑n(element X after)',
    latex: '\\sum n_{X\\ (\\text{before})} = \\sum n_{X\\ (\\text{after})}',
    variants: ['Ex: n(Fe ore) = 2 × n(Fe₂O₃) = n(FeSO₄)'],
    latexVariants: [
      { label: 'Example:', tex: 'n_{\\text{Fe}} = 2\\,n_{\\text{Fe}_2\\text{O}_3} = n_{\\text{FeSO}_4}' },
    ],
    variables: 'Skips intermediate equations when tracking a single element X',
    variablesRich: 'Tracks a single element $X$ directly without writing every intermediate step',
    example: 'Burning CₙHₘ yields a mol CO₂ & b mol H₂O ⇒ n(C) = a · n(H) = 2b',
    exampleRich: 'Combusting $\\text{C}_n\\text{H}_m$ gives $a$ mol $\\text{CO}_2$ and $b$ mol $\\text{H}_2\\text{O} \\Rightarrow n_{\\text{C}} = a,\\ n_{\\text{H}} = 2b$',
    keywords: ['conservation of atoms', 'element balance', 'combustion'],
  },
  'electron-cons': {
    title: 'Law of conservation of electrons (redox)',
    equation: '∑n(e⁻ lost) = ∑n(e⁻ gained)',
    latex: '\\sum n_{e^-\\ (\\text{lost})} = \\sum n_{e^-\\ (\\text{gained})}',
    variants: ['Metal M → Mⁿ⁺ + n·e⁻ (oxidation)', 'N⁺⁵ (HNO₃) + 3e⁻ → N⁺² (NO)'],
    latexVariants: [
      { label: 'Lost:', tex: '\\text{M} \\longrightarrow \\text{M}^{n+} + n\\,e^-' },
      { label: 'Gained:', tex: '\\overset{+5}{\\text{N}} + 3\\,e^- \\longrightarrow \\overset{+2}{\\text{N}}\\ (\\text{NO})' },
    ],
    variables: 'Fast shortcut for metals reacting with HNO₃, hot conc. H₂SO₄, Cl₂, or O₂',
    variablesRich: 'Fast shortcut for metals reacting with $\\text{HNO}_3$, hot conc. $\\text{H}_2\\text{SO}_4$, $\\text{Cl}_2$, or $\\text{O}_2$',
    example: 'x mol Fe → Fe³⁺ (loses 3x e⁻) forms y mol NO (gains 3y e⁻) ⇒ 3x = 3y',
    exampleRich: '$x$ mol $\\text{Fe} \\to \\text{Fe}^{3+}$ (loses $3x$) gives $y$ mol $\\text{NO}$ (gains $3y$) $\\Rightarrow 3x = 3y$',
    keywords: ['electron balance', 'redox', 'oxidation', 'hno3'],
  },
  'charge-cons': {
    title: 'Electroneutrality (charge conservation)',
    equation: '∑(n cation × z⁺) = ∑(n anion × |z⁻|)',
    latex: '\\sum \\left(n_{\\text{cation}} \\cdot z^+\\right) = \\sum \\left(n_{\\text{anion}} \\cdot |z^-|\\right)',
    variants: ['m salt = ∑m ions (cations + anions)'],
    latexVariants: [
      { tex: 'm_{\\text{salt}} = \\sum m_{\\text{cation}} + \\sum m_{\\text{anion}}' },
    ],
    variables: 'z⁺, z⁻: magnitude of charge on each ion in an electrically neutral solution',
    variablesRich: '$z^+, z^-$: charge magnitudes of all ions in an electrically neutral solution',
    example: 'Na⁺ (a), Mg²⁺ (b), Cl⁻ (c), SO₄²⁻ (d) ⇒ a + 2b = c + 2d',
    exampleRich: '$\\text{Na}^+ (a),\\ \\text{Mg}^{2+} (b),\\ \\text{Cl}^- (c),\\ \\text{SO}_4^{2-} (d) \\Rightarrow a + 2b = c + 2d$',
    keywords: ['charge balance', 'electroneutrality', 'ions', 'salt'],
  },
  'ph-poh': {
    title: 'pH scale & ion product of water (25°C)',
    variables: 'At 25°C: pH < 7 (acidic) · pH = 7 (neutral) · pH > 7 (basic / alkaline)',
    variablesRich: 'At 25°C: $\\text{pH} < 7$ (acidic) · $\\text{pH} = 7$ (neutral) · $\\text{pH} > 7$ (basic)',
    example: '0.01 M HCl ([H⁺] = 10⁻² M) ⇒ pH = 2 · 0.01 M NaOH ⇒ pOH = 2 ⇒ pH = 12',
    exampleRich: '0.01 M $\\text{HCl}$ ($[\\text{H}^+] = 10^{-2}$) $\\Rightarrow \\text{pH} = 2$ · 0.01 M $\\text{NaOH} \\Rightarrow \\text{pH} = 12$',
    keywords: ['ph', 'poh', 'acid', 'base', 'water'],
    actionLabel: 'Explore pH scale',
  },
  'ph-mixing': {
    title: 'pH when mixing strong acids and bases',
    equation: 'n excess = |n(H⁺) − n(OH⁻)|',
    latex: 'n_{\\text{excess}} = \\left|n_{\\text{H}^+} - n_{\\text{OH}^-}\\right|',
    variants: [
      'Excess acid: [H⁺] = (n(H⁺) − n(OH⁻)) / V total',
      'Excess base: [OH⁻] = (n(OH⁻) − n(H⁺)) / V total',
    ],
    latexVariants: [
      { label: 'Excess acid:', tex: '[\\text{H}^+] = \\frac{n_{\\text{H}^+} - n_{\\text{OH}^-}}{V_{\\text{total}}}' },
      { label: 'Excess base:', tex: '[\\text{OH}^-] = \\frac{n_{\\text{OH}^-} - n_{\\text{H}^+}}{V_{\\text{total}}}' },
    ],
    variables: 'Diluting a strong acid 10× raises its pH by 1 unit (approaching 7)',
    variablesRich: 'Diluting a strong acid 10× raises its pH by 1 unit (never exceeding 7)',
    example: '100 mL 0.2 M HCl (0.02 mol H⁺) + 100 mL 0.1 M NaOH (0.01 mol OH⁻) ⇒ [H⁺] = 0.05 M',
    exampleRich: '100 mL $0.2\\ \\text{M}\\ \\text{HCl}$ ($0.02$ mol $\\text{H}^+$) + 100 mL $0.1\\ \\text{M}\\ \\text{NaOH}$ ($0.01$ mol $\\text{OH}^-$) $\\Rightarrow [\\text{H}^+] = 0.05\\ \\text{M}$',
    keywords: ['mixing acid base', 'ph dilution', 'h+', 'oh-'],
  },
  titration: {
    title: 'Acid–base titration (equivalence point)',
    variants: ['HCl + NaOH (1:1): Cₐ × Vₐ = Cᵦ × Vᵦ'],
    latexVariants: [
      { label: '1:1 ratio (e.g. HCl + NaOH):', tex: 'C_a \\cdot V_a = C_b \\cdot V_b' },
    ],
    variables: 'a: H⁺ donated per acid · b: OH⁻ per base · Vₐ, Vᵦ in same unit (usually mL)',
    variablesRich: '$a$: $\\text{H}^+$ per acid molecule · $b$: $\\text{OH}^-$ per base · $V_a, V_b$ in the same unit (usually mL)',
    tip: 'At the equivalence point of a strong acid–strong base titration, pH = 7.',
    tipRich: 'At the equivalence point of a strong acid–strong base titration, $\\text{pH} = 7$.',
    example: '20 mL H₂SO₄ (a=2) neutralized by 40 mL 0.1 M NaOH (b=1) ⇒ Cₐ = 0.1 M',
    exampleRich: '20 mL $\\text{H}_2\\text{SO}_4$ ($a=2$) neutralized by 40 mL $0.1\\ \\text{M}\\ \\text{NaOH}$ ($b=1$) $\\Rightarrow C_a = 0.1\\ \\text{M}$',
    keywords: ['titration', 'equivalence point', 'cava=cbvb'],
  },
  'dissociation-ka': {
    title: 'Degree of ionization α & acid constant Kₐ',
    equation: 'α = C ionized / C₀   ·   Kₐ = ([H⁺][A⁻]) / [HA]',
    latex: '\\alpha = \\frac{C_{\\text{ionized}}}{C_0} \\qquad K_a = \\frac{[\\text{H}^+][\\text{A}^-]}{[\\text{HA}]}',
    variants: ['Weak monoprotic acid (C₀ ≫ [H⁺]): [H⁺] ≈ √(Kₐ × C₀)'],
    latexVariants: [
      { label: 'Weak monoprotic acid ($C_0 \\gg [\\text{H}^+]$):', tex: '[\\text{H}^+] \\approx \\sqrt{K_a \\cdot C_0}' },
    ],
    variables: 'α ∈ [0, 1] (or 0–100%); α = 1: strong electrolyte · Larger Kₐ means stronger acid',
    variablesRich: '$\\alpha \\in [0,\\,1]$ (or 0–100%); $\\alpha = 1$: strong electrolyte · Larger $K_a$ = stronger acid',
    example: 'CH₃COOH (Kₐ ≈ 1.8×10⁻⁵, 0.1 M) ⇒ [H⁺] ≈ √(1.8×10⁻⁶) ≈ 1.34×10⁻³ M ⇒ pH ≈ 2.87',
    exampleRich: '$\\text{CH}_3\\text{COOH}$ ($K_a \\approx 1.8\\times 10^{-5}$, $0.1\\ \\text{M}$) $\\Rightarrow [\\text{H}^+] \\approx 1.34\\times 10^{-3}\\ \\text{M} \\Rightarrow \\text{pH} \\approx 2.87$',
    keywords: ['ionization', 'alpha', 'Ka', 'Kb', 'weak acid'],
  },
  'enthalpy-f': {
    title: 'Standard enthalpy change from ΔfH°',
    equation: 'ΔᵣH°₂₉₈ = ∑ΔfH°₂₉₈(products) − ∑ΔfH°₂₉₈(reactants)',
    latex: '\\Delta_r H^\\circ_{298} = \\sum \\Delta_f H^\\circ_{298}(\\text{prod}) - \\sum \\Delta_f H^\\circ_{298}(\\text{react})',
    variants: ['Exothermic: ΔᵣH°₂₉₈ < 0', 'Endothermic: ΔᵣH°₂₉₈ > 0'],
    latexVariants: [
      { label: 'Exothermic:', tex: '\\Delta_r H^\\circ_{298} < 0' },
      { label: 'Endothermic:', tex: '\\Delta_r H^\\circ_{298} > 0' },
    ],
    variables: 'ΔfH°₂₉₈: standard enthalpy of formation (kJ/mol) · Most stable element form has ΔfH° = 0',
    variablesRich: '$\\Delta_f H^\\circ_{298}$: standard enthalpy of formation (kJ/mol) · Elements in standard state have $\\Delta_f H^\\circ = 0$',
    tip: 'Multiply each ΔfH° by its stoichiometric coefficient in the balanced equation.',
    tipRich: 'Multiply each $\\Delta_f H^\\circ$ by its coefficient in the balanced equation.',
    example: 'C(graphite) + O₂(g) → CO₂(g): ΔᵣH°₂₉₈ = −393.5 kJ (exothermic)',
    exampleRich: '$\\text{C(graphite)} + \\text{O}_2(g) \\rightarrow \\text{CO}_2(g)$: $\\Delta_r H^\\circ_{298} = -393.5\\ \\text{kJ}$ (exothermic)',
    keywords: ['enthalpy', 'formation', 'exothermic', 'endothermic', 'delta H'],
  },
  'enthalpy-eb': {
    title: 'Standard enthalpy change from bond energies (Eb)',
    equation: 'ΔᵣH°₂₉₈ = ∑Eb(broken) − ∑Eb(formed)',
    latex: '\\Delta_r H^\\circ_{298} = \\sum E_b(\\text{react}) - \\sum E_b(\\text{prod})',
    variants: ['Opposite order from ΔfH°: bonds broken (reactants) − bonds formed (products)'],
    latexVariants: [
      { label: 'Unlike $\\Delta_f H^\\circ$:', tex: '\\sum E_b(\\text{broken}) - \\sum E_b(\\text{formed})' },
    ],
    variables: 'Eb: average bond dissociation energy (kJ/mol) · Typically used for gaseous species',
    variablesRich: '$E_b$: average bond energy (kJ/mol) · Usually applied to gas-phase reactions',
    tip: 'Count every single, double, and triple bond carefully in each molecule.',
    tipRich: 'Count single, double, and triple bonds carefully in every molecule.',
    example: 'H₂(g) + Cl₂(g) → 2HCl(g): ΔᵣH° = E(H–H) + E(Cl–Cl) − 2E(H–Cl)',
    exampleRich: '$\\text{H}_2(g) + \\text{Cl}_2(g) \\rightarrow 2\\text{HCl}(g)$: $\\Delta_r H^\\circ = E_{\\text{H-H}} + E_{\\text{Cl-Cl}} - 2E_{\\text{H-Cl}}$',
    keywords: ['bond energy', 'Eb', 'enthalpy', 'delta H'],
  },
  'rate-law': {
    title: 'Average reaction rate',
    equation: 'v̄ = −(1/a)·ΔC(react)/Δt = +(1/c)·ΔC(prod)/Δt',
    latex: '\\overline{v} = -\\frac{1}{a}\\,\\frac{\\Delta C_{\\text{react}}}{\\Delta t} = +\\frac{1}{c}\\,\\frac{\\Delta C_{\\text{prod}}}{\\Delta t}',
    variants: ['v̄ = |ΔC| / Δt'],
    latexVariants: [{ tex: '\\overline{v} = \\frac{|\\Delta C|}{\\Delta t}' }],
    variables: 'ΔC = C₂ − C₁ (mol/L) · Δt = t₂ − t₁ (s or min) · a, c are stoichiometric coefficients',
    variablesRich: '$\\Delta C = C_2 - C_1$ (mol/L) · $\\Delta t = t_2 - t_1$ (s or min) · $a, c$: stoichiometric coefficients',
    example: 'Concentration of A drops from 0.5 M to 0.3 M in 20 s ⇒ v̄ = 0.2 / 20 = 0.01 M/s',
    exampleRich: '[A] drops from $0.5\\ \\text{M}$ to $0.3\\ \\text{M}$ in $20\\ \\text{s} \\Rightarrow \\overline{v} = \\frac{0.2}{20} = 0.01\\ \\text{M/s}$',
    keywords: ['reaction rate', 'average rate', 'kinetics', 'delta C'],
  },
  'vant-hoff': {
    title: 'Van ’t Hoff temperature coefficient',
    variants: ['t₁ / t₂ = v₂ / v₁  (time is inversely proportional to rate)'],
    latexVariants: [
      { label: 'Time vs rate:', tex: '\\frac{t_1}{t_2} = \\frac{v_2}{v_1}' },
    ],
    variables: 'γ: temperature coefficient (typically 2–4) · Every +10°C multiplies rate by γ',
    variablesRich: '$\\gamma$: temperature coefficient (typically 2–4) · Every $+10^\\circ\\text{C}$ multiplies rate by $\\gamma$',
    example: 'Raising temperature by 20°C with γ = 2 ⇒ rate increases by 2^(20/10) = 4×',
    exampleRich: 'Raising $T$ by $20^\\circ\\text{C}$ with $\\gamma = 2 \\Rightarrow \\frac{v_2}{v_1} = 2^{\\,20/10} = 4\\times$',
    keywords: ['van hoff', 'temperature coefficient', 'gamma', 'rate'],
  },
  kc: {
    title: 'Equilibrium constant Kc',
    variants: ['For reversible reaction: aA + bB ⇌ cC + dD'],
    latexVariants: [
      { label: 'Reversible reaction:', tex: 'a\\text{A} + b\\text{B} \\rightleftharpoons c\\text{C} + d\\text{D}' },
    ],
    variables: 'Include only gases (g) and aqueous species (aq); EXCLUDE pure solids and liquids',
    variablesRich: 'Include only gases ($g$) and aqueous solutes ($aq$); EXCLUDE pure solids and liquids',
    tip: 'Kc depends only on the reaction and temperature, not on initial concentrations.',
    tipRich: '$K_c$ depends only on the reaction and temperature, not initial concentrations.',
    example: 'N₂ + 3H₂ ⇌ 2NH₃ ⇒ Kc = [NH₃]² / ([N₂] · [H₂]³)',
    exampleRich: '$\\text{N}_2 + 3\\text{H}_2 \\rightleftharpoons 2\\text{NH}_3 \\Rightarrow K_c = \\dfrac{[\\text{NH}_3]^2}{[\\text{N}_2][\\text{H}_2]^3}$',
    keywords: ['kc', 'equilibrium', 'le chatelier', 'reversible'],
  },
  emf: {
    title: 'Standard cell potential (EMF)',
    equation: 'E°(cell) = E°(cathode) − E°(anode)',
    latex: 'E^\\circ_{\\text{cell}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}}',
    variants: ['E°(cell) = E°(higher) − E°(lower) > 0'],
    latexVariants: [{ tex: 'E^\\circ_{\\text{cell}} = E^\\circ_{\\text{higher}} - E^\\circ_{\\text{lower}} > 0' }],
    variables: 'Cathode (+): reduction occurs (higher E°) · Anode (−): oxidation occurs (lower E°)',
    variablesRich: 'Cathode ($+$): reduction (higher $E^\\circ$) · Anode ($-$): oxidation (lower $E^\\circ$)',
    example: 'Zn–Cu cell: E°(cell) = +0.34 − (−0.76) = 1.10 V',
    exampleRich: 'Zn–Cu cell: $E^\\circ_{\\text{cell}} = +0.34 - (-0.76) = 1.10\\ \\text{V}$',
    keywords: ['emf', 'galvanic cell', 'E0', 'cathode', 'anode', 'electrochemistry'],
    actionLabel: 'View E° series',
  },
  faraday: {
    title: 'Faraday’s law of electrolysis',
    variants: ['n(e⁻) = (I × t) / F', 'F ≈ 96,485 C/mol (often 96,500)'],
    latexVariants: [
      { tex: 'n_e = \\frac{I \\cdot t}{F}' },
      { label: 'Faraday constant:', tex: 'F \\approx 96{,}485\\ \\text{C/mol}\\ (\\text{often } 96{,}500)' },
    ],
    variables: 'm: deposited mass (g) · A: molar mass · I: current (A) · t: time (s) · n: electrons transferred',
    variablesRich: '$m$: deposited mass (g) · $A$: molar mass · $I$: current (A) · $t$: time (s) · $n$: electrons transferred',
    tip: 'Always convert time t to seconds (s) before calculating (1 hour = 3600 s).',
    tipRich: 'Always convert time $t$ to seconds (s) first ($1\\ \\text{hour} = 3600\\ \\text{s}$).',
    example: 'Electrolyze CuSO₄ at I = 2 A for 965 s (n=2, A=64) ⇒ n(e⁻) = 0.02 ⇒ m(Cu) = 0.64 g',
    exampleRich: 'Electrolyze $\\text{CuSO}_4$ ($I=2\\ \\text{A},\\ t=965\\ \\text{s},\\ n=2,\\ A=64$) $\\Rightarrow n_e = 0.02 \\Rightarrow m_{\\text{Cu}} = 0.64\\ \\text{g}$',
    keywords: ['faraday', 'electrolysis', 'current', 'time', 'm=AIt/nF'],
  },
};

export function getLocalizedFormula(item: ChemistryFormulaItem, lang: Language): ChemistryFormulaItem {
  if (lang === 'vi') return item;
  const en = FORMULA_EN_MAP[item.id];
  if (!en) return item;
  return {
    ...item,
    title: en.title,
    equation: en.equation ?? item.equation,
    latex: en.latex ?? item.latex,
    variants: en.variants ?? item.variants,
    latexVariants: en.latexVariants ?? item.latexVariants,
    variables: en.variables,
    variablesRich: en.variablesRich,
    tip: en.tip ?? item.tip,
    tipRich: en.tipRich ?? item.tipRich,
    example: en.example,
    exampleRich: en.exampleRich,
    keywords: en.keywords ? [...(item.keywords ?? []), ...en.keywords] : item.keywords,
    actionLabel: en.actionLabel ?? item.actionLabel,
  };
}

export function getLocalizedConstant(
  item: ChemistryConstantItem,
  lang: Language,
): ChemistryConstantItem {
  if (lang === 'vi') return item;
  const en = CONSTANT_EN_MAP[item.symbol];
  if (!en) return item;
  return { ...item, ...en };
}
