import { useI18n } from '../i18n/I18nContext';
import { formatConfigParts, parseEmphasisTokens } from '../utils/chemistry';

export function ElectronConfigText({
  config,
  compact = false,
  className = '',
}: {
  config: string;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const parts = formatConfigParts(config, compact);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.isExc) {
          return (
            <sup
              key={idx}
              className="font-bold text-rose-600 dark:text-rose-400"
              title={t('Ngoại lệ cấu hình electron', 'Electron configuration exception')}
            >
              ‡
            </sup>
          );
        }
        if (part.sup) {
          return (
            <span key={idx}>
              {part.text}
              <sup className="text-[0.72em] leading-none">{part.sup}</sup>
            </span>
          );
        }
        return <span key={idx}>{part.text}</span>;
      })}
    </span>
  );
}

export function EmphasisChemText({
  text,
  accentClass = 'font-bold text-rose-700 dark:text-rose-300',
}: {
  text: string;
  accentClass?: string;
}) {
  const { isEn } = useI18n();
  const localized = isEn ? text.replace(/\(dự đoán\b/gi, '(predicted') : text;
  const tokens = parseEmphasisTokens(localized);
  return (
    <>
      {tokens.map((tok, idx) =>
        tok.bold ? (
          <strong key={idx} className={accentClass}>
            {tok.text}
          </strong>
        ) : (
          <span key={idx}>{tok.text}</span>
        ),
      )}
    </>
  );
}
