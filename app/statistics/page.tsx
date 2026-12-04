"use client";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { currentSeason, liveTasks, seasonXp, xpByDay, lifetimeXp } from "@/lib/actions";
import { DIFFICULTIES, monthStart, rankFromSeasonXp, weekStart } from "@/lib/engine";
import { Card, Empty, PageTitle, fmtDate } from "@/components/ui";

export default function StatsPage() {
  const { data } = useApp();
  const [range, setRange] = useState(14);
  const days = xpByDay(data, range);
  const max = Math.max(1, ...days.map((d) => d.xp));
  const tasks = liveTasks(data);
  const done = tasks.filter((t) => t.status === "done");
  const considered = tasks.filter((t) => t.status !== "cancelled" && t.status !== "postponed");
  const rate = considered.length ? Math.round((done.length / considered.length) * 100) : null;
  const byWeek = new Map<string, number>(), byMonth = new Map<string, number>();
  for (const e of data.ledger) {
    byWeek.set(weekStart(e.day), (byWeek.get(weekStart(e.day)) ?? 0) + e.xp);
    byMonth.set(monthStart(e.day), (byMonth.get(monthStart(e.day)) ?? 0) + e.xp);
  }
  const recent = [...data.ledger].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 30);
  const seasons = data.seasons.filter((s) => s.status !== "upcoming");
  const W = 600, H = 140, bw = W / days.length;
  return (
    <>
      <PageTitle title="الإحصاءات" sub="كل الأرقام من سجل XP الفعلي؛ لا بيانات مختلقة." />
      {data.ledger.length === 0 ? <Empty text="لا بيانات بعد. أكمل مهمتك الأولى لتظهر الإحصاءات." /> : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="XP اليومي" action={<select className="input !w-auto" aria-label="المدة" value={range} onChange={(e) => setRange(+e.target.value)}><option value={7}>7 أيام</option><option value={14}>14 يوماً</option><option value={30}>30 يوماً</option><option value={90}>90 يوماً</option></select>}>
            <svg viewBox={`0 0 ${W} ${H + 20}`} className="w-full" role="img" aria-label="رسم أعمدة لـ XP اليومي">
              {days.map((d, i) => { const h = (d.xp / max) * H; return <g key={d.day}><rect x={i * bw + 2} y={H - h} width={Math.max(2, bw - 4)} height={h} fill="#d4af37" rx="2"><title>{d.day}: {d.xp} XP</title></rect></g>; })}
              <line x1="0" y1={H} x2={W} y2={H} stroke="#2a2a35" />
            </svg>
            <p className="text-xs text-legacy-muted">أعلى يوم: {max} XP · مجموع المدة: {days.reduce((a, d) => a + d.xp, 0)} XP</p>
          </Card>
          <Card title="الملخص">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-legacy-muted">Lifetime XP</dt><dd className="text-xl font-bold">{lifetimeXp(data)}</dd></div>
              <div><dt className="text-legacy-muted">Season XP</dt><dd className="text-xl font-bold">{seasonXp(data, currentSeason(data).id)}</dd></div>
              <div><dt className="text-legacy-muted">مهام مكتملة</dt><dd className="text-xl font-bold">{done.length}</dd></div>
              <div><dt className="text-legacy-muted">نسبة الإنجاز</dt><dd className="text-xl font-bold">{rate === null ? "—" : rate + "%"}</dd></div>
            </dl>
            <p className="mt-2 text-xs text-legacy-muted">النسبة تستثني المؤجلة والملغاة.</p>
          </Card>
          <Card title="توزيع الصعوبات (المكتملة)">
            <ul className="space-y-1 text-sm">{DIFFICULTIES.map((d) => { const n = done.filter((t) => t.difficulty === d).length; return <li key={d} className="flex items-center gap-2"><span className="w-20">{d}</span><div className="h-2 flex-1 rounded bg-legacy-line"><div className="h-2 rounded bg-legacy-gold" style={{ width: `${done.length ? (n / done.length) * 100 : 0}%` }} /></div><span className="w-6 text-end">{n}</span></li>; })}</ul>
          </Card>
          <Card title="أسبوعياً وشهرياً">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <ul>{[...byWeek.entries()].sort().reverse().slice(0, 6).map(([k, v]) => <li key={k} className="flex justify-between"><span>أسبوع {fmtDate(k)}</span><b>{v}</b></li>)}</ul>
              <ul>{[...byMonth.entries()].sort().reverse().slice(0, 6).map(([k, v]) => <li key={k} className="flex justify-between"><span>{k.slice(0, 7)}</span><b>{v}</b></li>)}</ul>
            </div>
          </Card>
          <Card title="مقارنة المواسم">
            <ul className="space-y-1 text-sm">{seasons.map((s) => { const x = s.status === "closed" ? s.finalXp ?? 0 : seasonXp(data, s.id); return <li key={s.id} className="flex justify-between"><span>{s.name} {s.status === "active" && "(جارٍ)"}</span><span>{x} XP — {s.finalRank ?? rankFromSeasonXp(x)}</span></li>; })}</ul>
          </Card>
          <Card title="سجل XP (آخر 30)" className="md:col-span-2">
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-legacy-muted"><th className="p-1 text-start">اليوم</th><th className="p-1 text-start">المصدر</th><th className="p-1 text-start">XP</th><th className="p-1 text-start">غير محتسبة</th></tr></thead>
              <tbody>{recent.map((e) => <tr key={e.id} className="border-t border-legacy-line"><td className="p-1">{e.day}</td><td className="p-1">{e.label}</td><td className="p-1 font-bold">{e.xp}</td><td className="p-1 text-legacy-muted">{e.uncounted ? `${e.uncounted} (${e.reason ?? ""})` : "—"}</td></tr>)}</tbody></table></div>
          </Card>
        </div>
      )}
    </>
  );
}
