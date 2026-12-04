import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../lib/engine";
import { defaultData, mergeData, normalize, validateImport } from "../lib/model";
import * as A from "../lib/actions";

const NOW = new Date("2026-12-10T10:00:00Z");
const mk = (title: string, difficulty: E.Difficulty, kind: "routine" | "exceptional" = "routine") => {
  const r = A.addTask(defaultData(), { title, difficulty, kind }, NOW);
  return r.data;
};

test("XP لكل صعوبة", () => {
  assert.deepEqual(E.XP_BY_DIFFICULTY, { Easy: 2, Normal: 5, Hard: 10, Epic: 20, Legendary: 40 });
  assert.equal(A.addTask(defaultData(), { title: "x" }).data.tasks[0].xpExpected, 10); // الافتراضي Hard
});

test("حدود الرتب", () => {
  const cases: [number, string][] = [[0,"Bronze"],[599,"Bronze"],[600,"Silver"],[1099,"Silver"],[1100,"Gold"],[1699,"Gold"],[1700,"Platinum"],[2399,"Platinum"],[2400,"Diamond"],[3199,"Diamond"],[3200,"Master"],[4199,"Master"],[4200,"Grandmaster"],[5499,"Grandmaster"],[5500,"Legendary"]];
  for (const [xp, r] of cases) assert.equal(E.rankFromSeasonXp(xp), r, `${xp}`);
});

test("معادلة المستوى", () => {
  assert.equal(E.totalXpForLevel(1), 0);
  assert.equal(E.totalXpForLevel(2), 100);
  assert.equal(E.totalXpForLevel(3), 225);
  assert.equal(E.totalXpForLevel(4), 375);
  assert.equal(E.xpToNextLevel(3), 150);
  assert.equal(E.levelFromLifetimeXp(99), 1);
  assert.equal(E.levelFromLifetimeXp(100), 2);
  assert.equal(E.levelFromLifetimeXp(224), 2);
  assert.equal(E.levelFromLifetimeXp(225), 3);
  assert.equal(E.titleForLevel(4), "Rookie");
  assert.equal(E.titleForLevel(5), "Apprentice");
  assert.equal(E.titleForLevel(50), "Eternal");
});

test("إكمال مهمة يمنح XP مرة واحدة فقط (Idempotent)", () => {
  let d = mk("a", "Normal");
  const id = d.tasks[0].id;
  d = A.completeTask(d, id, NOW).data;
  assert.equal(A.lifetimeXp(d), 5);
  d = A.completeTask(d, id, NOW).data;
  d = A.completeTask(d, id, NOW).data;
  assert.equal(A.lifetimeXp(d), 5);
  assert.equal(d.ledger.length, 1);
});

test("السقف اليومي 20 والمكافآت خارجه، ولا نقاط سالبة", () => {
  let d = defaultData();
  for (let i = 0; i < 3; i++) d = A.addTask(d, { title: "h" + i, difficulty: "Hard" }, NOW).data;
  for (const t of d.tasks.map((x) => x.id)) d = A.completeTask(d, t, NOW).data;
  // 10 + 10 + 0 (الثالثة تتجاوز السقف)
  assert.equal(A.lifetimeXp(d), 20);
  const third = d.tasks[2];
  assert.equal(third.xpCounted, 0);
  assert.equal(third.xpUncounted, 10);
  assert.ok(d.ledger.every((e) => e.xp >= 0));
  // الاستثنائية خارج سقف الروتين
  d = A.addTask(d, { title: "ex", difficulty: "Epic", kind: "exceptional" }, NOW).data;
  d = A.completeTask(d, d.tasks[3].id, NOW).data;
  assert.equal(A.lifetimeXp(d), 40);
});

test("سقف جزئي: 15 محتسبة ثم Hard تحتسب 5 و5 غير محتسبة", () => {
  let d = defaultData();
  d = A.addTask(d, { title: "e", difficulty: "Epic" }, NOW).data; // 20 -> يملأ السقف
  d = A.completeTask(d, d.tasks[0].id, NOW).data;
  d = A.addTask(d, { title: "n", difficulty: "Normal" }, NOW).data;
  d = A.completeTask(d, d.tasks[1].id, NOW).data;
  assert.equal(d.tasks[1].xpCounted, 0);
  assert.equal(d.tasks[1].xpUncounted, 5);
  const c = E.computeTaskAward(10, "routine", 15);
  assert.equal(c.counted, 5); assert.equal(c.uncounted, 5);
});

test("اليوم بتوقيت الجزائر وليس UTC", () => {
  // 23:30 UTC = 00:30 اليوم التالي في الجزائر (UTC+1)
  assert.equal(E.dayKey(new Date("2026-12-10T23:30:00Z"), "Africa/Algiers"), "2026-12-11");
  assert.equal(E.dayKey(new Date("2026-12-10T23:30:00Z"), "UTC"), "2026-12-10");
  assert.equal(E.weekday("2026-12-06"), 0); // الأحد
  assert.equal(E.weekStart("2026-12-10"), "2026-12-06");
  assert.deepEqual(E.periodBounds("monthly", "2027-02-10"), { start: "2027-02-01", end: "2027-02-28" });
  assert.deepEqual(E.periodBounds("quarterly", "2026-12-10"), { start: "2026-10-01", end: "2026-12-31" });
});

test("First Blood بعد 10 مهام مرة واحدة + مكافأة 5 XP", () => {
  let d = defaultData();
  for (let i = 0; i < 10; i++) {
    d = A.addTask(d, { title: "t" + i, difficulty: "Easy", kind: "exceptional" }, NOW).data;
    d = A.completeTask(d, d.tasks[i].id, NOW).data;
  }
  assert.ok(d.unlocks.some((u) => u.key === "first_blood"));
  assert.equal(d.ledger.filter((e) => e.id === "ach:first_blood").length, 1);
  assert.equal(A.lifetimeXp(d), 20 + 5);
  // مهمة إضافية لا تكرر الإنجاز
  d = A.addTask(d, { title: "extra", difficulty: "Easy", kind: "exceptional" }, NOW).data;
  d = A.completeTask(d, d.tasks[10].id, NOW).data;
  assert.equal(d.unlocks.filter((u) => u.key === "first_blood").length, 1);
});

test("الأهداف: Weekly 70% و Monthly 100% ولا مكافأة جزئية", () => {
  let d = defaultData();
  d = A.addGoal(d, { title: "w", criteria: "4 من 5", period: "weekly" }, NOW).data;
  const gid = d.goals[0].id;
  for (let i = 0; i < 5; i++) d = A.addTask(d, { title: "t" + i, difficulty: "Easy", goalId: gid, kind: "exceptional" }, NOW).data;
  for (let i = 0; i < 3; i++) d = A.completeTask(d, d.tasks[i].id, NOW).data;
  assert.equal(A.completeGoal(d, gid, false, NOW).notes[0].kind, "error"); // 60%
  d = A.completeTask(d, d.tasks[3].id, NOW).data; // 80%
  const before = A.lifetimeXp(d);
  d = A.completeGoal(d, gid, false, NOW).data;
  assert.equal(A.lifetimeXp(d) - before, 10);
  d = A.completeGoal(d, gid, false, NOW).data; // لا تكرار
  assert.equal(A.lifetimeXp(d) - before, 10);

  let m = A.addGoal(defaultData(), { title: "m", criteria: "c", period: "monthly" }, NOW).data;
  const mid = m.goals[0].id;
  for (let i = 0; i < 2; i++) m = A.addTask(m, { title: "t" + i, difficulty: "Easy", goalId: mid, kind: "exceptional" }, NOW).data;
  m = A.completeTask(m, m.tasks[0].id, NOW).data; // 50%
  assert.equal(A.completeGoal(m, mid, false, NOW).notes[0].kind, "error");
  m = A.completeTask(m, m.tasks[1].id, NOW).data;
  const b2 = A.lifetimeXp(m);
  m = A.completeGoal(m, mid, false, NOW).data;
  assert.equal(A.lifetimeXp(m) - b2, 30);
});

test("منع التعديل الرجعي لهدف مغلق", () => {
  let d = A.addGoal(defaultData(), { title: "m", criteria: "c", period: "monthly" }, NOW).data;
  const id = d.goals[0].id;
  d = A.completeGoal(d, id, true, NOW).data;
  assert.equal(A.editGoal(d, id, { title: "x" }, "سبب", NOW).notes[0].kind, "error");
});

test("إغلاق الموسم: رموز مرة واحدة، Lifetime يبقى، Season XP يبدأ من صفر", () => {
  let d = defaultData();
  d = A.addTask(d, { title: "e", difficulty: "Epic" }, NOW).data;
  d = A.completeTask(d, d.tasks[0].id, NOW).data;
  const life = A.lifetimeXp(d);
  d = A.closeSeason(d, NOW).data;
  assert.equal(A.tokenBalance(d), 1); // Bronze
  assert.equal(A.currentSeason(d).id, "season-1");
  assert.equal(A.seasonXp(d, A.currentSeason(d).id), 0);
  assert.equal(A.lifetimeXp(d), life);
  const d2 = A.closeSeason(d, NOW).data; // يغلق Season 1 لا Prologue
  assert.equal(d2.tokens.filter((t) => t.id === "season:prologue-2026").length, 1);
});

test("المتجر: لا رصيد سالب ولا شراء مكرر", () => {
  let d = defaultData();
  assert.equal(A.buyReward(d, "title-veteran", NOW).notes[0].kind, "error");
  d = { ...d, tokens: [{ id: "x", amount: 5, reason: "season_end", label: "", createdAt: "" }] };
  d = A.buyReward(d, "title-veteran", NOW).data;
  assert.equal(A.tokenBalance(d), 3);
  assert.equal(A.buyReward(d, "title-veteran", NOW).notes[0].kind, "error");
  assert.equal(A.tokenBalance(d), 3);
});

test("الدمج بين جهازين لا يكرر ولا يفقد", () => {
  let base = defaultData();
  base = A.addTask(base, { title: "t", difficulty: "Normal" }, NOW).data;
  const id = base.tasks[0].id;
  const a = A.completeTask(base, id, NOW).data; // الجهاز A أكمل
  const b = A.addTask(base, { title: "only-b", difficulty: "Easy" }, new Date("2026-12-10T11:00:00Z")).data;
  const m = mergeData(a, b);
  assert.equal(m.tasks.length, 2);
  assert.equal(m.tasks.find((t) => t.id === id)?.status, "done");
  assert.equal(A.lifetimeXp(m), 5);
  assert.equal(A.lifetimeXp(mergeData(m, m)), 5);
});

test("التحقق من الاستيراد", () => {
  assert.ok(validateImport(null));
  assert.ok(validateImport({ app: "other" }));
  assert.equal(validateImport({ app: "legacy-system", data: defaultData() }), null);
  assert.equal(normalize({ junk: 1 }).seasons.length, 3);
});
