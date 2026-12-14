import { useEffect } from 'react';
import { useApp } from '@/store/app';

/** Pesan singkat di atas layar; hilang sendiri. */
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
    <div className="toast" role="status">
      {toast.text}
    </div>
  );
}
