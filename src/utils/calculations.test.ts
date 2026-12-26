import assert from 'node:assert/strict';
import test from 'node:test';
import { balanceEquation } from './balancer';
import {
  AVOGADRO_CONSTANT,
  buildOrbitalDiagram,
  classifyReaction,
  computeDilution,
  computeMolarMass,
  computeSolutionMolarity,
  computeSolutionPercent,
  computeStoichiometry,
  convertPressureUnits,
  formatChemNumber,
  localizeDecimal,
  MOLAR_VOLUME_DKC,
  MOLAR_VOLUME_DKTC,
} from './calculations';
import { CHEMISTRY_CONSTANTS, CHEMISTRY_FORMULAS, FORMULA_CATEGORIES } from '../data/formulas';
import { generateQuizQuestions } from './practice';

test('computeMolarMass handles hydrates, nested parens, and rejects invalid formulas', () => {
  const h2o = computeMolarMass('H2O');
  assert.equal(h2o.ok, true);
  if (h2o.ok) {
    assert.ok(Math.abs(h2o.molarMass - 18.015) < 0.05);
    assert.equal(h2o.totalAtoms, 3);
    const pctSum = h2o.breakdown.reduce((s, item) => s + item.percent, 0);
    assert.ok(Math.abs(pctSum - 100) < 1e-6);
  }

  const hydrate = computeMolarMass('CuSO4·5H2O');
  assert.equal(hydrate.ok, true);
  if (hydrate.ok) {
    assert.ok(Math.abs(hydrate.molarMass - 249.68) < 0.15);
    const cu = hydrate.breakdown.find((b) => b.symbol === 'Cu');
    assert.equal(cu?.count, 1);
    const o = hydrate.breakdown.find((b) => b.symbol === 'O');
    assert.equal(o?.count, 9);
  }

  const unicodeHydrate = computeMolarMass('CuSO₄·5H₂O');
  assert.equal(unicodeHydrate.ok, true);
  if (unicodeHydrate.ok) {
    assert.ok(Math.abs(unicodeHydrate.molarMass - 249.68) < 0.15);
  }

  const starHydrate = computeMolarMass('CuSO4*5H2O');
  assert.equal(starHydrate.ok, true);
  if (starHydrate.ok) {
    assert.ok(Math.abs(starHydrate.molarMass - 249.68) < 0.15);
  }

  const nested = computeMolarMass('Fe2(SO4)3');
  assert.equal(nested.ok, true);
  if (nested.ok) {
    assert.ok(Math.abs(nested.molarMass - 399.88) < 0.2);
  }

  const bad = computeMolarMass('e^-');
  assert.equal(bad.ok, false);
  const empty = computeMolarMass('');
  assert.equal(empty.ok, false);
});

test('computeStoichiometry computes single-known and limiting-reagent modes accurately', () => {
  const bal = balanceEquation('2H2 + O2 -> 2H2O');
  assert.equal(bal.ok, true);
  if (!bal.ok) return;

  // Single-known: 0.5 mol O2 -> 1 mol H2O
  const single = computeStoichiometry(
    bal,
    'single',
    'dkc',
    { 'left-1': { value: '0.5', unit: 'mol' } },
    'left-1',
  );
  assert.equal(single.ok, true);
  if (single.ok) {
    const h2o = single.rows.find((r) => r.unicodeText === 'H₂O');
    assert.ok(h2o && Math.abs(h2o.finalMoles - 1) < 1e-6);
    assert.ok(h2o && Math.abs((h2o.finalGasVolume ?? 0) - MOLAR_VOLUME_DKC) < 1e-6);
  }

  // Limiting: 3 mol H2 + 1 mol O2 -> O2 limiting, 1 mol H2 excess, 2 mol H2O produced
  const lim = computeStoichiometry(bal, 'limiting', 'dktc', {
    'left-0': { value: '3', unit: 'mol' },
    'left-1': { value: '1', unit: 'mol' },
  });
  assert.equal(lim.ok, true);
  if (lim.ok) {
    assert.equal(lim.hasLimitingReagent, true);
    const h2 = lim.rows.find((r) => r.key === 'left-0');
    const o2 = lim.rows.find((r) => r.key === 'left-1');
    const h2o = lim.rows.find((r) => r.key === 'right-0');
    assert.equal(h2?.status, 'excess');
    assert.ok(h2 && Math.abs(h2.excessMoles - 1) < 1e-6);
    assert.equal(o2?.status, 'limiting');
    assert.ok(h2o && Math.abs(h2o.finalMoles - 2) < 1e-6);
    assert.ok(h2o && Math.abs((h2o.finalGasVolume ?? 0) - 2 * MOLAR_VOLUME_DKTC) < 1e-6);
  }
});

test('classifyReaction detects synthesis, decomposition, neutralization, and redox', () => {
  const synth = balanceEquation('N2 + 3H2 ⇌ 2NH3');
  assert.equal(synth.ok, true);
  if (synth.ok) {
    const tags = classifyReaction(synth);
    assert.ok(tags.includes('Hóa hợp'));
    assert.ok(tags.includes('Oxi hóa – khử'));
    assert.ok(tags.includes('Thuận nghịch'));
  }

  const neut = balanceEquation('HCl + NaOH -> NaCl + H2O');
  assert.equal(neut.ok, true);
  if (neut.ok) {
    const tags = classifyReaction(neut);
    assert.ok(tags.includes('Trung hòa (Trao đổi)'));
  }
});

test('solution calculations: molarity, percent, and dilution', () => {
  const cm = computeSolutionMolarity(0.2, 0.5, null);
  assert.equal(cm.ok, true);
  if (cm.ok) assert.equal(cm.primaryValue, '0,4');

  const cPct = computeSolutionPercent(20, 100, null);
  assert.equal(cPct.ok, true);
  if (cPct.ok) assert.equal(cPct.primaryValue, '20');

  const badPct = computeSolutionPercent(120, 100, null);
  assert.equal(badPct.ok, false);

  const dil = computeDilution(2, 100, 0.5, null);
  assert.equal(dil.ok, true);
  if (dil.ok) assert.equal(dil.primaryValue, '400');

  const badDil = computeDilution(1, 100, 2, null);
  assert.equal(badDil.ok, false);
});

test('convertPressureUnits preserves standard ĐKTC and ĐKC equivalents', () => {
  const at1Atm = convertPressureUnits(1, 'atm');
  assert.ok(Math.abs(at1Atm.kPa - 101.325) < 1e-4);
  assert.ok(Math.abs(at1Atm.mmHg - 760) < 1e-4);
  assert.ok(Math.abs(at1Atm.bar - 1.01325) < 1e-4);

  const at1Bar = convertPressureUnits(1, 'bar');
  assert.ok(Math.abs(at1Bar.kPa - 100) < 1e-4);
  assert.ok(AVOGADRO_CONSTANT > 6e23);
});

test('buildOrbitalDiagram respects Hund/Pauli and Aufbau exceptions (Cr, Cu, Fe)', () => {
  const cr = buildOrbitalDiagram('1s2 2s2 2p6 3s2 3p6 3d5 4s1');
  assert.equal(cr.unpairedCount, 6);
  const cr3d = cr.subshells.find((s) => s.label === '3d');
  assert.ok(cr3d);
  assert.equal(cr3d.unpaired, 5);
  assert.deepEqual(cr3d.boxes, ['up', 'up', 'up', 'up', 'up']);

  const cu = buildOrbitalDiagram('1s2 2s2 2p6 3s2 3p6 3d10 4s1');
  assert.equal(cu.unpairedCount, 1);

  const fe = buildOrbitalDiagram('1s2 2s2 2p6 3s2 3p6 3d6 4s2');
  assert.equal(fe.unpairedCount, 4);
  const fe3d = fe.subshells.find((s) => s.label === '3d');
  assert.equal(fe3d?.boxes[0], 'up-down');
  assert.equal(fe3d?.unpaired, 4);
});

test('generateQuizQuestions produces requested count with 4 unique options and valid index', () => {
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const qs = generateQuizQuestions('common36', 'mixed', 12, [], rng);
  assert.equal(qs.length, 12);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
    assert.ok(q.explanation.length > 0);
  }
});

import katex from 'katex';

import { getLocalizedConstant, getLocalizedFormula } from '../i18n/formulasEn';

test('English formulas and constants have valid KaTeX and zero raw underscore notation', () => {
  const checkInlineMath = (raw: string, ctx: string) => {
    const regex = /\$([^$]+)\$/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(raw)) !== null) {
      katex.renderToString(match[1], { displayMode: false, throwOnError: true, strict: 'ignore' });
    }
    assert.ok(!raw.includes('m_ct') && !raw.includes('m_dd'), `Raw m_ct/m_dd found in ${ctx}`);
  };

  for (const f of CHEMISTRY_FORMULAS) {
    const en = getLocalizedFormula(f, 'en');
    assert.ok(en.title.trim().length > 0 && !en.title.includes('_'), `EN underscore in title: ${f.id}`);
    katex.renderToString(en.latex, { displayMode: true, throwOnError: true, strict: 'ignore' });
    for (const v of en.latexVariants ?? []) {
      katex.renderToString(v.tex, { displayMode: false, throwOnError: true, strict: 'ignore' });
      if (v.label) checkInlineMath(v.label, `${f.id}.en.variant.label`);
    }
    checkInlineMath(en.variablesRich, `${f.id}.en.variablesRich`);
    if (en.tipRich) checkInlineMath(en.tipRich, `${f.id}.en.tipRich`);
    checkInlineMath(en.exampleRich, `${f.id}.en.exampleRich`);
  }

  for (const c of CHEMISTRY_CONSTANTS) {
    const en = getLocalizedConstant(c, 'en');
    assert.ok(en.name.trim().length > 0, `Empty EN constant name: ${c.symbol}`);
    katex.renderToString(en.symbolLatex, { displayMode: false, throwOnError: true, strict: 'ignore' });
    katex.renderToString(en.valueLatex, { displayMode: false, throwOnError: true, strict: 'ignore' });
  }
});

test('generateQuizQuestions and solution helpers support English mode cleanly', () => {
  let seed = 99;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const enQs = generateQuizQuestions('common36', 'mixed', 6, [], rng, 'en');
  assert.equal(enQs.length, 6);
  for (const q of enQs) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.prompt.length > 0);
    assert.ok(!/[ăâđêôơưĂÂĐÊÔƠƯ]/.test(q.prompt), `Vietnamese diacritics leaked into EN prompt: ${q.prompt}`);
  }

  const cPctEn = computeSolutionPercent(20, 100, null, 'en');
  assert.equal(cPctEn.ok, true);
  if (cPctEn.ok) {
    assert.equal(cPctEn.primaryLabel, 'Mass percent (C%)');
    assert.ok(cPctEn.steps[0].includes('m solute / m solution'));
  }

  const dilEn = computeDilution(2, 100, 0.5, null, 'en');
  assert.equal(dilEn.ok, true);
  if (dilEn.ok) {
    assert.ok(dilEn.primaryLabel.includes('Final solution volume'));
  }

  const mmEn = computeMolarMass('', 'en');
  assert.equal(mmEn.ok, false);
  if (!mmEn.ok) {
    assert.ok(mmEn.error.includes('Enter a chemical formula'));
  }

  const mmBadEn = computeMolarMass('Xx2O', 'en');
  assert.equal(mmBadEn.ok, false);
  if (!mmBadEn.ok) {
    assert.ok(!/[ăâđêôơưĂÂĐÊÔƠƯáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/.test(mmBadEn.error));
  }

  assert.equal(formatChemNumber(24.79, 2, 'vi'), '24,79');
  assert.equal(formatChemNumber(24.79, 2, 'en'), '24.79');
  assert.equal(localizeDecimal('24,79', 'en'), '24.79');
  assert.equal(localizeDecimal('24.79', 'vi'), '24,79');
});

test('CHEMISTRY_FORMULAS has unique IDs, valid KaTeX, and zero raw underscore notation', () => {
  const validCategories = new Set(
    FORMULA_CATEGORIES.filter((c) => c.id !== 'all').map((c) => c.id),
  );
  const ids = new Set<string>();
  assert.ok(CHEMISTRY_FORMULAS.length >= 30);

  const checkInlineMath = (raw: string, ctx: string) => {
    const regex = /\$([^$]+)\$/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(raw)) !== null) {
      katex.renderToString(match[1], { displayMode: false, throwOnError: true, strict: 'ignore' });
    }
    assert.ok(!raw.includes('m_ct') && !raw.includes('m_dd'), `Raw m_ct/m_dd found in ${ctx}`);
  };

  for (const f of CHEMISTRY_FORMULAS) {
    assert.equal(ids.has(f.id), false, `Duplicate formula id: ${f.id}`);
    ids.add(f.id);
    assert.ok(validCategories.has(f.category), `Invalid category: ${f.category}`);
    assert.ok(f.title.trim().length > 0 && !f.title.includes('_'), `Underscore in title: ${f.title}`);
    assert.ok(f.equation.trim().length > 0 && !f.equation.includes('_'), `Underscore in equation: ${f.id}`);
    assert.ok(f.variables.trim().length > 0 && !f.variables.includes('_'), `Underscore in variables: ${f.id}`);
    assert.ok(f.example.trim().length > 0 && !f.example.includes('_'), `Underscore in example: ${f.id}`);

    katex.renderToString(f.latex, { displayMode: true, throwOnError: true, strict: 'ignore' });
    for (const v of f.latexVariants ?? []) {
      katex.renderToString(v.tex, { displayMode: false, throwOnError: true, strict: 'ignore' });
      if (v.label) checkInlineMath(v.label, `${f.id}.variant.label`);
    }
    checkInlineMath(f.variablesRich, `${f.id}.variablesRich`);
    if (f.tipRich) checkInlineMath(f.tipRich, `${f.id}.tipRich`);
    checkInlineMath(f.exampleRich, `${f.id}.exampleRich`);
  }

  assert.ok(ids.has('percent-conc'));
  assert.ok(ids.has('molarity'));
  assert.ok(ids.has('yield'));
  assert.ok(CHEMISTRY_CONSTANTS.length >= 6);
  for (const c of CHEMISTRY_CONSTANTS) {
    katex.renderToString(c.symbolLatex, { displayMode: false, throwOnError: true, strict: 'ignore' });
    katex.renderToString(c.valueLatex, { displayMode: false, throwOnError: true, strict: 'ignore' });
  }
});
