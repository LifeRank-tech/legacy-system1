"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { updateSettings } from "@/lib/actions";
import { mergeData, normalize, validateImport, type AppData } from "@/lib/model";
import { deleteCloudData } from "@/lib/sync";
import { idbDelete, idbGet } from "@/lib/idb";
import { Card, Field, PageTitle, fmtTime } from "@/components/ui";

const ZONES = ["Africa/Algiers", "Africa/Cairo", "Europe/Paris", "Europe/London", "Asia/Riyadh", "Asia/Dubai", "America/New_York", "UTC"];
const count = (d: AppData) => `${d.tasks.length} مهمة · ${d.goals.length} هدف · ${d.ledger.length} سجل XP · ${d.tokens.length} معاملة رموز · ${d.unlocks.length} إنجاز`;

export default function SettingsPage() {
  const { data, mutate, replaceAll, session, signOut, syncNow, syncStatus, lastSync, notify, userKey } = useApp();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<AppData | null>(null);

  function exportJson() {
    const blob = new Blob([JSON.stringify({ app: "legacy-system", version: 1, exportedAt: new Date().toISOString(), data }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `legacy-system-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  async function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const raw = JSON.parse(await f.text());
      const err = validateImport(raw);
      if (err) return notify({ kind: "error", text: err });
      setPending(normalize(raw.data));
    } catch {
      notify({ kind: "error", text: "تعذّر قراءة الملف: ليس JSON صالحاً." });
    }
  }
  function applyImport(mode: "merge" | "replace") {
    if (!pending) return;
    if (mode === "replace" && !confirm("الاستبدال سيحذف بيانات هذا الحساب الحالية على هذا الجهاز (وستُزامَن). متأكد؟")) return;
    exportJson(); // نسخة أمان قبل أي تغيير
    replaceAll(mode === "merge" ? mergeData(data, pending) : pending);
    setPending(null);
    notify({ kind: "info", text: mode === "merge" ? "تم الدمج." : "تم الاستبدال." });
  }
  async function importGuest() {
    const g = await idbGet<AppData>("data:guest");
    if (!g) return notify({ kind: "error", text: "لا توجد بيانات محلية بلا حساب." });
    const gd = normalize(g);
    if (confirm(`دمج بيانات الاستخدام المحلي (${count(gd)}) في هذا الحساب؟ لن تُحذف النسخة المحلية.`)) {
      replaceAll(mergeData(data, gd));
      notify({ kind: "info", text: "تم دمج البيانات المحلية." });
    }
  }

  return (
    <>
      <PageTitle title="الإعدادات والنسخ الاحتياطي" />
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="التفضيلات">
          <div className="space-y-3">
            <Field label="المنطقة الزمنية (تحدد حدود اليوم والسقف)">
              <select className="input" value={data.settings.timezone} onChange={(e) => mutate((d) => updateSettings(d, { timezone: e.target.value }))}>
                {[...new Set([data.settings.timezone, ...ZONES])].map((z) => <option key={z}>{z}</option>)}
              </select>
            </Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={data.settings.reducedMotion} onChange={(e) => mutate((d) => updateSettings(d, { reducedMotion: e.target.checked }))} /> تقليل الحركة وإيقاف المؤثرات</label>
            <p className="text-xs text-legacy-muted">اللغة: العربية (RTL). المظهر: داكن.</p>
          </div>
        </Card>

        <Card title="الحساب والمزامنة">
          {session ? (
            <div className="space-y-2 text-sm">
              <p dir="ltr" className="text-start">{session.user.email}</p>
              <p>الحالة: <b>{syncStatus}</b> · آخر مزامنة: {fmtTime(lastSync)}</p>
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-gold" onClick={() => void syncNow()}>Sync Now</button>
                <button className="btn" onClick={importGuest}>دمج بيانات الاستخدام المحلي</button>
                <button className="btn" onClick={async () => { await signOut(); router.replace("/login/"); }}>تسجيل الخروج</button>
              </div>
              <p className="text-xs text-legacy-muted">الخروج لا يحذف بياناتك المحلية. على جهاز مشترك احذفها يدوياً بالزر أدناه.</p>
            </div>
          ) : <p className="text-sm text-legacy-muted">لا حساب مسجّل. بياناتك على هذا الجهاز فقط. <button className="text-legacy-gold underline" onClick={() => router.push("/login/")}>سجّل الدخول</button> لتفعيل المزامنة.</p>}
        </Card>

        <Card title="تصدير">
          <p className="mb-2 text-xs text-amber-300">⚠️ ملف JSON يحتوي بيانات شخصية. احفظه في مكان آمن ولا تشاركه.</p>
          <button className="btn btn-gold" onClick={exportJson}>تنزيل نسخة كاملة (JSON)</button>
          <p className="mt-2 text-xs text-legacy-muted">الحالي: {count(data)}</p>
        </Card>

        <Card title="استيراد">
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={pickFile} />
          <button className="btn" onClick={() => fileRef.current?.click()}>اختيار ملف…</button>
          {pending && (
            <div className="mt-3 rounded-lg border border-legacy-gold p-3 text-sm">
              <p className="font-bold">معاينة الملف</p>
              <p>{count(pending)}</p>
              <p className="mb-2 text-xs text-legacy-muted">سيُنزَّل نسخة أمان من بياناتك الحالية قبل التطبيق.</p>
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-gold" onClick={() => applyImport("merge")}>دمج (آمن)</button>
                <button className="btn btn-danger" onClick={() => applyImport("replace")}>استبدال</button>
                <button className="btn" onClick={() => setPending(null)}>إلغاء</button>
              </div>
            </div>
          )}
        </Card>

        <Card title="منطقة الخطر" className="md:col-span-2 !border-red-900">
          <p className="mb-3 text-xs text-legacy-muted">⚠️ مسح بيانات المتصفح أو حذف بيانات الموقع يمحو النسخة المحلية. صدّر نسخة احتياطية بانتظام.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-danger" onClick={async () => {
              if (!confirm("حذف بيانات هذا الحساب من هذا الجهاز فقط؟ (النسخة السحابية تبقى وتعود عند المزامنة)")) return;
              await idbDelete(`data:${userKey}`); await idbDelete(`last:${userKey}`); location.reload();
            }}>حذف النسخة المحلية</button>
            {session && <button className="btn btn-danger" onClick={async () => {
              if (!confirm("سيُحذف كل ما في السحابة لحسابك (مهام، XP، إنجازات…) نهائياً، وستبقى النسخة المحلية. تأكيد؟")) return;
              if (prompt("اكتب «حذف» للتأكيد:") !== "حذف") return;
              try { await deleteCloudData(session.user.id); notify({ kind: "info", text: "حُذفت البيانات السحابية. ستُرفَع النسخة المحلية عند المزامنة التالية." }); } catch (e) { notify({ kind: "error", text: (e as Error).message }); }
            }}>حذف البيانات السحابية</button>}
          </div>
          {session && <p className="mt-3 text-xs text-legacy-muted">حذف حساب تسجيل الدخول نفسه (auth.users) يتطلب صلاحية إدارية لا يملكها المتصفح: من لوحة Supabase → Authentication → Users → Delete user. راجع SETUP.md.</p>}
        </Card>
      </div>
    </>
  );
}
