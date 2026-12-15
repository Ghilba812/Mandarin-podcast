import { describe, expect, it } from 'vitest';
import { alignLines, applyTimes, matchKey, parseStamp, parseSubtitle } from './subtitle';

describe('parseStamp', () => {
  it.each([
    ['00:01:02,500', 62.5],
    ['01:02.5', 62.5],
    ['1:02', 62],
    ['1:00:00', 3600],
    ['62', 62],
    ['abc', null],
  ])('%s → %s', (v, t) => expect(parseStamp(v)).toBe(t));
});

describe('parseSubtitle', () => {
  it('SRT', () => {
    const srt = `1
00:00:01,000 --> 00:00:03,500
五年前，

2
00:00:03,500 --> 00:00:06,000
我还在<i>日本</i>留学。
`;
    expect(parseSubtitle(srt)).toEqual([
      { s: 1, e: 3.5, text: '五年前，' },
      { s: 3.5, e: 6, text: '我还在日本留学。' },
    ]);
  });

  it('WebVTT dengan header dan pengaturan posisi', () => {
    const vtt = `WEBVTT
Kind: captions
Language: zh-Hans

00:00:01.000 --> 00:00:03.000 align:start position:0%
那时候疫情

00:00:03.000 --> 00:00:05.000
刚刚开始不久
`;
    expect(parseSubtitle(vtt).map((c) => [c.s, c.text])).toEqual([
      [1, '那时候疫情'],
      [3, '刚刚开始不久'],
    ]);
  });

  it('panel transkrip YouTube: timestamp di baris sendiri', () => {
    const yt = `0:00
大家好
0:05
5 seconds
欢迎收听
茶歇中文
1:02:03
再见`;
    expect(parseSubtitle(yt)).toEqual([
      { s: 0, e: null, text: '大家好' },
      { s: 5, e: null, text: '欢迎收听 茶歇中文' },
      { s: 3723, e: null, text: '再见' },
    ]);
  });

  it('panel transkrip YouTube: timestamp di awal baris', () => {
    expect(parseSubtitle('0:12 我在大学宿舍里\n0:15 开始做播客').map((c) => c.s)).toEqual([12, 15]);
  });

  it('teks tanpa timestamp → kosong', () => expect(parseSubtitle('你好\n谢谢')).toEqual([]));
});

describe('matchKey', () => {
  it('buang tanda baca dan spasi, latin jadi huruf kecil', () =>
    expect(matchKey('那时候 COVID 疫情，刚刚开始！')).toBe('那时候covid疫情刚刚开始'));
});

describe('alignLines', () => {
  const cues = [
    { s: 10, e: 14, text: '五年前，我还在日本留学。' },
    { s: 14, e: 20, text: '那时候covid疫情刚刚开始不久。' },
    { s: 20, e: 25, text: '我在大学宿舍里开始做茶歇中文播客。' },
  ];

  it('kalimat sama persis dengan potongan', () => {
    const r = alignLines(cues.map((c) => ({ zh: c.text })), cues);
    expect(r.times).toEqual([
      { s: 10, e: 14 },
      { s: 14, e: 20 },
      { s: 20, e: 25 },
    ]);
    expect(r.coverage).toBe(100);
  });

  it('pembagian kalimat berbeda dari potongan subtitle', () => {
    const r = alignLines([{ zh: '五年前，' }, { zh: '我还在日本留学。那时候covid疫情' }, { zh: '刚刚开始不久。' }], cues);
    expect(r.times[0]?.s).toBe(10);
    expect(r.times[1]?.s).toBeGreaterThan(11);
    expect(r.times[1]?.s).toBeLessThan(12);
    expect(r.times[2]?.s).toBeGreaterThan(14);
    expect(r.times[2]?.e).toBe(20);
  });

  it('intro panjang di subtitle yang tidak ada di pelajaran dilewati', () => {
    const intro = { s: 0, e: 10, text: '大家好欢迎收听今天我们聊一个很有意思的话题请大家坐好我们马上开始吧'.repeat(4) };
    const r = alignLines([{ zh: '五年前，我还在日本留学。' }], [intro, ...cues]);
    expect(r.times[0]).toEqual({ s: 10, e: 14 });
  });

  it('kalimat yang tidak ada di subtitle = null, sisanya tetap cocok', () => {
    const r = alignLines([{ zh: '五年前，我还在日本留学。' }, { zh: '这句话完全没有出现过。' }, { zh: '我在大学宿舍里开始做茶歇中文播客。' }], cues);
    expect(r.times[1]).toBeNull();
    expect(r.times[2]).toEqual({ s: 20, e: 25 });
    expect(r.matched).toBe(2);
  });

  it('salah ketik kecil masih cocok', () => {
    const r = alignLines([{ zh: '我在大学宿舍开始作茶歇中文播客' }], cues);
    expect(r.times[0]?.s).toBe(20);
  });

  it('waktu tidak tumpang tindih', () => {
    const r = alignLines([{ zh: '五年前我还在日本留学那时候' }, { zh: '那时候covid疫情' }], cues);
    const [a, b] = r.times;
    expect(a && b && a.e <= b.s).toBe(true);
  });
});

describe('applyTimes', () => {
  it('ganti yang ketemu, pertahankan sisanya', () => {
    const lines = [
      { s: 1, e: 2, zh: 'a' },
      { s: null, e: null, zh: 'b' },
    ];
    expect(applyTimes(lines, [null, { s: 5, e: 6 }])).toEqual([
      { s: 1, e: 2, zh: 'a' },
      { s: 5, e: 6, zh: 'b' },
    ]);
  });
});
