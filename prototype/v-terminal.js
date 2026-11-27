/* PROTOTYPE (throwaway) · Style A · Terminal
   Keyboard-first, maximum density: function-key bar, one context line for the
   focused match, tiled 12-column panes, status line. Everything visible at once. */
(function () {
  'use strict';
  const OU = window.OU, S = OU.S, B = OU.B, t = OU.t;
  const { sp, sg, evc } = B.u;
  const L = OU.fmtLine, O = OU.fmtOdds;

  const P = (k, body, span = 6, extra = '') => `<section class="t-p s-${span} ${extra}"><header><span class="t-pt">${B.title(k)}</span><em>${B.src(k)}</em></header><div class="t-b">${body}</div></section>`;
  const grid = (...p) => `<div class="t-grid">${p.join('')}</div>`;

  function ctx(m) {
    const s = OU.snap(m);
    const cell = (k, v, c = '') => `<span class="cx ${c}"><i>${k}</i>${v}</span>`;
    return `<div class="t-ctx">
      ${cell(m.lg, `${B.tm(m, 0).toUpperCase()} <b class="t-sc">${m.status === 'pre' ? 'v' : m.score.join('–')}</b> ${B.tm(m, 1).toUpperCase()}`, 'cx-m')}
      ${cell(t('MIN', '时间'), `<b class="${OU.isLive(m) ? 'blink' : ''}">${OU.minLabel(m)}</b>`)}
      ${cell(t('CROWN O/U', '皇冠大小'), s.closed ? `<b class="sus">${t('SUSPENDED', '封盘')}</b>` : `<b>${B.line('cl' + m.id, s.line)}</b> ${B.odds('co' + m.id, s.over)} <span class="dim">|</span> ${B.odds('cu' + m.id, s.under)}`)}
      ${cell(t('NEEDS', '还需'), s.need != null && !s.closed ? '+' + s.need.toFixed(2) : '–')}
      ${cell(t('MKT', '市场'), s.mImp != null ? '+' + s.mImp.toFixed(2) : '–')}
      ${cell(t('MODEL', '模型'), m.status === 'ft' ? '–' : '+' + s.model.toFixed(2))}
      ${cell(t('EDGE', '优势'), s.best && !s.closed ? `${s.best.side === 'over' ? t('O', '大') : t('U', '小')} ${sp(s.best.ev)}` : '–', evc(s.best?.ev))}
      ${cell(t('PRESS', '压力'), `${s.pi[0]}/${s.pi[1]}`)}
      ${cell(t('TEMPO', '节奏'), s.tempo.toFixed(2) + '×', s.tempo > 1.12 ? 'pos' : s.tempo < 0.88 ? 'neg' : '')}
      ${cell(t('RC', '红牌'), m.reds[0] + m.reds[1] ? `<b class="sus">${m.reds[0]}-${m.reds[1]}</b>` : '0-0')}
      ${cell('PIN Δ', s.pinGap != null ? sg(s.pinGap) : '–', s.pinGap != null && Math.abs(s.pinGap) >= 0.12 ? 'pos' : '')}
    </div>`;
  }

  OU.variants = OU.variants || {};
  OU.variants.terminal = {
    name: 'Terminal', zh: '终端', dark: true,
    idea: ['For the pro who lives on the keyboard. Every page is a set of tiled panes with no wasted pixels; the context line keeps the focused match’s price, edge and pressure on screen whatever page you are on. Closest to how traders use Bloomberg or a Betfair ladder tool.', '面向习惯键盘操作的职业玩家。每页都是紧凑的平铺窗格，没有多余空间；顶部情境行在任何页面都显示当前比赛的价格、优势和压力。最接近交易员使用 Bloomberg 或必发梯子工具的方式。'],
    frame(m, body) {
      const pg = OU.pageByKey(S.page);
      const live = OU.matches.filter((x) => OU.isLive(x)).length;
      const fresh = S.alerts.filter((a) => S.clock - a.clock <= 5 * 60e3).length;
      return `<header class="t-top"><div class="t-brand">OU<b>DESK</b></div>
        <nav class="t-keys" aria-label="${t('Pages', '页面')}">${OU.PAGES.map((p) => `<button data-act="page" data-id="${p.k}" class="${p.k === S.page ? 'on' : ''}"><kbd>${p.k}</kbd>${t(p.en, p.zh).toUpperCase()}</button>`).join('')}</nav>
        <div class="t-clock">${OU.hhmm(S.clock)} <span class="dim">GMT+7</span> <b class="${S.paused ? 'sus' : 'pos'}">${S.paused ? t('PAUSED', '暂停') : '● ' + t('LIVE', '直播')}</b></div></header>
        ${ctx(m)}
        <div class="t-title"><b>${pg.k} ${t(pg.title[0], pg.title[1]).toUpperCase()}</b><span>${t(pg.q[0], pg.q[1])}</span><button class="t-n" data-act="notes">N ${t('why this page', '设计说明')}</button></div>
        <main class="t-main">${body}</main>
        <footer class="t-status"><span>${t('FEED', '数据')} 14 ▸ 2s · 25 ▸ 5s · 73 ▸ 10s · 16 ▸ 60s</span><span>${live} ${t('live', '进行中')}</span><span class="${fresh ? 'pos' : ''}">${fresh} ${t('triggers / 5 min', '触发/5分钟')}</span>
        <span>${t('FILTER', '筛选')} ${S.filter.toUpperCase()} · ${t('SORT', '排序')} ${S.sort.toUpperCase()}</span><span>${S.fmt} · ${S.lang === 'zh' ? '中' : 'EN'}</span><span class="dim">↑↓ ${t('select', '选择')} · ⏎ ${t('focus', '聚焦')} · [ ] ${t('watchlist', '关注')} · ? ${t('keys', '快捷键')}</span></footer>`;
    },
    pages: {
      1: (m) => grid(
        P('scanner', B.scanner(), 12, 't-tall'),
        P('feed', B.feed(8), 5),
        P('ladder', `<p class="t-sub">${B.vs(m)} · ${OU.minLabel(m)} ${m.score.join('-')}</p>` + B.ladder(m), 4),
        P('pi', B.pi(m), 3)),
      2: (m) => grid(
        P('scoreboard', B.scoreboard(m), 3),
        P('ladder', B.ladder(m), 6),
        P('markets', B.markets(m), 3),
        P('stats', B.stats(m), 4),
        P('timeline', B.timeline(m, 10), 4),
        P('read', B.read(m, 'cockpit'), 4),
        P('momentum', B.momentum(m, { w: 1200, h: 130 }), 12)),
      3: (m) => grid(
        P('momentum', B.momentum(m, { w: 860, h: 190 }), 8),
        P('pi', B.pi(m), 4),
        P('rolling', B.rolling(m, { w: 640, h: 170 }), 6),
        P('windows', B.windows(m), 6),
        P('shots', B.shots(m, { w: 760, h: 92 }), 7),
        P('xg', B.xg(m, { w: 520, h: 170 }), 5)),
      4: (m) => grid(
        P('oddsChart', B.oddsChart(m, { w: 860, h: 250 }), 8),
        P('prematch', B.prematch(m), 4, 't-stack') ,
        P('oddsLog', B.oddsLog(m, 18), 8, 't-tall'),
        P('books', B.books(m), 4),
        P('ht', B.ht(m), 6),
        P('betfair', B.betfair(m), 6)),
      5: (m) => grid(
        P('inputs', B.inputs(m), 4),
        P('dist', B.dist(m, { w: 420, h: 180 }), 4),
        P('scenarios', B.scenarios(m), 4),
        P('fair', B.fair(m), 12)),
      6: (m) => grid(
        P('heat', B.heat(m), 12),
        P('remain', B.remain(m), 6),
        P('read', B.read(m, 'timing'), 6),
        P('goalsDist', B.goalsDist(m), 12)),
      7: (m) => grid(
        P('ouRecord', B.ouRecord(m), 8),
        P('recent', B.recent(m), 4),
        P('last', B.last(m, 0), 6),
        P('last', B.last(m, 1), 6),
        P('h2h', B.h2h(m), 7),
        P('standings', B.standings(m), 5)),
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
        P('pnl', B.pnl(m), 5),
        P('hedge', B.hedge(m), 4),
        P('ticket', B.ticket(m), 3),
        P('session', B.session(), 8),
        P('settle', B.settle(m), 4)),
    },
  };
})();
