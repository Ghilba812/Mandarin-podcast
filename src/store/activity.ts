import { create } from 'zustand';
import * as store from '@/lib/db';
import { addTo, type Day } from '@/lib/activity';
import { today } from '@/lib/text';

interface ActivityState {
  days: Record<string, Day>;
  load: () => Promise<void>;
  /** Catat aktivitas hari ini. Ditulis ke IndexedDB secara berkelompok (maks tiap 3 dtk). */
  track: (patch: Partial<Day>) => void;
}

let pending: { date: string; patch: Partial<Day> } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function flush() {
  const p = pending;
  pending = null;
  timer = undefined;
  if (p) void store.addActivity(p.date, p.patch).catch(() => {});
}

export const useActivity = create<ActivityState>()((set, get) => ({
  days: {},
  async load() {
    try {
      set({ days: await store.listActivity() });
    } catch {
      /* penyimpanan tidak tersedia: riwayat kosong */
    }
  },
  track(patch) {
    const date = today();
    set({ days: { ...get().days, [date]: addTo(get().days[date], patch) } });
    if (pending && pending.date !== date) flush();
    pending = { date, patch: addTo(pending?.patch as Day | undefined, patch) };
    clearTimeout(timer);
    timer = setTimeout(flush, 3000);
  },
}));

if (typeof window !== 'undefined') addEventListener('pagehide', flush);

export const track = (patch: Partial<Day>) => useActivity.getState().track(patch);
