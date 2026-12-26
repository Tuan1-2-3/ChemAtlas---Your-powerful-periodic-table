import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWA';
import { useI18n } from '../i18n/I18nContext';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const { t } = useI18n();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/95 px-3 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md dark:border-amber-400/30 dark:bg-amber-600/95"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {t(
          'Đang dùng ngoại tuyến — dữ liệu đã lưu sẵn trên máy.',
          'Offline mode — using cached data on this device.',
        )}
      </span>
    </div>
  );
}
