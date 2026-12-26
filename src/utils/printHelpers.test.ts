import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS } from '../data/elements';
import {
  getPrintConfigParts,
  getPrintEmphasisTokens,
  getPrintGridCol,
  getPrintGridRow,
  localizePredictedText,
  MASTER_PAGE_CHUNKS,
} from './printHelpers';

test('MASTER_PAGE_CHUNKS partitions all 118 elements contiguously with no gaps', () => {
  let covered = 0;
  let expectedStart = 0;
  for (const [start, end] of MASTER_PAGE_CHUNKS) {
    assert.equal(start, expectedStart);
    assert.ok(end > start);
    covered += end - start;
    expectedStart = end;
  }
  assert.equal(covered, 118);
  assert.equal(ELEMENTS.length, 118);
  assert.equal(ELEMENTS[MASTER_PAGE_CHUNKS[0][0]].z, 1);
  assert.equal(ELEMENTS[MASTER_PAGE_CHUNKS[4][1] - 1].z, 118);
});

test('getPrintGridCol and getPrintGridRow place main table and f-block rows properly', () => {
  // H: row 1, col 1 -> gridRow 2, gridCol 2
  assert.equal(getPrintGridCol(1), 2);
  assert.equal(getPrintGridRow(1), 2);
  // Og: row 7, col 18 -> gridRow 8, gridCol 19
  assert.equal(getPrintGridCol(18), 19);
  assert.equal(getPrintGridRow(7), 8);
  // La: row 8 -> gridRow 10 (skipping spacer row 9)
  assert.equal(getPrintGridRow(8), 10);
  // Ac: row 9 -> gridRow 11
  assert.equal(getPrintGridRow(9), 11);
});

test('getPrintEmphasisTokens marks primary valences bold and localizes predicted strings', () => {
  const feTokens = getPrintEmphasisTokens('II*, III*', 'vi');
  assert.deepEqual(
    feTokens.filter((tok) => tok.bold).map((tok) => tok.text),
    ['II', 'III'],
  );

  const predictedEn = localizePredictedText('(dự đoán +1, +3)', 'en');
  assert.equal(predictedEn, '(predicted +1, +3)');
});

test('getPrintConfigParts formats compact configs and preserves exception markers', () => {
  const crCompact = getPrintConfigParts('[Ar] 3d5 4s1‡', true);
  assert.equal(crCompact.some((p) => p.isExc), true);
  assert.equal(crCompact.some((p) => p.text.includes(' ')), false);
});
