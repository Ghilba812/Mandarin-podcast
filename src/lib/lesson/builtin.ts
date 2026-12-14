import type { Lesson } from '../types';

/**
 * Episode bawaan "Teh Sore Mandarin" (suara mesin / TTS).
 * Format ringkas: kata dipisah ";", tiap kata "hanzi|pinyin|arti"; tanda baca tanpa "|".
 */
type Episode = { c: string; p: string; i: string; s: [string, string][] };

const EPISODES: Episode[] = [
{c:"我的工作",p:"wǒ de gōngzuò",i:"Pekerjaan saya",s:[
["欢迎|huānyíng|selamat datang;收听|shōutīng|mendengarkan;今天|jīntiān|hari ini;的|de|(partikel milik);节目|jiémù|acara;。","Selamat datang di acara hari ini."],
["我|wǒ|saya;是|shì|adalah;一|yì|satu;名|míng|(kata bantu orang);采购员|cǎigòuyuán|staf pembelian;。","Saya seorang staf pembelian."],
["我|wǒ|saya;每天|měitiān|setiap hari;都|dōu|selalu;要|yào|harus;联系|liánxì|menghubungi;很多|hěn duō|banyak;供应商|gōngyìngshāng|pemasok;。","Setiap hari saya harus menghubungi banyak pemasok."],
["有时候|yǒushíhou|kadang-kadang;他们|tāmen|mereka;的|de|(partikel milik);报价|bàojià|penawaran harga;太|tài|terlalu;高|gāo|tinggi;，;我|wǒ|saya;就|jiù|maka;要|yào|harus;跟|gēn|dengan;他们|tāmen|mereka;谈|tán|bernegosiasi;。","Kadang penawaran mereka terlalu tinggi, jadi saya harus bernegosiasi dengan mereka."],
["价格|jiàgé|harga;很|hěn|sangat;重要|zhòngyào|penting;，;但是|dànshì|tetapi;质量|zhìliàng|kualitas;更|gèng|lebih;重要|zhòngyào|penting;。","Harga itu penting, tetapi kualitas lebih penting."],
["下班|xiàbān|pulang kerja;以后|yǐhòu|setelah;，;我|wǒ|saya;喜欢|xǐhuan|suka;喝|hē|minum;一|yì|satu;杯|bēi|gelas;茶|chá|teh;。","Setelah pulang kerja, saya suka minum segelas teh."],
["这|zhè|ini;是|shì|adalah;我|wǒ|saya;一天|yì tiān|sehari;中|zhōng|di antara;最|zuì|paling;放松|fàngsōng|santai;的|de|(partikel);时间|shíjiān|waktu;。","Ini waktu paling santai dalam sehari saya."]]},
{c:"去工厂考察",p:"qù gōngchǎng kǎochá",i:"Survei ke pabrik",s:[
["上|shàng|lalu;个|ge|(kata bantu);星期|xīngqī|minggu;，;我|wǒ|saya;和|hé|dan;同事|tóngshì|rekan kerja;去|qù|pergi;了|le|(sudah);一|yì|satu;家|jiā|(kata bantu usaha);工厂|gōngchǎng|pabrik;。","Minggu lalu saya dan rekan kerja pergi ke sebuah pabrik."],
["这|zhè|ini;家|jiā|(kata bantu usaha);工厂|gōngchǎng|pabrik;在|zài|berada di;雅加达|Yǎjiādá|Jakarta;，;生产|shēngchǎn|memproduksi;包装|bāozhuāng|kemasan;材料|cáiliào|bahan;。","Pabrik ini ada di Jakarta dan memproduksi bahan kemasan."],
["老板|lǎobǎn|pemilik usaha;带|dài|mengajak;我们|wǒmen|kami;参观|cānguān|berkeliling melihat;了|le|(sudah);车间|chējiān|area produksi;和|hé|dan;仓库|cāngkù|gudang;。","Pemiliknya mengajak kami melihat area produksi dan gudang."],
["我|wǒ|saya;拍|pāi|memotret;了|le|(sudah);很多|hěn duō|banyak;照片|zhàopiàn|foto;，;还|hái|juga;记录|jìlù|mencatat;了|le|(sudah);他们|tāmen|mereka;的|de|(partikel milik);产能|chǎnnéng|kapasitas produksi;。","Saya mengambil banyak foto dan juga mencatat kapasitas produksi mereka."],
["工厂|gōngchǎng|pabrik;很|hěn|sangat;干净|gānjìng|bersih;，;工人|gōngrén|pekerja;也|yě|juga;很|hěn|sangat;专业|zhuānyè|profesional;。","Pabriknya bersih, pekerjanya juga profesional."],
["回来|huílai|kembali;以后|yǐhòu|setelah;，;我|wǒ|saya;要|yào|harus;写|xiě|menulis;一|yí|satu;份|fèn|(kata bantu dokumen);考察|kǎochá|survei;报告|bàogào|laporan;。","Setelah kembali, saya harus menulis satu laporan survei."]]},
{c:"喝茶",p:"hē chá",i:"Minum teh",s:[
["中国人|Zhōngguó rén|orang Tiongkok;很|hěn|sangat;喜欢|xǐhuan|suka;喝|hē|minum;茶|chá|teh;。","Orang Tiongkok sangat suka minum teh."],
["常见|chángjiàn|umum;的|de|(partikel);有|yǒu|ada;绿茶|lǜchá|teh hijau;、;红茶|hóngchá|teh hitam;和|hé|dan;乌龙茶|wūlóngchá|teh oolong;。","Yang umum ada teh hijau, teh hitam, dan teh oolong."],
["红茶|hóngchá|teh hitam;的|de|(partikel milik);字面|zìmiàn|harfiah;意思|yìsi|arti;是|shì|adalah;“;红色|hóngsè|merah;的|de|(partikel);茶|chá|teh;”;。","Arti harfiah 红茶 adalah \"teh merah\"."],
["泡|pào|menyeduh;茶|chá|teh;的|de|(partikel);时候|shíhou|saat;，;水|shuǐ|air;不|bù|tidak;能|néng|boleh;太|tài|terlalu;烫|tàng|panas;。","Saat menyeduh teh, airnya tidak boleh terlalu panas."],
["朋友|péngyou|teman;来|lái|datang;家里|jiāli|ke rumah;，;主人|zhǔrén|tuan rumah;一般|yìbān|biasanya;会|huì|akan;先|xiān|lebih dulu;倒|dào|menuangkan;茶|chá|teh;。","Kalau teman datang ke rumah, tuan rumah biasanya menuangkan teh lebih dulu."],
["喝茶|hē chá|minum teh;不|bù|tidak;只是|zhǐshì|hanya;为了|wèile|untuk;解渴|jiěkě|menghilangkan haus;，;也|yě|juga;是|shì|adalah;一种|yì zhǒng|semacam;聊天|liáotiān|mengobrol;的|de|(partikel);方式|fāngshì|cara;。","Minum teh bukan hanya untuk menghilangkan haus, tetapi juga cara untuk mengobrol."]]},
{c:"在莫罗瓦利生活",p:"zài Mòluówǎlì shēnghuó",i:"Hidup di Morowali",s:[
["中苏拉威西|Zhōng Sūlāwēixī|Sulawesi Tengah;有|yǒu|ada;一个|yí ge|sebuah;地方|dìfang|tempat;叫|jiào|bernama;莫罗瓦利|Mòluówǎlì|Morowali;。","Di Sulawesi Tengah ada sebuah tempat bernama Morowali."],
["这里|zhèlǐ|di sini;有|yǒu|ada;一个|yí ge|sebuah;很|hěn|sangat;大|dà|besar;的|de|(partikel);工业园区|gōngyè yuánqū|kawasan industri;。","Di sini ada sebuah kawasan industri yang sangat besar."],
["园区|yuánqū|kawasan;里|lǐ|di dalam;有|yǒu|ada;很多|hěn duō|banyak;中国|Zhōngguó|Tiongkok;同事|tóngshì|rekan kerja;，;所以|suǒyǐ|jadi;中文|Zhōngwén|bahasa Mandarin;非常|fēicháng|sangat;有用|yǒuyòng|berguna;。","Di dalam kawasan ada banyak rekan kerja dari Tiongkok, jadi bahasa Mandarin sangat berguna."],
["这里|zhèlǐ|di sini;的|de|(partikel milik);天气|tiānqì|cuaca;很|hěn|sangat;热|rè|panas;，;下午|xiàwǔ|sore;常常|chángcháng|sering;下雨|xià yǔ|hujan;。","Cuaca di sini panas, dan sore hari sering hujan."],
["周末|zhōumò|akhir pekan;的|de|(partikel);时候|shíhou|saat;，;很多|hěn duō|banyak;人|rén|orang;喜欢|xǐhuan|suka;去|qù|pergi;海边|hǎibiān|tepi pantai;散步|sànbù|jalan-jalan;。","Saat akhir pekan, banyak orang suka jalan-jalan ke pantai."],
["虽然|suīrán|walaupun;离|lí|dari;家|jiā|rumah;很|hěn|sangat;远|yuǎn|jauh;，;但是|dànshì|tetapi;生活|shēnghuó|kehidupan;很|hěn|sangat;充实|chōngshí|penuh;。","Walaupun jauh dari rumah, hidup di sini terasa penuh."]]},
{c:"怎么学中文",p:"zěnme xué Zhōngwén",i:"Cara belajar Mandarin",s:[
["很多|hěn duō|banyak;人|rén|orang;觉得|juéde|merasa;中文|Zhōngwén|bahasa Mandarin;很|hěn|sangat;难|nán|sulit;。","Banyak orang merasa bahasa Mandarin sulit."],
["其实|qíshí|sebenarnya;，;多|duō|banyak;听|tīng|mendengar;是|shì|adalah;最|zuì|paling;好|hǎo|baik;的|de|(partikel);方法|fāngfǎ|metode;之一|zhī yī|salah satu;。","Sebenarnya, banyak mendengar adalah salah satu cara terbaik."],
["你|nǐ|kamu;不|bú|tidak;用|yòng|perlu;每|měi|setiap;个|ge|(kata bantu);字|zì|karakter;都|dōu|semua;听懂|tīngdǒng|paham saat dengar;。","Kamu tidak perlu paham setiap karakter."],
["先|xiān|pertama;听|tīng|dengar;大概|dàgài|garis besar;的|de|(partikel);意思|yìsi|maksud;，;然后|ránhòu|lalu;慢慢|mànmàn|pelan-pelan;注意|zhùyì|memperhatikan;细节|xìjié|detail;。","Dengar dulu maksud garis besarnya, lalu pelan-pelan perhatikan detailnya."],
["开车|kāichē|menyetir;、;做饭|zuòfàn|memasak;、;走路|zǒulù|berjalan;的|de|(partikel);时候|shíhou|saat;，;都|dōu|semua;可以|kěyǐ|bisa;听|tīng|mendengar;。","Saat menyetir, memasak, atau berjalan, kamu bisa tetap mendengar."],
["每天|měitiān|setiap hari;听|tīng|dengar;二十|èrshí|dua puluh;分钟|fēnzhōng|menit;，;三个月|sān ge yuè|tiga bulan;以后|yǐhòu|kemudian;你|nǐ|kamu;会|huì|akan;发现|fāxiàn|menyadari;自己|zìjǐ|diri sendiri;进步|jìnbù|maju;了|le|(sudah);。","Dengar dua puluh menit setiap hari, tiga bulan kemudian kamu akan sadar dirimu sudah maju."]]}
];

export const BUILTIN_LESSONS: Lesson[] = EPISODES.map((e, n) => ({
  id: `B${n}`,
  builtin: true,
  v: 1,
  title: `${e.c} · ${e.i}`,
  level: 'HSK 2–3',
  summary: 'Cerita pendek bawaan, dibacakan suara mesin.',
  source: { type: 'tts' },
  lines: e.s.map(([z, tr]) => {
    const k = z.split(';').map((x) => x.split('|'));
    return {
      s: null,
      e: null,
      zh: k.map((x) => x[0]).join(''),
      py: k.filter((x) => x.length > 2).map((x) => x[1]).join(' '),
      tr,
      group: 0,
      w: k.map((x) => (x.length > 2 ? [x[0], x[1], x[2]] : [x[0]])),
    };
  }),
}));
