import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

const MESSAGES: Record<string, string> = {
  "Invalid login credentials": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  "Email not confirmed": "لم يتم تأكيد البريد بعد. افتح الرسالة المرسلة إلى بريدك وأكّد الحساب.",
  "User already registered": "هذا البريد مسجّل مسبقاً. جرّب تسجيل الدخول.",
  "Signup requires a valid password": "كلمة المرور غير صالحة.",
  "New password should be different from the old password.": "يجب أن تختلف كلمة المرور الجديدة عن القديمة.",
  "Auth session missing!": "انتهت الجلسة. سجّل الدخول من جديد.",
};

export function arabicAuthError(message: string): string {
  if (MESSAGES[message]) return MESSAGES[message];
  if (/password should be at least/i.test(message)) return "كلمة المرور قصيرة جداً (6 أحرف على الأقل).";
  if (/rate limit|too many/i.test(message)) return "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.";
  if (/fetch|network/i.test(message)) return "تعذّر الاتصال بالإنترنت. تحقق من الشبكة.";
  if (/invalid.*email|unable to validate email/i.test(message)) return "صيغة البريد الإلكتروني غير صحيحة.";
  return "حدث خطأ غير متوقع: " + message;
}
