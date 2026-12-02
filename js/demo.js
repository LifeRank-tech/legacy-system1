/* مولّد البيانات التجريبية: يحاكي موسمين كاملين عبر المحرك نفسه (فتمر كل القواعد: الحد اليومي،
 * الإنجازات، إغلاق الموسم…). بيانات وهمية ومنفصلة تماماً عن بياناتك الحقيقية. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else { root.LS = root.LS || {}; root.LS.demo = factory(root.LegacyEngine); }
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const DAILY = [
    ['حفظ 10 كلمات ألمانية جديدة', 'easy', 0.85], ['دراسة الألمانية ساعة بتركيز', 'normal', 0.6],
    ['مراجعة أوامر Linux', 'normal', 0.5], ['حل تمارين قواعد البيانات', 'normal', 0.5],
    ['تمرين رياضي', 'easy', 0.55], ['قراءة 20 صفحة', 'easy', 0.5],
  ];
  const WEEKLY = [['جلسة Java طويلة (4 ساعات)', 'hard', 0.7], ['مراجعة الأسبوع وتخطيط القادم', 'normal', 0.85]];
  const ONCE = [
    ['تسليم تمرين Java', 'normal'], ['إنهاء واجب Linux', 'hard'], ['إعداد ملخص قواعد البيانات', 'hard'], ['ترتيب مساحة العمل', 'easy'],
    ['حل نموذج امتحان قديم', 'hard'], ['إصلاح خطأ في المشروع', 'normal'],
  ];

  function generate(today) {
    const R = rng(20261202);
    const Y = +today.slice(0, 4);
    const seasons = [
      { id: 'demo_s1', name: 'Season 1', type: 'season', start: `${Y - 1}-01-01`, end: `${Y - 1}-12-31`, closed: false },
      { id: 'demo_s2', name: 'Season 2', type: 'season', start: `${Y}-01-01`, end: `${Y}-12-31`, closed: false },
    ];
    const start = `${Y - 1}-01-01`;
    const st = E.createState({ today: start, seasons, name: 'لاعب تجريبي' });
    const ok = (fn) => { try { return fn(); } catch (e) { return null; } };
    const daily = DAILY.map(([title, difficulty, p]) => ({ p, t: E.addTask(st, { title, difficulty, recurrence: 'daily' }, { today: start }).task }));
    const weekly = WEEKLY.map(([title, difficulty, p]) => ({ p, t: E.addTask(st, { title, difficulty, recurrence: 'weekly' }, { today: start }).task }));
    const pendingOnce = [];
    const abs = [`${Y - 1}-08-04`, `${Y - 1}-08-22`];        // انقطاع 19 يوماً → يمكن فتح Phoenix
    const missing = [`${Y}-04-10`, `${Y}-04-14`];
    let day = start, milestoneDone = false;
    const wkItems = ['مراجعة قواعد البيانات', 'حل 3 تمارين Java', 'ساعتا ألمانية', 'تمرين رياضي ×3', 'قراءة فصل'];
    const pendingWeekly = new Map();

    while (day <= today) {
      const o = { today: day };
      const dow = E.parseDate(day).getDay();
      const inGap = (day >= abs[0] && day <= abs[1]) || (day >= missing[0] && day <= missing[1]);
      const dom = +day.slice(8), month = +day.slice(5, 7), year = +day.slice(0, 4);
      const isProlog = false;

      /* تحديات وزعماء */
      if (dow === (st.settings.weekStart + 6) % 7) {          // آخر يوم في الأسبوع: تثبيت قائمة الأسبوع القادم
        const nextStart = E.addDays(day, 1);
        const items = wkItems.slice().sort(() => R() - 0.5).slice(0, 4 + Math.floor(R() * 2));
        const g = ok(() => E.createGoal(st, { type: 'weekly', title: 'تحدي أسبوع ' + nextStart, refDate: nextStart, items }, o));
        if (g) pendingWeekly.set(g.goal.id, R() < 0.78 ? 0.8 + R() * 0.2 : 0.3 + R() * 0.3);
      }
      if (dom === 1 && ((year === Y - 1 && month >= 1) || year === Y)) {
        ok(() => E.createGoal(st, { type: 'monthly', title: 'مشروع الشهر ' + day.slice(0, 7), criteria: 'إنجاز نسخة قابلة للعرض', refDate: day }, o));
        if ([1, 4, 7, 10].includes(month)) ok(() => E.createGoal(st, { type: 'quarterly', title: 'هدف الفصل ' + year + '-Q' + E.quarterOf(day), criteria: 'نشر المشروع مع توثيق كامل', refDate: day }, o));
        if (month === 1) ok(() => E.createGoal(st, { type: 'annual', title: 'إنهاء مشروع الخزانة الطبية ونشره', criteria: 'تطبيق يعمل + عرض أمام الأستاذ', seasonId: year === Y - 1 ? 'demo_s1' : 'demo_s2' }, o));
      }
      if (day === `${Y - 1}-02-01`) ok(() => E.addMilestone(st, { title: 'نشر أول مشروع', criteria: 'رابط GitHub عام', xp: 10 }, o));
      if (day === `${Y - 1}-03-01`) ok(() => E.addMilestone(st, { title: 'اجتياز امتحان Goethe A2', criteria: 'شهادة رسمية', xp: 50 }, o));
      if (day === `${Y}-02-01`) ok(() => E.addMilestone(st, { title: 'اجتياز امتحان Goethe B1', criteria: 'شهادة رسمية', xp: 50 }, o));

      if (!inGap) {
        /* مهام عرضية */
        if (R() < 0.12) {
          const [title, difficulty] = ONCE[Math.floor(R() * ONCE.length)];
          const t = ok(() => E.addTask(st, { title: title + ' #' + Math.floor(R() * 999), difficulty, recurrence: 'once', due: E.addDays(day, 2 + Math.floor(R() * 6)) }, o));
          if (t) pendingOnce.push(t.task);
        }
        if (R() < 0.012) {
          const t = ok(() => E.addTask(st, { title: 'إنجاز كبير ' + day, difficulty: R() < 0.2 ? 'legendary' : 'epic', kind: 'exceptional', recurrence: 'once' }, o));
          if (t) pendingOnce.push(t.task);
        }
        const active = R() < 0.82;
        if (active) {
          for (const { p, t } of daily) if (R() < p * 0.4) ok(() => E.completeTask(st, t.id, o));
          for (const { p, t } of weekly) if (R() < p * 0.22) ok(() => E.completeTask(st, t.id, o));
          for (let i = pendingOnce.length - 1; i >= 0; i--) if (R() < 0.35) { const t = pendingOnce[i]; if (ok(() => E.completeTask(st, t.id, o))) pendingOnce.splice(i, 1); }
        }
        /* تحدي الأسبوع الجاري */
        for (const g of st.goals) if (g.type === 'weekly' && g.status !== 'done' && g.start <= day && day <= g.end && pendingWeekly.has(g.id)) {
          const want = pendingWeekly.get(g.id);
          const pending = g.items.filter((x) => !x.done);
          if (pending.length && R() < 0.5 && g.items.filter((x) => x.done).length / g.items.length < want) ok(() => E.toggleWeeklyItem(st, g.id, pending[0].id, true, o));
        }
        /* زعماء */
        for (const g of st.goals) if (g.status !== 'done' && g.type !== 'weekly' && g.type !== 'annual' && g.start <= day && day <= g.end) {
          const nearEnd = day >= E.addDays(g.end, -6);
          if (nearEnd && R() < 0.2 && R() < (g.type === 'monthly' ? 0.62 : 0.55)) ok(() => E.completeGoal(st, g.id, o));
        }
        if (day === `${Y - 1}-12-20`) { const a = st.goals.find((g) => g.type === 'annual' && g.seasonId === 'demo_s1'); if (a) ok(() => E.completeGoal(st, a.id, o)); }
        for (const m of st.milestones) if (m.status === 'pending' && day > m.createdAt && R() < 0.01) ok(() => E.completeMilestone(st, m.id, o));
        if (!milestoneDone && day === `${Y - 1}-10-05`) {
          const t = daily[0].t, c = st.completions.filter((x) => x.taskId === t.id && !x.reverted).pop();
          if (c) { ok(() => E.revertCompletion(st, c.id, 'سجلتها بالخطأ ليوم آخر', o)); milestoneDone = true; }
        }
      }
      day = E.addDays(day, 1);
    }
    ok(() => E.unlockManualAchievement(st, 'code_architect', 'أنهيت تطبيق الخزانة الطبية', { today }));
    /* شراء من متجر الإرث بعد الإغلاق */
    ok(() => E.buyItem(st, 'title_veteran', { today }));
    ok(() => E.equipItem(st, 'title_veteran', { today }));
    return st;
  }
  return { generate };
});
