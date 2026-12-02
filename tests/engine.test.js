'use strict';
// المنطقة الزمنية المحلية للمستخدم (الجزائر UTC+1) — تُضبط قبل أي استخدام لـ Date
process.env.TZ = 'Africa/Algiers';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');

const S = (today) => E.createState({ today });
const addT = (st, today, o) => E.addTask(st, Object.assign({ title: 'مهمة ' + Math.random(), difficulty: 'normal', kind: 'routine', recurrence: 'once' }, o), { today }).task;
const done = (st, task, today, date) => E.completeTask(st, task.id, { today, date });
const sx = (st) => E.seasonXP(st, st.currentSeasonId);
const throwsAr = (fn, re) => assert.throws(fn, (e) => e.name === 'LegacyError' && (!re || re.test(e.message)));
/* منح مباشر في السجل لاختبار حالات يصعب الوصول إليها (بيانات، لا منطق) */
function seed(st, amount, date, kind) {
  const s = E.seasonForDate(st, date) || E.currentSeason(st);
  st.ledger.push({ id: E.uid('x'), ts: new Date().toISOString(), date, seasonId: s.id, kind: kind || 'milestone', amount, label: 'seed' });
}

/* ─────────── الرتب ─────────── */
test('حدود الرتب: 599/600 و1099/1100 وهكذا لكل الرتب', () => {
  const cases = [[0, 'bronze'], [599, 'bronze'], [600, 'silver'], [1099, 'silver'], [1100, 'gold'], [1699, 'gold'], [1700, 'platinum'], [2399, 'platinum'], [2400, 'diamond'], [3199, 'diamond'], [3200, 'master'], [4199, 'master'], [4200, 'grandmaster'], [5499, 'grandmaster'], [5500, 'legendary'], [99999, 'legendary']];
  for (const [xp, id] of cases) assert.equal(E.rankInfo(xp).rank.id, id, `XP ${xp}`);
});
test('الرتبة: النقاط المتبقية للرتبة التالية', () => {
  assert.equal(E.rankInfo(599).remaining, 1);
  assert.equal(E.rankInfo(0).remaining, 600);
  assert.equal(E.rankInfo(5500).next, null);
});
test('المتوسط الشهري التقريبي يطابق جدول الوثيقة', () => {
  const doc = { silver: 50, gold: 92, platinum: 142, diamond: 200, master: 267, grandmaster: 350, legendary: 459 };
  for (const r of E.RANKS.slice(1)) assert.equal(E.monthlyAverageFor(r.min), doc[r.id], r.id);
});
test('رموز الإرث حسب الرتبة النهائية تطابق الوثيقة', () => {
  assert.deepEqual(E.RANKS.map((r) => r.tokens), [1, 2, 3, 4, 5, 7, 9, 12]);
});

/* ─────────── المستوى ─────────── */
test('المستوى: المعادلة وحدودها (99/100، 224/225 ...)', () => {
  assert.equal(E.levelForXp(0), 1); assert.equal(E.levelForXp(99), 1); assert.equal(E.levelForXp(100), 2);
  assert.equal(E.levelForXp(224), 2); assert.equal(E.levelForXp(225), 3);
  assert.equal(E.levelForXp(1799), 9); assert.equal(E.levelForXp(1800), 10);
  for (let L = 1; L < 120; L++) {
    assert.equal(E.totalXpForLevel(L + 1) - E.totalXpForLevel(L), 100 + 25 * (L - 1));
    assert.equal(E.levelForXp(E.totalXpForLevel(L)), L);
    assert.equal(E.levelForXp(E.totalXpForLevel(L + 1) - 1), L);
  }
});
test('المستوى: صفوف جدول الوثيقة 1–10 تطابق المعادلة', () => {
  const doc = { 1: 0, 2: 100, 3: 225, 4: 375, 5: 550, 6: 750, 7: 975, 8: 1225, 9: 1500, 10: 1800 };
  for (const [L, v] of Object.entries(doc)) assert.equal(E.totalXpForLevel(+L), v);
});
test('تعارض معروف في الوثيقة: صفوف 15/20/25/30 تخالف معادلتها (التطبيق يتبع المعادلة)', () => {
  const doc = { 15: 3900, 20: 6875, 25: 10475, 30: 14700 };
  const mismatched = Object.keys(doc).filter((L) => E.totalXpForLevel(+L) !== doc[L]).map(Number);
  assert.deepEqual(mismatched, [15, 20, 25, 30]);
  assert.deepEqual([15, 20, 25, 30].map(E.totalXpForLevel), [3675, 6175, 9300, 13050]);
});
test('ألقاب المستوى', () => {
  const t = (L) => E.levelTitle(L);
  assert.deepEqual([1, 4, 5, 9, 10, 14, 15, 19, 20, 24, 25, 29, 30, 39, 40, 49, 50, 80].map(t),
    ['Rookie', 'Rookie', 'Apprentice', 'Apprentice', 'Adventurer', 'Adventurer', 'Veteran', 'Veteran', 'Elite', 'Elite', 'Champion', 'Champion', 'Conqueror', 'Conqueror', 'Immortal', 'Immortal', 'Eternal', 'Eternal']);
});

/* ─────────── التواريخ والتوقيت المحلي ─────────── */
test('التوقيت المحلي: منتصف الليل المحلي يختلف عن UTC', () => {
  assert.equal(E.todayStr(new Date('2026-12-31T23:30:00Z')), '2027-01-01'); // 00:30 بتوقيت الجزائر
  assert.equal(E.todayStr(new Date('2027-01-01T00:30:00+01:00')), '2027-01-01');
  assert.equal(E.todayStr(new Date('2027-01-01T23:59:00+01:00')), '2027-01-01');
  assert.equal(E.todayStr(new Date('2027-01-02T00:00:00+01:00')), '2027-01-02');
});
test('حدود الأسبوع والشهر والفصل والسنة (بما فيها سنة كبيسة)', () => {
  const st = S('2027-03-03');
  assert.equal(new Date(2027, 2, 7).getDay(), 0);
  assert.equal(E.weekStartOf('2027-03-07', 0), '2027-03-07');
  assert.equal(E.weekStartOf('2027-03-06', 0), '2027-02-28');
  assert.equal(E.weekStartOf('2027-03-07', 6), '2027-03-06');
  assert.deepEqual(E.goalPeriod(st, 'monthly', '2027-02-15'), { start: '2027-02-01', end: '2027-02-28', key: '2027-02' });
  assert.equal(E.goalPeriod(st, 'monthly', '2028-02-10').end, '2028-02-29');
  assert.deepEqual(E.goalPeriod(st, 'quarterly', '2027-03-31'), { start: '2027-01-01', end: '2027-03-31', key: '2027-Q1' });
  assert.deepEqual(E.goalPeriod(st, 'quarterly', '2027-04-01'), { start: '2027-04-01', end: '2027-06-30', key: '2027-Q2' });
  assert.equal(E.goalPeriod(st, 'quarterly', '2027-12-31').end, '2027-12-31');
  assert.equal(E.addDays('2027-12-31', 1), '2028-01-01');
  assert.equal(E.addDays('2028-02-28', 1), '2028-02-29');
  throwsAr(() => E.parseDate('2027-02-30'));
});

/* ─────────── نقاط المهام والحد اليومي ─────────── */
test('قيم الصعوبات: 2/5/10/20/40', () => {
  assert.deepEqual(E.DIFF_ORDER.map((d) => E.DIFFICULTIES[d].xp), [2, 5, 10, 20, 40]);
});
test('إكمال مهمة يمنح XP للموسم والمدى الدائم معاً', () => {
  const st = S('2027-03-03');
  const r = done(st, addT(st, '2027-03-03', { difficulty: 'hard' }), '2027-03-03');
  assert.equal(r.awarded, 10); assert.equal(sx(st), 10); assert.equal(E.lifetimeXP(st), 10);
});
test('الحد اليومي 20 XP: الثالثة بعد 10+10 تُسجَّل مكتملة بلا XP ويظهر غير المحتسب', () => {
  const st = S('2027-03-03');
  const rs = [1, 2, 3].map(() => done(st, addT(st, '2027-03-03', { difficulty: 'hard' }), '2027-03-03'));
  assert.deepEqual(rs.map((r) => r.awarded), [10, 10, 0]);
  assert.equal(rs[2].notCounted, 10); assert.equal(rs[1].capReached, true);
  const di = E.dayInfo(st, '2027-03-03');
  assert.equal(di.used, 20); assert.equal(di.uncounted, 10); assert.equal(di.tasksDone, 3); assert.equal(sx(st), 20);
});
test('الحد اليومي: احتساب جزئي عند تجاوز الحد (15 + 10 → 5)', () => {
  const st = S('2027-03-03');
  [1, 2, 3].forEach(() => done(st, addT(st, '2027-03-03', { difficulty: 'normal' }), '2027-03-03'));
  const r = done(st, addT(st, '2027-03-03', { difficulty: 'hard' }), '2027-03-03');
  assert.equal(r.awarded, 5); assert.equal(r.notCounted, 5); assert.equal(sx(st), 20);
});
test('الحد اليومي يُصفَّر مع اليوم التالي', () => {
  const st = S('2027-03-03');
  done(st, addT(st, '2027-03-03', { difficulty: 'epic', kind: 'routine' }), '2027-03-03');
  assert.equal(done(st, addT(st, '2027-03-03', { difficulty: 'hard' }), '2027-03-03').awarded, 0);
  const t2 = addT(st, '2027-03-04', { difficulty: 'hard' });
  assert.equal(done(st, t2, '2027-03-04').awarded, 10);
  assert.equal(E.capUsed(st, '2027-03-03'), 20); assert.equal(E.capUsed(st, '2027-03-04'), 10);
});
test('المهمة الاستثنائية (Epic/Legendary) خارج الحد اليومي؛ ولا تُسمح بصعوبة أقل', () => {
  const st = S('2027-03-03');
  [1, 2].forEach(() => done(st, addT(st, '2027-03-03', { difficulty: 'hard' }), '2027-03-03'));
  const r = done(st, addT(st, '2027-03-03', { difficulty: 'legendary', kind: 'exceptional' }), '2027-03-03');
  assert.equal(r.awarded, 40); assert.equal(E.capUsed(st, '2027-03-03'), 20);
  throwsAr(() => addT(st, '2027-03-03', { difficulty: 'hard', kind: 'exceptional' }), /Epic/);
});
test('لا نقاط مكررة: إكمال نفس الحدوث مرتين مرفوض؛ اليومية تتكرر كل يوم', () => {
  const st = S('2027-03-03');
  const once = addT(st, '2027-03-03', { recurrence: 'once' });
  done(st, once, '2027-03-03'); throwsAr(() => done(st, once, '2027-03-04'), /مسجَّل/);
  const daily = addT(st, '2027-03-03', { recurrence: 'daily' });
  done(st, daily, '2027-03-03'); throwsAr(() => done(st, daily, '2027-03-03'));
  assert.equal(done(st, daily, '2027-03-04', '2027-03-04').awarded, 5);
  const weekly = addT(st, '2027-03-03', { recurrence: 'weekly' });
  done(st, weekly, '2027-03-03'); throwsAr(() => done(st, weekly, '2027-03-05')); // نفس الأسبوع
  assert.equal(done(st, weekly, '2027-03-08', '2027-03-08').awarded, 5);
});
test('لا تواريخ مستقبلية ولا قبل إنشاء المهمة ولا خارج الموسم', () => {
  const st = S('2027-03-03');
  const t = addT(st, '2027-03-03', {});
  throwsAr(() => done(st, t, '2027-03-03', '2027-03-04'), /مستقبلي/);
  throwsAr(() => done(st, t, '2027-03-03', '2027-03-02'), /قبل إنشاء/);
  const t2 = addT(st, '2027-03-03', { recurrence: 'daily' });
  assert.ok(done(st, t2, '2027-03-03', '2027-03-03'));
});
test('تحذير عند تكرار عنوان مهمة نشطة', () => {
  const st = S('2027-03-03');
  E.addTask(st, { title: 'ألماني', difficulty: 'easy' }, { today: '2027-03-03' });
  const r = E.addTask(st, { title: '  ألماني ', difficulty: 'easy' }, { today: '2027-03-03' });
  assert.equal(r.warnings.length, 1);
});
test('حذف المهمة يحفظ سجل النقاط (أرشفة) ويحذف نهائياً ما لا إنجاز له', () => {
  const st = S('2027-03-03');
  const a = addT(st, '2027-03-03', {}), b = addT(st, '2027-03-03', {});
  done(st, a, '2027-03-03');
  assert.equal(E.deleteTask(st, a.id, { today: '2027-03-03' }).archived, true);
  assert.equal(E.deleteTask(st, b.id, { today: '2027-03-03' }).archived, false);
  assert.equal(sx(st), 5); assert.deepEqual(E.verifyIntegrity(st), []);
});
test('تصحيح خطأ: إلغاء إنجاز بمعاملة موثقة (لا حذف صامت) ويحرر الحد', () => {
  const st = S('2027-03-03');
  const t = addT(st, '2027-03-03', { difficulty: 'hard' });
  const r = done(st, t, '2027-03-03');
  throwsAr(() => E.revertCompletion(st, r.completion.id, '', { today: '2027-03-03' }), /سبب/);
  E.revertCompletion(st, r.completion.id, 'سجلتها بالخطأ', { today: '2027-03-03' });
  assert.equal(sx(st), 0); assert.equal(E.capUsed(st, '2027-03-03'), 0);
  assert.equal(st.ledger.length, 2); assert.equal(st.ledger[1].kind, 'correction'); assert.equal(st.ledger[1].note, 'سجلتها بالخطأ');
  assert.equal(done(st, t, '2027-03-03').awarded, 10);
  throwsAr(() => E.revertCompletion(st, r.completion.id, 'مرة ثانية', { today: '2027-03-03' }));
  assert.deepEqual(E.verifyIntegrity(st), []);
});
test('التصحيح اليدوي: خصم فقط وبسبب، ولا يجعل XP سالباً', () => {
  const st = S('2027-03-03');
  seed(st, 50, '2027-03-03');
  throwsAr(() => E.addCorrection(st, { amount: 10, reason: 'سبب' }, { today: '2027-03-03' }), /سالبة/);
  throwsAr(() => E.addCorrection(st, { amount: -10, reason: '' }, { today: '2027-03-03' }), /سبب/);
  throwsAr(() => E.addCorrection(st, { amount: -60, reason: 'كثير' }, { today: '2027-03-03' }), /سالباً/);
  E.addCorrection(st, { amount: -10, reason: 'احتساب زائد' }, { today: '2027-03-03' });
  assert.equal(sx(st), 40);
});

/* ─────────── التحدي الأسبوعي ─────────── */
const WK = '2027-03-07'; // الأحد 7 مارس 2027 (بداية الأسبوع)
function weekly(st, items, today) {
  return E.createGoal(st, { type: 'weekly', title: 'أسبوع', refDate: WK, items: Array.from({ length: items }, (_, i) => 'م' + i) }, { today: today || '2027-03-03' }).goal;
}
const tick = (st, g, n, today) => g.items.slice(0, n).map((it) => E.toggleWeeklyItem(st, g.id, it.id, true, { today: today || WK }));
test('التحدي الأسبوعي: 4 من 5 (80%) → +10 XP؛ 3 من 5 (60%) → لا شيء', () => {
  const a = S('2027-03-03'), ga = weekly(a, 5); tick(a, ga, 3);
  assert.equal(sx(a), 0); assert.equal(E.goalStatus(ga, WK), 'inprogress');
  tick(a, ga, 4);
  assert.equal(sx(a), 10); assert.equal(ga.status, 'done');
});
test('التحدي الأسبوعي: حد 70% بالضبط (7 من 10 ✓، 6 من 10 ✗) ولا مكافأة مكررة', () => {
  const st = S('2027-03-03'), g = weekly(st, 10);
  tick(st, g, 6); assert.equal(sx(st), 0);
  tick(st, g, 7); assert.equal(sx(st), 10);
  tick(st, g, 10); assert.equal(sx(st), 10);
  assert.equal(E.weeklyNeeded(10), 7); assert.equal(E.weeklyNeeded(5), 4); assert.equal(E.weeklyNeeded(3), 3); assert.equal(E.weeklyNeeded(1), 1);
  throwsAr(() => E.toggleWeeklyItem(st, g.id, g.items[0].id, false, { today: WK }), /لا يمكن التراجع/);
});
test('التحدي الأسبوعي: لا تثبيت بعد بداية الأسبوع، ولا تعديل القائمة، ولا تسجيل خارج الأسبوع', () => {
  const st = S('2027-03-03');
  throwsAr(() => weekly(st, 5, WK), /قبل بدايته/);
  throwsAr(() => weekly(st, 5, '2027-03-09'), /(قبل بدايته|انتهت)/);
  const g = weekly(st, 5);
  E.updateGoal(st, g.id, { items: ['س', 'ص'] }, { today: '2027-03-06' }); assert.equal(g.items.length, 2);
  throwsAr(() => E.updateGoal(st, g.id, { items: ['ع'] }, { today: WK }), /مثبَّتة/);
  throwsAr(() => E.toggleWeeklyItem(st, g.id, g.items[0].id, true, { today: '2027-03-06' }), /لم يبدأ/);
  throwsAr(() => E.toggleWeeklyItem(st, g.id, g.items[0].id, true, { today: '2027-03-14' }), /انتهى/);
});
test('تحدٍّ واحد لكل أسبوع؛ والنسبة تُحسب من القائمة المثبتة', () => {
  const st = S('2027-03-03'); weekly(st, 5);
  throwsAr(() => weekly(st, 4), /بالفعل/);
});
test('المكافآت الإضافية خارج سقف 20 XP اليومي', () => {
  const st = S('2027-03-03'), g = weekly(st, 2);
  [1, 2].forEach(() => done(st, addT(st, WK, { difficulty: 'epic' }), WK));   // 20 XP روتينية
  assert.equal(E.capUsed(st, WK), 20);
  tick(st, g, 2);                                                            // +10 خارج الحد
  const di = E.dayInfo(st, WK);
  assert.equal(di.routineXP, 20); assert.equal(di.bonusXP, 10); assert.equal(di.total, 30); assert.equal(di.used, 20);
});

/* ─────────── الزعماء والمحطات ─────────── */
test('الزعماء: الإتمام الكامل فقط (30/50/100)، ولا تكرار، وفترة واحدة لكل نوع', () => {
  const st = S('2027-03-03');
  const mk = (type, extra) => E.createGoal(st, Object.assign({ type, title: type, criteria: 'معيار واضح' }, extra), { today: '2027-03-03' }).goal;
  const m = mk('monthly'), q = mk('quarterly'), a = mk('annual');
  assert.equal(sx(st), 0);
  E.completeGoal(st, m.id, { today: '2027-03-10' }); E.completeGoal(st, q.id, { today: '2027-03-10' }); E.completeGoal(st, a.id, { today: '2027-03-10' });
  assert.equal(sx(st), 30 + 50 + 100 + 40); // + إنجاز Mountain Conqueror (Epic = 40)
  throwsAr(() => E.completeGoal(st, m.id, { today: '2027-03-11' }), /مكتمل/);
  throwsAr(() => mk('monthly'), /بالفعل/);
  assert.ok(mk('monthly', { refDate: '2027-04-05' }));
});
test('الزعيم الذي انتهت فترته لا يُكافأ ولا يُعدَّل بأثر رجعي', () => {
  const st = S('2027-03-03');
  const g = E.createGoal(st, { type: 'monthly', title: 'ش', criteria: 'ج' }, { today: '2027-03-03' }).goal;
  assert.equal(E.goalStatus(g, '2027-04-01'), 'failed');
  throwsAr(() => E.completeGoal(st, g.id, { today: '2027-04-01' }), /انتهت/);
  throwsAr(() => E.updateGoal(st, g.id, { criteria: 'أسهل', note: 'سبب' }, { today: '2027-04-01' }), /بأثر رجعي/);
  assert.equal(sx(st), 0);
});
test('تعديل هدف بدأ يتطلب سبباً ويُسجَّل؛ والمكتمل مقفل؛ والمبدوء لا يُحذف', () => {
  const st = S('2027-03-03');
  const g = E.createGoal(st, { type: 'annual', title: 'ع', criteria: 'ج' }, { today: '2027-03-03' }).goal;
  throwsAr(() => E.updateGoal(st, g.id, { criteria: 'جديد' }, { today: '2027-03-04' }), /سبب/);
  E.updateGoal(st, g.id, { criteria: 'جديد', note: 'تغيّرت ظروفي' }, { today: '2027-03-04' });
  assert.equal(g.edits.length, 1); assert.equal(g.edits[0].from, 'ج'); assert.equal(g.criteria, 'جديد');
  throwsAr(() => E.deleteGoal(st, g.id, { today: '2027-03-04' }), /تُحذف/);
  E.completeGoal(st, g.id, { today: '2027-03-05' });
  throwsAr(() => E.updateGoal(st, g.id, { criteria: 'x', note: 'abc' }, { today: '2027-03-05' }), /مقفل/);
});
test('زعيم الفصل والزعيم الشهري بدون معيار نجاح مرفوضان', () => {
  const st = S('2027-03-03');
  throwsAr(() => E.createGoal(st, { type: 'quarterly', title: 'ف', criteria: '' }, { today: '2027-03-03' }), /معيار/);
});
test('المحطات: 10–100 XP، تُعتمد مسبقاً (ليس في يوم الاعتماد)، ولا تُكافأ مرتين', () => {
  const st = S('2027-03-03');
  throwsAr(() => E.addMilestone(st, { title: 'م', criteria: 'ج', xp: 5 }, { today: '2027-03-03' }));
  throwsAr(() => E.addMilestone(st, { title: 'م', criteria: 'ج', xp: 101 }, { today: '2027-03-03' }));
  const m = E.addMilestone(st, { title: 'نشر مشروع', criteria: 'رابط منشور', xp: 10 }, { today: '2027-03-03' }).milestone;
  throwsAr(() => E.completeMilestone(st, m.id, { today: '2027-03-03' }), /مسبقاً/);
  E.completeMilestone(st, m.id, { today: '2027-03-04' }); assert.equal(sx(st), 10);
  throwsAr(() => E.completeMilestone(st, m.id, { today: '2027-03-05' }), /مرتين/);
});

/* ─────────── الإنجازات ─────────── */
test('First Blood عند المهمة العاشرة فقط (+5) وتُمنح مرة واحدة', () => {
  const st = S('2027-03-03');
  for (let i = 0; i < 9; i++) done(st, addT(st, '2027-03-03', { difficulty: 'easy' }), '2027-03-03');
  assert.equal(E.achievementCatalog(st).find((a) => a.id === 'first_blood').unlocked, false);
  const r = done(st, addT(st, '2027-03-03', { difficulty: 'easy' }), '2027-03-03');
  assert.ok(r.events.some((e) => e.type === 'achievement' && e.id === 'first_blood'));
  assert.equal(st.achievements.unlocked.length, 1);
  assert.equal(sx(st), 25); // 10×2 = 20 (عند الحد تماماً) + 5 من First Blood
  done(st, addT(st, '2027-03-04', { difficulty: 'easy' }), '2027-03-04');
  assert.equal(st.achievements.unlocked.length, 1);
  assert.equal(st.achievements.unlocked[0].date, '2027-03-03'); assert.ok(st.achievements.unlocked[0].reason);
});
test('Consistent: 4 أسابيع متتالية ≥70% (+20)', () => {
  const st = S('2027-02-20');
  const starts = ['2027-03-07', '2027-03-14', '2027-03-21', '2027-03-28'];
  const gs = starts.map((s) => E.createGoal(st, { type: 'weekly', title: s, refDate: s, items: ['أ', 'ب'] }, { today: '2027-02-20' }).goal);
  gs.slice(0, 3).forEach((g, i) => tick(st, g, 2, starts[i]));
  assert.equal(st.achievements.unlocked.length, 0);
  tick(st, gs[3], 2, starts[3]);
  assert.ok(st.achievements.unlocked.some((u) => u.id === 'consistent'));
  assert.equal(sx(st), 4 * 10 + 20);
});
test('Consistent: انقطاع أسبوع في المنتصف يكسر التتابع', () => {
  const st = S('2027-02-20');
  const starts = ['2027-03-07', '2027-03-14', '2027-03-28', '2027-04-04'];
  const gs = starts.map((s) => E.createGoal(st, { type: 'weekly', title: s, refDate: s, items: ['أ'] }, { today: '2027-02-20' }).goal);
  gs.forEach((g, i) => tick(st, g, 1, starts[i]));
  assert.equal(st.achievements.unlocked.length, 0); assert.equal(E.longestWeeklyRun(st), 2);
});
test('Phoenix: انقطاع 14 يوماً ثم أسبوع ناجح؛ 13 يوماً لا تكفي', () => {
  const mk = (gapEnd) => {
    const st = S('2027-02-01');
    const t = addT(st, '2027-02-01', { recurrence: 'daily', difficulty: 'easy' });
    E.createGoal(st, { type: 'weekly', title: 'ع', refDate: WK, items: ['أ'] }, { today: '2027-02-20' });
    done(st, t, '2027-02-10', '2027-02-10');
    done(st, t, gapEnd, gapEnd);
    return st;
  };
  const a = mk('2027-02-24'); // أيام الانقطاع بينهما: 13
  E.toggleWeeklyItem(a, a.goals[0].id, a.goals[0].items[0].id, true, { today: WK });
  assert.equal(a.achievements.unlocked.some((u) => u.id === 'phoenix'), false);
  const b = mk('2027-02-25'); // 14 يوماً
  E.toggleWeeklyItem(b, b.goals[0].id, b.goals[0].items[0].id, true, { today: WK });
  assert.equal(b.achievements.unlocked.some((u) => u.id === 'phoenix'), true);
});
test('Phoenix: لا يُفتح بلا انقطاع حقيقي ولا بأسبوع ناجح سبق الانقطاع', () => {
  const st = S('2027-02-01');
  const t = addT(st, '2027-02-01', { recurrence: 'daily', difficulty: 'easy' });
  const g = E.createGoal(st, { type: 'weekly', title: 'ع', refDate: WK, items: ['أ'] }, { today: '2027-02-20' }).goal;
  done(st, t, '2027-03-01', '2027-03-01');
  E.toggleWeeklyItem(st, g.id, g.items[0].id, true, { today: WK });
  done(st, t, '2027-03-30', '2027-03-30'); // انقطاع بعد الأسبوع الناجح — لا يكفي
  assert.equal(st.achievements.unlocked.some((u) => u.id === 'phoenix'), false);
});
test('Legendary Mindset عند 5500 + ترقية رتبة Legendary + حدث الترقية', () => {
  const st = S('2027-03-03');
  seed(st, 5495, '2027-03-03');
  const r = done(st, addT(st, '2027-03-03', { difficulty: 'normal' }), '2027-03-03');
  assert.equal(E.rankInfo(sx(st)).rank.id, 'legendary');
  assert.ok(r.events.some((e) => e.type === 'rankUp' && e.to === 'legendary'));
  assert.ok(r.events.some((e) => e.type === 'achievement' && e.id === 'legendary_mindset'));
  assert.equal(sx(st), 5500 + 75);
});
test('الإنجازات اليدوية/المخصصة: سبب إلزامي، مرة واحدة، مكافأة حسب الندرة', () => {
  const st = S('2027-03-03');
  throwsAr(() => E.unlockManualAchievement(st, 'german_master', '', { today: '2027-03-03' }), /سبب/);
  E.unlockManualAchievement(st, 'german_master', 'اجتزت B1', { today: '2027-03-03' });
  assert.equal(sx(st), 40);
  throwsAr(() => E.unlockManualAchievement(st, 'german_master', 'ثانية', { today: '2027-03-04' }), /مفتوح/);
  throwsAr(() => E.unlockManualAchievement(st, 'first_blood', 'غش', { today: '2027-03-04' }), /تلقائياً/);
  const c = E.addCustomAchievement(st, { name: 'ماراثون', desc: 'جري 10كم', rarity: 'uncommon' }, { today: '2027-03-03' }).achievement;
  E.unlockManualAchievement(st, c.id, 'ركضت', { today: '2027-03-04' }); assert.equal(sx(st), 50);
});
test('مكافأة الإنجاز تُضاف إلى Season XP وLifetime XP', () => {
  const st = S('2027-03-03');
  E.unlockManualAchievement(st, 'code_architect', 'بنيت مشروعاً', { today: '2027-03-03' });
  assert.equal(sx(st), 20); assert.equal(E.lifetimeXP(st), 20);
});

/* ─────────── المواسم والإرث ─────────── */
test('إغلاق الموسم: لقطة نهائية + رموز + Season XP يعود صفراً + Lifetime والمستوى باقيان', () => {
  const st = S('2027-12-30');
  seed(st, 2650, '2027-12-30');
  const lvl = E.levelInfo(E.lifetimeXP(st)).level;
  const r = E.addTask(st, { title: 'x', difficulty: 'easy' }, { today: '2028-01-01' });
  assert.ok(r.events.some((e) => e.type === 'seasonClosed' && e.tokens === 5 && e.rank === 'diamond'));
  const s1 = st.seasons[0];
  assert.equal(s1.closed, true); assert.equal(s1.snapshot.seasonXP, 2650); assert.equal(s1.snapshot.rankName, 'Diamond');
  assert.equal(E.tokenBalance(st), 5);
  const s2 = E.currentSeason(st);
  assert.equal(s2.name, 'Season 2'); assert.equal(s2.start, '2028-01-01'); assert.equal(s2.end, '2028-12-31');
  assert.equal(sx(st), 0); assert.equal(E.rankInfo(sx(st)).rank.id, 'bronze');
  assert.equal(E.lifetimeXP(st), 2650); assert.equal(E.levelInfo(E.lifetimeXP(st)).level, lvl);
  assert.equal(E.seasonXP(st, s1.id), 2650); // سجل Diamond محفوظ
  assert.deepEqual(E.verifyIntegrity(st), []);
});
test('رموز كل رتبة نهائية تُمنح عند الإغلاق', () => {
  for (const r of E.RANKS) {
    const st = S('2027-12-30'); seed(st, r.min, '2027-12-30');
    E.addTask(st, { title: 'x', difficulty: 'easy' }, { today: '2028-01-02' });
    assert.equal(E.tokenBalance(st), r.tokens, r.id);
  }
});
test('Prologue: لا رموز، تُغلق وتبدأ Season 1 بصفر، والمدى الدائم يحتفظ بنقاطها', () => {
  const st = S('2026-12-02');
  assert.equal(E.currentSeason(st).type, 'prologue');
  seed(st, 120, '2026-12-02');
  E.addTask(st, { title: 'x', difficulty: 'easy' }, { today: '2027-01-01' });
  assert.equal(E.tokenBalance(st), 0); assert.equal(E.currentSeason(st).name, 'Season 1');
  assert.equal(sx(st), 0); assert.equal(E.lifetimeXP(st), 120); assert.equal(E.currentSeason(st).start, '2027-01-01');
});
test('الإغلاق المبكر: ينتهي اليوم ويبدأ الموسم الجديد غداً', () => {
  const st = S('2027-06-15');
  seed(st, 700, '2027-06-15');
  const t = addT(st, '2027-06-15', {});
  const r = E.closeSeason(st, { today: '2027-06-15' });
  assert.ok(r.events.some((e) => e.type === 'seasonClosed' && !e.auto));
  assert.equal(st.seasons[0].end, '2027-06-15'); assert.equal(st.seasons[0].originalEnd, '2027-12-31');
  assert.equal(E.currentSeason(st).start, '2027-06-16'); assert.equal(E.tokenBalance(st), 2);
  throwsAr(() => done(st, t, '2027-06-15'), /(لم يبدأ|خارج)/);
  assert.ok(done(st, t, '2027-06-16', '2027-06-16'));
});
test('الموسم المغلق مؤرشف: لا تصحيح لإنجازاته ولا تعديل لتواريخه', () => {
  const st = S('2027-03-03');
  const r = done(st, addT(st, '2027-03-03', {}), '2027-03-03');
  E.closeSeason(st, { today: '2027-03-04' });
  throwsAr(() => E.revertCompletion(st, r.completion.id, 'خطأ', { today: '2027-03-05' }), /مُغلق/);
  throwsAr(() => E.updateSeason(st, st.seasons[0].id, { end: '2027-12-30' }, { today: '2027-03-05' }), /مؤرشف/);
});
test('مواسم مستقبلية: إضافة وتعديل دون تأثير على القديم، ومنع التداخل', () => {
  const st = S('2027-03-03');
  throwsAr(() => E.addSeason(st, { name: 'تداخل', start: '2027-06-01', end: '2028-01-31' }, { today: '2027-03-03' }), /تتداخل/);
  const s = E.addSeason(st, { name: 'Season X', start: '2030-01-01', end: '2030-12-31' }, { today: '2027-03-03' }).season;
  E.updateSeason(st, s.id, { end: '2030-11-30' }, { today: '2027-03-03' });
  assert.equal(E.seasonStatus(st, s), 'upcoming');
  E.deleteSeason(st, s.id, { today: '2027-03-03' }); assert.equal(st.seasons.length, 1);
  seed(st, 10, '2027-03-03');
  throwsAr(() => E.updateSeason(st, st.currentSeasonId, { start: '2027-04-01' }, { today: '2027-03-03' }), /إنجازات/);
});
test('متجر الرموز: لا رصيد سالب ولا شراء مكرر، والسجل يظهر الكسب والإنفاق', () => {
  const st = S('2027-12-30'); seed(st, 2650, '2027-12-30');
  E.addTask(st, { title: 'x', difficulty: 'easy' }, { today: '2028-01-01' });
  E.buyItem(st, 'title_veteran', { today: '2028-01-01' });
  assert.equal(E.tokenBalance(st), 3);
  throwsAr(() => E.buyItem(st, 'title_veteran', { today: '2028-01-01' }), /تملك/);
  throwsAr(() => E.buyItem(st, 'frame_special', { today: '2028-01-01' }), /غير كافٍ/);
  E.buyItem(st, 'badge_prev', { today: '2028-01-01' }); assert.equal(E.tokenBalance(st), 0);
  E.equipItem(st, 'title_veteran', { today: '2028-01-01' }); assert.equal(st.tokens.equipped.title, 'title_veteran');
  assert.deepEqual(st.tokens.ledger.map((t) => t.amount), [5, -2, -3]);
  assert.deepEqual(E.SHOP.map((s) => s.cost), [2, 3, 5, 7, 10, 12]);
});

/* ─────────── السلامة والنسخ الاحتياطي ─────────── */
function sample() {
  const st = S('2027-03-03');
  [1, 2, 3].forEach(() => done(st, addT(st, '2027-03-03', { difficulty: 'hard' }), '2027-03-03'));
  E.createGoal(st, { type: 'monthly', title: 'ش', criteria: 'ج' }, { today: '2027-03-03' });
  E.unlockManualAchievement(st, 'code_architect', 'سبب', { today: '2027-03-03' });
  return st;
}
test('verifyIntegrity: سجل سليم، وكشف المكرر والتجاوز والتلاعب باللقطة', () => {
  const st = sample(); assert.deepEqual(E.verifyIntegrity(st), []);
  const dup = E.clone(st); dup.ledger.push(Object.assign({}, dup.ledger.find((e) => e.key)));
  assert.ok(E.verifyIntegrity(dup).some((p) => /مكرر/.test(p)));
  const over = E.clone(st); over.ledger.find((e) => e.capDate).amount = 15;
  assert.ok(E.verifyIntegrity(over).some((p) => /الحد اليومي/.test(p)));
  const snap = E.clone(st); E.closeSeason(snap, { today: '2027-03-04' }); snap.seasons[0].snapshot.seasonXP = 999;
  assert.ok(E.verifyIntegrity(snap).some((p) => /لقطة/.test(p)));
});
test('تصدير/استيراد JSON يعيد الحالة نفسها، ويرفض الملفات التالفة', () => {
  const st = sample();
  const back = E.parseBackup(E.exportBackup(st));
  assert.deepEqual(back, JSON.parse(JSON.stringify(st)));
  throwsAr(() => E.parseBackup('{not json'), /JSON/);
  throwsAr(() => E.parseBackup('{"app":"x"}'), /ليس ملف/);
  throwsAr(() => E.parseBackup(JSON.stringify({ app: 'LEGACY SYSTEM', state: { schema: 1 } })), /غير مدعومة/);
  const bad = E.clone(st); bad.ledger[0].amount = 1.5;
  throwsAr(() => E.parseBackup(JSON.stringify({ app: 'LEGACY SYSTEM', schema: 2, state: bad })), /سلامة/);
});
test('دمج النسخ: يضيف الجديد بلا تكرار، ويرفض التعارض (تجاوز الحد اليومي)', () => {
  const base = S('2027-03-03');
  const a = E.clone(base), b = E.clone(base);
  const ta = addT(a, '2027-03-03', { difficulty: 'easy', title: 'A' }); done(a, ta, '2027-03-03');
  const tb = addT(b, '2027-03-04', { difficulty: 'easy', title: 'B' }); done(b, tb, '2027-03-04');
  const m = E.mergeStates(a, b);
  assert.equal(m.tasks.length, 2); assert.equal(m.ledger.length, 2); assert.equal(E.lifetimeXP(m), 4);
  assert.equal(E.mergeStates(m, b).ledger.length, 2); // لا تكرار عند الدمج ثانية
  const c = E.clone(base), d = E.clone(base);
  [1, 2].forEach(() => done(c, addT(c, '2027-03-03', { difficulty: 'hard' }), '2027-03-03'));
  [1, 2].forEach(() => done(d, addT(d, '2027-03-03', { difficulty: 'hard' }), '2027-03-03'));
  throwsAr(() => E.mergeStates(c, d), /تعذّر الدمج/);
});

/* ─────────── الدورة الكاملة (بند 14 في الوثيقة) ─────────── */
test('دورة كاملة: مهمة → XP → رتبة ومستوى → إنجاز → إغلاق موسم → موسم جديد مع بقاء Lifetime', () => {
  const st = S('2026-12-02');                                   // Prologue
  const t = addT(st, '2026-12-02', { title: 'دراسة الألمانية', difficulty: 'normal', recurrence: 'daily' });
  let ev = [];
  for (let d = 2; d <= 11; d++) {
    const day = '2026-12-' + String(d).padStart(2, '0');
    ev = ev.concat(done(st, t, day, day).events);
  }
  assert.equal(sx(st), 10 * 5 + 5);                             // 10 مهام + First Blood
  assert.ok(ev.some((e) => e.type === 'achievement' && e.id === 'first_blood'));
  assert.equal(E.levelInfo(E.lifetimeXP(st)).level, 1);
  seed(st, 60, '2026-12-11');                                   // 115 → المستوى 2
  assert.equal(E.levelInfo(E.lifetimeXP(st)).level, 2);
  const lifeBefore = E.lifetimeXP(st);
  // إغلاق Prologue تلقائياً ثم موسم رسمي
  const r = done(st, t, '2027-01-02', '2027-01-02');
  assert.ok(r.events.some((e) => e.type === 'seasonClosed'));
  assert.equal(E.currentSeason(st).name, 'Season 1');
  assert.equal(sx(st), 5); assert.equal(E.lifetimeXP(st), lifeBefore + 5);
  // موسم كامل ثم إغلاقه
  seed(st, 2500, '2027-06-01');                                 // → Diamond
  E.addTask(st, { title: 'x', difficulty: 'easy' }, { today: '2028-01-01' });
  assert.equal(E.seasonById(st, st.seasons.find((s) => s.name === 'Season 1').id).snapshot.rankId, 'diamond');
  assert.equal(E.tokenBalance(st), 5);
  assert.equal(sx(st), 0); assert.equal(E.lifetimeXP(st), lifeBefore + 5 + 2500);
  assert.deepEqual(E.verifyIntegrity(st), []);
});
