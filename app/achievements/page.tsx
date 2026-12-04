"use client";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { ACHIEVEMENTS } from "@/lib/actions";
import { RARITY_XP, type Rarity } from "@/lib/engine";
import { Badge, Card, PageTitle, Progress, fmtDate } from "@/components/ui";

const ORDER: Rarity[] = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];
const TONE = { Common: "gray", Uncommon: "green", Rare: "blue", Epic: "gold", Legendary: "red" } as const;

export default function AchievementsPage() {
  const { data } = useApp();
  const [flt, setFlt] = useState<"all" | "unlocked" | "locked">("all");
  const rows = ACHIEVEMENTS.map((a) => ({ a, u: data.unlocks.find((x) => x.key === a.key), c: a.check(data) }))
    .filter((r) => (flt === "all" ? true : flt === "unlocked" ? !!r.u : !r.u))
    .sort((x, y) => ORDER.indexOf(x.a.rarity) - ORDER.indexOf(y.a.rarity));
  return (
    <>
      <PageTitle title="الإنجازات" sub={`${data.unlocks.length} من ${ACHIEVEMENTS.length} مفتوحة. المكافأة تُمنح مرة واحدة وخارج السقف اليومي.`} />
      <div className="mb-4 flex gap-2">
        {(["all", "unlocked", "locked"] as const).map((k) => <button key={k} className={`btn ${flt === k ? "btn-gold" : ""}`} onClick={() => setFlt(k)}>{k === "all" ? "الكل" : k === "unlocked" ? "المفتوحة" : "المقفلة"}</button>)}
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {rows.map(({ a, u, c }) => (
          <li key={a.key}><Card className={u ? "!border-legacy-gold" : "opacity-90"}>
            <div className="mb-1 flex items-center justify-between"><h3 className="font-bold">{u ? "🏆" : "🔒"} {a.title}</h3><Badge tone={TONE[a.rarity]}>{a.rarity} · +{RARITY_XP[a.rarity]} XP</Badge></div>
            <p className="mb-2 text-sm text-legacy-muted">{a.desc}</p>
            {u ? <p className="text-xs text-emerald-400">فُتح في {fmtDate(u.unlockedAt)}</p> : (<><Progress value={(c.cur / c.target) * 100} label={a.title} /><p className="mt-1 text-xs text-legacy-muted">{c.cur} / {c.target}</p></>)}
          </Card></li>
        ))}
      </ul>
    </>
  );
}
