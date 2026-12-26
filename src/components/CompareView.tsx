import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { SHELL_NAMES } from '../data/appendix';
import { ELEMENT_BY_Z, ELEMENTS } from '../data/elements';
import { useI18n } from '../i18n/I18nContext';
import {
  getCategoryLabel,
  getDisplayGroupLabel,
  getDisplayYear,
  getOriginLabel,
  getStateLabel,
} from '../i18n/appendixEn';
import type { ChemicalElement } from '../types/chemistry';
import { CATEGORY_STYLES, STATE_TEXT_COLORS } from '../utils/theme';
import { BohrAtom } from './BohrAtom';
import { ElectronConfigText, EmphasisChemText } from './ChemText';

interface CompareViewProps {
  compareList: number[];
  onToggleCompare: (z: number) => void;
  onOpenElement: (z: number) => void;
  appearanceControl?: React.ReactNode;
}

interface MetricBarSpec {
  label: string;
  unit: string;
  getValue: (el: ChemicalElement) => number | null;
  format: (el: ChemicalElement) => string;
}

function getCompareMetrics(isEn: boolean): ReadonlyArray<MetricBarSpec> {
  return [
    {
      label: isEn ? 'Electronegativity (χ Pauling)' : 'Độ âm điện (χ Pauling)',
      unit: '',
      getValue: (el) => el.enNum,
      format: (el) => el.en,
    },
    {
      label: isEn ? 'Atomic mass (Aᵣ)' : 'Nguyên tử khối (Aᵣ)',
      unit: 'Da',
      getValue: (el) => el.massNum,
      format: (el) => el.mass,
    },
    {
      label: isEn ? 'Melting point (MP)' : 'Nhiệt độ nóng chảy (T°nc)',
      unit: '°C',
      getValue: (el) => el.mpNum,
      format: (el) => el.mpC,
    },
    {
      label: isEn ? 'Boiling point (BP)' : 'Nhiệt độ sôi (T°sôi)',
      unit: '°C',
      getValue: (el) => el.bpNum,
      format: (el) => el.bpC,
    },
    {
      label: isEn ? 'Density (D)' : 'Khối lượng riêng (D)',
      unit: '',
      getValue: (el) => (el.densityUnit === 'g/cm³' ? el.densityNum : null),
      format: (el) =>
        el.densityUnit === 'g/L'
          ? `${el.density} (${isEn ? 'gas' : 'khí'})`
          : el.density,
    },
    {
      label: isEn ? 'Electron shells' : 'Số lớp electron',
      unit: isEn ? 'shells' : 'lớp',
      getValue: (el) => el.shells.length,
      format: (el) => String(el.shells.length),
    },
  ];
}

export function CompareView({
  compareList,
  onToggleCompare,
  onOpenElement,
  appearanceControl,
}: CompareViewProps) {
  const { lang, isEn, t } = useI18n();
  const [addZ, setAddZ] = useState<string>('');
  const compareMetrics = useMemo(() => getCompareMetrics(isEn), [isEn]);

  const selected = useMemo(
    () =>
      compareList
        .map((z) => ELEMENT_BY_Z.get(z))
        .filter((e): e is ChemicalElement => Boolean(e)),
    [compareList],
  );

  const available = useMemo(
    () => ELEMENTS.filter((e) => !compareList.includes(e.z)),
    [compareList],
  );

  const handleAdd = () => {
    const num = Number(addZ);
    if (!Number.isFinite(num) || num < 1 || num > 118) return;
    if (compareList.length < 4 && !compareList.includes(num)) {
      onToggleCompare(num);
    }
    setAddZ('');
  };

  return (
    <div className="space-y-4">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl px-5 py-4">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
            {t('So Sánh Nguyên Tố', 'Compare Elements')}
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
            {t(
              'Đối chiếu song song tối đa 4 nguyên tố về cấu tạo lớp e⁻, độ âm điện và tính chất vật lý.',
              'Compare up to 4 elements side by side by electron shells, electronegativity, and physical properties.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="compare-select" className="sr-only">
            {t('Chọn nguyên tố để thêm vào so sánh', 'Select an element to compare')}
          </label>
          <select
            id="compare-select"
            value={addZ}
            disabled={selected.length >= 4}
            onChange={(ev) => setAddZ(ev.target.value)}
            className="glass-tonal accent-focus h-9 min-w-[190px] rounded-xl px-3 text-xs font-medium disabled:opacity-50"
          >
            <option value="">
              {selected.length >= 4
                ? t('Đã đạt tối đa 4', 'Maximum of 4 reached')
                : t('Chọn nguyên tố để thêm...', 'Select an element to add...')}
            </option>
            {available.map((el) => (
              <option key={el.z} value={el.z}>
                {isEn
                  ? `${el.z}. ${el.symbol} — ${el.iupac}`
                  : `${el.z}. ${el.symbol} — ${el.iupac} (${el.vnName})`}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!addZ || selected.length >= 4}
            onClick={handleAdd}
            className="accent-btn inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl px-3.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('Thêm', 'Add')}
          </button>
          {appearanceControl}
        </div>
      </div>

      {selected.length === 0 ? (
        <div className="glass-panel rounded-3xl px-6 py-16 text-center">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {t(
              'Chưa có nguyên tố nào trong bảng so sánh. Chọn một nguyên tố ở trên để bắt đầu.',
              'No elements selected yet. Pick an element above to start comparing.',
            )}
          </p>
        </div>
      ) : (
        <>
          {/* Element comparison cards */}
          <div
            className={`grid gap-4 ${
              selected.length === 1
                ? 'grid-cols-1 max-w-md'
                : selected.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : selected.length === 3
                    ? 'grid-cols-1 sm:grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
            }`}
          >
            {selected.map((el) => {
              const cat = CATEGORY_STYLES[el.category];
              return (
                <div
                  key={el.z}
                  className="glass-panel flex flex-col justify-between rounded-3xl p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenElement(el.z)}
                        className="cursor-pointer text-left hover:opacity-80"
                      >
                        <div className="font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                          Z = {el.z} · {isEn ? `P${el.period}` : `CK ${el.period}`} · {getDisplayGroupLabel(el.groupLabel, lang)}
                        </div>
                        <h2 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                          {el.symbol} · {el.iupac}
                        </h2>
                        <div className="text-xs text-slate-600 dark:text-slate-300">
                          {isEn ? getCategoryLabel(el.category, lang) : `${el.vnName} · ${getCategoryLabel(el.category, lang)}`}
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={t(`Bỏ ${el.symbol} khỏi so sánh`, `Remove ${el.symbol} from compare`)}
                        onClick={() => onToggleCompare(el.z)}
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="my-4 flex justify-center">
                      <BohrAtom
                        symbol={el.symbol}
                        shells={el.shells}
                        accentColor={cat.accent}
                        size={118}
                      />
                    </div>

                    <dl className="space-y-2 border-t border-slate-900/10 pt-3 text-xs dark:border-white/10">
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t('Cấu hình e⁻', 'e⁻ Config')}</dt>
                        <dd className="accent-text font-mono font-semibold">
                          <ElectronConfigText config={el.eConfig} />
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t('Lớp K–Q', 'Shells K–Q')}</dt>
                        <dd className="font-mono text-[11px] tabular-nums">
                          {el.shells.map((c, i) => `${SHELL_NAMES[i]}=${c}`).join(' ')}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t('Hóa trị', 'Valence')}</dt>
                        <dd className="font-semibold">
                          <EmphasisChemText text={el.valence} />
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t('Trạng thái (25°C)', 'Phase (25°C)')}</dt>
                        <dd className={`font-semibold ${STATE_TEXT_COLORS[el.state25]}`}>
                          {getStateLabel(el.state25, lang)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t('Nguồn gốc', 'Origin')}</dt>
                        <dd className="font-medium">
                          {getOriginLabel(el.origin, lang)} ({getDisplayYear(el.year, lang)})
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Comparative horizontal bar charts */}
          <div className="glass-panel rounded-3xl p-5">
            <h2 className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
              {t('Biểu đồ đối chiếu thông số', 'Property Comparison Charts')}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
              {compareMetrics.map((metric) => {
                const nums = selected
                  .map((el) => metric.getValue(el))
                  .filter((v): v is number => v !== null);
                const minVal = nums.length ? Math.min(0, ...nums) : 0;
                const maxVal = nums.length ? Math.max(...nums) : 1;
                const span = Math.max(0.0001, maxVal - minVal);

                return (
                  <div key={metric.label} className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {metric.label}
                    </div>
                    <div className="space-y-1.5">
                      {selected.map((el) => {
                        const raw = metric.getValue(el);
                        const pct = raw === null ? 0 : Math.max(4, ((raw - minVal) / span) * 100);
                        return (
                          <div key={el.z} className="flex items-center gap-2.5">
                            <span className="w-8 font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                              {el.symbol}
                            </span>
                            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800">
                              {raw !== null && (
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor: CATEGORY_STYLES[el.category].accent,
                                  }}
                                />
                              )}
                            </div>
                            <span className="w-28 shrink-0 text-right font-mono text-xs font-semibold text-slate-700 whitespace-nowrap tabular-nums dark:text-slate-300">
                              {metric.format(el)} {raw !== null && metric.unit ? metric.unit : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
