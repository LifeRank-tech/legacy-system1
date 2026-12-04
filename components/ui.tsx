"use client";
import React from "react";

export function Card({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="text-base font-bold text-legacy-gold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} className="h-3 w-full overflow-hidden rounded-full bg-legacy-line">
      <div className="bar h-full rounded-full bg-legacy-gold" style={{ width: `${v}%` }} />
    </div>
  );
}

export function Badge({ children, tone = "gray" }: { children: React.ReactNode; tone?: "gray" | "gold" | "green" | "red" | "blue" }) {
  const t = { gray: "border-legacy-line text-legacy-muted", gold: "border-legacy-gold text-legacy-gold", green: "border-emerald-500 text-emerald-400", red: "border-red-500 text-red-400", blue: "border-sky-500 text-sky-400" }[tone];
  return <span className={`inline-block rounded-full border px-2 py-0.5 text-xs ${t}`}>{children}</span>;
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-legacy-muted">{label}</span>
      {children}
    </label>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="rounded-lg border border-dashed border-legacy-line p-4 text-center text-sm text-legacy-muted">{text}</p>;
}

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-4">
      <h1 className="text-2xl font-extrabold text-legacy-fg">{title}</h1>
      {sub && <p className="text-sm text-legacy-muted">{sub}</p>}
    </div>
  );
}

export const fmtDate = (k: string) => {
  if (!k) return "—";
  try {
    return new Date(k.length <= 10 ? k + "T00:00:00Z" : k).toLocaleDateString("ar-u-nu-latn", { timeZone: k.length <= 10 ? "UTC" : undefined, day: "numeric", month: "short", year: "numeric" });
  } catch {
    return k;
  }
};
export const fmtTime = (iso: string | null) => (iso ? new Date(iso).toLocaleString("ar-u-nu-latn", { dateStyle: "short", timeStyle: "short" }) : "—");

export const DIFF_LABEL: Record<string, string> = { Easy: "Easy · 2", Normal: "Normal · 5", Hard: "Hard · 10", Epic: "Epic · 20", Legendary: "Legendary · 40" };
export const STATUS_LABEL: Record<string, string> = { todo: "لم تبدأ", doing: "قيد التنفيذ", done: "مكتملة", postponed: "مؤجلة", cancelled: "ملغاة" };
