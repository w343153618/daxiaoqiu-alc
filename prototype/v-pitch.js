/* PROTOTYPE (throwaway) · Style D · Second screen
   Built to sit next to the TV or on a tablet: one giant glanceable hero per page,
   a row of big tiles, detail underneath, a bottom dock of big number keys and a
   ticker of the other live matches. Readable from across the room. */
(function () {
  'use strict';
  const OU = window.OU, S = OU.S, B = OU.B, t = OU.t;
  const { sp, evc, esc, money, baht, pct } = B.u;
  const L = OU.fmtLine, O = OU.fmtOdds;

  const tile = (k, v, sub = '', cls = '') => `<div class="p-tile ${cls}"><span class="p-tk">${k}</span><b class="p-tv">${v}</b><span class="p-ts">${sub}</span></div>`;
  const tiles = (...x) => `<div class="p-tiles">${x.join('')}</div>`;
  const D = (k, body, w = 1) => `<section class="p-d w${w}"><h3>${B.title(k)}<em>${B.src(k)}</em></h3>${body}</section>`;
  const det = (...x) => `<div class="p-det">${x.join('')}</div>`;
  const hero = (cls, inner) => `<div class="p-hero ${cls}">${inner}</div>`;

  function ticker() {
    const others = OU.matches.filter((m) => m.id !== S.focusId && (OU.isLive(m) || m.status === 'ht'));
    return `<div class="p-ticker" aria-label="${t('Other live matches', '其他进行中比赛')}">${others.map((m) => { const s = OU.snap(m); return `<button data-act="focus" data-id="${m.id}" class="${s.best && s.best.ev > 0.05 && !s.closed ? 'hot' : ''}"><span>${OU.minLabel(m)}</span>${B.tm(m, 0)} <b>${m.score.join('-')}</b> ${B.tm(m, 1)}<em>${s.closed ? t('SUS', '封') : L(s.line) + ' ' + O(s.over)}</em></button>`; }).join('')}</div>`;
  }

  function card(m) {
    const s = OU.snap(m);
    const live = OU.isLive(m) || m.status === 'ht';
    return `<button class="p-card ${m.id === S.focusId ? 'foc' : ''} ${s.best && s.best.ev > 0.05 && !s.closed ? 'hot' : ''} st-${m.status}" data-act="focus" data-id="${m.id}">
      <span class="p-card-top"><span>${esc(OU.nm(m.league))}</span><b>${OU.minLabel(m)}</b></span>
      <span class="p-card-tm"><span>${B.tm(m, 0)}${m.reds[0] ? '<i class="rc">1</i>' : ''}</span><b>${m.status === 'pre' ? '' : m.score[0]}</b></span>
      <span class="p-card-tm"><span>${B.tm(m, 1)}${m.reds[1] ? '<i class="rc">1</i>' : ''}</span><b>${m.status === 'pre' ? '' : m.score[1]}</b></span>
      <span class="p-card-px">${s.closed && m.status !== 'pre' ? `<b class="sus">${t('Suspended', '封盘')}</b>` : `<b>${L(s.line)}</b> ${O(s.over)} / ${O(s.under)}`}</span>
      <span class="p-card-bar"><i class="h" style="width:${s.pi[0] / 2}%"></i><i class="a" style="width:${s.pi[1] / 2}%"></i></span>
      <span class="p-card-ft"><span>${live ? t('needs', '还需') + ' +' + (s.need ?? 0).toFixed(2) : m.status === 'pre' ? t('kick-off', '开赛') + ' ' + OU.hhmm(m.ko) : t('full time', '完场')}</span><em class="${evc(s.best?.ev)}">${s.best && !s.closed ? (s.best.side === 'over' ? t('O ', '大 ') : t('U ', '小 ')) + sp(s.best.ev) : ''}</em></span></button>`;
  }

  function scoreHero(m) {
    const s = OU.snap(m);
    return hero('p-score', `<div class="p-lg">${esc(OU.nm(m.league))} · ${esc(m.venue)}</div>
      <div class="p-big"><span class="p-tm">${B.tm(m, 0)}${m.reds[0] ? '<i class="rc">1</i>' : ''}</span><span class="p-num${B.fl('psc' + m.id, m.score[0] * 10 + m.score[1])}">${m.status === 'pre' ? 'v' : m.score[0] + '<i>–</i>' + m.score[1]}</span><span class="p-tm">${m.reds[1] ? '<i class="rc">1</i>' : ''}${B.tm(m, 1)}</span></div>
      <div class="p-clock ${OU.isLive(m) ? 'live' : ''}">${OU.minLabel(m)}</div>
      <div class="p-px ${s.closed ? 'is-sus' : ''}">${s.closed ? `<b class="sus">${t('Crown O/U suspended', '皇冠大小封盘')}</b>` : `<span class="p-k">${t('Crown', '皇冠')}</span><b class="p-line">${B.line('pl' + m.id, s.line)}</b><span class="p-ou"><i>${t('O', '大')}</i>${B.odds('po' + m.id, s.over)}</span><span class="p-ou"><i>${t('U', '小')}</i>${B.odds('pu' + m.id, s.under)}</span>`}</div>`);
  }

  OU.ticker = ticker;
  OU.variants = OU.variants || {};
  OU.variants.pitch = {
    name: 'Second screen', zh: '第二屏', dark: true,
    idea: ['Made to sit beside the TV or on a tablet. One giant hero per page answers the page’s question at a glance, big tiles carry the supporting numbers, and the details sit underneath for when you lean in. Ticker on top, big number keys at the bottom.', '为放在电视旁或平板上设计。每页一个大号主视觉，一眼回答本页问题；大号数据块承载辅助数字；凑近看时下方有明细。顶部滚动比分，底部大号数字键。'],
    frame(m, body) {
      return `${ticker()}<main class="p-main">${body}</main>
        <nav class="p-dock" aria-label="${t('Pages', '页面')}">${OU.PAGES.map((p) => `<button data-act="page" data-id="${p.k}" class="${p.k === S.page ? 'on' : ''}"><b>${p.k}</b><span>${t(p.en, p.zh)}</span></button>`).join('')}</nav>`;
    },
    pages: {
      1: (m) => {
        const live = OU.matches.filter((x) => OU.isLive(x) || x.status === 'ht');
        const hot = live.filter((x) => { const s = OU.snap(x); return s.best && s.best.ev > 0.05 && !s.closed; });
        return hero('p-count', `<div class="p-lg">${t('Live radar', '滚球雷达')} · ${OU.hhmm(S.clock)} GMT+7</div><div class="p-big"><span class="p-num">${live.length}</span><span class="p-unit">${t('live', '场进行中')}</span><span class="p-num hot">${hot.length}</span><span class="p-unit">${t('with edge over 5%', '场优势超5%')}</span></div>`) +
          `<div class="p-cards">${B.list().map(card).join('')}</div>` + det(D('feed', B.feed(6), 2));
      },
      2: (m) => {
        const s = OU.snap(m);
        return scoreHero(m) + tiles(
          tile(t('Needs', '还需'), s.need != null && !s.closed ? '+' + s.need.toFixed(2) : '–', `${OU.minsLeft(m)}′ ${t('left', '剩余')}`),
          tile(t('Crown implies', '皇冠隐含'), s.mImp != null ? '+' + s.mImp.toFixed(2) : '–', t('more goals', '剩余进球')),
          tile(t('Model', '模型'), '+' + s.model.toFixed(2), t('more goals', '剩余进球')),
          tile(t('Edge', '优势'), s.best && !s.closed ? sp(s.best.ev) : '–', s.best ? B.side(s.best.side) : '', evc(s.best?.ev)),
          tile(t('Pressure', '压力'), `${s.pi[0]}<i>·</i>${s.pi[1]}`, `${t('tempo', '节奏')} ${s.tempo.toFixed(2)}×`)) +
          det(D('timeline', B.timeline(m, 6)), D('stats', B.stats(m)), D('markets', B.markets(m), 2));
      },
      3: (m) => {
        const s = OU.snap(m);
        return hero('p-chart', `<div class="p-lg">${B.vs(m)} · ${OU.minLabel(m)} · ${t('who is pushing', '谁在压')}</div>${B.momentum(m, { w: 1200, h: 260 })}`) + tiles(
          tile(B.tm(m, 0), s.pi[0], t('pressure', '压力'), 'h'), tile(B.tm(m, 1), s.pi[1], t('pressure', '压力'), 'a'),
          tile(t('Tempo', '节奏'), s.tempo.toFixed(2) + '×', t('vs pre-match', '对比赛前'), s.tempo > 1.12 ? 'pos' : s.tempo < 0.88 ? 'neg' : ''),
          tile(t("DA last 10'", '近10分钟危险进攻'), OU.sumLast(m, 'da', 10), `${OU.sumLast(m, 'da', 10, 0)} – ${OU.sumLast(m, 'da', 10, 1)}`),
          tile(t("On target 15'", '近15分钟射正'), OU.sumLast(m, 'sot', 15), `${OU.sumLast(m, 'sot', 15, 0)} – ${OU.sumLast(m, 'sot', 15, 1)}`)) +
          det(D('rolling', B.rolling(m, { w: 640, h: 170 })), D('shots', B.shots(m, { w: 640, h: 92, table: false })), D('windows', B.windows(m), 2));
      },
      4: (m) => {
        const s = OU.snap(m), lg = m.log[m.log.length - 1];
        const sus = m.log.filter((x) => x.closed).length;
        return hero('p-chart', `<div class="p-lg">${B.vs(m)} · ${t('Crown O/U, kick-off to now', '皇冠大小，开赛至今')}</div>${B.oddsChart(m, { w: 1200, h: 300 })}`) + tiles(
          tile(t('Opening → KO', '初盘 → 终盘'), `${L(m.pre.ol[0])}<i>→</i>${L(m.pre.cl[0])}`, `${O(m.pre.cl[1])} / ${O(m.pre.cl[2])}`),
          tile(t('Now', '现在'), s.closed ? t('SUS', '封') : L(s.line), s.closed ? '' : `${O(s.over)} / ${O(s.under)}`),
          tile(t('Last change', '上次变动'), lg ? Math.max(0, Math.round((S.clock - lg.clock) / 60e3)) + '′' : '–', t('ago', '前')),
          tile(t('Suspensions', '封盘次数'), sus, t('this match', '本场')),
          tile(t('Pinnacle gap', '平博差'), s.pinGap != null ? B.u.sg(s.pinGap) : '–', t('goals vs Crown', '球（对比皇冠）'), s.pinGap != null && Math.abs(s.pinGap) >= 0.12 ? 'pos' : '')) +
          det(D('oddsLog', B.oddsLog(m, 8)), D('books', B.books(m)));
      },
      5: (m) => {
        const s = OU.snap(m);
        const lines = s.line == null || m.status === 'ft' ? [] : [-0.5, -0.25, 0, 0.25, 0.5].map((d) => s.line + d).filter((x) => x > s.goals);
        const big = s.closed || !s.best ? `<span class="p-num">${t('No price', '暂无价格')}</span>` : `<span class="p-unit">${t('Fair', '合理')}</span><span class="p-num">${O(s.best.side === 'over' ? OU.fair(m, s.line).over : OU.fair(m, s.line).under)}</span><span class="p-unit">${t('Crown', '皇冠')}</span><span class="p-num">${O(s.best.side === 'over' ? s.over : s.under)}</span><span class="p-num ${evc(s.best.ev)}">${sp(s.best.ev)}</span>`;
        return hero('p-fair', `<div class="p-lg">${B.side(s.best?.side || 'over')} ${L(s.line)} · ${B.vs(m)} · ${OU.minLabel(m)}</div><div class="p-big">${big}</div>`) +
          `<div class="p-tiles">${lines.map((x) => { const q = x === s.line ? { over: s.over, under: s.under } : OU.altQuote(m, x); const f = OU.fair(m, x); const eo = q.over * f.W - f.Lo, eu = q.under * f.Lo - f.W; const b = eo >= eu ? ['O', eo] : ['U', eu];
            return tile(L(x) + (x === s.line ? ' ★' : ''), sp(b[1]), `${b[0] === 'O' ? t('Over', '大') : t('Under', '小')} @ ${O(b[0] === 'O' ? q.over : q.under)} · ${t('fair', '合理')} ${O(b[0] === 'O' ? f.over : f.under)}`, evc(b[1])); }).join('')}</div>` +
          det(D('dist', B.dist(m, { w: 520, h: 190 })), D('inputs', B.inputs(m)), D('scenarios', B.scenarios(m), 2));
      },
      6: (m) => {
        const b0 = m.status === 'pre' ? 0 : OU.bandOf(OU.dm(m) + 1);
        const share = (s, k) => { const P = OU.prof(m, s); const tot = P[k].reduce((a, x) => a + x, 0) || 1; return P[k].slice(b0).reduce((a, x) => a + x, 0) / tot; };
        return hero('p-chart', `<div class="p-lg">${t('When these two score and concede', '两队进失球时段')} · ${t('from', '自')} ${OU.BANDS[b0]}′</div>${B.heat(m)}`) + tiles(
          tile(B.tm(m, 0), pct(share(0, 'sb')), t('of goals still to come', '进球尚在后面'), 'h'), tile(B.tm(m, 0), pct(share(0, 'cb')), t('of goals conceded still to come', '失球尚在后面'), 'h'),
          tile(B.tm(m, 1), pct(share(1, 'sb')), t('of goals still to come', '进球尚在后面'), 'a'), tile(B.tm(m, 1), pct(share(1, 'cb')), t('of goals conceded still to come', '失球尚在后面'), 'a'),
          tile(t('After 80′', '80分钟后'), OU.prof(m, 0).sb[9] + OU.prof(m, 1).sb[9], t('goals by both, season', '两队本季进球'))) +
          det(D('goalsDist', B.goalsDist(m), 2));
      },
      7: (m) => {
        const P0 = OU.prof(m, 0), P1 = OU.prof(m, 1), hh = OU.h2h(m);
        const r = (o) => o.over / (o.n || 1);
        return hero('p-split', `<div class="p-lg">${t('Over rate against Crown’s line', '对皇冠盘口的大球率')}</div><div class="p-big"><span class="p-tm">${B.tm(m, 0)}</span><span class="p-num">${pct(r(P0.ou.total))}</span><span class="p-num">${pct(r(P1.ou.total))}</span><span class="p-tm">${B.tm(m, 1)}</span></div>
          <div class="p-chips"><span class="chips">${P0.recent6.map(B.chip).join('')}</span><span class="dim">${t('last six', '近6场')}</span><span class="chips">${P1.recent6.map(B.chip).join('')}</span></div>`) + tiles(
          tile(t('Home side at home', '主队主场'), `${P0.ou.home.over}/${P0.ou.home.n}`, pct(r(P0.ou.home)) + ' ' + t('over', '大'), 'h'),
          tile(t('Away side away', '客队客场'), `${P1.ou.away.over}/${P1.ou.away.n}`, pct(r(P1.ou.away)) + ' ' + t('over', '大'), 'a'),
          tile(t('1st half', '半场'), `${pct(r(P0.ouH.total))} · ${pct(r(P1.ouH.total))}`, t('over rate', '大球率')),
          tile(t('Head to head', '交锋'), `${hh.filter((x) => x.res === 'o').length}/${hh.length}`, t('went over', '走大')),
          tile(t('Goals a game', '场均总进球'), `${((P0.st.GF + P0.st.GA) / P0.st.P).toFixed(1)} · ${((P1.st.GF + P1.st.GA) / P1.st.P).toFixed(1)}`, t('season', '本季'))) +
          det(D('last', B.last(m, 0)), D('last', B.last(m, 1)), D('h2h', B.h2h(m), 2), D('ouRecord', B.ouRecord(m), 2));
      },
      8: (m) => {
        const subs = m.events.filter((e) => e.type === 'sub');
        const key = [0, 1].map((s) => OU.prof(m, s).absent.filter((x) => x.key).length);
        return hero('p-chart', `<div class="p-lg">${B.vs(m)} · ${OU.prof(m, 0).form} v ${OU.prof(m, 1).form}</div>${B.pitch(m, { w: 1200, h: 440 })}`) + tiles(
          tile(t('Key players out', '主力缺阵'), `${key[0]}<i>·</i>${key[1]}`, `${B.tm(m, 0)} · ${B.tm(m, 1)}`, key[0] + key[1] ? 'neg' : ''),
          tile(t('Attacking subs', '进攻型换人'), subs.filter((e) => e.tag === 'att').length, `${subs.length} ${t('subs in total', '次换人')}`),
          tile(t('Rest days', '休息天数'), `${OU.prof(m, 0).lastDays}<i>·</i>${OU.prof(m, 1).lastDays}`, t('since last match', '距上一场')),
          tile(t('Weather', '天气'), `${m.wx[2]}°`, t(m.wx[0], m.wx[1]))) +
          det(D('absences', B.absences(m)), D('subs', B.subs(m)), D('conditions', B.conditions(m)), D('briefing', B.briefing(m)));
      },
      9: (m) => {
        const firing = OU.RULES.map((r) => OU.matches.filter((x) => S.ruleOn[r.id] && OU.evalRule(r, x).met).length);
        return hero('p-feed', `<div class="p-lg">${t('Signals firing now', '正在触发的信号')}</div>${B.feed(5)}`) +
          `<div class="p-tiles">${OU.RULES.map((r, i) => tile(esc(t(r.en, r.zh)), firing[i], S.ruleOn[r.id] ? t('matches firing', '场触发') : t('rule off', '规则关闭'), firing[i] ? 'pos' : '')).join('')}</div>` +
          det(D('rules', B.rules(m, { conds: true }), 2), D('near', B.near(), 2));
      },
      0: (m) => {
        const x = OU.exposure(m);
        const today = S.settled.reduce((a, b) => a + b.stake * OU.settle(b.side, b.line, b.odds, b.final), 0);
        return hero('p-split', `<div class="p-lg">${t('Today and this match', '今日与本场')}</div><div class="p-big"><span class="p-unit">${t('Settled today', '今日已结算')}</span><span class="p-num ${evc(today)}">${money(today)}</span><span class="p-unit">${t('This match EV', '本场期望')}</span><span class="p-num ${evc(x.ev)}">${money(x.ev)}</span></div>`) + tiles(
          tile(t('Open bets', '持仓'), S.positions.length, t('all matches', '全部比赛')),
          tile(t('Worst case here', '本场最差'), x.pos.length ? money(Math.min(...x.tot)) : '–', t('by final total', '按终场总进球'), x.pos.length && Math.min(...x.tot) < 0 ? 'neg' : ''),
          tile(t('Best case here', '本场最好'), x.pos.length ? money(Math.max(...x.tot)) : '–', '', x.pos.length && Math.max(...x.tot) > 0 ? 'pos' : ''),
          tile(t('Staked here', '本场注额'), baht(x.pos.reduce((a, p) => a + p.stake, 0)), `${x.pos.length} ${t('bets', '笔')}`)) +
          det(D('pnl', B.pnl(m), 2), D('hedge', B.hedge(m)), D('ticket', B.ticket(m)), D('positions', B.positions(), 2), D('session', B.session(), 2));
      },
    },
  };
})();
