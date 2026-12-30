import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  extractFirstCasNumber,
  findContentBoundingBox,
  formatFormulaSubscripts,
  formatScientificUnits,
  getCpkStyle,
  isSafeHttpsUrl,
  localizePhysicalPhrase,
  mergeCompoundHistory,
  normalizeCompoundQuery,
  parseExperimentalFromPugView,
  parsePubChem3DConformer,
  projectMolecule3D,
  reinforceThinStrokes,
  resolveLocalAlias,
  rotatePoint3D,
} from './compoundHelpers.ts';

describe('compoundHelpers', () => {
  it('normalizes Unicode subscripts and whitespace in queries', () => {
    assert.equal(normalizeCompoundQuery('  H₂SO₄  '), 'H2SO4');
    assert.equal(normalizeCompoundQuery('  Ethyl   cyanoacetate '), 'Ethyl cyanoacetate');
  });

  it('resolves common Vietnamese names and formulas to English PubChem names', () => {
    assert.equal(resolveLocalAlias('axit sunfuric'), 'sulfuric acid');
    assert.equal(resolveLocalAlias('Rượu etylic'), 'ethanol');
    assert.equal(resolveLocalAlias('H₂SO₄'), 'sulfuric acid');
    assert.equal(resolveLocalAlias('đường mía'), 'sucrose');
    assert.equal(resolveLocalAlias('ethyl cyanoacetate'), null);
  });

  it('formats chemical formula subscripts cleanly', () => {
    assert.equal(formatFormulaSubscripts('C5H7NO2'), 'C₅H₇NO₂');
    assert.equal(formatFormulaSubscripts('CuSO4·5H2O'), 'CuSO₄·5H₂O');
    assert.equal(formatFormulaSubscripts('Ca(OH)2'), 'Ca(OH)₂');
  });

  it('formats PubChem scientific units and exponents cleanly', () => {
    assert.equal(formatScientificUnits('1.0654 g/cu cm at 20 °C'), '1.0654 g/cm³ at 20 °C');
    assert.equal(formatScientificUnits('In water, 2.0X10+4 mg/L at 25 °C'), 'In water, 2.0 × 10⁴ mg/L at 25 °C');
    assert.equal(formatScientificUnits('1.2x10-3 mol/L'), '1.2 × 10⁻³ mol/L');
  });

  it('localizes common PubChem physical phrases for VI while keeping EN intact', () => {
    assert.equal(
      localizePhysicalPhrase('In water, 2.0 × 10⁴ mg/L at 25 °C', 'vi'),
      'Trong nước, 2.0 × 10⁴ mg/L ở 25 °C',
    );
    assert.equal(
      localizePhysicalPhrase('1.0654 g/cm³ at 20 °C', 'vi'),
      '1.0654 g/cm³ ở 20 °C',
    );
    assert.equal(
      localizePhysicalPhrase('Slightly soluble in water', 'vi'),
      'Ít tan trong nước',
    );
    assert.equal(
      localizePhysicalPhrase('Practically insoluble in water', 'vi'),
      'Hầu như không tan trong nước',
    );
    assert.equal(
      localizePhysicalPhrase('Colorless liquid', 'vi'),
      'Chất lỏng không màu',
    );
    assert.equal(localizePhysicalPhrase('Warning', 'vi'), 'Cảnh báo');
    assert.equal(localizePhysicalPhrase('Danger', 'vi'), 'Nguy hiểm');
    assert.equal(
      localizePhysicalPhrase('1.23 at 64 deg F (NTP, 1992) - denser than water; will sink', 'vi'),
      '1.23 ở 64 °F (NTP, 1992) - nặng hơn nước; sẽ chìm',
    );
    assert.equal(
      localizePhysicalPhrase('0.79 at 68 deg F - less dense than water; will float', 'vi'),
      '0.79 ở 68 °F - nhẹ hơn nước; sẽ nổi',
    );
    assert.equal(
      localizePhysicalPhrase('In water, 2.0 × 10⁴ mg/L at 25 °C', 'en'),
      'In water, 2.0 × 10⁴ mg/L at 25 °C',
    );
    assert.equal(localizePhysicalPhrase(undefined, 'vi'), undefined);
  });

  it('finds tight bounding box around non-background pixels with safe padding', () => {
    const w = 100;
    const h = 100;
    const buf = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < buf.length; i += 4) {
      buf[i] = 245;
      buf[i + 1] = 245;
      buf[i + 2] = 245;
      buf[i + 3] = 255;
    }
    assert.equal(findContentBoundingBox(buf, w, h), null);

    // Draw dark stroke from (20, 40) to (79, 59)
    for (let y = 40; y < 60; y++) {
      for (let x = 20; x < 80; x++) {
        const idx = (y * w + x) * 4;
        buf[idx] = 20;
        buf[idx + 1] = 20;
        buf[idx + 2] = 20;
        buf[idx + 3] = 255;
      }
    }
    const bounds = findContentBoundingBox(buf, w, h, 14, 0.1);
    assert.ok(bounds);
    assert.equal(bounds.x, 12);
    assert.equal(bounds.y, 32);
    assert.equal(bounds.width, 76);
    assert.equal(bounds.height, 36);
  });

  it('validates safe https URLs and host allowlists', () => {
    assert.equal(isSafeHttpsUrl('https://pubchem.ncbi.nlm.nih.gov/compound/7749', ['ncbi.nlm.nih.gov']), true);
    assert.equal(isSafeHttpsUrl('http://pubchem.ncbi.nlm.nih.gov/compound/7749', ['ncbi.nlm.nih.gov']), false);
    assert.equal(isSafeHttpsUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpsUrl('data:text/html,<script>'), false);
    assert.equal(isSafeHttpsUrl('https://evil.example/foo', ['wikipedia.org']), false);
  });

  it('extracts CAS and experimental properties from PubChem PUG View payload', () => {
    const sample = {
      Record: {
        Section: [
          {
            TOCHeading: 'Names and Identifiers',
            Section: [
              {
                TOCHeading: 'CAS',
                Information: [{ Value: { StringWithMarkup: [{ String: '105-56-6' }] } }],
              },
            ],
          },
          {
            TOCHeading: 'Chemical and Physical Properties',
            Section: [
              {
                TOCHeading: 'Boiling Point',
                Information: [{ Value: { StringWithMarkup: [{ String: '209 °C' }] } }],
              },
              {
                TOCHeading: 'Melting Point',
                Information: [{ Value: { StringWithMarkup: [{ String: '-22 °C' }] } }],
              },
              {
                TOCHeading: 'Density',
                Information: [{ Value: { StringWithMarkup: [{ String: '1.06 g/cm³ at 25 °C' }] } }],
              },
            ],
          },
          {
            TOCHeading: 'Use and Manufacturing',
            Section: [
              {
                TOCHeading: 'Uses',
                Information: [
                  {
                    Value: {
                      StringWithMarkup: [
                        { String: 'Used as an intermediate in organic synthesis and pharmaceuticals.' },
                      ],
                    },
                  },
                ],
              },
            ],
          },
          {
            TOCHeading: 'Safety and Hazards',
            Section: [
              {
                TOCHeading: 'Signal',
                Information: [{ Value: { StringWithMarkup: [{ String: 'Warning' }] } }],
              },
              {
                TOCHeading: 'GHS Hazard Statements',
                Information: [
                  { Value: { StringWithMarkup: [{ String: 'H302: Harmful if swallowed' }] } },
                  { Value: { StringWithMarkup: [{ String: 'H319: Causes serious eye irritation' }] } },
                ],
              },
            ],
          },
        ],
      },
    };
    const exp = parseExperimentalFromPugView(sample);
    assert.equal(exp.cas, '105-56-6');
    assert.equal(exp.boilingPoint, '209 °C');
    assert.equal(exp.meltingPoint, '-22 °C');
    assert.equal(exp.density, '1.06 g/cm³ at 25 °C');
    assert.equal(exp.ghsSignalWord, 'Warning');
    assert.equal(exp.ghsHazards.length, 2);
    assert.deepEqual(exp.uses, [
      'Used as an intermediate in organic synthesis and pharmaceuticals.',
    ]);
    assert.equal(extractFirstCasNumber(['CAS RN: 105-56-6 (verified)']), '105-56-6');
  });

  it('parses PubChem 3D conformer, centers coordinates, and projects smoothly', () => {
    const mock3d = {
      PC_Compounds: [
        {
          atoms: { aid: [1, 2, 3], element: [8, 1, 1] },
          bonds: { aid1: [1, 1], aid2: [2, 3], order: [1, 1] },
          coords: [
            {
              conformers: [
                {
                  x: [1.0, 1.8, 0.2],
                  y: [0.0, 0.6, 0.6],
                  z: [0.0, 0.0, 0.0],
                },
              ],
            },
          ],
        },
      ],
    };
    const mol = parsePubChem3DConformer(mock3d);
    assert.ok(mol);
    assert.equal(mol.atoms.length, 3);
    assert.equal(mol.bonds.length, 2);
    assert.equal(getCpkStyle(8).symbol, 'O');
    assert.ok(Math.abs(mol.atoms[0].x) < 1e-6);

    const rot = rotatePoint3D(1, 0, 0, 0, Math.PI / 2);
    assert.ok(Math.abs(rot.rx) < 1e-6);
    assert.ok(Math.abs(rot.rz + 1) < 1e-6);

    const projected = projectMolecule3D(mol, 300, 240, 0.3, 0.4);
    assert.equal(projected.size, 3);
    const p1 = projected.get(1);
    assert.ok(p1 && Number.isFinite(p1.sx) && Number.isFinite(p1.sy));
  });

  it('deduplicates and caps recent compound history at 10 items', () => {
    let list = mergeCompoundHistory([], { cid: 1, title: 'Water', formula: 'H2O', query: 'water' }, 10);
    for (let i = 2; i <= 12; i++) {
      list = mergeCompoundHistory(list, { cid: i, title: `Comp ${i}`, formula: `C${i}`, query: `c${i}` }, i * 10);
    }
    assert.equal(list.length, 10);
    assert.equal(list[0].cid, 12);
    list = mergeCompoundHistory(list, { cid: 5, title: 'Comp 5', formula: 'C5', query: 'c5' }, 999);
    assert.equal(list.length, 10);
    assert.equal(list[0].cid, 5);
    assert.equal(list.filter((x) => x.cid === 5).length, 1);
  });

  it('reinforces thin strokes while leaving distant white pixels and CPK hues intact', () => {
    const w = 5;
    const h = 5;
    const buf = new Uint8ClampedArray(w * h * 4).fill(255);
    // Single red oxygen pixel at center (2,2)
    const center = (2 * w + 2) * 4;
    buf[center] = 220;
    buf[center + 1] = 20;
    buf[center + 2] = 20;
    const out = reinforceThinStrokes(buf, w, h, 0.65);
    // Neighbor (1,2) picks up red hue instead of turning gray
    const left = (2 * w + 1) * 4;
    assert.ok(out[left] > out[left + 1] + 100);
    assert.ok(out[left + 1] < 160);
    // Distant corner (0,0) remains pure white
    assert.equal(out[0], 255);
    assert.equal(out[1], 255);
    assert.equal(out[2], 255);
  });
});
