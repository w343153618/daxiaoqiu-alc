/* PROTOTYPE (throwaway) · Style B · Desk
   Chart-first trading desk: left page rail, centre canvas of cards led by a chart,
   right dock that always holds Crown's live price, the edge and the bet ticket. */
(function () {
  'use strict';
  const OU = window.OU, S = OU.S, B = OU.B, t = OU.t;
  const { sp, evc, baht } = B.u;
  const L = OU.fmtLine, O = OU.fmtOdds;
  const GLYPH = { radar: '◎', cockpit: '◉', pressure: '≋', line: '⌇', pricing: '∑', timing: '◴', records: '☰', intel: '⚑', signals: '⚡', ledger: '฿' };

  const C = (k, body, w = 1, extra = '') => `<section class="d-c w${w} ${extra}"><header><h3>${B.title(k)}</h3><span class="d-src" title="thscore doc">${B.src(k)}</span></header>${body}</section>`;
  const grid = (...c) => `<div class="d-grid">${c.join('')}</div>`;

  function opps() {
    const live = OU.matches.filter((m) => OU.isLive(m) && !OU.snap(m).closed);
    const top = live.sort((a, b) => (OU.snap(b).best?.ev ?? -9) - (OU.snap(a).best?.ev ?? -9)).slice(0, 3);
    return `<div class="d-opps">${top.map((m) => { const s = OU.snap(m); const ser = OU.piSeries(m, 0, 30).map((v, i) => (v + OU.piSeries(m, 1, 30)[i]) / 2);
      return `<button class="d-opp ${m.id === S.focusId ? 'foc' : ''}" data-act="focus" data-id="${m.id}"><span class="d-opp-lg">${B.u.esc(OU.nm(m.league))} · ${OU.minLabel(m)}</span>
        <span class="d-opp-m">${B.vs(m)} <b>${m.score.join('–')}</b></span>
        <span class="d-opp-p"><b>${s.best.side === 'over' ? t('Over', '大') : t('Under', '小')} ${L(s.line)}</b> @ ${O(s.best.side === 'over' ? s.over : s.under)}<em class="${evc(s.best.ev)}">${sp(s.best.ev)}</em></span>
        ${B.spark(ser, 220, 34)}<span class="d-opp-k">${t('Pressure, last 30′', '近30分钟压力')} · ${t('needs', '还需')} +${s.need.toFixed(2)}</span></button>`; }).join('')}</div>`;
  }

  function dock(m, opt = {}) {
    const s = OU.snap(m);
    return `<aside class="d-dock" aria-label="${t('Focused match', '聚焦比赛')}">
      <div class="d-match"><div class="d-lg">${B.u.esc(OU.nm(m.league))}<span>${OU.minLabel(m)}</span></div>
        <div class="d-teams"><span>${B.tm(m, 0)}${m.reds[0] ? '<i class="rc">1</i>' : ''}</span><b>${m.status === 'pre' ? '–' : m.score[0]}</b><span>${B.tm(m, 1)}${m.reds[1] ? '<i class="rc">1</i>' : ''}</span><b>${m.status === 'pre' ? '–' : m.score[1]}</b></div>
        <div class="d-nav"><button data-act="focusprev" aria-label="${t('Previous match', '上一场')}">‹ [</button><span>${S.watch.has(m.id) ? '★ ' + t('watching', '已关注') : '☆ W'}</span><button data-act="focusnext" aria-label="${t('Next match', '下一场')}">] ›</button></div></div>
      <div class="d-price ${s.closed ? 'is-sus' : ''}"><span class="d-k">${t('Crown O/U · live', '皇冠大小 · 即时')}</span>
        ${s.closed ? `<b class="d-sus">${t('Suspended', '封盘')}</b>` : `<div class="d-line">${B.line('dl' + m.id, s.line)}</div>
        <div class="d-ou"><span><i>${t('Over', '大')}</i>${B.odds('do' + m.id, s.over)}</span><span><i>${t('Under', '小')}</i>${B.odds('du' + m.id, s.under)}</span></div>`}
        <dl class="d-kv"><dt>${t('Needs', '还需')}</dt><dd>${s.need != null && !s.closed ? '+' + s.need.toFixed(2) : '–'}</dd><dt>${t('Crown implies', '皇冠隐含')}</dt><dd>${s.mImp != null ? '+' + s.mImp.toFixed(2) : '–'}</dd>
        <dt>${t('Model', '模型')}</dt><dd>+${s.model.toFixed(2)}</dd><dt>${t('Edge', '优势')}</dt><dd class="${evc(s.best?.ev)}">${s.best && !s.closed ? (s.best.side === 'over' ? t('Over ', '大 ') : t('Under ', '小 ')) + sp(s.best.ev) : '–'}</dd></dl></div>
      ${opt.ticket === false || (opt.ticket == null && S.page === '0') ? '' : `<div class="d-tk"><h4>${B.title('ticket')}</h4>${B.ticket(m)}</div>`}
      <div class="d-alerts"><h4>${t('Latest triggers', '最新触发')}</h4>${B.feed(3)}</div></aside>`;
  }

  function hero(m) {
    const s = OU.snap(m);
    return `<div class="d-hero"><div><span class="d-k">${B.u.esc(OU.nm(m.league))} · ${B.u.esc(m.venue)}</span><h2>${B.vs(m)}</h2></div>
      <div class="d-hero-sc"><b>${m.status === 'pre' ? 'v' : m.score.join('<i>:</i>')}</b><span>${OU.minLabel(m)} · ${t('HT', '半场')} ${m.ht.join('-')}</span></div>
      <div class="d-hero-k"><span>${t('Pressure', '压力')}<b>${s.pi[0]} · ${s.pi[1]}</b></span><span>${t('Tempo', '节奏')}<b>${s.tempo.toFixed(2)}×</b></span><span>xG<b>${m.cum.xg[0].toFixed(2)} · ${m.cum.xg[1].toFixed(2)}</b></span></div></div>`;
  }

  OU.deskDock = dock;
  OU.variants = OU.variants || {};
  OU.variants.desk = {
    name: 'Desk', zh: '交易台', dark: true,
    idea: ['A modern trading desk. Each page leads with its key chart, and the right-hand dock never changes: Crown’s live line and water, what it needs, the edge and a one-tap bet ticket. You read the page and act from the dock without switching.', '现代交易台。每页以核心图表开头，右侧栏固定不变：皇冠即时盘口与水位、还需进球、优势和一键下注单。看页面、在侧栏操作，无需切换。'],
    frame(m, body) {
      return `<div class="d-shell"><nav class="d-rail" aria-label="${t('Pages', '页面')}"><div class="d-logo">O/U</div>
        ${OU.PAGES.map((p) => `<button data-act="page" data-id="${p.k}" class="${p.k === S.page ? 'on' : ''}" title="${t(p.title[0], p.title[1])}"><span class="g">${GLYPH[p.id]}</span><span class="l">${t(p.en, p.zh)}</span><kbd>${p.k}</kbd></button>`).join('')}
        <div class="d-clock">${OU.hhmm(S.clock)}<span>GMT+7</span></div></nav>
        <main class="d-main"><div class="d-head"><h1>${t(OU.pageByKey(S.page).title[0], OU.pageByKey(S.page).title[1])}</h1><p>${t(OU.pageByKey(S.page).q[0], OU.pageByKey(S.page).q[1])}</p></div>${body}</main>
        ${dock(m)}</div>`;
    },
    pages: {
      1: (m) => `${opps()}` + grid(
        C('scanner', `<div class="d-filters">${['all', 'live', 'watch'].map((f) => `<button data-act="filter" data-id="${f}" class="${S.filter === f ? 'on' : ''}">${t({ all: 'All', live: 'Live', watch: 'Watchlist' }[f], { all: '全部', live: '进行中', watch: '关注' }[f])}</button>`).join('')}<span class="sep"></span>${['min', 'edge', 'pi'].map((f) => `<button data-act="sort" data-id="${f}" class="${S.sort === f ? 'on' : ''}">${t({ min: 'Minute', edge: 'Edge', pi: 'Pressure' }[f], { min: '时间', edge: '优势', pi: '压力' }[f])}</button>`).join('')}</div>` + B.scanner(), 2)),
      2: (m) => hero(m) + grid(
        C('ladder', B.ladder(m), 1),
        C('stats', B.stats(m), 1),
        C('timeline', B.timeline(m, 8), 1),
        C('markets', B.markets(m), 1),
        C('read', B.read(m, 'cockpit'), 2)),
      3: (m) => grid(
        C('momentum', B.momentum(m, { w: 900, h: 220 }), 2, 'lead'),
        C('rolling', B.rolling(m, { w: 520, h: 180 }), 1),
        C('pi', B.pi(m), 1),
        C('xg', B.xg(m, { w: 520, h: 170 }), 1),
        C('windows', B.windows(m), 1),
        C('shots', B.shots(m, { w: 900, h: 92 }), 2)),
      4: (m) => grid(
        C('oddsChart', B.oddsChart(m, { w: 900, h: 280 }), 2, 'lead'),
        C('oddsLog', B.oddsLog(m, 12), 1),
        C('books', B.books(m), 1),
        C('prematch', B.prematch(m), 1),
        C('ht', B.ht(m), 1),
        C('betfair', B.betfair(m), 2)),
      5: (m) => grid(
        C('dist', B.dist(m, { w: 520, h: 200 }), 1, 'lead'),
        C('inputs', B.inputs(m), 1),
        C('fair', B.fair(m), 2),
        C('scenarios', B.scenarios(m), 2)),
      6: (m) => grid(
        C('heat', B.heat(m), 2, 'lead'),
        C('remain', B.remain(m), 1),
        C('read', B.read(m, 'timing'), 1),
        C('goalsDist', B.goalsDist(m), 2)),
      7: (m) => grid(
        C('ouRecord', B.ouRecord(m), 2, 'lead'),
        C('recent', B.recent(m), 1),
        C('standings', B.standings(m), 1),
        C('last', B.last(m, 0), 1),
        C('last', B.last(m, 1), 1),
        C('h2h', B.h2h(m), 2)),
      8: (m) => grid(
        C('pitch', B.pitch(m, { w: 900, h: 400 }), 2, 'lead'),
        C('absences', B.absences(m), 1),
        C('subs', B.subs(m), 1),
        C('conditions', B.conditions(m), 1),
        C('briefing', B.briefing(m), 1)),
      9: (m) => grid(
        C('feed', B.feed(10), 1, 'lead'),
        C('rules', B.rules(m), 1),
        C('near', B.near(), 2)),
      0: (m) => grid(
        C('pnl', B.pnl(m), 1, 'lead'),
        C('hedge', B.hedge(m), 1),
        C('positions', B.positions(), 2),
        C('ticket', B.ticket(m), 1),
        C('settle', B.settle(m), 1),
        C('session', B.session(), 2)),
    },
  };
})();
