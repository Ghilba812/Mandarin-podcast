import type { ReactNode } from 'react';

/** Panel geser dari kanan dengan latar gelap. Klik latar = tutup. */
export function Drawer({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="ov" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-label={title}>
        <h2>
          {title}
          <button className="btn sm" onClick={onClose}>
            ✕ Tutup
          </button>
        </h2>
        {children}
      </div>
    </div>
  );
}
