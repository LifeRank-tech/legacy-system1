"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useApp, type SyncStatus } from "@/lib/store";
import { fmtTime } from "./ui";

const NAV = [
  { href: "/", label: "الرئيسية", icon: "🏠" },
  { href: "/tasks/", label: "المهام", icon: "⚔️" },
  { href: "/goals/", label: "الأهداف", icon: "🐉" },
  { href: "/achievements/", label: "الإنجازات", icon: "🏆" },
  { href: "/legacy/", label: "الإرث", icon: "👑" },
  { href: "/statistics/", label: "الإحصاءات", icon: "📊" },
  { href: "/calendar/", label: "التقويم", icon: "📅" },
  { href: "/profile/", label: "الملف", icon: "🧙" },
  { href: "/settings/", label: "الإعدادات", icon: "⚙️" },
];

const SYNC: Record<SyncStatus, { t: string; c: string }> = {
  local: { t: "محلي (بلا حساب)", c: "text-legacy-muted" },
  synced: { t: "Synced", c: "text-emerald-400" },
  syncing: { t: "Syncing…", c: "text-sky-400" },
  offline: { t: "Offline", c: "text-amber-400" },
  error: { t: "Error", c: "text-red-400" },
  attention: { t: "Needs Attention", c: "text-red-400" },
};

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname() || "/";
  const { ready, session, syncStatus, syncMessage, lastSync, syncNow, toasts } = useApp();
  const [open, setOpen] = useState(false);
  const bare = path.startsWith("/login") || path.startsWith("/reset");
  const s = SYNC[syncStatus];
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h.replace(/\/$/, "")));

  if (bare) return <main className="mx-auto min-h-screen max-w-md p-4">{children}</main>;

  return (
    <div className="min-h-screen pb-20 lg:pb-6">
      <header className="sticky top-0 z-30 border-b border-legacy-line bg-legacy-dark/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="text-lg font-extrabold tracking-wide text-legacy-gold">LEGACY SYSTEM</Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`rounded-lg px-3 py-2 text-sm ${active(n.href) ? "bg-legacy-panel text-legacy-gold" : "text-legacy-muted hover:text-legacy-fg"}`}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={() => void syncNow()} disabled={!session} title={syncMessage || (lastSync ? "آخر مزامنة: " + fmtTime(lastSync) : "")} className={`btn !px-3 !py-1 text-xs ${s.c}`} aria-label={`حالة المزامنة: ${s.t}. اضغط للمزامنة الآن`}>
              ● {s.t}{session ? " ⟳" : ""}
            </button>
            {session ? null : <Link href="/login/" className="btn btn-gold !px-3 !py-1 text-xs">دخول</Link>}
            <button className="btn !px-3 lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="القائمة">☰</button>
          </div>
        </div>
        {open && (
          <nav className="grid grid-cols-3 gap-2 border-t border-legacy-line p-3 lg:hidden" aria-label="القائمة">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="btn flex-col !py-3 text-xs">
                <span aria-hidden>{n.icon}</span>{n.label}
              </Link>
            ))}
          </nav>
        )}
        {lastSync && syncStatus !== "synced" && session && <p className="px-4 pb-1 text-center text-[11px] text-legacy-muted">آخر مزامنة ناجحة: {fmtTime(lastSync)} {syncMessage && `— ${syncMessage}`}</p>}
      </header>

      {!session && ready && (
        <p className="mx-auto mt-3 max-w-6xl rounded-lg border border-legacy-line bg-legacy-panel px-4 py-2 text-sm text-legacy-muted">
          تستخدم التطبيق محلياً على هذا الجهاز فقط. <Link href="/login/" className="text-legacy-gold underline">سجّل الدخول أو أنشئ حساباً</Link> لتفعيل المزامنة بين الهاتف والحاسوب.
        </p>
      )}

      <main className="mx-auto max-w-6xl p-4">{ready ? children : <p className="py-20 text-center text-legacy-muted">جارٍ التحميل…</p>}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-legacy-line bg-legacy-dark lg:hidden" aria-label="تنقل سريع">
        {NAV.slice(0, 4).map((n) => (
          <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`flex flex-col items-center py-2 text-[11px] ${active(n.href) ? "text-legacy-gold" : "text-legacy-muted"}`}>
            <span aria-hidden className="text-lg">{n.icon}</span>{n.label}
          </Link>
        ))}
        <button onClick={() => setOpen(!open)} className="flex flex-col items-center py-2 text-[11px] text-legacy-muted"><span aria-hidden className="text-lg">☰</span>المزيد</button>
      </nav>

      <div className="pointer-events-none fixed inset-x-0 top-16 z-40 mx-auto flex max-w-md flex-col gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={`toast pointer-events-auto rounded-xl border px-4 py-3 text-sm shadow-lg ${t.kind === "error" ? "border-red-500 bg-red-950 text-red-100" : t.kind === "info" ? "border-legacy-line bg-legacy-panel" : "border-legacy-gold bg-legacy-panel text-legacy-gold"}`}>
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
