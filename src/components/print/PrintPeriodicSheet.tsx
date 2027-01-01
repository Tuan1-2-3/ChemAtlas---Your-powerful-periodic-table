import React from 'react';
import { CATEGORIES, GROUPS_HEADER } from '../../data/appendix';
import { ELEMENTS } from '../../data/elements';
import { getCategoryLabel } from '../../i18n/appendixEn';
import type { Language } from '../../i18n/I18nContext';
import type { ChemicalElement } from '../../types/chemistry';
import {
  getPrintConfigParts,
  getPrintEmphasisTokens,
  getPrintGridCol,
  getPrintGridRow,
} from '../../utils/printHelpers';

interface PrintPeriodicSheetProps {
  variant: 'standard' | 'detailed';
  bw: boolean;
  lang: Language;
  pageMeta?: { current: number; total: number };
}

function PrintBoldText({ text, lang }: { text: string; lang: Language }) {
  const tokens = getPrintEmphasisTokens(text, lang);
  return (
    <>
      {tokens.map((tok, i) =>
        tok.bold ? <b key={i}>{tok.text}</b> : <React.Fragment key={i}>{tok.text}</React.Fragment>,
      )}
    </>
  );
}

function PrintConfig({ config, compact = true }: { config: string; compact?: boolean }) {
  const parts = getPrintConfigParts(config, compact);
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

// Reorder categories to 2 columns × 5 rows exactly like the reference PDF/HTML
const LEGEND_ORDER: ReadonlyArray<ChemicalElement['category']> = [
  'am',
  'nm',
  'ae',
  'ha',
  'tm',
  'ng',
  'pt',
  'la',
  'md',
  'ac',
];

export const PrintPeriodicSheet = React.memo(function PrintPeriodicSheet({
  variant,
  bw,
  lang,
  pageMeta,
}: PrintPeriodicSheetProps) {
  const isDetailed = variant === 'detailed';
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);

  // Sample element Fe is always index 25 (Z=26)
  const fe = ELEMENTS[25];

  return (
    <section
      className={`ptp-page ${isDetailed ? 'ptp-detailed' : 'ptp-standard'} ${bw ? 'ptp-bw' : ''}`}
      data-testid={isDetailed ? 'print-page-detailed' : 'print-page-standard'}
    >
      <div className={`ptp-grid ${isDetailed ? 'ptp-grid--detailed' : ''}`}>
        {/* Top-left corner */}
        <div className="ptp-grp-corner" style={{ gridColumn: 1, gridRow: 1 }}>
          {isEn ? (
            <>
              Group
              <br />
              Period
            </>
          ) : (
            <>
              Nhóm
              <br />
              Chu kì
            </>
          )}
        </div>

        {/* Group headers 1..18 */}
        {GROUPS_HEADER.map((g, idx) => (
          <div
            key={g.number}
            className="ptp-grp-hdr"
            style={{ gridColumn: idx + 2, gridRow: 1 }}
          >
            <span>{g.roman}</span>
            <span className="ptp-sub">({g.number})</span>
          </div>
        ))}

        {/* Period labels 1..7 */}
        {[1, 2, 3, 4, 5, 6, 7].map((p) => (
          <div
            key={p}
            className="ptp-per-lbl"
            style={{ gridColumn: 1, gridRow: p + 1 }}
          >
            {p}
          </div>
        ))}

        {/* Title Banner */}
        <div className="ptp-title-banner">
          <h1>
            {isDetailed
              ? tr(
                  'BẢNG TUẦN HOÀN CÁC NGUYÊN TỐ HÓA HỌC (BẢN CHI TIẾT)',
                  'PERIODIC TABLE OF THE ELEMENTS (DETAILED EDITION)',
                )
              : tr(
                  'BẢNG TUẦN HOÀN CÁC NGUYÊN TỐ HÓA HỌC',
                  'PERIODIC TABLE OF THE ELEMENTS',
                )}
          </h1>
          <p>
            {isDetailed
              ? tr(
                  '118 nguyên tố • Kèm cấu hình e⁻, độ âm điện (Pauling), khối s/p/d/f, trạng thái & hóa trị • Chuẩn IUPAC / CIAAW 2024 & GDPT 2018',
                  '118 elements • Electron configuration, Pauling electronegativity, s/p/d/f block, state & valence • IUPAC / CIAAW 2024',
                )
              : tr(
                  'Đầy đủ 118 nguyên tố • Kèm hóa trị thường gặp • Danh pháp IUPAC (GDPT 2018) & Nguyên tử khối IUPAC 2023/2024',
                  'All 118 elements • Common valences included • IUPAC nomenclature & Standard atomic weights (2023/2024)',
                )}
          </p>
        </div>

        {/* Center 3-column Info Dock */}
        <div className="ptp-info-panel">
          {/* Column 1: How to read element tile */}
          <div className="ptp-info-key">
            <div className="ptp-info-title">
              {tr('Cách đọc ô nguyên tố', 'Key to element tile')}
            </div>
            <div className="ptp-key-wrap">
              <div className="ptp-key-box">
                <div className="ptp-key-top">
                  <span>{fe.z}</span>
                  <span>{fe.mass}</span>
                </div>
                <div className={`ptp-key-sym ${isDetailed ? 'ptp-st-r' : ''}`}>{fe.symbol}</div>
                <div className="ptp-key-nm">{fe.iupac}</div>
                {isDetailed && (
                  <>
                    <div className="ptp-key-ec">
                      <PrintConfig config={fe.eConfig} compact />
                    </div>
                    <div className="ptp-key-ml">
                      <span>χ {fe.en}</span>
                      <span>{fe.block}</span>
                    </div>
                  </>
                )}
                <div className="ptp-val">
                  <PrintBoldText text={fe.valence} lang={lang} />
                </div>
              </div>

              <div className="ptp-key-labels">
                {isDetailed ? (
                  <>
                    <div>↖ Z / A<sub>r</sub> ↗</div>
                    <div>← {tr('Ký hiệu (màu thể)', 'Symbol (state color)')}</div>
                    <div>← {tr('Tên IUPAC', 'IUPAC name')}</div>
                    <div>← {tr('Cấu hình e⁻', 'e⁻ config')}</div>
                    <div>← {tr('χ (Pauling) | Khối', 'χ (Pauling) | Block')}</div>
                    <div>
                      ↙ <b>{tr('Hóa trị phổ biến', 'Common valence')}</b>
                    </div>
                  </>
                ) : (
                  <>
                    <div>↖ {tr('Số hiệu (Z)', 'Atomic no. (Z)')}</div>
                    <div>
                      ↗ {tr('Nguyên tử khối', 'Atomic weight')} (A<sub>r</sub>)
                    </div>
                    <div>← {tr('Ký hiệu hóa học', 'Chemical symbol')}</div>
                    <div>← {tr('Tên (IUPAC)', 'IUPAC name')}</div>
                    <div>
                      ↙ <b>{tr('Hóa trị phổ biến', 'Common valence')}</b>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Column 2: Category Swatches */}
          <div className="ptp-info-legend">
            <div className="ptp-info-title">
              {tr('Phân loại nguyên tố', 'Element categories')}
            </div>
            <div className="ptp-legend-grid">
              {LEGEND_ORDER.map((catKey) => {
                const fallback = CATEGORIES.find((c) => c.key === catKey)?.label ?? catKey;
                return (
                  <div key={catKey} className="ptp-leg-item">
                    <span className={`ptp-swatch ptp-c-${catKey}`} />
                    <span>{isEn ? getCategoryLabel(catKey, 'en') : fallback}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Column 3: Standard = Common Acid Radicals | Detailed = State & Legend Notes */}
          {isDetailed ? (
            <div className="ptp-info-notes">
              <div className="ptp-info-title">
                {tr('Trạng thái (25°C) & Ký hiệu', 'State (25°C) & Symbols')}
              </div>
              <div className="ptp-st-row">
                <span className="ptp-st-r">■ {tr('Rắn', 'Solid')}</span>
                <span className="ptp-st-l">■ {tr('Lỏng', 'Liquid')}</span>
                <span className="ptp-st-k">■ {tr('Khí', 'Gas')}</span>
                <span className="ptp-st-u">■ {tr('Chưa rõ', 'Unknown')}</span>
              </div>
              <div>
                • <b className="ptp-accent-b">{tr('La Mã in đậm', 'Bold Roman')}</b>:{' '}
                {tr('hóa trị phổ biến nhất.', 'most common valence.')}
              </div>
              <div>
                • <b className="ptp-exc-b">‡</b>:{' '}
                {tr('ngoại lệ cấu hình electron.', 'electron configuration exception.')}
              </div>
              <div>
                • <b>{tr('[Số]', '[Mass]')}</b>:{' '}
                {tr('số khối đồng vị bền nhất (phóng xạ).', 'longest-lived isotope (radioactive).')}
              </div>
              <div>
                • <b>(...)</b> &amp; {tr('viền nét đứt', 'dashed border')}:{' '}
                {tr('giá trị dự đoán.', 'predicted value.')}
              </div>
              {pageMeta && (
                <div>
                  • {tr('Xem', 'See')}{' '}
                  <b>{tr('số oxi hóa, T°nc/sôi, D & tên Việt cũ', 'oxidation, MP/BP, D & history')}</b>{' '}
                  {tr('ở Trang 2–6.', 'on Pages 2–6.')}
                </div>
              )}
            </div>
          ) : (
            <div className="ptp-info-ions">
              <div className="ptp-info-title">
                {tr('Hóa trị gốc acid & nhóm thường gặp', 'Common acid radicals & ions')}
              </div>
              <div className="ptp-ion-row">
                <strong>{tr('Hóa trị I:', 'Valence I:')}</strong> –OH, –NO<sub>3</sub>, –HCO<sub>3</sub>, –HSO<sub>4</sub>, –H<sub>2</sub>PO<sub>4</sub>, –Cl, NH<sub>4</sub>–
              </div>
              <div className="ptp-ion-row">
                <strong>{tr('Hóa trị II:', 'Valence II:')}</strong> =SO<sub>4</sub>, =SO<sub>3</sub>, =CO<sub>3</sub>, =S, =SiO<sub>3</sub>, =HPO<sub>4</sub>
              </div>
              <div className="ptp-ion-row">
                <strong>{tr('Hóa trị III:', 'Valence III:')}</strong> ≡PO<sub>4</sub>
              </div>
              <div className="ptp-ion-note">
                • <b className="ptp-accent-b">{tr('La Mã in đậm', 'Bold Roman')}</b>:{' '}
                {tr('hóa trị phổ biến nhất.', 'most common valence.')}
                <br />• <b>{tr('[Số]', '[Mass]')}</b>:{' '}
                {tr('số khối đồng vị bền nhất (phóng xạ).', 'longest-lived isotope mass number.')}
                <br />• <b>(...)</b> &amp; {tr('viền nét đứt', 'dashed border')}:{' '}
                {tr('giá trị dự đoán.', 'predicted value.')}
              </div>
            </div>
          )}
        </div>

        {/* Lanthanide / Actinide Placeholders in Period 6 & 7 */}
        <div
          className="ptp-el ptp-placeholder ptp-c-la"
          style={{ gridColumn: 4, gridRow: 7 }}
        >
          57–71
          <span>{tr('Lanthanide', 'Lanthanides')}</span>
        </div>
        <div
          className="ptp-el ptp-placeholder ptp-c-ac"
          style={{ gridColumn: 4, gridRow: 8 }}
        >
          89–103
          <span>{tr('Actinide', 'Actinides')}</span>
        </div>

        {/* f-block row labels */}
        <div className="ptp-f-lbl" style={{ gridColumn: '1 / 5', gridRow: 10 }}>
          {tr('Họ Lanthanide', 'Lanthanides')}
          <span>{tr('(Chu kì 6 • 57–71)', '(Period 6 • 57–71)')}</span>
        </div>
        <div className="ptp-f-lbl" style={{ gridColumn: '1 / 5', gridRow: 11 }}>
          {tr('Họ Actinide', 'Actinides')}
          <span>{tr('(Chu kì 7 • 89–103)', '(Period 7 • 89–103)')}</span>
        </div>

        {/* All 118 Element Tiles */}
        {ELEMENTS.map((el) => {
          const ecShort = el.eConfig.replace(/\s+/g, '');
          return (
            <div
              key={el.z}
              className={`ptp-el ptp-c-${el.category} ${el.isPredicted ? 'ptp-pred' : ''}`}
              style={{
                gridColumn: getPrintGridCol(el.col),
                gridRow: getPrintGridRow(el.row),
              }}
            >
              <div className="ptp-top">
                <span className="ptp-z">{el.z}</span>
                <span className="ptp-mass">{el.mass}</span>
              </div>
              <div className={`ptp-sym ${isDetailed ? STATE_CLASS_MAP[el.state25] : ''}`}>
                {el.symbol}
              </div>
              <div className={`ptp-name ${el.iupac.length >= 12 ? 'ptp-long' : ''}`}>
                {el.iupac}
              </div>
              {isDetailed && (
                <>
                  <div className={`ptp-ec ${ecShort.length >= 14 ? 'ptp-long' : ''}`}>
                    <PrintConfig config={el.eConfig} compact />
                  </div>
                  <div className="ptp-ml">
                    <span>{el.en}</span>
                    <span className="ptp-blk">{el.block}</span>
                  </div>
                </>
              )}
              <div className={`ptp-val ${el.valencePlain.length >= 10 ? 'ptp-long' : ''}`}>
                <PrintBoldText text={el.valence} lang={lang} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Sheet Footer */}
      <div className="ptp-footer">
        <span>
          {pageMeta && (
            <>
              <b>
                {tr(`Trang ${pageMeta.current} / ${pageMeta.total}`, `Page ${pageMeta.current} / ${pageMeta.total}`)}
              </b>{' '}
              •{' '}
            </>
          )}
          <b>{tr('Lưu ý:', 'Note:')}</b>{' '}
          {tr(
            'Nitrogen (N) có hóa trị tối đa IV (trong HNO₃, NH₄⁺) dù số oxi hóa đạt +5 (GDPT 2018). Khí hiếm thường có hóa trị 0 (Xe, Kr, Rn tạo một số hợp chất với F, O như XeF₂, XeF₄, XeF₆).',
            'Nitrogen (N) has a maximum covalence of IV (in HNO₃, NH₄⁺) even when its oxidation state reaches +5. Noble gases normally have valence 0 (Xe, Kr, Rn form fluorides/oxides such as XeF₂, XeF₄, XeF₆).',
          )}
        </span>
        <span>
          <b>{tr('In chuẩn:', 'Print spec:')}</b>{' '}
          {tr('A4/A3 Khổ ngang (Landscape) • Đủ 118 nguyên tố (H → Og)', 'A4/A3 Landscape • 118 elements (H → Og)')}
        </span>
      </div>
    </section>
  );
});
