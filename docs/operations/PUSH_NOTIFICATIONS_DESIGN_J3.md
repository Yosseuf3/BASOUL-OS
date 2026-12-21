# ج3 — Push حقيقي: دراسة جدوى وتصميم تنفيذي وخطة إثبات

**التاريخ:** 2026-12-21 · **الحالة:** مؤجل بقرار موثق حتى يتحقق شرط الطلب (انظر §2) · **النطاق:** BASOUL OS وحده (ويب + أندرويد)، منفصل عن BASOUL Accounting.

## 1. الوضع الحالي (مفحوص في المستودع، main `05f21c1`)

- إشعارات داخل التطبيق قائمة: جدول `public.notifications` (`user_id`, `module`, `priority`, `title`, `message`, `entity_id`, `is_read`) مع RLS «المستخدم يدير إشعاراته فقط»، وشاشة جوال `mobile/src/features/notifications/NotificationsScreen.tsx` وواجهة ويب `features/notifications/`.
- التوليد الحالي **ذاتي**: `lib/events/activity-service.ts` يدرج إشعاراً بـ`user_id` = الفاعل نفسه (إنشاء/إكمال مهمة/دفعة/نشر/حذف). لا يوجد إشعار لمستخدم آخر (إسناد مهمة لعضو، دعوة، ذكر) حتى الآن.
- لا Push إطلاقاً: لا `expo-notifications` في `mobile/package.json` (Expo 57.0.34)، لا توكنات أجهزة، لا `POST_NOTIFICATIONS` في أذونات AAB بناء 36، لا `google-services.json`، لا مفاتيح FCM في EAS.
- بناء 36 (4.0.0) قيد مراجعة Play لمسار الاختبار المغلق؛ 12 مختبراً منضماً وبوابة 12×14 تنتهي أقربها ~2026-12-27؛ لا مستخدمي إنتاج بعد، وملاحظات المختبرين غير موثقة.

## 2. حكم الجدوى: التأجيل الموثق، لا التنفيذ الآن

الخطة تشترط: «يُبنى بدليل طلب لا افتراضاً» وقرارها رقم 7: Push في ج3 فقط إن أظهر استخدام الإنتاج طلباً، وإلا تأجيل موثق لا يوهم بوجوده. الشروط غير متحققة الآن لأربعة أسباب قابلة للفحص:

1. **لا دليل طلب ممكناً بعد:** لا إنتاج حي ولا مستخدمون خارج المختبرين، فلا قياس لطلب Push ولا لشكوى غيابه. البناء الآن افتراض صريح.
2. **الأحداث الحالية لا تستحق Push:** دفع إشعار للمستخدم عن فعله هو (أنشأ/أكمل بنفسه) ضجيج يضر بثقة الإذن. Push الحقيقي يحتاج أولاً أحداثاً بين مستخدمين (إسناد، دعوة مقبولة/مرسلة، تعليق/ذكر، استحقاق قريب) — قرار منتج لم يُتخذ بعد.
3. **الإثبات مستحيل فوراً:** الإغلاق يشترط إشعاراً يصل جهازاً حقيقياً مقفل الشاشة وإيقافاً يوقفه فعلاً. يتطلب ذلك بناءً جديداً (37+) ومشروع Firebase ومفتاح FCM V1 يرفعه المستخدم إلى EAS و`google-services.json` — وكلها غير موجودة، وبناء 36 قيد مراجعة Play فلا يُستبدل أثناء بوابة المختبرين.
4. **أولوية:** المرحلة ج كلها خلف قرار أولوية تجارية (لا تنافس Accounting بلا قرار)، وبند Push آخرها قيمة قبل الإنتاج.

**شرط إعادة الفتح (أيٌّ منهما يكفي مع قرار أولوية):** (أ) طلب موثق من مستخدمي إنتاج/مختبرين (≥3 طلبات مستقلة أو شكوى غياب متكررة في الدعم)، أو (ب) إطلاق أحداث بين مستخدمين تجعل الغياب مؤلماً فعلياً (إسناد مهام داخل منظمة متعددة الأعضاء مستخدم فعلاً). عندها يُنفَّذ §3 كما هو دون إعادة تصميم.

## 3. التصميم التنفيذي (جاهز للتنفيذ عند تحقق الشرط)

### 3.1 أحداث تستحق Push (قائمة مغلقة أولاً)
إسناد مهمة إليك · دعوة منظمة · ذكر/تعليق عليك · استحقاق مهمة مسندة إليك خلال 24 ساعة. لا Push لأفعالك الذاتية أبداً. كل حدث يدرج صفاً في `notifications` للمستلم (لا للفاعل) — يتطلب تعديل توليد الإشعارات ليقبل مستلماً مختلفاً مع فحص عضوية منظمة في الخادم (RPC `security definer` يتحقق أن الفاعل والمستلم في منظمة واحدة؛ لا إدراج مباشر من العميل لمستخدم آخر حتى لا يُفتح باب إزعاج/تسريب عبر RLS الحالي).

### 3.2 قاعدة البيانات (ترحيل واحد، يُراجَع في PR ولا يُطبَّق إنتاجياً إلا بقرار)
```sql
create table public.push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null unique,
  platform text not null check (platform in ('android')), -- iOS خارج النطاق حالياً
  app_version text, enabled boolean not null default true,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.push_devices enable row level security;
-- المستخدم يسجّل/يحدّث/يحذف أجهزته فقط؛ القراءة للإرسال للخادم (service role) حصراً
create policy push_devices_own on public.push_devices
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  push_enabled boolean not null default false,          -- إيقاف افتراضي حتى إذن صريح
  push_categories jsonb not null default '{"assignment":true,"invitation":true,"mention":true,"due":true}',
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
create policy notification_preferences_own on public.notification_preferences
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
```
حذف الحساب (ج1) يحذف التوكنات والتفضيلات بـcascade — يُتحقق منه في اختبار عزل.

### 3.3 العميل (mobile، Expo SDK 57)
- `npx expo install expo-notifications expo-device` + plugin `expo-notifications` في `mobile/app.json` (يضيف `POST_NOTIFICATIONS` لأندرويد 13+؛ يُفحص مانيفست AAB بعد البناء ولا يُفترض).
- `mobile/src/services/push.ts`: لا طلب إذن عند أول تشغيل؛ زر صريح «تفعيل إشعارات الدفع» في شاشة الحساب/الإشعارات يشرح الفائدة قبل حوار النظام. عند القبول: قناة أندرويد `default` بأهمية عالية، `getExpoPushTokenAsync({projectId})` (projectId موجود في `extra.eas`)، upsert في `push_devices` + `push_enabled=true`. عند الرفض/الإيقاف: `enabled=false` وحذف/تعطيل التوكن خادمياً، وزر يفتح إعدادات النظام إن كان الرفض نهائياً.
- إعدادات إيقاف: مفتاح عام + مفاتيح فئات (§3.1) في شاشة الإشعارات، تُحفظ في `notification_preferences` وتُحترم خادمياً (لا إخفاء عميل فقط).
- النقر على الإشعار يفتح الشاشة ذات الصلة (`data: {screen, entityId}`)؛ وصوله والتطبيق مفتوح لا يكرر إشعاراً داخل التطبيق.
- تسجيل الخروج يعطّل توكن الجهاز الحالي حتى لا تصل إشعارات حساب لحساب آخر على الجهاز نفسه.

### 3.4 الإرسال الخادمي
- Supabase Edge Function `send-push` (service role، لا مفتاح في العميل): تُستدعى بـDatabase Webhook على INSERT في `notifications`، تتحقق من تفضيلات المستلم وفئته، تجلب أجهزته المفعّلة، وترسل إلى Expo Push API (`https://exp.host/--/api/v2/push/send`) بعنوان/نص مقتضبين بلا بيانات حساسة (لا مبالغ ولا محتوى مستندات في نص Push).
- إيصالات Expo تُفحص دورياً؛ `DeviceNotRegistered` يحذف التوكن. سجل إرسال (notification_id, device_id, status) بلا نص الإشعار، لقياس التسليم دون تخزين محتوى إضافي.
- حدود معدل لكل مستخدم/فئة تمنع عاصفة إشعارات عند إسناد جماعي.

### 3.5 البنية التحتية (خطوات المستخدم وحده)
مشروع Firebase باسم التطبيق → تطبيق أندرويد `com.yosseufradwan.os` → `google-services.json` في `mobile/` و`expo.android.googleServicesFile` في `app.json` → مفتاح حساب خدمة FCM V1 يُرفع إلى EAS (`eas credentials` أو لوحة Expo) ولا يدخل المستودع أبداً. مرجع Expo الرسمي: https://docs.expo.dev/push-notifications/fcm-credentials/

## 4. نصوص مقترحة (تُنشَر مع التنفيذ فقط، لا قبله)

**الخصوصية (legal.basoul.net/privacy) — إضافة عربية:** «إن فعّلت إشعارات الدفع، نخزّن رمز جهازك (Expo Push Token) وتفضيلات الإشعارات لتصلك تنبيهات عن إسناد المهام والدعوات والاستحقاقات عبر Firebase Cloud Messaging وخدمة Expo. لا نرسل محتوى مستنداتك أو مبالغك في نص الإشعار. يمكنك إيقافها في أي وقت من إعدادات التطبيق أو النظام، ويُحذف رمز جهازك عند حذف حسابك.» ونظيرها الإنجليزي بنفس المعنى حرفياً.

**Data safety في Play:** يُضاف «معرّفات الجهاز أو غيرها» — تُجمَع، تُشارَك مع Expo/Firebase لغرض وظيفة التطبيق (الإشعارات)، اختيارية بموافقة المستخدم، وتُحذف عند حذف الحساب. يُحدَّث النموذج قبل شحن أول بناء فيه Push، لا بعده، ويُطابَق مع نص الخصوصية المنشور.

**المتجر/الهبوط:** لا ذكر لـPush في أي نص قبل أن يعمل مثبتاً على جهاز.

## 5. خطة الإثبات (دليل الإغلاق، بالترتيب)

1. ترحيل مطبق على بيئة اختبار ثم إنتاج بقرار صريح؛ اختبارات RLS: مستخدم لا يرى/يعدّل أجهزة غيره، وحذف حساب يحذف توكناته.
2. بناء EAS جديد (37+) من فرع التنفيذ؛ فحص مانيفست AAB: `POST_NOTIFICATIONS` موجود، وغياب AD_ID/موقع/كاميرا/ميكروفون كما في بناء 36.
3. جهاز أندرويد حقيقي: رفض الإذن أولاً (لا Push ولا إلحاح)، ثم قبول من زر التفعيل، إغلاق التطبيق وقفل الشاشة، حدث إسناد من حساب ثانٍ → إشعار يصل وينقر لشاشته. لقطات/تسجيل موثق.
4. الإيقاف من الإعدادات (عام وفئة) → حدث جديد لا يصل؛ إعادة التفعيل → يصل. تسجيل خروج → لا وصول لحساب آخر على الجهاز.
5. توكن ميت (إلغاء تثبيت) → يُحذف بعد إيصال `DeviceNotRegistered` دون أخطاء متكررة.
6. نصا الخصوصية وData safety منشوران ومطابقان للسلوك قبل شحن البناء لأي مسار Play؛ تحديث Data safety يسبق الإصدار.
7. شحن تدريجي لمسار مغلق أولاً ومراقبة Sentry/سجل الإرسال أسبوعاً قبل أي إنتاج.

الجهد عند التنفيذ: 2–4 أيام مركزة + زمن مراجعة Play. الأثر المتوقع عند الإثبات: الجوال 74 ← ~80 في خطة 95؛ بلا إثبات يبقى الخصم قائماً بصدق.

## 6. قرارات للمستخدم عند إعادة الفتح
(أ) إنشاء مشروع Firebase ورفع مفتاح FCM V1 إلى EAS بنفسه (سرّ لا يمر بالمحادثة). (ب) اعتماد قائمة أحداث §3.1 أو تعديلها. (ج) قرار أولوية المرحلة ج مقابل Accounting. حتى ذلك: لا كود، لا إذن جديد، لا نص يوهم بوجود Push.
