import { useMemo, useState } from 'react';
import { History, Trash2 } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import {
  EQUATION_PRESETS,
  type EquationPreset,
  formatEquationDisplay,
} from '../../utils/balancer';

const PRESET_CATEGORIES: ReadonlyArray<'Tất cả' | EquationPreset['category']> = [
  'Tất cả',
  'Cơ bản',
  'Oxi hóa – khử',
  'Phức chất',
  'Ion',
];

const PRESET_CAT_EN: Record<'Tất cả' | EquationPreset['category'], string> = {
  'Tất cả': 'All',
  'Cơ bản': 'Basic',
  'Oxi hóa – khử': 'Redox',
  'Phức chất': 'Complex',
  Ion: 'Ionic',
};

const PRESET_LABEL_EN: Record<string, string> = {
  'Sắt cháy trong oxi': 'Iron burning in oxygen',
  'Trung hòa nhôm hydroxide': 'Aluminum hydroxide neutralization',
  'Đồng tác dụng HNO₃ loãng': 'Copper with dilute HNO₃',
  'KMnO₄ oxi hóa FeSO₄': 'KMnO₄ oxidizing FeSO₄',
  'Fe₃O₄ + HNO₃ đặc': 'Fe₃O₄ with concentrated HNO₃',
  'K₄[Fe(CN)₆] + KMnO₄': 'K₄[Fe(CN)₆] + KMnO₄',
  'Fe²⁺ + MnO₄⁻ trong acid': 'Fe²⁺ + MnO₄⁻ in acid',
  'Cr₂O₇²⁻ + Fe²⁺ trong acid': 'Cr₂O₇²⁻ + Fe²⁺ in acid',
};

interface BalancerPresetsPanelProps {
  history: string[];
  onSelectEquation: (equation: string) => void;
  onClearHistory: () => void;
}

export function BalancerPresetsPanel({
  history,
  onSelectEquation,
  onClearHistory,
}: BalancerPresetsPanelProps) {
  const { isEn, t } = useI18n();
  const [presetCat, setPresetCat] = useState<'Tất cả' | EquationPreset['category']>('Tất cả');

  const filteredPresets = useMemo(
    () =>
      presetCat === 'Tất cả'
        ? EQUATION_PRESETS
        : EQUATION_PRESETS.filter((p) => p.category === presetCat),
    [presetCat],
  );

  return (
    <>
      <section className="glass-panel rounded-3xl p-5">
        <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t('Phương trình mẫu', 'Sample Equations')}
        </h2>
        <div className="mt-2.5 flex flex-wrap gap-1">
          {PRESET_CATEGORIES.map((cat) => {
            const active = presetCat === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setPresetCat(cat)}
                className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'accent-btn'
                    : 'glass-tonal text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {isEn ? PRESET_CAT_EN[cat] : cat}
              </button>
            );
          })}
        </div>

        <div className="mt-3 divide-y divide-slate-900/7 dark:divide-white/7">
          {filteredPresets.map((preset) => (
            <button
              key={preset.equation}
              type="button"
              onClick={() => onSelectEquation(preset.equation)}
              className="flex w-full cursor-pointer flex-col gap-0.5 py-2.5 text-left transition-opacity hover:opacity-75 first:pt-1 last:pb-0"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {isEn ? (PRESET_LABEL_EN[preset.label] ?? preset.label) : preset.label}
                </span>
                <span className="shrink-0 text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isEn ? PRESET_CAT_EN[preset.category] : preset.category}
                </span>
              </div>
              <span className="accent-text truncate font-mono text-[11px]">
                {formatEquationDisplay(preset.equation)}
              </span>
            </button>
          ))}
        </div>
      </section>

      {history.length > 0 && (
        <section className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-extrabold tracking-tight text-slate-950 dark:text-white">
              <History className="h-3.5 w-3.5 opacity-70" />
              {t('Gần đây', 'Recent')} ({history.length})
            </h2>
            <button
              type="button"
              onClick={onClearHistory}
              aria-label={t('Xóa lịch sử cân bằng', 'Clear balance history')}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-slate-500 transition-colors hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300"
            >
              <Trash2 className="h-3 w-3" />
              {t('Xóa', 'Clear')}
            </button>
          </div>
          <div className="mt-2.5 space-y-1">
            {history.map((eq) => (
              <button
                key={eq}
                type="button"
                onClick={() => onSelectEquation(eq)}
                className="glass-tonal block w-full cursor-pointer truncate rounded-xl px-3 py-1.5 text-left font-mono text-[11px] text-slate-700 transition-colors hover:bg-white/80 dark:text-slate-200 dark:hover:bg-slate-800/80"
              >
                {formatEquationDisplay(eq)}
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
