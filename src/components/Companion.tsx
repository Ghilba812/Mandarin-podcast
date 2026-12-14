import { useEffect } from 'react';
import { useMedia } from '@/hooks/useMedia';
import { X } from 'lucide-react';
import { useApp } from '@/store/app';
import { Button } from '@/components/ui/button';
import { MediaPanel } from './MediaPanel';
import { Inspector } from './Inspector';

/**
 * Kolom kanan 35%: Media (atas) + Inspektur Kata (bawah).
 * Desktop: sticky. Di bawah 1024 px: drawer dari kanan; tetap terpasang agar pemutar tidak berhenti.
 */
export function Companion() {
  const open = useApp((s) => s.drawer);
  const close = () => useApp.getState().setDrawer(false);
  const desktop = useMedia('(min-width: 1024px)');

  useEffect(() => {
    const mq = matchMedia('(min-width: 1024px)');
    const on = () => mq.matches && useApp.getState().setDrawer(false);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-[rgb(17_17_17/0.32)] lg:hidden" onClick={close} aria-hidden />
      )}
      <aside
        className="companion fixed inset-y-0 right-0 z-30 flex w-[min(420px,100%)] flex-col overflow-y-auto border-l border-hairline bg-ground pb-[calc(var(--dock-h)+16px)] lg:sticky lg:top-[52px] lg:z-0 lg:h-[calc(100dvh-52px-var(--dock-h))] lg:w-auto lg:border-l-0 lg:bg-transparent lg:pb-4"
        data-open={open}
        aria-label="Media dan Inspektur Kata"
        inert={!open && !desktop ? true : undefined}
      >
        <div className="flex h-[52px] shrink-0 items-center justify-between px-4 lg:hidden">
          <span className="text-[13px] font-semibold">Media & Inspektur Kata</span>
          <Button variant="ghost" size="icon" onClick={close} aria-label="Tutup panel">
            <X />
          </Button>
        </div>
        <div className="flex flex-col gap-4 px-4 lg:px-0 lg:pt-6">
          <MediaPanel />
          <Inspector />
        </div>
      </aside>
    </>
  );
}
