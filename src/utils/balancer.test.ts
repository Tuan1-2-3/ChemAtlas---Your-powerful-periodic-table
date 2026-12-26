import test from 'node:test';
import assert from 'node:assert/strict';
import {
  autoSubscriptInput,
  balanceEquation,
  EQUATION_PRESETS,
  formatEquationDisplay,
  gcdBig,
} from './balancer.ts';

function assertBalancedAndMinimal(result: ReturnType<typeof balanceEquation>) {
  assert.equal(result.ok, true, result.ok ? '' : result.error);
  if (!result.ok) return;

  // Every element must conserve atoms across both sides
  for (const row of result.elements) {
    assert.equal(row.balanced, true, `Element ${row.symbol} not balanced`);
    assert.equal(row.leftTotal, row.rightTotal);
  }

  // If ionic, charge must conserve across both sides
  if (result.charge) {
    assert.equal(result.charge.balanced, true, 'Charge not balanced');
    assert.equal(result.charge.leftTotal, result.charge.rightTotal);
  }

  // Coefficients must all be positive integers with GCD = 1
  const allCoeffs = [
    ...result.reactants.map((r) => r.coefficient),
    ...result.products.map((p) => p.coefficient),
  ];
  assert.ok(allCoeffs.every((c) => Number.isInteger(c) && c > 0));
  const g = allCoeffs.reduce((acc, c) => gcdBig(acc, BigInt(c)), 0n);
  assert.equal(g, 1n, `Coefficients are not minimal: ${allCoeffs.join(', ')}`);
}

test('balances all preset equations accurately', () => {
  for (const preset of EQUATION_PRESETS) {
    const res = balanceEquation(preset.equation);
    assertBalancedAndMinimal(res);
  }
});

test('balances Fe + O2 -> Fe3O4 with coefficients 3, 2 -> 1', () => {
  const res = balanceEquation('Fe + O2 -> Fe3O4');
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.deepEqual(
    res.reactants.map((r) => r.coefficient),
    [3, 2],
  );
  assert.deepEqual(
    res.products.map((p) => p.coefficient),
    [1],
  );
  assert.equal(res.unicodeEquation, '3Fe + 2O₂ → Fe₃O₄');
});

test('balances classic redox Cu + HNO3 -> Cu(NO3)2 + NO + H2O', () => {
  const res = balanceEquation('Cu + HNO3 -> Cu(NO3)2 + NO + H2O');
  assertBalancedAndMinimal(res);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.deepEqual(
    [...res.reactants.map((r) => r.coefficient), ...res.products.map((p) => p.coefficient)],
    [3, 8, 3, 2, 4],
  );
});

test('balances nested complex salt K4[Fe(CN)6] + KMnO4 + H2SO4', () => {
  const res = balanceEquation(
    'K4[Fe(CN)6] + KMnO4 + H2SO4 -> K3[Fe(CN)6] + MnSO4 + K2SO4 + H2O',
  );
  assertBalancedAndMinimal(res);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.deepEqual(
    [...res.reactants.map((r) => r.coefficient), ...res.products.map((p) => p.coefficient)],
    [5, 1, 4, 5, 1, 3, 4],
  );
});

test('balances ionic redox Cr2O7^2- + Fe^2+ + H+ with charge conservation', () => {
  const res = balanceEquation('Cr2O7^2- + Fe^2+ + H^+ -> Cr^3+ + Fe^3+ + H2O');
  assertBalancedAndMinimal(res);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.isIonic, true);
  assert.ok(res.charge);
  assert.equal(res.charge.leftTotal, 24);
  assert.equal(res.charge.rightTotal, 24);
  assert.deepEqual(
    [...res.reactants.map((r) => r.coefficient), ...res.products.map((p) => p.coefficient)],
    [1, 6, 14, 2, 6, 7],
  );
});

test('accepts Unicode subscripts/superscripts and reversible arrows', () => {
  const res = balanceEquation('Fe²⁺ + MnO₄⁻ + H⁺ ⇌ Fe³⁺ + Mn²⁺ + H₂O');
  assertBalancedAndMinimal(res);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.isReversible, true);
  assert.deepEqual(
    [...res.reactants.map((r) => r.coefficient), ...res.products.map((p) => p.coefficient)],
    [5, 1, 8, 5, 1, 4],
  );
});

test('balances hydrate equations with middle dot notation', () => {
  const res = balanceEquation('CuSO4·5H2O -> CuSO4 + H2O');
  assertBalancedAndMinimal(res);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.deepEqual(
    [...res.reactants.map((r) => r.coefficient), ...res.products.map((p) => p.coefficient)],
    [1, 1, 5],
  );
});

test('balances half-reaction with free electrons e^-', () => {
  const res = balanceEquation('Fe^3+ + e^- -> Fe^2+');
  assertBalancedAndMinimal(res);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.charge?.leftTotal, 2);
  assert.equal(res.charge?.rightTotal, 2);
});

test('reports helpful Vietnamese errors for invalid equations', () => {
  const unknownEl = balanceEquation('Xx + O2 -> XxO');
  assert.equal(unknownEl.ok, false);
  if (!unknownEl.ok) assert.match(unknownEl.error, /Xx/);

  const missingRight = balanceEquation('Fe + O2 -> FeO + H2O');
  assert.equal(missingRight.ok, false);
  if (!missingRight.ok) assert.match(missingRight.error, /H/);

  const noArrow = balanceEquation('Fe + O2');
  assert.equal(noArrow.ok, false);
});

test('autoSubscriptInput lowers formula indices 1-to-1 without affecting coefficients or charges', () => {
  const cases: Array<[string, string]> = [
    ['Cu + HNO3 -> Cu(NO3)2 + NO + H2O', 'Cu + HNO₃ -> Cu(NO₃)₂ + NO + H₂O'],
    ['2Fe + 3Cl2 -> 2FeCl3', '2Fe + 3Cl₂ -> 2FeCl₃'],
    ['K4[Fe(CN)6] + H2SO4', 'K₄[Fe(CN)₆] + H₂SO₄'],
    ['CuSO4·5H2O -> CuSO4 + 5H2O', 'CuSO₄·5H₂O -> CuSO₄ + 5H₂O'],
    ['C12H22O11', 'C₁₂H₂₂O₁₁'],
    ['Cr2O7^2- + Fe^2+ + H^+ -> Cr^3+ + Fe^3+ + H2O', 'Cr₂O₇^2- + Fe^2+ + H^+ -> Cr^3+ + Fe^3+ + H₂O'],
    ['Fe2+ + MnO4- + 8H+ -> Fe3+ + Mn2+ + 4H2O', 'Fe2+ + MnO₄- + 8H+ -> Fe3+ + Mn2+ + 4H₂O'],
    ['Cu2+ + 2e- -> Cu', 'Cu2+ + 2e- -> Cu'],
    ['2O', '2O'], // deleting leading H from H2O drops subscript back to normal digit
    ['₂O', '2O'],
  ];

  for (const [input, expected] of cases) {
    const out = autoSubscriptInput(input);
    assert.equal(out, expected, `Input: ${input}`);
    assert.equal(out.length, input.length, `Length must match for caret stability: ${input}`);
    assert.equal(autoSubscriptInput(out), expected, `Must be idempotent: ${out}`);
  }
});

test('formatEquationDisplay formats presets nicely and stays round-trip balanceable', () => {
  assert.equal(
    formatEquationDisplay('Cr2O7^2- + Fe^2+ + H^+ -> Cr^3+ + Fe^3+ + H2O'),
    'Cr₂O₇²⁻ + Fe²⁺ + H⁺ → Cr³⁺ + Fe³⁺ + H₂O',
  );
  assert.equal(
    formatEquationDisplay('Cu + HNO3 -> Cu(NO3)2 + NO + H2O'),
    'Cu + HNO₃ → Cu(NO₃)₂ + NO + H₂O',
  );
  for (const preset of EQUATION_PRESETS) {
    const display = formatEquationDisplay(preset.equation);
    assertBalancedAndMinimal(balanceEquation(display));
  }
});

test('balanceEquation supports English errors, ionic charge row, and steps with zero Vietnamese leaks', () => {
  const vnRe = /[ăâđêôơưĂÂĐÊÔƠƯáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/;

  const ionicEn = balanceEquation('Cr2O7^2- + Fe^2+ + H^+ -> Cr^3+ + Fe^3+ + H2O', 'en');
  assert.equal(ionicEn.ok, true);
  if (ionicEn.ok) {
    assert.equal(ionicEn.charge?.balanced, true);
    assert.ok(ionicEn.steps.some((s) => (s.lines ?? []).some((l) => l.includes('Charge'))));
    assert.ok(ionicEn.steps.length > 0);
    for (const s of ionicEn.steps) {
      assert.ok(!vnRe.test(s.title), `Vietnamese leaked in step title: ${s.title}`);
      assert.ok(!vnRe.test(s.detail), `Vietnamese leaked in step detail: ${s.detail}`);
      for (const l of s.lines ?? []) {
        assert.ok(!vnRe.test(l), `Vietnamese leaked in step line: ${l}`);
      }
    }
  }

  for (const bad of ['', 'Fe + O2', 'Xx + O2 -> XxO', 'Fe + O2 -> FeO + H2O']) {
    const res = balanceEquation(bad, 'en');
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.ok(!vnRe.test(res.error), `Vietnamese leaked in EN error: ${res.error}`);
      assert.ok(!res.hint || !vnRe.test(res.hint), `Vietnamese leaked in EN hint: ${res.hint}`);
    }
  }
});

