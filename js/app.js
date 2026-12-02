/* نواة التطبيق: التوجيه، التنفيذ الآمن للإجراءات، لوحة التحكم، المهام، الأهداف */
(function () {
  'use strict';
  const LS = window.LS, E = LS.E, esc = LS.esc, fmt = LS.fmt, store = LS.store;
  LS.H = {}; LS.F = {}; LS.C = {}; LS.views = {};
  LS.ui = { taskDate: null, ledgerLimit: 40, ledgerSeason: 'all', ledgerKind: 'all' };
  const today = () => E.todayStr();
  LS.today = today;

  const ROUTES = [
    ['dashboard', 'لوحة التحكم', 'Dashboard', 'dashboard', true],
    ['tasks', 'المهام', 'Tasks', 'tasks', true],
    ['goals', 'الأهداف والزعماء', 'Goals & Bosses', 'goals', true],
    ['achievements', 'الإنجازات', 'Achievements', 'achievements', true],
    ['profile', 'الملف والمستويات', 'Profile & Levels', 'profile', false],
    ['legacy', 'الإرث', 'Legacy', 'legacy', false],
    ['stats', 'الإحصائيات', 'Statistics', 'stats', false],
    ['settings', 'الإعدادات والنسخ', 'Settings & Backup', 'settings', false],
  ];
  const route = () => { const r = (location.hash || '').replace(/^#\/?/, '').split('?')[0]; return ROUTES.some((x) => x[0] === r) ? r : 'dashboard'; };

  /* ---------- تنفيذ الإجراءات ---------- */
  LS.run = async function (fn, okMsg) {
    try {
      const r = await store.apply(fn);
      LS.modal.close(true);
      if (okMsg) LS.toast(typeof okMsg === 'function' ? okMsg(r) : okMsg);
      if (r && r.warnings && r.warnings.length) LS.toast(r.warnings[0], 'warn');
      render();
      if (r && r.events) LS.fx.celebrate(r.events);
      return r;
    } catch (e) {
      if (e && e.name === 'LegacyError') { if (LS.modal.isOpen()) LS.modal.error(e.message); else LS.toast(e.message, 'err'); }
      else { console.error(e); LS.toast('خطأ غير متوقع: ' + (e && e.message), 'err'); }
      return null;
    }
  };

  /* ---------- الهيكل ---------- */
  function navHtml(r) {
    const side = ROUTES.map(([id, ar, en, ic]) => `<a class="nav-link ${r === id ? 'on' : ''}" href="#/${id}" ${r === id ? 'aria-current="page"' : ''}>${LS.icon(ic)}<span class="nav-ar">${ar}</span><span class="nav-en latin">${en}</span></a>`).join('');
    const main = ROUTES.filter((x) => x[4]).map(([id, ar, , ic]) => `<a class="tab ${r === id ? 'on' : ''}" href="#/${id}" ${r === id ? 'aria-current="page"' : ''}>${LS.icon(ic)}<span>${ar.split(' ')[0]}</span></a>`).join('');
    const moreOn = !ROUTES.find((x) => x[0] === r)[4];
    return { side, tab: main + `<button type="button" class="tab ${moreOn ? 'on' : ''}" data-act="more">${LS.icon('more')}<span>المزيد</span></button>` };
  }
  function brandHtml() {
    return `<div class="brand"><img src="icons/icon-192.png" alt="" width="40" height="40"><div><strong class="latin">LEGACY SYSTEM</strong><small class="latin">YOUR LIFE. YOUR LEVEL. YOUR LEGACY.</small></div></div>`;
  }
  function render() {
    const r = route(), st = store.state, y = window.scrollY;
    const nav = navHtml(r);
    document.getElementById('side').innerHTML = brandHtml() + `<nav aria-label="التنقل الرئيسي">${nav.side}</nav>${sideFoot(st)}`;
    document.getElementById('tabbar').innerHTML = nav.tab;
    let banner = '';
    if (store.isDemo()) banner += `<div class="banner demo"><span>وضع تجريبي: بيانات وهمية منفصلة تماماً عن بياناتك الحقيقية.</span><button type="button" class="btn btn-sm" data-act="demo-exit">الخروج وحذف التجريبي</button></div>`;
    if (store.recovered) banner += `<div class="banner warn"><span>${esc(store.recovered)}</span><button type="button" class="btn btn-sm btn-ghost" data-act="dismiss-recovered">إخفاء</button></div>`;
    if (store.problems.length) banner += `<div class="banner err"><span>تم اكتشاف ${store.problems.length} مشكلة سلامة في البيانات — راجع «الإعدادات».</span></div>`;
    document.getElementById('banners').innerHTML = banner;
    document.title = ROUTES.find((x) => x[0] === r)[1] + ' — LEGACY SYSTEM';
    document.getElementById('view').innerHTML = LS.views[r](st);
    document.getElementById('view').setAttribute('aria-label', ROUTES.find((x) => x[0] === r)[1]);
    if (LS._lastRoute === r) window.scrollTo(0, y); else window.scrollTo(0, 0);
    LS._lastRoute = r;
    if (LS.after && LS.after[r]) LS.after[r]();
  }
  function sideFoot(st) {
    const s = E.summary(st, today());
    return `<div class="side-foot"><div class="mini-rank"><span class="latin" style="color:${LS.RANK_COLOR[s.rank.rank.id]}">${s.rank.rank.name}</span><span>${fmt(s.seasonXP)} XP</span></div><div class="mini-lvl latin">Lv ${s.level.level} · ${s.level.title}</div></div>`;
  }
  LS.render = render;

  /* ---------- لوحة التحكم ---------- */
  function playerHeader(st, s) {
    const eq = st.tokens.equipped, titleItem = eq.title && E.SHOP.find((x) => x.id === eq.title);
    const frame = eq.frame ? 'framed' : '';
    const emblem = eq.emblem ? `<span class="chip gold">${LS.icon('star')} ${esc(E.SHOP.find((x) => x.id === eq.emblem).value)}</span>` : '';
    const badge = st.tokens.owned.includes('badge_prev') ? `<span class="chip gold">${LS.icon('shield')} وسام الموسم السابق</span>` : '';
    const season = s.season ? `${esc(s.season.name)}${s.season.type === 'prologue' ? ' · تجريبي' : ''}` : '—';
    return `<header class="player card"><div class="avatar ${frame}" aria-hidden="true">${esc(st.player.icon)}</div>
      <div class="player-main"><h1 class="player-name">${esc(st.player.name)}</h1>
      <p class="player-sub"><span class="latin">Lv ${s.level.level} · ${s.level.title}</span>${titleItem ? ` · <span class="latin gold-text">${esc(titleItem.value)}</span>` : ''}</p>
      <p class="player-chips">${LS.chip((s.season && s.season.type === 'season' ? 'الموسم ' : '') + (s.season ? s.season.name : '—'), 'dim')}${s.season ? `<span class="muted small">${LS.fmtDate(s.season.start, { noYear: true })} – ${LS.fmtDate(s.season.end)}</span>` : ''}${emblem}${badge}</p></div></header>`;
  }
  function goalMini(g, type, st) {
    const name = E.GOAL_TYPES[type];
    if (!g) return `<div class="mini-goal"><div class="mg-head"><span>${name.ar}</span><span class="muted small">${E.BONUS_XP[type]} XP</span></div><p class="muted small">لم يُحدَّد لهذه الفترة.</p><a class="link" href="#/goals">تحديد</a></div>`;
    if (type === 'weekly') {
      const p = E.weeklyProgress(g);
      return `<div class="mini-goal"><div class="mg-head"><span>${name.ar}</span><span class="small ${g.status === 'done' ? 'ok-text' : 'muted'}">${p.done}/${p.total} · ${p.pct}%</span></div>${LS.bar(p.pct, { mark: E.WEEKLY_THRESHOLD_PCT, label: name.ar })}<p class="muted small">${g.status === 'done' ? 'تحقق التحدي ✓ +10 XP' : `المطلوب ${p.needed} من ${p.total} (70%)`}</p></div>`;
    }
    const stt = E.goalStatus(g, today());
    return `<div class="mini-goal"><div class="mg-head"><span>${name.ar}</span>${LS.chip(stt === 'done' ? 'مكتمل' : 'قيد التنفيذ', stt === 'done' ? 'ok' : 'dim')}</div><p class="mg-title">${esc(g.title)}</p><p class="muted small">ينتهي ${LS.fmtDate(g.end, { noYear: true })} · ${E.BONUS_XP[type]} XP</p></div>`;
  }
  LS.views.dashboard = function (st) {
    const t = today(), s = E.summary(st, t), ri = s.rank, lv = s.level, d = s.day;
    const items = E.tasksForDate(st, t).filter((x) => !x.upcoming);
    const lmap = new Map(st.ledger.map((e) => [e.id, e]));
    const pending = items.filter((x) => !x.done);
    const doneCount = items.length - pending.length;
    const backupOld = !store.isDemo() && st.ledger.length > 0 && (!store.meta.lastBackupAt || E.diffDays(store.meta.lastBackupAt, t) >= 14);
    const notStarted = s.season && s.season.start > t;
    return `${playerHeader(st, s)}
    ${notStarted ? `<div class="notice">يبدأ ${esc(s.season.name)} في ${LS.fmtDate(s.season.start, { weekday: true })}؛ تُسجَّل الإنجازات من تاريخ البداية.</div>` : ''}
    ${backupOld ? `<div class="notice"><span>${store.meta.lastBackupAt ? 'مرّ أكثر من أسبوعين على آخر نسخة احتياطية.' : 'لم تُنشئ نسخة احتياطية بعد.'} بياناتك محفوظة في هذا المتصفح فقط.</span> <a class="link" href="#/settings">نسخ احتياطي الآن</a></div>` : ''}
    <section class="hero-grid">
      <article class="card rank-card" aria-labelledby="h-rank">
        <h2 id="h-rank" class="card-title">رتبة الموسم <span class="latin sub">Season Rank</span></h2>
        <div class="rank-body">${LS.crest(ri, { anim: true })}
          <div class="rank-info"><div class="rank-name latin" style="color:${LS.RANK_COLOR[ri.rank.id]}">${ri.rank.name}</div><div class="rank-ar">${ri.rank.ar} — ${ri.rank.desc}</div>
          <div class="big-xp"><span class="latin">${fmt(s.seasonXP)}</span><small>Season XP</small></div>
          ${LS.pips(ri.index)}</div></div>
        ${ri.next ? `${LS.bar(ri.pct, { label: 'التقدم نحو ' + ri.next.name })}<p class="bar-cap"><span>تبقّى <b class="latin">${fmt(ri.remaining)}</b> XP للوصول إلى <b class="latin">${ri.next.name}</b> (${fmt(ri.next.min)})</span><span class="muted">${Math.floor(ri.pct)}%</span></p>` : `<p class="bar-cap ok-text">وصلت إلى قمة الموسم — Legendary</p>`}
      </article>
      <article class="card level-card" aria-labelledby="h-lvl">
        <h2 id="h-lvl" class="card-title">المستوى الدائم <span class="latin sub">Lifetime Level</span></h2>
        <div class="lvl-row"><div class="lvl-num latin">${lv.level}</div><div><div class="lvl-title latin">${lv.title}</div><div class="muted small">لا يُصفَّر عند بداية موسم جديد</div></div></div>
        ${LS.bar(lv.pct, { cls: 'blue', label: 'التقدم نحو المستوى التالي' })}
        <p class="bar-cap"><span>${fmt(lv.into)} / ${fmt(lv.cost)} XP</span><span class="muted">المستوى ${lv.level + 1} بعد ${fmt(lv.remaining)}</span></p>
        <div class="stat-row"><div><b class="latin">${fmt(s.lifetimeXP)}</b><small>Lifetime XP</small></div><div><b>${s.achievementsUnlocked}<span class="muted">/${s.achievementsTotal}</span></b><small>إنجازات</small></div><div><b class="latin">${s.tokens}</b><small>Legacy Tokens</small></div></div>
      </article>
    </section>
    <section class="two-col">
      <article class="card" aria-labelledby="h-today">
        <h2 id="h-today" class="card-title">مهام اليوم <span class="sub">${LS.fmtDate(t, { weekday: true, noYear: true })}</span></h2>
        ${capBlock(d)}
        ${items.length ? `<ul class="task-list compact">${items.slice(0, 8).map((it) => taskRow(it, t, lmap, st, true)).join('')}</ul>${items.length > 8 ? `<a class="link" href="#/tasks">عرض الكل (${items.length})</a>` : ''}` : `<p class="empty-note">لا مهام لليوم. أضف أول مهمة لتبدأ بجمع الخبرة.</p>`}
        <div class="card-foot"><button type="button" class="btn btn-gold" data-act="task-new">${LS.icon('plus')} مهمة جديدة</button>${items.length ? `<span class="muted small">${doneCount} من ${items.length} مكتملة</span>` : ''}</div>
      </article>
      <article class="card" aria-labelledby="h-goals">
        <h2 id="h-goals" class="card-title">التحديات والزعماء</h2>
        <div class="mini-goals">${['weekly', 'monthly', 'quarterly', 'annual'].map((k) => goalMini(s.goals[k], k, st)).join('')}</div>
        <a class="link" href="#/goals">إدارة الأهداف</a>
      </article>
    </section>`;
  };

  /* ---------- المهام ---------- */
  function capBlock(d) {
    const pct = (d.used / d.cap) * 100;
    return `<div class="cap ${d.capReached ? 'full' : ''}"><div class="cap-head"><span>الحد اليومي للمهام الروتينية</span><b class="latin">${d.used} / ${d.cap} XP</b></div>${LS.bar(pct, { cls: d.capReached ? 'amber' : '', label: 'الحد اليومي' })}
      <p class="cap-note muted small">${d.capReached ? `بلغت الحد اليومي${d.uncounted ? ` — لم تُحتسب <b>${d.uncounted}</b> XP من المهام المكتملة` : ''}. مكافآت الإنجازات والتحديات والزعماء تُضاف خارج الحد.` : `متبقٍ ${d.remaining} XP روتينية اليوم`}${d.exceptionalXP || d.bonusXP ? ` · خارج الحد اليوم: +${d.exceptionalXP + d.bonusXP} XP` : ''}</p></div>`;
  }
  const REC = { once: 'مرة واحدة', daily: 'يومية', weekly: 'أسبوعية' };
  function taskRow(it, date, lmap, st, compact) {
    const t = it.task, done = it.done, e = done && lmap.get(done.ledgerId);
    const potential = E.DIFFICULTIES[t.difficulty].xp;
    const exc = t.kind === 'exceptional';
    let xp;
    if (done) {
      const miss = e ? e.potential - e.amount : 0;
      xp = `<span class="xp ok-text latin">+${e ? e.amount : 0} XP</span>${miss > 0 ? `<span class="xp-miss small">لم تُحتسب ${miss} (الحد اليومي)</span>` : ''}`;
    } else xp = `<span class="xp muted latin">${potential} XP${exc ? '' : ''}</span>`;
    const canAct = date <= today();
    const btn = done
      ? `<button type="button" class="check on" data-act="revert" data-cid="${done.id}" aria-label="إلغاء إنجاز: ${esc(t.title)}" title="تصحيح: إلغاء الإنجاز">${LS.icon('check')}</button>`
      : `<button type="button" class="check" data-act="complete" data-id="${t.id}" data-date="${date}" ${canAct ? '' : 'disabled'} aria-label="إكمال: ${esc(t.title)}">${LS.icon('check')}</button>`;
    const chips = `${LS.chip(E.DIFFICULTIES[t.difficulty].ar, 'diff-' + t.difficulty)}${exc ? LS.chip('استثنائية · خارج الحد', 'gold') : ''}${t.recurrence !== 'once' ? LS.chip(REC[t.recurrence], 'dim') : ''}${it.overdue ? LS.chip('متأخرة', 'warn') : ''}${it.upcoming ? LS.chip('تستحق ' + LS.fmtDate(t.due, { noYear: true }), 'dim') : ''}${t.due && !it.overdue && !it.upcoming && t.recurrence === 'once' ? LS.chip('تستحق اليوم', 'dim') : ''}`;
    return `<li class="task ${done ? 'done' : ''}">${btn}<div class="task-main"><span class="task-title">${esc(t.title)}</span>${t.desc && !compact ? `<span class="task-desc muted small">${esc(t.desc)}</span>` : ''}<span class="task-chips">${chips}</span></div><div class="task-side">${xp}${compact ? '' : `<span class="task-actions"><button type="button" class="icon-btn" data-act="task-edit" data-id="${t.id}" aria-label="تعديل ${esc(t.title)}">${LS.icon('edit')}</button><button type="button" class="icon-btn" data-act="task-del" data-id="${t.id}" aria-label="حذف ${esc(t.title)}">${LS.icon('trash')}</button></span>`}</div></li>`;
  }
  LS.views.tasks = function (st) {
    const t = today(), date = LS.ui.taskDate || t;
    const items = E.tasksForDate(st, date), lmap = new Map(st.ledger.map((e) => [e.id, e]));
    const act = items.filter((x) => !x.upcoming && !x.overdue), over = items.filter((x) => x.overdue), up = items.filter((x) => x.upcoming);
    const d = E.dayInfo(st, date);
    const archived = st.tasks.filter((x) => x.archived).length;
    return `<div class="page-head"><h1>المهام <span class="latin sub">Tasks</span></h1><button type="button" class="btn btn-gold" data-act="task-new">${LS.icon('plus')} مهمة جديدة</button></div>
    <div class="date-nav card"><button type="button" class="icon-btn" data-act="day-shift" data-n="-1" aria-label="اليوم السابق">${LS.icon('prev')}</button>
      <div class="date-cur"><b>${LS.fmtDate(date, { weekday: true })}</b>${date === t ? '<small class="ok-text">اليوم</small>' : `<button type="button" class="link" data-act="day-today">العودة إلى اليوم</button>`}</div>
      <button type="button" class="icon-btn" data-act="day-shift" data-n="1" aria-label="اليوم التالي" ${date >= t ? 'disabled' : ''}>${LS.icon('next')}</button></div>
    <div class="card">${capBlock(d)}<div class="day-stats"><div><b class="latin">${d.routineXP}</b><small>روتينية محتسبة</small></div><div><b class="latin">${d.exceptionalXP}</b><small>استثنائية</small></div><div><b class="latin">${d.bonusXP}</b><small>مكافآت</small></div><div><b class="latin">${d.uncounted}</b><small>غير محتسبة</small></div></div></div>
    <div class="card">${act.length ? `<ul class="task-list">${act.map((x) => taskRow(x, date, lmap, st)).join('')}</ul>` : `<p class="empty-note">لا مهام في هذا اليوم.${date === t ? ' أضف مهمة وابدأ.' : ''}</p>`}</div>
    ${over.length ? `<h2 class="sec-title">متأخرة</h2><div class="card"><ul class="task-list">${over.map((x) => taskRow(x, date, lmap, st)).join('')}</ul></div>` : ''}
    ${up.length ? `<h2 class="sec-title">قادمة</h2><div class="card"><ul class="task-list">${up.map((x) => taskRow(x, date, lmap, st)).join('')}</ul></div>` : ''}
    <p class="muted small foot-note">المهام المكتملة لا تُحذف من السجل: حذف مهمة لها إنجازات يؤرشفها فقط${archived ? ` (${archived} مؤرشفة)` : ''}. لتصحيح خطأ اضغط ✓ على مهمة مكتملة لإلغائها بمعاملة موثّقة.</p>`;
  };
  function taskForm(t) {
    const v = t || { title: '', desc: '', difficulty: 'normal', kind: 'routine', recurrence: 'once', due: '' };
    const opt = (map, cur) => Object.entries(map).map(([k, lab]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${lab}</option>`).join('');
    const diffs = {}; E.DIFF_ORDER.forEach((k) => { diffs[k] = `${E.DIFFICULTIES[k].ar} · ${E.DIFFICULTIES[k].en} — ${E.DIFFICULTIES[k].xp} XP`; });
    return `<form data-form="task" ${t ? `data-id="${t.id}"` : ''} class="form">
      <label>العنوان<input name="title" maxlength="120" required value="${esc(v.title)}" autofocus></label>
      <label>الوصف (اختياري)<textarea name="desc" rows="2" maxlength="1000">${esc(v.desc)}</textarea></label>
      <label>الصعوبة<select name="difficulty" data-change="task-sync">${opt(diffs, v.difficulty)}</select></label>
      <p class="hint">تحدَّد الصعوبة بأربعة معايير: الوقت والجهد، التركيز، حجم النتيجة، أهمية المهمة للأهداف — والوقت وحده لا يكفي.</p>
      <label>النوع<select name="kind" data-change="task-sync"><option value="routine" ${v.kind === 'routine' ? 'selected' : ''}>روتينية — تخضع للحد اليومي 20 XP</option><option value="exceptional" ${v.kind === 'exceptional' ? 'selected' : ''}>استثنائية — خارج الحد (Epic / Legendary فقط)</option></select></label>
      <div class="row2"><label>التكرار<select name="recurrence" data-change="task-sync" ${t && st().completions.some((c) => c.taskId === t.id) ? 'disabled' : ''}>${opt(REC, v.recurrence)}</select></label>
      <label data-due>تاريخ الاستحقاق<input type="date" name="due" value="${esc(v.due || '')}"></label></div>
      <p class="form-error" role="alert" hidden></p>
      <div class="dlg-actions"><button type="submit" class="btn btn-gold">${t ? 'حفظ التعديلات' : 'إضافة المهمة'}</button><button type="button" class="btn btn-ghost" data-act="modal-close">إلغاء</button></div></form>`;
  }
  const st = () => store.state;
  LS.C['task-sync'] = function (el) {
    const f = el.closest('form'), diff = f.difficulty.value, ok = E.DIFFICULTIES && ['epic', 'legendary'].includes(diff);
    const kind = f.kind;
    [...kind.options].forEach((o) => { if (o.value === 'exceptional') o.disabled = !ok; });
    if (!ok && kind.value === 'exceptional') kind.value = 'routine';
    const once = f.recurrence.value === 'once';
    f.querySelector('[data-due]').hidden = !once;
  };
  LS.H['task-new'] = () => { LS.modal.open(LS.dialog('مهمة جديدة', taskForm(null))); LS.C['task-sync'](document.querySelector('#modal-root select[name=difficulty]')); };
  LS.H['task-edit'] = (el) => {
    const t = st().tasks.find((x) => x.id === el.dataset.id); if (!t) return;
    LS.modal.open(LS.dialog('تعديل المهمة', taskForm(t))); LS.C['task-sync'](document.querySelector('#modal-root select[name=difficulty]'));
  };
  LS.F.task = (f, d) => {
    const data = { title: d.title, desc: d.desc, difficulty: d.difficulty, kind: d.kind, due: d.due || null };
    if (f.recurrence && !f.recurrence.disabled) data.recurrence = d.recurrence;
    const id = f.dataset.id;
    if (id) return LS.run((s) => E.updateTask(s, id, data), 'تم حفظ المهمة');
    return LS.run((s) => E.addTask(s, data), 'أُضيفت المهمة');
  };
  LS.H['task-del'] = async (el) => {
    const t = st().tasks.find((x) => x.id === el.dataset.id); if (!t) return;
    const has = st().completions.some((c) => c.taskId === t.id);
    if (await LS.confirm({ title: 'حذف المهمة', danger: true, ok: has ? 'أرشفة' : 'حذف', body: `<p>«${esc(t.title)}»</p><p class="muted">${has ? 'لها إنجازات مسجَّلة، لذا ستُؤرشف وتبقى نقاطها في السجل.' : 'لا إنجازات لها، ستُحذف نهائياً.'}</p>` }))
      LS.run((s) => E.deleteTask(s, t.id), (r) => (r.archived ? 'أُرشفت المهمة' : 'حُذفت المهمة'));
  };
  LS.H.complete = (el) => {
    const date = el.dataset.date, id = el.dataset.id;
    LS.run((s) => E.completeTask(s, id, { date }), (r) => (r.notCounted > 0 ? (r.awarded ? `+${r.awarded} XP — لم تُحتسب ${r.notCounted} (الحد اليومي)` : `أُنجزت — بلغت الحد اليومي فلا XP روتينية إضافية`) : `+${r.awarded} XP`));
  };
  LS.H.revert = (el) => {
    const cid = el.dataset.cid;
    LS.modal.open(LS.dialog('تصحيح: إلغاء إنجاز', `<form data-form="revert" data-cid="${cid}" class="form"><p class="muted">لا يُحذف السجل؛ تُسجَّل معاملة تصحيح بقيمة معاكسة مع السبب، ويمكن إكمال المهمة من جديد.</p><label>سبب التصحيح<input name="reason" required minlength="3" autofocus placeholder="مثال: سجلتها بالخطأ"></label><p class="form-error" role="alert" hidden></p><div class="dlg-actions"><button class="btn btn-danger" type="submit">إلغاء الإنجاز</button><button type="button" class="btn btn-ghost" data-act="modal-close">رجوع</button></div></form>`));
  };
  LS.F.revert = (f, d) => LS.run((s) => E.revertCompletion(s, f.dataset.cid, d.reason), 'سُجّل التصحيح');
  LS.H['day-shift'] = (el) => {
    const cur = LS.ui.taskDate || today(), n = E.addDays(cur, +el.dataset.n);
    LS.ui.taskDate = n > today() ? today() : n; render();
  };
  LS.H['day-today'] = () => { LS.ui.taskDate = null; render(); };

  /* ---------- الأهداف والزعماء ---------- */
  function goalCard(g, st) {
    const t = today(), type = g.type, name = E.GOAL_TYPES[type], stt = E.goalStatus(g, t);
    const STATUS = { notstarted: ['لم يبدأ', 'dim'], inprogress: ['قيد التنفيذ', 'blue'], done: ['مكتمل', 'ok'], failed: ['لم يتحقق', 'warn'] };
    const lmap = new Map(st.completions.filter((c) => !c.reverted).map((c) => [c.taskId + '|' + c.occ, c]));
    let body = '';
    if (type === 'weekly') {
      const p = E.weeklyProgress(g), canTick = t >= g.start && t <= g.end;
      body = `<div class="wk-head">${LS.bar(p.pct, { mark: E.WEEKLY_THRESHOLD_PCT, label: 'تقدم التحدي' })}<p class="bar-cap"><span>${p.done} من ${p.total} · ${p.pct}%</span><span class="muted">العتبة 70% = ${p.needed} مهام</span></p></div>
        <ul class="wk-items">${g.items.map((i) => `<li><button type="button" class="check sm ${i.done ? 'on' : ''}" data-act="wk-toggle" data-g="${g.id}" data-i="${i.id}" data-v="${i.done ? 0 : 1}" ${!canTick || (i.done && g.status === 'done') ? 'disabled' : ''} aria-label="${i.done ? 'إلغاء' : 'إكمال'}: ${esc(i.title)}">${LS.icon('check')}</button><span class="${i.done ? 'strike' : ''}">${esc(i.title)}</span></li>`).join('')}</ul>
        ${t < g.start ? `<p class="muted small">القائمة مثبَّتة ولا تُعدَّل بعد بداية الأسبوع. يمكنك تعديلها الآن حتى ${LS.fmtDate(E.addDays(g.start, -1), { noYear: true })}.</p>` : ''}`;
    } else {
      const linked = (g.taskIds || []).map((id) => st.tasks.find((x) => x.id === id)).filter(Boolean);
      body = `<p class="crit"><b>معيار النجاح:</b> ${esc(g.criteria)}</p>${g.desc ? `<p class="muted">${esc(g.desc)}</p>` : ''}
        ${linked.length ? `<ul class="linked">${linked.map((x) => `<li>${LS.icon('tasks')} ${esc(x.title)}</li>`).join('')}</ul>` : ''}
        ${g.lateCreated ? `<p class="muted small">أُنشئ بعد بداية الفترة.</p>` : ''}
        ${g.edits.length ? `<details class="edits"><summary>سجل التعديلات (${g.edits.length})</summary><ul>${g.edits.map((e) => `<li>${LS.fmtDate(e.date)} — ${{ title: 'العنوان', desc: 'الوصف', criteria: 'المعيار' }[e.field]}: «${esc(e.from)}» ← «${esc(e.to)}» <span class="muted">(${esc(e.reason)})</span></li>`).join('')}</ul></details>` : ''}`;
    }
    const acts = [];
    if (type !== 'weekly' && stt === 'inprogress') acts.push(`<button type="button" class="btn btn-gold btn-sm" data-act="goal-done" data-id="${g.id}">${LS.icon('check')} تحقق بالكامل (+${E.BONUS_XP[type]})</button>`);
    if (stt !== 'done' && stt !== 'failed' && (type !== 'weekly' || t < g.start)) acts.push(`<button type="button" class="btn btn-ghost btn-sm" data-act="goal-edit" data-id="${g.id}">${LS.icon('edit')} تعديل</button>`);
    if (stt === 'notstarted') acts.push(`<button type="button" class="btn btn-ghost btn-sm" data-act="goal-del" data-id="${g.id}">${LS.icon('trash')} حذف</button>`);
    return `<article class="card goal ${stt}"><div class="goal-head"><div><h3>${esc(g.title)}</h3><p class="muted small">${LS.fmtDate(g.start, { noYear: true })} → ${LS.fmtDate(g.end)}</p></div>${LS.chip(STATUS[stt][0], STATUS[stt][1])}</div>${body}<div class="goal-foot"><span class="reward latin">${stt === 'done' ? '✓ ' : ''}+${E.BONUS_XP[type]} XP</span><span class="goal-acts">${acts.join('')}</span></div></article>`;
  }
  LS.views.goals = function (st) {
    const t = today(), cs = E.currentSeason(st);
    const sections = ['weekly', 'monthly', 'quarterly', 'annual'].map((type) => {
      const name = E.GOAL_TYPES[type];
      const all = st.goals.filter((g) => g.type === type).sort((a, b) => (a.start < b.start ? 1 : -1));
      const cur = all.filter((g) => g.end >= t), past = all.filter((g) => g.end < t);
      const rule = { weekly: 'يُثبَّت قبل بداية الأسبوع · 70% فأكثر من القائمة', monthly: 'هدف رئيسي بمعيار نجاح واضح · الإتمام الكامل فقط', quarterly: 'هدف كبير لثلاثة أشهر · الإتمام الكامل فقط', annual: 'أهم هدف في السنة · الإتمام الكامل فقط · لا تعديل رجعي' }[type];
      return `<section class="goal-sec" aria-labelledby="gs-${type}"><div class="sec-head"><div><h2 id="gs-${type}">${name.ar} <span class="latin sub">${name.en}</span></h2><p class="muted small">${E.BONUS_XP[type]} XP · ${rule}</p></div><button type="button" class="btn btn-sm" data-act="goal-new" data-type="${type}">${LS.icon('plus')} تحديد</button></div>
        ${cur.length ? cur.map((g) => goalCard(g, st)).join('') : `<p class="empty-note">لا ${name.ar} محدَّد حالياً.</p>`}
        ${past.length ? `<details class="past"><summary>السجل السابق (${past.length}) — مكتمل ${past.filter((g) => g.status === 'done').length}</summary>${past.slice(0, 20).map((g) => goalCard(g, st)).join('')}</details>` : ''}</section>`;
    }).join('');
    const ms = st.milestones.slice().sort((a, b) => (a.status === b.status ? (a.createdAt < b.createdAt ? 1 : -1) : a.status === 'pending' ? -1 : 1));
    return `<div class="page-head"><h1>الأهداف والزعماء <span class="latin sub">Goals & Bosses</span></h1></div>
      <p class="muted lead">مكافآت هذه الصفحة تُضاف <b>خارج</b> سقف 20 XP اليومي، ولا تُمنح مرتين لنفس الفترة.</p>
      ${sections}
      <section class="goal-sec" aria-labelledby="gs-ms"><div class="sec-head"><div><h2 id="gs-ms">المحطات <span class="latin sub">Milestones</span></h2><p class="muted small">10 إلى 100 XP · تُعتمد مسبقاً بمعيار واضح · مرة واحدة لكل إنجاز</p></div><button type="button" class="btn btn-sm" data-act="ms-new">${LS.icon('plus')} اعتماد محطة</button></div>
        ${ms.length ? `<div class="card"><ul class="ms-list">${ms.map((m) => `<li class="${m.status}"><div><b>${esc(m.title)}</b><span class="muted small">${esc(m.criteria)}</span></div><span class="latin gold-text">${m.xp} XP</span>${m.status === 'done' ? `<span class="chip ok">أُنجزت ${LS.fmtDate(m.doneAt, { noYear: true })}</span>` : `<span class="goal-acts"><button type="button" class="btn btn-gold btn-sm" data-act="ms-done" data-id="${m.id}" ${t > m.createdAt ? '' : 'disabled title="تُفعَّل بعد يوم الاعتماد"'}>إنجاز</button><button type="button" class="icon-btn" data-act="ms-del" data-id="${m.id}" aria-label="حذف ${esc(m.title)}">${LS.icon('trash')}</button></span>`}</li>`).join('')}</ul></div>` : `<p class="empty-note">لا محطات. مثال: «نشر أول مشروع» (10 XP) أو «اجتياز امتحان لغة رسمي» (50 XP).</p>`}</section>`;
  };
  function periodOptions(type, st) {
    const t = today(), out = [];
    if (type === 'weekly') {
      const cur = E.goalPeriod(st, 'weekly', t);
      for (let i = 1; i <= 2; i++) { const ref = E.addDays(cur.start, 7 * i); out.push([ref, `أسبوع ${LS.fmtDate(ref, { noYear: true })} → ${LS.fmtDate(E.addDays(ref, 6), { noYear: true })}`]); }
    } else if (type === 'monthly' || type === 'quarterly') {
      const cur = E.goalPeriod(st, type, t), nx = E.goalPeriod(st, type, E.addDays(cur.end, 1));
      out.push([t, `الحالي: ${LS.fmtDate(cur.start, { noYear: true })} → ${LS.fmtDate(cur.end)}`], [nx.start, `القادم: ${LS.fmtDate(nx.start, { noYear: true })} → ${LS.fmtDate(nx.end)}`]);
    }
    return out;
  }
  function taskPicker(st, sel) {
    const ts = st.tasks.filter((x) => !x.archived);
    if (!ts.length) return '';
    return `<fieldset class="pick"><legend>مهام مرتبطة (اختياري)</legend>${ts.map((x) => `<label class="cb"><input type="checkbox" name="task" value="${x.id}" ${sel && sel.includes(x.id) ? 'checked' : ''}> ${esc(x.title)}</label>`).join('')}</fieldset>`;
  }
  LS.H['goal-new'] = (el) => {
    const type = el.dataset.type, st = store.state, name = E.GOAL_TYPES[type];
    const opts = periodOptions(type, st);
    const period = opts.length ? `<label>الفترة<select name="refDate">${opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>` : `<p class="hint">يرتبط بالموسم الحالي: ${esc((E.currentSeason(st) || {}).name || '—')}</p>`;
    const body = type === 'weekly'
      ? `<label>عنوان (اختياري)<input name="title" maxlength="120" placeholder="تحدي الأسبوع"></label><label>قائمة مهام الأسبوع (مهمة في كل سطر)<textarea name="items" rows="6" required autofocus placeholder="حل 3 تمارين Java&#10;ساعتا ألمانية&#10;..."></textarea></label><p class="hint">تُثبَّت القائمة قبل بداية الأسبوع، وتُحسب النسبة منها. 70% فأكثر = 10 XP.</p>`
      : `<label>العنوان<input name="title" maxlength="120" required autofocus></label><label>الوصف (اختياري)<textarea name="desc" rows="2"></textarea></label><label>معيار النجاح (واضح وقابل للتحقق)<textarea name="criteria" rows="2" required></textarea></label>${taskPicker(st)}`;
    LS.modal.open(LS.dialog(name.ar + ' — تحديد', `<form data-form="goal" data-type="${type}" class="form">${period}${body}<p class="form-error" role="alert" hidden></p><div class="dlg-actions"><button class="btn btn-gold" type="submit">تثبيت</button><button type="button" class="btn btn-ghost" data-act="modal-close">إلغاء</button></div></form>`));
  };
  LS.F.goal = (f, d) => {
    const type = f.dataset.type, taskIds = [...f.querySelectorAll('input[name=task]:checked')].map((x) => x.value);
    const data = { type, title: d.title, desc: d.desc, criteria: d.criteria, refDate: d.refDate, taskIds };
    if (type === 'weekly') { data.items = String(d.items || '').split('\n'); if (!String(d.title || '').trim() && d.refDate) data.title = 'تحدي أسبوع ' + LS.fmtDate(d.refDate, { noYear: true }); }
    LS.run((s) => E.createGoal(s, data), 'تم تثبيت الهدف');
  };
  LS.H['goal-edit'] = (el) => {
    const st = store.state, g = st.goals.find((x) => x.id === el.dataset.id); if (!g) return;
    const started = today() >= g.start;
    const fields = g.type === 'weekly'
      ? `<label>العنوان<input name="title" required value="${esc(g.title)}"></label><label>القائمة (سطر لكل مهمة)<textarea name="items" rows="6" required>${esc(g.items.map((i) => i.title).join('\n'))}</textarea></label>`
      : `<label>العنوان<input name="title" required value="${esc(g.title)}"></label><label>الوصف<textarea name="desc" rows="2">${esc(g.desc)}</textarea></label><label>معيار النجاح<textarea name="criteria" rows="2" required>${esc(g.criteria)}</textarea></label>${started ? `<label>سبب التعديل (إلزامي بعد بداية الفترة)<input name="note" required minlength="3"></label><p class="hint">يُوثَّق التعديل في سجل الهدف. لا يُسمح بالتعديل بعد انتهاء الفترة.</p>` : ''}${taskPicker(st, g.taskIds)}`;
    LS.modal.open(LS.dialog('تعديل الهدف', `<form data-form="goal-edit" data-id="${g.id}" class="form">${fields}<p class="form-error" role="alert" hidden></p><div class="dlg-actions"><button class="btn btn-gold" type="submit">حفظ</button><button type="button" class="btn btn-ghost" data-act="modal-close">إلغاء</button></div></form>`));
  };
  LS.F['goal-edit'] = (f, d) => {
    const g = store.state.goals.find((x) => x.id === f.dataset.id);
    const patch = { title: d.title, note: d.note };
    if (g.type === 'weekly') patch.items = String(d.items || '').split('\n'); else { patch.desc = d.desc; patch.criteria = d.criteria; patch.taskIds = [...f.querySelectorAll('input[name=task]:checked')].map((x) => x.value); }
    LS.run((s) => E.updateGoal(s, g.id, patch), 'تم حفظ الهدف');
  };
  LS.H['goal-done'] = async (el) => {
    const g = store.state.goals.find((x) => x.id === el.dataset.id);
    if (await LS.confirm({ title: 'تأكيد تحقق الهدف', ok: 'تحقق بالكامل', body: `<p><b>${esc(g.title)}</b></p><p>معيار النجاح: ${esc(g.criteria)}</p><p class="muted">لا تُمنح المكافأة إلا عند تحقق المعيار بالكامل، ولا يمكن التراجع.</p>` }))
      LS.run((s) => E.completeGoal(s, g.id), (r) => `+${r.entry.amount} XP — ${E.GOAL_TYPES[g.type].ar}`);
  };
  LS.H['goal-del'] = async (el) => { if (await LS.confirm({ title: 'حذف الهدف', danger: true, ok: 'حذف', body: '<p>الهدف لم يبدأ بعد، يمكن حذفه.</p>' })) LS.run((s) => E.deleteGoal(s, el.dataset.id), 'حُذف الهدف'); };
  LS.H['wk-toggle'] = (el) => LS.run((s) => E.toggleWeeklyItem(s, el.dataset.g, el.dataset.i, el.dataset.v === '1'), (r) => (r.rewarded ? 'تحقق التحدي الأسبوعي! +10 XP' : 'تم'));
  LS.H['ms-new'] = () => LS.modal.open(LS.dialog('اعتماد محطة', `<form data-form="ms" class="form"><label>الإنجاز<input name="title" required autofocus></label><label>معيار التحقق<input name="criteria" required></label><label>المكافأة (10–100 XP)<input type="number" name="xp" min="10" max="100" step="1" value="20" required></label><p class="hint">اقتراحات الوثيقة: أول مشروع 10 · أول دخل 20 · دورة احترافية 20 · شهادة معتمدة 30 · امتحان لغة رسمي 50 · استثنائي حتى 100. تُعتمد اليوم وتُنجَز من الغد.</p><p class="form-error" role="alert" hidden></p><div class="dlg-actions"><button class="btn btn-gold" type="submit">اعتماد</button><button type="button" class="btn btn-ghost" data-act="modal-close">إلغاء</button></div></form>`));
  LS.F.ms = (f, d) => LS.run((s) => E.addMilestone(s, { title: d.title, criteria: d.criteria, xp: Number(d.xp) }), 'اعتُمدت المحطة');
  LS.H['ms-done'] = async (el) => { const m = store.state.milestones.find((x) => x.id === el.dataset.id); if (await LS.confirm({ title: 'تأكيد المحطة', ok: 'أنجزتها', body: `<p><b>${esc(m.title)}</b></p><p>المعيار: ${esc(m.criteria)}</p>` })) LS.run((s) => E.completeMilestone(s, m.id), (r) => `+${r.entry.amount} XP`); };
  LS.H['ms-del'] = async (el) => { if (await LS.confirm({ title: 'حذف المحطة', danger: true, ok: 'حذف', body: '<p>لم تُنجَز بعد.</p>' })) LS.run((s) => E.deleteMilestone(s, el.dataset.id), 'حُذفت المحطة'); };

  /* ---------- عام ---------- */
  LS.H['modal-close'] = () => LS.modal.close();
  LS.H['confirm-yes'] = () => { const r = LS._confirm; LS._confirm = null; LS.modal.close(true); if (r) r(true); };
  LS.H['confirm-no'] = () => LS.modal.close();
  LS.H['fx-close'] = () => LS.fx.close();
  LS.H['dismiss-recovered'] = () => { store.recovered = null; render(); };
  LS.H.more = () => {
    const r = route();
    LS.modal.open(LS.dialog('المزيد', `<nav class="more-list">${ROUTES.filter((x) => !x[4]).map(([id, ar, en, ic]) => `<a class="nav-link ${r === id ? 'on' : ''}" href="#/${id}" data-act="modal-close">${LS.icon(ic)}<span class="nav-ar">${ar}</span><span class="nav-en latin">${en}</span></a>`).join('')}</nav>`), { cls: 'sheet' });
  };

  document.addEventListener('click', (e) => {
    const ov = e.target.classList && e.target.classList.contains('overlay');
    if (ov) { LS.modal.close(); return; }
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const h = LS.H[el.dataset.act];
    if (h) { e.preventDefault(); h(el, e); }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-form]'); if (!f) return;
    e.preventDefault();
    const h = LS.F[f.dataset.form]; if (h) h(f, Object.fromEntries(new FormData(f)));
  });
  document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el && LS.C[el.dataset.change]) LS.C[el.dataset.change](el, e); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (LS.modal.isOpen()) LS.modal.close(); else if (LS.fx.busy) LS.fx.close(); }
    if (e.key === 'Tab' && LS.modal.isOpen()) {
      const f = [...document.querySelectorAll('#modal-root button:not([disabled]),#modal-root input:not([disabled]),#modal-root select:not([disabled]),#modal-root textarea:not([disabled]),#modal-root a[href]')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('hashchange', () => { if (LS.modal.isOpen()) LS.modal.close(true); render(); });

  /* تغيّر اليوم/الموسم: فحص دوري وعند العودة للتبويب */
  let lastDay = null;
  async function tick() {
    const d = today();
    if (d !== lastDay) {
      lastDay = d;
      if (LS.ui.taskDate && LS.ui.taskDate > d) LS.ui.taskDate = null;
      const ev = await store.tick();
      render(); if (ev.length) LS.fx.celebrate(ev);
    }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  setInterval(tick, 60000);

  /* ---------- الإقلاع ---------- */
  LS.boot = async function () {
    try {
      await store.init();
    } catch (e) {
      console.error(e);
      document.getElementById('view').innerHTML = `<div class="card"><h1>تعذّر فتح التخزين المحلي</h1><p>${esc(e.message)}</p><p class="muted">قد يكون المتصفح في وضع التصفح الخاص أو التخزين معطَّلاً.</p></div>`;
      return;
    }
    lastDay = today();
    if (!location.hash) location.hash = '#/dashboard';
    render();
    const ev = store.pendingEvents; if (ev && ev.length) LS.fx.celebrate(ev);
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
    }
    document.documentElement.classList.add('ready');
  };
})();
