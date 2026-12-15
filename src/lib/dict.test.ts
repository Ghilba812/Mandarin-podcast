import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { dictInfo, installDict, lookup, removeDict } from './dict';

const SAMPLE = [
  '# CC-CEDICT',
  '工廠 工厂 [gong1 chang3] /factory/CL:家[jia1],座[zuo4]/',
  '工 工 [gong1] /work/worker/',
  '廠 厂 [chang3] /factory/yard/',
  '你好 你好 [ni3 hao3] /hello/hi/',
  ...Array.from({ length: 10 }, (_, k) => `字${k} 字${k} [zi4] /test ${k}/`),
].join('\n');

describe('kamus lokal', () => {
  it('pasang, cari (sederhana/tradisional/per karakter), hapus', async () => {
    expect(await dictInfo()).toBeNull();
    const n = await installDict(SAMPLE, 'uji.u8');
    expect(n).toBe(14);
    expect((await dictInfo())?.count).toBe(14);
    expect((await lookup('工厂')).items[0].py).toBe('gōng chǎng');
    expect((await lookup('工廠')).exact).toBe(true);
    const per = await lookup('工厂你');
    expect(per.exact).toBe(false);
    expect(per.items.map((e) => e.s)).toEqual(['工', '厂']);
    await removeDict();
    expect(await dictInfo()).toBeNull();
  });
  it('menolak file yang bukan CC-CEDICT', async () => {
    await expect(installDict('halo\ndunia', 'x.txt')).rejects.toThrow(/CC-CEDICT/);
  });
});
