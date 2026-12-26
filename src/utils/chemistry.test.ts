import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, ELEMENT_BY_SYMBOL, ELEMENT_BY_Z } from '../data/elements';
import {
  ACTIVITY_SERIES,
  GOLDEN_NOTES,
  ION_ITEMS,
  SOLUBILITY_CATIONS,
  SOLUBILITY_ROWS,
  SOLUBILITY_SPECIAL_REACTIONS,
} from '../data/appendix';
import { MATERIAL_PALETTES } from '../data/palettes';
import {
  clampPressureAtm,
  clampTempC,
  convertTempFromC,
  convertTempToC,
  CURRICULUM_CONDITIONS,
  estimateBoilingPointC,
  expandElectronConfig,
  filterElements,
  formatPressureAtm,
  formatSecondaryTemps,
  formatTempC,
  formatTempRawInUnit,
  formatTempValue,
  getElectronegativityRatio,
  getElementSortValue,
  getSolubilityEntry,
  getStateAtCondition,
  getStateAtTemperature,
  isMatchingCurriculumCondition,
  nudgePressureAtm,
  ONE_BAR_IN_ATM,
  parseNumericValue,
  predictMetalReaction,
  PRESSURE_PRESETS,
  pressureToSliderPos,
  sliderPosToPressure,
  sortElements,
} from './chemistry';

test('dataset contains all 118 unique elements from H to Og', () => {
  assert.equal(ELEMENTS.length, 118);
  assert.equal(ELEMENTS[0].z, 1);
  assert.equal(ELEMENTS[0].symbol, 'H');
  assert.equal(ELEMENTS[117].z, 118);
  assert.equal(ELEMENTS[117].symbol, 'Og');

  const seenZ = new Set(ELEMENTS.map((e) => e.z));
  assert.equal(seenZ.size, 118);

  // Verify every element has valid grid row/col placement
  for (const el of ELEMENTS) {
    assert.ok(el.col >= 1 && el.col <= 18, `Invalid col for ${el.symbol}: ${el.col}`);
    assert.ok(el.row >= 1 && el.row <= 9, `Invalid row for ${el.symbol}: ${el.row}`);
  }
});

test('electron shell totals equal atomic number Z for all 118 elements', () => {
  for (const el of ELEMENTS) {
    const sum = el.shells.reduce((acc, n) => acc + n, 0);
    assert.equal(
      sum,
      el.z,
      `Shell sum mismatch for Z=${el.z} ${el.symbol} (${el.eConfig}): got ${sum}, shells=${el.shells.join(',')}`,
    );
  }

  // Spot check famous exception configurations
  assert.deepEqual(expandElectronConfig('[Ar] 3d5 4s1‡').shells, [2, 8, 13, 1]); // Cr
  assert.deepEqual(expandElectronConfig('[Ar] 3d10 4s1‡').shells, [2, 8, 18, 1]); // Cu
  assert.deepEqual(expandElectronConfig('[Kr] 4d10‡').shells, [2, 8, 18, 18]); // Pd
  assert.deepEqual(expandElectronConfig('[Rn] 5f14 7s2 7p1‡').shells, [2, 8, 18, 32, 32, 8, 3]); // Lr
});

test('parseNumericValue handles PDF notations accurately', () => {
  assert.equal(parseNumericValue('55.845'), 55.845);
  assert.equal(parseNumericValue('[97]'), 97);
  assert.equal(parseNumericValue('~3550†'), 3550);
  assert.equal(parseNumericValue('817 (37 atm)'), 817);
  assert.equal(parseNumericValue('(2100)'), 2100);
  assert.equal(parseNumericValue('-259.1'), -259.1);
  assert.equal(parseNumericValue('— (25 atm)'), null);
  assert.equal(parseNumericValue('—'), null);
  assert.equal(parseNumericValue('0.0899 g/L'), 0.0899);
  assert.equal(parseNumericValue('(23–24)'), 23.5);
  assert.equal(parseNumericValue('Cổ đại'), -3000);
});

test('getStateAtTemperature predicts physical states across temperatures', () => {
  const fe = ELEMENT_BY_SYMBOL.get('Fe')!;
  const hg = ELEMENT_BY_SYMBOL.get('Hg')!;
  const br = ELEMENT_BY_SYMBOL.get('Br')!;
  const he = ELEMENT_BY_SYMBOL.get('He')!;
  const as = ELEMENT_BY_SYMBOL.get('As')!;

  assert.equal(getStateAtTemperature(fe, 25), 'r');
  assert.equal(getStateAtTemperature(fe, 1600), 'l');
  assert.equal(getStateAtTemperature(fe, 3000), 'k');

  assert.equal(getStateAtTemperature(hg, -40), 'r');
  assert.equal(getStateAtTemperature(hg, 25), 'l');
  assert.equal(getStateAtTemperature(hg, 400), 'k');

  assert.equal(getStateAtTemperature(br, -10), 'r');
  assert.equal(getStateAtTemperature(br, 25), 'l');
  assert.equal(getStateAtTemperature(br, 100), 'k');

  assert.equal(getStateAtTemperature(he, -270), 'l');
  assert.equal(getStateAtTemperature(he, 25), 'k');

  // As sublimes at 614°C at 1 atm
  assert.equal(getStateAtTemperature(as, 500), 'r');
  assert.equal(getStateAtTemperature(as, 700), 'k');
});

test('filterElements supports Vietnamese names, Z, category, and exceptions', () => {
  const ironMatches = filterElements(ELEMENTS, { query: 'Sắt' });
  assert.equal(ironMatches.length, 1);
  assert.equal(ironMatches[0].symbol, 'Fe');

  const noAccent = filterElements(ELEMENTS, { query: 'luu huynh' });
  assert.equal(noAccent.some((e) => e.symbol === 'S'), true);

  const zMatch = filterElements(ELEMENTS, { query: '26' });
  assert.equal(zMatch[0].symbol, 'Fe');

  const nobleGases = filterElements(ELEMENTS, { category: 'ng' });
  assert.equal(nobleGases.length, 7);

  const exceptions = filterElements(ELEMENTS, { exceptionsOnly: true });
  assert.ok(exceptions.some((e) => e.symbol === 'Cr'));
  assert.ok(exceptions.some((e) => e.symbol === 'Cu'));
  assert.ok(exceptions.some((e) => e.symbol === 'Au'));
});

test('sortElements keeps missing values at the end', () => {
  const byEnDesc = sortElements(ELEMENTS, 'en', 'desc');
  assert.equal(byEnDesc[0].symbol, 'F'); // 3.98
  assert.equal(byEnDesc[byEnDesc.length - 1].enNum, null);

  assert.equal(getElectronegativityRatio(3.98), 1);
  assert.equal(getElectronegativityRatio(0.79), 0);
  assert.equal(getElectronegativityRatio(null), null);
});

test('solubility table and activity series match handbook rules', () => {
  const agCl = getSolubilityEntry('Cl⁻', 'Ag⁺');
  assert.equal(agCl?.code, 'K');

  const pbCl = getSolubilityEntry('Cl⁻', 'Pb²⁺');
  assert.equal(pbCl?.code, 'I');
  assert.ok(pbCl?.specialEquation?.includes('PbCl₂'));

  const fe3I = getSolubilityEntry('I⁻', 'Fe³⁺');
  assert.equal(fe3I?.code, '–');
  assert.ok(fe3I?.specialEquation?.includes('I₂'));

  assert.equal(predictMetalReaction('Na', 'H2O').reacts, true);
  assert.equal(predictMetalReaction('Cu', 'HCl').reacts, false);
  assert.equal(predictMetalReaction('Fe', 'HCl').reacts, true);
  assert.equal(predictMetalReaction('Fe', 'CuSO4').reacts, true);
  assert.equal(predictMetalReaction('Na', 'CuSO4').ruleId, 'water');
  assert.equal(predictMetalReaction('Zn', 'CO').reacts, true);
  assert.equal(predictMetalReaction('Al', 'CO').reacts, false);

  assert.equal(ELEMENT_BY_Z.get(7)?.valencePlain, 'I,II,III,IV');
});

test('formatTempC avoids stray degree symbols for unknown temperatures', () => {
  assert.equal(formatTempC('—'), '—');
  assert.equal(formatTempC(''), '—');
  assert.equal(formatTempC('— (25 atm)'), '— (25 atm)');
  assert.equal(formatTempC('1538'), '1538°C');
  assert.equal(formatTempC('-38.8'), '-38.8°C');
  assert.equal(formatTempC('~3550†'), '~3550†°C');
});

test('density sorting normalizes gases (g/L) to g/cm³ accurately', () => {
  const sortedAsc = sortElements(ELEMENTS, 'density', 'asc');
  const sortedDesc = sortElements(ELEMENTS, 'density', 'desc');

  // Lightest element by true density is Hydrogen (0.0899 g/L = 0.0000899 g/cm³)
  assert.equal(sortedAsc[0].symbol, 'H');
  // Radon gas (9.73 g/L = 0.00973 g/cm³) MUST sort lighter than Lithium solid (0.534 g/cm³)
  const rnIdx = sortedAsc.findIndex((e) => e.symbol === 'Rn');
  const liIdx = sortedAsc.findIndex((e) => e.symbol === 'Li');
  assert.ok(rnIdx !== -1 && liIdx !== -1 && rnIdx < liIdx, `Expected Rn (${rnIdx}) < Li (${liIdx})`);

  // Densest confirmed solid (or predicted superheavy) beats all gases
  assert.equal(sortedDesc[0].densityUnit, 'g/cm³');
  assert.equal(getElementSortValue(ELEMENT_BY_SYMBOL.get('Rn')!, 'density'), 9.73 / 1000);
  assert.equal(getElementSortValue(ELEMENT_BY_SYMBOL.get('Fe')!, 'density'), 7.874);
});

test('full 118-element grid uniqueness, state25 physics consistency, and appendix referential integrity', () => {
  // Unique sequential Z=1..118, unique symbols, unique grid cells
  const seenSymbols = new Set<string>();
  const seenCells = new Set<string>();
  for (let i = 0; i < 118; i++) {
    const el = ELEMENTS[i];
    assert.equal(el.z, i + 1, `Expected Z=${i + 1} at index ${i}`);
    assert.ok(!seenSymbols.has(el.symbol), `Duplicate symbol: ${el.symbol}`);
    seenSymbols.add(el.symbol);

    const cellKey = `${el.row}:${el.col}`;
    assert.ok(!seenCells.has(cellKey), `Grid collision at ${cellKey} for ${el.symbol}`);
    seenCells.add(cellKey);

    assert.ok(el.iupac.length > 0 && el.vnName.length > 0, `Empty name for ${el.symbol}`);
    assert.ok(el.massNum !== null && el.massNum > 0, `Invalid mass for ${el.symbol}`);

    // Known non-unknown states at 25°C must agree with mpNum/bpNum
    if (el.state25 !== '?' && el.mpNum !== null && el.bpNum !== null && el.bpNum > el.mpNum) {
      const predicted = 25 < el.mpNum ? 'r' : 25 < el.bpNum ? 'l' : 'k';
      assert.equal(
        el.state25,
        predicted,
        `state25 mismatch for ${el.symbol}: recorded=${el.state25}, predicted=${predicted} (mp=${el.mpNum}, bp=${el.bpNum})`,
      );
    }
  }

  // Appendix cross-references must all point to valid elements
  for (const metal of ACTIVITY_SERIES) {
    const el = ELEMENT_BY_Z.get(metal.z);
    assert.ok(el && el.symbol === metal.symbol, `Bad ACTIVITY_SERIES ref: ${metal.symbol}/${metal.z}`);
  }
  for (const cat of SOLUBILITY_CATIONS) {
    const el = ELEMENT_BY_Z.get(cat.z);
    assert.ok(el && el.symbol === cat.symbol, `Bad SOLUBILITY_CATIONS ref: ${cat.label}/${cat.z}`);
  }
  for (const row of SOLUBILITY_ROWS) {
    assert.equal(
      row.values.length,
      SOLUBILITY_CATIONS.length,
      `Solubility row ${row.anion} length mismatch`,
    );
  }
  for (const spec of SOLUBILITY_SPECIAL_REACTIONS) {
    const [anion, cation] = spec.key.split('|');
    assert.ok(
      SOLUBILITY_ROWS.some((r) => r.anion === anion),
      `Special reaction references missing anion: ${anion}`,
    );
    assert.ok(
      SOLUBILITY_CATIONS.some((c) => c.label === cation),
      `Special reaction references missing cation: ${cation}`,
    );
  }
  for (const note of GOLDEN_NOTES) {
    for (const ref of note.elements) {
      const el = ELEMENT_BY_Z.get(ref.z);
      assert.ok(el && el.symbol === ref.symbol, `Bad GOLDEN_NOTES ref: ${ref.symbol}/${ref.z}`);
    }
  }
  assert.ok(ION_ITEMS.length >= 25);
  assert.equal(MATERIAL_PALETTES.length, 8);
});

test('temperature unit conversions (°C / °F / K) and formatting are accurate and safe', () => {
  assert.equal(convertTempFromC(0, 'F'), 32);
  assert.equal(convertTempFromC(100, 'F'), 212);
  assert.equal(convertTempFromC(25, 'F'), 77);
  assert.equal(convertTempFromC(0, 'K'), 273.15);
  assert.equal(convertTempFromC(-273.15, 'K'), 0);

  assert.equal(Math.round(convertTempToC(77, 'F')), 25);
  assert.equal(Math.round(convertTempToC(298.15, 'K')), 25);
  assert.equal(clampTempC(-500), -273);
  assert.equal(clampTempC(9999), 6000);
  assert.equal(clampTempC(Number.NaN), 25);

  assert.equal(formatTempValue(25, 'C'), '25°C');
  assert.equal(formatTempValue(25, 'F'), '77°F');
  assert.equal(formatTempValue(25, 'K'), '298 K');
  assert.equal(formatTempValue(-273, 'K'), '0 K');

  assert.equal(formatSecondaryTemps(25, 'C'), '77°F · 298 K');
  assert.equal(formatSecondaryTemps(25, 'F'), '25°C · 298 K');
  assert.equal(formatSecondaryTemps(25, 'K'), '25°C · 77°F');

  assert.equal(formatTempRawInUnit('— (25 atm)', 'F'), '— (25 atm)');
  assert.equal(formatTempRawInUnit('817 (37 atm)', 'K'), '1090 K (37 atm)');
  assert.equal(formatTempRawInUnit('100', 'F'), '212°F');
  assert.equal(formatTempRawInUnit('~3550†', 'K'), '~3823 K†');
});

test('logarithmic pressure slider mapping and ĐKC / ĐKTC presets work precisely', () => {
  assert.equal(pressureToSliderPos(0.01), 0);
  assert.equal(pressureToSliderPos(0.1), 250);
  assert.equal(pressureToSliderPos(1), 500);
  assert.equal(pressureToSliderPos(10), 750);
  assert.equal(pressureToSliderPos(100), 1000);

  assert.equal(sliderPosToPressure(0), 0.01);
  assert.equal(sliderPosToPressure(250), 0.1);
  assert.equal(sliderPosToPressure(500), 1);
  assert.equal(sliderPosToPressure(750), 10);
  assert.equal(sliderPosToPressure(1000), 100);

  assert.equal(clampPressureAtm(0.0001), 0.01);
  assert.equal(clampPressureAtm(999), 100);
  assert.equal(formatPressureAtm(ONE_BAR_IN_ATM), '0.9869');

  const dkc = CURRICULUM_CONDITIONS.find((c) => c.id === 'dkc')!;
  const dktc = CURRICULUM_CONDITIONS.find((c) => c.id === 'dktc')!;
  assert.equal(dkc.tempC, 25);
  assert.equal(dktc.tempC, 0);
  assert.equal(isMatchingCurriculumCondition(25, ONE_BAR_IN_ATM), 'dkc');
  assert.equal(isMatchingCurriculumCondition(0, 1), 'dktc');
  assert.equal(isMatchingCurriculumCondition(25, 1), null);

  // At ĐKC (25°C, 1 bar ≈ 0.9869 atm), every known element matches standard 25°C table state
  for (const el of ELEMENTS) {
    if (el.state25 !== '?') {
      assert.equal(
        getStateAtCondition(el, 25, ONE_BAR_IN_ATM),
        el.state25,
        `Unexpected phase flip at ĐKC (1 bar, 25°C) for ${el.symbol}`,
      );
    }
  }
});

test('Clausius–Clapeyron boiling estimate and He/As pressure milestones behave physically', () => {
  const hg = ELEMENT_BY_SYMBOL.get('Hg')!;
  const br = ELEMENT_BY_SYMBOL.get('Br')!;
  const he = ELEMENT_BY_SYMBOL.get('He')!;
  const as = ELEMENT_BY_SYMBOL.get('As')!;

  const bpVac = estimateBoilingPointC(hg.bpNum!, 0.01);
  const bpLow = estimateBoilingPointC(hg.bpNum!, 0.1);
  const bpStd = estimateBoilingPointC(hg.bpNum!, 1);
  const bpHigh = estimateBoilingPointC(hg.bpNum!, 10);
  const bpUltra = estimateBoilingPointC(hg.bpNum!, 100);

  assert.ok(bpVac < bpLow && bpLow < bpStd && bpStd < bpHigh && bpHigh < bpUltra);
  assert.equal(bpStd, hg.bpNum);

  // At 0.01 atm, Br boils well below its mp (-7.2°C) so it sublimates directly from solid to gas
  assert.equal(getStateAtCondition(br, -50, 0.01), 'r');
  assert.equal(getStateAtCondition(br, 0, 0.01), 'k');

  // Helium solidifies near 0 K only at >= 25 atm
  assert.equal(getStateAtCondition(he, -273, 1), 'l');
  assert.equal(getStateAtCondition(he, -273, 25), 'r');

  // Arsenic sublimes at 1 atm but melts and has a liquid phase at >= 37 atm
  assert.equal(getStateAtCondition(as, 900, 1), 'k');
  assert.equal(getStateAtCondition(as, 900, 37), 'l');
  assert.equal(getStateAtCondition(as, 700, 37), 'r');
});

test('PRESSURE_PRESETS provides English tooltips without Vietnamese diacritics', () => {
  const vnRe = /[ăâđêôơưĂÂĐÊÔƠƯáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/;
  assert.ok(PRESSURE_PRESETS.length >= 4);
  for (const preset of PRESSURE_PRESETS) {
    assert.ok(preset.titleEn.trim().length > 0, `Missing titleEn for pressure preset ${preset.label}`);
    assert.ok(!vnRe.test(preset.titleEn), `Vietnamese leaked in titleEn: ${preset.titleEn}`);
  }
});

test('pressure slider positions 0..1000 round-trip monotonically without trapping at 0.90–0.95 atm', () => {
  let prevPressure = 0;
  for (let pos = 0; pos <= 1000; pos++) {
    const p = sliderPosToPressure(pos);
    assert.ok(p > prevPressure, `Expected sliderPosToPressure(${pos})=${p} > ${prevPressure}`);
    const back = pressureToSliderPos(p);
    assert.equal(back, pos, `Round-trip failed at pos=${pos} (p=${p}, back=${back})`);
    prevPressure = p;
  }

  // Verify nudgePressureAtm moves past 0.90 <-> 0.95 <-> 1.00 <-> 100 cleanly
  assert.equal(nudgePressureAtm(0.9, 1, false), 0.95);
  assert.equal(nudgePressureAtm(0.95, 1, false), 1);
  assert.equal(nudgePressureAtm(1, 1, false), 1.5);
  assert.equal(nudgePressureAtm(1, -1, false), 0.95);
  assert.equal(nudgePressureAtm(0.9, -1, false), 0.85);
  assert.equal(nudgePressureAtm(0.95, 1, true), 1.45);
  assert.equal(nudgePressureAtm(1, 1, true), 6);
  assert.equal(nudgePressureAtm(10, -1, false), 9.5);
  assert.equal(nudgePressureAtm(0.1, -1, false), 0.09);
});



