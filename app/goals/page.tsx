"use client";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { addGoal, cancelGoal, claimMilestone, completeGoal, editGoal, goalProgress, liveGoals, liveTasks, updateTask } from "@/lib/actions";
import { GOAL_LABEL, GOAL_REWARD, MILESTONES, type GoalPeriod } from "@/lib/engine";
import type { Goal } from "@/lib/model";
import { Badge, Card, Empty, Field, PageTitle, Progress, fmtDate } from "@/components/ui";

const PERIODS: GoalPeriod[] = ["weekly", "monthly", "quarterly", "annual"];

export default function GoalsPage() {
  const { data, mutate } = useApp();
  const [tab, setTab] = useState<GoalPeriod>("monthly");
  const [f, setF] = useState({ title: "", description: "", criteria: "", period: "monthly" as GoalPeriod, startDate: "", endDate: "" });
  const goals = liveGoals(data).filter((g) => g.period === tab);
  const unlinked = liveTasks(data).filter((t) => !t.goalId && t.status !== "done" && t.status !== "cancelled" && !t.archived);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = mutate((d) => addGoal(d, f));
    if (!r.notes.some((n) => n.kind === "error")) { setF({ ...f, title: "", description: "", criteria: "" }); setTab(f.period); }
  }
  function edit(g: Goal) {
    const title = prompt("العنوان الجديد:", g.title);
    if (title === null) return;
    const criteria = prompt("معيار النجاح:", g.criteria);
    if (criteria === null) return;
    const note = prompt("سبب التعديل (يُوثَّق في السجل):");
    if (note === null) return;
    mutate((d) => editGoal(d, g.id, { title, criteria }, note));
  }

  return (
    <>
      <PageTitle title="الأهداف والزعماء (Bosses)" sub="المكافأة ثابتة ولا تعديل رجعي بعد الإغلاق. لا مكافأة للإنجاز الجزئي في Bosses." />
      <Card title="هدف جديد">
        <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
          <Field label="النوع">
            <select className="input" value={f.period} onChange={(e) => setF({ ...f, period: e.target.value as GoalPeriod })}>
              {PERIODS.map((p) => <option key={p} value={p}>{GOAL_LABEL[p]} (+{GOAL_REWARD[p]} XP)</option>)}
            </select>
          </Field>
          <Field label="العنوان *"><input className="input" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <div className="md:col-span-2"><Field label="معيار النجاح القابل للقياس *"><input className="input" required placeholder="مثال: إكمال 4 من 5 مهام" value={f.criteria} onChange={(e) => setF({ ...f, criteria: e.target.value })} /></Field></div>
          <div className="md:col-span-2"><Field label="الوصف"><textarea className="input" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field></div>
          <Field label="البداية (افتراضياً بداية الفترة الحالية)"><input className="input" type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
          <Field label="النهاية (افتراضياً نهاية الفترة)"><input className="input" type="date" value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></Field>
          <div><button className="btn btn-gold">إضافة الهدف</button></div>
        </form>
      </Card>

      <div className="my-4 flex flex-wrap gap-2" role="tablist">
        {PERIODS.map((p) => <button key={p} role="tab" aria-selected={tab === p} className={`btn ${tab === p ? "btn-gold" : ""}`} onClick={() => setTab(p)}>{GOAL_LABEL[p]}</button>)}
      </div>

      {goals.length === 0 ? <Empty text="لا أهداف في هذا القسم." /> : (
        <ul className="space-y-3">
          {goals.map((g) => {
            const p = goalProgress(data, g);
            const linked = liveTasks(data).filter((t) => t.goalId === g.id);
            return (
              <li key={g.id}><Card>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold">{g.title}</h3>
                    <p className="text-xs text-legacy-muted">{fmtDate(g.startDate)} → {fmtDate(g.endDate)} · المعيار: {g.criteria}</p>
                  </div>
                  <div className="flex gap-1"><Badge tone="gold">+{g.reward} XP</Badge><Badge tone={g.status === "completed" ? "green" : g.status === "cancelled" ? "red" : "gray"}>{g.status === "active" ? "نشط" : g.status === "completed" ? "مكتمل" : "ملغى"}</Badge></div>
                </div>
                {g.description && <p className="mb-2 text-sm text-legacy-muted">{g.description}</p>}
                <Progress value={p.pct} label={g.title} />
                <p className="mt-1 text-xs text-legacy-muted">{p.done}/{p.total} مهام · {p.pct}% {g.period === "weekly" ? "(الحد الأدنى 70%)" : "(يجب 100%)"}</p>
                {linked.length > 0 && <ul className="mt-2 list-inside list-disc text-sm">{linked.map((t) => <li key={t.id} className={t.status === "done" ? "text-legacy-muted line-through" : ""}>{t.title}</li>)}</ul>}
                {g.edits.length > 0 && <details className="mt-2 text-xs text-legacy-muted"><summary>سجل التعديلات ({g.edits.length})</summary><ul>{g.edits.map((e, i) => <li key={i}>{fmtDate(e.at)} — {e.note}</li>)}</ul></details>}
                {g.status === "active" && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {unlinked.length > 0 && (
                      <select className="input !w-auto" aria-label="ربط مهمة" value="" onChange={(e) => e.target.value && mutate((d) => updateTask(d, e.target.value, { goalId: g.id }))}>
                        <option value="">+ ربط مهمة…</option>
                        {unlinked.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                      </select>
                    )}
                    <button className="btn btn-gold" onClick={() => {
                      if (p.total === 0 && !confirm("لا مهام مرتبطة. هل حققت معيار النجاح فعلاً؟")) return;
                      mutate((d) => completeGoal(d, g.id, true));
                    }}>إنهاء واستلام المكافأة</button>
                    <button className="btn" onClick={() => edit(g)}>تعديل (موثّق)</button>
                    <button className="btn btn-danger" onClick={() => confirm("إلغاء الهدف؟ لن تُمنح مكافأة.") && mutate((d) => cancelGoal(d, g.id))}>إلغاء</button>
                  </div>
                )}
              </Card></li>
            );
          })}
        </ul>
      )}

      <div className="mt-6"><Card title="المحطات (Milestones)">
        <p className="mb-3 text-xs text-legacy-muted">محطات معتمدة مسبقاً، تُستلم مرة واحدة فقط وتُضاف خارج السقف اليومي. اعتمادها قائم على أمانتك مع نفسك.</p>
        <ul className="grid gap-2 md:grid-cols-2">
          {MILESTONES.map((m) => {
            const got = data.ledger.some((e) => e.id === `milestone:${m.id}`);
            return (
              <li key={m.id} className="flex items-center justify-between rounded-lg border border-legacy-line p-2 text-sm">
                <span>{m.name} <Badge tone="gold">+{m.xp} XP</Badge></span>
                {got ? <Badge tone="green">مستلمة</Badge> : <button className="btn !py-1" onClick={() => confirm(`هل حققت: ${m.name}؟`) && mutate((d) => claimMilestone(d, m.id))}>استلام</button>}
              </li>
            );
          })}
        </ul>
      </Card></div>
    </>
  );
}
