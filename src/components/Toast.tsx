import { useEffect } from 'react';
import { useApp } from '@/store/app';

/** Pesan singkat di atas dock; hilang sendiri. */
export function Toast() {
  const toast = useApp((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => {
      if (useApp.getState().toast?.id === toast.id) useApp.setState({ toast: null });
    }, Math.max(3000, toast.text.length * 60));
    return () => clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <div
      role="status"
      className="fixed bottom-[calc(var(--dock-h)+16px)] left-1/2 z-[60] w-max max-w-[min(480px,calc(100vw-32px))] -translate-x-1/2 rounded-lg bg-inverse px-4 py-2.5 text-[13px] leading-snug whitespace-pre-line text-inverse-ink shadow-[0_8px_24px_rgb(var(--shadow-color)/0.18)] animate-in fade-in-0 slide-in-from-bottom-2"
    >
      {toast.text}
    </div>
  );
}
