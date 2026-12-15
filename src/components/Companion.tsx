import { useEffect, useRef } from 'react';
import { useMedia } from '@/hooks/useMedia';
import { X } from 'lucide-react';
import { useApp } from '@/store/app';
import { Button } from '@/components/ui/button';
import { MediaPanel } from './MediaPanel';
import { Inspector } from './Inspector';

/**
 * Kolom kanan 35%: Media (atas) + Inspektur Kata (bawah).
 * Desktop: sticky. Di bawah 1024 px: bottom sheet tanpa layar gelap, duduk di atas dock
 * (dock tetap terlihat dan bisa dipakai). Selalu terpasang agar pemutar tidak berhenti.
 * Tutup: tombol ×, Esc, atau geser pegangan ke bawah.
 */
export function Companion() {
  const open = useApp((s) => s.drawer);
  const close = () => useApp.getState().setDrawer(false);
  const desktop = useMedia('(min-width: 1024px)');
  const sheet = useRef<HTMLElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);

  // Geser pegangan ke bawah untuk menutup.
  const onDown = (e: React.PointerEvent) => {
    drag.current = { y: e.clientY, dy: 0 };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !sheet.current) return;
    d.dy = Math.max(0, e.clientY - d.y);
    sheet.current.style.transform = `translateY(${d.dy}px)`;
    sheet.current.style.transition = 'none';
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!sheet.current) return;
    sheet.current.style.transform = '';
    sheet.current.style.transition = '';
    if (d && d.dy > 80) close();
  };

  useEffect(() => {
    const mq = matchMedia('(min-width: 1024px)');
    const on = () => mq.matches && useApp.getState().setDrawer(false);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  return (
    <aside
      ref={sheet}
      className="companion fixed inset-x-0 bottom-[var(--dock-h)] z-30 mx-auto flex max-h-[min(72dvh,calc(100dvh-var(--dock-h)-64px))] w-full max-w-[640px] flex-col overflow-hidden rounded-t-xl border border-b-0 border-hairline bg-ground shadow-[0_-12px_40px_rgb(var(--shadow-color)/0.18)] lg:sticky lg:top-[52px] lg:bottom-auto lg:z-0 lg:mx-0 lg:h-[calc(100dvh-52px-var(--dock-h))] lg:max-h-none lg:max-w-none lg:overflow-y-auto lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none"
      data-open={open}
      aria-label="Media dan Inspektur Kata"
      inert={!open && !desktop ? true : undefined}
    >
      <div
        className="flex shrink-0 touch-none flex-col items-center px-4 pt-2 lg:hidden"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <span className="h-1 w-10 rounded-full bg-hairline" aria-hidden />
        <div className="flex h-11 w-full items-center justify-between">
          <span className="text-[13px] font-semibold">Media & Inspektur Kata</span>
          <Button variant="ghost" size="icon" onClick={close} onPointerDown={(e) => e.stopPropagation()} aria-label="Tutup panel">
            <X />
          </Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-4 lg:overflow-visible lg:px-0 lg:pt-6">
        <MediaPanel />
        <Inspector />
      </div>
    </aside>
  );
}
