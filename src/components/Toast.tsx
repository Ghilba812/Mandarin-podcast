import { useEffect } from 'react';
import { useApp } from '@/store/app';

/** Pesan singkat di atas dock; hilang sendiri (lebih lama bila ada tombol aksi). */
export function Toast() {
  const toast = useApp((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const ms = toast.action ? 12000 : Math.max(3000, toast.text.length * 60);
    const t = setTimeout(() => {
      if (useApp.getState().toast?.id === toast.id) useApp.setState({ toast: null });
    }, ms);
    return () => clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <div
      role="status"
      className="fixed bottom-[calc(var(--dock-h)+16px)] left-1/2 z-[60] flex w-max max-w-[min(480px,calc(100vw-32px))] -translate-x-1/2 items-center gap-3 rounded-lg bg-inverse px-4 py-2.5 text-[13px] leading-snug whitespace-pre-line text-inverse-ink shadow-[0_8px_24px_rgb(var(--shadow-color)/0.18)] animate-in fade-in-0 slide-in-from-bottom-2"
    >
      <span className="min-w-0">{toast.text}</span>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            useApp.setState({ toast: null });
            toast.action!.run();
          }}
          className="press -my-1 min-h-9 shrink-0 rounded-md px-2 font-semibold text-[var(--inverse-accent)] underline underline-offset-2"
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}
