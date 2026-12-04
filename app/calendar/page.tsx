"use client";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { liveGoals, liveTasks, today } from "@/lib/actions";
import { addDays, monthEnd, monthStart, weekStart, weekday } from "@/lib/engine";
import { Badge, Card, PageTitle, fmtDate } from "@/components/ui";

const DOW = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
const BUSY = 5;

export default function CalendarPage() {
  const { data } = useApp();
  const tk = today(data);
  const [month, setMonth] = useState(monthStart(tk));
  const [sel, setSel] = useState(tk);
  const first = month;
  const last = monthEnd(month);
  const cells: (string | null)[] = Array(weekday(first)).fill(null);
  for (let d = first; d <= last; d = addDays(d, 1)) cells.push(d);
  const tasks = liveTasks(data).filter((t) => t.dueDate && t.status !== "cancelled");
  const goals = liveGoals(data).filter((g) => g.status === "active");
  const on = (k: string) => tasks.filter((t) => t.dueDate === k);
  const shift = (n: number) => { const m = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 1 + n, 1)); setMonth(m.toISOString().slice(0, 10)); };
  const ws = weekStart(sel);
  const week = Array.from({ length: 7 }, (_, i) => addDays(ws, i));

  return (
    <>
      <PageTitle title="التقويم والتخطيط" sub="التنبيه بالازدحام للعلم فقط — لا تُنشأ مهام تعويضية تلقائياً." />
      <Card title={month.slice(0, 7)} action={<div className="flex gap-1"><button className="btn !py-1" onClick={() => shift(-1)} aria-label="الشهر السابق">›</button><button className="btn !py-1" onClick={() => { setMonth(monthStart(tk)); setSel(tk); }}>اليوم</button><button className="btn !py-1" onClick={() => shift(1)} aria-label="الشهر التالي">‹</button></div>}>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-legacy-muted">{DOW.map((d) => <div key={d}>{d}</div>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((k, i) => k === null ? <div key={i} /> : (
            <button key={k} onClick={() => setSel(k)} aria-label={`${fmtDate(k)}: ${on(k).length} مهام`} className={`min-h-[52px] rounded-lg border p-1 text-xs ${k === sel ? "border-legacy-gold" : "border-legacy-line"} ${k === tk ? "bg-legacy-line" : ""}`}>
              <div>{+k.slice(8)}</div>
              {on(k).length > 0 && <div className={`mt-1 rounded px-1 ${on(k).length >= BUSY ? "bg-red-900" : "bg-legacy-gold/20 text-legacy-gold"}`}>{on(k).length}</div>}
              {goals.some((g) => g.endDate === k) && <div aria-hidden>🐉</div>}
            </button>
          ))}
        </div>
      </Card>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title={`مهام ${fmtDate(sel)}`}>
          {on(sel).length >= BUSY && <p className="mb-2 text-xs text-amber-400">⚠️ يوم مزدحم ({on(sel).length} مهام). فكّر في تأجيل بعضها دون لوم.</p>}
          {on(sel).length === 0 ? <p className="text-sm text-legacy-muted">يوم خالٍ — راحة أو فرصة.</p> : <ul className="space-y-1 text-sm">{on(sel).map((t) => <li key={t.id} className={t.status === "done" ? "text-legacy-muted line-through" : ""}>{t.title} <Badge>{t.difficulty}</Badge></li>)}</ul>}
          {goals.filter((g) => g.endDate === sel).map((g) => <p key={g.id} className="mt-2 text-sm">🐉 موعد نهائي: {g.title}</p>)}
        </Card>
        <Card title="العرض الأسبوعي">
          <ul className="space-y-1 text-sm">{week.map((k) => <li key={k} className="flex justify-between"><button className="underline" onClick={() => setSel(k)}>{fmtDate(k)}</button><span className={on(k).length >= BUSY ? "text-amber-400" : "text-legacy-muted"}>{on(k).length ? `${on(k).length} مهام` : "راحة"}</span></li>)}</ul>
        </Card>
      </div>
    </>
  );
}
