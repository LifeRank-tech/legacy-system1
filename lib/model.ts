import { DEFAULT_TZ } from "./config";
import type { Difficulty, GoalPeriod, TaskKind } from "./engine";

export type TaskStatus = "todo" | "doing" | "done" | "postponed" | "cancelled";
export type Recurrence = "once" | "daily" | "weekly";

export type Task = {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  kind: TaskKind;
  priority: "low" | "medium" | "high";
  status: TaskStatus;
  dueDate: string; // YYYY-MM-DD أو ""
  recurrence: Recurrence;
  goalId: string;
  archived: boolean;
  deleted?: boolean;
  xpExpected: number;
  xpCounted?: number;
  xpUncounted?: number;
  uncountedReason?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type Goal = {
  id: string;
  title: string;
  description: string;
  criteria: string; // معيار النجاح القابل للقياس
  period: GoalPeriod;
  startDate: string;
  endDate: string;
  status: "active" | "completed" | "cancelled";
  reward: number;
  completedAt?: string;
  edits: { at: string; note: string }[];
  deleted?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type LedgerEntry = {
  id: string; // حتمي لمنع التكرار: task:<id> / ach:<key> / goal:<id> / milestone:<id>
  kind: "task" | "achievement" | "challenge" | "boss" | "milestone" | "correction";
  refId: string;
  label: string;
  xp: number;
  uncounted: number;
  routine: boolean;
  reason?: string;
  seasonId: string;
  day: string;
  createdAt: string;
};

export type TokenEntry = { id: string; amount: number; reason: "season_end" | "purchase"; label: string; createdAt: string };
export type Unlock = { key: string; unlockedAt: string; reason: string; seasonId: string };

export type Season = {
  id: string;
  name: string;
  start: string;
  end: string;
  status: "active" | "upcoming" | "closed";
  finalXp?: number;
  finalRank?: string;
  tokens?: number;
  closedAt?: string;
  updatedAt: string;
};

export type Settings = { displayName: string; timezone: string; reducedMotion: boolean; updatedAt: string };

export type AppData = {
  schema: 1;
  tasks: Task[];
  goals: Goal[];
  ledger: LedgerEntry[];
  tokens: TokenEntry[];
  unlocks: Unlock[];
  seasons: Season[];
  settings: Settings;
};

const EPOCH = "2026-12-01T00:00:00.000Z";

export function defaultData(): AppData {
  return {
    schema: 1,
    tasks: [],
    goals: [],
    ledger: [],
    tokens: [],
    unlocks: [],
    seasons: [
      { id: "prologue-2026", name: "Prologue", start: "2026-12-01", end: "2026-12-31", status: "active", updatedAt: EPOCH },
      { id: "season-1", name: "Season 1", start: "2027-01-01", end: "2027-12-31", status: "upcoming", updatedAt: EPOCH },
      { id: "season-2", name: "Season 2", start: "2028-01-01", end: "2028-12-31", status: "upcoming", updatedAt: EPOCH },
    ],
    settings: { displayName: "", timezone: DEFAULT_TZ, reducedMotion: false, updatedAt: EPOCH },
  };
}

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

// تنظيف أي بيانات قادمة من التخزين/السحابة/الاستيراد
export function normalize(raw: unknown): AppData {
  const base = defaultData();
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<AppData>;
  const seasons = arr<Season>(r.seasons);
  return {
    schema: 1,
    tasks: arr<Task>(r.tasks),
    goals: arr<Goal>(r.goals),
    ledger: arr<LedgerEntry>(r.ledger),
    tokens: arr<TokenEntry>(r.tokens),
    unlocks: arr<Unlock>(r.unlocks),
    seasons: seasons.length ? seasons : base.seasons,
    settings: { ...base.settings, ...(r.settings || {}) },
  };
}

export function validateImport(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return "الملف ليس كائن JSON صالحاً.";
  const r = raw as Record<string, unknown>;
  if (r.app !== "legacy-system" || typeof r.data !== "object" || !r.data) return "الملف ليس نسخة احتياطية من LEGACY SYSTEM.";
  const d = r.data as Record<string, unknown>;
  for (const k of ["tasks", "goals", "ledger", "tokens", "unlocks", "seasons"]) {
    if (!Array.isArray(d[k])) return `الحقل «${k}» مفقود أو غير صالح.`;
  }
  for (const e of d.ledger as LedgerEntry[]) {
    if (typeof e.id !== "string" || typeof e.xp !== "number") return "سجل XP يحتوي إدخالاً غير صالح.";
  }
  return null;
}

// ---------- الدمج (بلا خسارة) ----------
function newest<T extends { id: string; updatedAt: string }>(a: T[], b: T[]): T[] {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) {
    const p = m.get(x.id);
    if (!p || x.updatedAt > p.updatedAt) m.set(x.id, x);
  }
  return [...m.values()];
}
function union<T>(a: T[], b: T[], key: (x: T) => string): T[] {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) if (!m.has(key(x))) m.set(key(x), x);
  return [...m.values()];
}

// السجلات غير القابلة للتعديل (XP/Tokens/Unlocks) تُدمج كاتحاد؛ الباقي الأحدث يفوز لكل سجل.
export function mergeData(a: AppData, b: AppData): AppData {
  const sortById = <T extends { id: string }>(x: T[]) => [...x].sort((p, q) => (p.id < q.id ? -1 : 1));
  return {
    schema: 1,
    tasks: sortById(newest(a.tasks, b.tasks)),
    goals: sortById(newest(a.goals, b.goals)),
    seasons: [...newest(a.seasons, b.seasons)].sort((p, q) => (p.start < q.start ? -1 : 1)),
    ledger: sortById(union(a.ledger, b.ledger, (x) => x.id)),
    tokens: sortById(union(a.tokens, b.tokens, (x) => x.id)),
    unlocks: union(a.unlocks, b.unlocks, (x) => x.key).sort((p, q) => (p.key < q.key ? -1 : 1)),
    settings: a.settings.updatedAt >= b.settings.updatedAt ? a.settings : b.settings,
  };
}

// بصمة خفيفة لمعرفة هل تغيّرت البيانات
export function signature(d: AppData): string {
  const s = (xs: { id: string; updatedAt?: string }[]) => xs.map((x) => x.id + "@" + (x.updatedAt || "")).sort().join(",");
  return [
    s(d.tasks),
    s(d.goals),
    s(d.seasons),
    d.ledger.map((x) => x.id).sort().join(","),
    d.tokens.map((x) => x.id).sort().join(","),
    d.unlocks.map((x) => x.key).sort().join(","),
    d.settings.updatedAt,
  ].join("|");
}
