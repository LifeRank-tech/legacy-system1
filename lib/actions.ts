// منطق الأعمال: دوال نقية (data, ...) => {data, notes}. كل عملية حساسة Idempotent بمعرّفات حتمية.
import {
  GOAL_LABEL, GOAL_REWARD, MILESTONES, RARITY_XP, SHOP, TOKENS_BY_RANK, XP_BY_DIFFICULTY,
  addDays, computeTaskAward, dayKey, diffDays, levelFromLifetimeXp, periodBounds, rankFromSeasonXp, weekStart,
  type Difficulty, type GoalPeriod, type Rarity,
} from "./engine";
import { uid, type AppData, type Goal, type LedgerEntry, type Season, type Task } from "./model";

export type Note = { kind: "xp" | "achievement" | "rank" | "level" | "info" | "error"; text: string };
export type Result = { data: AppData; notes: Note[] };

const fail = (d: AppData, text: string): Result => ({ data: d, notes: [{ kind: "error", text }] });
const ok = (data: AppData, notes: Note[] = []): Result => ({ data, notes });
const nowIso = (n: Date) => n.toISOString();

// ---------- القراءة ----------
export const liveTasks = (d: AppData) => d.tasks.filter((t) => !t.deleted);
export const liveGoals = (d: AppData) => d.goals.filter((g) => !g.deleted);
export const currentSeason = (d: AppData): Season => d.seasons.find((s) => s.status === "active") ?? d.seasons[d.seasons.length - 1];
export const lifetimeXp = (d: AppData) => d.ledger.reduce((a, e) => a + e.xp, 0);
export const seasonXp = (d: AppData, seasonId: string) => d.ledger.filter((e) => e.seasonId === seasonId).reduce((a, e) => a + e.xp, 0);
export const tokenBalance = (d: AppData) => d.tokens.reduce((a, e) => a + e.amount, 0);
export const today = (d: AppData, now = new Date()) => dayKey(now, d.settings.timezone);
export const countedToday = (d: AppData, day: string) =>
  d.ledger.filter((e) => e.kind === "task" && e.routine && e.day === day).reduce((a, e) => a + e.xp, 0);

export function goalProgress(d: AppData, g: Goal): { done: number; total: number; pct: number } {
  const ts = liveTasks(d).filter((t) => t.goalId === g.id && t.status !== "cancelled");
  const done = ts.filter((t) => t.status === "done").length;
  const pct = ts.length ? Math.round((done / ts.length) * 100) : 0;
  return { done, total: ts.length, pct };
}

// ---------- الإنجازات ----------
function completedDays(d: AppData): string[] {
  const tz = d.settings.timezone;
  const s = new Set<string>();
  for (const t of liveTasks(d)) if (t.status === "done" && t.completedAt) s.add(dayKey(new Date(t.completedAt), tz));
  return [...s].sort();
}

function bestWeekStreak(d: AppData): number {
  const weeks = new Map<string, { done: number; total: number }>();
  for (const t of liveTasks(d)) {
    if (!t.dueDate || t.status === "cancelled" || t.status === "postponed") continue;
    const w = weekStart(t.dueDate);
    const x = weeks.get(w) ?? { done: 0, total: 0 };
    x.total++;
    if (t.status === "done") x.done++;
    weeks.set(w, x);
  }
  const good = [...weeks.entries()].filter(([, x]) => x.total > 0 && x.done / x.total >= 0.7).map(([w]) => w).sort();
  let best = 0, run = 0, prev = "";
  for (const w of good) {
    run = prev && diffDays(w, prev) === 7 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = w;
  }
  return best;
}

function phoenix(d: AppData): boolean {
  const days = completedDays(d);
  for (let i = 1; i < days.length; i++) {
    if (diffDays(days[i], days[i - 1]) >= 14) {
      const inWeek = days.filter((x) => diffDays(x, days[i]) >= 0 && diffDays(x, days[i]) <= 6);
      if (inWeek.length >= 3) return true; // «أسبوع ناجح» = 3 أيام إنجاز مختلفة خلال 7 أيام من العودة
    }
  }
  return false;
}

export const ACHIEVEMENTS: {
  key: string; title: string; rarity: Rarity; desc: string; check: (d: AppData) => { cur: number; target: number };
}[] = [
  { key: "first_blood", title: "First Blood", rarity: "Common", desc: "إكمال أول 10 مهام",
    check: (d) => ({ cur: Math.min(10, liveTasks(d).filter((t) => t.status === "done").length), target: 10 }) },
  { key: "consistent", title: "Consistent", rarity: "Rare", desc: "تحقيق 70% من المهام خلال 4 أسابيع متتالية",
    check: (d) => ({ cur: Math.min(4, bestWeekStreak(d)), target: 4 }) },
  { key: "phoenix", title: "Phoenix", rarity: "Rare", desc: "العودة بعد انقطاع أسبوعين أو أكثر ثم إكمال أسبوع ناجح (3 أيام إنجاز خلال 7 أيام)",
    check: (d) => ({ cur: phoenix(d) ? 1 : 0, target: 1 }) },
  { key: "mountain_conqueror", title: "Mountain Conqueror", rarity: "Epic", desc: "تحقيق هدف سنوي رئيسي",
    check: (d) => ({ cur: liveGoals(d).some((g) => g.period === "annual" && g.status === "completed") ? 1 : 0, target: 1 }) },
  { key: "legendary_mindset", title: "Legendary Mindset", rarity: "Legendary", desc: "الوصول إلى رتبة Legendary في موسم",
    check: (d) => ({ cur: d.seasons.some((s) => rankFromSeasonXp(seasonXp(d, s.id)) === "Legendary") ? 1 : 0, target: 1 }) },
];

function addLedger(d: AppData, e: LedgerEntry): AppData {
  if (d.ledger.some((x) => x.id === e.id)) return d; // منع التكرار
  return { ...d, ledger: [...d.ledger, e] };
}

function applyAchievements(d: AppData, now: Date, notes: Note[]): AppData {
  const day = today(d, now);
  for (let i = 0; i < 6; i++) {
    let changed = false;
    for (const a of ACHIEVEMENTS) {
      if (d.unlocks.some((u) => u.key === a.key)) continue;
      const c = a.check(d);
      if (c.cur < c.target) continue;
      const season = currentSeason(d);
      const xp = RARITY_XP[a.rarity];
      d = { ...d, unlocks: [...d.unlocks, { key: a.key, unlockedAt: nowIso(now), reason: a.desc, seasonId: season.id }] };
      d = addLedger(d, { id: `ach:${a.key}`, kind: "achievement", refId: a.key, label: `إنجاز: ${a.title}`, xp, uncounted: 0, routine: false, seasonId: season.id, day, createdAt: nowIso(now) });
      notes.push({ kind: "achievement", text: `🏆 فُتح إنجاز ${a.title} (+${xp} XP)` });
      changed = true;
    }
    if (!changed) break;
  }
  return d;
}

// يضيف إشعارات رفع المستوى/الرتبة بمقارنة قبل/بعد
function finalize(before: AppData, after: AppData, notes: Note[], now: Date): Result {
  after = applyAchievements(after, now, notes);
  const l0 = levelFromLifetimeXp(lifetimeXp(before)), l1 = levelFromLifetimeXp(lifetimeXp(after));
  if (l1 > l0) notes.push({ kind: "level", text: `⬆️ Level Up! أصبحت في المستوى ${l1}` });
  const s0 = currentSeason(before), s1 = currentSeason(after);
  if (s0.id === s1.id) {
    const r0 = rankFromSeasonXp(seasonXp(before, s0.id)), r1 = rankFromSeasonXp(seasonXp(after, s1.id));
    if (r1 !== r0) notes.push({ kind: "rank", text: `🎖️ Rank Up! رتبتك الآن ${r1}` });
  }
  return ok(after, notes);
}

// ---------- المهام ----------
export type TaskInput = Partial<Pick<Task, "title" | "description" | "category" | "difficulty" | "kind" | "priority" | "dueDate" | "recurrence" | "goalId">>;

export function addTask(d: AppData, input: TaskInput, now = new Date()): Result {
  const title = (input.title ?? "").trim();
  if (!title) return fail(d, "عنوان المهمة مطلوب.");
  if (title.length > 120) return fail(d, "العنوان طويل جداً (الحد 120 حرفاً).");
  const difficulty: Difficulty = input.difficulty ?? "Hard";
  const t: Task = {
    id: uid(), title, description: (input.description ?? "").slice(0, 1000), category: (input.category ?? "").slice(0, 40),
    difficulty, kind: input.kind ?? "routine", priority: input.priority ?? "medium", status: "todo",
    dueDate: input.dueDate ?? "", recurrence: input.recurrence ?? "once", goalId: input.goalId ?? "", archived: false,
    xpExpected: XP_BY_DIFFICULTY[difficulty], createdAt: nowIso(now), updatedAt: nowIso(now),
  };
  return ok({ ...d, tasks: [...d.tasks, t] }, [{ kind: "info", text: "تمت إضافة المهمة." }]);
}

export function updateTask(d: AppData, id: string, patch: TaskInput & { status?: Task["status"]; archived?: boolean }, now = new Date()): Result {
  const t = d.tasks.find((x) => x.id === id && !x.deleted);
  if (!t) return fail(d, "المهمة غير موجودة.");
  if (t.status === "done" && (patch.difficulty || patch.kind || patch.status)) return fail(d, "لا يمكن تعديل مهمة مكتملة (يحمي سجل XP).");
  if (patch.status === "done") return fail(d, "استخدم زر الإكمال لمنح XP بشكل صحيح.");
  if (patch.title !== undefined && !patch.title.trim()) return fail(d, "عنوان المهمة مطلوب.");
  const next: Task = { ...t, ...patch, updatedAt: nowIso(now) };
  if (patch.difficulty) next.xpExpected = XP_BY_DIFFICULTY[patch.difficulty];
  return ok({ ...d, tasks: d.tasks.map((x) => (x.id === id ? next : x)) });
}

export function removeTask(d: AppData, id: string, now = new Date()): Result {
  // حذف ناعم (tombstone) لضمان انتشار الحذف عبر الأجهزة؛ سجل XP لا يُمس.
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return fail(d, "المهمة غير موجودة.");
  return ok({ ...d, tasks: d.tasks.map((x) => (x.id === id ? { ...x, deleted: true, updatedAt: nowIso(now) } : x)) }, [{ kind: "info", text: "حُذفت المهمة (سجل XP محفوظ)." }]);
}

export function completeTask(d: AppData, taskId: string, now = new Date()): Result {
  const t = d.tasks.find((x) => x.id === taskId && !x.deleted);
  if (!t) return fail(d, "المهمة غير موجودة.");
  if (t.status === "done") return ok(d, [{ kind: "info", text: "المهمة مكتملة مسبقاً." }]);
  if (t.status === "cancelled") return fail(d, "المهمة ملغاة.");
  const day = today(d, now);
  const season = currentSeason(d);
  const award = computeTaskAward(t.xpExpected, t.kind, countedToday(d, day));
  let next = d;
  const id = `task:${t.id}`;
  const already = d.ledger.some((e) => e.id === id);
  if (!already) {
    next = addLedger(next, {
      id, kind: "task", refId: t.id, label: t.title, xp: award.counted, uncounted: award.uncounted, routine: t.kind === "routine",
      reason: award.reason || undefined, seasonId: season.id, day, createdAt: nowIso(now),
    });
  }
  const done: Task = { ...t, status: "done", completedAt: nowIso(now), xpCounted: award.counted, xpUncounted: award.uncounted, uncountedReason: award.reason || undefined, updatedAt: nowIso(now) };
  let tasks = next.tasks.map((x) => (x.id === t.id ? done : x));
  if (t.recurrence !== "once") {
    const nid = `rec:${t.id}`; // معرّف حتمي: لا تتكرر المهمة التالية
    if (!tasks.some((x) => x.id === nid)) {
      const base = t.dueDate || day;
      tasks = [...tasks, { ...t, id: nid, status: "todo", dueDate: addDays(base, t.recurrence === "daily" ? 1 : 7), completedAt: undefined, xpCounted: undefined, xpUncounted: undefined, uncountedReason: undefined, createdAt: nowIso(now), updatedAt: nowIso(now) }];
    }
  }
  next = { ...next, tasks };
  const notes: Note[] = [];
  if (!already) {
    notes.push({ kind: "xp", text: `+${award.counted} XP` + (award.uncounted ? ` — ${award.uncounted} XP غير محتسبة: ${award.reason}` : "") });
  }
  return finalize(d, next, notes, now);
}

// ---------- الأهداف ----------
export function addGoal(d: AppData, input: { title: string; description?: string; criteria: string; period: GoalPeriod; startDate?: string; endDate?: string }, now = new Date()): Result {
  const title = input.title.trim();
  if (!title) return fail(d, "عنوان الهدف مطلوب.");
  if (!input.criteria.trim()) return fail(d, "معيار النجاح القابل للقياس مطلوب.");
  const b = periodBounds(input.period, today(d, now));
  const start = input.startDate || b.start, end = input.endDate || b.end;
  if (end < start) return fail(d, "تاريخ النهاية قبل البداية.");
  const g: Goal = { id: uid(), title, description: input.description ?? "", criteria: input.criteria.trim(), period: input.period, startDate: start, endDate: end, status: "active", reward: GOAL_REWARD[input.period], edits: [], createdAt: nowIso(now), updatedAt: nowIso(now) };
  return ok({ ...d, goals: [...d.goals, g] }, [{ kind: "info", text: "تمت إضافة الهدف." }]);
}

export function editGoal(d: AppData, id: string, patch: { title?: string; description?: string; criteria?: string }, note: string, now = new Date()): Result {
  const g = d.goals.find((x) => x.id === id && !x.deleted);
  if (!g) return fail(d, "الهدف غير موجود.");
  if (g.status !== "active") return fail(d, "لا يمكن تعديل هدف مغلق (منع التعديل الرجعي).");
  if (!note.trim()) return fail(d, "اكتب سبب التعديل ليُوثَّق.");
  const next: Goal = { ...g, ...patch, edits: [...g.edits, { at: nowIso(now), note: note.trim() }], updatedAt: nowIso(now) };
  return ok({ ...d, goals: d.goals.map((x) => (x.id === id ? next : x)) }, [{ kind: "info", text: "تم تعديل الهدف وتوثيق السبب." }]);
}

export function cancelGoal(d: AppData, id: string, now = new Date()): Result {
  const g = d.goals.find((x) => x.id === id && !x.deleted);
  if (!g || g.status !== "active") return fail(d, "لا يمكن إلغاء هذا الهدف.");
  return ok({ ...d, goals: d.goals.map((x) => (x.id === id ? { ...x, status: "cancelled" as const, updatedAt: nowIso(now) } : x)) });
}

// Weekly: 70% كحد أدنى. الباقي: 100% فقط (لا مكافأة للإنجاز الجزئي). هدف بلا مهام مرتبطة يتطلب تأكيداً صريحاً (manualConfirm).
export function completeGoal(d: AppData, id: string, manualConfirm = false, now = new Date()): Result {
  const g = d.goals.find((x) => x.id === id && !x.deleted);
  if (!g) return fail(d, "الهدف غير موجود.");
  if (g.status !== "active") return ok(d, [{ kind: "info", text: "الهدف مغلق مسبقاً." }]);
  const p = goalProgress(d, g);
  const pct = p.total === 0 ? (manualConfirm ? 100 : 0) : p.pct;
  const need = g.period === "weekly" ? 70 : 100;
  if (pct < need) return fail(d, `التقدم ${pct}% — المطلوب ${need}% على الأقل لهذا النوع.`);
  const season = currentSeason(d);
  const day = today(d, now);
  let next: AppData = { ...d, goals: d.goals.map((x) => (x.id === id ? { ...x, status: "completed" as const, completedAt: nowIso(now), updatedAt: nowIso(now) } : x)) };
  next = addLedger(next, { id: `goal:${g.id}`, kind: g.period === "weekly" ? "challenge" : "boss", refId: g.id, label: `${GOAL_LABEL[g.period]}: ${g.title}`, xp: g.reward, uncounted: 0, routine: false, seasonId: season.id, day, createdAt: nowIso(now) });
  return finalize(d, next, [{ kind: "xp", text: `🏁 ${GOAL_LABEL[g.period]} مكتمل: +${g.reward} XP` }], now);
}

export function claimMilestone(d: AppData, milestoneId: string, now = new Date()): Result {
  const m = MILESTONES.find((x) => x.id === milestoneId);
  if (!m) return fail(d, "محطة غير معروفة.");
  const id = `milestone:${m.id}`;
  if (d.ledger.some((e) => e.id === id)) return fail(d, "تم استلام هذه المحطة سابقاً.");
  const season = currentSeason(d);
  const next = addLedger(d, { id, kind: "milestone", refId: m.id, label: `محطة: ${m.name}`, xp: m.xp, uncounted: 0, routine: false, seasonId: season.id, day: today(d, now), createdAt: nowIso(now) });
  return finalize(d, next, [{ kind: "xp", text: `+${m.xp} XP — ${m.name}` }], now);
}

// ---------- المواسم والإرث ----------
export function closeSeason(d: AppData, now = new Date()): Result {
  const s = d.seasons.find((x) => x.status === "active");
  if (!s) return fail(d, "لا يوجد موسم نشط.");
  const xp = seasonXp(d, s.id);
  const rank = rankFromSeasonXp(xp);
  const tokens = TOKENS_BY_RANK[rank];
  const stamp = nowIso(now);
  let seasons: Season[] = d.seasons.map((x) => (x.id === s.id ? { ...x, status: "closed" as const, finalXp: xp, finalRank: rank, tokens, closedAt: stamp, updatedAt: stamp } : x));
  const upcoming = seasons.filter((x) => x.status === "upcoming").sort((a, b) => (a.start < b.start ? -1 : 1))[0];
  if (upcoming) {
    seasons = seasons.map((x) => (x.id === upcoming.id ? { ...x, status: "active" as const, updatedAt: stamp } : x));
  } else {
    const n = seasons.length;
    const start = addDays(s.end, 1);
    seasons = [...seasons, { id: `season-${n}`, name: `Season ${n}`, start, end: `${start.slice(0, 4)}-12-31`, status: "active", updatedAt: stamp }];
  }
  const tid = `season:${s.id}`; // إغلاق ذري: لا تُمنح الرموز مرتين
  const tokenList = d.tokens.some((t) => t.id === tid) ? d.tokens : [...d.tokens, { id: tid, amount: tokens, reason: "season_end" as const, label: `إغلاق ${s.name} — ${rank}`, createdAt: stamp }];
  const next = { ...d, seasons, tokens: tokenList };
  return ok(next, [{ kind: "info", text: `🔒 أُغلق ${s.name}: ${xp} XP — ${rank} — +${tokens} رمز إرث` }]);
}

export function buyReward(d: AppData, itemId: string, now = new Date()): Result {
  const item = SHOP.find((x) => x.id === itemId);
  if (!item) return fail(d, "عنصر غير معروف.");
  const id = `buy:${item.id}`;
  if (d.tokens.some((t) => t.id === id)) return fail(d, "تملك هذا العنصر مسبقاً.");
  if (tokenBalance(d) < item.cost) return fail(d, "الرصيد غير كافٍ.");
  return ok({ ...d, tokens: [...d.tokens, { id, amount: -item.cost, reason: "purchase", label: item.name, createdAt: nowIso(now) }] }, [{ kind: "info", text: `تم شراء ${item.name}` }]);
}

export const owns = (d: AppData, itemId: string) => d.tokens.some((t) => t.id === `buy:${itemId}`);

// ---------- الإعدادات ----------
export function updateSettings(d: AppData, patch: Partial<AppData["settings"]>, now = new Date()): Result {
  if (patch.timezone) {
    try { new Intl.DateTimeFormat("en", { timeZone: patch.timezone }); } catch { return fail(d, "منطقة زمنية غير صالحة."); }
  }
  return ok({ ...d, settings: { ...d.settings, ...patch, updatedAt: nowIso(now) } });
}

// ---------- إحصاءات ----------
export function xpByDay(d: AppData, days: number, now = new Date()) {
  const end = today(d, now);
  const out: { day: string; xp: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = addDays(end, -i);
    out.push({ day, xp: d.ledger.filter((e) => e.day === day).reduce((a, e) => a + e.xp, 0) });
  }
  return out;
}
