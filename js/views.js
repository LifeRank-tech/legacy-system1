/* الصفحات: الإنجازات، الملف والمستويات، الإرث، الإحصائيات، الإعدادات والنسخ الاحتياطي */
(function () {
  'use strict';
  const LS = window.LS, E = LS.E, esc = LS.esc, fmt = LS.fmt, store = LS.store, today = LS.today;
  const KIND = { task: 'مهمة', weekly: 'تحدي أسبوعي', monthly: 'زعيم الشهر', quarterly: 'زعيم الفصل', annual: 'الزعيم السنوي', milestone: 'محطة', achievement: 'إنجاز', correction: 'تصحيح' };

  /* ---------- الإنجازات ---------- */
  LS.views.achievements = function (st) {
    const cat = E.achievementCatalog(st), order = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
    const un = cat.filter((a) => a.unlocked).length;
    const card = (a) => `<article class="ach rar-${a.rarity} ${a.unlocked ? 'on' : 'locked'}"><div class="ach-ico">${LS.icon(a.unlocked ? 'achievements' : 'lock')}</div>
      <div class="ach-main"><h3 class="latin">${esc(a.name)}</h3><p class="ach-ar">${esc(a.ar && a.ar !== a.name ? a.ar : '')}</p><p class="muted small">${esc(a.desc)}</p>
      ${a.unlocked ? `<p class="small ok-text">فُتح ${LS.fmtDate(a.unlockedAt)} — ${esc(a.reason)}</p>` : (a.progress ? `${LS.bar((a.progress.cur / a.progress.max) * 100, { label: 'تقدم ' + a.name })}<p class="muted small latin">${fmt(a.progress.cur)} / ${fmt(a.progress.max)}</p>` : '')}
      ${!a.unlocked && a.mode === 'manual' ? `<button type="button" class="btn btn-sm" data-act="ach-unlock" data-id="${a.id}">تأكيد تحقق الشرط</button>` : ''}</div>
      <div class="ach-xp latin">+${a.xp}<small>XP</small></div></article>`;
    return `<div class="page-head"><h1>الإنجازات <span class="latin sub">Achievements</span></h1><button type="button" class="btn btn-sm" data-act="ach-new">${LS.icon('plus')} إنجاز مخصص</button></div>
      <p class="muted lead">فُتح ${un} من ${cat.length}. لا يُفتح إنجاز قبل تحقق شرطه، ولا يُمنح مرتين. مكافأته تُضاف إلى Season XP و Lifetime XP معاً.</p>
      ${order.map((r) => { const l = cat.filter((a) => a.rarity === r); return l.length ? `<section class="ach-sec"><h2>${E.RARITIES[r].ar} <span class="latin sub">${E.RARITIES[r].en} · ${E.RARITIES[r].xp} XP</span></h2><div class="ach-grid">${l.map(card).join('')}</div></section>` : ''; }).join('')}
      <p class="muted small foot-note">الإنجازات التلقائية تُفتح من سجل نشاطك. المتخصصة (والمخصصة) تُفتح بتأكيدك مع سبب يُسجَّل. ندرة الإنجازات المتخصصة اقتراح من التطبيق (الوثيقة لا تحددها).</p>`;
  };
  LS.H['ach-unlock'] = (el) => {
    const a = E.achievementCatalog(store.state).find((x) => x.id === el.dataset.id);
    LS.modal.open(LS.dialog('تأكيد: ' + esc(a.name), `<form data-form="ach-unlock" data-id="${a.id}" class="form"><p>الشرط: ${esc(a.desc)}</p><p class="muted small">المكافأة +${a.xp} XP.</p><label>سبب الاستحقاق (يُسجَّل)<input name="reason" required minlength="3" autofocus></label><p class="form-error" role="alert" hidden></p><div class="dlg-actions"><button class="btn btn-gold" type="submit">فتح الإنجاز</button><button type="button" class="btn btn-ghost" data-act="modal-close">إلغاء</button></div></form>`));
  };
  LS.F['ach-unlock'] = (f, d) => LS.run((s) => E.unlockManualAchievement(s, f.dataset.id, d.reason), 'فُتح الإنجاز');
  LS.H['ach-new'] = () => LS.modal.open(LS.dialog('إنجاز مخصص', `<form data-form="ach-new" class="form"><label>الاسم<input name="name" required autofocus></label><label>شرط الفتح<input name="desc" required></label><label>الندرة<select name="rarity">${Object.entries(E.RARITIES).map(([k, v]) => `<option value="${k}">${v.ar} — ${v.xp} XP</option>`).join('')}</select></label><p class="form-error" role="alert" hidden></p><div class="dlg-actions"><button class="btn btn-gold" type="submit">إضافة</button><button type="button" class="btn btn-ghost" data-act="modal-close">إلغاء</button></div></form>`));
  LS.F['ach-new'] = (f, d) => LS.run((s) => E.addCustomAchievement(s, d), 'أُضيف الإنجاز');

  /* ---------- الملف الشخصي والمستويات ---------- */
  LS.views.profile = function (st) {
    const s = E.summary(st, today()), lv = s.level, ri = s.rank;
    const seasons = st.seasons.slice().sort((a, b) => (a.start < b.start ? 1 : -1)).filter((x) => x.closed || x.id === st.currentSeasonId);
    const rows = seasons.map((x) => {
      const xp = x.closed ? x.snapshot.seasonXP : E.seasonXP(st, x.id), r = E.rankInfo(xp).rank;
      return `<tr><td>${esc(x.name)}${x.type === 'prologue' ? ' <span class="muted small">(تجريبي)</span>' : ''}</td><td class="latin" style="color:${LS.RANK_COLOR[r.id]}">${r.name}</td><td class="latin">${fmt(xp)}</td><td>${x.closed ? 'مغلق' : 'جارٍ'}</td></tr>`;
    }).join('');
    const titles = E.LEVEL_TITLES.map(([min, name], i) => { const nx = E.LEVEL_TITLES[i + 1]; return `<li class="${lv.level >= min && (!nx || lv.level < nx[0]) ? 'on' : lv.level >= min ? 'past' : ''}"><span class="latin">${name}</span><span class="muted small">${min}${nx ? '–' + (nx[0] - 1) : '+'}</span></li>`; }).join('');
    const unl = st.achievements.unlocked.slice().reverse().map((u) => { const d = E.achievementDef(st, u.id); return d ? `<li><span class="chip rar-${d.rarity}">${esc(d.name)}</span><span class="muted small">${LS.fmtDate(u.date)}</span></li>` : ''; }).join('');
    const owned = st.tokens.owned.map((id) => E.SHOP.find((x) => x.id === id)).filter(Boolean);
    return `<div class="page-head"><h1>الملف والمستويات <span class="latin sub">Profile & Levels</span></h1></div>
    <section class="card prof-top"><div class="avatar big ${st.tokens.equipped.frame ? 'framed' : ''}" aria-hidden="true">${esc(st.player.icon)}</div><div><h2>${esc(st.player.name)}</h2>
      <p class="latin gold-text lvl-line">Level ${lv.level} — ${lv.title}</p><p class="muted">مع رتبة <b class="latin" style="color:${LS.RANK_COLOR[ri.rank.id]}">${ri.rank.name}</b> في ${esc(s.season ? s.season.name : '—')}</p></div></section>
    <section class="two-col"><article class="card"><h2 class="card-title">التقدم الدائم</h2><div class="stat-row big"><div><b class="latin">${fmt(s.lifetimeXP)}</b><small>Lifetime XP</small></div><div><b class="latin">${lv.level}</b><small>المستوى</small></div></div>
      ${LS.bar(lv.pct, { cls: 'blue', label: 'التقدم للمستوى التالي' })}<p class="bar-cap"><span>${fmt(lv.into)} / ${fmt(lv.cost)} XP</span><span class="muted">يتبقى ${fmt(lv.remaining)}</span></p>
      <p class="muted small formula">تكلفة المستوى L→L+1 = 100 + 25×(L−1) · المجموع للوصول إلى L = 100(L−1) + 25(L−1)(L−2)/2</p></article>
      <article class="card"><h2 class="card-title">ألقاب المستوى</h2><ul class="title-ladder">${titles}</ul></article></section>
    <section class="card"><h2 class="card-title">سجل الرتب السنوية</h2><div class="table-wrap"><table><thead><tr><th>الموسم</th><th>الرتبة</th><th>Season XP</th><th>الحالة</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="muted">لا مواسم بعد.</td></tr>'}</tbody></table></div></section>
    <section class="two-col"><article class="card"><h2 class="card-title">الإنجازات المفتوحة (${st.achievements.unlocked.length})</h2>${unl ? `<ul class="plain-list">${unl}</ul>` : '<p class="empty-note">لم تفتح إنجازاً بعد.</p>'}</article>
      <article class="card"><h2 class="card-title">الأوسمة والألقاب</h2>${owned.length ? `<ul class="plain-list">${owned.map((o) => `<li><span class="chip gold">${esc(o.ar)}</span></li>`).join('')}</ul>` : '<p class="empty-note">اكسب Legacy Tokens بإغلاق المواسم ثم افتح مكافآت في «الإرث».</p>'}</article></section>`;
  };

  /* ---------- الإرث ---------- */
  LS.views.legacy = function (st) {
    const bal = E.tokenBalance(st), eq = st.tokens.equipped;
    const shop = E.SHOP.map((it) => {
      const own = st.tokens.owned.includes(it.id), can = bal >= it.cost, equipped = Object.values(eq).includes(it.id);
      return `<li class="shop-item ${own ? 'owned' : ''}"><div><b>${esc(it.ar)}</b><span class="muted small">${{ title: 'لقب', badge: 'وسام', frame: 'إطار', emblem: 'شعار' }[it.kind]}</span></div><span class="latin gold-text cost">${it.cost} ◆</span>
        ${own ? (it.kind === 'badge' ? '<span class="chip ok">مملوك</span>' : `<button type="button" class="btn btn-sm ${equipped ? '' : 'btn-ghost'}" data-act="equip" data-id="${it.id}">${equipped ? 'مُفعَّل ✓' : 'تفعيل'}</button>`) : `<button type="button" class="btn btn-gold btn-sm" data-act="buy" data-id="${it.id}" ${can ? '' : 'disabled'}>${can ? 'شراء' : `ينقصك ${it.cost - bal}`}</button>`}</li>`;
    }).join('');
    const tl = st.tokens.ledger.slice().reverse().map((t) => `<tr><td>${LS.fmtDate(t.date)}</td><td>${esc(t.reason)}</td><td class="latin ${t.amount > 0 ? 'ok-text' : 'neg-text'}">${t.amount > 0 ? '+' : ''}${t.amount}</td></tr>`).join('');
    const arch = st.seasons.filter((x) => x.closed).sort((a, b) => (a.start < b.start ? 1 : -1)).map((x) => {
      const sn = x.snapshot, r = E.RANKS.find((k) => k.id === sn.rankId), gd = sn.goals.filter((g) => g.status === 'done').length;
      return `<details class="arch card"><summary><span class="arch-name">${esc(x.name)}</span><span class="latin" style="color:${LS.RANK_COLOR[r.id]}">${r.name}</span><span class="latin muted">${fmt(sn.seasonXP)} XP</span><span class="chip dim">${sn.tokens} ◆</span></summary>
        <div class="arch-body"><p class="muted small">${LS.fmtDate(x.start)} → ${LS.fmtDate(x.end)}${sn.auto ? ' · أُغلق تلقائياً' : ' · أُغلق يدوياً'}${x.originalEnd && x.originalEnd !== x.end ? ` (النهاية الأصلية ${LS.fmtDate(x.originalEnd)})` : ''}</p>
        <div class="stat-row"><div><b>${sn.tasksCompleted}</b><small>مهمة</small></div><div><b>${gd}/${sn.goals.length}</b><small>أهداف مكتملة</small></div><div><b>${sn.achievements.length}</b><small>إنجازات</small></div><div><b>${sn.milestones.length}</b><small>محطات</small></div></div>
        <p class="small muted">XP حسب المصدر: ${Object.entries(sn.xpByKind).map(([k, v]) => `${KIND[k] || k} ${fmt(v)}`).join(' · ')}</p>
        ${sn.achievements.length ? `<p class="small">${sn.achievements.map((a) => { const d = E.achievementDef(st, a.id); return d ? LS.chip(d.name, 'rar-' + d.rarity) : ''; }).join(' ')}</p>` : ''}</div></details>`;
    }).join('');
    return `<div class="page-head"><h1>الإرث <span class="latin sub">Legacy</span></h1></div>
    <section class="card token-hero"><div class="token-bal"><span class="latin">${bal}</span><small>Legacy Tokens</small></div><p class="muted">تُكسب عند إغلاق الموسم حسب رتبته النهائية (Bronze 1 … Legendary 12). الرموز تفتح امتيازات رمزية فقط — لا XP ولا رتبة ولا مستوى.</p></section>
    <section class="two-col"><article class="card"><h2 class="card-title">متجر الرموز</h2><ul class="shop">${shop}</ul></article>
      <article class="card"><h2 class="card-title">سجل الرموز</h2>${tl ? `<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>السبب</th><th>الرموز</th></tr></thead><tbody>${tl}</tbody></table></div>` : '<p class="empty-note">لم تكسب رموزاً بعد. أول رموزك عند إغلاق موسم رسمي.</p>'}</article></section>
    <section><h2 class="sec-title">أرشيف المواسم</h2>${arch || '<p class="empty-note">لا مواسم مغلقة بعد. عند إغلاق موسم تُحفظ لقطته النهائية هنا إلى الأبد.</p>'}</section>`;
  };
  LS.H.buy = async (el) => { const it = E.SHOP.find((x) => x.id === el.dataset.id); if (await LS.confirm({ title: 'شراء', ok: 'شراء', body: `<p>${esc(it.ar)} مقابل <b>${it.cost}</b> رموز؟</p>` })) LS.run((s) => E.buyItem(s, it.id), 'تم الشراء'); };
  LS.H.equip = (el) => LS.run((s) => E.equipItem(s, el.dataset.id), 'تم');

  /* ---------- الإحصائيات ---------- */
  LS.views.stats = function (st) {
    const t = today(), ui = LS.ui, cs = E.currentSeason(st);
    const days = [], wk = [], mo = [];
    const byDay = new Map(E.xpBuckets(st, { unit: 'day' }).map((b) => [b.key, b.xp]));
    for (let i = 29; i >= 0; i--) { const d = E.addDays(t, -i); days.push({ label: LS.fmtDate(d, { noYear: true }), tick: d.slice(8), value: byDay.get(d) || 0 }); }
    const wkB = new Map(E.xpBuckets(st, { unit: 'week' }).map((b) => [b.key, b.xp]));
    let w = E.weekStartOf(t, st.settings.weekStart); for (let i = 11; i >= 0; i--) { const k = E.addDays(w, -7 * i); wk.push({ label: 'أسبوع ' + LS.fmtDate(k, { noYear: true }), tick: k.slice(5), value: wkB.get(k) || 0 }); }
    const moB = new Map(E.xpBuckets(st, { unit: 'month' }).map((b) => [b.key, b.xp]));
    let y = +t.slice(0, 4), m = +t.slice(5, 7);
    const mk = []; for (let i = 0; i < 12; i++) { mk.unshift(y + '-' + String(m).padStart(2, '0')); m--; if (!m) { m = 12; y--; } }
    mk.forEach((k) => mo.push({ label: LS.MONTHS[+k.slice(5) - 1] + ' ' + k.slice(0, 4), tick: LS.MONTHS[+k.slice(5) - 1].slice(0, 3), value: moB.get(k) || 0 }));
    const cum = E.cumulative(st, { unit: 'month' }), seasonCum = cs ? (() => { let tot = 0; return E.xpBuckets(st, { unit: 'month', seasonId: cs.id }).map((b) => ({ label: b.key, tick: b.key.slice(5), value: (tot += b.xp) })); })() : [];
    const dd = E.difficultyDistribution(st), ddMax = Math.max(1, ...Object.values(dd));
    const cr = E.challengeRates(st, t);
    const done = st.completions.filter((c) => !c.reverted), inSeason = cs ? done.filter((c) => c.seasonId === cs.id).length : 0;
    const closed = st.seasons.filter((x) => x.closed || x.id === st.currentSeasonId).sort((a, b) => (a.start < b.start ? -1 : 1));
    const cmp = closed.map((x) => ({ label: x.name, tick: x.name.replace('Season ', 'S'), value: x.closed ? x.snapshot.seasonXP : E.seasonXP(st, x.id) }));
    let led = st.ledger.slice().reverse();
    if (ui.ledgerSeason !== 'all') led = led.filter((e) => e.seasonId === ui.ledgerSeason);
    if (ui.ledgerKind !== 'all') led = led.filter((e) => e.kind === ui.ledgerKind);
    const shown = led.slice(0, ui.ledgerLimit);
    const sName = (id) => (st.seasons.find((x) => x.id === id) || {}).name || '—';
    return `<div class="page-head"><h1>الإحصائيات <span class="latin sub">Statistics</span></h1></div>
    <section class="stat-tiles"><div class="card tile"><b class="latin">${fmt(E.lifetimeXP(st))}</b><small>Lifetime XP</small></div><div class="card tile"><b class="latin">${fmt(cs ? E.seasonXP(st, cs.id) : 0)}</b><small>Season XP</small></div><div class="card tile"><b>${fmt(done.length)}</b><small>مهمة مكتملة (الكل)</small></div><div class="card tile"><b>${fmt(inSeason)}</b><small>في الموسم الحالي</small></div></section>
    <section class="two-col"><article class="card"><h2 class="card-title">XP يومياً <span class="sub">آخر 30 يوماً</span></h2>${LS.charts.bars(days, { label: 'XP يومياً' })}</article>
      <article class="card"><h2 class="card-title">XP أسبوعياً <span class="sub">آخر 12 أسبوعاً</span></h2>${LS.charts.bars(wk, { label: 'XP أسبوعياً' })}</article></section>
    <section class="two-col"><article class="card"><h2 class="card-title">XP شهرياً <span class="sub">آخر 12 شهراً</span></h2>${LS.charts.bars(mo, { label: 'XP شهرياً', cls: 'blue' })}</article>
      <article class="card"><h2 class="card-title">تطور Lifetime XP</h2>${LS.charts.line(cum.map((c) => ({ label: c.key, tick: c.key.slice(2), value: c.total })), { label: 'Lifetime XP' })}</article></section>
    <section class="two-col"><article class="card"><h2 class="card-title">تطور Season XP${cs ? ' — ' + esc(cs.name) : ''}</h2>${LS.charts.line(seasonCum, { label: 'Season XP' })}</article>
      <article class="card"><h2 class="card-title">مقارنة المواسم والرتبة النهائية</h2>${cmp.length ? LS.charts.bars(cmp, { label: 'مقارنة المواسم' }) : '<p class="empty-note">لا مواسم.</p>'}<ul class="plain-list small">${closed.map((x) => { const xp = x.closed ? x.snapshot.seasonXP : E.seasonXP(st, x.id), r = E.rankInfo(xp).rank; return `<li><span>${esc(x.name)}</span><span class="latin" style="color:${LS.RANK_COLOR[r.id]}">${r.name}${x.closed ? '' : ' (حالياً)'}</span><span class="latin muted">${fmt(xp)}</span></li>`; }).join('')}</ul></article></section>
    <section class="two-col"><article class="card"><h2 class="card-title">توزيع الصعوبات</h2><ul class="dist">${E.DIFF_ORDER.map((k) => `<li><span>${E.DIFFICULTIES[k].ar}</span>${LS.bar((dd[k] / ddMax) * 100, { cls: 'diff-' + k, label: E.DIFFICULTIES[k].ar })}<b class="latin">${dd[k]}</b></li>`).join('')}</ul></article>
      <article class="card"><h2 class="card-title">نسب إنجاز التحديات</h2><ul class="dist">${Object.keys(E.GOAL_TYPES).map((k) => { const c = cr[k], p = c.total ? (c.done / c.total) * 100 : 0; return `<li><span>${E.GOAL_TYPES[k].ar}</span>${LS.bar(p, { cls: 'blue', label: E.GOAL_TYPES[k].ar })}<b class="latin">${c.done}/${c.total}${c.total ? ' · ' + Math.round(p) + '%' : ''}</b></li>`; }).join('')}</ul></article></section>
    <section class="card"><h2 class="card-title">سجل XP <span class="latin sub">XP Ledger</span></h2>
      <div class="filters"><label>الموسم<select data-change="ledger-filter" name="s"><option value="all">الكل</option>${st.seasons.map((x) => `<option value="${x.id}" ${ui.ledgerSeason === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><label>النوع<select data-change="ledger-filter" name="k"><option value="all">الكل</option>${Object.entries(KIND).map(([k, v]) => `<option value="${k}" ${ui.ledgerKind === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><span class="muted small">${led.length} معاملة · المجموع <b class="latin">${fmt(led.reduce((a, e) => a + e.amount, 0))}</b></span></div>
      <div class="table-wrap"><table class="ledger"><thead><tr><th>التاريخ</th><th>المصدر</th><th>النوع</th><th>الموسم</th><th>XP</th></tr></thead><tbody>${shown.map((e) => `<tr class="${e.kind === 'correction' ? 'corr' : ''}"><td>${e.date}</td><td>${esc(e.label)}${e.note ? `<br><span class="muted small">السبب: ${esc(e.note)}</span>` : ''}${e.kind === 'task' && e.potential > e.amount ? `<br><span class="muted small">لم تُحتسب ${e.potential - e.amount} بسبب الحد اليومي</span>` : ''}</td><td>${KIND[e.kind] || e.kind}${e.kind === 'task' && !e.routine ? ' (استثنائية)' : ''}</td><td>${esc(sName(e.seasonId))}</td><td class="latin ${e.amount < 0 ? 'neg-text' : ''}">${e.amount > 0 ? '+' : ''}${e.amount}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">لا معاملات.</td></tr>'}</tbody></table></div>
      ${led.length > shown.length ? `<button type="button" class="btn btn-ghost" data-act="ledger-more">عرض المزيد (${led.length - shown.length})</button>` : ''}
      <div class="card-foot"><button type="button" class="btn btn-ghost btn-sm" data-act="ledger-csv">${LS.icon('download')} تصدير السجل CSV</button><button type="button" class="btn btn-ghost btn-sm" data-act="correct-new">تصحيح يدوي (خصم)</button></div></section>`;
  };
  LS.C['ledger-filter'] = (el) => { if (el.name === 's') LS.ui.ledgerSeason = el.value; else LS.ui.ledgerKind = el.value; LS.ui.ledgerLimit = 40; LS.render(); };
  LS.H['ledger-more'] = () => { LS.ui.ledgerLimit += 60; LS.render(); };
  function download(name, text, type) {
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  LS.H['ledger-csv'] = () => {
    const st = store.state, q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rows = [['date', 'season', 'kind', 'label', 'xp', 'potential', 'note'].join(',')].concat(st.ledger.map((e) => [e.date, (st.seasons.find((s) => s.id === e.seasonId) || {}).name, e.kind, e.label, e.amount, e.potential == null ? '' : e.potential, e.note || ''].map(q).join(',')));
    download('legacy-xp-ledger-' + today() + '.csv', '﻿' + rows.join('\n'), 'text/csv;charset=utf-8');
  };
  LS.H['correct-new'] = () => LS.modal.open(LS.dialog('تصحيح يدوي', `<form data-form="correct" class="form"><p class="muted">لتصحيح احتساب زائد فقط (خصم). تُسجَّل معاملة موثّقة؛ لا ترقية يدوية بالزيادة.</p><label>القيمة (سالبة)<input type="number" name="amount" max="-1" step="1" value="-5" required></label><label>السبب<input name="reason" required minlength="3" autofocus></label><p class="form-error" role="alert" hidden></p><div class="dlg-actions"><button class="btn btn-danger" type="submit">تسجيل التصحيح</button><button type="button" class="btn btn-ghost" data-act="modal-close">إلغاء</button></div></form>`));
  LS.F.correct = (f, d) => LS.run((s) => E.addCorrection(s, { amount: Number(d.amount), reason: d.reason }), 'سُجّل التصحيح');

  /* ---------- الإعدادات والنسخ الاحتياطي ---------- */
  const ICONS_SET = ['⚔', '🛡', '👑', '🐉', '🦅', '🔥', '⭐', '🏹', '🧙', '🗡'];
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; if (LS.render && location.hash.includes('settings')) LS.render(); });
  window.addEventListener('appinstalled', () => { deferredInstall = null; LS.toast('تم تثبيت التطبيق'); });

  LS.views.settings = function (st) {
    const t = today(), demo = store.isDemo(), last = store.meta.lastBackupAt;
    const seasons = st.seasons.slice().sort((a, b) => (a.start < b.start ? -1 : 1)).map((x) => {
      const status = E.seasonStatus(st, x), lab = { closed: ['مغلق', 'dim'], active: ['الحالي', 'ok'], upcoming: ['قادم', 'blue'] }[status];
      return `<li class="season-row"><div><b>${esc(x.name)}</b> ${x.type === 'prologue' ? LS.chip('Prologue', 'dim') : ''}<span class="muted small">${x.start} → ${x.end}</span></div>${LS.chip(lab[0], lab[1])}<span class="goal-acts">${status !== 'closed' ? `<button type="button" class="icon-btn" data-act="season-edit" data-id="${x.id}" aria-label="تعديل ${esc(x.name)}">${LS.icon('edit')}</button>` : ''}${status === 'upcoming' ? `<button type="button" class="icon-btn" data-act="season-del" data-id="${x.id}" aria-label="حذف ${esc(x.name)}">${LS.icon('trash')}</button>` : ''}</span></li>`;
    }).join('');
    const wd = LS.DAYS.map((d, i) => `<option value="${i}" ${st.settings.weekStart === i ? 'selected' : ''}>${d}</option>`).join('');
    return `<div class="page-head"><h1>الإعدادات والنسخ <span class="latin sub">Settings & Backup</span></h1></div>
    <section class="card"><h2 class="card-title">اللاعب</h2><form data-form="player" class="form inline"><label>الاسم<input name="name" maxlength="40" required value="${esc(st.player.name)}"></label><fieldset class="icon-pick"><legend>الرمز</legend>${ICONS_SET.map((i) => `<label class="ic"><input type="radio" name="icon" value="${i}" ${st.player.icon === i ? 'checked' : ''}><span>${i}</span></label>`).join('')}</fieldset><p class="form-error" role="alert" hidden></p><button class="btn btn-gold" type="submit">حفظ</button></form></section>
    <section class="card"><h2 class="card-title">النسخ الاحتياطي</h2><div class="warn-box">بياناتك محفوظة داخل هذا المتصفح فقط. <b>حذف بيانات الموقع أو المتصفح قد يمسحها نهائياً.</b> صدِّر نسخة JSON بانتظام واحفظها خارج الجهاز (مثلاً في Google Drive أو أرسلها لنفسك).</div>
      <p class="muted">آخر نسخة: ${last ? LS.fmtDate(last) + ` (قبل ${E.diffDays(last, t)} يوماً)` : 'لم تُنشأ بعد'}${demo ? ' — <b>أنت في الوضع التجريبي: النسخة تخص البيانات التجريبية</b>' : ''}</p>
      <div class="btn-row"><button type="button" class="btn btn-gold" data-act="export">${LS.icon('download')} تصدير نسخة كاملة JSON</button><button type="button" class="btn" data-act="import-pick">${LS.icon('upload')} استيراد نسخة</button><input type="file" id="import-file" accept=".json,application/json" hidden></div>
      ${store.persisted === false ? '<p class="muted small">ملاحظة: لم يمنح المتصفح التخزين «الدائم» بعد؛ يزيد هذا أهمية النسخ الاحتياطي.</p>' : ''}
      <details class="before-imp"><summary>استرجاع ما قبل آخر استيراد</summary><p class="muted small">قبل أي استيراد تُحفظ حالتك السابقة تلقائياً.</p><button type="button" class="btn btn-ghost btn-sm" data-act="restore-before">استرجاع</button></details></section>
    <section class="card"><h2 class="card-title">المواسم</h2><ul class="season-list">${seasons}</ul><div class="btn-row"><button type="button" class="btn" data-act="season-new">${LS.icon('plus')} موسم مستقبلي</button><button type="button" class="btn btn-danger" data-act="season-close">${LS.icon('lock')} إغلاق الموسم الحالي الآن</button></div>
      <p class="muted small">الإغلاق التلقائي يحدث في تاريخ نهاية الموسم. إضافة مواسم أو تعديل القادم منها لا يمس السجلات القديمة. المغلق مؤرشف ولا يُعدَّل.</p></section>
    <section class="card"><h2 class="card-title">التطبيق</h2><div class="form inline"><label>بداية الأسبوع<select data-change="weekstart">${wd}</select></label></div><p class="muted small">يُقفل بعد إنشاء أول تحدٍّ أسبوعي.</p>
      <div class="btn-row">${deferredInstall ? `<button type="button" class="btn" data-act="install">تثبيت التطبيق</button>` : ''}</div><p class="muted small">قيم XP وحدود الرتب ثابتة حسب الوثيقة V2.0 ولا تتغير تلقائياً. الإصدار: <span class="latin">V2.0 · schema ${E.SCHEMA_VERSION}</span> · التخزين: <span class="latin">${esc(store.backend.kind)}</span></p></section>
    <section class="card"><h2 class="card-title">البيانات التجريبية</h2>${demo ? `<p>أنت الآن في الوضع التجريبي.</p><button type="button" class="btn btn-danger" data-act="demo-exit">الخروج وحذف التجريبي</button>` : `<p class="muted">تولّد موسمين كاملين وهميين لتجربة كل الصفحات. تُحفظ بمعزل تام عن بياناتك الحقيقية، وتُحذف عند الخروج.</p><button type="button" class="btn" data-act="demo-enter">تشغيل البيانات التجريبية</button>`}</section>
    <section class="card"><h2 class="card-title">سلامة البيانات</h2>${store.problems.length ? `<ul class="plain-list">${store.problems.map((p) => `<li class="neg-text">${esc(p)}</li>`).join('')}</ul>` : `<p class="ok-text">${LS.icon('shield')} لا مشاكل: ${fmt(st.ledger.length)} معاملة XP متسقة، لا تكرار، ولا تجاوز للحد اليومي.</p>`}</section>
    ${demo ? '' : `<section class="card danger-zone"><h2 class="card-title">إعادة ضبط</h2><p class="muted">يمسح كل بياناتك الحقيقية (تُحفظ نسخة داخلية أخيرة). صدِّر نسخة أولاً.</p><button type="button" class="btn btn-danger" data-act="reset">مسح كل البيانات</button></section>`}`;
  };
  LS.after = { settings() { const f = document.getElementById('import-file'); if (f) f.onchange = onImportFile; } };
  LS.C.weekstart = (el) => LS.run((s) => E.setWeekStart(s, Number(el.value)), 'تم').then((r) => { if (!r) LS.render(); });
  LS.F.player = (f, d) => LS.run((s) => E.setPlayer(s, { name: d.name, icon: d.icon }), 'تم الحفظ');
  LS.H.export = async () => {
    download('legacy-backup-' + today() + (store.isDemo() ? '-demo' : '') + '.json', store.exportJson(), 'application/json');
    await store.markBackup(); LS.toast('تم تصدير النسخة الاحتياطية'); LS.render();
  };
  LS.H['import-pick'] = () => { const f = document.getElementById('import-file'); if (f) { f.value = ''; f.click(); } };
  async function onImportFile(e) {
    const file = e.target.files[0]; if (!file) return;
    try {
      const incoming = E.parseBackup(await file.text()), cur = store.state;
      LS._incoming = incoming;
      const sum = (s) => `${fmt(s.ledger.length)} معاملة · ${fmt(E.lifetimeXP(s))} Lifetime XP · ${s.seasons.length} موسم`;
      LS.modal.open(LS.dialog('استيراد نسخة احتياطية', `<p>الملف: <b>${esc(file.name)}</b> — ${esc(sum(incoming))}</p><p>البيانات الحالية: ${esc(sum(cur))}</p>
        <p class="muted small">قبل أي خيار تُحفظ حالتك الحالية تلقائياً ويمكن استرجاعها من الإعدادات.</p><p class="form-error" role="alert" hidden></p>
        <div class="dlg-actions col"><button type="button" class="btn btn-danger" data-act="import-replace">استبدال كل البيانات الحالية بالنسخة</button><button type="button" class="btn" data-act="import-merge">دمج: إضافة الجديد فقط بلا تكرار</button><button type="button" class="btn btn-ghost" data-act="modal-close">إلغاء</button></div>`));
    } catch (err) { LS.toast(err.message, 'err'); }
  }
  LS.H['import-replace'] = async () => {
    if (!LS._incoming) return;
    try { await store.replaceWith(LS._incoming); LS._incoming = null; LS.modal.close(true); LS.toast('تم استبدال البيانات'); LS.render(); }
    catch (e) { LS.modal.error(e.message); }
  };
  LS.H['import-merge'] = async () => {
    if (!LS._incoming) return;
    try { await store.mergeWith(LS._incoming); LS._incoming = null; LS.modal.close(true); LS.toast('تم الدمج'); LS.render(); }
    catch (e) { LS.modal.error(e.message); }
  };
  LS.H['restore-before'] = async () => {
    if (!(await store.hasBeforeImport())) return LS.toast('لا توجد نسخة سابقة محفوظة', 'warn');
    if (await LS.confirm({ title: 'استرجاع ما قبل الاستيراد', ok: 'استرجاع', danger: true, body: '<p>سيُستبدل ما لديك الآن بالحالة التي كانت قبل آخر استيراد.</p>' })) {
      try { await store.restoreBeforeImport(); LS.toast('تم الاسترجاع'); LS.render(); } catch (e) { LS.toast(e.message, 'err'); }
    }
  };
  LS.H['demo-enter'] = async () => {
    if (await LS.confirm({ title: 'تشغيل البيانات التجريبية', ok: 'تشغيل', body: '<p>بياناتك الحقيقية تبقى محفوظة وتعود عند الخروج.</p>' })) { await store.enterDemo(); location.hash = '#/dashboard'; LS.render(); }
  };
  LS.H['demo-exit'] = async () => {
    if (await LS.confirm({ title: 'الخروج من الوضع التجريبي', danger: true, ok: 'خروج وحذف', body: '<p>تُحذف البيانات التجريبية نهائياً وتعود بياناتك الحقيقية.</p>' })) { await store.exitDemo(); LS.toast('عدت إلى بياناتك الحقيقية'); LS.render(); }
  };
  LS.H.reset = async () => {
    if (await LS.confirm({ title: 'مسح كل البيانات', danger: true, ok: 'مسح نهائي', body: '<p><b>سيُمسح كل شيء</b>: المهام والنقاط والمواسم والرموز.</p><p class="muted">هل صدّرت نسخة احتياطية؟</p>' })) { await store.resetAll(); LS.toast('تمت إعادة الضبط'); LS.render(); }
  };
  LS.H.install = async () => { if (deferredInstall) { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; LS.render(); } };
  LS.H['season-close'] = async () => {
    const st = store.state, cs = E.currentSeason(st), xp = E.seasonXP(st, cs.id), ri = E.rankInfo(xp);
    if (await LS.confirm({ title: 'إغلاق ' + esc(cs.name), danger: true, ok: 'إغلاق الموسم', body: `<p>الرتبة النهائية: <b class="latin">${ri.rank.name}</b> (${fmt(xp)} XP)${cs.type === 'season' ? ` — ستكسب <b>${ri.rank.tokens}</b> Legacy Tokens` : ' — فترة تجريبية، لا رموز'}.</p><p class="muted">ينتهي الموسم اليوم ويبدأ التالي غداً بصفر Season XP، مع بقاء Lifetime XP والمستوى. لا يمكن التراجع.</p>` }))
      LS.run((s) => E.closeSeason(s), 'أُغلق الموسم');
  };
  const seasonForm = (x) => `<form data-form="season" ${x ? `data-id="${x.id}"` : ''} class="form"><label>الاسم<input name="name" required value="${esc(x ? x.name : '')}" autofocus></label>${x ? '' : `<label>النوع<select name="type"><option value="season">موسم سنوي رسمي</option><option value="prologue">Prologue (تجريبي، بلا رموز)</option></select></label>`}<div class="row2"><label>البداية<input type="date" name="start" required value="${x ? x.start : ''}"></label><label>النهاية<input type="date" name="end" required value="${x ? x.end : ''}"></label></div><p class="form-error" role="alert" hidden></p><div class="dlg-actions"><button class="btn btn-gold" type="submit">حفظ</button><button type="button" class="btn btn-ghost" data-act="modal-close">إلغاء</button></div></form>`;
  LS.H['season-new'] = () => {
    const last = store.state.seasons.reduce((a, s) => (s.end > a ? s.end : a), today());
    LS.modal.open(LS.dialog('موسم جديد', seasonForm(null)));
    const f = document.querySelector('#modal-root form'), s = E.addDays(last, 1), y = s.slice(0, 4);
    f.start.value = s; f.end.value = y + '-12-31'; f.name.value = 'Season ' + (store.state.seasons.filter((x) => x.type === 'season').length + 1);
  };
  LS.H['season-edit'] = (el) => { const x = store.state.seasons.find((s) => s.id === el.dataset.id); LS.modal.open(LS.dialog('تعديل ' + esc(x.name), seasonForm(x))); };
  LS.F.season = (f, d) => {
    const id = f.dataset.id;
    if (id) return LS.run((s) => E.updateSeason(s, id, { name: d.name, start: d.start, end: d.end }), 'تم تعديل الموسم');
    LS.run((s) => E.addSeason(s, { name: d.name, type: d.type, start: d.start, end: d.end }), 'أُضيف الموسم');
  };
  LS.H['season-del'] = async (el) => { if (await LS.confirm({ title: 'حذف الموسم القادم', danger: true, ok: 'حذف', body: '<p>موسم قادم بلا بيانات.</p>' })) LS.run((s) => E.deleteSeason(s, el.dataset.id), 'حُذف الموسم'); };
})();
