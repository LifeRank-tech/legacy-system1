"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase, arabicAuthError } from "@/lib/supabase";
import { BASE_PATH } from "@/lib/config";
import { Field } from "@/components/ui";

type Mode = "login" | "signup" | "forgot";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.replace("/");
      } else if (mode === "signup") {
        if (password.length < 6) throw new Error("Password should be at least 6 characters");
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}${BASE_PATH}/login/` } });
        if (error) throw error;
        if (data.session) router.replace("/");
        else setMsg({ ok: true, text: "تم إنشاء الحساب. افتح بريدك واضغط رابط التأكيد ثم سجّل الدخول." });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}${BASE_PATH}/reset/` });
        if (error) throw error;
        setMsg({ ok: true, text: "إن كان البريد مسجلاً فستصلك رسالة لإعادة تعيين كلمة المرور." });
      }
    } catch (err) {
      setMsg({ ok: false, text: arabicAuthError((err as Error).message) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pt-10">
      <h1 className="mb-1 text-center text-3xl font-extrabold text-legacy-gold">LEGACY SYSTEM</h1>
      <p className="mb-6 text-center text-xs tracking-widest text-legacy-muted">YOUR LIFE. YOUR LEVEL. YOUR LEGACY.</p>
      <form onSubmit={submit} className="card space-y-4">
        <h2 className="text-lg font-bold">{mode === "login" ? "تسجيل الدخول" : mode === "signup" ? "إنشاء حساب" : "استعادة كلمة المرور"}</h2>
        <Field label="البريد الإلكتروني">
          <input className="input" type="email" required autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        {mode !== "forgot" && (
          <Field label="كلمة المرور">
            <input className="input" type="password" required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        )}
        {msg && <p role="alert" className={`rounded-lg border p-3 text-sm ${msg.ok ? "border-emerald-600 text-emerald-300" : "border-red-600 text-red-300"}`}>{msg.text}</p>}
        <button className="btn btn-gold w-full" disabled={busy}>{busy ? "…" : mode === "login" ? "دخول" : mode === "signup" ? "إنشاء الحساب" : "إرسال الرابط"}</button>
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          {mode !== "login" && <button type="button" className="text-legacy-gold underline" onClick={() => setMode("login")}>لدي حساب</button>}
          {mode !== "signup" && <button type="button" className="text-legacy-gold underline" onClick={() => setMode("signup")}>حساب جديد</button>}
          {mode === "login" && <button type="button" className="text-legacy-muted underline" onClick={() => setMode("forgot")}>نسيت كلمة المرور؟</button>}
        </div>
      </form>
      <p className="mt-4 text-center text-sm"><Link href="/" className="text-legacy-muted underline">متابعة محلياً بدون حساب</Link></p>
    </div>
  );
}
