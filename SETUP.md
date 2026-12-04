# SETUP — خطوة بخطوة

## 1) تشغيل محلي
```bash
npm install
npm run dev
```
الملف `.env.local` موجود ويحوي مفتاح Supabase العام (Publishable). إن حذفته فالتطبيق يعمل بنفس القيم الافتراضية. القالب في `.env.example`.

## 2) إنشاء الجدول في Supabase (مرة واحدة — إلزامي للمزامنة)
1. افتح مشروعك: https://supabase.com/dashboard/project/ljoytxoidgctlvifcpat
2. **SQL Editor → New query**، الصق محتوى `supabase/migrations/20261203000001_user_data.sql` ثم **Run**.
3. تحقق (يجب `rowsecurity = true` و4 سياسات):
```sql
select tablename, rowsecurity from pg_tables where tablename = 'user_data';
select policyname, cmd from pg_policies where tablename = 'user_data';
```
> الملف آمن لإعادة التشغيل ولا يحذف أي بيانات. **لم أنفّذه أنا** (لا صلاحية لي على مشروعك) — حتى تنفّذه ستظهر حالة المزامنة «Needs Attention».
> إن كنت شغّلت SQL القديم من النسخة السابقة وفشل فلا شيء لتنظيفه غالباً؛ راجع Table Editor للتأكد.

## 3) إعدادات Auth (Authentication → URL Configuration)
- **Site URL**: `https://USERNAME.github.io/REPO/` (رابط GitHub Pages الفعلي).
- **Redirect URLs** أضف:
  - `https://USERNAME.github.io/REPO/login/`
  - `https://USERNAME.github.io/REPO/reset/`
  - `http://localhost:3000/login/` و`http://localhost:3000/reset/`
- **Providers → Email**: فعّل. «Confirm email» اختياري: إن فُعّل يصل المستخدم رابط تأكيد.

## 4) النشر على GitHub Pages
1. أنشئ مستودعاً وارفع المشروع (`.env.local` مُتجاهَل تلقائياً).
2. **Settings → Pages → Source: GitHub Actions**.
3. **Settings → Secrets and variables → Actions → Variables**: أضف `NEXT_PUBLIC_SUPABASE_URL` و`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (قيم عامة).
4. ادفع إلى `main`؛ ينشر `.github/workflows/deploy.yml` تلقائياً مع `NEXT_PUBLIC_BASE_PATH=/اسم-المستودع`.
- بناء يدوي: `NEXT_PUBLIC_BASE_PATH=/REPO npm run build` ثم انشر `out/`.

## 5) تثبيت PWA
- **Android (Chrome)**: افتح الرابط → ⋮ → «تثبيت التطبيق».
- **Windows (Chrome/Edge)**: أيقونة التثبيت في شريط العنوان → تثبيت.
- الـ Service Worker يعمل في نسخة الإنتاج فقط (ليس في `npm run dev`).

## 6) المزامنة بين الهاتف والحاسوب
سجّل الدخول بنفس الحساب على الجهازين. يُحفظ كل شيء محلياً أولاً ثم يُرفع، وتُسحب تغييرات الجهاز الآخر عند الفتح، كل 45 ثانية، وعند العودة للتبويب أو عودة الإنترنت، وبزر **Sync Now**. دون إنترنت تستمر بالعمل وتُرفع التغييرات لاحقاً (مع backoff). الحالات: Synced / Syncing / Offline / Error / Needs Attention.

## 7) النسخ الاحتياطي
الإعدادات → **تنزيل نسخة كاملة (JSON)**. للاستعادة: **اختيار ملف** → معاينة → **دمج** (آمن) أو **استبدال**؛ يُنزَّل تلقائياً نسخة أمان قبل التطبيق. الملف يحوي بيانات شخصية.

## 8) اختبار عزل المستخدمين (RLS)
أنشئ حسابين A وB. من حساب A في Console المتصفح (بعد تسجيل الدخول) جرّب جلب صف B: `supabase.from('user_data').select().eq('user_id','<id-of-B>')` يجب أن يعيد مصفوفة فارغة، وأي `update/delete` على صف B يؤثر على 0 صفوف.

## 9) حذف الحساب
التطبيق يحذف **بياناتك** من السحابة. حذف مستخدم Auth نفسه يحتاج صلاحية إدارية: Supabase → Authentication → Users → ⋯ → Delete user.
