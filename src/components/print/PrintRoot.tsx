import { useI18n } from '../../i18n/I18nContext';
import { MASTER_PAGE_CHUNKS, type PrintInkMode, type PrintLayoutMode } from '../../utils/printHelpers';
import { PrintAppendixPage, PrintMasterTablePage } from './PrintHandbookPages';
import { PrintPeriodicSheet } from './PrintPeriodicSheet';

interface PrintRootProps {
  layout: PrintLayoutMode;
  ink: PrintInkMode;
}

export function PrintRoot({ layout, ink }: PrintRootProps) {
  const { lang } = useI18n();
  const bw = ink === 'bw';

  return (
    <div className="print-only" aria-hidden="true" data-testid="print-root">
      {layout === 'standard' && (
        <PrintPeriodicSheet variant="standard" bw={bw} lang={lang} />
      )}

      {layout === 'detailed' && (
        <PrintPeriodicSheet variant="detailed" bw={bw} lang={lang} />
      )}

      {layout === 'handbook' && (
        <>
          <PrintPeriodicSheet
            variant="detailed"
            bw={bw}
            lang={lang}
            pageMeta={{ current: 1, total: 7 }}
          />
          {MASTER_PAGE_CHUNKS.map((_, idx) => (
            <PrintMasterTablePage
              key={idx}
              chunkIndex={idx}
              bw={bw}
              lang={lang}
            />
          ))}
          <PrintAppendixPage bw={bw} lang={lang} />
        </>
      )}
    </div>
  );
}
