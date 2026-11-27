/* PROTOTYPE (throwaway) · O/U live desk
   app.js: routing (#style-page), keyboard map, render loop, overlays, alerts and
   the prototype switcher bar. Four styles register in OU.variants. */
(function () {
  'use strict';
  const OU = window.OU, S = OU.S, B = OU.B, t = OU.t;
  const ORDER = ['terminal', 'desk', 'analyst', 'pitch', 'hybrid'];
  const app = document.getElementById('app');
  const bar = document.getElementById('protobar');
  const ovl = document.getElementById('ovl');
  const toasts = document.getElementById('toasts');
  S.page = '2';
  OU.upRed = () => (S.upRed == null ? S.lang === 'zh' : !!S.upRed);

  // ---------- preferences (per viewer, optional)
  const PREF = ['lang', 'fmt', 'lineStyle', 'upRed', 'muted'];
  try { const p = JSON.parse(localStorage.getItem('ou-proto') || '{}'); PREF.forEach((k) => { if (k in p) S[k] = p[k]; }); } catch (e) { /* storage unavailable */ }
  const savePrefs = () => { try { const p = {}; PREF.forEach((k) => (p[k] = S[k])); localStorage.setItem('ou-proto', JSON.stringify(p)); } catch (e) { /* ignore */ } };

  // ---------- routing: #terminal-3
  const parseHash = () => { const h = (location.hash || '').slice(1).split('-'); if (ORDER.includes(h[0])) S.variant = h[0]; if (h[1] && OU.pageByKey(h[1])) S.page = h[1]; };
  const writeHash = () => { const h = '#' + S.variant + '-' + S.page; if (location.hash !== h) { try { history.replaceState(null, '', h); } catch (e) { /* sandbox */ } } };
  parseHash();
  window.addEventListener('hashchange', () => { parseHash(); render(); });

  const inputFocused = () => { const a = document.activeElement; return a && app.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName); };

  // ---------- render
  function render() {
    const V = OU.variants[S.variant];
    const m = OU.focus();
    const keep = {};
    app.querySelectorAll('[data-scroll]').forEach((el) => (keep[el.dataset.scroll] = [el.scrollTop, el.scrollLeft]));
    const y = window.scrollY;
    document.documentElement.dataset.v = S.variant;
    document.documentElement.classList.toggle('cn', OU.upRed());
    document.documentElement.style.colorScheme = V.dark ? 'dark' : 'light';
    document.documentElement.lang = S.lang === 'zh' ? 'zh-Hans' : 'en';
    app.className = 'v-' + S.variant + ' pg-' + OU.pageByKey(S.page).id;
    app.innerHTML = V.frame(m, V.pages[S.page](m));
    app.querySelectorAll('[data-scroll]').forEach((el) => { const k = keep[el.dataset.scroll]; if (k) { el.scrollTop = k[0]; el.scrollLeft = k[1]; } });
    if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
    renderBar();
    renderOverlay();
  }
  OU.render = render;

  function renderBar() {
    const V = OU.variants[S.variant];
    const i = ORDER.indexOf(S.variant);
    bar.innerHTML = `<button data-act="vprev" aria-label="Previous style">‹</button>
      <span class="pb-v"><b>${String.fromCharCode(65 + i)}</b> ${V.name} <span>${V.zh}</span></span>
      <button data-act="vnext" aria-label="Next style">›</button>
      <span class="pb-sep"></span><span class="pb-tag">PROTOTYPE · ${t('sample data', '示例数据')}</span>
      <button data-act="pause" class="${S.paused ? 'on' : ''}">${S.paused ? t('Paused', '已暂停') : t('Live sim', '模拟中')}</button>
      <button data-act="notes">N ${t('Notes', '说明')}</button><button data-act="help">? ${t('Keys', '快捷键')}</button>`;
  }

  function renderOverlay() {
    if (!S.overlay) { ovl.hidden = true; ovl.innerHTML = ''; return; }
    ovl.hidden = false;
    const V = OU.variants[S.variant];
    if (S.overlay === 'help') {
      const keys = [['1 … 9, 0', t('Switch page', '切换页面')], ['← →', t('Switch design style (prototype only)', '切换设计风格（仅原型）')], ['↑ ↓  /  J K', t('Move selection on the radar', '在雷达中移动选择')], ['Enter', t('Focus the selected match', '聚焦所选比赛')], ['[  ]', t('Previous / next match in your watchlist', '关注列表上一场/下一场')],
        ['W', t('Add or remove focused match from watchlist', '关注/取消关注当前比赛')], ['F', t('Radar filter: all, live, watchlist', '雷达筛选：全部/进行中/关注')], ['S', t('Radar sort: minute, edge, pressure', '雷达排序：时间/优势/压力')], ['B', t('Open the bet ticket', '打开下注单')],
        ['L', t('English / 中文', 'English / 中文')], ['O', t('Odds format: HK, Malay, Indo, Euro', '赔率格式：香港/马来/印尼/欧洲')], ['M', t('Mute alert sound', '静音提醒')], ['Space', t('Pause the simulation', '暂停模拟')], ['N', t('Design notes for this page', '本页设计说明')], ['Esc', t('Close', '关闭')]];
      const set = (id, label, val) => `<button class="set" data-act="set" data-id="${id}"><span>${label}</span><b>${val}</b></button>`;
      ovl.innerHTML = `<div class="ov-box" role="dialog" aria-label="${t('Keys and settings', '快捷键与设置')}"><button class="ov-x" data-act="close-ovl" aria-label="${t('Close', '关闭')}">×</button>
        <h2>${t('Keyboard', '快捷键')}</h2><dl class="keys">${keys.map(([k, v]) => `<dt><kbd>${k}</kbd></dt><dd>${v}</dd>`).join('')}</dl>
        <h2>${t('Settings', '设置')}</h2><div class="sets">${set('lang', t('Language', '语言'), S.lang === 'zh' ? '中文' : 'English')}${set('fmt', t('Odds format', '赔率格式'), S.fmt)}${set('line', t('Quarter lines', '四分之一盘'), S.lineStyle === 'split' ? '2/2.5' : '2.25')}${set('colors', t('Rising price colour', '上涨颜色'), (OU.upRed() ? t('Red (China)', '红涨（国内）') : t('Green (Intl)', '绿涨（国际）')) + (S.upRed == null ? t(' · follows language', ' · 跟随语言') : ''))}${set('mute', t('Alert sound', '提醒声音'), S.muted ? t('Off', '关') : t('On', '开'))}</div></div>`;
    } else if (S.overlay === 'notes') {
      const p = OU.pageByKey(S.page);
      ovl.innerHTML = `<div class="ov-box" role="dialog" aria-label="${t('Design notes', '设计说明')}"><button class="ov-x" data-act="close-ovl" aria-label="${t('Close', '关闭')}">×</button>
        <p class="ov-k">${t('Page', '页面')} ${p.k} · ${t(p.title[0], p.title[1])}</p><h2>${t(p.q[0], p.q[1])}</h2><p>${t(p.why[0], p.why[1])}</p>
        <p class="ov-k">${t('thscore sources', 'thscore 数据来源')}</p><p class="mono">${p.src}</p>
        <p class="ov-k">${t('This style', '本风格')} · ${V.name} ${V.zh}</p><p>${t(V.idea[0], V.idea[1])}</p></div>`;
    }
  }

  // ---------- toasts + sound
  let audioCtx = null, interacted = false;
  const beep = () => {
    if (S.muted || !interacted) return;
    try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = 880; g.gain.value = 0.05; o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.12); } catch (e) { /* no audio */ }
  };
  function toast(alerts) {
    const show = alerts.filter((a) => !a.silent).slice(0, 2);
    if (!show.length) return;
    beep();
    for (const a of show) {
      const m = OU.byId(a.mid), r = OU.RULES.find((x) => x.id === a.rule);
      const el = document.createElement('button');
      el.className = 'toast';
      el.dataset.act = 'focus'; el.dataset.id = a.mid;
      el.innerHTML = `<b>${t(r.en, r.zh)}</b><span>${B.vs(m)} · ${OU.minLabel(m)} ${m.score.join('-')}</span><span>${B.side(a.side)} ${OU.fmtLine(a.line)} @ ${OU.fmtOdds(a.odds)} <em class="${B.u.evc(a.ev)}">${B.u.sp(a.ev)}</em></span>`;
      toasts.prepend(el);
      setTimeout(() => el.remove(), 7000);
    }
    while (toasts.children.length > 3) toasts.lastChild.remove();
  }

  // ---------- actions
  const cycle = (d) => { S.variant = ORDER[(ORDER.indexOf(S.variant) + d + ORDER.length) % ORDER.length]; };
  const toggleWatch = (id) => { if (S.watch.has(id)) S.watch.delete(id); else S.watch.add(id); };
  const focusStep = (d) => {
    const pool = (S.watch.size ? [...S.watch] : OU.matches.map((m) => m.id)).sort((a, b) => a - b);
    const i = pool.indexOf(S.focusId);
    S.focusId = pool[(i + d + pool.length) % pool.length] ?? S.focusId;
  };
  const cycleIn = (arr, v) => arr[(arr.indexOf(v) + 1) % arr.length];

  function act(a, id, el) {
    switch (a) {
      case 'focus': S.focusId = +id; S.sel = Math.max(0, B.list().findIndex((m) => m.id === +id)); break;
      case 'watch': toggleWatch(+id); break;
      case 'focusprev': focusStep(-1); break;
      case 'focusnext': focusStep(1); break;
      case 'page': S.page = id; break;
      case 'vprev': cycle(-1); break;
      case 'vnext': cycle(1); break;
      case 'variant': S.variant = id; break;
      case 'pause': S.paused = !S.paused; break;
      case 'help': S.overlay = S.overlay === 'help' ? null : 'help'; break;
      case 'notes': S.overlay = S.overlay === 'notes' ? null : 'notes'; break;
      case 'close-ovl': S.overlay = null; break;
      case 'filter': S.filter = id; S.sel = 0; break;
      case 'sort': S.sort = id; S.sel = 0; break;
      case 'rule': S.ruleOn[id] = !S.ruleOn[id]; break;
      case 'tside': S.ticket.side = id; break;
      case 'set':
        if (id === 'lang') S.lang = S.lang === 'en' ? 'zh' : 'en';
        if (id === 'fmt') S.fmt = cycleIn(OU.FORMATS, S.fmt);
        if (id === 'line') S.lineStyle = S.lineStyle === 'split' ? 'dec' : 'split';
        if (id === 'colors') S.upRed = !OU.upRed();
        if (id === 'mute') S.muted = !S.muted;
        savePrefs(); break;
      case 'bet': {
        const m = OU.focus(), s = OU.snap(m), tk = S.ticket;
        if (s.closed) break;
        const Lx = tk.line != null && tk.line > s.goals ? tk.line : s.line;
        const q = Lx === s.line ? { over: s.over, under: s.under } : OU.altQuote(m, Lx);
        const stake = Math.max(0, Math.round(+tk.stake || 0));
        if (!stake) break;
        OU.book(m.id, tk.side, Lx, tk.side === 'over' ? q.over : q.under, stake, m.e, m.score.join('-'));
        flash(t('Bet logged', '已记录注单'));
        break;
      }
      case 'hedge': {
        const m = OU.focus(), h = OU.hedge(m);
        if (h && h.stake > 0) { OU.book(m.id, h.side, h.line, h.odds, h.stake, m.e, m.score.join('-')); flash(t('Hedge logged', '已记录对冲')); }
        break;
      }
      case 'close': S.positions = S.positions.filter((p) => p.id !== id); break;
      default: return false;
    }
    return true;
  }

  function flash(msg) {
    const el = document.createElement('div');
    el.className = 'toast ok'; el.textContent = msg;
    toasts.prepend(el); setTimeout(() => el.remove(), 2500);
  }

  document.addEventListener('click', (e) => {
    interacted = true;
    if (e.target === ovl) { S.overlay = null; render(); return; }
    const el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT') return;
    if (act(el.dataset.act, el.dataset.id, el)) { render(); writeHash(); }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'tk-line') { S.ticket.line = +e.target.value; render(); }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'tk-stake') S.ticket.stake = e.target.value.replace(/[^0-9]/g, ''); });
  document.addEventListener('focusout', (e) => { if (e.target.id === 'tk-stake') setTimeout(render, 0); });

  document.addEventListener('keydown', (e) => {
    interacted = true;
    const tg = e.target;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName) || tg.isContentEditable) {
      if (e.key === 'Escape') tg.blur();
      if (e.key === 'Enter' && tg.id === 'tk-stake') { act('bet'); tg.blur(); render(); }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (/^[0-9]$/.test(k)) { S.page = k; S.overlay = S.overlay === 'notes' ? 'notes' : null; }
    else switch (k) {
      case 'ArrowLeft': cycle(-1); break;
      case 'ArrowRight': cycle(1); break;
      case 'ArrowDown': case 'j': case 'J': S.sel = Math.min(B.list().length - 1, S.sel + 1); break;
      case 'ArrowUp': case 'k': case 'K': S.sel = Math.max(0, S.sel - 1); break;
      case 'Enter': { const m = B.list()[S.sel]; if (m) { S.focusId = m.id; S.page = '2'; } break; }
      case '[': focusStep(-1); break;
      case ']': focusStep(1); break;
      case 'w': case 'W': toggleWatch(S.focusId); break;
      case 'f': case 'F': S.filter = cycleIn(['all', 'live', 'watch'], S.filter); S.sel = 0; break;
      case 's': case 'S': S.sort = cycleIn(['min', 'edge', 'pi'], S.sort); S.sel = 0; break;
      case ' ': S.paused = !S.paused; break;
      case 'l': case 'L': act('set', 'lang'); break;
      case 'o': case 'O': act('set', 'fmt'); break;
      case 'm': case 'M': act('set', 'mute'); break;
      case 'n': case 'N': S.overlay = S.overlay === 'notes' ? null : 'notes'; break;
      case '?': S.overlay = S.overlay === 'help' ? null : 'help'; break;
      case 'b': case 'B': S.page = '0'; setTimeout(() => document.getElementById('tk-stake')?.focus(), 30); break;
      case 'Escape': S.overlay = null; break;
      default: return;
    }
    e.preventDefault();
    render();
    writeHash();
  });

  // ---------- live loop
  setInterval(() => {
    if (S.paused) return;
    const fresh = OU.tick();
    if (inputFocused()) { renderBar(); toast(fresh); return; }
    render();
    toast(fresh);
  }, S.tickMs);

  render();
  writeHash();
})();
