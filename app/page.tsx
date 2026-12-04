"use client";
import Link from "next/link";
import { useApp } from "@/lib/store";
import { ACHIEVEMENTS, completeTask, countedToday, currentSeason, goalProgress, lifetimeXp, liveGoals, liveTasks, seasonXp, today, tokenBalance, xpByDay } from "@/lib/actions";
import { DAILY_CAP, GOAL_LABEL, levelProgress, rankProgress, weekStart } from "@/lib/engine";
import { Badge, Card, Empty, PageTitle, Progress, fmtDate } from "@/components/ui";

export default function Dashboard() {
  const { data, mutate, session } = useApp();
  const tk = today(data);
  const season = currentSeason(data);
  const sxp = seasonXp(data, season.id);
  const lxp = lifetimeXp(data);
  const rank = rankProgress(sxp);
  const lvl = levelProgress(lxp);
  const counted = countedToday(data, tk);
  const todays = liveTasks(data).filter((t) => !t.archived && t.status !== "done" && t.status !== "cancelled" && t.dueDate && t.dueDate <= tk).slice(0, 8);
  const doneToday = data.ledger.filter((e) => e.kind === "task" && e.day === tk);
  const goals = liveGoals(data).filter((g) => g.status === "active");
  const wk = xpByDay(data, 7).reduce((a, x) => a + x.xp, 0);
  const done = liveTasks(data).filter((t) => t.status === "done").length;
  const name = data.settings.displayName || session?.user.email?.split("@")[0] || "أيها اللاعب";
  const ended = tk > season.end;

  return (
    <>
      <PageTitle title={`أهلاً، ${name}`} sub={`${season.name} · ${fmtDate(season.start)} → ${fmtDate(season.end)}`} />
      {ended && (
        <p className="mb-4 rounded-lg border border-legacy-gold p-3 text-sm text-legacy-gold">
          انتهى {season.name}. يمكنك إغلاقه من <Link className="underline" href="/legacy/">صفحة الإرث</Link> لاستلام رموزك.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="الرتبة (الموسم الحالي)">
          <div className="mb-2 flex items-end justify-between">
            <span className="text-3xl font-extrabold text-legacy-gold">{rank.rank}</span>
            <span className="text-sm text-legacy-muted">{sxp} Season XP</span>
          </div>
          <Progress value={rank.pct} label="تقدم الرتبة" />
          <p className="mt-2 text-xs text-legacy-muted">{rank.next ? `متبقٍ ${rank.remaining} XP للوصول إلى ${rank.next}` : "أعلى رتبة!"}</p>
        </Card>
        <Card title="المستوى الدائم">
          <div className="mb-2 flex items-end justify-between">
            <span className="text-3xl font-extrabold">Lv {lvl.level} <span className="text-base text-legacy-gold">{lvl.title}</span></span>
            <span className="text-sm text-legacy-muted">{lxp} Lifetime XP</span>
          </div>
          <Progress value={lvl.pct} label="تقدم المستوى" />
          <p className="mt-2 text-xs text-legacy-muted">{lvl.into} / {lvl.needed} — متبقٍ {lvl.remaining} XP للمستوى التالي</p>
        </Card>

        <Card title="مهام اليوم" action={<Link href="/tasks/" className="text-xs text-legacy-gold underline">كل المهام</Link>}>
          <div className="mb-3">
            <div className="mb-1 flex justify-between text-xs text-legacy-muted"><span>السقف اليومي للمهام الروتينية</span><span>{counted} / {DAILY_CAP} XP</span></div>
            <Progress value={(counted / DAILY_CAP) * 100} label="السقف اليومي" />
            {counted >= DAILY_CAP && <p className="mt-1 text-xs text-amber-400">بلغت السقف اليومي: المهام الروتينية الإضافية تُسجَّل بلا XP (ليست فشلاً — ارتح!).</p>}
          </div>
          {todays.length === 0 ? <Empty text="لا مهام مستحقة اليوم. أضف مهمة من صفحة المهام." /> : (
            <ul className="space-y-2">
              {todays.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 rounded-lg border border-legacy-line p-2">
                  <span className="text-sm">{t.title} <Badge tone="gold">{t.xpExpected} XP</Badge></span>
                  <button className="btn btn-gold !py-1" onClick={() => mutate((d) => completeTask(d, t.id))}>إكمال</button>
                </li>
              ))}
            </ul>
          )}
          {doneToday.length > 0 && <p className="mt-2 text-xs text-legacy-muted">أُنجز اليوم: {doneToday.length} مهمة</p>}
        </Card>

        <Card title="الأهداف النشطة" action={<Link href="/goals/" className="text-xs text-legacy-gold underline">إدارة</Link>}>
          {goals.length === 0 ? <Empty text="لا أهداف نشطة بعد." /> : (
            <ul className="space-y-3">
              {goals.slice(0, 5).map((g) => {
                const p = goalProgress(data, g);
                return (
                  <li key={g.id}>
                    <div className="mb-1 flex justify-between text-sm"><span>{g.title} <Badge>{GOAL_LABEL[g.period]}</Badge></span><span className="text-legacy-muted">{p.pct}%</span></div>
                    <Progress value={p.pct} label={g.title} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="ملخص">
          <dl className="grid grid-cols-2 gap-3 text-center">
            <div><dt className="text-xs text-legacy-muted">مهام مكتملة</dt><dd className="text-2xl font-bold">{done}</dd></div>
            <div><dt className="text-xs text-legacy-muted">XP آخر 7 أيام</dt><dd className="text-2xl font-bold">{wk}</dd></div>
            <div><dt className="text-xs text-legacy-muted">الإنجازات</dt><dd className="text-2xl font-bold">{data.unlocks.length}/{ACHIEVEMENTS.length}</dd></div>
            <div><dt className="text-xs text-legacy-muted">Legacy Tokens</dt><dd className="text-2xl font-bold text-legacy-gold">{tokenBalance(data)}</dd></div>
          </dl>
        </Card>

        <Card title="آخر الإنجازات المفتوحة">
          {data.unlocks.length === 0 ? <Empty text="لم تفتح أي إنجاز بعد. أول إنجاز: أكمل 10 مهام." /> : (
            <ul className="space-y-2 text-sm">
              {[...data.unlocks].sort((a, b) => (a.unlockedAt < b.unlockedAt ? 1 : -1)).slice(0, 4).map((u) => (
                <li key={u.key}>🏆 {ACHIEVEMENTS.find((a) => a.key === u.key)?.title} <span className="text-xs text-legacy-muted">{fmtDate(u.unlockedAt)}</span></li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-legacy-muted">بداية الأسبوع الحالي: {fmtDate(weekStart(tk))}</p>
        </Card>
      </div>
    </>
  );
}
