import { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';

/**
 * Уведомление интерфейса (тост). Появление — transform/opacity,
 * автозакрытие через 4.5 с. Роль status для скринридеров.
 */
export function Toast({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, 4500);
    return () => window.clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-24 right-5 left-5 z-60 flex items-start gap-3 rounded-2xl border border-sea/15 bg-white px-5 py-4 shadow-pop sm:left-auto sm:max-w-sm"
      style={{ animation: 'toast-in 220ms var(--ease-out) both' }}
    >
      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-sea-400" aria-hidden="true" />
      <p className="text-sm leading-relaxed text-ink">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Закрыть уведомление"
        className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-mist transition-colors hover:bg-paper-200 hover:text-ink"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
