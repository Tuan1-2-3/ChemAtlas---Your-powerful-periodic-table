import { useState } from 'react';
import { Check, Loader2, Server, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { testAiServerHealth } from '../utils/compoundApi';
import {
  clearSavedApiBaseUrl,
  getSavedApiBaseUrl,
  setSavedApiBaseUrl,
} from '../utils/platform';

interface AiServerConnectBoxProps {
  onConnected?: () => void;
  onDisconnected?: () => void;
  compact?: boolean;
}

export function AiServerConnectBox({
  onConnected,
  onDisconnected,
  compact = false,
}: AiServerConnectBoxProps) {
  const { lang, t } = useI18n();
  const [savedUrl, setSavedUrl] = useState<string>(() => getSavedApiBaseUrl());
  const [editing, setEditing] = useState<boolean>(() => !getSavedApiBaseUrl());
  const [urlInput, setUrlInput] = useState<string>(() => getSavedApiBaseUrl());
  const [checking, setChecking] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSaveAndVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    setFeedback(null);

    try {
      const check = await testAiServerHealth(urlInput, lang);
      if (!check.ok || !check.baseUrl) {
        setFeedback({
          ok: false,
          text:
            check.message ||
            t(
              'Không thể xác minh máy chủ AI ChemAtlas tại địa chỉ này.',
              'Could not verify a ChemAtlas AI server at this URL.',
            ),
        });
        return;
      }

      const persisted = setSavedApiBaseUrl(check.baseUrl);
      setSavedUrl(persisted);
      setUrlInput(persisted);
      setEditing(false);
      setFeedback({
        ok: true,
        text: t('Đã kết nối máy chủ AI thành công.', 'Connected to AI server.'),
      });
      onConnected?.();
    } finally {
      setChecking(false);
    }
  };

  const handleDisconnect = () => {
    clearSavedApiBaseUrl();
    setSavedUrl('');
    setUrlInput('');
    setEditing(true);
    setFeedback(null);
    onDisconnected?.();
  };

  if (savedUrl && !editing) {
    return (
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-tonal)] px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 text-slate-700 dark:text-slate-200">
            <Server className="accent-text h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-mono text-[11.5px]">{savedUrl}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setUrlInput(savedUrl);
                setEditing(true);
                setFeedback(null);
              }}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stage)] px-2.5 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-[var(--accent-border)] dark:text-slate-200"
            >
              {t('Đổi máy chủ', 'Change server')}
            </button>
            <button
              type="button"
              onClick={handleDisconnect}
              aria-label={t('Ngắt kết nối máy chủ AI', 'Disconnect AI server')}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stage)] px-2.5 text-[11.5px] font-semibold text-rose-700 transition-colors hover:border-rose-400/60 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t('Xóa', 'Clear')}</span>
            </button>
          </div>
        </div>
        {feedback && (
          <p
            className={`mt-1.5 flex items-center gap-1 text-[11.5px] font-medium ${
              feedback.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
            }`}
          >
            {feedback.ok && <Check className="h-3.5 w-3.5 shrink-0" />}
            <span>{feedback.text}</span>
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-tonal)] ${
        compact ? 'p-3' : 'p-3.5 sm:p-4'
      }`}
    >
      <div className="flex items-start gap-2">
        <Server className="accent-text mt-0.5 h-4 w-4 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            {t('Kết nối máy chủ AI ChemAtlas', 'Connect ChemAtlas AI Server')}
          </div>
          <p className="mt-0.5 text-[12px] leading-relaxed text-slate-600 dark:text-slate-300">
            {t(
              'Nhập địa chỉ trang web ChemAtlas bạn đã Publish/Deploy (bắt đầu bằng https://) để bật tóm tắt AI & tạo câu hỏi AI ngay trong app Android.',
              'Paste your deployed ChemAtlas web URL (starting with https://) to enable AI summaries and AI quizzes in the Android app.',
            )}
          </p>

          <form onSubmit={handleSaveAndVerify} className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://chematlas-....run.app"
              aria-label={t('URL máy chủ AI ChemAtlas', 'ChemAtlas AI Server URL')}
              className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-stage)] px-3 text-xs font-mono text-slate-950 outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-ring)] dark:text-white dark:placeholder:text-slate-500"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={checking || !urlInput.trim()}
                className="accent-btn inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold shadow-sm whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
              >
                {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                <span>{checking ? t('Đang kiểm tra...', 'Checking...') : t('Kiểm tra & Lưu', 'Verify & Save')}</span>
              </button>
              {savedUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setFeedback(null);
                  }}
                  className="inline-flex h-11 cursor-pointer items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-stage)] px-3 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {t('Hủy', 'Cancel')}
                </button>
              )}
            </div>
          </form>

          {feedback && (
            <p
              className={`mt-2 text-[12px] font-medium ${
                feedback.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
