"use client";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { ACHIEVEMENTS, currentSeason, lifetimeXp, liveTasks, owns, seasonXp, updateSettings } from "@/lib/actions";
import { SHOP, levelProgress, rankFromSeasonXp } from "@/lib/engine";
import { Badge, Card, Empty, Field, PageTitle, Progress, fmtDate } from "@/components/ui";

export default function ProfilePage() {
  const { data, mutate, session } = useApp();
  const [name, setName] = useState(data.settings.displayName);
  const lxp = lifetimeXp(data);
  const lv = levelProgress(lxp);
  const season = currentSeason(data);
  const closed = data.seasons.filter((s) => s.status === "closed");
  const ownedItems = SHOP.filter((i) => owns(data, i.id));
  const done = liveTasks(data).filter((t) => t.status === "done").length;
  return (
    <>
      <PageTitle title="الملف الشخصي والمستويات" />
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="اللاعب">
          <div className="mb-3 flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-full border-2 border-legacy-gold text-2xl" aria-hidden>🧙</div><div><p className="font-bold">{data.settings.displayName || "بلا اسم"}</p><p className="text-xs text-legacy-muted" dir="ltr">{session?.user.email ?? "حساب محلي"}</p></div></div>
          <Field label="اسم العرض"><input className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <button className="btn btn-gold mt-2" onClick={() => mutate((d) => updateSettings(d, { displayName: name.trim() }))}>حفظ</button>
        </Card>
        <Card title="المستوى">
          <p className="text-3xl font-extrabold">Lv {lv.level} <span className="text-base text-legacy-gold">{lv.title}</span></p>
          <p className="mb-2 text-sm text-legacy-muted">{lxp} Lifetime XP</p>
          <Progress value={lv.pct} label="تقدم المستوى" />
          <p className="mt-1 text-xs text-legacy-muted">{lv.into}/{lv.needed} — متبقٍ {lv.remaining}</p>
          <p className="mt-3 text-sm">مهام مكتملة: <b>{done}</b> · إنجازات: <b>{data.unlocks.length}/{ACHIEVEMENTS.length}</b> · {season.name}: <b>{seasonXp(data, season.id)}</b> XP ({rankFromSeasonXp(seasonXp(data, season.id))})</p>
        </Card>
        <Card title="سجل الرتب السنوية">
          {closed.length === 0 ? <Empty text="لا مواسم مغلقة بعد." /> : <ul className="space-y-1 text-sm">{closed.map((s) => <li key={s.id}>{s.name}: <b className="text-legacy-gold">{s.finalRank}</b> ({s.finalXp} XP)</li>)}</ul>}
        </Card>
        <Card title="الأوسمة والإنجازات">
          {data.unlocks.length === 0 && ownedItems.length === 0 ? <Empty text="لا أوسمة بعد." /> : (
            <div className="flex flex-wrap gap-2">
              {data.unlocks.map((u) => <Badge key={u.key} tone="gold">🏆 {ACHIEVEMENTS.find((a) => a.key === u.key)?.title} · {fmtDate(u.unlockedAt)}</Badge>)}
              {ownedItems.map((i) => <Badge key={i.id} tone="blue">👑 {i.name}</Badge>)}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
