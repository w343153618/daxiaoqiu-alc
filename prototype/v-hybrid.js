/* PROTOTYPE (throwaway) · Style E · Hybrid
   The mix chosen after reviewing A–D: Terminal's dense keyboard-first panes,
   Desk's fixed right dock (Crown price, edge, bet ticket, triggers), Analyst's
   one-line verdict and plain reads on every page, and Second screen's ticker
   of the other live matches for one-click hopping. */
(function () {
  'use strict';
  const OU = window.OU, S = OU.S, B = OU.B, t = OU.t;

  const P = (k, body, span = 6, extra = '') => `<section class="t-p s-${span} ${extra}"><header><span class="t-pt">${B.title(k)}</span><em>${B.src(k)}</em></header><div class="t-b">${body}</div></section>`;
  const grid = (...p) => `<div class="t-grid">${p.join('')}</div>`;

  function verdictBar(m) {
    const pg = OU.pageByKey(S.page);
    const v = OU.verdict(m, pg.id);
    const reads = OU.readsFor(m, pg.id).slice(0, 3);
    return `<div class="h-vd v-${v.tone}">
      <div class="h-q"><span class="h-k">${pg.k}</span><b>${t(pg.title[0], pg.title[1])}</b><span>${t(pg.q[0], pg.q[1])}</span></div>
      <div class="h-v"><b>${v.head}</b>${v.sub ? `<span>${v.sub}</span>` : ''}</div>
      ${reads.length ? `<ul class="reads h-r">${reads.map((r) => `<li class="rd-${r.tone}">${r.html}</li>`).join('')}</ul>` : ''}
      <button class="t-n" data-act="notes">N ${t('why this page', '设计说明')}</button></div>`;
  }

  OU.variants = OU.variants || {};
  OU.variants.hybrid = {
    name: 'Hybrid', zh: '混合', dark: true,
    idea: ['The mix: Terminal’s dense, keyboard-first panes; Desk’s right dock that always shows Crown’s price, the edge and the bet ticket; Analyst’s one-line verdict and plain reads at the top of every page; and Second screen’s ticker for hopping between live matches.', '混合方案：终端风格的密集面板和键盘操作；交易台风格的右侧栏，始终显示皇冠价格、优势和下注单；报告风格的一句话结论和通俗解读放在每页顶部；第二屏风格的比分滚动条，一键切换其他进行中的比赛。'],
    frame(m, body) {
      const live = OU.matches.filter((x) => OU.isLive(x)).length;
      const fresh = S.alerts.filter((a) => S.clock - a.clock <= 5 * 60e3).length;
      return `<header class="t-top"><div class="t-brand">${t('OU<b>DESK</b>', '大小<b>球台</b>')}</div>
        <nav class="t-keys" aria-label="${t('Pages', '页面')}">${OU.PAGES.map((p) => `<button data-act="page" data-id="${p.k}" class="${p.k === S.page ? 'on' : ''}"><kbd>${p.k}</kbd>${t(p.en, p.zh)}</button>`).join('')}</nav>
        <div class="t-clock">${OU.hhmm(S.clock)} <span class="dim">GMT+7</span> <b class="${S.paused ? 'sus' : 'h-live'}">${S.paused ? t('PAUSED', '暂停') : '● ' + t('LIVE', '直播')}</b></div></header>
        ${OU.ticker()}
        <div class="h-shell"><main class="h-main">${verdictBar(m)}${body}</main>${OU.deskDock(m, { ticket: true })}</div>
        <footer class="t-status"><span>${t('FEED', '数据')} 14 ▸ 2s · 25 ▸ 5s · 73 ▸ 10s · 16 ▸ 60s</span><span>${live} ${t('live', '场进行中')}</span><span class="${fresh ? 'h-live' : ''}">${fresh} ${t('triggers / 5 min', '次触发 / 5分钟')}</span>
        <span>${t('FILTER', '筛选')} ${S.filter.toUpperCase()} · ${t('SORT', '排序')} ${S.sort.toUpperCase()}</span><span>${S.fmt} · ${S.lang === 'zh' ? '中' : 'EN'}</span><span class="dim">↑↓ ${t('select', '选择')} · ⏎ ${t('focus', '聚焦')} · [ ] ${t('watchlist', '关注')} · B ${t('bet', '下注')} · ? ${t('keys', '快捷键')}</span></footer>`;
    },
    pages: {
      1: (m) => grid(
        P('scanner', B.scanner(), 12, 't-tall'),
        P('feed', B.feed(8), 7),
        P('pi', `<p class="t-sub">${B.vs(m)} · ${OU.minLabel(m)} ${m.score.join('-')}</p>` + B.pi(m), 5)),
      2: (m) => grid(
        P('scoreboard', B.scoreboard(m), 4),
        P('timeline', B.timeline(m, 8), 4),
        P('markets', B.markets(m), 4),
        P('ladder', B.ladder(m), 6),
        P('stats', B.stats(m), 6),
        P('momentum', B.momentum(m, { w: 1100, h: 130 }), 12)),
      3: (m) => grid(
        P('momentum', B.momentum(m, { w: 760, h: 190 }), 8),
        P('pi', B.pi(m), 4),
        P('rolling', B.rolling(m, { w: 560, h: 170 }), 6),
        P('windows', B.windows(m), 6),
        P('shots', B.shots(m, { w: 680, h: 92 }), 7),
        P('xg', B.xg(m, { w: 460, h: 170 }), 5)),
      4: (m) => grid(
        P('oddsChart', B.oddsChart(m, { w: 760, h: 250 }), 8),
        P('prematch', B.prematch(m), 4),
        P('oddsLog', B.oddsLog(m, 16), 7, 't-tall'),
        P('books', B.books(m), 5),
        P('ht', B.ht(m), 6),
        P('betfair', B.betfair(m), 6)),
      5: (m) => grid(
        P('inputs', B.inputs(m), 6),
        P('dist', B.dist(m, { w: 460, h: 180 }), 6),
        P('fair', B.fair(m), 12),
        P('scenarios', B.scenarios(m), 8),
        P('settle', B.settle(m), 4)),
      6: (m) => grid(
        P('heat', B.heat(m), 12),
        P('remain', B.remain(m), 12),
        P('goalsDist', B.goalsDist(m), 12)),
      7: (m) => grid(
        P('ouRecord', B.ouRecord(m), 12),
        P('recent', B.recent(m), 5),
        P('standings', B.standings(m), 7),
        P('last', B.last(m, 0), 6),
        P('last', B.last(m, 1), 6),
        P('h2h', B.h2h(m), 12)),
      8: (m) => grid(
        P('pitch', B.pitch(m, { w: 760, h: 380 }), 8),
        P('absences', B.absences(m), 4),
        P('subs', B.subs(m), 4),
        P('conditions', B.conditions(m), 4),
        P('briefing', B.briefing(m), 4)),
      9: (m) => grid(
        P('rules', B.rules(m), 7),
        P('feed', B.feed(14), 5),
        P('near', B.near(), 12)),
      0: (m) => grid(
        P('positions', B.positions(), 12),
        P('pnl', B.pnl(m), 7),
        P('hedge', B.hedge(m), 5),
        P('session', B.session(), 8),
        P('settle', B.settle(m), 4)),
    },
  };
})();
