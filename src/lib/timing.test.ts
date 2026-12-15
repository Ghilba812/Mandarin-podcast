import { describe, expect, it } from 'vitest';
import { type Span, changed, history, issues, nudge, push, redo, setAt, tap, undo } from './timing';

const ts: Span[] = [
  { s: 1, e: 3 },
  { s: 3, e: 5 },
  { s: null, e: null },
];

describe('editor timestamp', () => {
  it('geser ±0,1 dibulatkan, tidak negatif, nilai kosong tetap', () => {
    expect(nudge(ts, 0, 's', 0.1)[0].s).toBe(1.1);
    expect(nudge(ts, 0, 's', -5)[0].s).toBe(0);
    expect(nudge(ts, 2, 's', 0.1)).toBe(ts);
    expect(nudge(nudge(ts, 1, 'e', 0.1), 1, 'e', 0.2)[1].e).toBe(5.3);
  });
  it('tap: isi awal kalimat dan akhir kalimat sebelumnya', () => {
    const r = tap(ts, 2, 6.234);
    expect(r.p).toBe(3);
    expect(r.ts[2].s).toBe(6.23);
    expect(r.ts[1].e).toBe(6.23);
    expect(tap(ts, 3, 1).p).toBe(3);
  });
  it('validasi: kosong, terbalik, tumpang tindih, mundur — tidak diperbaiki otomatis', () => {
    expect(issues(ts)).toEqual([{ i: 2, kind: 'kosong' }]);
    expect(issues([{ s: 2, e: 2 }]).map((x) => x.kind)).toEqual(['terbalik']);
    expect(issues([{ s: 1, e: 4 }, { s: 3, e: 5 }]).map((x) => x.kind)).toEqual(['tumpang']);
    expect(issues([{ s: 5, e: 6 }, { s: 3, e: 4 }]).map((x) => x.kind)).toEqual(['mundur']);
    expect(issues([{ s: 1, e: 3.02 }, { s: 3, e: 4 }])).toEqual([]); // toleransi 0,05
  });
  it('undo/redo', () => {
    let h = history(ts);
    h = push(h, setAt(h.now, 0, 's', 0.5));
    h = push(h, setAt(h.now, 0, 's', 0.7));
    expect(h.now[0].s).toBe(0.7);
    h = undo(h);
    expect(h.now[0].s).toBe(0.5);
    h = undo(undo(h));
    expect(h.now).toBe(ts);
    h = redo(h);
    expect(h.now[0].s).toBe(0.5);
    h = push(h, setAt(h.now, 1, 'e', 9));
    expect(h.future).toEqual([]);
    expect(changed(h.now, ts)).toBe(2);
  });
});
