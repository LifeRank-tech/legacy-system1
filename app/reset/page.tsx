"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, arabicAuthError } from "@/lib/supabase";
import { Field } from "@/components/ui";

export default function ResetPage() {
  const router = useRouter();
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setHasSession(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === "PASSWORD_RECOVERY" || s) setHasSession(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return setMsg({ ok: false, text: arabicAuthError(error.message) });
    setMsg({ ok: true, text: "تم تغيير كلمة المرور." });
    setTimeout(() => router.replace("/"), 1200);
  }

  return (
    <div className="pt-10">
      <h1 className="mb-4 text-center text-2xl font-extrabold text-legacy-gold">إعادة تعيين كلمة المرور</h1>
      {hasSession === false ? (
        <p className="card text-sm text-legacy-muted">الرابط غير صالح أو منتهٍ. اطلب رابطاً جديداً من صفحة الدخول.</p>
      ) : (
        <form onSubmit={submit} className="card space-y-4">
          <Field label="كلمة المرور الجديدة">
            <input className="input" type="password" required minLength={6} autoComplete="new-password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {msg && <p role="alert" className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-300"}`}>{msg.text}</p>}
          <button className="btn btn-gold w-full" disabled={!hasSession}>حفظ</button>
        </form>
      )}
    </div>
  );
}
