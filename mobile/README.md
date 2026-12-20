# BASOUL Mobile

تطبيق Expo / React Native ضمن منظومة BASOUL، ويستخدم نفس منطق الأعمال وخدمات البيانات المعتمدة مع الحفاظ على حدود المنصة المحمولة.

## الهوية الحالية

- الاسم المرئي: **BASOUL**
- الإصدار: `4.0.0`
- المنشور على Google Play: **4.0.0 (versionCode 35)** في Closed Alpha — ليس إنتاجًا عامًا بعد.
- `versionCode` على `main`: **36** (في `mobile/app.json`)، أي أعلى من المنشور على Play.
- قاعدة الرفع: قبل كل بناء إنتاجي يجب رفع `versionCode` ليكون أعلى من أعلى `versionCode` رُفع إلى Play على الإطلاق (Play يرفض أي حزمة ليست أعلى من المنشورة)، وبعد كل رفع إلى Play يجب رفع أرضية الحارس في `tests/google-play-production.test.mjs` لتطابق الرقم المنشور الجديد.
- Sentry للجوال مفعّل في الكود: إضافة `@sentry/react-native/expo` معلنة في `mobile/app.json`، والتهيئة في `mobile/src/config/sentry.ts` تعمل عند توفر `EXPO_PUBLIC_SENTRY_DSN` وقت البناء. أثره يظهر في أول بناء جديد يُبنى بهذا الكود؛ البناء المنشور (35) سابق له.
- سجل بناء Android 4.0.0 (32) التاريخي: [تفاصيل البناء والتحقق](../docs/releases/ANDROID_V4_0_0_BUILD32_2026-10-27.md)
- الهوية البصرية: BASOUL Brand Foundation
- YVL: للميكانيكا فقط مثل spacing وRTL وإمكانية الوصول والحركة

تظل المعرّفات التقنية الحالية مثل `slug` وscheme وiOS bundle identifier وAndroid package وEAS project ID كما هي إلى أن تتم الموافقة على migration مستقلة لها.

## الإعداد

```bash
cd mobile
cp .env.example .env
npm install
npm run start
```

أدخل في `.env`:

```env
EXPO_PUBLIC_SUPABASE_URL=your-project-url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## الوظائف الحالية

- تسجيل الدخول والجلسة المستمرة
- Dashboard ببيانات حية
- عرض المشاريع
- عرض الإشعارات وتحديدها كمقروءة
- تحديث البيانات وتسجيل الخروج

## ملاحظة

تطبيق الهاتف له تثبيت npm مستقل عن تطبيق Next.js لحماية توافق React وExpo. لا يتم تغيير Supabase Production أو RLS/Auth أو معرّفات التوقيع ضمن أعمال التوحيد البصري.

Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.
