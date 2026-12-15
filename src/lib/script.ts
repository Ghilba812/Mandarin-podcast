/**
 * Deteksi aksara: karakter yang hanya ada di bentuk sederhana atau hanya di bentuk tradisional
 * (daftar karakter umum, bukan kamus lengkap). Hanya untuk peringatan; tidak pernah mengonversi.
 */
const SIMP_RAW =
  '这们个来时说国会对学过还么发经问见现长话东车书门马鱼鸟买卖开关电视听读写语认识让请谢该员钱银铁错题颜间难欢爱样边进运动给红绿蓝饭馆机场飞汉韩为义乐习乡乱争亏亚产亲亿仅从仓仪价众优伞传伤伦伟体侧侨俩债倾偿储儿党兰兴养兽内册军农冻凤凭凯击则刚创删别剂剧劝办务劳势区医华协单卢卫却厂厅历压厕厨县参双变叙号叹吓吗启吴呜咏响哑哗唤啸喷嘱团园围图圆圣坏块坚坛坝坟坠垄垒垦执扩扫扬扰抚抢护报担拟拥拦择挂挡挣挤挥损换据掷搁摄摆摇撑敌数斋无旧旷昼显晋晒晓晕暂杀杂权条杨极构枪柜档桥检楼横欧歼毁毕气汇汤沟没沪泪泽洁洒浅浆测浏济浑浓涂涛润涨渊渐温湾湿满滚滞滤滥潜灭灯灵灾灿炉点炼烂烛烟烦烧热焕爷牵犹狮独狭猎献环玛琐画畅疗疮疯痒瘫皱盏盐监盖盘睁矫矿码砖础硕确碍礼祷祸离种积称稳穷窃窍竞笔笼筑筹签简粮紧纠纤约级纪纫纬纯纱纲纳纵纷纸纹纺纽线练组绅细织终绊绍绑绒结绕绘络绝绞统绢绣继绩绪续绳维绵综绸缀缓编缘缠缩罚罢羁翘耸联聪肃肠肤肿胀胁胆胶脉脏脑脚脱脸腾舆舰舱艰艺节芦苍苏苹茎荐荣药莱获萝营萧虑虽虾蚁蛮蜡补袄装观规觉览觅计订讨训议讯记讲讳许论设访证评诉诊词译试诗诚诞询详误诸诺课谁调谅谈谊谋谎谐谓谜谣谨谱贝负贡财责贤败货质贩贪贫购贯贴贵贷贸费贺赁资赋赌赏赐赔赖赚赛赞赠赵赶趋跃践踪轨转轮软轰轻载较辆辈辉辑输辞辩达迁迈远违连迟适选递逊逻遗遥邓邮邻郑酱酿释鉴针钓钟钢钥钻铃铅铺链销锁锅锐锡锦键镇镜闪闭闯闲闷闹闻阀阅阔队阳阴阵阶际陆陈险随隐雾静页顶项顺须顽顾顿预领频额风飘饮饰饱饲饼驱驶驻驾验骂骑骗鲁鲜鸡鸣鸭鸽麦黄齐齿龙龟';
const TRAD_RAW =
  '這們個來時說國會對學過還麼發後經問見現長話東車書門馬魚鳥買賣開關電視聽讀寫語認識讓請謝該員錢銀鐵錯題顏間難歡愛樣邊進運動給紅綠藍飯館機場飛漢韓為義樂習鄉亂爭虧亞產親億僅從倉儀價眾優傘傳傷倫偉體側僑倆債傾償儲兒黨蘭興養獸內冊軍農凍鳳憑凱擊則剛創刪別劑劇勸辦務勞勢區醫華協單盧衛卻廠廳歷壓廁廚縣參雙變敘號嘆嚇嗎啟吳嗚詠響啞嘩喚嘯噴囑團園圍圖圓聖壞塊堅壇壩墳墜壟壘墾執擴掃揚擾撫搶護報擔擬擁攔擇掛擋掙擠揮損換據擲擱攝擺搖撐敵數齋無舊曠晝顯晉曬曉暈暫殺雜權條楊極構槍櫃檔橋檢樓橫歐殲毀畢氣匯湯溝沒滬淚澤潔灑淺漿測瀏濟渾濃塗濤潤漲淵漸溫灣濕滿滾滯濾濫潛滅燈靈災燦爐點煉爛燭煙煩燒熱煥爺牽猶獅獨狹獵獻環瑪瑣畫暢療瘡瘋癢癱皺盞鹽監蓋盤睜矯礦碼磚礎碩確礙禮禱禍離種積稱穩窮竊竅競筆籠築籌簽簡糧緊糾纖約級紀紉緯純紗綱納縱紛紙紋紡紐線練組紳細織終絆紹綁絨結繞繪絡絕絞統絹繡繼績緒續繩維綿綜綢綴緩編緣纏縮罰罷羈翹聳聯聰肅腸膚腫脹脅膽膠脈髒腦腳脫臉騰輿艦艙艱藝節蘆蒼蘇蘋莖薦榮藥萊獲蘿營蕭慮雖蝦蟻蠻蠟補襖裝觀規覺覽覓計訂討訓議訊記講諱許論設訪證評訴診詞譯試詩誠誕詢詳誤諸諾課誰調諒談誼謀謊諧謂謎謠謹譜貝負貢財責賢敗貨質販貪貧購貫貼貴貸貿費賀賃資賦賭賞賜賠賴賺賽贊贈趙趕趨躍踐蹤軌轉輪軟轟輕載較輛輩輝輯輸辭辯達遷邁遠違連遲適選遞遜邏遺遙鄧郵鄰鄭醬釀釋鑑針釣鐘鋼鑰鑽鈴鉛鋪鏈銷鎖鍋銳錫錦鍵鎮鏡閃閉闖閒悶鬧聞閥閱闊隊陽陰陣階際陸陳險隨隱霧靜頁頂項順須頑顧頓預領頻額風飄飲飾飽飼餅驅駛駐駕驗罵騎騙魯鮮雞鳴鴨鴿麥黃齊齒龍龜';

const simpSet = new Set(Array.from(SIMP_RAW));
const tradSet = new Set(Array.from(TRAD_RAW));
// Karakter yang muncul di kedua daftar tidak bisa membedakan; buang.
for (const c of [...simpSet]) if (tradSet.has(c)) {
  simpSet.delete(c);
  tradSet.delete(c);
}

export type ScriptKind = 'sederhana' | 'tradisional' | 'campuran' | 'tidak-jelas';
export interface ScriptReport {
  kind: ScriptKind;
  simp: number;
  trad: number;
  /** Contoh karakter tradisional yang ditemukan (maks 8). */
  samples: string[];
}

export function detectScript(text: string): ScriptReport {
  let simp = 0;
  let trad = 0;
  const samples = new Set<string>();
  for (const c of text) {
    if (simpSet.has(c)) simp++;
    else if (tradSet.has(c)) {
      trad++;
      if (samples.size < 8) samples.add(c);
    }
  }
  const kind: ScriptKind = trad >= 2 && simp >= 2 ? 'campuran' : trad >= 2 ? 'tradisional' : simp > 0 ? 'sederhana' : 'tidak-jelas';
  return { kind, simp, trad, samples: [...samples] };
}

/** Kalimat peringatan untuk pengguna, atau null bila tidak perlu. */
export function scriptWarning(r: ScriptReport): string | null {
  if (r.kind === 'tradisional')
    return `Teks memakai hanzi tradisional (mis. ${r.samples.slice(0, 4).join(' ')}). Aplikasi tidak mengonversi otomatis; kata di Bank Kata akan tersimpan dalam bentuk tradisional.`;
  if (r.kind === 'campuran')
    return `Teks mencampur hanzi sederhana dan tradisional (tradisional: ${r.samples.slice(0, 4).join(' ')}). Periksa sumbernya; status kata bisa terpecah untuk kata yang sama.`;
  return null;
}
