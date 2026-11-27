/* PROTOTYPE (throwaway) · Style C · Analyst
   Light analyst report. Each page opens with the question it answers and a verdict,
   then a sticky column of plain-language reads beside numbered figures and tables. */
(function () {
  'use strict';
  const OU = window.OU, S = OU.S, B = OU.B, t = OU.t;
  const { sp, evc, esc, money } = B.u;
  const L = OU.fmtLine, O = OU.fmtOdds;

  let fig = 0;
  const F = (k, body, wide = false) => { fig++; return `<figure class="a-f${wide ? ' wide' : ''}"><figcaption><span class="a-no">${S.page}.${fig}</span>${B.title(k)}<em>thscore ${B.src(k)}</em></figcaption>${body}</figure>`; };

  function verdict(m, page) {
    const s = OU.snap(m);
    if (page === 'radar') {
      const live = OU.matches.filter((x) => OU.isLive(x) && !OU.snap(x).closed);
      const top = live.slice().sort((a, b) => (OU.snap(b).best?.ev ?? -9) - (OU.snap(a).best?.ev ?? -9))[0];
      if (!top) return { tone: 'neu', head: t('No open live markets', '暂无开放的滚球盘'), sub: '' };
      const ts = OU.snap(top);
      return { tone: ts.best.ev > 0.03 ? 'pos' : 'neu', head: `${B.vs(top)} · ${ts.best.side === 'over' ? t('Over', '大') : t('Under', '小')} ${L(ts.line)} @ ${O(ts.best.side === 'over' ? ts.over : ts.under)}`, sub: t(`Largest model edge of ${live.length} open markets: ${sp(ts.best.ev)} at ${OU.minLabel(top)}.`, `${live.length} 个开放盘口中模型优势最大：${sp(ts.best.ev)}，时间 ${OU.minLabel(top)}。`) };
    }
    if (page === 'ledger') {
      const x = OU.exposure(m);
      return { tone: evc(x.ev) === 'pos' ? 'pos' : evc(x.ev) === 'neg' ? 'neg' : 'neu', head: `${S.positions.length} ${t('open bets', '笔持仓')} · ${t('this match EV', '本场期望')} ${money(x.ev)}`, sub: x.pos.length ? t(`Worst final total ${money(Math.min(...x.tot))}, best ${money(Math.max(...x.tot))}.`, `最差 ${money(Math.min(...x.tot))}，最好 ${money(Math.max(...x.tot))}。`) : t('No bets on the focused match.', '聚焦比赛暂无注单。') };
    }
    if (m.status === 'ft') return { tone: 'neu', head: t('Full time', '已完场') + ' ' + m.score.join('-'), sub: '' };
    if (s.closed) return { tone: 'warn', head: t('Crown O/U suspended', '皇冠大小封盘'), sub: t('Wait for the new line.', '等待新盘口。') };
    if (m.status === 'pre') return { tone: 'neu', head: `${t('Kick-off', '开赛')} ${OU.hhmm(m.ko)} · ${t('Crown', '皇冠')} ${L(s.line)} @ ${O(s.over)} / ${O(s.under)}`, sub: t(`Pre-match total ${m.pre.lam.toFixed(2)} goals.`, `赛前预期总进球 ${m.pre.lam.toFixed(2)}。`) };
    const b = s.best;
    const lean = b.ev > 0.04 ? 'pos' : b.ev < 0.01 ? 'neu' : 'neu';
    return { tone: lean, head: b.ev > 0.02 ? `${t('Lean', '倾向')} ${b.side === 'over' ? t('Over', '大') : t('Under', '小')} ${L(s.line)} @ ${O(b.side === 'over' ? s.over : s.under)} · ${sp(b.ev)}` : `${t('No edge at', '无明显优势：')} ${L(s.line)} @ ${O(s.over)} / ${O(s.under)}`,
      sub: t(`Needs ${s.need.toFixed(2)} goals in ${OU.minsLeft(m)} minutes. Crown implies +${s.mImp.toFixed(2)}, model +${s.model.toFixed(2)}.`, `还需 ${s.need.toFixed(2)} 球，剩约 ${OU.minsLeft(m)} 分钟。皇冠隐含 +${s.mImp.toFixed(2)}，模型 +${s.model.toFixed(2)}。`) };
  }

  function readsFor(m, id) {
    if (id === 'timing' || id === 'records' || id === 'intel') return B.reads(m, id);
    if (id === 'radar') return OU.matches.filter((x) => OU.isLive(x) && !OU.snap(x).closed).sort((a, b) => (OU.snap(b).best?.ev ?? -9) - (OU.snap(a).best?.ev ?? -9)).slice(0, 4).map((x) => { const s = OU.snap(x); return { tone: s.best.ev > 0.03 ? 'pos' : 'neu', html: `<a data-act="focus" data-id="${x.id}">${B.vs(x)}</a> ${OU.minLabel(x)} ${x.score.join('-')}: ${s.best.side === 'over' ? t('over', '大') : t('under', '小')} ${L(s.line)} ${sp(s.best.ev)}, ${t('pressure', '压力')} ${s.pi[0] + s.pi[1]}.` }; });
    if (id === 'signals') return S.alerts.slice(0, 4).map((a) => { const x = OU.byId(a.mid), r = OU.RULES.find((y) => y.id === a.rule); return { tone: 'pos', html: `${OU.hhmm(a.clock)} · <b>${esc(t(r.en, r.zh))}</b> ${B.vs(x)} ${t('at', '于')} ${OU.dmE(a.e)}′, ${B.side(a.side)} ${L(a.line)} @ ${O(a.odds)}.` }; });
    if (id === 'ledger') { const x = OU.exposure(m); return x.rows.map((r) => ({ tone: 'neu', html: `${r.p.id}: ${B.side(r.p.side)} ${L(r.p.line)} @ ${O(r.p.odds)}, ${B.u.baht(r.p.stake)}. ${t('Now', '现在')} ${((o) => t({ win: 'winning', 'half-win': 'half win', push: 'push', 'half-loss': 'half loss', loss: 'losing' }[o], { win: '赢', 'half-win': '赢半', push: '走水', 'half-loss': '输半', loss: '输' }[o]))(OU.outcome(r.p.side, r.p.line, m.score[0] + m.score[1]))}.` })); }
    return B.reads(m, id);
  }

  OU.verdict = verdict;
  OU.readsFor = readsFor;
  OU.variants = OU.variants || {};
  OU.variants.analyst = {
    name: 'Analyst', zh: '分析报告', dark: false,
    idea: ['A light, report-style workspace for daytime prep and for players still learning the numbers. Each page opens with the question it answers and a one-line verdict, and plain-language reads sit beside the figures, so the conclusion comes before the data.', '浅色、报告式工作区，适合白天做功课，也适合仍在学习数据的玩家。每页开头是本页回答的问题和一句话结论，旁边是通俗解读，先给结论再给数据。'],
    frame(m, body) {
      const pg = OU.pageByKey(S.page);
      const v = verdict(m, pg.id);
      return `<header class="a-mast"><div class="a-brand">${t('Over/Under Desk', '大小球工作台')}<span>${t('Crown in-play totals', '皇冠滚球大小')}</span></div>
        <div class="a-focus"><span>${esc(OU.nm(m.league))}</span><b>${B.vs(m)}</b><span class="a-min">${OU.minLabel(m)} · ${m.status === 'pre' ? '' : m.score.join('–')}</span><button data-act="focusprev">‹</button><button data-act="focusnext">›</button></div>
        <div class="a-clock">${OU.hhmm(S.clock)} GMT+7</div></header>
        <nav class="a-tabs" aria-label="${t('Pages', '页面')}">${OU.PAGES.map((p) => `<button data-act="page" data-id="${p.k}" class="${p.k === S.page ? 'on' : ''}"><kbd>${p.k}</kbd>${t(p.en, p.zh)}</button>`).join('')}</nav>
        <div class="a-page"><div class="a-q"><p class="a-eyebrow">${pg.k} · ${t(pg.title[0], pg.title[1])}</p><h1>${t(pg.q[0], pg.q[1])}</h1>
          <div class="a-verdict v-${v.tone}"><b>${v.head}</b><span>${v.sub}</span></div></div>
          <div class="a-cols"><aside class="a-reads"><h2>${t('Reads', '解读')}</h2><ul class="reads">${readsFor(m, pg.id).map((r) => `<li class="rd-${r.tone}">${r.html}</li>`).join('') || `<li class="rd-neu">${t('Nothing notable yet.', '暂无值得注意的信息。')}</li>`}</ul>
          <button class="a-why" data-act="notes">${t('Why this page exists', '为什么需要这一页')} →</button></aside>
          <div class="a-body">${body}</div></div></div>`;
    },
    pages: {
      1: (m) => { fig = 0; return F('scanner', `<div class="a-filters">${['all', 'live', 'watch'].map((f) => `<button data-act="filter" data-id="${f}" class="${S.filter === f ? 'on' : ''}">${t({ all: 'All', live: 'Live', watch: 'Watchlist' }[f], { all: '全部', live: '进行中', watch: '关注' }[f])}</button>`).join('')} · ${['min', 'edge', 'pi'].map((f) => `<button data-act="sort" data-id="${f}" class="${S.sort === f ? 'on' : ''}">${t({ min: 'by minute', edge: 'by edge', pi: 'by pressure' }[f], { min: '按时间', edge: '按优势', pi: '按压力' }[f])}</button>`).join('')}</div>` + B.scanner({ compact: false }), true) + F('near', B.near(), true); },
      2: (m) => { fig = 0; return F('scoreboard', B.scoreboard(m)) + F('ladder', B.ladder(m)) + F('stats', B.stats(m)) + F('timeline', B.timeline(m, 8)) + F('markets', B.markets(m), true); },
      3: (m) => { fig = 0; return F('momentum', B.momentum(m, { w: 900, h: 200 }), true) + F('pi', B.pi(m)) + F('windows', B.windows(m)) + F('rolling', B.rolling(m, { w: 900, h: 170 }), true) + F('xg', B.xg(m, { w: 520, h: 170 })) + F('shots', B.shots(m, { w: 520, h: 92, table: false })); },
      4: (m) => { fig = 0; return F('oddsChart', B.oddsChart(m, { w: 900, h: 260 }), true) + F('prematch', B.prematch(m), true) + F('oddsLog', B.oddsLog(m, 14)) + F('books', B.books(m)) + F('ht', B.ht(m)) + F('betfair', B.betfair(m)); },
      5: (m) => { fig = 0; return F('inputs', B.inputs(m)) + F('dist', B.dist(m, { w: 480, h: 190 })) + F('fair', B.fair(m), true) + F('scenarios', B.scenarios(m), true) + F('settle', B.settle(m)); },
      6: (m) => { fig = 0; return F('heat', B.heat(m), true) + F('remain', B.remain(m), true) + F('goalsDist', B.goalsDist(m), true); },
      7: (m) => { fig = 0; return F('ouRecord', B.ouRecord(m), true) + F('recent', B.recent(m)) + F('standings', B.standings(m)) + F('last', B.last(m, 0)) + F('last', B.last(m, 1)) + F('h2h', B.h2h(m), true); },
      8: (m) => { fig = 0; return F('pitch', B.pitch(m, { w: 900, h: 400 }), true) + F('absences', B.absences(m)) + F('subs', B.subs(m)) + F('conditions', B.conditions(m)) + F('briefing', B.briefing(m)); },
      9: (m) => { fig = 0; return F('rules', B.rules(m), true) + F('feed', B.feed(10)) + F('near', B.near()); },
      0: (m) => { fig = 0; return F('positions', B.positions(), true) + F('pnl', B.pnl(m)) + F('hedge', B.hedge(m)) + F('ticket', B.ticket(m)) + F('session', B.session()) + F('settle', B.settle(m)); },
    },
  };
})();
