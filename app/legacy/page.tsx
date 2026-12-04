"use client";
import { useApp } from "@/lib/store";
import { buyReward, closeSeason, currentSeason, owns, seasonXp, tokenBalance, today } from "@/lib/actions";
import { SHOP, TOKENS_BY_RANK, rankFromSeasonXp } from "@/lib/engine";
import { Badge, Card, Empty, PageTitle, fmtDate } from "@/components/ui";

export default function LegacyPage() {
  const { data, mutate } = useApp();
  const season = currentSeason(data);
  const xp = seasonXp(data, season.id);
  const rank = rankFromSeasonXp(xp);
  const bal = tokenBalance(data);
  const closed = data.seasons.filter((s) => s.status === "closed");
  const ended = today(data) > season.end;
  const hist = [...data.tokens].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return (
    <>
      <PageTitle title="الإرث (Legacy)" sub="الرموز لا تمنح XP ولا ترفع الرتبة أو المستوى." />
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="الرصيد"><p className="text-4xl font-extrabold text-legacy-gold">{bal} <span className="text-base">Legacy Tokens</span></p></Card>
        <Card title={`الموسم الحالي: ${season.name}`}>
          <p className="text-sm">{xp} Season XP — {rank} → عند الإغلاق: <b className="text-legacy-gold">+{TOKENS_BY_RANK[rank]} رمز</b></p>
          <p className="mt-1 text-xs text-legacy-muted">{fmtDate(season.start)} → {fmtDate(season.end)} {ended && "· انتهت المدة"}</p>
          <button className="btn btn-gold mt-3" onClick={() => confirm(`إغلاق ${season.name} نهائياً؟ سيُحفظ XP والرتبة (${rank}) ويبدأ الموسم التالي من 0، ويبقى Lifetime XP.`) && mutate((d) => closeSeason(d))}>إغلاق الموسم</button>
        </Card>
      </div>

      <div className="mt-4"><Card title="المتجر">
        <ul className="grid gap-2 md:grid-cols-2">
          {SHOP.map((i) => {
            const has = owns(data, i.id);
            return (
              <li key={i.id} className="flex items-center justify-between rounded-lg border border-legacy-line p-2 text-sm">
                <span>{i.name} <Badge tone="gold">{i.cost} 👑</Badge></span>
                {has ? <Badge tone="green">مملوك</Badge> : <button className="btn !py-1" disabled={bal < i.cost} onClick={() => mutate((d) => buyReward(d, i.id))}>شراء</button>}
              </li>
            );
          })}
        </ul>
      </Card></div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title="سجل الكسب والإنفاق">
          {hist.length === 0 ? <Empty text="لا معاملات بعد. تُكسب الرموز عند إغلاق موسم." /> : (
            <ul className="space-y-1 text-sm">{hist.map((t) => <li key={t.id} className="flex justify-between"><span>{t.label}</span><b className={t.amount >= 0 ? "text-emerald-400" : "text-red-400"}>{t.amount > 0 ? "+" : ""}{t.amount}</b></li>)}</ul>
          )}
        </Card>
        <Card title="أرشيف المواسم">
          {closed.length === 0 ? <Empty text="لا مواسم مؤرشفة بعد." /> : (
            <ul className="space-y-2 text-sm">{closed.map((s) => <li key={s.id} className="rounded-lg border border-legacy-line p-2"><b>{s.name}</b> — {s.finalRank} · {s.finalXp} XP · +{s.tokens} رمز <span className="block text-xs text-legacy-muted">أُغلق {fmtDate(s.closedAt ?? "")}</span></li>)}</ul>
          )}
        </Card>
      </div>
    </>
  );
}
