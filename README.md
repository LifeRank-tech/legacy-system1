# LEGACY SYSTEM
**YOUR LIFE. YOUR LEVEL. YOUR LEGACY.**

نظام شخصي لإدارة المهام والأهداف بأسلوب RPG: XP، رتب موسمية، مستوى دائم، إنجازات، ورموز إرث. Next.js 14 (تصدير ثابت) + Supabase.

## التشغيل
```bash
npm install
npm run dev        # http://localhost:3000
npm test           # اختبارات الحسابات
npm run build      # يُنتج مجلد out/ للنشر الثابت
```
> إن كنت تملك نسخة قديمة: احذف `node_modules` و`.next` و`package-lock.json` قبل `npm install`.

## الصفحات
`/` الرئيسية · `/tasks` · `/goals` · `/achievements` · `/legacy` · `/statistics` · `/calendar` · `/profile` · `/settings` · `/login` · `/reset`

## المعمارية (قرار موثّق)
- **Static Export** (`output: "export"`) ليعمل على GitHub Pages؛ لا خادم Node.
- **Offline-first**: كل البيانات في IndexedDB أولاً، ثم تُزامَن مع Supabase.
- **المزامنة**: جدول واحد `user_data` (صف JSON لكل مستخدم + رقم نسخة). الدمج:
  سجلات XP/الرموز/الإنجازات تُدمج كاتحاد بمعرّفات حتمية (لا تتكرر أبداً)، والمهام/الأهداف/المواسم يفوز الأحدث لكل سجل، مع كتابة تفاؤلية مشروطة بالنسخة وإعادة محاولة عند التعارض.
- **RLS** على الجدول: المستخدم يقرأ ويكتب صفه فقط.
- الحسابات (XP/رتب/مستوى/إنجازات) في `lib/engine.ts` و`lib/actions.ts` كدوال نقية مُختبرة.

## القواعد المطبقة
XP: Easy 2 · Normal 5 · Hard 10 · Epic 20 · Legendary 40. السقف اليومي 20 XP للمهام **الروتينية** فقط (يُعرض المحتسب وغير المحتسب وسببه)؛ المهام الاستثنائية والإنجازات والأهداف خارجه. اليوم بتوقيت `Africa/Algiers` افتراضياً. الرتب من Season XP، والمستوى من Lifetime XP بالمعادلة `100(L-1)+25(L-1)(L-2)/2`. لا خصم ولا نقاط سالبة.

## ما نُفِّذ وما لم يُنفَّذ
راجع `CHANGELOG.md` (قسم «حدود معروفة») للصدق الكامل.

المزيد: `SETUP.md` (إعداد Supabase والنشر والتثبيت) · `SECURITY.md`.
