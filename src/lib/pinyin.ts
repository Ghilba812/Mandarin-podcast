/**
 * Pinyin: pecah ke suku kata + nada. Menerima diakritik (mā), angka (ma1, ma5/ma0 = netral),
 * ü / v / u:, dan teks tanpa nada (nada = null, tidak dinilai).
 */

const SYL = `a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cen ceng
cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo
da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng er
fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo
ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun
ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo
la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lv lve
ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu
na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nv nve o ou
pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun
ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo sa sai san sang sao se sen seng
sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo
ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu
xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun
za zai zan zang zao ze zei zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo
zi zong zou zu zuan zui zun zuo`;

export const SYLLABLES = new Set(SYL.split(/\s+/).filter(Boolean));
const MAX = 6;

const MARKS: Record<string, [string, number]> = {};
for (const [base, row] of [
  ['a', 'āáǎà'],
  ['e', 'ēéěè'],
  ['i', 'īíǐì'],
  ['o', 'ōóǒò'],
  ['u', 'ūúǔù'],
  ['v', 'ǖǘǚǜ'],
] as const)
  Array.from(row).forEach((c, k) => (MARKS[c] = [base, k + 1]));

/** 1–4, 5 = netral, null = tidak ditulis (masukan tanpa nada sama sekali). */
export type Tone = 1 | 2 | 3 | 4 | 5 | null;
export interface Syllable {
  /** Suku kata tanpa nada, ü ditulis v. */
  base: string;
  tone: Tone;
}

/** Pecah satu potongan huruf jadi suku kata (jumlah suku kata paling sedikit). null bila tidak bisa. */
function split(s: string): [number, number][] | null {
  const n = s.length;
  const best: (number | null)[] = Array(n + 1).fill(null);
  const from: number[] = Array(n + 1).fill(-1);
  best[0] = 0;
  for (let i = 0; i < n; i++) {
    if (best[i] == null) continue;
    for (let l = 1; l <= MAX && i + l <= n; l++) {
      const piece = s.slice(i, i + l);
      // erhua: "r" di akhir menempel ke suku kata sebelumnya (diǎnr)
      if (!SYLLABLES.has(piece) && !(piece.endsWith('r') && SYLLABLES.has(piece.slice(0, -1)) && i + l === n)) continue;
      const c = best[i]! + 1;
      if (best[i + l] == null || c < best[i + l]!) {
        best[i + l] = c;
        from[i + l] = i;
      }
    }
  }
  if (best[n] == null) return null;
  const out: [number, number][] = [];
  for (let j = n; j > 0; j = from[j]) out.unshift([from[j], j]);
  return out;
}

/**
 * Pinyin → suku kata. Spasi, apostrof, tanda hubung, tanda baca, dan angka nada memisahkan potongan.
 * Bila masukan memakai nada di mana pun, suku kata tanpa tanda dianggap netral (5);
 * bila tidak ada nada sama sekali, nada = null. Mengembalikan null bila ada huruf yang bukan pinyin.
 */
export function syllables(input: string): Syllable[] | null {
  const s = String(input).toLowerCase().replace(/u:/g, 'v').replace(/ü/g, 'v').normalize('NFC');
  const chunks: { letters: string; tones: number[]; digit: number | null }[] = [];
  let cur = { letters: '', tones: [] as number[], digit: null as number | null };
  let anyTone = false;
  const flush = () => {
    if (cur.letters) chunks.push(cur);
    cur = { letters: '', tones: [], digit: null };
  };
  for (const ch of s) {
    const mark = MARKS[ch];
    if (mark) {
      cur.letters += mark[0];
      cur.tones.push(mark[1]);
      anyTone = true;
    } else if (ch >= 'a' && ch <= 'z') {
      cur.letters += ch;
      cur.tones.push(0);
    } else if (ch >= '0' && ch <= '5') {
      if (cur.letters) {
        cur.digit = ch === '0' ? 5 : Number(ch);
        anyTone = true;
      }
      flush();
    } else flush();
  }
  flush();

  const out: Syllable[] = [];
  for (const c of chunks) {
    const parts = split(c.letters);
    if (!parts) return null;
    parts.forEach(([a, b], k) => {
      const marked = c.tones.slice(a, b).find((t) => t > 0);
      const digit = k === parts.length - 1 ? c.digit : null;
      const tone = (marked ?? digit ?? (anyTone ? 5 : null)) as Tone;
      out.push({ base: c.letters.slice(a, b), tone });
    });
  }
  return out;
}

const VOWELS = 'aeiouv';
/** Suku kata + nada → bentuk diakritik standar (a/e dulu, lalu o dalam "ou", lalu vokal terakhir). */
export function withMark(base: string, tone: Tone): string {
  const b = base;
  if (!tone || tone === 5) return b.replace(/v/g, 'ü');
  let at = b.search(/[ae]/);
  if (at < 0) at = b.indexOf('ou');
  if (at < 0) for (let i = b.length - 1; i >= 0; i--) if (VOWELS.includes(b[i])) {
    at = i;
    break;
  }
  if (at < 0) return b;
  const ch = b[at];
  const row = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', v: 'ǖǘǚǜ' }[ch as 'a']!;
  return (b.slice(0, at) + Array.from(row)[tone - 1] + b.slice(at + 1)).replace(/v/g, 'ü');
}

export const TONE_NAME: Record<number, string> = { 1: 'nada 1', 2: 'nada 2', 3: 'nada 3', 4: 'nada 4', 5: 'netral' };
