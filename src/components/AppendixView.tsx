import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import {
  ACTIVITY_RULES,
  ACTIVITY_SERIES,
  ION_ITEMS,
  PERIODIC_TRENDS,
  SOLUBILITY_CATIONS,
  SOLUBILITY_ROWS,
} from '../data/appendix';
import { useI18n } from '../i18n/I18nContext';
import {
  ACTIVITY_RULES_EN,
  getLocalizedIonNote,
  getSolubilityNote,
  PERIODIC_TRENDS_EN,
  SOLUBILITY_SPECIAL_EN,
} from '../i18n/appendixEn';
import type { SolubilityCode, TableOverlay } from '../types/chemistry';
import {
  type ActivityReagent,
  getSolubilityEntry,
  predictMetalReaction,
  stripVietnameseDiacritics,
} from '../utils/chemistry';
import { ElectrochemicalSection } from './appendix/ElectrochemicalSection';
import { PhIndicatorSection } from './appendix/PhIndicatorSection';
import { PressureAndNotesSection } from './appendix/PressureAndNotesSection';
import { QualitativeTestsSection } from './appendix/QualitativeTestsSection';

interface AppendixViewProps {
  onOpenElement: (z: number) => void;
  onOpenTableOverlay: (overlay: TableOverlay) => void;
  appearanceControl?: React.ReactNode;
  initialIonQuery?: { query: string; nonce: number } | null;
  initialCellRequest?: { anion: string; cation: string; nonce: number } | null;
}

type AppendixTab = 'reactions' | 'ions' | 'extended' | 'all';

const APPENDIX_TABS: ReadonlyArray<{ id: AppendixTab; labelVi: string; labelEn: string }> = [
  { id: 'reactions', labelVi: 'A–B · Kim loại & Tính tan', labelEn: 'A–B · Metals & Solubility' },
  { id: 'ions', labelVi: 'C–D · Gốc acid & Quy luật', labelEn: 'C–D · Ions & Trends' },
  { id: 'extended', labelVi: 'E–I · Điện hóa, pH & Nhận biết', labelEn: 'E–I · Redox, pH & Tests' },
  { id: 'all', labelVi: 'Tất cả', labelEn: 'All' },
];

const SOL_CLASSES: Record<SolubilityCode, string> = {
  T: 'bg-emerald-100/90 text-emerald-900 dark:bg-emerald-500/22 dark:text-emerald-200',
  I: 'bg-amber-100/90 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200',
  K: 'bg-rose-100/90 text-rose-900 dark:bg-rose-500/22 dark:text-rose-200',
  '–': 'bg-slate-200/70 text-slate-600 dark:bg-slate-700/45 dark:text-slate-400',
};

const REAGENTS: ReadonlyArray<{ id: ActivityReagent; labelVi: string; labelEn: string }> = [
  { id: 'H2O', labelVi: 'H₂O (thường)', labelEn: 'H₂O (ambient)' },
  { id: 'HCl', labelVi: 'HCl / H₂SO₄ loãng', labelEn: 'Dil. HCl / H₂SO₄' },
  { id: 'CuSO4', labelVi: 'dd CuSO₄', labelEn: 'aq. CuSO₄' },
  { id: 'CO', labelVi: 'Oxide + CO/H₂ (t°)', labelEn: 'Oxide + CO/H₂ (heat)' },
];

export function AppendixView({
  onOpenElement,
  onOpenTableOverlay,
  appearanceControl,
  initialIonQuery,
  initialCellRequest,
}: AppendixViewProps) {
  const { lang, isEn, t } = useI18n();
  const [activeTab, setActiveTab] = useState<AppendixTab>('reactions');
  const [selectedMetal, setSelectedMetal] = useState<string>('Fe');
  const [selectedReagent, setSelectedReagent] = useState<ActivityReagent>('HCl');
  const [selectedCell, setSelectedCell] = useState<{ anion: string; cation: string }>({
    anion: 'Cl⁻',
    cation: 'Ag⁺',
  });
  const [ionQuery, setIonQuery] = useState('');

  const solubilityRef = useRef<HTMLElement>(null);
  const ionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!initialIonQuery) return;
    setActiveTab((prev) => (prev === 'all' ? 'all' : 'ions'));
    setIonQuery(initialIonQuery.query);
    requestAnimationFrame(() => {
      ionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [initialIonQuery]);

  useEffect(() => {
    if (!initialCellRequest) return;
    setActiveTab((prev) => (prev === 'all' ? 'all' : 'reactions'));
    setSelectedCell({ anion: initialCellRequest.anion, cation: initialCellRequest.cation });
    requestAnimationFrame(() => {
      solubilityRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [initialCellRequest]);

  const reaction = useMemo(
    () => predictMetalReaction(selectedMetal, selectedReagent),
    [selectedMetal, selectedReagent],
  );

  const cellInfo = useMemo(
    () => getSolubilityEntry(selectedCell.anion, selectedCell.cation),
    [selectedCell],
  );

  const filteredIons = useMemo(() => {
    const q = ionQuery.trim();
    if (!q) return ION_ITEMS;
    const norm = stripVietnameseDiacritics(q);
    return ION_ITEMS.filter(
      (ion) =>
        stripVietnameseDiacritics(ion.name).includes(norm) ||
        stripVietnameseDiacritics(ion.formula).includes(norm) ||
        ion.valence.toLowerCase() === norm,
    );
  }, [ionQuery]);

  const metalEntry = ACTIVITY_SERIES.find((m) => m.symbol === selectedMetal);
  const showAB = activeTab === 'reactions' || activeTab === 'all';
  const showCD = activeTab === 'ions' || activeTab === 'all';
  const showEI = activeTab === 'extended' || activeTab === 'all';

  return (
    <div className="space-y-4">
      <section className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-950 sm:text-2xl dark:text-white">
              {t('Phụ Lục Tra Cứu Hóa Học', 'Chemistry Reference Appendix')}
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {t(
                'Thứ tự chuẩn A → I: kim loại, tính tan, gốc acid, quy luật tuần hoàn, điện hóa, pH, nhận biết và quy đổi áp suất.',
                'Sections A → I: metal activity, solubility, polyatomic ions, periodic trends, electrochemistry, pH, qualitative tests, and pressure units.',
              )}
            </p>
          </div>
          {appearanceControl}
        </div>

        <div
          role="tablist"
          aria-label={t('Chọn nhóm nội dung phụ lục', 'Select appendix section')}
          className="soft-scroll mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {APPENDIX_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`h-9 cursor-pointer rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'accent-btn shadow-sm'
                    : 'glass-tonal text-slate-700 hover:bg-white/80 dark:text-slate-200 dark:hover:bg-slate-800/70'
                }`}
              >
                {isEn ? tab.labelEn : tab.labelVi}
              </button>
            );
          })}
        </div>
      </section>

      {/* A. Metal Activity Series */}
      {showAB && (
        <section className="glass-panel rounded-3xl p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              {t('A. Dãy hoạt động hóa học của kim loại', 'A. Metal Activity Series')}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t('Giảm dần tính khử từ trái sang phải →', 'Decreasing reducing strength left to right →')}
            </span>
          </div>

          <div className="soft-scroll mt-2.5 overflow-x-auto px-1 py-2">
            <div className="flex min-w-[680px] items-center gap-1.5">
              {ACTIVITY_SERIES.map((metal) => {
                const active = selectedMetal === metal.symbol;
                const tierClass =
                  metal.tier === 'hi'
                    ? `${active ? 'border-[var(--accent-primary)]' : 'border-rose-300/85 dark:border-rose-400/40'} bg-rose-100/85 text-rose-950 dark:bg-rose-500/20 dark:text-rose-100`
                    : metal.tier === 'md'
                      ? `${active ? 'border-[var(--accent-primary)]' : 'border-amber-300/85 dark:border-amber-300/40'} bg-amber-100/85 text-amber-950 dark:bg-amber-400/20 dark:text-amber-100`
                      : metal.tier === 'hyd'
                        ? `${active ? 'border-[var(--accent-primary)]' : 'border-sky-400/85 dark:border-sky-400/45'} bg-sky-100/90 text-sky-950 dark:bg-sky-500/25 dark:text-sky-100`
                        : `${active ? 'border-[var(--accent-primary)]' : 'border-slate-300/85 dark:border-slate-600'} bg-slate-200/75 text-slate-800 dark:bg-slate-700/50 dark:text-slate-200`;
                return (
                  <button
                    key={metal.symbol}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedMetal(metal.symbol)}
                    className={`flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border font-mono text-sm font-bold transition-all ${tierClass} ${
                      active
                        ? 'ring-1 ring-[var(--accent-primary)] shadow-sm -translate-y-0.5'
                        : 'hover:opacity-90'
                    }`}
                  >
                    {metal.display}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-tonal mt-4 flex flex-col gap-3 rounded-2xl p-3.5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {REAGENTS.map((rg) => (
                <button
                  key={rg.id}
                  type="button"
                  aria-pressed={selectedReagent === rg.id}
                  onClick={() => setSelectedReagent(rg.id)}
                  className={`h-8 cursor-pointer rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    selectedReagent === rg.id
                      ? 'accent-btn'
                      : 'text-slate-700 hover:bg-white/75 dark:text-slate-200 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {isEn ? rg.labelEn : rg.labelVi}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 text-xs md:text-right">
              <div>
                <span
                  className={`font-bold ${
                    reaction.reacts
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {selectedMetal === 'H'
                    ? t('Mốc so sánh', 'Reference')
                    : reaction.reacts
                      ? t('Có phản ứng', 'Reacts')
                      : t('Không phản ứng', 'No reaction')}
                </span>
                <span className="mx-1.5 text-slate-400">·</span>
                <span className="text-slate-700 dark:text-slate-200">
                  {isEn
                    ? reaction.reacts
                      ? 'Reaction proceeds under these conditions'
                      : 'No spontaneous reaction'
                    : reaction.summary}
                </span>
              </div>
              {metalEntry && (
                <button
                  type="button"
                  onClick={() => onOpenElement(metalEntry.z)}
                  className="accent-text shrink-0 cursor-pointer text-xs font-semibold hover:underline whitespace-nowrap"
                >
                  {t(`Xem ${metalEntry.symbol} →`, `View ${metalEntry.symbol} →`)}
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {ACTIVITY_RULES.map((rule) => {
              const highlighted = reaction.ruleId === rule.id;
              const localized = isEn ? ACTIVITY_RULES_EN[rule.id] : rule;
              return (
                <div
                  key={rule.id}
                  className={`rounded-2xl border p-3.5 text-xs leading-relaxed transition-all ${
                    highlighted
                      ? 'accent-soft border'
                      : 'border-slate-900/8 bg-white/40 dark:border-white/8 dark:bg-slate-900/25'
                  }`}
                >
                  <div className="font-bold text-slate-950 dark:text-white">{localized.title}</div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{localized.body}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* B. Solubility Table */}
      {showAB && (
        <section ref={solubilityRef} className="glass-panel scroll-mt-24 rounded-3xl p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              {t('B. Bảng tính tan (25°C, 1 atm)', 'B. Solubility Table (25°C, 1 atm)')}
            </h2>
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold">
              <span className="text-emerald-700 dark:text-emerald-300">{t('T Tan tốt', 'T Soluble')}</span>
              <span className="text-amber-700 dark:text-amber-300">{t('I Ít tan', 'I Slightly sol.')}</span>
              <span className="text-rose-700 dark:text-rose-300">{t('K Kết tủa', 'K Insoluble')}</span>
              <span className="text-slate-500 dark:text-slate-400">{t('– Thủy phân', '– Decomposes')}</span>
            </div>
          </div>

          <div className="soft-scroll mt-3 overflow-x-auto p-0.5">
            <table className="w-full min-w-[640px] border-separate border-spacing-[2px] text-center font-mono text-[11px]">
              <thead>
                <tr>
                  <th className="rounded-lg bg-slate-200/75 px-1.5 py-1.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    Anion\Cat
                  </th>
                  {SOLUBILITY_CATIONS.map((cat) => {
                    const colActive = selectedCell.cation === cat.label;
                    return (
                      <th key={cat.label}>
                        <button
                          type="button"
                          onClick={() => onOpenElement(cat.z)}
                          title={t(`Mở chi tiết ${cat.symbol}`, `Inspect ${cat.symbol}`)}
                          className={`w-full cursor-pointer rounded-lg px-0.5 py-1.5 text-[10px] font-bold transition-colors ${
                            colActive
                              ? 'accent-btn'
                              : 'bg-slate-200/65 text-slate-700 hover:bg-slate-300/70 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700/80'
                          }`}
                        >
                          {cat.label}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {SOLUBILITY_ROWS.map((row) => (
                  <tr key={row.anion}>
                    <th
                      className={`rounded-lg px-1.5 py-1.5 text-[10px] font-bold ${
                        selectedCell.anion === row.anion
                          ? 'accent-btn'
                          : 'bg-slate-200/65 text-slate-700 dark:bg-slate-800/80 dark:text-slate-200'
                      }`}
                    >
                      {row.anion}
                    </th>
                    {row.values.map((code, idx) => {
                      const cat = SOLUBILITY_CATIONS[idx];
                      const active =
                        selectedCell.anion === row.anion &&
                        selectedCell.cation === cat.label;
                      return (
                        <td key={cat.label}>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedCell({ anion: row.anion, cation: cat.label })
                            }
                            aria-label={`${cat.label} ${isEn ? 'with' : 'với'} ${row.anion}: ${code}`}
                            className={`flex h-7 w-full cursor-pointer items-center justify-center rounded-md font-bold transition-all ${SOL_CLASSES[code]} ${
                              active ? 'ring-2 ring-slate-900 dark:ring-white' : 'hover:opacity-80'
                            }`}
                          >
                            {code}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {cellInfo && (
            <div className="glass-tonal mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs">
              <div>
                <span className="font-mono font-bold text-slate-950 dark:text-white">
                  {selectedCell.cation} + {selectedCell.anion}
                </span>
                <span className="mx-2 text-slate-400">·</span>
                <span className="font-semibold">{getSolubilityNote(cellInfo.code, lang)}</span>
                {cellInfo.specialEquation && (
                  <>
                    <span className="mx-2 text-slate-400">·</span>
                    <span className="accent-text font-mono">
                      {isEn
                        ? (SOLUBILITY_SPECIAL_EN[`${selectedCell.anion}|${selectedCell.cation}`] ??
                          cellInfo.specialEquation)
                        : cellInfo.specialEquation}
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* C & D: Acid Radicals & Periodic Trends */}
      {showCD && (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
          <section ref={ionRef} className="glass-panel scroll-mt-24 rounded-3xl p-4 sm:p-5 xl:col-span-6">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              {t('C. Gốc acid & ion đa nguyên tử', 'C. Acid Radicals & Polyatomic Ions')}
            </h2>

            <div className="relative mt-3">
              <label htmlFor="ion-search" className="sr-only">
                {t('Tìm gốc acid hoặc hóa trị', 'Search ions or valence')}
              </label>
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                id="ion-search"
                type="text"
                value={ionQuery}
                onChange={(ev) => setIonQuery(ev.target.value)}
                placeholder={t('Tìm: SO4, nitrate, phosphate, II...', 'Search: SO4, nitrate, phosphate, II...')}
                className="glass-tonal accent-focus h-9 w-full rounded-xl pr-3 pl-9 text-xs"
              />
            </div>

            <div className="soft-scroll mt-3 max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {(['I', 'II', 'III', 'IV'] as const).map((val) => {
                const items = filteredIons.filter((i) => i.valence === val);
                if (items.length === 0) return null;
                return (
                  <div key={val}>
                    <div className="mb-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {t('Hóa trị', 'Valence')} {val}
                    </div>
                    <div className="grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
                      {items.map((ion) => {
                        const localizedNote = getLocalizedIonNote(ion.note, lang);
                        return (
                          <div
                            key={`${ion.formula}-${ion.name}`}
                            className="flex items-baseline justify-between gap-2 border-b border-slate-900/6 py-1 text-xs dark:border-white/6"
                          >
                            <span className="truncate">
                              <span className="accent-text font-mono font-bold">
                                {ion.formula}
                              </span>{' '}
                              <span className="text-slate-600 dark:text-slate-300">
                                {ion.name}
                                {localizedNote ? ` (${localizedNote})` : ''}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-slate-400">
                              {ion.charge}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {filteredIons.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  {t('Không tìm thấy gốc acid phù hợp.', 'No matching ions found.')}
                </p>
              )}
            </div>
          </section>

          <section className="glass-panel rounded-3xl p-4 sm:p-5 xl:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                {t('D. Quy luật biến đổi tuần hoàn (Nhóm A)', 'D. Periodic Trends (Main Groups A)')}
              </h2>
              <button
                type="button"
                onClick={() => onOpenTableOverlay('electronegativity')}
                className="accent-text inline-flex cursor-pointer items-center gap-1 text-xs font-semibold hover:underline"
              >
                {t('Xem bản đồ độ âm điện (χ)', 'View electronegativity map (χ)')}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-900/10 text-[11px] font-bold text-slate-500 dark:border-white/10 dark:text-slate-400">
                    <th className="py-2 pr-3">{t('Đại lượng / Tính chất', 'Property')}</th>
                    <th className="px-2 py-2 text-center">{t('Chu kì (Trái → Phải)', 'Across Period (L → R)')}</th>
                    <th className="px-2 py-2 text-center">{t('Nhóm A (Trên → Dưới)', 'Down Group A (Top → Bot)')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
                  {(isEn ? PERIODIC_TRENDS_EN : PERIODIC_TRENDS).map((trend) => (
                    <tr key={trend.property}>
                      <td className="py-2.5 pr-3 font-medium text-slate-800 dark:text-slate-100">
                        {trend.property}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono text-[11px] font-semibold">
                        {trend.acrossPeriod}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono text-[11px] font-semibold">
                        {trend.downGroup}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* E & F: Electrochemical Series & pH Indicators */}
      {showEI && (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
          <ElectrochemicalSection onOpenElement={onOpenElement} />
          <PhIndicatorSection />
        </div>
      )}

      {/* G. Qualitative Tests */}
      {showEI && <QualitativeTestsSection onOpenElement={onOpenElement} />}

      {/* H & I: Pressure Converter & Golden Notes */}
      {showEI && <PressureAndNotesSection onOpenElement={onOpenElement} />}
    </div>
  );
}
