/* أدوات الواجهة المشتركة: تهريب النصوص، التواريخ، الشعار الدائري، النوافذ، التنبيهات، الاحتفالات، الرسوم */
(function () {
  'use strict';
  const LS = (window.LS = window.LS || {});
  const E = window.LegacyEngine;
  LS.E = E;

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  LS.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  LS.fmt = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  LS.MONTHS = MONTHS; LS.DAYS = DAYS;
  LS.fmtDate = (s, o) => {
    if (!s) return '—';
    const [y, m, d] = s.split('-').map(Number);
    o = o || {};
    return (o.weekday ? DAYS[E.parseDate(s).getDay()] + ' ' : '') + d + ' ' + MONTHS[m - 1] + (o.noYear ? '' : ' ' + y);
  };
  LS.RANK_COLOR = { bronze: '#c0804a', silver: '#c7ced9', gold: '#e5b645', platinum: '#7fdad3', diamond: '#6cc5ff', master: '#b98aff', grandmaster: '#ff7060', legendary: '#ffb340' };
  LS.RANK_LETTER = { bronze: 'B', silver: 'S', gold: 'G', platinum: 'P', diamond: 'D', master: 'M', grandmaster: 'GM', legendary: 'L' };

  /* ---------- أيقونات ---------- */
  const ICONS = {
    dashboard: '<path d="M12 3l7 2.5v5.5c0 4.2-2.9 7.5-7 9-4.1-1.5-7-4.8-7-9V5.5z"/>',
    tasks: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"/>',
    goals: '<path d="M5 21V4"/><path d="M5 4h13l-2.5 4 2.5 4H5"/>',
    achievements: '<circle cx="12" cy="9" r="5.5"/><path d="M8.7 13.6L7 21l5-3 5 3-1.7-7.4"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6.2 8-6.2s7 2.2 8 6.2"/>',
    legacy: '<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
    stats: '<path d="M5 20v-8M11 20V5M17 20v-6M2.5 20.5h19"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    prev: '<path d="M9 5l7 7-7 7"/>',
    next: '<path d="M15 5l-7 7 7 7"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    flame: '<path d="M12 21c-4 0-6-2.600-6-5.600 0-3 2.500-4.500 3-7.400 2 1 3 2.600 3 4 1-1 1.500-2.500 1.200-4.500 2.800 2 4.800 4.700 4.800 8 0 3-2 5.500-6 5.500z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    shield: '<path d="M12 3l7 2.5v5.500c0 4.200-2.900 7.500-7 9-4.100-1.500-7-4.800-7-9V5.500z"/><path d="M9 12l2.200 2.200L15.500 10"/>',
  };
  LS.icon = (n, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  /* ---------- مكوّنات مرئية ---------- */
  LS.bar = (pct, o) => {
    o = o || {};
    const p = Math.max(0, Math.min(100, pct || 0));
    return `<div class="bar ${o.cls || ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}" ${o.label ? `aria-label="${LS.esc(o.label)}"` : ''}><i style="width:${p.toFixed(1)}%"></i>${o.mark ? `<b class="bar-mark" style="inset-inline-start:${o.mark}%"></b>` : ''}</div>`;
  };
  LS.chip = (text, cls) => `<span class="chip ${cls || ''}">${LS.esc(text)}</span>`;
  /* الشعار الدائري: حلقة تقدّم نحو الرتبة التالية داخل رتبة الموسم الحالية */
  LS.crest = (ri, o) => {
    o = o || {};
    const r = ri.rank, C = 2 * Math.PI * 104, color = LS.RANK_COLOR[r.id];
    const L = LS.RANK_LETTER[r.id];
    return `<svg class="crest ${o.anim ? 'anim' : ''} ${o.cls || ''}" viewBox="0 0 240 240" style="--rank:${color};--p:${(C * ri.pct / 100).toFixed(1)}" role="img" aria-label="رتبة ${r.name}">
      <circle class="ring-track" cx="120" cy="120" r="104"/>
      <circle class="ring-fill" cx="120" cy="120" r="104" transform="rotate(-90 120 120)"/>
      <circle class="ring-inner" cx="120" cy="120" r="92"/>
      <path class="shield-bg" d="M120 48l52 17v52c0 34-22 54-52 68-30-14-52-34-52-68V65z"/>
      <path class="shield-line" d="M120 60l41 13.500v43.500c0 27-17 43-41 55-24-12-41-28-41-55V73.500z"/>
      <text class="crest-letter" x="120" y="${L.length > 1 ? 134 : 138}" text-anchor="middle" font-size="${L.length > 1 ? 44 : 58}">${L}</text>
    </svg>`;
  };
  LS.pips = (index) => {
    let s = '';
    LS.E.RANKS.forEach((r, i) => {
      const on = i <= index, x = 10 + i * 20;
      s += `<path d="M${x} 2l7 7-7 7-7-7z" class="pip ${on ? 'on' : ''}" ${on ? `style="--c:${LS.RANK_COLOR[r.id]}"` : ''}><title>${r.name} (${LS.fmt(r.min)}+)</title></path>`;
    });
    return `<svg class="pips" viewBox="0 0 160 18" role="img" aria-label="سُلّم الرتب: ${LS.E.RANKS[index].name}">${s}</svg>`;
  };
  LS.rankName = (id) => { const r = LS.E.RANKS.find((x) => x.id === id); return r ? `${r.name} · ${r.ar}` : id; };
  LS.diffLabel = (d) => `${LS.E.DIFFICULTIES[d].ar} · ${LS.E.DIFFICULTIES[d].xp} XP`;

  /* ---------- النوافذ ---------- */
  const M = { last: null, onClose: null };
  LS.modal = {
    open(html, o) {
      o = o || {};
      this.close(true);
      const root = document.getElementById('modal-root');
      M.last = document.activeElement; M.onClose = o.onClose || null;
      root.innerHTML = `<div class="overlay"><div class="dialog ${o.cls || ''}" role="dialog" aria-modal="true" aria-labelledby="dlg-title">${html}</div></div>`;
      document.body.classList.add('modal-open');
      const first = root.querySelector('[autofocus],input:not([type=hidden]),textarea,select') || root.querySelector('button');
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 30);
      return root.firstElementChild;
    },
    close(silent) {
      const root = document.getElementById('modal-root');
      if (!root || !root.firstChild) return;
      root.innerHTML = ''; document.body.classList.remove('modal-open');
      const cb = M.onClose; M.onClose = null;
      if (!silent && cb) cb();
      if (M.last && M.last.focus && document.body.contains(M.last)) M.last.focus({ preventScroll: true });
    },
    isOpen() { const r = document.getElementById('modal-root'); return !!(r && r.firstChild); },
    error(msg) { const el = document.querySelector('#modal-root .form-error'); if (el) { el.textContent = msg; el.hidden = false; } },
  };
  LS.dialog = (title, body, actions) => `<h2 id="dlg-title" class="dlg-title">${title}</h2><div class="dlg-body">${body}</div>${actions ? `<div class="dlg-actions">${actions}</div>` : ''}`;
  LS.confirm = (o) => new Promise((resolve) => {
    LS._confirm = resolve;
    LS.modal.open(LS.dialog(LS.esc(o.title), o.body || '',
      `<button type="button" class="btn ${o.danger ? 'btn-danger' : 'btn-gold'}" data-act="confirm-yes">${LS.esc(o.ok || 'تأكيد')}</button><button type="button" class="btn btn-ghost" data-act="confirm-no">إلغاء</button>`),
    { onClose: () => resolve(false) });
  });

  /* ---------- التنبيهات ---------- */
  LS.toast = (msg, kind) => {
    const root = document.getElementById('toast-root');
    if (!root) return;
    while (root.children.length > 2) root.firstChild.remove();
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'ok'); el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.classList.add('out'), 3800);
    setTimeout(() => el.remove(), 4300);
  };

  /* ---------- الاحتفالات (ترقية رتبة/مستوى/إنجاز/إغلاق موسم) ---------- */
  const reduce = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  LS.fx = {
    queue: [], busy: false, timer: null,
    celebrate(events) {
      (events || []).forEach((e) => { if (['rankUp', 'levelUp', 'achievement', 'seasonClosed'].includes(e.type)) this.queue.push(e); });
      this.next();
    },
    card(ev) {
      const R = (id) => E.RANKS.find((r) => r.id === id);
      if (ev.type === 'rankUp') {
        const r = R(ev.to), ri = { rank: r, pct: 100, index: E.RANKS.indexOf(r) };
        return { cls: 'fx-rank', html: `${LS.crest(ri, { anim: true })}<p class="fx-kicker">ترقية الرتبة</p><h2 class="fx-title latin">${r.name}</h2><p class="fx-sub">${r.ar} — ${r.desc}</p>` };
      }
      if (ev.type === 'levelUp') {
        return { cls: 'fx-level', html: `<div class="fx-num latin">${ev.to}</div><p class="fx-kicker">مستوى جديد</p><h2 class="fx-title latin">${E.levelTitle(ev.to)}</h2><p class="fx-sub">المستوى الدائم لا يُصفَّر مع المواسم</p>` };
      }
      if (ev.type === 'achievement') {
        const rar = E.RARITIES[ev.rarity];
        return { cls: 'fx-ach rar-' + ev.rarity, html: `<div class="fx-medal">${LS.icon('achievements')}</div><p class="fx-kicker">إنجاز جديد · ${rar.ar}</p><h2 class="fx-title latin">${LS.esc(ev.name)}</h2><p class="fx-sub">+${ev.xp} XP</p>` };
      }
      const r = R(ev.rank), ri = { rank: r, pct: 100, index: E.RANKS.indexOf(r) };
      return { cls: 'fx-season', html: `${LS.crest(ri, { anim: true })}<p class="fx-kicker">${ev.auto ? 'أُغلق الموسم تلقائياً' : 'نهاية الموسم'}</p><h2 class="fx-title latin">${r.name}</h2><p class="fx-sub">${ev.tokens ? `+${ev.tokens} Legacy Tokens — بدأ موسم جديد بصفر Season XP` : 'بدأ الموسم التالي بصفر Season XP'}</p>` };
    },
    next() {
      if (this.busy || !this.queue.length) return;
      this.busy = true;
      const ev = this.queue.shift(), c = this.card(ev);
      const root = document.getElementById('fx-root');
      root.innerHTML = `<div class="fx ${c.cls}" role="status" aria-live="polite"><canvas class="fx-canvas" aria-hidden="true"></canvas><div class="fx-card">${c.html}<button type="button" class="btn btn-gold" data-act="fx-close">متابعة</button></div></div>`;
      this.sparks(root.querySelector('canvas'), ev.type === 'achievement' ? 70 : 130);
      this.timer = setTimeout(() => this.close(), 7000);
    },
    close() {
      clearTimeout(this.timer);
      const root = document.getElementById('fx-root');
      root.innerHTML = ''; this.busy = false;
      setTimeout(() => this.next(), 250);
    },
    sparks(cv, n) {
      if (!cv || reduce()) return;
      const ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = (cv.width = innerWidth * dpr), H = (cv.height = innerHeight * dpr);
      const P = Array.from({ length: n }, () => ({
        x: W / 2 + (Math.random() - 0.5) * W * 0.2, y: H * 0.46, vx: (Math.random() - 0.5) * 9 * dpr, vy: (-Math.random() * 11 - 3) * dpr,
        r: (Math.random() * 2.2 + 0.8) * dpr, life: 0, max: 70 + Math.random() * 60, hue: 38 + Math.random() * 14,
      }));
      let f = 0;
      (function tick() {
        if (!document.body.contains(cv)) return;
        ctx.clearRect(0, 0, W, H);
        for (const p of P) {
          p.life++; p.vy += 0.22 * dpr; p.x += p.vx; p.y += p.vy;
          const a = Math.max(0, 1 - p.life / p.max);
          ctx.fillStyle = `hsla(${p.hue},90%,62%,${a})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        }
        if (++f < 150) requestAnimationFrame(tick);
      })();
    },
  };

  /* ---------- رسوم بيانية (SVG بسيط وقابل للقراءة) ---------- */
  LS.charts = {
    bars(data, o) {
      o = o || {};
      if (!data.length || data.every((d) => !d.value)) return '<p class="empty-note">لا توجد بيانات بعد.</p>';
      const W = 600, H = o.h || 150, pad = 22, n = data.length, max = Math.max(1, ...data.map((d) => d.value));
      const bw = W / n, gap = Math.min(4, bw * 0.25);
      const step = Math.ceil(n / 8);
      let s = '';
      data.forEach((d, i) => {
        const h = Math.max(d.value > 0 ? 2 : 0, (d.value / max) * (H - pad)), x = i * bw + gap / 2;
        s += `<rect class="bar-r ${d.cls || ''}" x="${x.toFixed(1)}" y="${(H - h).toFixed(1)}" width="${Math.max(1, bw - gap).toFixed(1)}" height="${h.toFixed(1)}" rx="2"><title>${LS.esc(d.label)}: ${LS.fmt(d.value)}</title></rect>`;
        if (i % step === 0 || i === n - 1) s += `<text class="ax" x="${(x + (bw - gap) / 2).toFixed(1)}" y="${H + 16}" text-anchor="middle">${LS.esc(d.tick || d.label)}</text>`;
      });
      return `<svg class="chart" viewBox="0 0 ${W} ${H + 22}" preserveAspectRatio="none" role="img" aria-label="${LS.esc(o.label || 'رسم بياني')}"><text class="ax" x="2" y="10">${LS.fmt(max)}</text><line class="grid" x1="0" x2="${W}" y1="${H}" y2="${H}"/>${s}</svg>`;
    },
    line(pts, o) {
      o = o || {};
      if (pts.length < 2) return '<p class="empty-note">تحتاج نقطتين على الأقل لرسم المنحنى.</p>';
      const W = 600, H = o.h || 150, n = pts.length, max = Math.max(1, ...pts.map((p) => p.value));
      const X = (i) => 8 + (i / (n - 1)) * (W - 16), Y = (v) => H - 6 - (v / max) * (H - 24);
      const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.value).toFixed(1)}`).join(' ');
      const step = Math.ceil(n / 7);
      const ticks = pts.map((p, i) => (i % step === 0 || i === n - 1 ? `<text class="ax" x="${X(i).toFixed(1)}" y="${H + 16}" text-anchor="middle">${LS.esc(p.tick || p.label)}</text>` : '')).join('');
      const dots = pts.map((p, i) => `<circle class="dot" cx="${X(i).toFixed(1)}" cy="${Y(p.value).toFixed(1)}" r="3"><title>${LS.esc(p.label)}: ${LS.fmt(p.value)}</title></circle>`).join('');
      return `<svg class="chart" viewBox="0 0 ${W} ${H + 22}" preserveAspectRatio="none" role="img" aria-label="${LS.esc(o.label || 'منحنى')}"><text class="ax" x="2" y="10">${LS.fmt(max)}</text><line class="grid" x1="0" x2="${W}" y1="${H}" y2="${H}"/><path class="area" d="${d} L${X(n - 1).toFixed(1)} ${H} L${X(0).toFixed(1)} ${H} Z"/><path class="ln" d="${d}"/>${dots}${ticks}</svg>`;
    },
  };
})();
