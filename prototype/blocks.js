/* PROTOTYPE (throwaway) · O/U live desk
   blocks.js: shared content blocks (tables, SVG charts, calculators).
   Blocks return style-neutral markup; each design style wraps and arranges them. */
(function () {
  'use strict';
  const OU = window.OU, S = OU.S, t = OU.t, nm = OU.nm;
  const B = (OU.B = {});
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pct = (x, d = 0) => (x == null || isNaN(x) ? '–' : (x * 100).toFixed(d) + '%');
  const sp = (x, d = 1) => (x == null || isNaN(x) ? '–' : (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(d) + '%');
  const sg = (x, d = 2) => (x == null || isNaN(x) ? '–' : (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(d));
  const n2 = (x, d = 2) => (x == null || isNaN(x) ? '–' : Number(x).toFixed(d));
  const money = (x) => (x < 0 ? '−' : x > 0 ? '+' : '') + '฿' + Math.abs(Math.round(x)).toLocaleString('en-US');
  const baht = (x) => '฿' + Math.round(x).toLocaleString('en-US');
  const L = OU.fmtLine, O = OU.fmtOdds;
  const evc = (x) => (x == null ? '' : x > 0.005 ? 'pos' : x < -0.005 ? 'neg' : '');
  B.u = { esc, pct, sp, sg, n2, money, baht, evc };

  // value flash: a cell flashes on the tick its value changes
  const prev = {};
  B.fl = (key, val) => {
    const p = prev[key];
    if (!p || p.val !== val) prev[key] = { val, tick: S.tick, dir: p && val != null && p.val != null ? (val > p.val ? ' fl-up' : val < p.val ? ' fl-dn' : '') : '' };
    return prev[key].tick === S.tick ? prev[key].dir : '';
  };
  B.odds = (key, hk) => `<span class="odds${B.fl(key, hk)}">${O(hk)}</span>`;
  B.line = (key, l) => `<span class="ln${B.fl(key, l)}">${L(l)}</span>`;
  B.chip = (r) => `<i class="chip ${r}">${r === 'o' ? t('O', '大') : r === 'u' ? t('U', '小') : t('P', '走')}</i>`;
  B.side = (s) => (s === 'over' ? t('Over', '大') : t('Under', '小'));
  B.tm = (m, s) => esc(nm(s ? m.away : m.home));
  B.vs = (m) => `${B.tm(m, 0)} <span class="dim">v</span> ${B.tm(m, 1)}`;

  B.META = {
    scanner: ['Live matches', '滚球赛事', '20·14·25·73·16'], scoreboard: ['Score', '比分', '14'], timeline: ['Events', '事件', '15'],
    stats: ['Match stats', '技术统计', '16'], ladder: ['Crown O/U ladder', '皇冠大小盘', '73'], markets: ['Other Crown markets', '皇冠其他盘口', '75·124·130'],
    read: ['Read', '解读', 'derived'], momentum: ['Momentum', '攻势', '16 / min'], rolling: ["Dangerous attacks per minute, 10' rolling", '每分钟危险进攻（10分钟滚动）', '16 / min'],
    pi: ['Pressure index', '压力指数', 'derived'], windows: ['Recent windows', '近期窗口', '16 / min'], shots: ['Shots', '射门', '15 shot'],
    xg: ['xG race', 'xG 累计', '16 #52'], oddsChart: ['Crown O/U through the match', '皇冠大小全场走势', '73'], oddsLog: ['Crown change log', '皇冠变盘记录', '73'],
    ht: ['First-half O/U', '半场大小', '75'], books: ['Books compared', '多公司对比', '25·73'], prematch: ['Pre-match line', '赛前盘', '24·52'],
    betfair: ['Betfair O/U 2.5', '必发 大小 2.5', '46'], dist: ['Remaining goals', '剩余进球分布', 'model'], fair: ['Fair price by line', '各盘口合理价', 'model · 73'],
    inputs: ['How the model gets there', '模型推导', 'model'], scenarios: ['What if', '情景推演', 'model'], heat: ['Goals by 10-minute band', '10分钟段进失球', '109'],
    remain: ['Still to come', '剩余时段', '109'], goalsDist: ['Goals per match', '每场进球分布', '109'], ouRecord: ['O/U against Crown’s line', '对皇冠大小盘路', '109'],
    recent: ['Last six', '近6场走势', '109'], last: ['Last 10', '近10场', '109'], h2h: ['Head to head', '交锋往绩', '109'], standings: ['Table', '积分榜', '43'],
    pitch: ['Lineups', '首发阵容', '17'], absences: ['Missing', '伤停', '64'], subs: ['Substitutions', '换人', '15'], conditions: ['Conditions & schedule', '场地与赛程', '20·109'],
    briefing: ['Briefing', '赛前简报', '272'], rules: ['Rules', '策略规则', 'derived'], feed: ['Triggers', '触发记录', 'derived'], near: ['One condition away', '差一个条件', 'derived'],
    positions: ['Open positions', '持仓注单', 'local'], pnl: ['Settlement by final total', '按终场总进球结算', 'local · model'], hedge: ['Hedge at Crown’s price', '按皇冠即时价对冲', '73 · model'],
    ticket: ['Bet ticket', '下注单', '73'], session: ['Today', '今日', 'local'], settle: ['How this line settles', '盘口结算说明', 'rules'],
  };
  B.title = (k) => { const x = B.META[k]; return x ? t(x[0], x[1]) : k; };
  B.src = (k) => (B.META[k] ? B.META[k][2] : '');

  // ------------------------------------------------------------ match list
  B.list = () => {
    let a = OU.matches.slice();
    if (S.filter === 'live') a = a.filter((m) => OU.isLive(m) || m.status === 'ht');
    if (S.filter === 'watch') a = a.filter((m) => S.watch.has(m.id));
    const key = { min: (m) => (m.status === 'pre' ? 200 - m.e : m.status === 'ft' ? 300 : -m.e), edge: (m) => -(OU.snap(m).best?.ev ?? -9), pi: (m) => -(OU.pi(m, 0) + OU.pi(m, 1)) }[S.sort];
    a.sort((x, y) => key(x) - key(y));
    return a;
  };
  B.spark = (arr, w = 64, h = 16, cls = 'g-spark') => {
    if (!arr.length) return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"></svg>`;
    const dx = w / Math.max(1, arr.length - 1);
    const pts = arr.map((v, i) => `${(i * dx).toFixed(1)},${(h - 1 - (v / 100) * (h - 2)).toFixed(1)}`).join(' ');
    const last = arr[arr.length - 1];
    return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polygon class="${cls}-a" points="0,${h} ${pts} ${w},${h}"/><polyline class="${cls}" points="${pts}"/><circle class="${cls}-d" cx="${w}" cy="${(h - 1 - (last / 100) * (h - 2)).toFixed(1)}" r="1.8"/></svg>`;
  };
  B.flags = (m) => {
    const s = OU.snap(m), f = [];
    if (m.reds[0] + m.reds[1]) f.push(`<i class="flag red" title="${t('Red card', '红牌')}">${t('RC', '红')}</i>`);
    if (OU.isLive(m) && s.closed) f.push(`<i class="flag sus" title="${t('Suspended', '封盘')}">${t('SUS', '封')}</i>`);
    const fired = S.alerts.find((a) => a.mid === m.id && S.clock - a.clock <= 3 * 60e3);
    if (fired) f.push(`<i class="flag sig">${t('SIG', '信')}</i>`);
    const lg = m.log[m.log.length - 1];
    if (lg && lg.why === 'goal' && S.clock - lg.clock <= 2 * 60e3) f.push(`<i class="flag goal">${t('GOAL', '进')}</i>`);
    return f.join('');
  };

  B.scanner = (o = {}) => {
    const rows = B.list().map((m, i) => {
      const s = OU.snap(m);
      const live = OU.isLive(m) || m.status === 'ht';
      const best = s.best;
      const da10 = OU.sumLast(m, 'da', 10);
      const sel = i === S.sel ? ' sel' : '';
      const foc = m.id === S.focusId ? ' foc' : '';
      const star = S.watch.has(m.id) ? '★' : '☆';
      const piS = OU.piSeries(m, 0, 24).map((v, j) => v + OU.piSeries(m, 1, 24)[j]).map((v) => v / 2);
      return `<tr class="r-${m.status}${sel}${foc}" data-act="focus" data-id="${m.id}">
        <td class="c-star"><button class="star" data-act="watch" data-id="${m.id}" aria-label="${t('Watch', '关注')}">${star}</button></td>
        <td class="c-lg">${esc(nm(m.league))}</td>
        <td class="c-min ${live ? 'live' : ''}">${OU.minLabel(m)}</td>
        <td class="c-h">${B.tm(m, 0)}${m.reds[0] ? `<i class="rc">${m.reds[0]}</i>` : ''}</td>
        <td class="c-sc">${m.status === 'pre' ? '<span class="dim">v</span>' : m.score.join('–')}</td>
        <td class="c-a">${m.reds[1] ? `<i class="rc">${m.reds[1]}</i>` : ''}${B.tm(m, 1)}</td>
        <td class="c-n dim">${L(m.pre.cl[0])}</td>
        <td class="c-n c-line">${s.closed && m.status !== 'pre' ? `<span class="sus">${t('SUS', '封')}</span>` : B.line('sl' + m.id, s.line)}</td>
        <td class="c-n">${s.closed ? '' : B.odds('so' + m.id, s.over)}</td>
        <td class="c-n">${s.closed ? '' : B.odds('su' + m.id, s.under)}</td>
        <td class="c-n">${s.need != null && !s.closed ? '+' + s.need.toFixed(2) : '–'}</td>
        <td class="c-n">${s.mImp != null ? '+' + s.mImp.toFixed(2) : '–'}</td>
        <td class="c-n">${m.status === 'ft' ? '–' : '+' + s.model.toFixed(2)}</td>
        <td class="c-n ${evc(best?.ev)}">${best && !s.closed ? `${best.side === 'over' ? t('O', '大') : t('U', '小')} ${sp(best.ev)}` : '–'}</td>
        ${o.compact ? '' : `<td class="c-sp">${live ? B.spark(piS) : ''}</td>
        <td class="c-n">${live ? da10 : '–'}</td>
        <td class="c-n">${m.status === 'pre' ? '–' : m.cum.sot[0] + '-' + m.cum.sot[1]}</td>
        <td class="c-n">${m.status === 'pre' ? '–' : m.cum.cor[0] + '-' + m.cum.cor[1]}</td>`}
        <td class="c-fl">${B.flags(m)}</td></tr>`;
    }).join('');
    return `<div class="tw" data-scroll="scan"><table class="tb scan">
      <thead><tr><th></th><th>${t('League', '联赛')}</th><th>${t('Min', '时间')}</th><th class="c-h">${t('Home', '主队')}</th><th></th><th class="c-a">${t('Away', '客队')}</th>
      <th class="c-n" title="${t('Crown line at kick-off', '皇冠开赛时盘口')}">${t('KO', '终盘')}</th><th class="c-n">${t('Live', '即时')}</th><th class="c-n">${t('Over', '大')}</th><th class="c-n">${t('Under', '小')}</th>
      <th class="c-n" title="${t('Goals still needed for Over to win', '大球还需进球数')}">${t('Needs', '还需')}</th><th class="c-n" title="${t('Remaining goals the Crown price implies', '皇冠价格隐含剩余进球')}">${t('Mkt +g', '市场+球')}</th>
      <th class="c-n" title="${t('Remaining goals the model expects', '模型预期剩余进球')}">${t('Model +g', '模型+球')}</th><th class="c-n">${t('Edge', '优势')}</th>
      ${o.compact ? '' : `<th>${t('Pressure 24\'', '压力 24分钟')}</th><th class="c-n" title="${t('Dangerous attacks, last 10 minutes', '近10分钟危险进攻')}">DA10</th><th class="c-n">${t('SOT', '射正')}</th><th class="c-n">${t('Cor', '角球')}</th>`}<th></th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
  };

  // ------------------------------------------------------------ cockpit
  B.scoreboard = (m) => {
    const s = OU.snap(m);
    const rc = (n) => (n ? `<i class="rc">${n}</i>` : '');
    return `<div class="sb">
      <div class="sb-lg">${esc(nm(m.league))} · ${esc(m.venue)}</div>
      <div class="sb-row"><span class="sb-tm h">${B.tm(m, 0)}${rc(m.reds[0])}</span>
      <span class="sb-sc${B.fl('sc' + m.id, m.score[0] * 10 + m.score[1])}">${m.status === 'pre' ? 'v' : m.score[0] + '<i>–</i>' + m.score[1]}</span>
      <span class="sb-tm a">${rc(m.reds[1])}${B.tm(m, 1)}</span></div>
      <div class="sb-meta"><span class="sb-min ${OU.isLive(m) ? 'live' : ''}">${OU.minLabel(m)}</span>
      <span>${t('HT', '半场')} ${m.status === 'pre' || m.e < 1 ? '–' : m.ht.join('-')}</span><span>${t('KO', '开球')} ${OU.hhmm(m.ko)}</span>
      <span>${s.closed ? `<b class="sus">${t('Crown O/U suspended', '皇冠大小封盘')}</b>` : `${t('Crown', '皇冠')} ${L(s.line)} · ${O(s.over)} / ${O(s.under)}`}</span></div></div>`;
  };

  const EVL = { goal: ['Goal', '进球'], yc: ['Yellow', '黄牌'], rc: ['Red', '红牌'], sub: ['Sub', '换人'], var: ['VAR', 'VAR'] };
  const TAG = { att: ['attacking', '进攻型'], def: ['defensive', '防守型'], like: ['like for like', '同位置'] };
  B.timeline = (m, n = 12) => {
    const ev = m.events.slice().reverse().slice(0, n);
    if (!ev.length) return `<p class="empty">${t('No events yet. Goals, cards, substitutions and VAR checks appear here as they happen.', '暂无事件。进球、红黄牌、换人和VAR会实时出现在这里。')}</p>`;
    return `<ol class="tl">${ev.map((e) => `<li class="tl-${e.s ? 'a' : 'h'} tl-${e.type}">
      <span class="tl-m">${e.e <= 47 ? Math.min(e.e, 45) + (e.e > 45 ? '+' + (e.e - 45) : '') : OU.dmE(e.e) + (e.e > 92 ? '+' + (e.e - 92) : '')}'</span>
      <b class="ev ev-${e.type}">${t(EVL[e.type][0], EVL[e.type][1])}</b>
      <span class="tl-t">${e.type === 'sub' ? `${esc(e.who)} <span class="dim">⇄ ${esc(e.off)}</span> <i class="tag tag-${e.tag}">${t(TAG[e.tag][0], TAG[e.tag][1])}</i>` : e.type === 'var' ? t('VAR check, market suspended', 'VAR 检查，盘口暂停') : esc(e.who)}${e.type === 'goal' ? ` <b class="tl-sc">${e.sc}</b>` : ''}</span>
      <span class="tl-tm dim">${B.tm(m, e.s)}</span></li>`).join('')}</ol>`;
  };

  B.stats = (m) => {
    const c = m.cum;
    const rows = [[t('Attacks', '进攻'), c.at], [t('Dangerous attacks', '危险进攻'), c.da], [t('Shots', '射门'), c.sh], [t('On target', '射正'), c.sot], [t('Big chances', '绝佳机会'), c.bc], ['xG', c.xg, 2], [t('Corners', '角球'), c.cor], [t('Possession', '控球率'), c.poss, 0, '%'], [t('Yellow cards', '黄牌'), m.yel], [t('Red cards', '红牌'), m.reds]];
    return `<div class="cmp">${rows.map(([lab, v, d = 0, u = '']) => { const tot = v[0] + v[1] || 1; return `<div class="cmp-r"><span class="cmp-v h">${n2(v[0], d)}${u}</span><span class="cmp-l">${lab}</span><span class="cmp-v a">${n2(v[1], d)}${u}</span>
      <span class="cmp-b"><i class="h" style="width:${((v[0] / tot) * 100).toFixed(1)}%"></i><i class="a" style="width:${((v[1] / tot) * 100).toFixed(1)}%"></i></span></div>`; }).join('')}</div>`;
  };

  B.ladder = (m) => {
    const s = OU.snap(m);
    if (m.status === 'ft') return `<p class="empty">${t('Full time. Crown’s O/U market is settled.', '已完场，皇冠大小盘已结算。')}</p>`;
    if (s.line == null) return '';
    const lines = [-0.5, -0.25, 0, 0.25, 0.5].map((d) => s.line + d).filter((x) => x > s.goals);
    const rows = lines.map((Lx) => {
      const main = Lx === s.line;
      const q = main ? { over: s.over, under: s.under } : OU.altQuote(m, Lx);
      const f = OU.fair(m, Lx);
      const eo = q.over * f.W - f.Lo, eu = q.under * f.Lo - f.W;
      return `<tr class="${main ? 'main' : 'alt'}"><td class="c-line">${L(Lx)}${main ? ` <i class="tag">${t('main', '主盘')}</i>` : ''}</td>
        <td class="c-n${main ? '' : ' der'}">${main ? B.odds('lo' + m.id, q.over) : O(q.over)}</td><td class="c-n${main ? '' : ' der'}">${main ? B.odds('lu' + m.id, q.under) : O(q.under)}</td>
        <td class="c-n dim">${O(f.over)}</td><td class="c-n dim">${O(f.under)}</td>
        <td class="c-n ${evc(eo)}">${sp(eo)}</td><td class="c-n ${evc(eu)}">${sp(eu)}</td></tr>`;
    }).join('');
    return `<div class="tw"><table class="tb ladder${s.closed ? ' is-sus' : ''}"><thead><tr><th>${t('Line', '盘口')}</th><th class="c-n">${t('Over', '大')}</th><th class="c-n">${t('Under', '小')}</th>
      <th class="c-n">${t('Fair O', '合理大')}</th><th class="c-n">${t('Fair U', '合理小')}</th><th class="c-n">${t('EV O', '大 EV')}</th><th class="c-n">${t('EV U', '小 EV')}</th></tr></thead><tbody>${rows}</tbody></table>
      ${s.closed ? `<div class="sus-band">${t('SUSPENDED · Crown has closed O/U betting', '封盘 · 皇冠暂停大小投注')}</div>` : ''}</div>
      <p class="note">${t('Main row is Crown’s live price (doc 73). thscore carries only Crown’s main line, so the italic rows are priced from it at the same implied goals and margin. Fair = model price; EV = expected return per ฿1.', '主盘为皇冠即时价（doc 73）。thscore 只提供皇冠主盘，斜体行按主盘的隐含进球和抽水推算。合理价=模型价；EV=每 ฿1 的期望回报。')}</p>`;
  };

  B.markets = (m) => {
    const h = m.mktH, b = m.bands || [], c = m.cmk || {};
    const cell = (v) => (v == null ? '<span class="dim">–</span>' : O(v));
    return `<div class="mk">
      <div class="mk-g"><div class="mk-h">${t('1st half O/U', '半场大小')} <span class="src">75</span></div>${h.closed || h.line == null ? `<div class="mk-v dim">${m.status === 'pre' ? t('Opens at kick-off', '开赛后开盘') : t('Closed', '已封')}</div>` : `<div class="mk-v">${L(h.line)} <span>${B.odds('ho' + m.id, h.over)} / ${B.odds('hu' + m.id, h.under)}</span></div>`}</div>
      <div class="mk-g"><div class="mk-h">${t('Total goals', '总进球区间')} <span class="src">124</span></div><div class="mk-row"><span>0–1 <b>${cell(b[0])}</b></span><span>2–3 <b>${cell(b[1])}</b></span><span>4–6 <b>${cell(b[2])}</b></span><span>7+ <b>${cell(b[3])}</b></span></div></div>
      <div class="mk-g"><div class="mk-h">${t('Corners O/U · Bet365', '角球大小 · Bet365')} <span class="src">130</span></div>${c.closed || c.over == null ? `<div class="mk-v dim">${t('Closed', '已封')}</div>` : `<div class="mk-v">${c.line} <span>${O(c.over)} / ${O(c.under)}</span> <em class="dim">${t('now', '现')} ${m.cum.cor[0] + m.cum.cor[1]}</em></div>`}</div></div>
      <p class="note">${t('thscore lists Crown for in-play total corners only as Bet365 (id 8), so corners use Bet365.', 'thscore 的滚球角球大小只有 Bet365（id 8），因此角球使用 Bet365。')}</p>`;
  };

  // ------------------------------------------------------------ read: plain-language takeaways
  B.reads = (m, page) => {
    const s = OU.snap(m), out = [];
    const add = (tone, en, zh) => out.push({ tone, html: t(en, zh) });
    const mins = OU.minsLeft(m);
    const hn = esc(nm(m.home)), an = esc(nm(m.away));
    if (m.status === 'pre') add('neu', `Kick-off ${OU.hhmm(m.ko)}. Crown opened ${L(m.pre.ol[0])} and now sits at ${L(s.line)}, pricing about ${m.pre.lam.toFixed(2)} goals.`, `${OU.hhmm(m.ko)} 开赛。皇冠初盘 ${L(m.pre.ol[0])}，现为 ${L(s.line)}，约定价 ${m.pre.lam.toFixed(2)} 球。`);
    if (page === 'timing') {
      const b0 = OU.bandOf(OU.dm(m) + 1);
      [0, 1].forEach((side) => { const P = OU.prof(m, side); const tot = P.sb.reduce((a, x) => a + x, 0) || 1, rem = P.sb.slice(b0).reduce((a, x) => a + x, 0); const tc = P.cb.reduce((a, x) => a + x, 0) || 1, rc = P.cb.slice(b0).reduce((a, x) => a + x, 0);
        add(rem / tot > 1 - OU.dm(m) / 90 + 0.08 ? 'pos' : 'neu', `${esc(nm(P.team))} score ${pct(rem / tot)} of their goals and concede ${pct(rc / tc)} from here on (${OU.BANDS[b0]}′ onward).`, `${esc(nm(P.team))} 从当前时段（${OU.BANDS[b0]}分钟起）的进球占全季 ${pct(rem / tot)}，失球占 ${pct(rc / tc)}。`); });
      const late = OU.prof(m, 0).sb[9] + OU.prof(m, 1).sb[9];
      add(late >= 6 ? 'pos' : 'neu', `Both teams together scored ${late} goals after 80′ this season.`, `两队本季80分钟后合计进 ${late} 球。`);
      return out;
    }
    if (page === 'records') {
      [0, 1].forEach((side) => { const P = OU.prof(m, side); const r = side ? P.ou.away : P.ou.home; const tr = P.ou.total;
        add(tr.over / tr.n >= 0.6 ? 'pos' : tr.over / tr.n <= 0.4 ? 'neg' : 'neu', `${esc(nm(P.team))} went over Crown’s line in ${tr.over} of ${tr.n} (${pct(tr.over / tr.n)}); ${side ? 'away' : 'at home'} ${r.over}/${r.n}. Last six: ${P.recent6.map((x) => x.toUpperCase()).join(' ')}.`, `${esc(nm(P.team))} 对皇冠盘 ${tr.n} 场中 ${tr.over} 场走大（${pct(tr.over / tr.n)}）；${side ? '客场' : '主场'} ${r.over}/${r.n}。近6场：${P.recent6.map((x) => (x === 'o' ? '大' : x === 'u' ? '小' : '走')).join(' ')}。`); });
      const hh = OU.h2h(m); const ho = hh.filter((x) => x.res === 'o').length;
      add('neu', `Head to head: ${ho} of the last ${hh.length} went over.`, `交锋：近 ${hh.length} 次中 ${ho} 次走大。`);
      return out;
    }
    if (page === 'intel') {
      const ab = [0, 1].map((side) => OU.prof(m, side).absent.filter((x) => x.key));
      ab.forEach((a, side) => a.length && add('neg', `${esc(nm(side ? m.away : m.home))} miss ${a.length} key player${a.length > 1 ? 's' : ''}: ${a.map((x) => esc(x.name) + ' (' + x.pos + ')').join(', ')}.`, `${esc(nm(side ? m.away : m.home))} 缺 ${a.length} 名主力：${a.map((x) => esc(x.name) + '（' + x.pos + '）').join('、')}。`));
      const subs = m.events.filter((e) => e.type === 'sub');
      const att = subs.filter((e) => e.tag === 'att').length;
      if (subs.length) add(att ? 'pos' : 'neu', `${subs.length} substitutions so far, ${att} attacking.`, `已换人 ${subs.length} 次，其中进攻型 ${att} 次。`);
      add('neu', `${esc(m.venue)}: ${t(m.wx[0], m.wx[1])}, ${m.wx[2]}°C. Rest: ${OU.prof(m, 0).lastDays} and ${OU.prof(m, 1).lastDays} days.`, `${esc(m.venue)}：${m.wx[1]}，${m.wx[2]}°C。休息：${OU.prof(m, 0).lastDays} 天 / ${OU.prof(m, 1).lastDays} 天。`);
      return out;
    }
    if (m.status === 'ft') { add('neu', `Full time ${m.score.join('-')}. Crown closed at ${L(s.line)}.`, `完场 ${m.score.join('-')}。皇冠最后盘口 ${L(s.line)}。`); return out; }
    if (m.status !== 'pre') {
      if (s.closed) add('warn', 'Crown has suspended O/U betting. Expect a new line when it reopens.', '皇冠大小已封盘，重开时会出新盘口。');
      else add('neu', `Over ${L(s.line)} needs ${s.need.toFixed(2)} more goals in about ${mins} minutes at ${O(s.over)}.`, `大 ${L(s.line)} 还需 ${s.need.toFixed(2)} 球，约剩 ${mins} 分钟，水位 ${O(s.over)}。`);
      if (s.mImp != null) { const d = s.model - s.mImp; add(Math.abs(d) < 0.08 ? 'neu' : d > 0 ? 'pos' : 'neg', `Crown prices +${s.mImp.toFixed(2)} more goals; the model expects +${s.model.toFixed(2)} (${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(2)}).`, `皇冠定价剩余 +${s.mImp.toFixed(2)} 球；模型预期 +${s.model.toFixed(2)}（${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(2)}）。`); }
      if (s.best && !s.closed) add(s.best.ev > 0.03 ? 'pos' : 'neu', `Best value: ${s.best.side} at ${sp(s.best.ev)} expected return.`, `最佳价值：${s.best.side === 'over' ? '大' : '小'}，期望回报 ${sp(s.best.ev)}。`);
      const da10 = OU.sumLast(m, 'da', 10), sot15 = OU.sumLast(m, 'sot', 15);
      add(s.tempo > 1.15 ? 'pos' : s.tempo < 0.85 ? 'neg' : 'neu', `Tempo ${s.tempo.toFixed(2)}× pre-match baseline. Last 10′: ${da10} dangerous attacks; last 15′: ${sot15} on target.`, `节奏为赛前基线的 ${s.tempo.toFixed(2)} 倍。近10分钟危险进攻 ${da10} 次；近15分钟射正 ${sot15} 次。`);
      const ph = s.pi[0], pa = s.pi[1];
      if (Math.abs(ph - pa) >= 25) add('neu', `${ph > pa ? hn : an} are on top (pressure ${Math.max(ph, pa)} v ${Math.min(ph, pa)}).`, `${ph > pa ? hn : an} 占据主动（压力 ${Math.max(ph, pa)} 比 ${Math.min(ph, pa)}）。`);
      if (s.pinGap != null && Math.abs(s.pinGap) >= 0.1) add('pos', `Pinnacle prices ${s.pinGap > 0 ? 'more' : 'fewer'} goals than Crown by ${Math.abs(s.pinGap).toFixed(2)}. Crown may be slow to move.`, `平博比皇冠${s.pinGap > 0 ? '多' : '少'}定价 ${Math.abs(s.pinGap).toFixed(2)} 球，皇冠可能反应滞后。`);
      if (m.reds[0] + m.reds[1]) add('warn', `Red card: ${m.reds[0] ? hn : an} down to ten.`, `红牌：${m.reds[0] ? hn : an} 少一人。`);
    }
    return out;
  };
  B.read = (m, page) => `<ul class="reads">${B.reads(m, page).map((r) => `<li class="rd-${r.tone}">${r.html}</li>`).join('')}</ul>`;

  // ------------------------------------------------------------ charts
  const X = (e, w, pl = 28, pr = 8) => pl + (e / 96) * (w - pl - pr);
  const axisMin = (w, h, y, pl, pr) => [0, 15, 30, 45, 60, 75, 90].map((mm) => `<text class="g-t" x="${X(OU.toE(mm), w, pl, pr).toFixed(1)}" y="${y}" text-anchor="middle">${mm}'</text>`).join('');
  const nowLine = (m, w, h, pl, pr, top = 4, bot = 18) => (m.status === 'pre' ? '' : `<rect class="g-fut" x="${X(m.e, w, pl, pr).toFixed(1)}" y="${top}" width="${(w - pr - X(m.e, w, pl, pr)).toFixed(1)}" height="${h - top - bot}"/><line class="g-now" x1="${X(m.e, w, pl, pr).toFixed(1)}" x2="${X(m.e, w, pl, pr).toFixed(1)}" y1="${top}" y2="${h - bot}"/>`);
  const htLine = (w, h, pl, pr, top = 4, bot = 18) => `<line class="g-ht" x1="${X(47, w, pl, pr)}" x2="${X(47, w, pl, pr)}" y1="${top}" y2="${h - bot}"/>`;

  B.momentum = (m, o = {}) => {
    const w = o.w || 640, h = o.h || 170, pl = 28, pr = 8, mid = (h - 18) / 2 + 2, amp = mid - 8;
    let bars = '';
    const bw = Math.max(1.2, (w - pl - pr) / 96 - 0.8);
    for (let e = 1; e <= Math.max(0, m.e); e++) {
      const sm = (s) => { let v = 0, n = 0; for (let j = e - 1; j <= e + 1; j++) { const p = m.per[j]; if (p && j <= m.e) { v += OU.threat(p, s); n++; } } return n ? v / n : 0; };
      const hh = Math.min(amp, (sm(0) / 6) * amp), ha = Math.min(amp, (sm(1) / 6) * amp);
      const x = X(e - 1, w, pl, pr);
      bars += `<rect class="g-home" x="${x.toFixed(1)}" y="${(mid - hh).toFixed(1)}" width="${bw.toFixed(1)}" height="${hh.toFixed(1)}"/><rect class="g-away" x="${x.toFixed(1)}" y="${mid}" width="${bw.toFixed(1)}" height="${ha.toFixed(1)}"/>`;
    }
    const marks = m.events.filter((e) => e.type === 'goal' || e.type === 'rc').map((e) => { const x = X(e.e - 0.5, w, pl, pr); const y = e.s ? h - 22 : 10; return e.type === 'goal' ? `<circle class="g-goal" cx="${x.toFixed(1)}" cy="${y}" r="4.5"/><text class="g-tb" x="${x.toFixed(1)}" y="${y + 3}" text-anchor="middle">${t('G', '球')}</text>` : `<rect class="g-red" x="${(x - 2.5).toFixed(1)}" y="${y - 4}" width="5" height="8"/>`; }).join('');
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t('Momentum by minute', '逐分钟攻势')}">
      <line class="g-grid" x1="${pl}" x2="${w - pr}" y1="${mid}" y2="${mid}"/>${htLine(w, h, pl, pr)}${bars}${nowLine(m, w, h, pl, pr)}${marks}
      <text class="g-t g-th" x="2" y="14">${B.tm(m, 0).slice(0, 3).toUpperCase()}</text><text class="g-t g-ta" x="2" y="${h - 22}">${B.tm(m, 1).slice(0, 3).toUpperCase()}</text>
      ${axisMin(w, h, h - 4, pl, pr)}</svg>`;
  };

  B.rolling = (m, o = {}) => {
    const w = o.w || 640, h = o.h || 160, pl = 28, pr = 8, top = 6, bot = 18, ymax = 2.4;
    const Y = (v) => top + (1 - Math.min(v, ymax) / ymax) * (h - top - bot);
    const pts = (s) => { const a = []; for (let e = 1; e <= m.e; e++) { let v = 0, n = 0; for (let j = Math.max(1, e - 9); j <= e; j++) { const p = m.per[j]; if (p) { v += p.da[s]; n++; } } a.push(`${X(e, w, pl, pr).toFixed(1)},${Y(n ? v / n : 0).toFixed(1)}`); } return a.join(' '); };
    const base = (s) => { const a = []; for (let e = 0; e <= 96; e += 4) a.push(`${X(e, w, pl, pr).toFixed(1)},${Y(m.base(s, e)).toFixed(1)}`); return a.join(' '); };
    const grid = [0.5, 1, 1.5, 2].map((v) => `<line class="g-grid" x1="${pl}" x2="${w - pr}" y1="${Y(v)}" y2="${Y(v)}"/><text class="g-t" x="${pl - 4}" y="${Y(v) + 3}" text-anchor="end">${v}</text>`).join('');
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t('Dangerous attacks per minute', '每分钟危险进攻')}">${grid}${htLine(w, h, pl, pr, top, bot)}
      <polyline class="g-base-h" points="${base(0)}"/><polyline class="g-base-a" points="${base(1)}"/>
      ${m.e > 1 ? `<polyline class="g-lh" points="${pts(0)}"/><polyline class="g-la" points="${pts(1)}"/>` : ''}${nowLine(m, w, h, pl, pr, top, bot)}${axisMin(w, h, h - 4, pl, pr)}</svg>
      <p class="legend"><i class="lg-h"></i>${B.tm(m, 0)} <i class="lg-a"></i>${B.tm(m, 1)} <i class="lg-b"></i>${t('dashed: pre-match expectation', '虚线：赛前预期')}</p>`;
  };

  B.pi = (m) => {
    const s = OU.snap(m);
    const bar = (v, c) => `<span class="pi-bar"><i class="${c}" style="width:${v}%"></i></span>`;
    return `<div class="pi">
      <div class="pi-r"><span class="pi-n h">${s.pi[0]}</span>${bar(s.pi[0], 'h')}<span class="pi-l">${B.tm(m, 0)}</span></div>
      <div class="pi-r"><span class="pi-n a">${s.pi[1]}</span>${bar(s.pi[1], 'a')}<span class="pi-l">${B.tm(m, 1)}</span></div>
      <div class="pi-k"><span>${t('Tempo', '节奏')} <b class="${s.tempo > 1.1 ? 'pos' : s.tempo < 0.9 ? 'neg' : ''}">${s.tempo.toFixed(2)}×</b></span><span>${t('Model λ adj.', '模型λ修正')} <b>${s.mp.tAdj.toFixed(2)}×</b></span><span>${t('Sum', '合计')} <b>${s.pi[0] + s.pi[1]}</b></span></div>
      <p class="note">${t('Pressure = last 10 minutes of dangerous attacks, shots (×2.5), shots on target (×4) and corners (×1.5), scaled 0–100. Tempo compares the last 15 minutes with what the pre-match line implied.', '压力 = 近10分钟危险进攻、射门(×2.5)、射正(×4)、角球(×1.5)，换算0–100。节奏 = 近15分钟对比赛前盘口隐含的预期。')}</p></div>`;
  };

  B.windows = (m) => {
    const keys = [['da', t('Dangerous attacks', '危险进攻')], ['sh', t('Shots', '射门')], ['sot', t('On target', '射正')], ['cor', t('Corners', '角球')]];
    const avg = (k, s) => (m.e ? ((m.cum[k][s] / m.e) * 10).toFixed(1) : '–');
    return `<div class="tw"><table class="tb win"><thead><tr><th></th><th class="c-n" colspan="2">${t("Last 5'", '近5分钟')}</th><th class="c-n" colspan="2">${t("Last 10'", '近10分钟')}</th><th class="c-n" colspan="2">${t("Last 15'", '近15分钟')}</th><th class="c-n" colspan="2">${t("Per 10' avg", '场均每10分钟')}</th></tr>
      <tr class="sub"><th></th>${'<th class="c-n h">H</th><th class="c-n a">A</th>'.repeat(4)}</tr></thead><tbody>
      ${keys.map(([k, lab]) => `<tr><td>${lab}</td>${[5, 10, 15].map((n) => `<td class="c-n">${OU.sumLast(m, k, n, 0)}</td><td class="c-n">${OU.sumLast(m, k, n, 1)}</td>`).join('')}<td class="c-n dim">${avg(k, 0)}</td><td class="c-n dim">${avg(k, 1)}</td></tr>`).join('')}</tbody></table></div>`;
  };

  B.shots = (m, o = {}) => {
    const w = o.w || 640, h = o.h || 96, pl = 28, pr = 8;
    const lane = (s) => (s ? 62 : 26);
    const dots = m.shots.map((x) => { const cx = X(x.e - 0.5, w, pl, pr).toFixed(1), cy = lane(x.s), r = (3 + x.xg * 14).toFixed(1); return `<circle class="sh sh-${x.outcome} ${x.s ? 'a' : 'h'}" cx="${cx}" cy="${cy}" r="${r}"><title>${x.e}' ${x.outcome} xG ${x.xg.toFixed(2)}</title></circle>`; }).join('');
    const list = m.shots.slice(-8).reverse();
    const OUT = { goal: ['Goal', '进球'], saved: ['Saved', '被扑'], missed: ['Off target', '偏出'], blocked: ['Blocked', '被封堵'], post: ['Post', '中柱'] };
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t('Shots by minute', '逐分钟射门')}">
      <line class="g-grid" x1="${pl}" x2="${w - pr}" y1="${lane(0)}" y2="${lane(0)}"/><line class="g-grid" x1="${pl}" x2="${w - pr}" y1="${lane(1)}" y2="${lane(1)}"/>${htLine(w, h, pl, pr, 6, 18)}${dots}
      <text class="g-t g-th" x="2" y="${lane(0) + 3}">H</text><text class="g-t g-ta" x="2" y="${lane(1) + 3}">A</text>${axisMin(w, h, h - 4, pl, pr)}</svg>
      <p class="legend"><i class="lg-goal"></i>${t('goal', '进球')} <i class="lg-on"></i>${t('saved', '被扑')} <i class="lg-off"></i>${t('off / blocked', '偏出/封堵')} · ${t('size = xG', '大小=xG')}</p>
      ${o.table === false ? '' : `<div class="tw"><table class="tb"><thead><tr><th>${t('Min', '时间')}</th><th>${t('Team', '球队')}</th><th>${t('Outcome', '结果')}</th><th>${t('Situation', '方式')}</th><th class="c-n">xG</th></tr></thead><tbody>
      ${list.map((x) => `<tr class="${x.outcome === 'goal' ? 'hl' : ''}"><td>${OU.dmE(x.e)}'</td><td>${B.tm(m, x.s)}</td><td>${t(OUT[x.outcome][0], OUT[x.outcome][1])}${x.big ? ` <i class="tag">${t('big chance', '绝佳机会')}</i>` : ''}</td><td>${esc(nm(x.sit))}</td><td class="c-n">${x.xg.toFixed(2)}</td></tr>`).join('') || `<tr><td colspan="5" class="empty">${t('No shots yet', '暂无射门')}</td></tr>`}</tbody></table></div>`}`;
  };

  B.xg = (m, o = {}) => {
    const w = o.w || 640, h = o.h || 140, pl = 28, pr = 8, top = 6, bot = 18;
    const ymax = Math.max(1.5, Math.ceil(Math.max(m.cum.xg[0], m.cum.xg[1]) + 0.5));
    const Y = (v) => top + (1 - v / ymax) * (h - top - bot);
    const path = (s) => { let c = 0, d = `M${X(0, w, pl, pr)},${Y(0)}`; m.shots.filter((x) => x.s === s).forEach((x) => { d += ` H${X(x.e, w, pl, pr).toFixed(1)}`; c += x.xg; d += ` V${Y(c).toFixed(1)}`; }); return d + ` H${X(Math.max(0, m.e), w, pl, pr).toFixed(1)}`; };
    const grid = Array.from({ length: ymax }, (_, i) => i + 1).map((v) => `<line class="g-grid" x1="${pl}" x2="${w - pr}" y1="${Y(v)}" y2="${Y(v)}"/><text class="g-t" x="${pl - 4}" y="${Y(v) + 3}" text-anchor="end">${v}</text>`).join('');
    const goals = m.events.filter((e) => e.type === 'goal').map((e) => `<line class="g-gl ${e.s ? 'a' : 'h'}" x1="${X(e.e, w, pl, pr)}" x2="${X(e.e, w, pl, pr)}" y1="${top}" y2="${h - bot}"/>`).join('');
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="xG">${grid}${goals}<path class="g-lh" d="${path(0)}"/><path class="g-la" d="${path(1)}"/>${axisMin(w, h, h - 4, pl, pr)}</svg>
      <p class="legend"><i class="lg-h"></i>${B.tm(m, 0)} ${m.cum.xg[0].toFixed(2)} <i class="lg-a"></i>${B.tm(m, 1)} ${m.cum.xg[1].toFixed(2)} · ${t('vertical lines = goals', '竖线=进球')}</p>`;
  };

  // ------------------------------------------------------------ line movement
  B.oddsChart = (m, o = {}) => {
    const w = o.w || 640, h = o.h || 230, pl = 34, pr = 34, top = 8, split = Math.round(h * 0.56), bot = 18;
    const H = m.hist.map((x, e) => (x ? { ...x, e } : null)).filter(Boolean);
    if (!H.length) return `<p class="empty">${t('The chart starts at kick-off.', '开赛后开始绘制。')}</p>`;
    const lines = H.map((x) => x.line).concat(H.map((x) => x.g));
    const lmin = Math.floor(Math.min(...lines)), lmax = Math.ceil(Math.max(...lines) + 0.25);
    const Y1 = (v) => top + (1 - (v - lmin) / (lmax - lmin || 1)) * (split - top - 6);
    const wmin = 0.5, wmax = 1.4;
    const Y2 = (v) => split + 6 + (1 - (Math.min(Math.max(v, wmin), wmax) - wmin) / (wmax - wmin)) * (h - split - 6 - bot);
    let dl = '', dg = '', po = '', pu = '';
    let lo = null, lu = null;
    H.forEach((x, i) => { const xx = X(x.e, w, pl, pr).toFixed(1); dl += (i ? ` H${xx} V` : `M${xx},`) + Y1(x.line).toFixed(1); dg += (i ? ` H${xx} V` : `M${xx},`) + Y1(x.g).toFixed(1); if (!x.closed) { if (lo != null) { po += `${xx},${lo} `; pu += `${xx},${lu} `; } lo = Y2(x.over).toFixed(1); lu = Y2(x.under).toFixed(1); po += `${xx},${lo} `; pu += `${xx},${lu} `; } });
    const closed = H.filter((x) => x.closed).map((x) => `<rect class="g-sus" x="${(X(x.e, w, pl, pr) - 2).toFixed(1)}" y="${top}" width="4" height="${h - top - bot}"/>`).join('');
    const ylab = []; for (let v = lmin; v <= lmax; v += 0.5) ylab.push(`<line class="g-grid" x1="${pl}" x2="${w - pr}" y1="${Y1(v)}" y2="${Y1(v)}"/><text class="g-t" x="${pl - 4}" y="${Y1(v) + 3}" text-anchor="end">${v}</text>`);
    const wl = [0.6, 0.8, 1.0, 1.2].map((v) => `<line class="g-grid" x1="${pl}" x2="${w - pr}" y1="${Y2(v)}" y2="${Y2(v)}"/><text class="g-t" x="${w - pr + 4}" y="${Y2(v) + 3}">${v.toFixed(1)}</text>`).join('');
    const goals = m.events.filter((e) => e.type === 'goal').map((e) => `<line class="g-gl" x1="${X(e.e, w, pl, pr)}" x2="${X(e.e, w, pl, pr)}" y1="${top}" y2="${h - bot}"/>`).join('');
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t('Crown O/U line and water by minute', '皇冠大小盘口与水位逐分钟')}">
      ${ylab.join('')}${wl}${closed}${goals}${htLine(w, h, pl, pr, top, bot)}
      <path class="g-goals" d="${dg}"/><path class="g-line" d="${dl}"/>
      <polyline class="g-ov" points="${po}"/><polyline class="g-un" points="${pu}"/>${nowLine(m, w, h, pl, pr, top, bot)}
      <text class="g-t" x="${pl}" y="${split + 2}">${t('water', '水位')}</text>${axisMin(w, h, h - 4, pl, pr)}</svg>
      <p class="legend"><i class="lg-line"></i>${t('Crown line', '皇冠盘口')} <i class="lg-goals"></i>${t('goals scored (gap = goals still needed)', '已进球（差距=还需进球）')} <i class="lg-ov"></i>${t('over water', '大水')} <i class="lg-un"></i>${t('under water', '小水')} <i class="lg-sus"></i>${t('suspended', '封盘')}</p>`;
  };

  const WHY = { open: ['Opening', '初盘'], ko: ['Kick-off', '开赛'], goal: ['Goal', '进球'], red: ['Red card', '红牌'], var: ['VAR', 'VAR'], line: ['Line move', '变盘'], water: ['Water', '水位'], reopen: ['Reopened', '重开'] };
  B.oddsLog = (m, n = 16) => {
    const rows = m.log.slice().reverse().slice(0, n);
    return `<div class="tw" data-scroll="olog${m.id}"><table class="tb log"><thead><tr><th>${t('Time', '时间')}</th><th class="c-n">${t('Min', '分钟')}</th><th class="c-n">${t('Score', '比分')}</th><th class="c-n">${t('Line', '盘口')}</th><th class="c-n">${t('Over', '大')}</th><th class="c-n">${t('Under', '小')}</th><th>${t('Why', '原因')}</th></tr></thead><tbody>
      ${rows.map((r, i) => { const p = rows[i + 1]; const dl = p && r.line != null && p.line != null ? r.line - p.line : 0; const dw = p && !r.closed && !p.closed ? r.over - p.over : 0; const w = WHY[r.why] || WHY.water;
        return `<tr class="${r.closed ? 'is-sus' : ''} why-${r.why}"><td class="dim">${OU.hhmm(r.clock, true)}</td><td class="c-n">${r.e ? OU.dmE(r.e) + "'" : '–'}</td><td class="c-n">${r.sc}</td>
        <td class="c-n">${L(r.line)}${dl ? ` <i class="${dl > 0 ? 'up' : 'dn'}">${dl > 0 ? '▲' : '▼'}</i>` : ''}</td>
        <td class="c-n">${r.closed ? `<span class="sus">${t('SUS', '封')}</span>` : O(r.over) + (Math.abs(dw) >= 0.01 ? ` <i class="${dw > 0 ? 'up' : 'dn'}">${dw > 0 ? '▲' : '▼'}</i>` : '')}</td>
        <td class="c-n">${r.closed ? '' : O(r.under)}</td><td>${t(w[0], w[1])}</td></tr>`; }).join('')}</tbody></table></div>`;
  };

  B.ht = (m) => {
    const rows = m.htLog.slice().reverse().slice(0, 6);
    const h = m.mktH;
    return `<div class="mk-v big">${h.closed || h.line == null ? `<span class="dim">${m.status === 'pre' ? t('Opens at kick-off', '开赛后开盘') : t('Closed', '已封盘')}</span>` : `${L(h.line)} <span>${O(h.over)} / ${O(h.under)}</span>`}</div>
      <div class="tw"><table class="tb log"><thead><tr><th class="c-n">${t('Min', '分钟')}</th><th class="c-n">${t('Score', '比分')}</th><th class="c-n">${t('Line', '盘口')}</th><th class="c-n">${t('Over', '大')}</th><th class="c-n">${t('Under', '小')}</th></tr></thead><tbody>
      ${rows.map((r) => `<tr class="${r.closed ? 'is-sus' : ''}"><td class="c-n">${r.e}'</td><td class="c-n">${r.sc}</td><td class="c-n">${L(r.line)}</td><td class="c-n">${r.closed ? `<span class="sus">${t('SUS', '封')}</span>` : O(r.over)}</td><td class="c-n">${r.closed ? '' : O(r.under)}</td></tr>`).join('')}</tbody></table></div>`;
  };

  B.books = (m) => {
    const s = OU.snap(m), g = s.goals;
    const cImp = s.mImp;
    const rows = [{ en: 'Crown', zh: '皇冠', id: 3, line: s.line, over: s.over, under: s.under, closed: s.closed, crown: true }].concat(m.books);
    return `<div class="tw"><table class="tb books"><thead><tr><th>${t('Book', '公司')}</th><th class="c-n">id</th><th class="c-n">${t('Line', '盘口')}</th><th class="c-n">${t('Over', '大')}</th><th class="c-n">${t('Under', '小')}</th><th class="c-n" title="${t('Remaining goals implied after removing margin', '去抽水后隐含剩余进球')}">${t('Implied +g', '隐含+球')}</th><th class="c-n">${t('vs Crown', '对比皇冠')}</th></tr></thead><tbody>
      ${rows.map((b) => { const imp = b.closed || b.line == null || m.status === 'ft' ? null : OU.implied(g, b.line, b.over, b.under); const d = imp != null && cImp != null ? imp - cImp : null;
        return `<tr class="${b.crown ? 'main' : ''}"><td>${esc(nm(b))}${b.id === 47 ? ` <i class="tag">${t('sharp', '精明盘')}</i>` : ''}</td><td class="c-n dim">${b.id}</td><td class="c-n">${L(b.line)}</td><td class="c-n">${b.closed ? `<span class="sus">${t('SUS', '封')}</span>` : O(b.over)}</td><td class="c-n">${b.closed ? '' : O(b.under)}</td>
        <td class="c-n">${imp != null ? '+' + imp.toFixed(2) : '–'}</td><td class="c-n ${d != null && Math.abs(d) >= 0.1 ? (d > 0 ? 'pos' : 'neg') : ''}">${b.crown ? '—' : d != null ? sg(d) : '–'}</td></tr>`; }).join('')}</tbody></table></div>`;
  };

  B.prematch = (m) => {
    const [ol, oo, ou] = m.pre.ol, [cl, co, cu] = m.pre.cl;
    const dl = cl - ol;
    return `<div class="pm"><div class="pm-c"><span class="pm-k">${t('Opening', '初盘')}</span><span class="pm-v">${L(ol)}</span><span class="dim">${O(oo)} / ${O(ou)}</span></div>
      <div class="pm-arrow ${dl > 0 ? 'up' : dl < 0 ? 'dn' : ''}">${dl > 0 ? t('Line up', '升盘') : dl < 0 ? t('Line down', '降盘') : t('Same line', '盘口不变')}<br><span>${dl ? sg(dl) : sg(co - oo) + ' ' + t('water', '水')}</span></div>
      <div class="pm-c"><span class="pm-k">${t('Kick-off', '终盘')}</span><span class="pm-v">${L(cl)}</span><span class="dim">${O(co)} / ${O(cu)}</span></div>
      <div class="pm-c"><span class="pm-k">${t('Implied total', '隐含总进球')}</span><span class="pm-v">${m.pre.lam.toFixed(2)}</span><span class="dim">${t('goals, margin removed', '球（去抽水）')}</span></div></div>`;
  };

  B.betfair = (m) => {
    const r = OU.u.rng(OU.u.hashStr(m.home.en + 'bf'));
    const T = m.score[0] + m.score[1];
    const pm = OU.u.pmf(OU.snap(m).model);
    let po = 0; pm.forEach((p, k) => { if (T + k > 2.5) po += p; });
    po = Math.min(0.985, Math.max(0.015, po));
    const back = 1 / po, lay = back * 1.02;
    const vol = Math.round((180 + r() * 900) * 1000);
    return `<div class="bf"><div><span class="dim">${t('Over 2.5 back / lay', '大2.5 买/卖')}</span><b>${back.toFixed(2)} / ${lay.toFixed(2)}</b></div><div><span class="dim">${t('Under 2.5 back', '小2.5 买')}</span><b>${(1 / (1 - po)).toFixed(2)}</b></div><div><span class="dim">${t('Matched', '成交量')}</span><b>€${vol.toLocaleString('en-US')}</b></div><div><span class="dim">${t('Over share of turnover', '大球成交占比')}</span><b>${pct(0.35 + r() * 0.35)}</b></div></div>
      <p class="note">${t('Betfair only covers the 2.5 line in thscore (doc 46).', 'thscore 的必发数据只有 2.5 盘（doc 46）。')}</p>`;
  };

  // ------------------------------------------------------------ pricing
  B.dist = (m, o = {}) => {
    const s = OU.snap(m);
    if (m.status === 'ft') return `<p class="empty">${t('Full time.', '已完场。')}</p>`;
    const mk = OU.u.pmf(s.mImp ?? OU.marketLam(m));
    const md = s.pm;
    const K = 6, w = o.w || 420, h = o.h || 170, pl = 8, bot = 34, top = 14;
    const cw = (w - pl * 2) / K;
    const P = (arr, k) => (k < K - 1 ? arr[k] : 1 - arr.slice(0, K - 1).reduce((a, b) => a + b, 0));
    const ymax = Math.max(...Array.from({ length: K }, (_, k) => Math.max(P(md, k), P(mk, k)))) * 1.15;
    const Y = (v) => top + (1 - v / ymax) * (h - top - bot);
    let bars = '';
    for (let k = 0; k < K; k++) {
      const x = pl + k * cw;
      const T = s.goals + k;
      const res = s.line != null ? OU.outcome('over', s.line, T) : '';
      bars += `<rect class="g-mkt" x="${(x + cw * 0.14).toFixed(1)}" y="${Y(P(mk, k)).toFixed(1)}" width="${(cw * 0.34).toFixed(1)}" height="${(h - bot - Y(P(mk, k))).toFixed(1)}"/>
        <rect class="g-mdl" x="${(x + cw * 0.5).toFixed(1)}" y="${Y(P(md, k)).toFixed(1)}" width="${(cw * 0.34).toFixed(1)}" height="${(h - bot - Y(P(md, k))).toFixed(1)}"/>
        <text class="g-t" x="${(x + cw / 2).toFixed(1)}" y="${(Y(P(md, k)) - 4).toFixed(1)}" text-anchor="middle">${pct(P(md, k))}</text>
        <text class="g-tk" x="${(x + cw / 2).toFixed(1)}" y="${h - bot + 13}" text-anchor="middle">+${k}${k === K - 1 ? '+' : ''}</text>
        <text class="g-t res-${res}" x="${(x + cw / 2).toFixed(1)}" y="${h - bot + 26}" text-anchor="middle">${res ? t({ win: 'O wins', 'half-win': 'O ½ win', push: 'push', 'half-loss': 'O ½ loss', loss: 'U wins' }[res], { win: '大赢', 'half-win': '大赢半', push: '走水', 'half-loss': '大输半', loss: '小赢' }[res]) : ''}</text>`;
    }
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t('Remaining goals distribution', '剩余进球分布')}"><line class="g-grid" x1="${pl}" x2="${w - pl}" y1="${h - bot}" y2="${h - bot}"/>${bars}</svg>
      <p class="legend"><i class="lg-mkt"></i>${t('Crown implied', '皇冠隐含')} (λ ${(s.mImp ?? 0).toFixed(2)}) <i class="lg-mdl"></i>${t('Model', '模型')} (λ ${s.model.toFixed(2)}) · ${t('bottom row: how Over', '底行：大')} ${L(s.line)} ${t('settles', '的结算')}</p>`;
  };

  B.fair = (m) => {
    const s = OU.snap(m);
    if (m.status === 'ft' || s.line == null) return `<p class="empty">${t('No open line.', '无开放盘口。')}</p>`;
    const lines = []; for (let d = -0.5; d <= 0.501; d += 0.25) { const x = Math.round((s.line + d) * 4) / 4; if (x > s.goals) lines.push(x); }
    return `<div class="tw"><table class="tb fair"><thead><tr><th>${t('Line', '盘口')}</th><th class="c-n">P ${t('win', '赢')}</th><th class="c-n">P ${t('push', '走')}</th><th class="c-n">P ${t('lose', '输')}</th>
      <th class="c-n">${t('Fair O', '合理大')}</th><th class="c-n">${t('Crown O', '皇冠大')}</th><th class="c-n">EV O</th><th class="c-n">${t('Fair U', '合理小')}</th><th class="c-n">${t('Crown U', '皇冠小')}</th><th class="c-n">EV U</th><th class="c-n" title="${t('Quarter Kelly, capped at 2% of bankroll', '四分之一凯利，上限资金2%')}">${t('Kelly/4', '凯利/4')}</th></tr></thead><tbody>
      ${lines.map((Lx) => { const main = Lx === s.line; const q = main ? { over: s.over, under: s.under } : OU.altQuote(m, Lx); const f = OU.fair(m, Lx); const eo = q.over * f.W - f.Lo, eu = q.under * f.Lo - f.W;
        const side = eo >= eu ? 'o' : 'u'; const k = side === 'o' ? OU.kelly(f.W, f.Lo, q.over) : OU.kelly(f.Lo, f.W, q.under); const stake = main ? Math.min(0.02, k / 4) * S.bankroll : 0;
        return `<tr class="${main ? 'main' : ''}"><td class="c-line">${L(Lx)}${main ? ` <i class="tag">${t('main', '主盘')}</i>` : ''}</td><td class="c-n">${pct(f.W, 1)}</td><td class="c-n dim">${f.P > 0.001 ? pct(f.P, 1) : '–'}</td><td class="c-n">${pct(f.Lo, 1)}</td>
        <td class="c-n dim">${O(f.over)}</td><td class="c-n${main ? '' : ' der'}">${O(q.over)}</td><td class="c-n ${evc(eo)}">${sp(eo)}</td><td class="c-n dim">${O(f.under)}</td><td class="c-n${main ? '' : ' der'}">${O(q.under)}</td><td class="c-n ${evc(eu)}">${sp(eu)}</td>
        <td class="c-n">${stake >= 50 ? `${side === 'o' ? t('O', '大') : t('U', '小')} ${baht(Math.round(stake / 50) * 50)}` : '–'}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="note">${t('Italic Crown prices are derived from Crown’s main line; thscore does not carry Crown’s alternative lines, so stakes are suggested on the main line only.', '斜体皇冠价由主盘推算；thscore 不提供皇冠副盘，因此只对主盘给出注码建议。')}</p>`;
  };

  B.inputs = (m) => {
    const s = OU.snap(m), p = s.mp;
    const steps = [
      [t('Pre-match total', '赛前总进球'), p.pre, `${t('from Crown kick-off line', '来自皇冠终盘')} ${L(m.pre.cl[0])} @ ${O(m.pre.cl[1])}/${O(m.pre.cl[2])}`],
      [t('× time left', '× 剩余时间'), p.w, `${OU.minsLeft(m)}′ ${t('left; goals are more frequent late', '剩余；比赛后段进球更多')}`],
      [t('× tempo', '× 节奏'), p.tAdj, `${t('last 15′ at', '近15分钟为')} ${p.tempo.toFixed(2)}× ${t('baseline', '基线')}`],
      [t('× red cards', '× 红牌'), p.redAdj, `${m.reds[0] + m.reds[1]} ${t('in match', '张')}`],
      [t('× score state', '× 比分状态'), p.stAdj, `${m.score.join('-')} ${t('at', '于')} ${OU.minLabel(m)}`],
    ];
    return `<div class="inp">${steps.map(([k, v, d], i) => `<div class="inp-r"><span class="inp-k">${k}</span><span class="inp-v">${i ? '×' + v.toFixed(2) : v.toFixed(2)}</span><span class="inp-d">${d}</span></div>`).join('')}
      <div class="inp-r tot"><span class="inp-k">${t('Model: goals still to come', '模型：剩余进球')}</span><span class="inp-v">${s.model.toFixed(2)}</span><span class="inp-d">${t('Poisson mean for the rest of the match', '剩余比赛的泊松均值')}</span></div>
      <div class="inp-r mk"><span class="inp-k">${t('Crown implies', '皇冠隐含')}</span><span class="inp-v">${s.mImp != null ? s.mImp.toFixed(2) : '–'}</span><span class="inp-d">${s.mImp != null ? `${t('gap', '差')} ${sg(s.model - s.mImp)} ${t('goals', '球')}` : t('market closed', '已封盘')}</span></div></div>`;
  };

  B.scenarios = (m) => {
    const s = OU.snap(m);
    if (!OU.isLive(m) && m.status !== 'ht') return `<p class="empty">${t('Scenarios run while the match is live.', '比赛进行中才推演情景。')}</p>`;
    const p = s.mp;
    const lamAt = (e, reds, tAdj = p.tAdj) => m.pre.lam * OU.W(e) * tAdj * (1 + 0.08 * reds);
    const R = m.reds[0] + m.reds[1];
    const sc = [
      [t('Goal in the next 5′', '5分钟内进球'), s.goals + 1, lamAt(m.e + 5, R)],
      [t('No goal for 10′', '10分钟无进球'), s.goals, lamAt(m.e + 10, R)],
      [t('No goal for 10′, tempo fades', '10分钟无进球且节奏下降'), s.goals, lamAt(m.e + 10, R, Math.max(0.75, p.tAdj - 0.2))],
      [t('Red card now', '现在出红牌'), s.goals, lamAt(m.e, R + 1)],
    ];
    return `<div class="tw"><table class="tb"><thead><tr><th>${t('If…', '如果…')}</th><th class="c-n">${t('Goals', '进球')}</th><th class="c-n">${t('Fair line', '合理盘')}</th><th class="c-n">${t('Over', '大')}</th><th class="c-n">${t('Under', '小')}</th><th class="c-n">${t('Your O', '你的大')} ${L(s.line)}</th></tr></thead><tbody>
      ${sc.map(([lab, g, lam]) => { const Lx = OU.chooseLine(lam, g); const q = OU.quote(lam, g, Lx, 0.045); const pm = OU.u.pmf(lam); const { W, Lo } = OU.ouW(pm, g, s.line ?? Lx); return `<tr><td>${lab}</td><td class="c-n">${g}</td><td class="c-n">${L(Lx)}</td><td class="c-n">${O(q.over)}</td><td class="c-n">${O(q.under)}</td><td class="c-n">${pct(W / (W + Lo || 1))}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="note">${t('Prices include Crown-like margin. “Your O” = chance an Over at today’s main line still wins.', '价格含类皇冠抽水。“你的大”=当前主盘的大球最终赢的概率。')}</p>`;
  };

  // ------------------------------------------------------------ timing & records (doc 109)
  B.heat = (m) => {
    const b0 = m.status === 'pre' ? -1 : OU.bandOf(OU.dm(m));
    const rowsD = [[0, 'sb', t('scored', '进球')], [0, 'cb', t('conceded', '失球')], [1, 'sb', t('scored', '进球')], [1, 'cb', t('conceded', '失球')]];
    const mx = Math.max(1, ...rowsD.map(([s, k]) => Math.max(...OU.prof(m, s)[k])));
    return `<div class="tw"><table class="tb heat"><thead><tr><th></th>${OU.BANDS.map((b, i) => `<th class="c-n ${i === b0 ? 'now' : i < b0 ? 'past' : ''}">${b}</th>`).join('')}<th class="c-n">${t('Total', '合计')}</th></tr></thead><tbody>
      ${rowsD.map(([s, k, lab]) => { const v = OU.prof(m, s)[k]; return `<tr><td class="${s ? 'a' : 'h'}">${B.tm(m, s)} <span class="dim">${lab}</span></td>${v.map((x, i) => `<td class="c-n hc ${i === b0 ? 'now' : i < b0 ? 'past' : ''}" style="--a:${(x / mx).toFixed(2)}">${x}</td>`).join('')}<td class="c-n">${v.reduce((a, b) => a + b, 0)}</td></tr>`; }).join('')}
      <tr class="sub"><td>${t('First goal (home side)', '首个进球时间（主队）')}</td>${OU.prof(m, 0).fb.map((x, i) => `<td class="c-n ${i < b0 ? 'past' : ''}">${x || ''}</td>`).join('')}<td></td></tr></tbody></table></div>
      <p class="note">${t('thscore groups goal times in 10-minute bands with 41–45 and 46–50 split out. Faded columns are already played.', 'thscore 按10分钟分段，41–45和46–50单列。变淡的列为已踢时段。')}</p>`;
  };

  B.remain = (m) => {
    const b0 = m.status === 'pre' ? 0 : OU.bandOf(OU.dm(m) + 1);
    const row = (s) => { const P = OU.prof(m, s); const ts = P.sb.reduce((a, x) => a + x, 0) || 1, tc = P.cb.reduce((a, x) => a + x, 0) || 1; const rs = P.sb.slice(b0).reduce((a, x) => a + x, 0) / ts, rc = P.cb.slice(b0).reduce((a, x) => a + x, 0) / tc;
      const gpg = (P.st.GF / P.st.P) * rs, cpg = (P.st.GA / P.st.P) * rc;
      return `<tr><td class="${s ? 'a' : 'h'}">${B.tm(m, s)}</td><td class="c-n">${pct(rs)}</td><td class="c-n">${pct(rc)}</td><td class="c-n">${gpg.toFixed(2)}</td><td class="c-n">${cpg.toFixed(2)}</td><td class="c-n">${pct(P.g2 / (P.g1 + P.g2 || 1))}</td></tr>`; };
    return `<div class="tw"><table class="tb"><thead><tr><th>${t('From', '自')} ${OU.BANDS[b0]}′</th><th class="c-n">${t('Share of goals for', '进球占比')}</th><th class="c-n">${t('Share against', '失球占比')}</th><th class="c-n">${t('Avg for, rest', '剩余场均进')}</th><th class="c-n">${t('Avg against, rest', '剩余场均失')}</th><th class="c-n">${t('2nd-half share', '下半场进球占比')}</th></tr></thead><tbody>${row(0)}${row(1)}</tbody></table></div>`;
  };

  B.goalsDist = (m) => {
    const row = (s) => { const P = OU.prof(m, s); return `<tr><td class="${s ? 'a' : 'h'}">${B.tm(m, s)}</td>${P.gd.map((x) => `<td class="c-n">${x}</td>`).join('')}<td class="c-n">${P.g1}</td><td class="c-n">${P.g2}</td></tr>`; };
    const hf = (s) => { const P = OU.prof(m, s); const lab = [t('W', '胜'), t('D', '平'), t('L', '负')]; return `<table class="tb htft"><caption>${B.tm(m, s)} · ${t('HT/FT', '半全场')}</caption><thead><tr><th>${t('HT↓ FT→', '半↓全→')}</th>${lab.map((x) => `<th class="c-n">${x}</th>`).join('')}</tr></thead><tbody>${[0, 1, 2].map((i) => `<tr><th>${lab[i]}</th>${[0, 1, 2].map((j) => `<td class="c-n hc" style="--a:${(P.htft[i * 3 + j] / 6).toFixed(2)}">${P.htft[i * 3 + j]}</td>`).join('')}</tr>`).join('')}</tbody></table>`; };
    return `<div class="tw"><table class="tb"><thead><tr><th>${t('Team goals in a match', '单场进球数')}</th><th class="c-n">0</th><th class="c-n">1</th><th class="c-n">2</th><th class="c-n">3</th><th class="c-n">4+</th><th class="c-n">${t('1H goals', '上半场')}</th><th class="c-n">${t('2H goals', '下半场')}</th></tr></thead><tbody>${row(0)}${row(1)}</tbody></table></div>
      <div class="htft-wrap">${hf(0)}${hf(1)}</div>`;
  };

  B.ouRecord = (m) => {
    const r = (o) => `<td class="c-n">${o.n}</td><td class="c-n">${o.over}</td><td class="c-n dim">${o.push}</td><td class="c-n">${o.under}</td><td class="c-n"><span class="rate" style="--p:${(o.over / (o.n || 1)).toFixed(2)}">${pct(o.over / (o.n || 1))}</span></td><td class="c-n dim">${(o.goals / (o.n || 1)).toFixed(2)}</td>`;
    const team = (s, key) => { const P = OU.prof(m, s); const R = P[key]; return `<tr class="grp"><td colspan="7" class="${s ? 'a' : 'h'}">${B.tm(m, s)} <span class="dim">#${P.rank}</span></td></tr>
      <tr><td>${t('All', '总')}</td>${r(R.total)}</tr><tr><td>${t('Home', '主')}</td>${r(R.home)}</tr><tr><td>${t('Away', '客')}</td>${r(R.away)}</tr>`; };
    const tb = (key, cap) => `<table class="tb ou"><caption>${cap}</caption><thead><tr><th></th><th class="c-n">${t('P', '场')}</th><th class="c-n">${t('Over', '大')}</th><th class="c-n">${t('Push', '走')}</th><th class="c-n">${t('Under', '小')}</th><th class="c-n">${t('Over %', '大球率')}</th><th class="c-n">${t('Goals/g', '场均球')}</th></tr></thead><tbody>${team(0, key)}${team(1, key)}</tbody></table>`;
    return `<div class="tw two">${tb('ou', t('Full time', '全场'))}${tb('ouH', t('First half', '半场'))}</div>`;
  };

  B.recent = (m) => [0, 1].map((s) => { const P = OU.prof(m, s); return `<div class="rec"><span class="rec-t ${s ? 'a' : 'h'}">${B.tm(m, s)}</span><span class="rec-k">${t('FT', '全场')}</span><span class="chips">${P.recent6.map(B.chip).join('')}</span><span class="rec-k">${t('1H', '半场')}</span><span class="chips">${P.recent6H.map(B.chip).join('')}</span></div>`; }).join('') + `<p class="note">${t('Oldest on the left. O = over, U = under, P = push against Crown’s line.', '左边最早。大/小/走以皇冠盘口为准。')}</p>`;

  const dstr = (ms) => { const d = new Date(ms + 7 * 3600e3); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };
  B.last = (m, s) => {
    const P = OU.prof(m, s);
    return `<div class="tw"><table class="tb last"><caption class="${s ? 'a' : 'h'}">${B.tm(m, s)}</caption><thead><tr><th>${t('Date', '日期')}</th><th></th><th>${t('Opponent', '对手')}</th><th class="c-n">${t('Score', '比分')}</th><th class="c-n">${t('HT', '半场')}</th><th class="c-n">${t('Line', '盘口')}</th><th class="c-n">${t('FT', '全')}</th><th class="c-n">${t('1H', '半')}</th></tr></thead><tbody>
      ${P.last.map((x) => `<tr><td class="dim">${dstr(x.date)}</td><td class="dim">${x.home ? t('H', '主') : t('A', '客')}</td><td>${esc(nm(x.opp))}</td><td class="c-n">${x.gf}-${x.ga}</td><td class="c-n dim">${x.hf}-${x.ha}</td><td class="c-n">${L(x.line)}</td><td class="c-n">${B.chip(x.res)}</td><td class="c-n">${B.chip(x.resH)}</td></tr>`).join('')}</tbody></table></div>`;
  };

  B.h2h = (m) => {
    const H = OU.h2h(m);
    return `<div class="tw"><table class="tb"><thead><tr><th>${t('Date', '日期')}</th><th>${t('Home', '主')}</th><th class="c-n">${t('Score', '比分')}</th><th class="c-n">${t('HT', '半场')}</th><th>${t('Away', '客')}</th><th class="c-n">${t('Crown line', '皇冠盘')}</th><th class="c-n">O/U</th></tr></thead><tbody>
      ${H.map((x) => { const a = x.homeIsHome ? 0 : 1; return `<tr><td class="dim">${dstr(x.date)}/${new Date(x.date).getUTCFullYear() % 100}</td><td>${B.tm(m, a)}</td><td class="c-n">${x.homeIsHome ? x.gh + '-' + x.ga : x.ga + '-' + x.gh}</td><td class="c-n dim">${x.homeIsHome ? x.hh + '-' + x.ha : x.ha + '-' + x.hh}</td><td>${B.tm(m, 1 - a)}</td><td class="c-n">${L(x.line)}</td><td class="c-n">${B.chip(x.res)}</td></tr>`; }).join('')}</tbody></table></div>`;
  };

  B.standings = (m) => {
    const row = (s) => { const P = OU.prof(m, s), st = P.st; return `<tr><td class="c-n">${P.rank}</td><td class="${s ? 'a' : 'h'}">${B.tm(m, s)}</td><td class="c-n">${st.P}</td><td class="c-n">${st.W}</td><td class="c-n">${st.D}</td><td class="c-n">${st.L}</td><td class="c-n">${st.GF}</td><td class="c-n">${st.GA}</td><td class="c-n">${st.pts}</td><td class="c-n">${((st.GF + st.GA) / st.P).toFixed(2)}</td></tr>`; };
    return `<div class="tw"><table class="tb"><thead><tr><th class="c-n">#</th><th>${t('Team', '球队')}</th><th class="c-n">${t('P', '赛')}</th><th class="c-n">${t('W', '胜')}</th><th class="c-n">${t('D', '平')}</th><th class="c-n">${t('L', '负')}</th><th class="c-n">${t('GF', '进')}</th><th class="c-n">${t('GA', '失')}</th><th class="c-n">${t('Pts', '分')}</th><th class="c-n">${t('Goals/g', '场均总球')}</th></tr></thead><tbody>${row(0)}${row(1)}</tbody></table></div>`;
  };

  // ------------------------------------------------------------ intel
  B.pitch = (m, o = {}) => {
    const w = o.w || 640, h = o.h || 380;
    const offs = new Set(m.events.filter((e) => e.type === 'sub').map((e) => e.off));
    const ons = m.events.filter((e) => e.type === 'sub');
    const side = (s) => {
      const P = OU.prof(m, s);
      return P.xi.map((p) => {
        const fx = p.row === 0 ? 0.04 : 0.06 + (p.row / (P.rows - 1)) * 0.4;
        const x = s ? w * (1 - fx) : w * fx;
        const y = h * ((p.col + 1) / (p.of + 1));
        const off = offs.has(p.name);
        const sub = off ? ons.find((e) => e.off === p.name) : null;
        return `<g class="pl ${s ? 'a' : 'h'}${off ? ' off' : ''}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12"/><text class="pl-n" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${p.n}</text>
          <text class="pl-t" x="${x.toFixed(1)}" y="${(y + 25).toFixed(1)}" text-anchor="middle">${esc(p.name.split(' ').slice(1).join(' '))}${sub ? ' ↓' + OU.dmE(sub.e) + "'" : ''}</text></g>`;
      }).join('');
    };
    return `<svg class="chart pitch" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t('Lineups', '阵容')}">
      <rect class="p-turf" x="0" y="0" width="${w}" height="${h}" rx="6"/><line class="p-l" x1="${w / 2}" x2="${w / 2}" y1="0" y2="${h}"/><circle class="p-l" cx="${w / 2}" cy="${h / 2}" r="${h * 0.14}"/>
      <rect class="p-l" x="0" y="${h * 0.22}" width="${w * 0.13}" height="${h * 0.56}"/><rect class="p-l" x="${w * 0.87}" y="${h * 0.22}" width="${w * 0.13}" height="${h * 0.56}"/>
      ${side(0)}${side(1)}
      <text class="p-f" x="10" y="${h - 8}">${B.tm(m, 0)} ${OU.prof(m, 0).form}</text><text class="p-f" x="${w - 10}" y="${h - 8}" text-anchor="end">${OU.prof(m, 1).form} ${B.tm(m, 1)}</text></svg>`;
  };

  B.absences = (m) => `<div class="tw"><table class="tb"><thead><tr><th>${t('Team', '球队')}</th><th>${t('Player', '球员')}</th><th>${t('Pos', '位置')}</th><th>${t('Reason', '原因')}</th><th></th></tr></thead><tbody>
    ${[0, 1].map((s) => { const a = OU.prof(m, s).absent; return a.length ? a.map((x) => `<tr><td class="${s ? 'a' : 'h'}">${B.tm(m, s)}</td><td>${esc(x.name)}</td><td>${x.pos}</td><td>${esc(nm(x.reason))}</td><td>${x.key ? `<i class="tag warn">${t('key player', '主力')}</i>` : ''}</td></tr>`).join('') : `<tr><td class="${s ? 'a' : 'h'}">${B.tm(m, s)}</td><td colspan="4" class="dim">${t('No reported absences', '无伤停报告')}</td></tr>`; }).join('')}</tbody></table></div>`;

  B.subs = (m) => {
    const subs = m.events.filter((e) => e.type === 'sub').reverse();
    const n = (s, tag) => subs.filter((e) => e.s === s && e.tag === tag).length;
    return `<div class="subsum">${[0, 1].map((s) => `<span class="${s ? 'a' : 'h'}">${B.tm(m, s)}: ${n(s, 'att')} ${t('att', '攻')} · ${n(s, 'def')} ${t('def', '守')} · ${n(s, 'like')} ${t('like', '同')}</span>`).join('')}</div>` +
      (subs.length ? `<ol class="tl">${subs.map((e) => `<li class="tl-${e.s ? 'a' : 'h'}"><span class="tl-m">${OU.dmE(e.e)}'</span><span class="tl-t">${esc(e.who)} <span class="dim">⇄ ${esc(e.off)}</span></span><i class="tag tag-${e.tag}">${t(TAG[e.tag][0], TAG[e.tag][1])}</i></li>`).join('')}</ol>` : `<p class="empty">${t('No substitutions yet. Each one is tagged attacking, defensive or like for like from the positions swapped.', '暂无换人。每次换人会根据换上换下位置标注进攻型、防守型或同位置。')}</p>`);
  };

  B.conditions = (m) => {
    const P0 = OU.prof(m, 0), P1 = OU.prof(m, 1);
    const kv = [[t('Venue', '场地'), esc(m.venue)], [t('Weather', '天气'), `${t(m.wx[0], m.wx[1])}, ${m.wx[2]}°C`], [t('Rest days', '休息天数'), `${B.tm(m, 0)} ${P0.lastDays} · ${B.tm(m, 1)} ${P1.lastDays}`],
      [t('Next match', '下一场'), `${B.tm(m, 0)} ${t('in', '')} ${P0.nextDays}${t('d', '天后')} (${esc(nm(P0.nextComp))}) · ${B.tm(m, 1)} ${t('in', '')} ${P1.nextDays}${t('d', '天后')} (${esc(nm(P1.nextComp))})`],
      [t('Formations', '阵型'), `${P0.form} v ${P1.form}`], [t('Referee', '裁判'), `<span class="dim">${t('Not in the thscore feed. Needs a second source.', 'thscore 无裁判数据，需另找来源。')}</span>`]];
    return `<dl class="kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  };

  B.briefing = (m) => {
    const P0 = OU.prof(m, 0), P1 = OU.prof(m, 1);
    const o0 = P0.ou.total, o1 = P1.ou.total;
    return `<p class="brief">${t(
      `${esc(m.home.en)} (#${P0.rank}) host ${esc(m.away.en)} (#${P1.rank}). ${esc(m.home.en)} average ${((P0.st.GF + P0.st.GA) / P0.st.P).toFixed(1)} total goals a game and went over Crown’s line ${o0.over} times in ${o0.n}; ${esc(m.away.en)} ${o1.over} in ${o1.n}. ${P0.absent.filter((x) => x.key).length + P1.absent.filter((x) => x.key).length} key players are missing between them. Crown opened ${L(m.pre.ol[0])} and moved to ${L(m.pre.cl[0])} by kick-off.`,
      `${esc(m.home.zh)}（第${P0.rank}）主场迎战${esc(m.away.zh)}（第${P1.rank}）。${esc(m.home.zh)}场均总进球 ${((P0.st.GF + P0.st.GA) / P0.st.P).toFixed(1)}，${o0.n} 场对皇冠盘走大 ${o0.over} 次；${esc(m.away.zh)} ${o1.n} 场走大 ${o1.over} 次。两队合计缺阵主力 ${P0.absent.filter((x) => x.key).length + P1.absent.filter((x) => x.key).length} 人。皇冠初盘 ${L(m.pre.ol[0])}，开赛时 ${L(m.pre.cl[0])}。`)}</p>
      <p class="note">${t('In production this is thscore’s own editorial text (doc 272), in Thai or English.', '正式版使用 thscore 的编辑文本（doc 272）。')}</p>`;
  };

  // ------------------------------------------------------------ signals
  B.rules = (m, o = {}) => `<div class="rules">${OU.RULES.map((r) => {
    const ev = OU.evalRule(r, m);
    const all = OU.matches.filter((x) => OU.evalRule(r, x).met).length;
    const near = OU.matches.filter((x) => { const e = OU.evalRule(r, x); return !e.met && e.n === e.of - 1; }).length;
    return `<div class="rule ${S.ruleOn[r.id] ? 'on' : 'off'} ${ev.met ? 'met' : ''}">
      <div class="rule-h"><button class="tgl" data-act="rule" data-id="${r.id}" aria-pressed="${S.ruleOn[r.id]}">${S.ruleOn[r.id] ? t('On', '开') : t('Off', '关')}</button>
      <b>${esc(t(r.en, r.zh))}</b><i class="tag">${r.side === 'best' ? t('either side', '大小皆可') : B.side(r.side)}</i>
      <span class="rule-c">${all} ${t('firing', '触发')} · ${near} ${t('close', '接近')}</span></div>
      ${o.conds === false ? '' : `<ul class="conds">${ev.conds.map((c) => `<li class="${c.ok ? 'ok' : 'no'}">${c.ok ? '✓' : '✗'} ${esc(t(c.en, c.zh))}</li>`).join('')}</ul>`}</div>`; }).join('')}</div>
    <p class="note">${t('Ticks and crosses are for the focused match. Backtest hit rates need stored in-play history (thscore keeps only 3 minutes), so they appear once the tool has recorded a few months.', '勾叉针对当前聚焦比赛。回测胜率需要已存储的滚球历史（thscore 只保留3分钟），工具记录几个月后才会显示。')}</p>`;

  B.feed = (n = 14) => {
    const a = S.alerts.slice(0, n);
    if (!a.length) return `<p class="empty">${t('No triggers yet. When a rule’s conditions all hold, the match appears here with the price at that moment.', '暂无触发。规则条件全部满足时，比赛和当时价格会出现在这里。')}</p>`;
    return `<ol class="feed">${a.map((x) => { const m = OU.byId(x.mid); const r = OU.RULES.find((y) => y.id === x.rule);
      return `<li data-act="focus" data-id="${x.mid}" class="${x.silent ? '' : 'new'}"><span class="fd-t dim">${OU.hhmm(x.clock)}</span><b class="fd-r">${esc(t(r.en, r.zh))}</b><span class="fd-m">${B.vs(m)} <span class="dim">${OU.dmE(x.e)}' ${x.sc}</span></span><span class="fd-p">${B.side(x.side)} ${L(x.line)} @ ${O(x.odds)}</span><span class="fd-e ${evc(x.ev)}">${sp(x.ev)}</span></li>`; }).join('')}</ol>`;
  };

  B.near = () => {
    const ms = OU.matches.filter((m) => OU.isLive(m) || m.status === 'ht');
    return `<div class="tw"><table class="tb near"><thead><tr><th>${t('Match', '比赛')}</th><th class="c-n">${t('Min', '时间')}</th>${OU.RULES.map((r) => `<th class="c-n" title="${esc(t(r.en, r.zh))}">${esc(t(r.en, r.zh)).split(' ').slice(0, 2).join(' ')}</th>`).join('')}</tr></thead><tbody>
      ${ms.map((m) => `<tr data-act="focus" data-id="${m.id}" class="${m.id === S.focusId ? 'foc' : ''}"><td>${B.vs(m)}</td><td class="c-n">${OU.minLabel(m)}</td>${OU.RULES.map((r) => { const e = OU.evalRule(r, m); return `<td class="c-n nc ${e.met ? 'met' : e.n === e.of - 1 ? 'close' : ''}">${e.n}/${e.of}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  };

  // ------------------------------------------------------------ ledger
  B.positions = () => {
    if (!S.positions.length) return `<p class="empty">${t('No open bets. Press B or use the ticket to log one.', '暂无持仓。按 B 或使用下注单记录。')}</p>`;
    return `<div class="tw"><table class="tb posn"><thead><tr><th>#</th><th>${t('Match', '比赛')}</th><th class="c-n">${t('At', '下注时')}</th><th>${t('Bet', '注项')}</th><th class="c-n">${t('Odds', '水位')}</th><th class="c-n">${t('Stake', '注额')}</th><th class="c-n">${t('Now', '现在')}</th><th class="c-n">${t('If it ended now', '若现在结束')}</th><th class="c-n">EV</th><th></th></tr></thead><tbody>
      ${S.positions.map((p) => { const m = OU.byId(p.mid); const T = m.score[0] + m.score[1]; const now = OU.outcome(p.side, p.line, T); const pnl = p.stake * OU.settle(p.side, p.line, p.odds, T);
        const pm = OU.snap(m).pm; let ev = 0; pm.forEach((q, k) => (ev += q * OU.settle(p.side, p.line, p.odds, T + k))); if (m.status === 'ft') ev = OU.settle(p.side, p.line, p.odds, T);
        return `<tr class="${m.id === S.focusId ? 'foc' : ''}"><td class="dim">${p.id}</td><td data-act="focus" data-id="${m.id}">${B.vs(m)} <span class="dim">${OU.minLabel(m)} ${m.score.join('-')}</span></td><td class="c-n dim">${OU.dmE(p.e)}' ${p.sc}</td>
        <td><b>${B.side(p.side)} ${L(p.line)}</b></td><td class="c-n">${O(p.odds)}</td><td class="c-n">${baht(p.stake)}</td><td class="c-n"><i class="st st-${now}">${t({ win: 'winning', 'half-win': '½ win', push: 'push', 'half-loss': '½ loss', loss: 'losing' }[now], { win: '赢', 'half-win': '赢半', push: '走', 'half-loss': '输半', loss: '输' }[now])}</i></td>
        <td class="c-n ${evc(pnl)}">${money(pnl)}</td><td class="c-n ${evc(ev)}">${money(ev * p.stake)}</td><td><button class="mini" data-act="close" data-id="${p.id}">${t('Remove', '移除')}</button></td></tr>`; }).join('')}</tbody></table></div>`;
  };

  B.pnl = (m) => {
    const x = OU.exposure(m);
    if (!x.pos.length) return `<p class="empty">${t('No bets on this match.', '本场暂无注单。')}</p>`;
    return `<div class="tw"><table class="tb pnl"><thead><tr><th>${t('Final total goals →', '终场总进球 →')}</th>${x.Ts.map((T, i) => `<th class="c-n">${T}${i === 4 ? '+' : ''}</th>`).join('')}</tr>
      <tr class="sub"><th>${t('Model chance', '模型概率')}</th>${x.probs.map((p) => `<th class="c-n dim">${pct(p)}</th>`).join('')}</tr></thead><tbody>
      ${x.rows.map((r) => `<tr><td>${r.p.id} ${B.side(r.p.side)} ${L(r.p.line)} @ ${O(r.p.odds)}</td>${r.pnl.map((v) => `<td class="c-n ${evc(v)}">${money(v)}</td>`).join('')}</tr>`).join('')}
      <tr class="tot"><td>${t('Total', '合计')}</td>${x.tot.map((v) => `<td class="c-n ${evc(v)}">${money(v)}</td>`).join('')}</tr></tbody></table></div>
      <p class="note">${t('Expected value of this book:', '本场注单期望值：')} <b class="${evc(x.ev)}">${money(x.ev)}</b></p>`;
  };

  B.hedge = (m) => {
    const h = OU.hedge(m), x = OU.exposure(m);
    if (!x.pos.length) return `<p class="empty">${t('Nothing to hedge on this match.', '本场无需对冲。')}</p>`;
    if (!h) return `<p class="empty">${t('Crown’s O/U is closed, or your book is already flat.', '皇冠大小已封盘，或注单已平衡。')}</p>`;
    return `<div class="hg"><div class="hg-p">${t('Bet', '下注')} <b>${B.side(h.side)} ${L(h.line)} @ ${O(h.odds)}</b> ${t('for', '金额')} <b>${baht(h.stake)}</b></div>
      <div class="tw"><table class="tb"><thead><tr><th></th>${x.Ts.map((T, i) => `<th class="c-n">${T}${i === 4 ? '+' : ''}</th>`).join('')}<th class="c-n">EV</th></tr></thead><tbody>
      <tr><td>${t('Now', '现在')}</td>${x.tot.map((v) => `<td class="c-n ${evc(v)}">${money(v)}</td>`).join('')}<td class="c-n">${money(x.ev)}</td></tr>
      <tr class="tot"><td>${t('After hedge', '对冲后')}</td>${h.after.map((v) => `<td class="c-n ${evc(v)}">${money(v)}</td>`).join('')}<td class="c-n">${money(h.ev)}</td></tr></tbody></table></div>
      <button class="btn" data-act="hedge">${t('Log this hedge', '记录此对冲')}</button></div>
      <p class="note">${t('Stake chosen to make the outcome as even as possible across final totals, weighted by the model’s chances.', '注额按模型概率加权，使各终场总进球下的结果尽量平均。')}</p>`;
  };

  B.ticket = (m) => {
    const s = OU.snap(m), tk = S.ticket;
    if (s.closed || m.status === 'ft' || m.status === 'pre') return `<p class="empty">${m.status === 'pre' ? t('In-play betting opens at kick-off.', '开赛后才有滚球。') : t('Crown’s O/U is closed. The ticket reopens with the market.', '皇冠大小已封盘，重开后可下单。')}</p>`;
    const Lx = tk.line != null && tk.line > s.goals ? tk.line : s.line;
    const q = Lx === s.line ? { over: s.over, under: s.under } : OU.altQuote(m, Lx);
    const odds = tk.side === 'over' ? q.over : q.under;
    const f = OU.fair(m, Lx);
    const W = tk.side === 'over' ? f.W : f.Lo, Lo = tk.side === 'over' ? f.Lo : f.W;
    const ev = odds * W - Lo;
    const k = Math.min(0.02, OU.kelly(W, Lo, odds) / 4) * S.bankroll;
    const opts = [-0.5, -0.25, 0, 0.25, 0.5].map((d) => s.line + d).filter((x) => x > s.goals);
    return `<form class="tk" data-form="ticket" onsubmit="return false">
      <div class="seg"><button type="button" data-act="tside" data-id="over" class="${tk.side === 'over' ? 'on' : ''}">${t('Over', '大')}</button><button type="button" data-act="tside" data-id="under" class="${tk.side === 'under' ? 'on' : ''}">${t('Under', '小')}</button></div>
      <label for="tk-line">${t('Line', '盘口')}</label><select id="tk-line" data-act="tline">${opts.map((x) => `<option value="${x}" ${x === Lx ? 'selected' : ''}>${L(x)}${x === s.line ? ' · ' + t('main', '主盘') : ''}</option>`).join('')}</select>
      <label>${t('Crown price', '皇冠水位')}</label><output>${O(odds)}</output>
      <label for="tk-stake">${t('Stake ฿', '注额 ฿')}</label><input id="tk-stake" inputmode="numeric" value="${tk.stake}" data-act="tstake">
      <label>${t('Model EV', '模型EV')}</label><output class="${evc(ev)}">${sp(ev)}</output>
      <label>${t('Kelly/4', '凯利/4')}</label><output>${k >= 50 ? baht(Math.round(k / 50) * 50) : t('no bet', '不下注')}</output>
      <button class="btn" type="button" data-act="bet">${t('Log bet', '记录注单')} · ${B.side(tk.side)} ${L(Lx)} @ ${O(odds)}</button></form>
      <p class="note">${t('Logging only. The tool never places bets with Crown.', '仅记录，工具不会向皇冠下单。')}</p>`;
  };

  B.session = () => {
    const rows = S.settled.map((b) => ({ ...b, pnl: b.stake * OU.settle(b.side, b.line, b.odds, b.final), clv: (1 + b.odds) / (1 + b.close) - 1 }));
    const turn = rows.reduce((a, b) => a + b.stake, 0), pnl = rows.reduce((a, b) => a + b.pnl, 0), clv = rows.reduce((a, b) => a + b.clv, 0) / rows.length;
    const limit = 10000, used = Math.max(0, -pnl);
    return `<div class="ss"><div><span class="dim">${t('Bets', '注数')}</span><b>${rows.length}</b></div><div><span class="dim">${t('Turnover', '流水')}</span><b>${baht(turn)}</b></div><div><span class="dim">${t('P&L', '盈亏')}</span><b class="${evc(pnl)}">${money(pnl)}</b></div><div><span class="dim">ROI</span><b class="${evc(pnl)}">${sp(pnl / turn)}</b></div><div><span class="dim" title="${t('Closing line value: your price against Crown’s last price before the line moved', '收盘价值：你的水位对比皇冠变盘前最后水位')}">${t('Avg CLV', '平均CLV')}</span><b class="${evc(clv)}">${sp(clv)}</b></div></div>
      <div class="stop"><span>${t('Daily stop-loss', '当日止损')} ${baht(limit)}</span><span class="stop-b"><i style="width:${Math.min(100, (used / limit) * 100).toFixed(0)}%"></i></span><span class="dim">${t('used', '已用')} ${baht(used)}</span></div>
      <div class="tw"><table class="tb"><thead><tr><th>${t('Time', '时间')}</th><th>${t('Match', '比赛')}</th><th>${t('Bet', '注项')}</th><th class="c-n">${t('Odds', '水位')}</th><th class="c-n">${t('Close', '收盘')}</th><th class="c-n">${t('Final', '终场')}</th><th class="c-n">${t('Result', '结果')}</th><th class="c-n">${t('P&L', '盈亏')}</th></tr></thead><tbody>
      ${rows.map((b) => `<tr><td class="dim">${OU.hhmm(b.clock)}</td><td>${esc(nm(b.m))}</td><td>${B.side(b.side)} ${L(b.line)}</td><td class="c-n">${O(b.odds)}</td><td class="c-n dim">${O(b.close)}</td><td class="c-n">${b.final}</td><td class="c-n">${t(OU.outcome(b.side, b.line, b.final), { win: '赢', 'half-win': '赢半', push: '走', 'half-loss': '输半', loss: '输' }[OU.outcome(b.side, b.line, b.final)])}</td><td class="c-n ${evc(b.pnl)}">${money(b.pnl)}</td></tr>`).join('')}</tbody></table></div>`;
  };

  B.settle = (m) => {
    const s = OU.snap(m);
    const Lx = s.line ?? 2.25;
    const base = Math.floor(Lx - 0.25);
    const Ts = [base, base + 1, base + 2].filter((x) => x >= 0);
    const lab = (r) => t({ win: 'win', 'half-win': 'half win', push: 'stake back', 'half-loss': 'half loss', loss: 'loss' }[r], { win: '全赢', 'half-win': '赢一半', push: '退本金', 'half-loss': '输一半', loss: '全输' }[r]);
    return `<div class="tw"><table class="tb"><thead><tr><th>${t('Final total', '终场总进球')}</th><th>${t('Over', '大')} ${L(Lx)}</th><th>${t('Under', '小')} ${L(Lx)}</th></tr></thead><tbody>
      ${Ts.map((T) => `<tr><td class="c-n">${T}</td><td class="res-${OU.outcome('over', Lx, T)}">${lab(OU.outcome('over', Lx, T))}</td><td class="res-${OU.outcome('under', Lx, T)}">${lab(OU.outcome('under', Lx, T))}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">${OU.isQuarter(Lx) ? t(`${L(Lx)} is a quarter line: half the stake rides on ${Lx - 0.25}, half on ${Lx + 0.25}.`, `${L(Lx)} 是四分之一盘：一半注额按 ${Lx - 0.25}，一半按 ${Lx + 0.25} 结算。`) : t(`${L(Lx)} is a ${Number.isInteger(Lx) ? 'whole line: landing exactly on it returns the stake' : 'half line: no push is possible'}.`, `${L(Lx)} ${Number.isInteger(Lx) ? '是整数盘：刚好打平退还本金' : '是半球盘：不会走水'}。`)}</p>`;
  };
})();
