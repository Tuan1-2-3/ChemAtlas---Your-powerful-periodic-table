import React from 'react';
import {
  ACTIVITY_RULES,
  ACTIVITY_SERIES,
  GOLDEN_NOTES,
  PERIODIC_TRENDS,
  SOLUBILITY_CATIONS,
  SOLUBILITY_ROWS,
} from '../../data/appendix';
import { ELEMENTS } from '../../data/elements';
import {
  ACTIVITY_RULES_EN,
  GOLDEN_NOTES_EN,
  PERIODIC_TRENDS_EN,
  getDisplayGroupLabel,
  getDisplayYear,
  getOriginShort,
  getStateLabel,
} from '../../i18n/appendixEn';
import type { Language } from '../../i18n/I18nContext';
import type { ChemicalElement, SolubilityCode } from '../../types/chemistry';
import {
  getPrintConfigParts,
  getPrintEmphasisTokens,
  MASTER_PAGE_CHUNKS,
} from '../../utils/printHelpers';

function BoldMarkedText({ text, lang }: { text: string; lang: Language }) {
  const tokens = getPrintEmphasisTokens(text, lang);
  return (
    <>
      {tokens.map((tok, i) =>
        tok.bold ? <b key={i}>{tok.text}</b> : <React.Fragment key={i}>{tok.text}</React.Fragment>,
      )}
    </>
  );
}

function PrintElectronConfig({ config }: { config: string }) {
  const parts = getPrintConfigParts(config, false);
  return (
    <>
      {parts.map((part, i) => {
        if (part.isExc) {
          return (
            <sup key={i} className="ptp-exc">
              ‡
            </sup>
          );
        }
        if (part.sup) {
          return (
            <React.Fragment key={i}>
              {part.text}
              <sup>{part.sup}</sup>
            </React.Fragment>
          );
        }
        return <React.Fragment key={i}>{part.text}</React.Fragment>;
      })}
    </>
  );
}

const STATE_CLASS_MAP: Record<ChemicalElement['state25'], string> = {
  r: 'ptp-st-r',
  l: 'ptp-st-l',
  k: 'ptp-st-k',
  '?': 'ptp-st-u',
};

const SOL_CLASS_MAP: Record<SolubilityCode, string> = {
  T: 'ptp-s-T',
  I: 'ptp-s-I',
  K: 'ptp-s-K',
  '–': 'ptp-s-X',
};

export const PrintMasterTablePage = React.memo(function PrintMasterTablePage({
  chunkIndex,
  bw,
  lang,
}: {
  chunkIndex: number;
  bw: boolean;
  lang: Language;
}) {
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const [start, end] = MASTER_PAGE_CHUNKS[chunkIndex];
  const slice = ELEMENTS.slice(start, end);
  const z1 = slice[0].z;
  const z2 = slice[slice.length - 1].z;
  const pgNo = chunkIndex + 2;

  return (
    <section
      className={`ptp-page ptp-detail-page ${bw ? 'ptp-bw' : ''}`}
      data-testid={`print-page-${pgNo}`}
    >
      <div className="ptp-pg-hdr">
        <h2>
          {tr(
            `SỔ TAY TRA CỨU CHI TIẾT NGUYÊN TỐ (Z = ${z1} → ${z2})`,
            `MASTER ELEMENT REFERENCE TABLE (Z = ${z1} → ${z2})`,
          )}
        </h2>
        <span className="ptp-meta">
          {tr(
            'Đơn vị: T° (°C) • D (g/cm³, khí: g/L) • Độ âm điện Pauling (χ)',
            'Units: MP/BP (°C) • Density (g/cm³, gas: g/L) • Pauling electronegativity (χ)',
          )}
        </span>
      </div>

      <div className="ptp-ref-wrap">
        <table className="ptp-ref-tbl">
          <colgroup>
            <col style={{ width: '7.5mm' }} />
            <col style={{ width: '9mm' }} />
            <col style={{ width: '44mm' }} />
            <col style={{ width: '14mm' }} />
            <col style={{ width: '24mm' }} />
            <col style={{ width: '20mm' }} />
            <col style={{ width: '38mm' }} />
            <col style={{ width: '39mm' }} />
            <col style={{ width: '9.5mm' }} />
            <col style={{ width: '11mm' }} />
            <col style={{ width: '16.5mm' }} />
            <col style={{ width: '15.5mm' }} />
            <col style={{ width: '16.5mm' }} />
            <col style={{ width: '17.5mm' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Z</th>
              <th>{tr('KH', 'Sym')}</th>
              <th>{tr('Tên IUPAC · Tên Việt cũ', 'IUPAC · Vietnamese name')}</th>
              <th>
                A<sub>r</sub>
              </th>
              <th>{tr('CK · Nhóm · Khối', 'Per · Group · Block')}</th>
              <th>{tr('Hóa trị', 'Valence')}</th>
              <th>{tr('Số oxi hóa', 'Oxidation states')}</th>
              <th>
                {tr('Cấu hình', 'Config')} e<sup>−</sup> ({tr('rút gọn', 'short')})
              </th>
              <th>χ</th>
              <th>{tr('Thể', 'State')}</th>
              <th>
                {tr('T°', 'MP')}
                <sub>{tr('nc', '')}</sub> (°C)
              </th>
              <th>
                {tr('T°', 'BP')}
                <sub>{tr('sôi', '')}</sub> (°C)
              </th>
              <th>D (g/cm³*)</th>
              <th>{tr('Năm · Nguồn', 'Year · Orig.')}</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((el) => (
              <tr key={el.z}>
                <td className="ptp-c-cen">
                  <b>{el.z}</b>
                </td>
                <td className={`ptp-c-sym ptp-c-${el.category}`}>{el.symbol}</td>
                <td className="ptp-c-nm">
                  <b>{el.iupac}</b>
                  {!isEn && <span className="ptp-vn"> · {el.vnName}</span>}
                </td>
                <td className="ptp-c-r">{el.mass}</td>
                <td className="ptp-c-cen">
                  {tr('CK', 'P')}
                  {el.period} · {getDisplayGroupLabel(el.groupLabel, lang)} · <b>{el.block}</b>
                </td>
                <td className="ptp-c-cen ptp-c-val">
                  <BoldMarkedText text={el.valence} lang={lang} />
                </td>
                <td className="ptp-c-cen ptp-c-ox">
                  <BoldMarkedText text={el.oxidation} lang={lang} />
                </td>
                <td className="ptp-c-ec">
                  <PrintElectronConfig config={el.eConfig} />
                </td>
                <td className="ptp-c-cen">{el.en}</td>
                <td className={`ptp-c-cen ${STATE_CLASS_MAP[el.state25]}`}>
                  {getStateLabel(el.state25, lang)}
                </td>
                <td className="ptp-c-r">{el.mpC}</td>
                <td className="ptp-c-r">{el.bpC}</td>
                <td className="ptp-c-r">{el.density}</td>
                <td className="ptp-c-cen ptp-c-yr">
                  {getDisplayYear(el.year, lang)} · {getOriginShort(el.origin, lang)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {chunkIndex === 4 && (
          <div className="ptp-note-box">
            <div>
              <h4>{tr('Chú thích cột & đơn vị đo', 'Column notes & units')}</h4>
              • <b>A<sub>r</sub></b>:{' '}
              {tr(
                'Nguyên tử khối chuẩn IUPAC/CIAAW 2024; [Số] là số khối đồng vị bền nhất.',
                'Standard atomic weight IUPAC/CIAAW 2024; [Mass] = longest-lived isotope.',
              )}
              <br />• <b>D (g/cm³*)</b>:{' '}
              {tr(
                'đo ở 20–25°C; riêng chất khí ghi rõ đơn vị g/L (đktc).',
                'measured at 20–25°C; gases are labeled in g/L (STP).',
              )}
              <br />• <b>{tr('T°nc / T°sôi', 'MP / BP')}</b>:{' '}
              {tr(
                'đơn vị °C ở áp suất 1 atm; †: thăng hoa (C, As); (...): dự đoán lý thuyết.',
                'in °C at 1 atm; †: sublimes (C, As); (...): theoretical prediction.',
              )}
            </div>
            <div>
              <h4>{tr('Ký hiệu viết tắt & nguồn gốc', 'Abbreviations & origins')}</h4>
              • <b>{tr('CK', 'P')}</b>: {tr('Chu kì', 'Period')} •{' '}
              <b>{tr('Hóa trị in đậm đỏ', 'Bold red valence')}</b>:{' '}
              {tr('phổ biến nhất', 'most common')} •{' '}
              <b>{tr('Số oxi hóa in đậm', 'Bold oxidation')}</b>:{' '}
              {tr('hay gặp nhất.', 'most frequent.')}
              <br />• <b>{tr('TN', 'Nat.')}</b>: {tr('Tự nhiên nguyên thủy', 'Natural')} •{' '}
              <b>{tr('PR', 'Dec.')}</b>: {tr('Phân rã phóng xạ', 'Decay product')} •{' '}
              <b>{tr('NT', 'Syn.')}</b>: {tr('Tổng hợp nhân tạo.', 'Synthetic.')}
              <br />• <b>‡</b>:{' '}
              {tr(
                'Cấu hình electron ngoại lệ (lệch quy tắc Aufbau / hiệu ứng tương đối tính).',
                'Electron configuration exception (Aufbau / relativistic anomaly).',
              )}
            </div>
          </div>
        )}
      </div>

      <div className="ptp-pg-ftr">
        <span>
          <b>{tr(`Trang ${pgNo} / 7`, `Page ${pgNo} / 7`)}</b> •{' '}
          {tr(
            'Các số liệu khối lượng, nhiệt độ chuyển thể, độ âm điện theo IUPAC/CIAAW 2024, PubChem & NIST; số oxi hóa theo Greenwood & Earnshaw.',
            'Atomic weights, phase-change points, and electronegativity per IUPAC/CIAAW 2024, PubChem & NIST.',
          )}
        </span>
        <span>
          {tr(`Sổ tay tra cứu chi tiết • Z = ${z1} → ${z2}`, `Master reference • Z = ${z1} → ${z2}`)}
        </span>
      </div>
    </section>
  );
});

export const PrintAppendixPage = React.memo(function PrintAppendixPage({
  bw,
  lang,
}: {
  bw: boolean;
  lang: Language;
}) {
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);

  const actRules = ACTIVITY_RULES.map((rule) =>
    isEn ? { ...rule, ...ACTIVITY_RULES_EN[rule.id] } : rule,
  );
  const trends = isEn ? PERIODIC_TRENDS_EN : PERIODIC_TRENDS;
  const notes = isEn ? GOLDEN_NOTES_EN : GOLDEN_NOTES;

  return (
    <section
      className={`ptp-page ptp-appendix-page ${bw ? 'ptp-bw' : ''}`}
      data-testid="print-page-7"
    >
      <div className="ptp-pg-hdr">
        <h2>
          {tr(
            'PHỤ LỤC TRA CỨU THỰC CHIẾN HÓA HỌC',
            'PRACTICAL CHEMISTRY REFERENCE APPENDIX',
          )}
        </h2>
        <span className="ptp-meta">
          {tr(
            'Dãy hoạt động kim loại • Bảng tính tan • Gốc acid & ion đa nguyên tử • Quy luật tuần hoàn • Ghi chú ngoại lệ',
            'Metal activity series • Solubility chart • Acid radicals & polyatomic ions • Periodic trends • Essential notes',
          )}
        </span>
      </div>

      {/* Section A: Metal Activity Series */}
      <div className="ptp-act-box">
        <div className="ptp-sec-ttl">
          {tr('A. Dãy hoạt động hóa học của kim loại', 'A. Reactivity series of metals')}
          <span>
            {tr(
              '(Giảm dần tính khử / mức độ hoạt động từ trái sang phải →)',
              '(Decreasing reducing strength / reactivity from left to right →)',
            )}
          </span>
        </div>
        <div className="ptp-act-row">
          {ACTIVITY_SERIES.map((m) => (
            <div key={m.symbol} className={`ptp-act-m ptp-act-${m.tier}`}>
              {m.display}
            </div>
          ))}
        </div>
        <div className="ptp-act-rules">
          {actRules.map((rule, idx) => (
            <div key={rule.id} className={`ptp-act-rule ptp-r${idx + 1}`}>
              <b>{rule.title}:</b> {rule.body}
            </div>
          ))}
        </div>
      </div>

      <div className="ptp-app-cols">
        <div className="ptp-app-left">
          {/* Section B: Solubility Table */}
          <div className="ptp-card">
            <div className="ptp-sec-ttl">
              {tr(
                'B. Bảng tính tan của acid, base và muối trong nước',
                'B. Aqueous solubility chart for acids, bases & salts',
              )}
              <span>(25°C, 1 atm)</span>
            </div>
            <table className="ptp-sol-tbl">
              <thead>
                <tr>
                  <th>Anion\Cat</th>
                  {SOLUBILITY_CATIONS.map((c) => (
                    <th key={c.label}>{c.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SOLUBILITY_ROWS.map((row) => (
                  <tr key={row.anion}>
                    <th>{row.anion}</th>
                    {row.values.map((code, idx) => (
                      <td key={idx} className={SOL_CLASS_MAP[code]}>
                        {code}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="ptp-sol-leg">
              <span className="ptp-s-T ptp-badge">T</span> {tr('Tan tốt', 'Soluble')} &nbsp;
              <span className="ptp-s-I ptp-badge">I</span> {tr('Ít tan', 'Slightly sol.')} &nbsp;
              <span className="ptp-s-K ptp-badge">K</span>{' '}
              {tr('Không tan (kết tủa)', 'Insoluble (ppt)')} &nbsp;
              <span className="ptp-s-X ptp-badge">–</span>{' '}
              {tr('Không tồn tại / bị thủy phân trong nước.', 'Decomposes / does not exist in water.')}
              <br />
              <b>{tr('Lưu ý:', 'Notes:')}</b> AgOH → Ag<sub>2</sub>O↓ + H<sub>2</sub>O • Hg(OH)
              <sub>2</sub> → HgO↓ + H<sub>2</sub>O •{' '}
              {tr(
                'PbCl₂ ít tan lạnh, tan tốt nước nóng • H₂CO₃, H₂SO₃ dễ phân hủy thành CO₂↑, SO₂↑',
                'PbCl₂ sparingly soluble cold, soluble hot • H₂CO₃, H₂SO₃ decompose to CO₂↑, SO₂↑',
              )}{' '}
              • Fe<sup>3+</sup> + I<sup>−</sup> → Fe<sup>2+</sup> + I<sub>2</sub> • Cu<sup>2+</sup>{' '}
              + I<sup>−</sup> → CuI↓ + I<sub>2</sub> • Fe<sup>3+</sup> + S<sup>2−</sup> → FeS↓ + S↓.
            </div>
          </div>

          {/* Section D: Periodic Trends */}
          <div className="ptp-card">
            <div className="ptp-sec-ttl">
              {tr('D. Quy luật biến đổi tuần hoàn', 'D. Periodic trends')}
              <span>
                {tr('(Áp dụng chủ yếu cho nguyên tố nhóm A)', '(Mainly main-group elements)')}
              </span>
            </div>
            <table className="ptp-mini-tbl">
              <thead>
                <tr>
                  <th>{tr('Đại lượng / Tính chất', 'Property')}</th>
                  <th>{tr('Trong 1 Chu kì (Trái → Phải)', 'Across Period (Left → Right)')}</th>
                  <th>{tr('Trong 1 Nhóm A (Trên → Dưới)', 'Down Group A (Top → Bottom)')}</th>
                </tr>
              </thead>
              <tbody>
                {trends.map((row) => (
                  <tr key={row.property}>
                    <td>{row.property}</td>
                    <td className="ptp-cen">{row.acrossPeriod}</td>
                    <td className="ptp-cen">{row.downGroup}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="ptp-app-right">
          {/* Section C: Common Ions */}
          <div className="ptp-card">
            <div className="ptp-sec-ttl">
              {tr(
                'C. Hóa trị, điện tích & tên IUPAC gốc acid / ion thường gặp',
                'C. Valence, charge & IUPAC names of common ions',
              )}
            </div>
            <div className="ptp-ion-grid">
              <div className="ptp-ion-grp ptp-g1">
                <b className="ptp-hd">
                  {tr('Hóa trị I (điện tích 1− / 1+):', 'Valence I (charge 1− / 1+):')}
                </b>
                <br />
                –F (fluoride) • –Cl (chloride) • –Br (bromide) • –I (iodide) • –OH (hydroxide)
                <br />
                –NO<sub>3</sub> (nitrate) • –NO<sub>2</sub> (nitrite) • –ClO (hypochlorite) • –ClO
                <sub>3</sub> (chlorate) • –ClO<sub>4</sub> (perchlorate)
                <br />
                –HCO<sub>3</sub> (hydrogencarbonate) • –HSO<sub>4</sub> (hydrogensulfate) • –HSO
                <sub>3</sub> (hydrogensulfite)
                <br />
                –H<sub>2</sub>PO<sub>4</sub> (dihydrogenphosphate) • –CH<sub>3</sub>COO (acetate) •
                –MnO<sub>4</sub> (permanganate) • –CN (cyanide)
                <br />
                <b>Cation:</b> NH<sub>4</sub>– (ammonium, 1+)
              </div>
              <div className="ptp-ion-grp ptp-g2">
                <b className="ptp-hd">
                  {tr('Hóa trị II (điện tích 2−):', 'Valence II (charge 2−):')}
                </b>
                <br />
                =O (oxide) • =S (sulfide) • =SO<sub>4</sub> (sulfate) • =SO<sub>3</sub> (sulfite) •
                =S<sub>2</sub>O<sub>3</sub> (thiosulfate)
                <br />
                =CO<sub>3</sub> (carbonate) • =SiO<sub>3</sub> (silicate) • =HPO<sub>4</sub>{' '}
                (hydrogenphosphate)
                <br />
                =CrO<sub>4</sub> ({tr('chromate, vàng', 'chromate, yellow')}) • =Cr<sub>2</sub>O
                <sub>7</sub> ({tr('dichromate, da cam', 'dichromate, orange')})
              </div>
              <div className="ptp-ion-grp ptp-g3">
                <b className="ptp-hd">
                  {tr('Hóa trị III (điện tích 3−):', 'Valence III (charge 3−):')}
                </b>
                <br />
                ≡PO<sub>4</sub> (phosphate) • ≡[Fe(CN)<sub>6</sub>] (hexacyanoferrate(III))
              </div>
              <div className="ptp-ion-grp ptp-g4">
                <b className="ptp-hd">
                  {tr('Hóa trị IV (điện tích 4−):', 'Valence IV (charge 4−):')}
                </b>
                <br />
                [Fe(CN)<sub>6</sub>]<sup>4−</sup> (hexacyanoferrate(II))
              </div>
            </div>
          </div>

          {/* Section E: Golden Notes */}
          <div className="ptp-card ptp-card-grow">
            <div className="ptp-sec-ttl">
              {tr('E. Ghi chú vàng khi học & tra cứu', 'E. Golden study & reference notes')}
            </div>
            <ul className="ptp-tips-list">
              {notes.map((n) => (
                <li key={n.title}>
                  <b>{n.title}:</b> {n.summary}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="ptp-pg-ftr">
        <span>
          <b>{tr('Trang 7 / 7', 'Page 7 / 7')}</b> •{' '}
          {tr(
            'Phụ lục tổng hợp theo chương trình Hóa học phổ thông GDPT 2018 & giáo trình Hóa vô cơ cơ bản.',
            'Compiled reference appendix for general & inorganic chemistry.',
          )}
        </span>
        <span>
          {tr('Sổ tay hoàn chỉnh • 118 nguyên tố (H → Og)', 'Complete handbook • 118 elements (H → Og)')}
        </span>
      </div>
    </section>
  );
});
