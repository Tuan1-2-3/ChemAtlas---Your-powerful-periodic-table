import { useMemo, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { buildOrbitalDiagram, type OrbitalSpin } from '../utils/calculations';

interface OrbitalDiagramProps {
  fullConfig: string;
  accentColor?: string;
}

function SpinCell({
  spin,
  accentColor,
  isEn,
}: {
  spin: OrbitalSpin;
  accentColor?: string;
  isEn: boolean;
}) {
  return (
    <div
      className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-400/70 bg-white/85 font-mono text-sm font-bold leading-none select-none dark:border-slate-500/70 dark:bg-slate-900/75"
      aria-label={
        spin === 'empty'
          ? isEn
            ? 'Empty orbital'
            : 'Ô lượng tử trống'
          : spin === 'up'
            ? isEn
              ? '1 unpaired electron'
              : '1 electron độc thân'
            : isEn
              ? 'Paired electrons (spin up/down)'
              : 'Cặp 2 electron đối song'
      }
    >
      {spin === 'empty' && <span className="text-[10px] text-slate-300 dark:text-slate-600">·</span>}
      {spin === 'up' && (
        <span style={accentColor ? { color: accentColor } : undefined} className="accent-text font-extrabold">
          ↑
        </span>
      )}
      {spin === 'up-down' && (
        <span className="inline-flex items-center -space-x-[1px] text-[13px] text-slate-900 dark:text-slate-100">
          <span>↑</span>
          <span className="opacity-80">↓</span>
        </span>
      )}
    </div>
  );
}

export function OrbitalDiagram({ fullConfig, accentColor }: OrbitalDiagramProps) {
  const { isEn, t } = useI18n();
  const [showAll, setShowAll] = useState(false);
  const data = useMemo(() => buildOrbitalDiagram(fullConfig), [fullConfig]);
  const list = showAll ? data.subshells : data.valenceSubshells;

  return (
    <div className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="text-slate-600 dark:text-slate-300">
          {t('e⁻ độc thân:', 'Unpaired e⁻:')}{' '}
          <strong className="font-mono font-bold text-slate-950 tabular-nums dark:text-white">
            {data.unpairedCount}
          </strong>
          <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
          {t('e⁻ hóa trị:', 'Valence e⁻:')}{' '}
          <strong className="font-mono font-bold text-slate-950 tabular-nums dark:text-white">
            {data.valenceElectrons}
          </strong>
        </span>

        {data.subshells.length > data.valenceSubshells.length && (
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="accent-text cursor-pointer font-semibold hover:underline whitespace-nowrap"
          >
            {showAll
              ? t('Chỉ lớp hóa trị', 'Valence shell only')
              : t(`Xem đủ ${data.subshells.length} phân lớp`, `Show all ${data.subshells.length} subshells`)}
          </button>
        )}
      </div>

      <div className="soft-scroll max-h-[168px] space-y-2 overflow-x-auto overflow-y-auto pr-1">
        {list.map((sub) => (
          <div key={sub.label} className="flex items-center gap-2.5">
            <span className="w-9 shrink-0 font-mono text-xs font-bold text-slate-700 tabular-nums dark:text-slate-200">
              {sub.label}
              <sup className="ml-[1px] text-[9.5px] opacity-80">{sub.electrons}</sup>
            </span>
            <div className="flex flex-wrap gap-1">
              {sub.boxes.map((spin, i) => (
                <SpinCell
                  key={`${sub.label}-${i}`}
                  spin={spin}
                  accentColor={accentColor}
                  isEn={isEn}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
        {t(
          'Điền theo quy tắc Hund & nguyên lí Pauli (ưu tiên ↑ độc thân trước khi ghép cặp ↑↓).',
          'Filled by Hund’s rule & Pauli exclusion (unpaired ↑ electrons before pairing ↑↓).',
        )}
      </p>
    </div>
  );
}
