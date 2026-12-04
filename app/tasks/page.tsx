"use client";
import { useMemo, useState } from "react";
import { useApp } from "@/lib/store";
import { addTask, completeTask, liveGoals, liveTasks, removeTask, today, updateTask, type TaskInput } from "@/lib/actions";
import { DIFFICULTIES, addDays, weekStart, type Difficulty } from "@/lib/engine";
import type { Task } from "@/lib/model";
import { Badge, Card, DIFF_LABEL, Empty, Field, PageTitle, STATUS_LABEL, fmtDate } from "@/components/ui";

const blank: Required<TaskInput> = { title: "", description: "", category: "", difficulty: "Hard", kind: "routine", priority: "medium", dueDate: "", recurrence: "once", goalId: "" };

export default function TasksPage() {
  const { data, mutate } = useApp();
  const [form, setForm] = useState<Required<TaskInput>>(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("open");
  const [view, setView] = useState("all");
  const [diff, setDiff] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const tk = today(data);

  const goals = liveGoals(data).filter((g) => g.status === "active");
  const list = useMemo(() => {
    const ws = weekStart(tk), we = addDays(ws, 6);
    return liveTasks(data)
      .filter((t) => (showArchived ? t.archived : !t.archived))
      .filter((t) => (status === "open" ? t.status !== "done" && t.status !== "cancelled" : status === "all" ? true : t.status === status))
      .filter((t) => (diff ? t.difficulty === diff : true))
      .filter((t) => (view === "today" ? t.dueDate === tk : view === "week" ? t.dueDate >= ws && t.dueDate <= we : true))
      .filter((t) => (q ? (t.title + t.description + t.category).toLowerCase().includes(q.toLowerCase()) : true))
      .sort((a, b) => (a.dueDate || "9999") < (b.dueDate || "9999") ? -1 : 1);
  }, [data, q, status, view, diff, showArchived, tk]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = editing ? mutate((d) => updateTask(d, editing, form)) : mutate((d) => addTask(d, form));
    if (!r.notes.some((n) => n.kind === "error")) {
      setForm(blank);
      setEditing(null);
    }
  }
  function startEdit(t: Task) {
    setEditing(t.id);
    setForm({ title: t.title, description: t.description, category: t.category, difficulty: t.difficulty, kind: t.kind, priority: t.priority, dueDate: t.dueDate, recurrence: t.recurrence, goalId: t.goalId });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <>
      <PageTitle title="المهام (Quests)" sub="الصعوبة الافتراضية Hard. التأجيل بلا أي عقوبة." />
      <Card title={editing ? "تعديل المهمة" : "مهمة جديدة"}>
        <form onSubmit={submit} className="grid gap-3 md:grid-cols-3">
          <div className="md:col-span-2"><Field label="العنوان *"><input className="input" required maxLength={120} value={form.title} onChange={(e) => set("title", e.target.value)} /></Field></div>
          <Field label="التصنيف"><input className="input" maxLength={40} value={form.category} onChange={(e) => set("category", e.target.value)} /></Field>
          <div className="md:col-span-3"><Field label="الوصف"><textarea className="input" rows={2} maxLength={1000} value={form.description} onChange={(e) => set("description", e.target.value)} /></Field></div>
          <Field label="الصعوبة (XP)">
            <select className="input" value={form.difficulty} onChange={(e) => set("difficulty", e.target.value as Difficulty)}>
              {DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFF_LABEL[d]}</option>)}
            </select>
          </Field>
          <Field label="النوع">
            <select className="input" value={form.kind} onChange={(e) => set("kind", e.target.value as Task["kind"])}>
              <option value="routine">روتينية (تخضع للسقف اليومي)</option>
              <option value="exceptional">استثنائية</option>
            </select>
          </Field>
          <Field label="الأولوية">
            <select className="input" value={form.priority} onChange={(e) => set("priority", e.target.value as Task["priority"])}>
              <option value="low">منخفضة</option><option value="medium">متوسطة</option><option value="high">عالية</option>
            </select>
          </Field>
          <Field label="تاريخ الاستحقاق"><input className="input" type="date" value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} /></Field>
          <Field label="التكرار">
            <select className="input" value={form.recurrence} onChange={(e) => set("recurrence", e.target.value as Task["recurrence"])}>
              <option value="once">مرة واحدة</option><option value="daily">يومي</option><option value="weekly">أسبوعي</option>
            </select>
          </Field>
          <Field label="ربط بهدف">
            <select className="input" value={form.goalId} onChange={(e) => set("goalId", e.target.value)}>
              <option value="">— بلا —</option>
              {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
          </Field>
          <div className="flex gap-2 md:col-span-3">
            <button className="btn btn-gold">{editing ? "حفظ التعديل" : "إضافة"}</button>
            {editing && <button type="button" className="btn" onClick={() => { setEditing(null); setForm(blank); }}>إلغاء</button>}
          </div>
        </form>
      </Card>

      <div className="my-4 grid gap-2 md:grid-cols-5">
        <input className="input md:col-span-2" placeholder="بحث…" aria-label="بحث" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" aria-label="الحالة" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">المفتوحة</option><option value="all">الكل</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="input" aria-label="العرض" value={view} onChange={(e) => setView(e.target.value)}>
          <option value="all">كل التواريخ</option><option value="today">اليوم</option><option value="week">هذا الأسبوع</option>
        </select>
        <select className="input" aria-label="الصعوبة" value={diff} onChange={(e) => setDiff(e.target.value)}>
          <option value="">كل الصعوبات</option>
          {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-legacy-muted"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> المؤرشفة</label>
      </div>

      {list.length === 0 ? <Empty text="لا مهام مطابقة." /> : (
        <ul className="space-y-2">
          {list.map((t) => (
            <li key={t.id} className="card !p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className={t.status === "done" ? "text-legacy-muted line-through" : "font-medium"}>{t.title}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge tone="gold">{t.difficulty} · {t.xpExpected} XP</Badge>
                    <Badge>{t.kind === "routine" ? "روتينية" : "استثنائية"}</Badge>
                    <Badge tone={t.status === "done" ? "green" : t.status === "postponed" ? "blue" : "gray"}>{STATUS_LABEL[t.status]}</Badge>
                    {t.dueDate && <Badge tone={t.dueDate < tk && t.status !== "done" ? "red" : "gray"}>{fmtDate(t.dueDate)}</Badge>}
                    {t.recurrence !== "once" && <Badge>{t.recurrence === "daily" ? "يومي" : "أسبوعي"}</Badge>}
                    {t.category && <Badge>{t.category}</Badge>}
                  </div>
                  {t.status === "done" && (
                    <p className="mt-1 text-xs text-legacy-muted">
                      محتسبة: {t.xpCounted ?? 0} XP{(t.xpUncounted ?? 0) > 0 && ` — غير محتسبة: ${t.xpUncounted} (${t.uncountedReason})`} · {fmtDate(t.completedAt ?? "")}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {t.status !== "done" && t.status !== "cancelled" && (
                    <>
                      <button className="btn btn-gold !py-1" onClick={() => mutate((d) => completeTask(d, t.id))}>إكمال</button>
                      {t.status !== "doing" && <button className="btn !py-1" onClick={() => mutate((d) => updateTask(d, t.id, { status: "doing" }))}>ابدأ</button>}
                      {t.status !== "postponed"
                        ? <button className="btn !py-1" onClick={() => mutate((d) => updateTask(d, t.id, { status: "postponed" }))}>أجّل</button>
                        : <button className="btn !py-1" onClick={() => mutate((d) => updateTask(d, t.id, { status: "todo" }))}>استئناف</button>}
                      <button className="btn !py-1" onClick={() => startEdit(t)}>تعديل</button>
                      <button className="btn !py-1" onClick={() => mutate((d) => updateTask(d, t.id, { status: "cancelled" }))}>إلغاء</button>
                    </>
                  )}
                  <button className="btn !py-1" onClick={() => mutate((d) => updateTask(d, t.id, { archived: !t.archived }))}>{t.archived ? "إلغاء الأرشفة" : "أرشفة"}</button>
                  <button className="btn btn-danger !py-1" onClick={() => confirm("حذف المهمة؟ سجل XP لن يُحذف.") && mutate((d) => removeTask(d, t.id))}>حذف</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
