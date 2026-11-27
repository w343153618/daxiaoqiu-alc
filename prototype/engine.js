/* PROTOTYPE (throwaway) · O/U live desk
   engine.js: sample fixtures, live match simulation, a Crown-style O/U market,
   the pricing model, signal rules, ledger maths and app state.
   Everything here is SAMPLE DATA. In production each value comes from the
   thscore endpoint named next to it (doc ids from thscore.info/doc). */
(function () {
  'use strict';
  const OU = (window.OU = {});
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const pois = (r, l) => { if (l <= 0) return 0; const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; };
  const binom = (r, n, p) => { let k = 0; for (let i = 0; i < n; i++) if (r() < p) k++; return k; };
  const pmf = (l, kmax = 12) => { const o = []; let p = Math.exp(-Math.max(l, 1e-6)); for (let k = 0; k <= kmax; k++) { o.push(p); p *= l / (k + 1); } return o; };
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const r2 = (x) => Math.round(x * 100) / 100;
  OU.u = { clamp, rng, hashStr, pmf, pick, r2 };

  // ---------------------------------------------------------------- state
  const CLOCK0 = Date.UTC(2026, 10, 27, 14, 40); // 21:40 GMT+7
  const S = (OU.S = {
    page: 1, variant: 'hybrid', lang: 'zh', fmt: 'HK', lineStyle: 'split', upRed: null,
    focusId: 0, sel: 0, paused: false, tickMs: 6000, tick: 0, clock: CLOCK0,
    watch: new Set([0, 1, 3, 5]), filter: 'all', sort: 'min',
    alerts: [], muted: true, overlay: null, positions: [], settled: [], bankroll: 100000,
    ruleOn: {}, ruleState: {}, ticket: { side: 'over', stake: 1000 }, lastEvent: null,
  });
  OU.t = (en, zh) => (S.lang === 'zh' ? zh : en);
  OU.nm = (o) => (o ? (S.lang === 'zh' ? o.zh : o.en) : '');
  const t = OU.t;

  const pad = (n) => String(n).padStart(2, '0');
  OU.hhmm = (ms, sec) => { const d = new Date(ms + 7 * 3600e3); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + (sec ? ':' + pad(d.getUTCSeconds()) : ''); };

  // ---------------------------------------------------------------- formats
  OU.fmtLine = (L) => {
    if (L == null) return '–';
    const q = Math.round(L * 4);
    const s = (x) => String(+x.toFixed(2));
    if (S.lineStyle === 'split' && q % 2) return s(L - 0.25) + '/' + s(L + 0.25);
    return s(L);
  };
  OU.fmtOdds = (hk) => {
    if (hk == null || isNaN(hk)) return '–';
    switch (S.fmt) {
      case 'EU': return (1 + hk).toFixed(2);
      case 'MY': return (hk <= 1 ? hk : -1 / hk).toFixed(2);
      case 'ID': return (hk >= 1 ? hk : -1 / hk).toFixed(2);
      default: return hk.toFixed(2);
    }
  };
  OU.FORMATS = ['HK', 'MY', 'ID', 'EU'];

  // ---------------------------------------------------------------- time model
  // Effective clock e: 0..47 first half (45 + 2 added), 47..96 second half (45 + 4 added).
  const F = (e) => 0.85 * e + (0.35 * e * e) / 192; // goal-rate profile rises through the match
  const FT = F(96);
  OU.W = (e) => clamp((FT - F(clamp(e, 0, 96))) / FT, 0, 1);
  OU.W1 = (e) => clamp((F(47) - F(clamp(e, 0, 47))) / FT, 0, 1);
  const dm = (e) => (e <= 45 ? e : e <= 47 ? 45 : e <= 92 ? e - 2 : 90);
  OU.dmE = dm;
  OU.dm = (m) => (m.status === 'pre' ? 0 : dm(m.e));
  OU.toE = (min) => (min <= 45 ? min : min + 2);
  OU.minLabel = (m) => {
    if (m.status === 'pre') return OU.hhmm(m.ko);
    if (m.status === 'ht') return t('HT', '中场');
    if (m.status === 'ft') return t('FT', '完');
    const e = m.e;
    if (e <= 45) return e + "'";
    if (e <= 47) return '45+' + (e - 45) + "'";
    if (e <= 92) return e - 2 + "'";
    return '90+' + (e - 92) + "'";
  };
  OU.minsLeft = (m) => (m.status === 'pre' ? 90 : Math.max(0, 90 - dm(m.e)));

  // ---------------------------------------------------------------- Asian O/U maths
  const parts = (L) => (Math.round(L * 4) % 2 ? [L - 0.25, L + 0.25] : [L]);
  OU.parts = parts;
  OU.isQuarter = (L) => Math.round(L * 4) % 2 === 1;
  function ouW(pm, goals, L) {
    let W = 0, Lo = 0, P = 0;
    const ps = parts(L);
    for (let k = 0; k < pm.length; k++) {
      const T = goals + k;
      for (const x of ps) { const w = pm[k] / ps.length; if (T > x) W += w; else if (T < x) Lo += w; else P += w; }
    }
    return { W, Lo, P };
  }
  OU.ouW = ouW;
  // profit as a multiple of stake when the match ends with T total goals
  OU.settle = (side, L, odds, T) => {
    const ps = parts(L); let r = 0;
    for (const x of ps) { const s = side === 'over' ? Math.sign(T - x) : Math.sign(x - T); r += (s > 0 ? odds : s < 0 ? -1 : 0) / ps.length; }
    return r;
  };
  OU.outcome = (side, L, T) => {
    const v = OU.settle(side, L, 1, T);
    return v >= 0.99 ? 'win' : v > 0.01 ? 'half-win' : v > -0.01 ? 'push' : v > -0.99 ? 'half-loss' : 'loss';
  };
  // λ (remaining goals) implied by a de-margined O/U price
  function implied(goals, L, over, under) {
    const io = 1 / (1 + over), iu = 1 / (1 + under);
    const po = io / (io + iu);
    let lo = 0.001, hi = 7;
    for (let i = 0; i < 34; i++) {
      const mid = (lo + hi) / 2; const { W, Lo } = ouW(pmf(mid), goals, L);
      if (W / (W + Lo || 1e-9) < po) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  OU.implied = implied;
  OU.chooseLine = (lam, goals) => chooseLine(lam, goals, null);
  function quote(lam, goals, L, mg, r) {
    const { W, Lo } = ouW(pmf(lam), goals, L);
    const pe = W / (W + Lo || 1e-9);
    let o = 1 / (pe * (1 + mg)) - 1, u = 1 / ((1 - pe) * (1 + mg)) - 1;
    if (r) { const n = (r() - 0.5) * 0.024; o += n; u -= n; }
    return { over: r2(clamp(o, 0.25, 4)), under: r2(clamp(u, 0.25, 4)), pe };
  }
  OU.quote = quote;
  function chooseLine(lam, goals, cur) {
    if (cur != null && cur > goals) {
      const { W, Lo } = ouW(pmf(lam), goals, cur); const f = Lo / (W || 1e-9);
      if (f > 0.78 && f < 1.12) return cur;
    }
    let best = goals + 0.5, bd = 9;
    for (let x = goals + 0.25; x <= goals + 5.01; x += 0.25) {
      const { W, Lo } = ouW(pmf(lam), goals, x); const d = Math.abs(W / (W + Lo || 1e-9) - 0.5);
      if (d < bd) { bd = d; best = x; }
    }
    return Math.round(best * 4) / 4;
  }

  // ---------------------------------------------------------------- reference data
  const LEAGUES = {
    GER1: ['Bundesliga', '德甲'], ENG1: ['Premier League', '英超'], ESP1: ['LaLiga', '西甲'], ITA1: ['Serie A', '意甲'],
    NED1: ['Eredivisie', '荷甲'], THA1: ['Thai League 1', '泰超'], KOR1: ['K League 1', '韩K联'], JPN1: ['J1 League', '日职联'],
    AUS1: ['A-League', '澳超'], POR1: ['Primeira Liga', '葡超'], SCO1: ['Premiership', '苏超'], TUR1: ['Süper Lig', '土超'],
    FRA1: ['Ligue 1', '法甲'], BRA1: ['Série A', '巴西甲'], ARG1: ['Liga Profesional', '阿甲'],
  };
  OU.LEAGUES = LEAGUES;
  const OPP = {
    GER1: 'Bayern München|拜仁慕尼黑,Borussia Dortmund|多特蒙德,RB Leipzig|莱比锡,VfB Stuttgart|斯图加特,SC Freiburg|弗赖堡',
    ENG1: 'Arsenal|阿森纳,Chelsea|切尔西,Everton|埃弗顿,Brighton|布莱顿,Aston Villa|阿斯顿维拉',
    ESP1: 'Real Betis|皇家贝蒂斯,Villarreal|比利亚雷亚尔,Athletic Club|毕尔巴鄂竞技,Valencia|瓦伦西亚,Osasuna|奥萨苏纳',
    ITA1: 'Inter|国际米兰,Napoli|那不勒斯,Lazio|拉齐奥,Torino|都灵,Fiorentina|佛罗伦萨',
    NED1: 'Ajax|阿贾克斯,Feyenoord|费耶诺德,FC Twente|特温特,FC Utrecht|乌德勒支,Heerenveen|海伦芬',
    THA1: 'Chonburi|春武里,Muangthong United|蒙通联,Ratchaburi|叻武里,Chiangrai United|清莱联,Sukhothai|素可泰',
    KOR1: 'FC Seoul|首尔FC,Pohang Steelers|浦项制铁,Daegu FC|大邱FC,Gangwon FC|江原FC,Suwon FC|水原FC',
    JPN1: 'Kashima Antlers|鹿岛鹿角,Urawa Reds|浦和红钻,Kawasaki Frontale|川崎前锋,Gamba Osaka|大阪钢巴,FC Tokyo|FC东京',
    AUS1: 'Melbourne Victory|墨尔本胜利,Western Sydney|西悉尼流浪者,Adelaide United|阿德莱德联,Wellington Phoenix|惠灵顿凤凰,Brisbane Roar|布里斯班狮吼',
    POR1: 'Sporting CP|葡萄牙体育,SC Braga|布拉加,Vitória SC|吉马良斯,Famalicão|法马利康,Rio Ave|里奥阿维',
    SCO1: 'Rangers|格拉斯哥流浪者,Aberdeen|阿伯丁,Hibernian|希伯尼安,Motherwell|马瑟韦尔,Kilmarnock|基尔马诺克',
    TUR1: 'Fenerbahçe|费内巴切,Trabzonspor|特拉布宗,Başakşehir|伊斯坦布尔,Konyaspor|科尼亚,Antalyaspor|安塔利亚',
    FRA1: 'Paris SG|巴黎圣日耳曼,Marseille|马赛,Monaco|摩纳哥,Lyon|里昂,Nice|尼斯',
    BRA1: 'Corinthians|科林蒂安,São Paulo|圣保罗,Grêmio|格雷米奥,Botafogo|博塔弗戈,Fluminense|弗鲁米嫩塞',
    ARG1: 'Boca Juniors|博卡青年,Independiente|独立,San Lorenzo|圣洛伦索,Estudiantes|拉普拉塔大学生,Vélez|萨斯菲尔德',
  };
  const POOLS = {
    de: 'Müller,Schmitt,Wagner,Becker,Hofmann,Schulz,Koch,Richter,Klein,Wolf,Neumann,Krause,Braun,Zimmer,Hartmann,Lange,Werner,Krüger,Frank,Berger',
    en: 'Walker,Hughes,Turner,Barnes,Cole,Ward,Fletcher,Shaw,Mills,Carter,Price,Reid,Hayes,Lowe,Grant,Bennett,Dixon,Harper,Webb,Holt',
    es: 'García,Martín,Ruiz,Navarro,Torres,Ramos,Gil,Serrano,Molina,Ortega,Delgado,Castro,Romero,Vidal,Iglesias,Méndez,Herrera,Cano,Prieto,Rubio',
    it: 'Rossi,Russo,Ferrari,Esposito,Bianchi,Romano,Colombo,Ricci,Marino,Greco,Bruno,Gallo,Conti,De Luca,Costa,Giordano,Mancini,Rizzo,Lombardi,Moretti',
    nl: 'de Jong,Jansen,de Vries,van Dijk,Bakker,Visser,Smit,Meijer,de Boer,Mulder,Bos,Vos,Peters,Hendriks,Dekker,van Leeuwen,Brouwer,de Wit,Kok,Verhoeven',
    th: 'Chaiyaphum,Saelim,Wongsa,Thongchai,Phromma,Kaewsai,Sukjai,Bunmee,Srisuk,Charoen,Inthasorn,Rattana,Pongsak,Somboon,Tanawat,Kittipong,Narong,Anan,Somchai,Weerapong',
    ko: 'Kim,Lee,Park,Choi,Jung,Kang,Cho,Yoon,Jang,Lim,Han,Oh,Seo,Shin,Kwon,Hwang,Ahn,Song,Jeon,Hong',
    ja: 'Sato,Suzuki,Takahashi,Tanaka,Watanabe,Ito,Yamamoto,Nakamura,Kobayashi,Kato,Yoshida,Yamada,Sasaki,Yamaguchi,Matsumoto,Inoue,Kimura,Hayashi,Shimizu,Mori',
    pt: 'Silva,Santos,Ferreira,Pereira,Oliveira,Costa,Rodrigues,Martins,Sousa,Fernandes,Gonçalves,Gomes,Lopes,Marques,Alves,Almeida,Ribeiro,Pinto,Carvalho,Teixeira',
    tr: 'Yılmaz,Kaya,Demir,Şahin,Çelik,Yıldız,Yıldırım,Öztürk,Aydın,Özdemir,Arslan,Doğan,Kılıç,Aslan,Çetin,Kara,Koç,Kurt,Özkan,Şimşek',
    fr: 'Martin,Bernard,Dubois,Thomas,Robert,Richard,Petit,Durand,Leroy,Moreau,Simon,Laurent,Lefebvre,Michel,Garcia,David,Bertrand,Roux,Vincent,Fournier',
  };
  const LGPOOL = { GER1: 'de', ENG1: 'en', ESP1: 'es', ITA1: 'it', NED1: 'nl', THA1: 'th', KOR1: 'ko', JPN1: 'ja', AUS1: 'en', POR1: 'pt', SCO1: 'en', TUR1: 'tr', FRA1: 'fr', BRA1: 'pt', ARG1: 'es' };
  const tm = (s) => { const [en, zh] = s.split('|'); return { en, zh }; };

  // Fixtures. e = effective minute at load (negative = minutes to kick-off).
  // ol = Crown opening O/U [line, over, under]; cl = Crown closing (kick-off) line.
  // xg = pre-match goal expectation per side. g/rc = goals and reds before load [display minute, side].
  const FIX = [
    { lg: 'GER1', h: 'Bayer Leverkusen|勒沃库森', a: 'Mainz 05|美因茨', e: 59, ol: [2.75, 0.92, 0.94], cl: [3, 0.95, 0.91], xg: [1.95, 1.05], g: [[23, 0]], rc: [], heat: [[44, 0, 1.9]], v: 'BayArena', wx: ['Overcast', '阴', 6] },
    { lg: 'ENG1', h: 'Brentford|布伦特福德', a: 'Fulham|富勒姆', e: 73, ol: [2.75, 0.98, 0.88], cl: [2.75, 0.9, 0.96], xg: [1.45, 1.3], g: [[12, 1], [40, 0]], rc: [], v: 'Gtech Community Stadium', wx: ['Light rain', '小雨', 8] },
    { lg: 'ESP1', h: 'Real Sociedad|皇家社会', a: 'Sevilla|塞维利亚', e: 34, ol: [2.25, 0.9, 0.96], cl: [2.25, 1.02, 0.84], xg: [1.25, 0.95], g: [], rc: [], v: 'Reale Arena', wx: ['Cloudy', '多云', 11] },
    { lg: 'ITA1', h: 'Atalanta|亚特兰大', a: 'Bologna|博洛尼亚', e: 66, ol: [2.75, 0.86, 1.0], cl: [2.5, 0.88, 0.98], xg: [1.6, 1.1], g: [[8, 0], [51, 0], [58, 1]], rc: [[44, 1]], v: 'Gewiss Stadium', wx: ['Fog', '雾', 5] },
    { lg: 'NED1', h: 'PSV|埃因霍温', a: 'AZ Alkmaar|阿尔克马尔', e: 19, ol: [3.25, 0.94, 0.92], cl: [3.5, 0.97, 0.89], xg: [2.1, 1.25], g: [[6, 0]], rc: [], v: 'Philips Stadion', wx: ['Clear', '晴', 4] },
    { lg: 'THA1', h: 'Buriram United|武里南联', a: 'Port FC|港务', e: 85, ol: [2.75, 0.9, 0.96], cl: [3, 0.93, 0.93], xg: [1.9, 1.0], g: [[30, 0]], rc: [], v: 'Chang Arena', wx: ['Humid', '闷热', 27] },
    { lg: 'THA1', h: 'BG Pathum United|巴吞联', a: 'Bangkok United|曼谷联', e: 47, ol: [2.5, 0.88, 0.98], cl: [2.5, 0.92, 0.94], xg: [1.35, 1.4], g: [[17, 1], [29, 0]], rc: [], v: 'BG Stadium', wx: ['Clear', '晴', 26] },
    { lg: 'KOR1', h: 'Ulsan HD|蔚山HD', a: 'Jeonbuk Hyundai|全北现代', e: 90, ol: [2.25, 0.95, 0.91], cl: [2.25, 0.89, 0.97], xg: [1.2, 1.1], g: [], rc: [], v: 'Munsu Stadium', wx: ['Clear', '晴', 3] },
    { lg: 'JPN1', h: 'Avispa Fukuoka|福冈黄蜂', a: 'Yokohama F. Marinos|横滨水手', e: 54, ol: [2.5, 1.0, 0.86], cl: [2.5, 0.96, 0.9], xg: [0.95, 1.4], g: [[38, 1]], rc: [], v: 'Best Denki Stadium', wx: ['Clear', '晴', 9] },
    { lg: 'AUS1', h: 'Melbourne City|墨尔本城', a: 'Sydney FC|悉尼FC', e: 27, ol: [3, 0.92, 0.94], cl: [3, 0.88, 0.98], xg: [1.6, 1.4], g: [[11, 1], [21, 0]], rc: [], v: 'AAMI Park', wx: ['Windy', '大风', 19] },
    { lg: 'POR1', h: 'Benfica|本菲卡', a: 'FC Porto|波尔图', e: 79, ol: [2.5, 0.96, 0.9], cl: [2.25, 0.9, 0.96], xg: [1.3, 1.05], g: [], rc: [[61, 1]], v: 'Estádio da Luz', wx: ['Clear', '晴', 12] },
    { lg: 'SCO1', h: 'Celtic|凯尔特人', a: 'Hearts|哈茨', e: 9, ol: [3.25, 0.9, 0.96], cl: [3.25, 0.94, 0.92], xg: [2.3, 0.8], g: [], rc: [], v: 'Celtic Park', wx: ['Rain', '雨', 5] },
    { lg: 'TUR1', h: 'Galatasaray|加拉塔萨雷', a: 'Beşiktaş|贝西克塔斯', e: 68, ol: [3, 0.92, 0.94], cl: [3, 0.96, 0.9], xg: [1.7, 1.3], g: [[19, 0], [33, 1], [55, 0], [62, 1]], rc: [], v: 'RAMS Park', wx: ['Cloudy', '多云', 10] },
    { lg: 'FRA1', h: 'RC Lens|朗斯', a: 'Lille|里尔', e: 40, ol: [2.25, 0.94, 0.92], cl: [2, 0.9, 0.96], xg: [1.1, 1.0], g: [], rc: [], v: 'Stade Bollaert-Delelis', wx: ['Overcast', '阴', 7] },
    { lg: 'BRA1', h: 'Flamengo|弗拉门戈', a: 'Palmeiras|帕尔梅拉斯', e: -12, ol: [2.25, 0.98, 0.88], cl: [2.25, 0.93, 0.93], xg: [1.3, 1.1], g: [], rc: [], v: 'Maracanã', wx: ['Clear', '晴', 29] },
    { lg: 'ARG1', h: 'River Plate|河床', a: 'Racing Club|竞赛俱乐部', e: -34, ol: [2.25, 0.92, 0.94], cl: [2, 0.86, 1.0], xg: [1.25, 0.95], g: [], rc: [], v: 'Estadio Monumental', wx: ['Clear', '晴', 24] },
  ];

  const SITS = [['Open play', '运动战'], ['Open play', '运动战'], ['Open play', '运动战'], ['Fast break', '快速反击'], ['Corner', '角球'], ['Set piece', '定位球'], ['Free kick', '任意球']];
  const BOOKS = [
    { id: 1, en: 'Macauslot', zh: '澳门', mg: 0.065, react: 0.3 },
    { id: 8, en: 'Bet365', zh: 'Bet365', mg: 0.05, react: 0.45 },
    { id: 47, en: 'Pinnacle', zh: '平博', mg: 0.025, react: 0.8 },
    { id: 31, en: 'SBOBET', zh: '利记', mg: 0.04, react: 0.5 },
    { id: 23, en: '188bet', zh: '金宝博', mg: 0.05, react: 0.35 },
  ];
  OU.BOOKS = BOOKS;

  // ---------------------------------------------------------------- matches
  const matches = (OU.matches = []);
  OU.byId = (id) => matches[id];
  OU.focus = () => matches[S.focusId];

  function lamFromLine(L, o, u) { return implied(0, L, o, u); }

  function makeMatch(fx, id) {
    const m = {
      id, lg: fx.lg, league: { en: LEAGUES[fx.lg][0], zh: LEAGUES[fx.lg][1] }, home: tm(fx.h), away: tm(fx.a),
      xg: fx.xg, e: 0, status: fx.e < 0 ? 'pre' : '1h', htLeft: 0, score: [0, 0], ht: [0, 0], reds: [0, 0], yel: [0, 0],
      per: [], cum: { da: [0, 0], at: [0, 0], sh: [0, 0], sot: [0, 0], cor: [0, 0], xg: [0, 0], bc: [0, 0], poss: [50, 50], possSum: 0 },
      events: [], shots: [], corners: [], log: [], hist: [], htLog: [],
      mkt: { line: fx.cl[0], over: fx.cl[1], under: fx.cl[2], closed: false },
      mktH: { line: null, over: null, under: null, closed: true },
      books: [], bands: null, cmk: null, mom: [1, 1], venue: fx.v, wx: fx.wx,
      pre: { ol: fx.ol, cl: fx.cl, lam: lamFromLine(fx.cl[0], fx.cl[1], fx.cl[2]) },
      r: rng(hashStr(fx.h + fx.a)), prof: [null, null],
    };
    m.base = (s, e) => 0.62 * Math.pow(m.xg[s] / 1.35, 0.8) * (0.85 + (0.35 * e) / 96);
    m.fGoals = fx.g.map(([min, s]) => [OU.toE(min), s]);
    m.fReds = fx.rc.map(([min, s]) => [OU.toE(min), s]);
    m.heat = fx.heat || [];
    // substitution plan (doc 15 type 11)
    m.subPlan = [];
    for (let s = 0; s < 2; s++) { const n = 3 + Math.floor(m.r() * 3); for (let i = 0; i < n; i++) m.subPlan.push([i === 0 && m.r() < 0.4 ? 48 : 58 + Math.floor(m.r() * 34), s]); }
    // kick-off clock
    const realMins = fx.e < 0 ? fx.e : fx.e + (fx.e > 47 ? 15 : 0);
    m.ko = CLOCK0 - realMins * 60e3;
    if (fx.e < 0) { m.e = fx.e; pricePre(m); }
    else {
      m.log.push({ clock: m.ko - 60e3, e: 0, sc: '0-0', line: fx.ol[0], over: fx.ol[1], under: fx.ol[2], closed: false, why: 'open' });
      m.log.push({ clock: m.ko, e: 0, sc: '0-0', line: fx.cl[0], over: fx.cl[1], under: fx.cl[2], closed: false, why: 'ko' });
      m.hist[0] = { line: fx.cl[0], over: fx.cl[1], under: fx.cl[2], closed: false, g: 0 };
      priceHalf(m, m.ko);
      while (m.e < fx.e) { step(m, false); if (m.status === 'ht' && m.e === fx.e) break; if (m.status === 'ht') { m.status = '2h'; } }
      if (fx.e === 47) { m.status = 'ht'; m.htLeft = 3; }
    }
    return m;
  }

  function teamName(m, s) { return s ? m.away : m.home; }
  OU.teamName = teamName;

  function pricePre(m) {
    const r = m.r, mk = m.mkt;
    if (r() < 0.3) { const n = (r() - 0.5) * 0.03; mk.over = r2(mk.over + n); mk.under = r2(mk.under - n); }
    m.books = BOOKS.map((b) => ({ ...b, line: mk.line, ...quote(m.pre.lam, 0, mk.line, b.mg, r) }));
    m.bands = bands(m, m.pre.lam, 0);
    m.cmk = { line: 9.5, over: 0.9, under: 0.92, closed: false };
  }

  function bands(m, lam, goals) {
    const pm = pmf(lam, 14), P = [0, 0, 0, 0];
    pm.forEach((p, k) => { const T = goals + k; P[T <= 1 ? 0 : T <= 3 ? 1 : T <= 6 ? 2 : 3] += p; });
    return P.map((p) => (p < 0.02 ? null : r2(clamp(1 / (p * 1.09) - 1, 0.02, 99))));
  }

  function priceHalf(m, clock) {
    clock = clock ?? S.clock;
    const h = m.mktH;
    if (m.e >= 44 || m.status !== '1h') { if (!h.closed) m.htLog.push({ clock, e: m.e, sc: m.score.join('-'), line: h.line, over: h.over, under: h.under, closed: true }); h.closed = true; return; }
    const goals = m.score[0] + m.score[1];
    const p = OU.modelParts(m);
    const lam1 = m.pre.lam * OU.W1(m.e) * (1 + 0.35 * (p.tAdj - 1));
    const L = chooseLine(lam1, goals, h.line != null && h.line > goals ? h.line : null);
    const q = quote(lam1, goals, L, 0.05, m.r);
    const changed = h.line !== L || Math.abs((h.over || 0) - q.over) >= 0.03 || h.closed;
    Object.assign(h, { line: L, over: q.over, under: q.under, closed: q.over > 1.6 || q.under > 1.6 });
    if (changed) m.htLog.push({ clock, e: m.e, sc: m.score.join('-'), line: h.line, over: h.over, under: h.under, closed: h.closed });
  }

  function lineupPlayer(m, s, kind) {
    const P = OU.prof(m, s);
    const xi = P.xi;
    const pool = kind === 'att' ? xi.filter((p) => p.row >= P.rows - 2 && p.row > 0) : xi.filter((p) => p.row > 0);
    return pick(m.r, pool.length ? pool : xi);
  }

  function step(m, live) {
    if (m.status === 'ft') return;
    if (m.status === 'pre') { m.e++; if (m.e >= 0) { m.e = 0; m.status = '1h'; m.log.push({ clock: S.clock, e: 0, sc: '0-0', line: m.mkt.line, over: m.mkt.over, under: m.mkt.under, closed: false, why: 'ko' }); m.hist[0] = { ...m.mkt, g: 0 }; } else pricePre(m); return; }
    if (m.status === 'ht') { m.htLeft--; if (m.htLeft <= 0) m.status = '2h'; return; }
    const r = m.r, e = ++m.e;
    const p = { da: [0, 0], at: [0, 0], sh: [0, 0], sot: [0, 0], cor: [0, 0], xg: [0, 0], g: [0, 0], bc: [0, 0] };
    let shock = null;
    for (let s = 0; s < 2; s++) {
      m.mom[s] = clamp(m.mom[s] + (r() - 0.5) * 0.36 + (1 - m.mom[s]) * 0.1, 0.45, 1.95);
      if (!live) for (const [e0, side, mult] of m.heat) if (s === side && e >= e0) m.mom[s] = Math.max(m.mom[s], mult * (0.9 + 0.2 * r()));
      const diff = m.score[s] - m.score[1 - s];
      let adj = 1;
      if (diff < 0) adj *= 1 + Math.min(0.3, 0.004 * e);
      if (diff > 0) adj *= 0.93;
      if (m.reds[s]) adj *= 0.78;
      if (m.reds[1 - s]) adj *= 1.15;
      const daR = m.base(s, e) * m.mom[s] * adj;
      const da = pois(r, daR);
      p.da[s] = da; p.at[s] = da + pois(r, daR * 1.1);
      const nSh = pois(r, da * 0.17 + 0.015);
      const forced = !live && m.fGoals.some((g) => g[0] === e && g[1] === s);
      for (let i = 0; i < nSh + (forced ? 1 : 0); i++) {
        const isForced = forced && i === nSh;
        const big = isForced ? r() < 0.6 : r() < 0.12;
        const xg = big ? 0.3 + r() * 0.35 : 0.03 + r() * 0.12;
        const on = isForced || r() < (big ? 0.55 : 0.33);
        let outcome = on ? 'saved' : pick(r, ['missed', 'missed', 'blocked', 'blocked', 'post']);
        if (on) p.sot[s]++;
        if (big) p.bc[s]++;
        p.sh[s]++;
        p.xg[s] += xg;
        if ((isForced || (live && on && r() < (big ? 0.55 : 0.22))) && !p.g[s]) { outcome = 'goal'; p.g[s] = 1; }
        const sit = pick(r, SITS);
        m.shots.push({ e, s, outcome, xg, sit: { en: sit[0], zh: sit[1] }, big });
      }
      p.cor[s] = pois(r, da * 0.1);
      for (let i = 0; i < p.cor[s]; i++) m.corners.push({ e, s });
    }
    for (let s = 0; s < 2; s++) {
      if (p.g[s]) {
        m.score[s]++;
        const pl = lineupPlayer(m, s, 'att');
        m.events.push({ e, type: 'goal', s, who: pl.name, sc: m.score.join('-') });
        shock = 'goal';
      }
      if (r() < 0.028) { m.yel[s]++; m.events.push({ e, type: 'yc', s, who: lineupPlayer(m, s).name }); }
      const forcedRed = !live && m.fReds.some((x) => x[0] === e && x[1] === s);
      if (forcedRed || (live && r() < 0.0011)) { m.reds[s]++; m.events.push({ e, type: 'rc', s, who: lineupPlayer(m, s).name }); shock = shock || 'red'; }
      for (const sp of m.subPlan) if (sp[0] === e && sp[1] === s) {
        const diff = m.score[s] - m.score[1 - s];
        const tag = diff < 0 && r() < 0.7 ? 'att' : diff > 0 && r() < 0.6 ? 'def' : 'like';
        const P = OU.prof(m, s);
        const on = pick(r, P.bench), off = pick(r, P.xi.filter((x) => x.row > 0));
        m.events.push({ e, type: 'sub', s, who: on.name, off: off.name, tag });
      }
    }
    if (live && !shock && r() < 0.004) { m.events.push({ e, type: 'var', s: r() < 0.5 ? 0 : 1, who: '' }); shock = 'var'; }
    for (const k of ['da', 'at', 'sh', 'sot', 'cor', 'bc']) for (let s = 0; s < 2; s++) m.cum[k][s] += p[k][s];
    for (let s = 0; s < 2; s++) m.cum.xg[s] = r2(m.cum.xg[s] + p.xg[s]);
    const share = 0.5 + (0.25 * (p.at[0] - p.at[1])) / (p.at[0] + p.at[1] + 2) + (r() - 0.5) * 0.06;
    m.cum.possSum += share;
    const ph = Math.round((100 * m.cum.possSum) / e);
    m.cum.poss = [ph, 100 - ph];
    m.per[e] = p;
    if (e <= 47) m.ht = [...m.score];
    if (shock && live) S.lastEvent = { mid: m.id, type: shock, e, clock: S.clock };
    priceLive(m, shock, live);
    if (m.status === '1h' && e >= 47) { m.status = 'ht'; m.htLeft = 2; }
    if (e >= 96) { m.status = 'ft'; m.mkt.closed = true; }
  }

  function clockAt(m, e, live) {
    if (live) return S.clock + Math.floor(m.r() * 50) * 1000;
    return m.ko + (e + (e > 47 ? 15 : 0)) * 60e3 + Math.floor(m.r() * 50) * 1000;
  }

  function priceLive(m, shock, live) {
    const goals = m.score[0] + m.score[1];
    const lam = OU.marketLam(m);
    const mk = m.mkt, prev = { ...mk };
    if (shock || m.e >= 94) mk.closed = true;
    else {
      const L = chooseLine(lam, goals, mk.line);
      const q = quote(lam, goals, L, 0.045, m.r);
      if (q.over > 1.6 || q.under > 1.6) mk.closed = true;
      else if (prev.closed || prev.line !== L || Math.abs(q.over - prev.over) >= 0.03) Object.assign(mk, { closed: false, line: L, over: q.over, under: q.under });
    }
    const changed = prev.closed !== mk.closed || prev.line !== mk.line || Math.abs((prev.over || 0) - mk.over) >= 0.03;
    if (changed) m.log.push({ clock: clockAt(m, m.e, live), e: m.e, sc: m.score.join('-'), line: mk.line, over: mk.over, under: mk.under, closed: mk.closed, why: shock || (prev.closed && !mk.closed ? 'reopen' : prev.line !== mk.line ? 'line' : 'water') });
    m.hist[m.e] = { line: mk.line, over: mk.over, under: mk.under, closed: mk.closed, g: goals };
    priceHalf(m, clockAt(m, m.e, live));
    const p = OU.modelParts(m);
    m.books = BOOKS.map((b) => {
      const bl = m.pre.lam * p.w * (1 + b.react * (p.tAdj - 1)) * (1 + 0.06 * (m.reds[0] + m.reds[1]));
      let L = mk.line ?? chooseLine(bl, goals, null);
      const q0 = quote(bl, goals, L, b.mg);
      if (q0.pe > 0.6) L += 0.25; else if (q0.pe < 0.4 && L - 0.25 > goals) L -= 0.25;
      const q = quote(bl, goals, L, b.mg, m.r);
      return { ...b, line: L, over: q.over, under: q.under, closed: mk.closed && b.id !== 47 };
    });
    m.bands = bands(m, lam, goals);
    const c = m.cum.cor[0] + m.cum.cor[1];
    const rate = (c + 0.11 * 10) / (m.e + 10);
    const lc = rate * Math.max(0, 94 - m.e);
    const Lc = Math.floor(c + lc) + 0.5;
    const pmC = pmf(lc, 20); let po = 0; pmC.forEach((pp, k) => { if (c + k > Lc) po += pp; });
    m.cmk = m.e >= 90 ? { line: Lc, over: null, under: null, closed: true } : { line: Lc, over: r2(clamp(1 / (po * 1.06) - 1, 0.3, 3)), under: r2(clamp(1 / ((1 - po) * 1.06) - 1, 0.3, 3)), closed: false };
  }

  // ---------------------------------------------------------------- model
  const threatOf = (p, s) => p.da[s] + 2.5 * p.sh[s] + 4 * p.sot[s] + 1.5 * p.cor[s];
  OU.threat = threatOf;
  OU.expThreat = (m, s, e) => m.base(s, e) * 1.82;
  OU.sumLast = (m, key, n, s) => { let v = 0; for (let e = Math.max(1, m.e - n + 1); e <= m.e; e++) { const p = m.per[e]; if (!p) continue; v += s == null ? p[key][0] + p[key][1] : p[key][s]; } return v; };
  OU.pi = (m, s) => { if (m.status === 'pre') return 0; let v = 0; for (let e = Math.max(1, m.e - 9); e <= m.e; e++) { const p = m.per[e]; if (p) v += threatOf(p, s); } return clamp(Math.round((100 * v) / 30), 0, 100); };
  OU.piSeries = (m, s, n = 30) => { const out = []; for (let e = Math.max(1, m.e - n + 1); e <= m.e; e++) { let v = 0; for (let j = Math.max(1, e - 9); j <= e; j++) { const p = m.per[j]; if (p) v += threatOf(p, s); } out.push(clamp((100 * v) / 30, 0, 100)); } return out; };
  OU.tempo = (m, n = 15) => {
    if (m.status === 'pre' || m.e < 1) return 1;
    let obs = 0, exp = 0, cnt = 0;
    for (let e = Math.max(1, m.e - n + 1); e <= m.e; e++) { const p = m.per[e]; if (!p) continue; obs += threatOf(p, 0) + threatOf(p, 1); exp += OU.expThreat(m, 0, e) + OU.expThreat(m, 1, e); cnt++; }
    if (!cnt) return 1;
    const k = 5 * (exp / cnt);
    return (obs + k) / (exp + k);
  };
  OU.modelParts = (m) => {
    const w = m.status === 'pre' ? 1 : OU.W(m.e);
    const tempo = OU.tempo(m);
    const tAdj = clamp(0.6 + 0.4 * tempo, 0.75, 1.35);
    const reds = m.reds[0] + m.reds[1];
    const redAdj = 1 + 0.08 * reds;
    const gap = Math.abs(m.score[0] - m.score[1]);
    const late = m.e > 60;
    const stAdj = late && gap === 1 ? 1.06 : gap >= 3 ? 0.9 : late && gap === 0 ? 0.97 : 1;
    return { pre: m.pre.lam, w, tempo, tAdj, redAdj, stAdj, lam: m.pre.lam * w * tAdj * redAdj * stAdj };
  };
  OU.marketLam = (m) => { const p = OU.modelParts(m); return m.pre.lam * p.w * (1 + 0.35 * (p.tAdj - 1)) * (1 + 0.06 * (m.reds[0] + m.reds[1])); };

  OU.snap = (m) => {
    if (m._st === S.tick && m._snap) return m._snap;
    const goals = m.score[0] + m.score[1], mk = m.mkt;
    const mp = OU.modelParts(m);
    const pm = pmf(mp.lam);
    const open = !mk.closed && mk.line != null && m.status !== 'ft';
    const mImp = open ? implied(goals, mk.line, mk.over, mk.under) : null;
    let edgeO = null, edgeU = null, pW = null;
    if (open) { const { W, Lo } = ouW(pm, goals, mk.line); edgeO = mk.over * W - Lo; edgeU = mk.under * Lo - W; pW = W / (W + Lo || 1e-9); }
    const pin = m.books.find((b) => b.id === 47);
    const pinImp = pin && open ? implied(goals, pin.line, pin.over, pin.under) : null;
    const s = { goals, line: mk.line, over: mk.over, under: mk.under, closed: !open, need: mk.line != null ? mk.line - goals : null, mImp, model: mp.lam, mp, pm, edgeO, edgeU, pOver: pW, pi: [OU.pi(m, 0), OU.pi(m, 1)], tempo: mp.tempo, pinGap: pinImp != null && mImp != null ? pinImp - mImp : null };
    s.best = edgeO == null ? null : edgeO >= edgeU ? { side: 'over', ev: edgeO } : { side: 'under', ev: edgeU };
    m._st = S.tick; m._snap = s;
    return s;
  };

  // fair prices for any line from the model distribution
  OU.fair = (m, L) => {
    const s = OU.snap(m);
    const { W, Lo, P } = ouW(s.pm, s.goals, L);
    return { W, Lo, P, over: Lo / (W || 1e-9), under: W / (Lo || 1e-9), pe: W / (W + Lo || 1e-9) };
  };
  OU.altQuote = (m, L) => quote(OU.marketLam(m), m.score[0] + m.score[1], L, 0.055);
  OU.kelly = (W, Lo, b) => Math.max(0, (b * W - Lo) / (b * (W + Lo) || 1e-9));

  // ---------------------------------------------------------------- team profiles (doc 109 analysis, 17 lineups, 64 injury)
  const FORMS = { '4-2-3-1': [4, 2, 3, 1], '4-3-3': [4, 3, 3], '4-4-2': [4, 4, 2], '3-4-2-1': [3, 4, 2, 1], '3-5-2': [3, 5, 2] };
  const ROLE = (row, rows) => (row === 0 ? 'GK' : row === 1 ? 'DF' : row === rows - 1 ? 'FW' : 'MF');
  const REASONS = [['Hamstring', '腿筋伤'], ['Knee ligament', '膝盖韧带伤'], ['Suspended, 5 yellows', '累积黄牌停赛'], ['Ankle', '脚踝伤'], ['Illness', '生病'], ['Groin', '腹股沟伤'], ['Red-card ban', '红牌停赛']];
  const BAND_W = [0.07, 0.08, 0.09, 0.1, 0.07, 0.07, 0.11, 0.12, 0.13, 0.16];
  OU.BANDS = ['1-10', '11-20', '21-30', '31-40', '41-45', '46-50', '51-60', '61-70', '71-80', '81-90+'];
  OU.bandOf = (min) => (min <= 10 ? 0 : min <= 20 ? 1 : min <= 30 ? 2 : min <= 40 ? 3 : min <= 45 ? 4 : min <= 50 ? 5 : min <= 60 ? 6 : min <= 70 ? 7 : min <= 80 ? 8 : 9);

  OU.prof = (m, s) => {
    if (m.prof[s]) return m.prof[s];
    const T = teamName(m, s);
    const r = rng(hashStr(T.en + '#profile'));
    const att = m.xg[s] * 0.95, def = 0.85 + r() * 0.65;
    const names = POOLS[LGPOOL[m.lg]].split(',');
    const opps = OPP[m.lg].split(',').map(tm);
    const used = new Set();
    const nm = () => { let n; do { n = String.fromCharCode(65 + Math.floor(r() * 26)) + '. ' + pick(r, names); } while (used.has(n)); used.add(n); return n; };
    const tilt = (r() - 0.5) * 0.7, tiltC = (r() - 0.5) * 0.7;
    const bw = (tl) => BAND_W.map((w, i) => w * (1 + (tl * (i - 4.5)) / 4.5));
    const drawBand = (w) => { const tot = w.reduce((a, b) => a + b, 0); let x = r() * tot; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; } return 9; };
    const wS = bw(tilt), wC = bw(tiltC);
    const N = 14;
    const season = [];
    for (let i = 0; i < N; i++) {
      const home = i % 2 === 0;
      const gf = pois(r, att * (home ? 1.1 : 0.9)), ga = pois(r, def * (home ? 0.9 : 1.1));
      const hf = binom(r, gf, 0.44), ha = binom(r, ga, 0.44);
      const line = clamp(Math.round(((att + def) * 0.95 + (r() - 0.5) * 0.5) * 4) / 4, 1.75, 3.75);
      const hline = clamp(Math.round(line * 0.42 * 4) / 4, 0.75, 1.5);
      const sb = Array.from({ length: gf }, () => drawBand(wS)), cb = Array.from({ length: ga }, () => drawBand(wC));
      season.push({ i, home, gf, ga, hf, ha, line, hline, sb, cb, opp: pick(r, opps), date: CLOCK0 - (N - i) * 7 * 864e5 + Math.floor(r() * 3) * 864e5 });
    }
    const res = (x) => { const v = OU.settle('over', x.line, 1, x.gf + x.ga); return v > 0 ? 'o' : v < 0 ? 'u' : 'v'; };
    const resH = (x) => { const v = OU.settle('over', x.hline, 1, x.hf + x.ha); return v > 0 ? 'o' : v < 0 ? 'u' : 'v'; };
    const rec = (arr, f, half) => { const o = { n: arr.length, over: 0, under: 0, push: 0, goals: 0 }; arr.forEach((x) => { const k = f(x); if (k === 'o') o.over++; else if (k === 'u') o.under++; else o.push++; o.goals += half ? x.hf + x.ha : x.gf + x.ga; }); return o; };
    const H = season.filter((x) => x.home), A = season.filter((x) => !x.home);
    let W = 0, D = 0, L = 0, GF = 0, GA = 0;
    season.forEach((x) => { GF += x.gf; GA += x.ga; if (x.gf > x.ga) W++; else if (x.gf === x.ga) D++; else L++; });
    const sb = Array(10).fill(0), cb = Array(10).fill(0), fb = Array(10).fill(0), gd = [0, 0, 0, 0, 0];
    let g1 = 0, g2 = 0;
    const htft = Array(9).fill(0);
    const wdl = (a, b) => (a > b ? 0 : a === b ? 1 : 2);
    season.forEach((x) => {
      x.sb.forEach((b) => sb[b]++); x.cb.forEach((b) => cb[b]++);
      if (x.sb.length) fb[Math.min(...x.sb)]++;
      gd[Math.min(4, x.gf)]++; g1 += x.hf; g2 += x.gf - x.hf;
      htft[wdl(x.hf, x.ha) * 3 + wdl(x.gf, x.ga)]++;
    });
    const form = Object.keys(FORMS)[Math.floor(r() * 5)];
    const rowsSpec = FORMS[form];
    const rows = rowsSpec.length + 1;
    const nums = new Set([1]);
    const num = () => { let n; do { n = 2 + Math.floor(r() * 38); } while (nums.has(n)); nums.add(n); return n; };
    const xi = [{ n: 1, name: nm(), row: 0, col: 0, of: 1, pos: 'GK' }];
    rowsSpec.forEach((cnt, ri) => { for (let c = 0; c < cnt; c++) xi.push({ n: num(), name: nm(), row: ri + 1, col: c, of: cnt, pos: ROLE(ri + 1, rows) }); });
    const bench = Array.from({ length: 9 }, (_, i) => ({ n: num(), name: nm(), pos: i === 0 ? 'GK' : pick(r, ['DF', 'MF', 'MF', 'FW', 'FW']) }));
    const nAbs = Math.floor(r() * 3.4);
    const absent = Array.from({ length: nAbs }, () => { const rs = pick(r, REASONS); return { n: num(), name: nm(), pos: pick(r, ['FW', 'MF', 'DF', 'DF', 'MF']), reason: { en: rs[0], zh: rs[1] }, key: r() < 0.4 }; });
    const P = {
      team: T, att, def, rank: clamp(Math.round(18 - (3 * W + D) / 2.3 + (r() - 0.5) * 3), 1, 18),
      st: { P: N, W, D, L, GF, GA, pts: 3 * W + D },
      ou: { total: rec(season, res), home: rec(H, res), away: rec(A, res) },
      ouH: { total: rec(season, resH, 1), home: rec(H, resH, 1), away: rec(A, resH, 1) },
      recent6: season.slice(-6).map(res), recent6H: season.slice(-6).map(resH),
      last: season.slice(-10).reverse().map((x) => ({ ...x, res: res(x), resH: resH(x) })),
      sb, cb, fb, gd, g1, g2, htft, form, rows, xi, bench, absent,
      lastDays: 3 + Math.floor(r() * 5), nextDays: 3 + Math.floor(r() * 5), nextComp: r() < 0.25 ? { en: 'Cup', zh: '杯赛' } : { en: 'League', zh: '联赛' },
    };
    m.prof[s] = P;
    return P;
  };

  OU.h2h = (m) => {
    if (m._h2h) return m._h2h;
    const r = rng(hashStr(m.home.en + m.away.en + 'h2h'));
    const out = [];
    for (let i = 0; i < 6; i++) {
      const homeIsHome = i % 2 === 0;
      const gh = pois(r, m.xg[0] * 0.95), ga = pois(r, m.xg[1] * 0.95);
      const line = clamp(Math.round((m.pre.lam + (r() - 0.5) * 0.5) * 4) / 4, 1.75, 3.75);
      const T = gh + ga, v = OU.settle('over', line, 1, T);
      out.push({ date: CLOCK0 - (i + 1) * (150 + Math.floor(r() * 60)) * 864e5, homeIsHome, gh, ga, hh: binom(r, gh, 0.44), ha: binom(r, ga, 0.44), line, res: v > 0 ? 'o' : v < 0 ? 'u' : 'v' });
    }
    m._h2h = out;
    return out;
  };

  // ---------------------------------------------------------------- signals (computed from all live feeds)
  const live = (m) => m.status === '1h' || m.status === '2h';
  OU.isLive = live;
  OU.RULES = [
    { id: 'late', side: 'over', en: 'Late goal over', zh: '尾盘大球', conds: [
      { en: 'Minute 65–82', zh: '65–82 分钟', f: (m) => live(m) && OU.dm(m) >= 65 && OU.dm(m) <= 82 },
      { en: 'Goal gap ≤ 1', zh: '分差 ≤ 1', f: (m) => Math.abs(m.score[0] - m.score[1]) <= 1 },
      { en: 'Pressure sum ≥ 85', zh: '压力合计 ≥ 85', f: (m) => OU.pi(m, 0) + OU.pi(m, 1) >= 85 },
      { en: "On target, last 15' ≥ 3", zh: '近15分钟射正 ≥ 3', f: (m) => OU.sumLast(m, 'sot', 15) >= 3 },
      { en: 'Over water ≥ 0.90', zh: '大球水位 ≥ 0.90', f: (m) => !m.mkt.closed && m.mkt.over >= 0.9 },
    ] },
    { id: 'fh', side: 'over', en: 'First-half over', zh: '上半场大球', conds: [
      { en: 'Minute 22–38', zh: '22–38 分钟', f: (m) => m.status === '1h' && m.e >= 22 && m.e <= 38 },
      { en: 'No goal yet', zh: '仍为 0-0', f: (m) => m.score[0] + m.score[1] === 0 },
      { en: '1H line open', zh: '半场盘开盘中', f: (m) => !m.mktH.closed },
      { en: "Dangerous attacks, last 10' ≥ 14", zh: '近10分钟危险进攻 ≥ 14', f: (m) => OU.sumLast(m, 'da', 10) >= 14 },
    ] },
    { id: 'edge', side: 'best', en: 'Model edge ≥ 6%', zh: '模型优势 ≥ 6%', conds: [
      { en: 'Market open', zh: '盘口开放', f: (m) => live(m) && !OU.snap(m).closed },
      { en: 'Edge ≥ +6%', zh: '优势 ≥ +6%', f: (m) => (OU.snap(m).best?.ev ?? -1) >= 0.06 },
      { en: "Before 85'", zh: '85 分钟前', f: (m) => OU.dm(m) < 85 },
    ] },
    { id: 'gap', side: 'best', en: 'Crown lags Pinnacle', zh: '皇冠滞后平博', conds: [
      { en: 'Market open', zh: '盘口开放', f: (m) => live(m) && !OU.snap(m).closed },
      { en: 'Implied gap ≥ 0.15 goals', zh: '隐含进球差 ≥ 0.15', f: (m) => Math.abs(OU.snap(m).pinGap ?? 0) >= 0.15 },
    ] },
    { id: 'red', side: 'over', en: 'Red card, chasing side', zh: '红牌后追分', conds: [
      { en: 'Red card in match', zh: '本场有红牌', f: (m) => m.reds[0] + m.reds[1] > 0 },
      { en: '11-man side not winning', zh: '十一人一方未领先', f: (m) => { const s = m.reds[0] > m.reds[1] ? 1 : m.reds[1] > m.reds[0] ? 0 : -1; return s >= 0 && m.score[s] <= m.score[1 - s]; } },
      { en: 'Needs ≤ 1.5 goals', zh: '还需 ≤ 1.5 球', f: (m) => !m.mkt.closed && m.mkt.line - (m.score[0] + m.score[1]) <= 1.5 },
    ] },
    { id: 'dead', side: 'under', en: 'Dead game under', zh: '闷战小球', conds: [
      { en: 'Minute 55–78', zh: '55–78 分钟', f: (m) => live(m) && OU.dm(m) >= 55 && OU.dm(m) <= 78 },
      { en: 'Goal gap ≤ 1, total ≤ 1', zh: '总进球 ≤ 1', f: (m) => m.score[0] + m.score[1] <= 1 },
      { en: 'Pressure sum ≤ 60', zh: '压力合计 ≤ 60', f: (m) => OU.pi(m, 0) + OU.pi(m, 1) <= 60 },
      { en: 'Under water ≥ 0.85', zh: '小球水位 ≥ 0.85', f: (m) => !m.mkt.closed && m.mkt.under >= 0.85 },
    ] },
  ];
  OU.RULES.forEach((r) => (S.ruleOn[r.id] = r.id !== 'red'));
  OU.evalRule = (rule, m) => { const c = rule.conds.map((x) => ({ ...x, ok: !!x.f(m) })); return { met: c.every((x) => x.ok), n: c.filter((x) => x.ok).length, of: c.length, conds: c }; };

  function scanRules(silent) {
    const fresh = [];
    for (const m of matches) for (const rule of OU.RULES) {
      const k = rule.id + ':' + m.id;
      const met = S.ruleOn[rule.id] && OU.evalRule(rule, m).met;
      if (met && !S.ruleState[k]) {
        const s = OU.snap(m);
        const side = rule.side === 'best' ? s.best?.side || 'over' : rule.side;
        const a = { id: S.alerts.length + 1, clock: S.clock, mid: m.id, rule: rule.id, side, line: s.line, odds: side === 'over' ? s.over : s.under, e: m.e, sc: m.score.join('-'), ev: side === 'over' ? s.edgeO : s.edgeU, silent };
        S.alerts.unshift(a); fresh.push(a);
      }
      S.ruleState[k] = met;
    }
    if (S.alerts.length > 60) S.alerts.length = 60;
    return fresh;
  }

  // ---------------------------------------------------------------- ledger
  OU.book = (mid, side, line, odds, stake, e, sc, clock) => {
    S.positions.push({ id: 'P' + (S.positions.length + 101), mid, side, line, odds, stake, e, sc, clock: clock ?? S.clock });
  };
  OU.exposure = (m) => {
    const pos = S.positions.filter((p) => p.mid === m.id);
    const g = m.score[0] + m.score[1];
    const Ts = [0, 1, 2, 3, 4].map((k) => g + k);
    const pm = OU.snap(m).pm;
    const probs = [pm[0], pm[1], pm[2], pm[3], 1 - pm[0] - pm[1] - pm[2] - pm[3]];
    const rows = pos.map((p) => ({ p, pnl: Ts.map((T) => p.stake * OU.settle(p.side, p.line, p.odds, T)) }));
    const tot = Ts.map((_, i) => rows.reduce((a, r) => a + r.pnl[i], 0));
    const ev = tot.reduce((a, v, i) => a + v * probs[i], 0);
    return { pos, rows, Ts, probs, tot, ev };
  };
  OU.hedge = (m) => {
    const x = OU.exposure(m);
    const s = OU.snap(m);
    if (!x.pos.length || s.closed) return null;
    let best = null;
    for (const side of ['over', 'under']) {
      const odds = side === 'over' ? s.over : s.under;
      const v = x.Ts.map((T) => OU.settle(side, s.line, odds, T));
      const mean = (arr) => arr.reduce((a, b, i) => a + b * x.probs[i], 0);
      const mb = mean(x.tot), mv = mean(v);
      const cov = x.tot.reduce((a, b, i) => a + x.probs[i] * (b - mb) * (v[i] - mv), 0);
      const vv = v.reduce((a, b, i) => a + x.probs[i] * (b - mv) * (b - mv), 0);
      const h = vv > 0 ? Math.max(0, -cov / vv) : 0;
      const after = x.tot.map((b, i) => b + h * v[i]);
      const varA = after.reduce((a, b, i) => a + x.probs[i] * (b - mean(after)) ** 2, 0);
      if (h > 0 && (!best || varA < best.varA)) best = { side, odds, line: s.line, stake: Math.round(h / 50) * 50, after, varA, ev: mean(after) };
    }
    return best;
  };

  // ---------------------------------------------------------------- boot + tick
  FIX.forEach((fx, i) => matches.push(makeMatch(fx, i)));
  const f = matches[0], b = matches[1];
  const at = (m, e) => m.hist[e] || m.hist.filter(Boolean)[0];
  { const h = at(f, 33); OU.book(f.id, 'over', h.line, h.over, 2000, 33, '0-0', f.ko + 48 * 60e3); }
  { const h = at(f, 52); OU.book(f.id, 'under', h.line, h.under, 1000, 52, '1-0', f.ko + 67 * 60e3); }
  { const h = at(b, 66); OU.book(b.id, 'over', h.line, h.over, 1500, 66, '1-1', b.ko + 81 * 60e3); }
  S.settled = [
    { clock: CLOCK0 - 150 * 60e3, m: { en: 'Chonburi v Muangthong', zh: '春武里 v 蒙通联' }, side: 'over', line: 2.75, odds: 0.93, stake: 2000, final: 4, close: 0.86 },
    { clock: CLOCK0 - 132 * 60e3, m: { en: 'Ratchaburi v Sukhothai', zh: '叻武里 v 素可泰' }, side: 'under', line: 2.25, odds: 0.97, stake: 1500, final: 2, close: 0.9 },
    { clock: CLOCK0 - 118 * 60e3, m: { en: 'Kashima v Urawa', zh: '鹿岛鹿角 v 浦和红钻' }, side: 'over', line: 1.5, odds: 1.02, stake: 1000, final: 1, close: 1.08 },
    { clock: CLOCK0 - 97 * 60e3, m: { en: 'FC Seoul v Pohang', zh: '首尔FC v 浦项制铁' }, side: 'over', line: 0.75, odds: 0.88, stake: 2000, final: 1, close: 0.8 },
    { clock: CLOCK0 - 64 * 60e3, m: { en: 'Gamba Osaka v FC Tokyo', zh: '大阪钢巴 v FC东京' }, side: 'under', line: 3, odds: 0.91, stake: 1500, final: 3, close: 0.95 },
    { clock: CLOCK0 - 41 * 60e3, m: { en: 'Adelaide v Wellington', zh: '阿德莱德联 v 惠灵顿凤凰' }, side: 'over', line: 2.25, odds: 0.95, stake: 2500, final: 1, close: 0.99 },
  ];
  scanRules(true);
  S.alerts.forEach((a) => (a.silent = true));

  OU.tick = () => {
    S.tick++;
    S.clock += 60e3;
    for (const m of matches) step(m, true);
    return scanRules(false);
  };

  // ---------------------------------------------------------------- page catalogue (also the design notes overlay)
  OU.PAGES = [
    { k: '1', id: 'radar', en: 'Radar', zh: '雷达', title: ['Live radar', '滚球雷达'], q: ['Which match deserves my attention right now?', '现在哪场比赛最值得盯？'],
      why: ['Pros run 10–30 matches at once. One dense, sortable board shows every live match with Crown’s current line, how many goals it still needs, live pressure and the model edge, so attention goes where the price is wrong.', '职业玩家同时盯10–30场。一张可排序的密集总表，显示每场皇冠即时大小盘、还差几球、实时压力和模型优势，把注意力放到价格出错的比赛上。'],
      src: '20 livescores · 14 changes · 25 odds changes · 73 in-play odds · 16 stats' },
    { k: '2', id: 'cockpit', en: 'Cockpit', zh: '主控', title: ['Match cockpit', '单场主控'], q: ['What is happening in this match, and what is Crown offering?', '这场比赛发生了什么？皇冠开的什么价？'],
      why: ['The page you keep open while watching. Score, clock, events, the stat comparison and every Crown market for this match (full-time and first-half O/U, goal bands, corners) on one screen.', '看球时常驻的页面。比分、时间、事件、技术统计对比，以及这场比赛皇冠所有相关盘口（全场/半场大小、进球区间、角球）集中一屏。'],
      src: '14 · 15 events · 16 stats · 73/75 in-play odds · 124 goal bands · 130 corners' },
    { k: '3', id: 'pressure', en: 'Pressure', zh: '压力', title: ['Pressure & tempo', '压力与节奏'], q: ['Is a goal coming? Who is pushing, and is the pressure real?', '要进球了吗？谁在压，压力是真是假？'],
      why: ['TV shows possession; goals come from dangerous attacks and shots on target. Minute-by-minute momentum, a rolling pressure index against the pre-match baseline, and the shot list separate real threat from sterile possession.', '电视只显示控球，进球来自危险进攻和射正。逐分钟势头、对比赛前基线的滚动压力指数和射门清单，区分真威胁和无效控球。'],
      src: '16 stats polled each minute (DA, shots, xG) · 15 cmd=shot · 63 corners' },
    { k: '4', id: 'line', en: 'Line', zh: '盘口', title: ['Line movement', '盘口走势'], q: ['How has Crown moved, and is it ahead of or behind the play?', '皇冠怎么变盘的？跑在比赛前面还是后面？'],
      why: ['Every Crown O/U change with minute, score and suspensions, plotted against the match. Side-by-side with sharper books shows when Crown is slow to react, which is where value appears.', '皇冠大小每一次变化（含时间、比分、封盘）对照比赛画出。与更精明的公司并列，可看出皇冠反应慢的时刻，价值就在那里。'],
      src: '73 in-play odds (store every change) · 75 1H · 25 · 24 opening · 46 Betfair' },
    { k: '5', id: 'pricing', en: 'Pricing', zh: '定价', title: ['Fair price', '模型定价'], q: ['What should the line and water be, and where is the edge?', '合理盘口和水位应该是多少？优势在哪？'],
      why: ['Turns everything into a price. Starts from Crown’s own closing line, decays it with time, adjusts for live tempo, red cards and score, then prices every line, quarter lines included, against Crown’s water.', '把一切变成价格。从皇冠自己的终盘出发，按时间衰减，再按实时节奏、红牌、比分修正，然后为每条盘口（含四分之一盘）定价并与皇冠水位比较。'],
      src: 'derived: 24 closing line + 73 + 16 + 14' },
    { k: '6', id: 'timing', en: 'Timing', zh: '时段', title: ['Goal timing', '进球时段'], q: ['When do these teams score and concede, and what is left in this window?', '两队什么时段进球/失球？剩余时段还有多少？'],
      why: ['Some teams score late, some fade early. Ten-minute goal bands for both sides, highlighted from the current minute on, show how much of their usual scoring is still to come.', '有的队擅长尾段进球，有的早早熄火。两队10分钟分段的进失球分布，从当前分钟起高亮，显示惯常进球还剩多少。'],
      src: '109 analysis: shootTime, goals 0–4+, 1H/2H, HT/FT' },
    { k: '7', id: 'records', en: 'Records', zh: '盘路', title: ['O/U records', '大小盘路'], q: ['How do these teams perform against Crown’s totals line?', '两队对皇冠大小盘的历史表现如何？'],
      why: ['The homework page. Over/under/push counts against Crown’s line, home and away, full time and first half, the last six, the last ten with lines and scores, and head to head.', '赛前功课页。对皇冠盘口的大/小/走统计（主客、全场、半场），近6场走势，近10场含盘口比分，以及交锋。'],
      src: '109 analysis: homeOdds, recentSix, lastMatches, headToHead · 43 standings' },
    { k: '8', id: 'intel', en: 'Intel', zh: '情报', title: ['Lineups & intel', '阵容情报'], q: ['Who is on the pitch, who is missing, and what just changed?', '谁在场上，谁缺阵，刚刚发生了什么变化？'],
      why: ['Goal expectation moves with personnel: a striker off injured, an attacking sub, a key defender missing. Formation, absences, substitutions tagged attacking or defensive, conditions and rest days.', '进球预期随人员变化：前锋伤退、进攻型换人、主力后卫缺阵。阵型、缺阵、标注攻守性质的换人、场地天气与休息天数。'],
      src: '17 lineups · 64 injury · 15 subs · 20 weather/venue · 272 briefing' },
    { k: '9', id: 'signals', en: 'Signals', zh: '信号', title: ['Signals & alerts', '策略信号'], q: ['Which of my setups are firing across all live matches?', '我的策略在所有比赛中有哪些触发了？'],
      why: ['Pros trade setups, not hunches. Each rule is a checklist evaluated every update across every live match, with a feed of triggers and a list of matches one condition away.', '职业玩家按策略下注而非凭感觉。每条规则都是清单，每次更新对所有比赛评估，显示触发记录和只差一个条件的比赛。'],
      src: 'derived from all live feeds' },
    { k: '0', id: 'ledger', en: 'Ledger', zh: '注单', title: ['Ledger & hedge', '注单与对冲'], q: ['What do I hold, what happens on each final score, and how do I hedge?', '我持有什么？各种终场进球数下盈亏如何？怎么对冲？'],
      why: ['Quarter lines settle in halves and in-play positions stack up fast. Settlement by final goal count, a hedge calculator at Crown’s live price, stake sizing and session discipline.', '四分之一盘按一半结算，滚球注单很快叠加。按终场总进球的结算表、按皇冠即时价的对冲计算、注码建议和当日风控。'],
      src: 'bets entered by you · prices from 73' },
  ];
  OU.pageByKey = (k) => OU.PAGES.find((p) => p.k === k);
  OU.pageIndex = (k) => OU.PAGES.findIndex((p) => p.k === String(k));
})();
