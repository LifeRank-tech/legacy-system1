// المحرك الحسابي الرسمي — دوال نقية بلا آثار جانبية.

export type Difficulty = "Easy" | "Normal" | "Hard" | "Epic" | "Legendary";
export const DIFFICULTIES: Difficulty[] = ["Easy", "Normal", "Hard", "Epic", "Legendary"];
export const XP_BY_DIFFICULTY: Record<Difficulty, number> = {
  Easy: 2,
  Normal: 5,
  Hard: 10,
  Epic: 20,
  Legendary: 40,
};
export const DAILY_CAP = 20;

export const RANKS = [
  { name: "Bronze", min: 0 },
  { name: "Silver", min: 600 },
  { name: "Gold", min: 1100 },
  { name: "Platinum", min: 1700 },
  { name: "Diamond", min: 2400 },
  { name: "Master", min: 3200 },
  { name: "Grandmaster", min: 4200 },
  { name: "Legendary", min: 5500 },
] as const;
export type RankName = (typeof RANKS)[number]["name"];

export function rankFromSeasonXp(xp: number): RankName {
  let r: RankName = "Bronze";
  for (const x of RANKS) if (xp >= x.min) r = x.name;
  return r;
}

export function rankProgress(xp: number) {
  let i = 0;
  RANKS.forEach((r, idx) => {
    if (xp >= r.min) i = idx;
  });
  const cur = RANKS[i];
  const next = RANKS[i + 1];
  if (!next) return { rank: cur.name as RankName, next: null as RankName | null, remaining: 0, pct: 100 };
  const size = next.min - cur.min;
  return {
    rank: cur.name as RankName,
    next: next.name as RankName | null,
    remaining: next.min - xp,
    pct: Math.min(100, Math.floor(((xp - cur.min) / size) * 100)),
  };
}

// المستوى الدائم: XP_next = 100 + 25(L-1) ، Total(L) = 100(L-1) + 25(L-1)(L-2)/2
export const xpToNextLevel = (L: number) => 100 + 25 * (L - 1);
export const totalXpForLevel = (L: number) => 100 * (L - 1) + (25 * (L - 1) * (L - 2)) / 2;

export function levelFromLifetimeXp(xp: number): number {
  let L = 1;
  while (totalXpForLevel(L + 1) <= xp) L++;
  return L;
}

export function levelProgress(xp: number) {
  const level = levelFromLifetimeXp(xp);
  const base = totalXpForLevel(level);
  const needed = xpToNextLevel(level);
  const into = xp - base;
  return { level, title: titleForLevel(level), into, needed, remaining: needed - into, pct: Math.floor((into / needed) * 100) };
}

export function titleForLevel(L: number): string {
  if (L >= 50) return "Eternal";
  if (L >= 40) return "Immortal";
  if (L >= 30) return "Conqueror";
  if (L >= 25) return "Champion";
  if (L >= 20) return "Elite";
  if (L >= 15) return "Veteran";
  if (L >= 10) return "Adventurer";
  if (L >= 5) return "Apprentice";
  return "Rookie";
}

export type TaskKind = "routine" | "exceptional";

// السقف اليومي ينطبق على المهام الروتينية فقط؛ ما يتجاوزه يُسجَّل بلا XP.
export function computeTaskAward(expected: number, kind: TaskKind, countedToday: number) {
  if (kind !== "routine") return { counted: expected, uncounted: 0, reason: "" };
  const room = Math.max(0, DAILY_CAP - countedToday);
  const counted = Math.min(expected, room);
  const uncounted = expected - counted;
  return { counted, uncounted, reason: uncounted > 0 ? `تجاوز السقف اليومي (${DAILY_CAP} XP)` : "" };
}

export const TOKENS_BY_RANK: Record<RankName, number> = {
  Bronze: 1,
  Silver: 2,
  Gold: 3,
  Platinum: 4,
  Diamond: 5,
  Master: 7,
  Grandmaster: 9,
  Legendary: 12,
};

export const SHOP = [
  { id: "title-veteran", cost: 2, name: "لقب Veteran" },
  { id: "badge-prev-season", cost: 3, name: "وسام الموسم السابق" },
  { id: "frame-special", cost: 5, name: "إطار ملف شخصي خاص" },
  { id: "title-legacy-champion", cost: 7, name: "لقب Legacy Champion" },
  { id: "emblem-seasonal", cost: 10, name: "شعار موسمي حصري" },
  { id: "title-eternal-legacy", cost: 12, name: "لقب Eternal Legacy" },
] as const;

export type GoalPeriod = "weekly" | "monthly" | "quarterly" | "annual";
export const GOAL_REWARD: Record<GoalPeriod, number> = { weekly: 10, monthly: 30, quarterly: 50, annual: 100 };
export const GOAL_LABEL: Record<GoalPeriod, string> = {
  weekly: "Weekly Challenge",
  monthly: "Monthly Boss",
  quarterly: "Quarterly Boss",
  annual: "Annual Boss",
};

export type Rarity = "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary";
export const RARITY_XP: Record<Rarity, number> = { Common: 5, Uncommon: 10, Rare: 20, Epic: 40, Legendary: 75 };

export const MILESTONES = [
  { id: "first-project", name: "نشر أول مشروع", xp: 10 },
  { id: "first-online-income", name: "أول دخل من الإنترنت", xp: 20 },
  { id: "pro-course", name: "إنهاء دورة احترافية", xp: 20 },
  { id: "certificate", name: "شهادة معتمدة", xp: 30 },
  { id: "language-exam", name: "اجتياز امتحان لغة رسمي", xp: 50 },
] as const;

// ---------- التواريخ (مفاتيح YYYY-MM-DD بحسب المنطقة الزمنية للمستخدم) ----------
export function dayKey(d: Date, tz: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}
const toUtc = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
export const addDays = (k: string, n: number) => new Date(toUtc(k) + n * 86400000).toISOString().slice(0, 10);
export const diffDays = (a: string, b: string) => Math.round((toUtc(a) - toUtc(b)) / 86400000);
export const weekday = (k: string) => new Date(toUtc(k)).getUTCDay(); // 0 = الأحد
export const weekStart = (k: string) => addDays(k, -weekday(k)); // الأسبوع يبدأ الأحد
export const monthStart = (k: string) => k.slice(0, 7) + "-01";
export function monthEnd(k: string) {
  const [y, m] = k.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

export function periodBounds(period: GoalPeriod, k: string): { start: string; end: string } {
  const [y, m] = k.split("-").map(Number);
  if (period === "weekly") {
    const s = weekStart(k);
    return { start: s, end: addDays(s, 6) };
  }
  if (period === "monthly") return { start: monthStart(k), end: monthEnd(k) };
  if (period === "quarterly") {
    const qs = Math.floor((m - 1) / 3) * 3 + 1;
    const start = `${y}-${String(qs).padStart(2, "0")}-01`;
    return { start, end: monthEnd(`${y}-${String(qs + 2).padStart(2, "0")}-01`) };
  }
  return { start: `${y}-01-01`, end: `${y}-12-31` };
}
