/* LEGACY SYSTEM V2.0 — محرك القواعد (بدون واجهة، بدون اعتماديات)
 * كل القواعد والأرقام من وثيقة المتطلبات V2.0. الرتبة والمستوى يُحسبان دائماً من الأرصدة
 * (سجل XP) ولا يُخزَّنان كقيم مستقلة. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LegacyEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ───────────── الثوابت (قيم الوثيقة) ───────────── */
  const SCHEMA_VERSION = 2;
  const DAILY_CAP = 20;
  const WEEKLY_THRESHOLD_PCT = 70;
  const DIFFICULTIES = {
    easy:      { xp: 2,  ar: 'سهلة',    en: 'Easy' },
    normal:    { xp: 5,  ar: 'عادية',   en: 'Normal' },
    hard:      { xp: 10, ar: 'صعبة',    en: 'Hard' },
    epic:      { xp: 20, ar: 'ملحمية',  en: 'Epic' },
    legendary: { xp: 40, ar: 'أسطورية', en: 'Legendary' },
  };
  const DIFF_ORDER = ['easy', 'normal', 'hard', 'epic', 'legendary'];
  const EXCEPTIONAL_ALLOWED = ['epic', 'legendary'];
  const BONUS_XP = { weekly: 10, monthly: 30, quarterly: 50, annual: 100 };
  const GOAL_TYPES = {
    weekly:    { ar: 'التحدي الأسبوعي', en: 'Weekly Challenge' },
    monthly:   { ar: 'زعيم الشهر',      en: 'Monthly Boss' },
    quarterly: { ar: 'زعيم الفصل',      en: 'Quarterly Boss' },
    annual:    { ar: 'الزعيم السنوي',   en: 'Annual Boss' },
  };
  const MILESTONE_MIN = 10, MILESTONE_MAX = 100;
  const RANKS = [
    { id: 'bronze',      name: 'Bronze',      ar: 'برونزية',    min: 0,    tokens: 1,  desc: 'بداية الرحلة' },
    { id: 'silver',      name: 'Silver',      ar: 'فضية',       min: 600,  tokens: 2,  desc: 'بناء الانضباط' },
    { id: 'gold',        name: 'Gold',        ar: 'ذهبية',      min: 1100, tokens: 3,  desc: 'الاستمرارية' },
    { id: 'platinum',    name: 'Platinum',    ar: 'بلاتينية',   min: 1700, tokens: 4,  desc: 'الأداء المتقدم' },
    { id: 'diamond',     name: 'Diamond',     ar: 'ألماسية',    min: 2400, tokens: 5,  desc: 'التميز' },
    { id: 'master',      name: 'Master',      ar: 'ماستر',      min: 3200, tokens: 7,  desc: 'الإتقان' },
    { id: 'grandmaster', name: 'Grandmaster', ar: 'جراند ماستر', min: 4200, tokens: 9,  desc: 'التفوق الاستثنائي' },
    { id: 'legendary',   name: 'Legendary',   ar: 'أسطورية',    min: 5500, tokens: 12, desc: 'قمة الموسم' },
  ];
  const LEVEL_TITLES = [
    [1, 'Rookie'], [5, 'Apprentice'], [10, 'Adventurer'], [15, 'Veteran'], [20, 'Elite'],
    [25, 'Champion'], [30, 'Conqueror'], [40, 'Immortal'], [50, 'Eternal'],
  ];
  const RARITIES = {
    common:    { xp: 5,  ar: 'شائع',   en: 'Common' },
    uncommon:  { xp: 10, ar: 'غير شائع', en: 'Uncommon' },
    rare:      { xp: 20, ar: 'نادر',   en: 'Rare' },
    epic:      { xp: 40, ar: 'ملحمي',  en: 'Epic' },
    legendary: { xp: 75, ar: 'أسطوري', en: 'Legendary' },
  };
  const AUTO_ACHIEVEMENTS = [
    { id: 'first_blood', name: 'First Blood', ar: 'أول دم', rarity: 'common', desc: 'إكمال أول 10 مهام' },
    { id: 'consistent', name: 'Consistent', ar: 'المثابر', rarity: 'rare',
      desc: 'تحقيق التحدي الأسبوعي (70% فأكثر) 4 أسابيع متتالية' },
    { id: 'phoenix', name: 'Phoenix', ar: 'العنقاء', rarity: 'rare',
      desc: 'العودة بعد انقطاع أسبوعين أو أكثر ثم إكمال أسبوع ناجح' },
    { id: 'mountain_conqueror', name: 'Mountain Conqueror', ar: 'قاهر الجبل', rarity: 'epic',
      desc: 'تحقيق الهدف السنوي الرئيسي' },
    { id: 'legendary_mindset', name: 'Legendary Mindset', ar: 'عقلية أسطورية', rarity: 'legendary',
      desc: 'الوصول إلى رتبة Legendary في موسم سنوي' },
  ];
  /* إنجازات متخصصة: الوثيقة تقول «يمكن إضافة» ولا تحدد ندرتها — الندرة هنا اقتراح. تُفتح بتأكيد يدوي مع سبب. */
  const MANUAL_ACHIEVEMENTS = [
    { id: 'german_master', name: 'German Master', ar: 'سيّد الألمانية', rarity: 'epic', desc: 'تقدم كبير في اللغة الألمانية' },
    { id: 'code_architect', name: 'Code Architect', ar: 'مهندس الكود', rarity: 'rare', desc: 'بناء مشروع برمجي متكامل' },
    { id: 'iron_discipline', name: 'Iron Discipline', ar: 'انضباط حديدي', rarity: 'rare', desc: 'تحقيق هدف لياقة محدد' },
    { id: 'financial_independence', name: 'Financial Independence', ar: 'استقلال مالي', rarity: 'rare',
      desc: 'تحقيق أول دخل من مهارة شخصية' },
  ];
  const SHOP = [
    { id: 'title_veteran',   cost: 2,  kind: 'title',  ar: 'لقب Veteran',         value: 'Veteran' },
    { id: 'badge_prev',      cost: 3,  kind: 'badge',  ar: 'وسام الموسم السابق',   value: 'وسام الموسم السابق' },
    { id: 'frame_special',   cost: 5,  kind: 'frame',  ar: 'إطار ملف شخصي خاص',    value: 'إطار ذهبي' },
    { id: 'title_champion',  cost: 7,  kind: 'title',  ar: 'لقب Legacy Champion',  value: 'Legacy Champion' },
    { id: 'emblem_seasonal', cost: 10, kind: 'emblem', ar: 'شعار موسمي حصري',      value: 'شعار موسمي' },
    { id: 'title_eternal',   cost: 12, kind: 'title',  ar: 'لقب Eternal Legacy',   value: 'Eternal Legacy' },
  ];

  /* ───────────── أدوات عامة ───────────── */
  function fail(msg) { const e = new Error(msg); e.name = 'LegacyError'; throw e; }
  const pad = (n) => String(n).padStart(2, '0');
  function uid(p) {
    let r;
    try { const a = new Uint32Array(2); globalThis.crypto.getRandomValues(a); r = a[0].toString(36) + a[1].toString(36); }
    catch (e) { r = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }
    return p + '_' + Date.now().toString(36) + r;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* التواريخ: نصوص YYYY-MM-DD بالتوقيت المحلي للجهاز (لا UTC) */
  function toDateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
    if (!m) fail('تاريخ غير صالح: ' + s);
    const d = new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0);
    if (toDateStr(d) !== s) fail('تاريخ غير موجود: ' + s);
    return d;
  }
  const isDateStr = (s) => { try { parseDate(s); return true; } catch (e) { return false; } };
  function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return toDateStr(d); }
  function diffDays(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
  function todayStr(now) {
    if (typeof now === 'string') { parseDate(now); return now; }
    return toDateStr(now instanceof Date ? now : new Date());
  }
  function weekStartOf(s, weekStart) {
    const d = parseDate(s);
    return addDays(s, -((d.getDay() - weekStart + 7) % 7));
  }
  function monthEnd(y, m) { return toDateStr(new Date(y, m, 0, 12)); }
  function quarterOf(s) { return Math.ceil(+s.slice(5, 7) / 3); }

  function goalPeriod(state, type, refDate, seasonId) {
    if (type === 'weekly') {
      const start = weekStartOf(refDate, state.settings.weekStart);
      return { start, end: addDays(start, 6), key: start };
    }
    const y = +refDate.slice(0, 4), m = +refDate.slice(5, 7);
    if (type === 'monthly') return { start: `${y}-${pad(m)}-01`, end: monthEnd(y, m), key: refDate.slice(0, 7) };
    if (type === 'quarterly') {
      const q = quarterOf(refDate), sm = (q - 1) * 3 + 1;
      return { start: `${y}-${pad(sm)}-01`, end: monthEnd(y, sm + 2), key: `${y}-Q${q}` };
    }
    if (type === 'annual') {
      const s = state.seasons.find((x) => x.id === seasonId);
      if (!s) fail('الموسم غير موجود');
      return { start: s.start, end: s.end, key: 'season:' + s.id };
    }
    return fail('نوع هدف غير معروف');
  }

  /* ───────────── الحالة ───────────── */
  function defaultSeasons(today) {
    if (today < '2027-01-01') {
      return [
        { id: uid('s'), name: 'Prologue', type: 'prologue', start: today < '2026-12-01' ? today : '2026-12-01', end: '2026-12-31', closed: false },
        { id: uid('s'), name: 'Season 1', type: 'season', start: '2027-01-01', end: '2027-12-31', closed: false },
      ];
    }
    const y = today.slice(0, 4);
    return [{ id: uid('s'), name: 'Season 1', type: 'season', start: `${y}-01-01`, end: `${y}-12-31`, closed: false }];
  }
  function createState(opts) {
    opts = opts || {};
    const today = todayStr(opts.today);
    const seasons = opts.seasons ? clone(opts.seasons) : defaultSeasons(today);
    seasons.sort((a, b) => (a.start < b.start ? -1 : 1));
    const cur = seasons.find((s) => !s.closed && s.start <= today && today <= s.end) ||
      seasons.find((s) => !s.closed && s.start > today) || seasons.find((s) => !s.closed);
    return {
      schema: SCHEMA_VERSION,
      id: uid('save'),
      createdAt: today,
      player: { name: opts.name || 'لاعب', icon: '⚔' },
      settings: { dailyCap: DAILY_CAP, weekStart: 0 },
      seasons,
      currentSeasonId: cur.id,
      tasks: [], completions: [], goals: [], milestones: [], ledger: [],
      achievements: { unlocked: [], custom: [] },
      tokens: { ledger: [], owned: [], equipped: { title: null, frame: null, emblem: null } },
    };
  }
  const currentSeason = (st) => st.seasons.find((s) => s.id === st.currentSeasonId) || null;
  const seasonById = (st, id) => st.seasons.find((s) => s.id === id) || null;
  const seasonForDate = (st, d) => st.seasons.find((s) => !s.closed && s.start <= d && d <= s.end) || null;
  function seasonStatus(st, s) { return s.closed ? 'closed' : (s.id === st.currentSeasonId ? 'active' : 'upcoming'); }

  /* ───────────── الأرصدة والحسابات ───────────── */
  function seasonXP(st, id) { let t = 0; for (const e of st.ledger) if (e.seasonId === id) t += e.amount; return t; }
  function lifetimeXP(st) { let t = 0; for (const e of st.ledger) t += e.amount; return t; }
  function rankIndexFor(xp) { let i = 0; for (let k = 0; k < RANKS.length; k++) if (xp >= RANKS[k].min) i = k; return i; }
  function rankInfo(xp) {
    const index = rankIndexFor(xp), rank = RANKS[index], next = RANKS[index + 1] || null;
    return {
      xp, index, rank, next,
      remaining: next ? next.min - xp : 0,
      pct: next ? Math.max(0, Math.min(100, ((xp - rank.min) / (next.min - rank.min)) * 100)) : 100,
    };
  }
  /* تكلفة الانتقال من L إلى L+1 = 100 + 25(L−1) ؛ المجموع للوصول إلى L = 100(L−1) + 25(L−1)(L−2)/2 */
  function xpCostOfLevel(L) { return 100 + 25 * (L - 1); }
  function totalXpForLevel(L) { return 100 * (L - 1) + (25 * (L - 1) * (L - 2)) / 2; }
  function levelForXp(xp) {
    xp = Math.max(0, Math.floor(xp));
    let L = Math.max(1, Math.floor((-87.5 + Math.sqrt(87.5 * 87.5 + 50 * xp)) / 25) + 1);
    while (totalXpForLevel(L + 1) <= xp) L++;
    while (L > 1 && totalXpForLevel(L) > xp) L--;
    return L;
  }
  function levelTitle(L) { let t = LEVEL_TITLES[0][1]; for (const [min, name] of LEVEL_TITLES) if (L >= min) t = name; return t; }
  function levelInfo(xp) {
    const level = levelForXp(xp), floor = totalXpForLevel(level), ceil = totalXpForLevel(level + 1);
    return { level, title: levelTitle(level), xp, floor, ceil, into: xp - floor, cost: ceil - floor, remaining: ceil - xp, pct: ((xp - floor) / (ceil - floor)) * 100 };
  }
  const monthlyAverageFor = (rankMin) => Math.ceil(rankMin / 12);
  const capUsed = (st, date) => { let t = 0; for (const e of st.ledger) if (e.capDate === date) t += e.amount; return t; };
  const tokenBalance = (st) => st.tokens.ledger.reduce((a, t) => a + t.amount, 0);
  const weeklyNeeded = (total) => Math.floor((total * WEEKLY_THRESHOLD_PCT + 99) / 100);

  /* ───────────── الإجراءات: غلاف موحّد ───────────── */
  function statusSnapshot(st) {
    const cur = currentSeason(st);
    const sx = cur ? seasonXP(st, cur.id) : 0;
    return { seasonId: cur && cur.id, rankIdx: rankIndexFor(sx), level: levelForXp(lifetimeXP(st)) };
  }
  function runAction(st, opts, fn) {
    const today = todayStr(opts && opts.today);
    const events = [];
    rollover(st, today, events);
    const before = statusSnapshot(st);
    const result = fn(today, events) || {};
    evaluateAchievements(st, today, events);
    const after = statusSnapshot(st);
    if (before.seasonId === after.seasonId && after.rankIdx > before.rankIdx) events.push({ type: 'rankUp', from: RANKS[before.rankIdx].id, to: RANKS[after.rankIdx].id });
    if (after.level > before.level) events.push({ type: 'levelUp', from: before.level, to: after.level });
    return Object.assign({ ok: true, events }, result);
  }
  function addEntry(st, e) {
    if (e.key && st.ledger.some((x) => x.key === e.key)) fail('هذه المكافأة احتُسبت من قبل ولا تُمنح مرتين');
    const entry = Object.assign({ id: uid('x'), ts: new Date().toISOString() }, e);
    st.ledger.push(entry);
    return entry;
  }
  function seasonForGrant(st, date) {
    const s = seasonForDate(st, date);
    if (!s || s.id !== st.currentSeasonId) fail('لا يوجد موسم نشط لهذا التاريخ');
    return s;
  }

  /* ───────────── المهام ───────────── */
  function normTitle(t) { return String(t || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function validateTaskData(d, partial) {
    const out = {};
    if (!partial || d.title !== undefined) {
      const t = String(d.title == null ? '' : d.title).trim();
      if (!t) fail('عنوان المهمة مطلوب');
      if (t.length > 120) fail('العنوان أطول من 120 حرفاً');
      out.title = t;
    }
    if (d.desc !== undefined) out.desc = String(d.desc).slice(0, 1000);
    if (!partial || d.difficulty !== undefined) {
      if (!DIFFICULTIES[d.difficulty]) fail('صعوبة غير صالحة');
      out.difficulty = d.difficulty;
    }
    if (!partial || d.kind !== undefined) {
      const k = d.kind || 'routine';
      if (k !== 'routine' && k !== 'exceptional') fail('نوع المهمة غير صالح');
      out.kind = k;
    }
    if (!partial || d.recurrence !== undefined) {
      const r = d.recurrence || 'once';
      if (!['once', 'daily', 'weekly'].includes(r)) fail('تكرار غير صالح');
      out.recurrence = r;
    }
    if (d.due !== undefined) {
      if (d.due && !isDateStr(d.due)) fail('تاريخ الاستحقاق غير صالح');
      out.due = d.due || null;
    }
    return out;
  }
  function checkKind(diff, kind) {
    if (kind === 'exceptional' && !EXCEPTIONAL_ALLOWED.includes(diff)) fail('المهمة «الاستثنائية» تُسمح فقط بصعوبة Epic أو Legendary؛ باقي المهام روتينية وتخضع للحد اليومي');
  }
  function addTask(st, data, opts) {
    return runAction(st, opts, (today) => {
      const v = validateTaskData(data, false);
      checkKind(v.difficulty, v.kind);
      const dup = st.tasks.some((t) => !t.archived && normTitle(t.title) === normTitle(v.title));
      const task = { id: uid('t'), title: v.title, desc: v.desc || '', difficulty: v.difficulty, kind: v.kind, recurrence: v.recurrence, due: v.recurrence === 'once' ? (v.due || null) : null, createdAt: today, archived: false };
      st.tasks.push(task);
      return { task, warnings: dup ? ['يوجد مهمة نشطة بنفس العنوان — لا تُحتسب المهمة أو النتيجة نفسها مرتين'] : [] };
    });
  }
  function updateTask(st, id, patch, opts) {
    return runAction(st, opts, () => {
      const t = st.tasks.find((x) => x.id === id);
      if (!t) fail('المهمة غير موجودة');
      const v = validateTaskData(patch, true);
      const hasComp = st.completions.some((c) => c.taskId === id);
      if (v.recurrence && v.recurrence !== t.recurrence && hasComp) fail('لا يمكن تغيير تكرار مهمة لها إنجازات؛ أنشئ مهمة جديدة');
      const next = Object.assign({}, t, v);
      checkKind(next.difficulty, next.kind);
      if (next.recurrence !== 'once') next.due = null;
      Object.assign(t, next);
      return { task: t };
    });
  }
  function deleteTask(st, id, opts) {
    return runAction(st, opts, () => {
      const i = st.tasks.findIndex((x) => x.id === id);
      if (i < 0) fail('المهمة غير موجودة');
      const t = st.tasks[i];
      if (st.completions.some((c) => c.taskId === id)) { t.archived = true; t.archivedAt = todayStr(opts && opts.today); return { archived: true }; }
      st.tasks.splice(i, 1);
      st.goals.forEach((g) => { g.taskIds = (g.taskIds || []).filter((x) => x !== id); });
      return { archived: false };
    });
  }
  function occurrenceKey(st, task, date) {
    if (task.recurrence === 'daily') return date;
    if (task.recurrence === 'weekly') return weekStartOf(date, st.settings.weekStart);
    return 'once';
  }
  const activeCompletion = (st, taskId, occ) => st.completions.find((c) => c.taskId === taskId && c.occ === occ && !c.reverted) || null;

  function completeTask(st, taskId, opts) {
    return runAction(st, opts, (today) => {
      const t = st.tasks.find((x) => x.id === taskId);
      if (!t || t.archived) fail('المهمة غير موجودة');
      const date = (opts && opts.date) || today;
      parseDate(date);
      if (date > today) fail('لا يمكن إكمال مهمة بتاريخ مستقبلي');
      if (date < t.createdAt) fail('لا يمكن تسجيل إنجاز بتاريخ قبل إنشاء المهمة');
      const season = seasonForDate(st, date);
      if (!season) fail('هذا التاريخ خارج أي موسم مفتوح');
      if (season.id !== st.currentSeasonId) fail('الموسم الحالي لم يبدأ بعد أو أن التاريخ ليس ضمن الموسم الحالي');
      const occ = occurrenceKey(st, t, date);
      if (activeCompletion(st, t.id, occ)) fail('هذا الإنجاز مسجَّل من قبل ولا يُحتسب مرتين');
      const base = DIFFICULTIES[t.difficulty].xp;
      let awarded = base, used = 0;
      const routine = t.kind !== 'exceptional';
      if (routine) { used = capUsed(st, date); awarded = Math.max(0, Math.min(base, st.settings.dailyCap - used)); }
      const comp = { id: uid('c'), taskId: t.id, occ, date, ts: new Date().toISOString(), seasonId: season.id, reverted: false };
      const entry = addEntry(st, {
        date, seasonId: season.id, kind: 'task', amount: awarded, potential: base, difficulty: t.difficulty,
        routine, capDate: routine ? date : undefined, label: t.title, sourceId: t.id, completionId: comp.id,
      });
      comp.ledgerId = entry.id;
      st.completions.push(comp);
      return { completion: comp, entry, awarded, potential: base, notCounted: base - awarded, capReached: routine && used + awarded >= st.settings.dailyCap };
    });
  }
  function revertCompletion(st, completionId, reason, opts) {
    return runAction(st, opts, (today) => {
      const c = st.completions.find((x) => x.id === completionId);
      if (!c || c.reverted) fail('الإنجاز غير موجود أو أُلغي من قبل');
      reason = String(reason || '').trim();
      if (reason.length < 3) fail('سبب التصحيح مطلوب');
      const e = st.ledger.find((x) => x.id === c.ledgerId);
      const s = seasonById(st, e.seasonId);
      if (!s || s.closed) fail('لا يمكن تصحيح إنجاز في موسم مُغلق');
      const corr = addEntry(st, { date: today, seasonId: e.seasonId, kind: 'correction', amount: -e.amount, capDate: e.capDate, label: 'تصحيح: ' + e.label, target: e.id, note: reason, key: 'corr:' + e.id });
      c.reverted = true; c.revertedAt = today; c.correctionId = corr.id;
      return { correction: corr };
    });
  }
  /* التصحيح اليدوي: خصم فقط (لتصحيح احتساب زائد). لا ترقية يدوية بالزيادة. */
  function addCorrection(st, data, opts) {
    return runAction(st, opts, (today) => {
      const amt = Math.trunc(Number(data.amount));
      const reason = String(data.reason || '').trim();
      if (!Number.isFinite(amt) || amt >= 0) fail('التصحيح اليدوي يكون بقيمة سالبة فقط (لتصحيح احتساب زائد)');
      if (reason.length < 3) fail('سبب التصحيح مطلوب');
      const s = seasonForGrant(st, today);
      if (seasonXP(st, s.id) + amt < 0) fail('التصحيح سيجعل XP الموسم سالباً');
      const e = addEntry(st, { date: today, seasonId: s.id, kind: 'correction', amount: amt, label: 'تصحيح يدوي', note: reason });
      return { entry: e };
    });
  }

  function tasksForDate(st, date) {
    const map = new Map();
    for (const c of st.completions) if (!c.reverted) map.set(c.taskId + '|' + c.occ, c);
    const out = [];
    for (const t of st.tasks) {
      if (t.archived) continue;
      const occ = occurrenceKey(st, t, date);
      const comp = map.get(t.id + '|' + occ) || null;
      if (t.recurrence === 'once') {
        if (comp) { if (comp.date === date) out.push({ task: t, occ, done: comp }); continue; }
        if (t.due) {
          if (date === t.due) out.push({ task: t, occ, done: null });
          else if (date > t.due && date >= t.createdAt) out.push({ task: t, occ, done: null, overdue: true });
          else if (date < t.due) out.push({ task: t, occ, done: null, upcoming: true });
        } else if (date >= t.createdAt) out.push({ task: t, occ, done: null });
      } else if (t.recurrence === 'daily') {
        if (date >= t.createdAt) out.push({ task: t, occ, done: comp });
      } else if (weekStartOf(date, st.settings.weekStart) >= weekStartOf(t.createdAt, st.settings.weekStart)) {
        out.push({ task: t, occ, done: comp });
      }
    }
    return out;
  }
  function dayInfo(st, date) {
    const reverted = new Set(st.completions.filter((c) => c.reverted).map((c) => c.ledgerId));
    let routineXP = 0, exceptionalXP = 0, bonusXP = 0, uncounted = 0, tasksDone = 0;
    for (const e of st.ledger) {
      if (e.date !== date) continue;
      if (e.kind === 'task') {
        if (reverted.has(e.id)) continue;
        tasksDone++;
        if (e.routine) routineXP += e.amount; else exceptionalXP += e.amount;
        uncounted += e.potential - e.amount;
      } else if (e.kind !== 'correction') bonusXP += e.amount;
    }
    const used = capUsed(st, date), cap = st.settings.dailyCap;
    return { date, cap, used, remaining: Math.max(0, cap - used), capReached: used >= cap, routineXP, exceptionalXP, bonusXP, uncounted, tasksDone, total: routineXP + exceptionalXP + bonusXP };
  }

  /* ───────────── الأهداف والتحديات ───────────── */
  function goalStatus(g, today) {
    if (g.status === 'done') return 'done';
    if (today < g.start) return 'notstarted';
    if (today > g.end) return 'failed';
    return 'inprogress';
  }
  function weeklyProgress(g) {
    const total = (g.items || []).length, done = (g.items || []).filter((i) => i.done).length;
    return { total, done, needed: weeklyNeeded(total), pct: total ? Math.round((done * 100) / total) : 0, met: total > 0 && done * 100 >= WEEKLY_THRESHOLD_PCT * total };
  }
  function createGoal(st, data, opts) {
    return runAction(st, opts, (today) => {
      const type = data.type;
      if (!GOAL_TYPES[type]) fail('نوع الهدف غير صالح');
      const title = String(data.title || '').trim();
      if (!title) fail('عنوان الهدف مطلوب');
      if (title.length > 120) fail('العنوان أطول من 120 حرفاً');
      const criteria = String(data.criteria || '').trim();
      const season = type === 'annual' ? (data.seasonId ? seasonById(st, data.seasonId) : currentSeason(st)) : null;
      if (type === 'annual') {
        if (!season || season.closed) fail('اختر موسماً مفتوحاً');
        if (season.type !== 'season') fail('الزعيم السنوي للمواسم الرسمية فقط (ليس Prologue)');
      }
      const ref = data.refDate || today;
      parseDate(ref);
      const period = goalPeriod(st, type, ref, season && season.id);
      if (period.end < today) fail('هذه الفترة انتهت');
      if (st.goals.some((g) => g.type === type && g.periodKey === period.key)) fail('يوجد بالفعل ' + GOAL_TYPES[type].ar + ' لهذه الفترة (مكافأة واحدة لكل فترة)');
      const g = { id: uid('g'), type, title, desc: String(data.desc || '').slice(0, 1000), criteria, start: period.start, end: period.end, periodKey: period.key, seasonId: season ? season.id : null, createdAt: today, status: 'open', doneAt: null, rewardEntryId: null, taskIds: Array.isArray(data.taskIds) ? data.taskIds.filter((x) => st.tasks.some((t) => t.id === x)) : [], edits: [], lateCreated: false };
      if (type === 'weekly') {
        const titles = (data.items || []).map((x) => String(x).trim()).filter(Boolean);
        if (titles.length < 1) fail('أضف مهمة واحدة على الأقل لقائمة الأسبوع');
        if (titles.length > 30) fail('الحد الأقصى 30 مهمة في القائمة');
        if (!(today < period.start)) fail('يجب تثبيت قائمة الأسبوع قبل بدايته (يبدأ ' + period.start + ')؛ اختر الأسبوع القادم');
        g.items = titles.map((t) => ({ id: uid('i'), title: t, done: false, doneAt: null }));
      } else {
        if (!criteria) fail('معيار النجاح الواضح مطلوب');
        g.lateCreated = today > period.start;
      }
      st.goals.push(g);
      return { goal: g };
    });
  }
  function toggleWeeklyItem(st, goalId, itemId, done, opts) {
    return runAction(st, opts, (today) => {
      const g = st.goals.find((x) => x.id === goalId);
      if (!g || g.type !== 'weekly') fail('التحدي الأسبوعي غير موجود');
      if (today < g.start) fail('الأسبوع لم يبدأ بعد');
      if (today > g.end) fail('انتهى هذا الأسبوع ولا يمكن تعديله');
      const it = g.items.find((x) => x.id === itemId);
      if (!it) fail('المهمة غير موجودة في القائمة');
      done = !!done;
      if (!done && g.status === 'done') fail('احتُسب التحدي ولا يمكن التراجع؛ استخدم التصحيح إن لزم');
      it.done = done; it.doneAt = done ? today : null;
      let rewarded = false;
      if (g.status !== 'done' && weeklyProgress(g).met) {
        const season = seasonForGrant(st, today);
        const e = addEntry(st, { date: today, seasonId: season.id, kind: 'weekly', amount: BONUS_XP.weekly, label: 'التحدي الأسبوعي: ' + g.start, sourceId: g.id, key: 'goal:weekly:' + g.periodKey });
        g.status = 'done'; g.doneAt = today; g.rewardEntryId = e.id; rewarded = true;
      }
      return { goal: g, rewarded };
    });
  }
  function updateGoal(st, id, patch, opts) {
    return runAction(st, opts, (today) => {
      const g = st.goals.find((x) => x.id === id);
      if (!g) fail('الهدف غير موجود');
      if (g.status === 'done') fail('الهدف المكتمل مقفل');
      if (today > g.end) fail('انتهت فترة الهدف ولا يمكن تعديله بأثر رجعي');
      if (patch.taskIds) g.taskIds = patch.taskIds.filter((x) => st.tasks.some((t) => t.id === x));
      if (g.type === 'weekly') {
        if (today >= g.start) { if (patch.title !== undefined || patch.items) fail('قائمة الأسبوع مثبَّتة بعد بدايته ولا تُعدَّل'); return { goal: g }; }
        if (patch.title !== undefined) { const t = String(patch.title).trim(); if (!t) fail('عنوان الهدف مطلوب'); g.title = t; }
        if (patch.items) {
          const titles = patch.items.map((x) => String(x).trim()).filter(Boolean);
          if (!titles.length) fail('أضف مهمة واحدة على الأقل'); if (titles.length > 30) fail('الحد الأقصى 30 مهمة');
          g.items = titles.map((t) => ({ id: uid('i'), title: t, done: false, doneAt: null }));
        }
        return { goal: g };
      }
      const fields = ['title', 'desc', 'criteria'].filter((f) => patch[f] !== undefined && String(patch[f]).trim() !== g[f]);
      if (!fields.length) return { goal: g };
      const started = today >= g.start;
      const note = String(patch.note || '').trim();
      if (started && note.length < 3) fail('بعد بداية الفترة يُوثَّق أي تعديل بسبب واضح');
      for (const f of fields) {
        const v = String(patch[f]).trim();
        if ((f === 'title' || f === 'criteria') && !v) fail('الحقل مطلوب');
        if (started) g.edits.push({ date: today, field: f, from: g[f], to: v, reason: note });
        g[f] = v;
      }
      return { goal: g };
    });
  }
  function completeGoal(st, id, opts) {
    return runAction(st, opts, (today) => {
      const g = st.goals.find((x) => x.id === id);
      if (!g || g.type === 'weekly') fail('الهدف غير موجود');
      if (g.status === 'done') fail('الهدف مكتمل من قبل ولا يُكافأ مرتين');
      if (today < g.start) fail('لم تبدأ فترة الهدف بعد');
      if (today > g.end) fail('انتهت فترة الهدف دون تحقيقه؛ لا مكافأة ولا تغيير بأثر رجعي');
      const season = seasonForGrant(st, today);
      const e = addEntry(st, { date: today, seasonId: season.id, kind: g.type, amount: BONUS_XP[g.type], label: GOAL_TYPES[g.type].ar + ': ' + g.title, sourceId: g.id, key: 'goal:' + g.type + ':' + g.periodKey });
      g.status = 'done'; g.doneAt = today; g.rewardEntryId = e.id;
      return { goal: g, entry: e };
    });
  }
  function deleteGoal(st, id, opts) {
    return runAction(st, opts, (today) => {
      const i = st.goals.findIndex((x) => x.id === id);
      if (i < 0) fail('الهدف غير موجود');
      const g = st.goals[i];
      if (g.status === 'done') fail('الهدف المكتمل لا يُحذف');
      if (today >= g.start) fail('الأهداف التي بدأت لا تُحذف؛ إن لم تُنجز تظهر «لم يتحقق»');
      st.goals.splice(i, 1);
      return {};
    });
  }

  /* ───────────── المحطات (Milestones) ───────────── */
  function addMilestone(st, data, opts) {
    return runAction(st, opts, (today) => {
      const title = String(data.title || '').trim(), criteria = String(data.criteria || '').trim();
      const xp = Number(data.xp);
      if (!title) fail('عنوان المحطة مطلوب');
      if (!criteria) fail('معيار المحطة مطلوب (يُعتمد مسبقاً)');
      if (!Number.isInteger(xp) || xp < MILESTONE_MIN || xp > MILESTONE_MAX) fail(`مكافأة المحطة بين ${MILESTONE_MIN} و${MILESTONE_MAX} XP`);
      const m = { id: uid('m'), title, criteria, xp, createdAt: today, status: 'pending', doneAt: null, rewardEntryId: null };
      st.milestones.push(m);
      return { milestone: m };
    });
  }
  function completeMilestone(st, id, opts) {
    return runAction(st, opts, (today) => {
      const m = st.milestones.find((x) => x.id === id);
      if (!m) fail('المحطة غير موجودة');
      if (m.status === 'done') fail('المحطة مكتملة ولا تُكافأ مرتين');
      if (!(today > m.createdAt)) fail('المحطة يجب أن تُعتمد مسبقاً: لا يمكن إكمالها في يوم اعتمادها');
      const season = seasonForGrant(st, today);
      const e = addEntry(st, { date: today, seasonId: season.id, kind: 'milestone', amount: m.xp, label: 'محطة: ' + m.title, sourceId: m.id, key: 'milestone:' + m.id });
      m.status = 'done'; m.doneAt = today; m.rewardEntryId = e.id;
      return { entry: e };
    });
  }
  function deleteMilestone(st, id, opts) {
    return runAction(st, opts, () => {
      const i = st.milestones.findIndex((x) => x.id === id);
      if (i < 0) fail('المحطة غير موجودة');
      if (st.milestones[i].status === 'done') fail('المحطة المكتملة لا تُحذف');
      st.milestones.splice(i, 1);
      return {};
    });
  }

  /* ───────────── الإنجازات ───────────── */
  const isUnlocked = (st, id) => st.achievements.unlocked.some((u) => u.id === id);
  function doneWeeklyKeys(st) { return st.goals.filter((g) => g.type === 'weekly' && g.status === 'done').map((g) => g.periodKey).sort(); }
  function longestWeeklyRun(st) {
    const k = doneWeeklyKeys(st);
    let best = k.length ? 1 : 0, run = 1;
    for (let i = 1; i < k.length; i++) { run = diffDays(k[i - 1], k[i]) === 7 ? run + 1 : 1; if (run > best) best = run; }
    return best;
  }
  function activeCompletionCount(st) { return st.completions.filter((c) => !c.reverted).length; }
  function phoenixWhy(st) {
    const dates = Array.from(new Set(st.completions.filter((c) => !c.reverted).map((c) => c.date))).sort();
    const weeks = st.goals.filter((g) => g.type === 'weekly' && g.status === 'done');
    for (let i = 0; i + 1 < dates.length; i++) {
      const gap = diffDays(dates[i], dates[i + 1]) - 1;
      if (gap >= 14) {
        const r = dates[i + 1];
        const w = weeks.find((g) => g.doneAt >= r);
        if (w) return `انقطاع ${gap} يوماً (${dates[i]} → ${r}) ثم أسبوع ناجح ${w.start}`;
      }
    }
    return null;
  }
  const AUTO_CHECKS = {
    first_blood: (st) => (activeCompletionCount(st) >= 10 ? 'أُنجزت 10 مهام' : null),
    consistent: (st) => (longestWeeklyRun(st) >= 4 ? '4 أسابيع متتالية بتحدٍّ أسبوعي ≥ 70%' : null),
    phoenix: (st) => phoenixWhy(st),
    mountain_conqueror: (st) => { const g = st.goals.find((x) => x.type === 'annual' && x.status === 'done'); return g ? 'تحقق الهدف السنوي: ' + g.title : null; },
    legendary_mindset: (st) => { const s = currentSeason(st); return s && s.type === 'season' && seasonXP(st, s.id) >= RANKS[7].min ? 'XP الموسم ' + seasonXP(st, s.id) : null; },
  };
  function achievementDef(st, id) {
    return AUTO_ACHIEVEMENTS.find((a) => a.id === id) || MANUAL_ACHIEVEMENTS.find((a) => a.id === id) || st.achievements.custom.find((a) => a.id === id) || null;
  }
  function grantAchievement(st, def, why, today, events) {
    const s = seasonForDate(st, today);
    if (!s || s.id !== st.currentSeasonId) return false;
    const xp = RARITIES[def.rarity].xp;
    const e = addEntry(st, { date: today, seasonId: s.id, kind: 'achievement', amount: xp, label: 'إنجاز: ' + def.name, sourceId: def.id, key: 'ach:' + def.id });
    st.achievements.unlocked.push({ id: def.id, date: today, seasonId: s.id, reason: why, entryId: e.id });
    if (events) events.push({ type: 'achievement', id: def.id, name: def.name, rarity: def.rarity, xp });
    return true;
  }
  function evaluateAchievements(st, today, events) {
    for (let guard = 0, changed = true; changed && guard < 10; guard++) {
      changed = false;
      for (const a of AUTO_ACHIEVEMENTS) {
        if (isUnlocked(st, a.id)) continue;
        const why = AUTO_CHECKS[a.id](st, today);
        if (why && grantAchievement(st, a, why, today, events)) changed = true;
      }
    }
  }
  function unlockManualAchievement(st, id, reason, opts) {
    return runAction(st, opts, (today, events) => {
      const def = MANUAL_ACHIEVEMENTS.find((a) => a.id === id) || st.achievements.custom.find((a) => a.id === id);
      if (!def) fail('الإنجاز غير موجود أو يُفتح تلقائياً فقط');
      if (isUnlocked(st, id)) fail('الإنجاز مفتوح من قبل');
      reason = String(reason || '').trim();
      if (reason.length < 3) fail('اكتب سبب الاستحقاق (يُسجَّل مع الإنجاز)');
      if (!grantAchievement(st, def, reason, today, events)) fail('لا يوجد موسم نشط الآن');
      return {};
    });
  }
  function addCustomAchievement(st, data, opts) {
    return runAction(st, opts, () => {
      const name = String(data.name || '').trim(), desc = String(data.desc || '').trim();
      if (!name || !desc) fail('الاسم وشرط الفتح مطلوبان');
      if (!RARITIES[data.rarity]) fail('ندرة غير صالحة');
      const a = { id: 'custom_' + uid('a'), name, ar: name, desc, rarity: data.rarity };
      st.achievements.custom.push(a);
      return { achievement: a };
    });
  }
  function achievementCatalog(st) {
    const sx = (currentSeason(st) && seasonXP(st, currentSeason(st).id)) || 0;
    const prog = {
      first_blood: { cur: Math.min(10, activeCompletionCount(st)), max: 10 },
      consistent: { cur: Math.min(4, longestWeeklyRun(st)), max: 4 },
      legendary_mindset: { cur: Math.min(5500, sx), max: 5500 },
    };
    const mk = (a, mode) => {
      const u = st.achievements.unlocked.find((x) => x.id === a.id) || null;
      return Object.assign({}, a, { mode, xp: RARITIES[a.rarity].xp, unlocked: !!u, unlockedAt: u && u.date, reason: u && u.reason, progress: prog[a.id] || null });
    };
    return [].concat(AUTO_ACHIEVEMENTS.map((a) => mk(a, 'auto')), MANUAL_ACHIEVEMENTS.map((a) => mk(a, 'manual')), st.achievements.custom.map((a) => mk(a, 'manual')));
  }

  /* ───────────── المواسم والإرث ───────────── */
  function buildSnapshot(st, s, closeDate, auto) {
    const entries = st.ledger.filter((e) => e.seasonId === s.id);
    const xp = entries.reduce((a, e) => a + e.amount, 0);
    const ri = rankInfo(xp);
    const byKind = {};
    entries.forEach((e) => { byKind[e.kind] = (byKind[e.kind] || 0) + e.amount; });
    return {
      seasonXP: xp, rankId: ri.rank.id, rankName: ri.rank.name,
      tokens: s.type === 'season' ? ri.rank.tokens : 0,
      official: s.type === 'season', closedOn: closeDate, auto: !!auto,
      tasksCompleted: st.completions.filter((c) => c.seasonId === s.id && !c.reverted).length,
      xpByKind: byKind, entryCount: entries.length,
      goals: st.goals.filter((g) => g.start <= closeDate && g.end >= s.start).map((g) => ({ type: g.type, title: g.title, start: g.start, end: g.end, status: goalStatus(g, closeDate), progress: g.type === 'weekly' ? weeklyProgress(g).pct : undefined })),
      milestones: st.milestones.filter((m) => m.status === 'done' && m.doneAt >= s.start && m.doneAt <= closeDate).map((m) => ({ title: m.title, xp: m.xp })),
      achievements: st.achievements.unlocked.filter((u) => u.seasonId === s.id).map((u) => ({ id: u.id, date: u.date })),
      lifetimeAtClose: lifetimeXP(st),
    };
  }
  function nextSeasonName(st) { return 'Season ' + (st.seasons.filter((s) => s.type === 'season').length + 1); }
  function closeInternal(st, s, o, events) {
    const snap = buildSnapshot(st, s, o.closeDate, o.auto);
    s.snapshot = snap; s.closed = true; s.closedOn = o.closeDate; s.originalEnd = s.end; s.end = o.closeDate;
    if (snap.tokens > 0) st.tokens.ledger.push({ id: uid('t'), date: o.closeDate, amount: snap.tokens, reason: `إغلاق ${s.name}: رتبة ${snap.rankName}`, seasonId: s.id });
    const startNext = addDays(o.closeDate, 1);
    let next = st.seasons.filter((x) => !x.closed && x.id !== s.id && x.start > s.start).sort((a, b) => (a.start < b.start ? -1 : 1))[0];
    if (next) { if (next.start > startNext) { next.shiftedFrom = next.start; next.start = startNext; } }
    else {
      next = { id: uid('s'), name: nextSeasonName(st), type: 'season', start: startNext, end: startNext.slice(0, 4) + '-12-31', closed: false };
      st.seasons.push(next);
    }
    st.seasons.sort((a, b) => (a.start < b.start ? -1 : 1));
    st.goals.forEach((g) => { if (g.type === 'annual' && g.seasonId === next.id && g.status !== 'done') { g.start = next.start; g.end = next.end; } });
    st.currentSeasonId = next.id;
    events.push({ type: 'seasonClosed', seasonId: s.id, rank: snap.rankId, tokens: snap.tokens, auto: !!o.auto, nextId: next.id });
  }
  function rollover(st, today, events) {
    for (let g = 0; g < 200; g++) {
      const cur = currentSeason(st);
      if (!cur || cur.end >= today) return;
      closeInternal(st, cur, { closeDate: cur.end, auto: true }, events);
    }
  }
  function closeSeason(st, opts) {
    return runAction(st, opts, (today, events) => {
      const cur = currentSeason(st);
      if (!cur || cur.closed) fail('لا يوجد موسم لإغلاقه');
      if (cur.start > today) fail('الموسم الحالي لم يبدأ بعد');
      evaluateAchievements(st, today, events);
      closeInternal(st, cur, { closeDate: today, auto: false }, events);
      return { closedId: cur.id };
    });
  }
  function overlaps(a, b) { return a.start <= b.end && b.start <= a.end; }
  function checkSeasonDates(st, d, selfId) {
    if (!isDateStr(d.start) || !isDateStr(d.end)) fail('تواريخ الموسم غير صالحة');
    if (d.start > d.end) fail('تاريخ البداية بعد النهاية');
    if (st.seasons.some((s) => s.id !== selfId && overlaps(s, d))) fail('تتداخل هذه التواريخ مع موسم آخر');
  }
  function addSeason(st, data, opts) {
    return runAction(st, opts, () => {
      const name = String(data.name || '').trim();
      if (!name) fail('اسم الموسم مطلوب');
      const type = data.type === 'prologue' ? 'prologue' : 'season';
      checkSeasonDates(st, data, null);
      const s = { id: uid('s'), name, type, start: data.start, end: data.end, closed: false };
      st.seasons.push(s); st.seasons.sort((a, b) => (a.start < b.start ? -1 : 1));
      return { season: s };
    });
  }
  function updateSeason(st, id, data, opts) {
    return runAction(st, opts, (today) => {
      const s = seasonById(st, id);
      if (!s) fail('الموسم غير موجود');
      if (s.closed) fail('الموسم المُغلق مؤرشف ولا يُعدَّل');
      const nd = { start: data.start || s.start, end: data.end || s.end };
      checkSeasonDates(st, nd, id);
      const entries = st.ledger.filter((e) => e.seasonId === id);
      if (entries.length) {
        const min = entries.reduce((a, e) => (e.date < a ? e.date : a), '9999-12-31'), max = entries.reduce((a, e) => (e.date > a ? e.date : a), '0000-01-01');
        if (nd.start > min || nd.end < max) fail('التواريخ الجديدة لا تشمل إنجازات مسجَّلة في هذا الموسم');
      }
      if (id === st.currentSeasonId && nd.end < today) fail('لا يمكن جعل نهاية الموسم الحالي قبل اليوم؛ استخدم «إغلاق الموسم»');
      if (data.name !== undefined) { const n = String(data.name).trim(); if (!n) fail('اسم الموسم مطلوب'); s.name = n; }
      s.start = nd.start; s.end = nd.end;
      st.goals.forEach((g) => { if (g.type === 'annual' && g.seasonId === id && g.status !== 'done') { g.start = s.start; g.end = s.end; } });
      return { season: s };
    });
  }
  function deleteSeason(st, id, opts) {
    return runAction(st, opts, () => {
      const s = seasonById(st, id);
      if (!s) fail('الموسم غير موجود');
      if (s.closed || id === st.currentSeasonId) fail('يُحذف الموسم القادم فقط');
      if (st.ledger.some((e) => e.seasonId === id) || st.goals.some((g) => g.seasonId === id)) fail('الموسم مرتبط ببيانات');
      st.seasons = st.seasons.filter((x) => x.id !== id);
      return {};
    });
  }

  /* ───────────── رموز الإرث ───────────── */
  function buyItem(st, itemId, opts) {
    return runAction(st, opts, (today) => {
      const it = SHOP.find((x) => x.id === itemId);
      if (!it) fail('العنصر غير موجود');
      if (st.tokens.owned.includes(itemId)) fail('تملك هذا العنصر بالفعل');
      if (tokenBalance(st) < it.cost) fail(`الرصيد غير كافٍ (تحتاج ${it.cost} رموز)`);
      st.tokens.ledger.push({ id: uid('t'), date: today, amount: -it.cost, reason: 'شراء: ' + it.ar, itemId });
      st.tokens.owned.push(itemId);
      return { item: it };
    });
  }
  function equipItem(st, itemId, opts) {
    return runAction(st, opts, () => {
      const it = SHOP.find((x) => x.id === itemId);
      if (!it || !st.tokens.owned.includes(itemId)) fail('لا تملك هذا العنصر');
      if (it.kind === 'badge') fail('الوسام يُعرض تلقائياً');
      st.tokens.equipped[it.kind] = st.tokens.equipped[it.kind] === itemId ? null : itemId;
      return {};
    });
  }

  /* ───────────── الإعدادات ───────────── */
  function setPlayer(st, data, opts) {
    return runAction(st, opts, () => {
      if (data.name !== undefined) { const n = String(data.name).trim().slice(0, 40); if (!n) fail('اسم اللاعب مطلوب'); st.player.name = n; }
      if (data.icon !== undefined) st.player.icon = String(data.icon).slice(0, 4) || '⚔';
      return {};
    });
  }
  function setWeekStart(st, n, opts) {
    return runAction(st, opts, () => {
      n = Number(n);
      if (!Number.isInteger(n) || n < 0 || n > 6) fail('يوم غير صالح');
      if (st.goals.some((g) => g.type === 'weekly')) fail('لا يمكن تغيير بداية الأسبوع بعد إنشاء تحديات أسبوعية');
      st.settings.weekStart = n;
      return {};
    });
  }

  /* ───────────── الإحصائيات ───────────── */
  function bucketKey(date, unit, ws) { return unit === 'day' ? date : unit === 'week' ? weekStartOf(date, ws) : date.slice(0, 7); }
  function xpBuckets(st, o) {
    o = o || {};
    const m = new Map();
    for (const e of st.ledger) {
      if (o.seasonId && e.seasonId !== o.seasonId) continue;
      const k = bucketKey(e.date, o.unit || 'day', st.settings.weekStart);
      m.set(k, (m.get(k) || 0) + e.amount);
    }
    return Array.from(m, ([key, xp]) => ({ key, xp })).sort((a, b) => (a.key < b.key ? -1 : 1));
  }
  function cumulative(st, o) {
    let total = 0;
    return xpBuckets(st, { unit: (o && o.unit) || 'month' }).map((b) => { total += b.xp; return { key: b.key, xp: b.xp, total }; });
  }
  function difficultyDistribution(st, seasonId) {
    const rev = new Set(st.completions.filter((c) => c.reverted).map((c) => c.ledgerId));
    const out = {}; DIFF_ORDER.forEach((d) => { out[d] = 0; });
    for (const e of st.ledger) if (e.kind === 'task' && !rev.has(e.id) && (!seasonId || e.seasonId === seasonId)) out[e.difficulty]++;
    return out;
  }
  function challengeRates(st, today) {
    const out = {};
    for (const t of Object.keys(GOAL_TYPES)) {
      const gs = st.goals.filter((g) => g.type === t && (g.status === 'done' || g.end < today));
      out[t] = { total: gs.length, done: gs.filter((g) => g.status === 'done').length };
    }
    return out;
  }
  function currentGoals(st, today) {
    const out = {};
    for (const t of Object.keys(GOAL_TYPES)) out[t] = st.goals.find((g) => g.type === t && g.start <= today && today <= g.end) || null;
    return out;
  }
  function summary(st, today) {
    const cur = currentSeason(st), sx = cur ? seasonXP(st, cur.id) : 0, lx = lifetimeXP(st);
    return {
      today, season: cur, started: !!cur && cur.start <= today, seasonXP: sx, rank: rankInfo(sx), lifetimeXP: lx, level: levelInfo(lx),
      achievementsUnlocked: st.achievements.unlocked.length, achievementsTotal: AUTO_ACHIEVEMENTS.length + MANUAL_ACHIEVEMENTS.length + st.achievements.custom.length,
      tokens: tokenBalance(st), day: dayInfo(st, today), goals: currentGoals(st, today),
    };
  }

  /* ───────────── النسخ الاحتياطي والتحقق من السلامة ───────────── */
  function verifyIntegrity(st) {
    const p = [];
    const ids = new Set(), keys = new Set();
    const seasonIds = new Set(st.seasons.map((s) => s.id));
    for (const e of st.ledger) {
      if (ids.has(e.id)) p.push('معرّف معاملة مكرر: ' + e.id); ids.add(e.id);
      if (e.key) { if (keys.has(e.key)) p.push('مكافأة مكررة: ' + e.key); keys.add(e.key); }
      if (!Number.isInteger(e.amount)) p.push('قيمة XP غير صحيحة في ' + e.id);
      if (!seasonIds.has(e.seasonId)) p.push('معاملة بموسم غير موجود: ' + e.id);
      if (!isDateStr(e.date)) p.push('تاريخ غير صالح في ' + e.id);
    }
    const caps = {};
    for (const e of st.ledger) if (e.capDate) caps[e.capDate] = (caps[e.capDate] || 0) + e.amount;
    for (const d of Object.keys(caps)) if (caps[d] > st.settings.dailyCap) p.push(`تجاوز الحد اليومي في ${d}: ${caps[d]}`);
    const sorted = st.seasons.slice().sort((a, b) => (a.start < b.start ? -1 : 1));
    for (let i = 0; i < sorted.length; i++) {
      const s = sorted[i];
      if (!isDateStr(s.start) || !isDateStr(s.end) || s.start > s.end) p.push('تواريخ موسم غير صالحة: ' + s.name);
      if (i && sorted[i - 1].end >= s.start) p.push('تداخل مواسم: ' + sorted[i - 1].name + ' / ' + s.name);
      const sum = seasonXP(st, s.id);
      if (sum < 0) p.push('XP موسم سالب: ' + s.name);
      if (s.closed && (!s.snapshot || s.snapshot.seasonXP !== sum)) p.push('لقطة الموسم المغلق لا تطابق السجل: ' + s.name);
    }
    const cur = currentSeason(st);
    if (!cur) p.push('لا يوجد موسم حالٍ'); else if (cur.closed) p.push('الموسم الحالي مغلق');
    let bal = 0;
    for (const t of st.tokens.ledger) { bal += t.amount; if (!Number.isInteger(t.amount)) p.push('رموز غير صحيحة'); if (bal < 0) p.push('رصيد رموز سالب'); }
    for (const id of st.tokens.owned) if (!SHOP.some((x) => x.id === id)) p.push('عنصر متجر غير معروف: ' + id);
    if (new Set(st.tokens.owned).size !== st.tokens.owned.length) p.push('عنصر متجر مكرر');
    const ledgerIds = new Set(st.ledger.map((e) => e.id));
    const taskIds = new Set(st.tasks.map((t) => t.id));
    for (const c of st.completions) { if (!taskIds.has(c.taskId)) p.push('إنجاز لمهمة غير موجودة'); if (!ledgerIds.has(c.ledgerId)) p.push('إنجاز بلا معاملة XP'); }
    const act = new Set();
    for (const c of st.completions) if (!c.reverted) { const k = c.taskId + '|' + c.occ; if (act.has(k)) p.push('إنجاز مكرر لنفس المهمة'); act.add(k); }
    const au = new Set();
    for (const u of st.achievements.unlocked) { if (au.has(u.id)) p.push('إنجاز مفتوح مرتين: ' + u.id); au.add(u.id); }
    const gk = new Set();
    for (const g of st.goals) { const k = g.type + '|' + g.periodKey; if (gk.has(k)) p.push('هدفان لنفس الفترة: ' + k); gk.add(k); }
    return p;
  }
  function structureOk(o) {
    const arr = ['seasons', 'tasks', 'completions', 'goals', 'milestones', 'ledger'];
    return o && typeof o === 'object' && o.schema === SCHEMA_VERSION && arr.every((k) => Array.isArray(o[k])) &&
      o.player && o.settings && o.achievements && Array.isArray(o.achievements.unlocked) && Array.isArray(o.achievements.custom) &&
      o.tokens && Array.isArray(o.tokens.ledger) && Array.isArray(o.tokens.owned) && typeof o.currentSeasonId === 'string';
  }
  function exportBackup(st) { return JSON.stringify({ app: 'LEGACY SYSTEM', schema: SCHEMA_VERSION, exportedAt: new Date().toISOString(), state: st }, null, 2); }
  function parseBackup(text) {
    let o;
    try { o = JSON.parse(text); } catch (e) { fail('الملف ليس JSON صالحاً'); }
    if (!o || o.app !== 'LEGACY SYSTEM' || !o.state) fail('هذا ليس ملف نسخة احتياطية من LEGACY SYSTEM');
    if (!structureOk(o.state)) fail('بنية النسخة الاحتياطية غير مدعومة (يلزم schema ' + SCHEMA_VERSION + ')');
    const probs = verifyIntegrity(o.state);
    if (probs.length) fail('النسخة تحتوي أخطاء سلامة: ' + probs.slice(0, 3).join('؛ '));
    return o.state;
  }
  function mergeStates(base, inc) {
    const st = clone(base);
    const addById = (a, b) => { const have = new Set(a.map((x) => x.id)); b.forEach((x) => { if (!have.has(x.id)) a.push(clone(x)); }); };
    inc.seasons.forEach((s) => { const mine = st.seasons.find((x) => x.id === s.id); if (!mine) st.seasons.push(clone(s)); else if (s.closed && !mine.closed) Object.assign(mine, clone(s)); });
    addById(st.tasks, inc.tasks);
    inc.tasks.forEach((t) => { const mine = st.tasks.find((x) => x.id === t.id); if (mine && t.archived && !mine.archived) mine.archived = true; });
    addById(st.goals, inc.goals); addById(st.milestones, inc.milestones);
    const have = new Set(st.ledger.map((e) => e.id)), keys = new Set(st.ledger.filter((e) => e.key).map((e) => e.key));
    inc.ledger.forEach((e) => { if (!have.has(e.id) && !(e.key && keys.has(e.key))) st.ledger.push(clone(e)); });
    const entryIds = new Set(st.ledger.map((e) => e.id));
    inc.completions.forEach((c) => { if (!st.completions.some((x) => x.id === c.id) && entryIds.has(c.ledgerId)) st.completions.push(clone(c)); });
    inc.completions.forEach((c) => { const m = st.completions.find((x) => x.id === c.id); if (m && c.reverted && !m.reverted) Object.assign(m, clone(c)); });
    inc.achievements.unlocked.forEach((u) => { if (!isUnlocked(st, u.id) && entryIds.has(u.entryId)) st.achievements.unlocked.push(clone(u)); });
    addById(st.achievements.custom, inc.achievements.custom);
    addById(st.tokens.ledger, inc.tokens.ledger);
    inc.tokens.owned.forEach((id) => { if (!st.tokens.owned.includes(id)) st.tokens.owned.push(id); });
    st.seasons.sort((a, b) => (a.start < b.start ? -1 : 1));
    if (!currentSeason(st) || currentSeason(st).closed) {
      const open = st.seasons.find((s) => !s.closed);
      if (open) st.currentSeasonId = open.id;
    }
    const probs = verifyIntegrity(st);
    if (probs.length) fail('تعذّر الدمج دون تعارض: ' + probs.slice(0, 3).join('؛ ') + ' — استخدم «استبدال» بدلاً من الدمج');
    return st;
  }

  return {
    SCHEMA_VERSION, DAILY_CAP, DIFFICULTIES, DIFF_ORDER, BONUS_XP, GOAL_TYPES, RANKS, RARITIES, SHOP, LEVEL_TITLES,
    AUTO_ACHIEVEMENTS, MANUAL_ACHIEVEMENTS, MILESTONE_MIN, MILESTONE_MAX, WEEKLY_THRESHOLD_PCT,
    toDateStr, parseDate, isDateStr, addDays, diffDays, todayStr, weekStartOf, quarterOf, goalPeriod, clone, uid,
    createState, defaultSeasons, currentSeason, seasonById, seasonForDate, seasonStatus,
    seasonXP, lifetimeXP, rankInfo, rankIndexFor, levelInfo, levelForXp, totalXpForLevel, xpCostOfLevel, levelTitle, monthlyAverageFor,
    capUsed, tokenBalance, weeklyNeeded, weeklyProgress, goalStatus,
    addTask, updateTask, deleteTask, completeTask, revertCompletion, addCorrection, tasksForDate, dayInfo, occurrenceKey,
    createGoal, toggleWeeklyItem, updateGoal, completeGoal, deleteGoal,
    addMilestone, completeMilestone, deleteMilestone,
    achievementCatalog, achievementDef, unlockManualAchievement, addCustomAchievement, evaluateAchievements, longestWeeklyRun,
    closeSeason, addSeason, updateSeason, deleteSeason, rollover,
    buyItem, equipItem, setPlayer, setWeekStart,
    xpBuckets, cumulative, difficultyDistribution, challengeRates, currentGoals, summary,
    verifyIntegrity, exportBackup, parseBackup, mergeStates, structureOk, runAction, addEntry,
  };
});
