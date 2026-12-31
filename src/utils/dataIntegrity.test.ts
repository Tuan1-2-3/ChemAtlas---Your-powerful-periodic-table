import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACTIVITY_SERIES,
  CATEGORIES,
  ION_ITEMS,
  SOLUBILITY_CATIONS,
  SOLUBILITY_ROWS,
} from '../data/appendix.ts';
import { ELEMENT_BY_SYMBOL, ELEMENT_BY_Z, ELEMENTS } from '../data/elements.ts';
import { CHEMISTRY_FORMULAS } from '../data/formulas.ts';
import { MATERIAL_PALETTES } from '../data/palettes.ts';

describe('static dataset integrity', () => {
  it('contains all 118 contiguous elements with unique symbols, valid masses, and zero grid collisions', () => {
    assert.equal(ELEMENTS.length, 118);
    assert.equal(ELEMENT_BY_Z.size, 118);
    assert.equal(ELEMENT_BY_SYMBOL.size, 118);

    const gridPositions = new Set<string>();
    const categoryKeys = new Set(CATEGORIES.map((c) => c.key));

    for (let i = 0; i < 118; i++) {
      const el = ELEMENTS[i];
      assert.equal(el.z, i + 1, `Expected Z=${i + 1}`);
      assert.ok(el.symbol.trim().length > 0);
      assert.ok(el.iupac.trim().length > 0);
      assert.ok(el.vnName.trim().length > 0);
      assert.ok(el.eConfig.trim().length > 0);
      assert.ok(el.shells.length >= 1 && el.shells.reduce((a, b) => a + b, 0) === el.z);
      assert.ok(el.massNum !== null && Number.isFinite(el.massNum) && el.massNum > 0);
      assert.ok(categoryKeys.has(el.category), `Unknown category ${el.category} for Z=${el.z}`);

      const posKey = `${el.row}:${el.col}`;
      assert.ok(!gridPositions.has(posKey), `Grid collision at ${posKey} for ${el.symbol}`);
      gridPositions.add(posKey);
    }
  });

  it('maintains valid solubility table dimensions and non-empty appendix records', () => {
    assert.ok(ACTIVITY_SERIES.length >= 15);
    assert.ok(ION_ITEMS.length >= 15);
    assert.ok(SOLUBILITY_CATIONS.length >= 10);
    assert.ok(SOLUBILITY_ROWS.length >= 8);
    for (const row of SOLUBILITY_ROWS) {
      assert.equal(
        row.values.length,
        SOLUBILITY_CATIONS.length,
        `Solubility row ${row.anion} length mismatch`,
      );
    }
  });

  it('contains well-formed chemistry formulas with LaTeX and plain equations', () => {
    assert.ok(CHEMISTRY_FORMULAS.length >= 30);
    const ids = new Set<string>();
    for (const f of CHEMISTRY_FORMULAS) {
      assert.ok(!ids.has(f.id), `Duplicate formula id ${f.id}`);
      ids.add(f.id);
      assert.ok(f.title.trim().length > 0);
      assert.ok(f.latex.trim().length > 0);
      assert.ok(f.equation.trim().length > 0);
    }
  });

  it('guarantees every Material You palette has distinct two-tone swatches in both Light and Dark modes', () => {
    assert.equal(MATERIAL_PALETTES.length, 8);
    for (const p of MATERIAL_PALETTES) {
      assert.notEqual(
        p.swatchLight.toLowerCase(),
        p.swatchSecondary.toLowerCase(),
        `Light swatch collision on palette ${p.id}`,
      );
      assert.notEqual(
        p.swatchDark.toLowerCase(),
        p.swatchSecondary.toLowerCase(),
        `Dark swatch collision on palette ${p.id} (must remain visibly two-tone)`,
      );
    }
  });
});
