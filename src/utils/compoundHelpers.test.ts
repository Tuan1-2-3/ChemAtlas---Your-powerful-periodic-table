import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clampMoleculeZoom,
  computeClippedBondSegment,
  computePinchZoom,
  extractFirstCasNumber,
  favoriteToOfflineRecord,
  findContentBoundingBox,
  formatFormulaSubscripts,
  formatScientificUnits,
  getCpkStyle,
  isCompoundFavorited,
  isSafeHttpsUrl,
  localizePhysicalPhrase,
  MAX_FAVORITE_ITEMS,
  mergeCompoundHistory,
  MOLECULE_ZOOM_MAX,
  MOLECULE_ZOOM_MIN,
  normalizeCompoundQuery,
  parseExperimentalFromPugView,
  parsePubChem3DConformer,
  projectMolecule3D,
  reinforceThinStrokes,
  resolveLocalAlias,
  rotatePoint3D,
  searchLocalCompounds,
  toggleCompoundFavorite,
  type CompoundRecord,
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

  it('parses PubChem 3D conformer, centers coordinates, and scales cleanly with zoom', () => {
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
    const oxygen = getCpkStyle(8);
    assert.equal(oxygen.symbol, 'O');
    assert.ok(oxygen.vdwRadius > oxygen.radius);
    assert.ok(Math.abs(mol.atoms[0].x) < 1e-6);

    const rot = rotatePoint3D(1, 0, 0, 0, Math.PI / 2);
    assert.ok(Math.abs(rot.rx) < 1e-6);
    assert.ok(Math.abs(rot.rz + 1) < 1e-6);

    const proj1x = projectMolecule3D(mol, 300, 240, 0.3, 0.4, 1);
    const proj2x = projectMolecule3D(mol, 300, 240, 0.3, 0.4, 2);
    assert.equal(proj1x.size, 3);
    const p2At1x = proj1x.get(2)!;
    const p2At2x = proj2x.get(2)!;
    assert.ok(Math.hypot(p2At2x.sx - 150, p2At2x.sy - 120) > Math.hypot(p2At1x.sx - 150, p2At1x.sy - 120));
  });

  it('clamps 3D zoom and computes pinch zoom safely', () => {
    assert.equal(clampMoleculeZoom(0.1), MOLECULE_ZOOM_MIN);
    assert.equal(clampMoleculeZoom(5), MOLECULE_ZOOM_MAX);
    assert.equal(clampMoleculeZoom(Number.NaN), 1);
    assert.equal(computePinchZoom(1, 100, 150), 1.5);
    assert.equal(computePinchZoom(1, 0, 150), 1);
    assert.equal(computePinchZoom(2, 100, 200), MOLECULE_ZOOM_MAX);
  });

  it('clips 3D bond segments cleanly to sphere surfaces across flat, tilted, and occluded angles', () => {
    // 1. Flat bond in screen plane (z1 ≈ z2): starts right at back sphere's outer rim (never crosses sphere face)
    const flatBack = { sx: 100, sy: 100, rx: -1, ry: 0, z: 0, scale: 1 };
    const flatFront = { sx: 200, sy: 100, rx: 1, ry: 0, z: 0.001, scale: 1 };
    const flatSeg = computeClippedBondSegment(flatBack, 16, flatFront, 16, 0, 4);
    assert.ok(flatSeg);
    assert.ok(Math.abs(flatSeg.sinTheta - 1) < 1e-4);
    // Back edge of round cap (x1 - strokeWidth / 2) sits right near 100 + 16 = 116 (no overlap across sphere center)
    assert.ok(flatSeg.x1 - 2 >= 115 && flatSeg.x1 - 2 <= 116.5);
    // Front end stops safely inside front sphere (x2 < 200)
    assert.ok(flatSeg.x2 > 184 && flatSeg.x2 < 200);

    // 2. Reversing argument order yields the same back-to-front orientation
    const reversedSeg = computeClippedBondSegment(flatFront, 16, flatBack, 16, 0, 4);
    assert.ok(reversedSeg);
    assert.ok(Math.abs(reversedSeg.x1 - flatSeg.x1) < 1e-6);
    assert.ok(Math.abs(reversedSeg.x2 - flatSeg.x2) < 1e-6);

    // 3. Bond tilted 45° toward viewer emerges smoothly from back sphere's front hemisphere (~0.707 * r)
    const tiltBack = { sx: 100, sy: 100, rx: 0, ry: 0, z: 0, scale: 1 };
    const tiltFront = { sx: 170, sy: 100, rx: 1, ry: 0, z: 1, scale: 1 };
    const tiltSeg = computeClippedBondSegment(tiltBack, 16, tiltFront, 16, 0, 4);
    assert.ok(tiltSeg);
    assert.ok(Math.abs(tiltSeg.sinTheta - Math.SQRT1_2) < 1e-4);
    assert.ok(tiltSeg.x1 > 110 && tiltSeg.x1 < 114);

    // 4. Completely occluded bond (front sphere directly in front of back sphere) returns null
    const occBack = { sx: 100, sy: 100, rx: 0, ry: 0, z: -1, scale: 1 };
    const occFront = { sx: 103, sy: 100, rx: 0.05, ry: 0, z: 1, scale: 1 };
    assert.equal(computeClippedBondSegment(occBack, 16, occFront, 16, 0, 4), null);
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

  it('toggles, caps at 30, and hydrates offline favorite snapshots', () => {
    const makeRecord = (cid: number): CompoundRecord => ({
      cid,
      query: `q-${cid}`,
      title: `Compound ${cid}`,
      molecularFormula: `C${cid}H4`,
      molecularWeight: `${cid * 12 + 4}`,
      iupacName: `iupac-${cid}`,
      smiles: 'C',
      pubchemUrl: `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}`,
      image2dUrl: `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/PNG`,
      image3dFallbackUrl: `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/PNG?record_type=3d`,
      experimental: { cas: `50-00-${cid}`, boilingPoint: '100 °C', ghsHazards: [] },
      molecule3d: null,
      wikiEn: null,
      wikiVi: null,
    });

    const firstToggle = toggleCompoundFavorite([], makeRecord(2244), 'Aspirin', 100);
    assert.equal(firstToggle.favorited, true);
    let favs = firstToggle.items;
    assert.equal(favs.length, 1);
    assert.equal(isCompoundFavorited(favs, 2244), true);

    const hydrated = favoriteToOfflineRecord(favs[0]);
    assert.equal(hydrated.cid, 2244);
    assert.equal(hydrated.title, 'Aspirin');
    assert.equal(hydrated.experimental.cas, '50-00-2244');

    // Toggle again removes it
    const secondToggle = toggleCompoundFavorite(favs, makeRecord(2244), undefined, 200);
    assert.equal(secondToggle.favorited, false);
    favs = secondToggle.items;
    assert.equal(favs.length, 0);
    assert.equal(isCompoundFavorited(favs, 2244), false);

    // Cap at MAX_FAVORITE_ITEMS (30)
    for (let i = 1; i <= MAX_FAVORITE_ITEMS + 5; i++) {
      favs = toggleCompoundFavorite(favs, makeRecord(i), undefined, i * 10).items;
    }
    assert.equal(favs.length, MAX_FAVORITE_ITEMS);
    assert.equal(favs[0].cid, MAX_FAVORITE_ITEMS + 5);
  });

  it('ranks local compound search matches across Favorites, History, Presets, and Aliases', () => {
    const favorites = [
      {
        cid: 2244,
        title: 'Aspirin',
        molecularFormula: 'C9H8O4',
        query: 'aspirin',
        ghsHazards: [],
        savedAt: 1000,
      },
    ];
    const history = [
      {
        cid: 2519,
        title: 'Caffeine',
        formula: 'C8H10N4O2',
        query: 'caffeine',
        viewedAt: 500,
      },
    ];

    const asp = searchLocalCompounds('aspirin', favorites, history, 'vi');
    assert.ok(asp.length >= 1);
    assert.equal(asp[0].source, 'favorite');
    assert.equal(asp[0].cid, 2244);

    const alias = searchLocalCompounds('axit sunfuric', [], [], 'vi');
    assert.ok(alias.some((m) => m.query === 'sulfuric acid'));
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
