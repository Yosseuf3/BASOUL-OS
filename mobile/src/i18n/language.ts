// Mobile language preference. The web app already switches ar/en and stores
// the choice under "basoul.locale" (components/i18n/language-provider.tsx).
// This module is the real, persisted switch for the app chrome (header,
// organization bar, side drawer) and, since the 2027-01-02 parity slice,
// for every main screen body: each screen receives `locale` and renders
// through localizedText(locale, ar, en), so ar and en never mix inside one
// body. User-authored content (project/task names, notes, raw Balady
// status text) stays exactly as authored in both locales, matching web.
export type MobileLocale = "ar" | "en";

export const MOBILE_LOCALE_STORAGE_KEY = "basoul.locale";
export const DEFAULT_MOBILE_LOCALE: MobileLocale = "ar";

export function resolveMobileLocale(value: string | null | undefined): MobileLocale {
  return value === "en" ? "en" : "ar";
}

export function nextMobileLocale(locale: MobileLocale): MobileLocale {
  return locale === "ar" ? "en" : "ar";
}

// Layout direction for the whole app tree. Arabic is RTL, English is full
// LTR. Applied as the `direction` style on the root container (App.tsx,
// LoginScreen) so rows, start/end spacing and text start edges follow the
// active language without a native restart. Text styles keep
// textAlign "auto" with NO forced writingDirection: alignment then follows
// each string's own language, so English sits on the left with its period
// at the end, Arabic on the right, and user-authored content keeps its
// natural direction in both locales (owner device note 2027-01-02: forced
// writingDirection "rtl" pinned English to the right with the period first).
export function layoutDirection(locale: MobileLocale): "rtl" | "ltr" {
  return locale === "en" ? "ltr" : "rtl";
}

// Same call shape as the web provider's text(ar, en).
export function localizedText(locale: MobileLocale, ar: string, en: string): string {
  return locale === "en" ? en : ar;
}

// Label shown on the toggle itself: the language you switch TO, matching
// the web LanguageToggle convention.
export function languageToggleLabel(locale: MobileLocale): string {
  return locale === "ar" ? "EN" : "عربي";
}

// Service-layer failures are raised with Arabic messages (services/*,
// organizations/operation.ts, auth/bootSession.ts). Rather than threading
// locale through every service signature, screens translate the known
// messages at display time; anything unknown passes through unchanged so
// no failure is ever hidden or invented.
const SERVICE_MESSAGE_EN: Record<string, string> = {
  "تعذر إكمال العملية. تحقق من البيانات قبل المحاولة مجدداً.": "The operation could not be completed. Check the data before trying again.",
  "تعذر التحقق من الصلاحيات. حدّث المؤسسة قبل الكتابة؛ لا تفترض أن العملية لم تُحفظ.": "Permissions could not be verified. Refresh the organization before writing; do not assume the operation was not saved.",
  "تغير الحساب. أعد التحقق من الجلسة.": "The account changed. Verify the session again.",
  "لم تعد عضوية المؤسسة نشطة.": "Your organization membership is no longer active.",
  "لا يملك دورك الحالي صلاحية هذه العملية.": "Your current role does not allow this operation.",
  "رفضت المنصة قيمة غير مدعومة. لم تُعد المحاولة تلقائياً.": "The platform rejected an unsupported value. It was not retried automatically.",
  "رفضت المنصة صلاحية العملية. حدّث المؤسسة للتحقق من دورك.": "The platform rejected this operation's permission. Refresh the organization to verify your role.",
  "تعذر الاتصال. قد تكون العملية حُفظت؛ حدّث البيانات للتحقق قبل إعادة المحاولة.": "Connection failed. The operation may have been saved; refresh the data to verify before retrying.",
  "هذه الشاشة مقصورة على مالك المؤسسة.": "This screen is restricted to the organization owner.",
  "أدخل بريداً إلكترونياً صحيحاً.": "Enter a valid email address.",
  "لا يمكنك تغيير دورك بنفسك.": "You cannot change your own role.",
  "لا يمكنك تعطيل عضويتك بنفسك.": "You cannot suspend your own membership.",
  "لا يمكنك إزالة عضويتك بنفسك.": "You cannot remove your own membership.",
  "رمز الدولة حرفان، مثال SA.": "The country code is two letters, e.g. SA.",
  "حالة غير معروفة — لن تُحفظ.": "Unknown status — it will not be saved.",
  "المعاملة غير موجودة في هذه المنظمة.": "The transaction does not exist in this organization.",
  "المعاملة ليست في منظمتك.": "The transaction is not in your organization.",
  "لا لقطة سابقة محفوظة — تعذر التراجع التلقائي": "No previous snapshot is saved — automatic undo is not possible.",
  "تراجع عن آخر مزامنة بلدي — استُعيدت الحالة والحقول السابقة": "Undid the last Balady sync — previous status and fields restored.",
  "تعذر التراجع": "Undo failed.",
  "انتهت جلستك. سجّل الدخول من جديد للمتابعة، وبياناتك كما هي.": "Your session has ended. Sign in again to continue; your data is unchanged.",
  "تعذر بدء التطبيق. تحقق من الاتصال ثم أعد المحاولة.": "The app could not start. Check the connection and try again.",
  "رابط تسجيل الدخول غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا أو سجّل الدخول بكلمة المرور.": "The sign-in link is invalid or expired. Request a new link or sign in with your password.",
  "القياسات الحيوية غير متاحة على هذا الجهاز حالياً، فلم يُقفل التطبيق.": "Biometrics are not available on this device right now, so the app was not locked.",
  "لم يكتمل التحقق. حاول مرة أخرى أو استخدم رمز الجهاز.": "Verification did not complete. Try again or use the device passcode.",
  "Face ID أو البصمة غير مفعّلة على هذا الجهاز. فعّلها من إعدادات الجهاز أولاً.": "Face ID / fingerprint is not enabled on this device. Enable it in device settings first.",
  "لم يكتمل التحقق، فلم يتغيّر إعداد القفل.": "Verification did not complete, so the lock setting did not change.",
  "تعذر تغيير إعداد القفل. حاول مرة أخرى.": "The lock setting could not be changed. Try again.",
  "تعذر تسجيل الخروج. يرجى المحاولة مرة أخرى.": "Sign-out failed. Please try again.",
  "نوع الصورة غير مدعوم. اختر PNG أو JPG أو WebP.": "Unsupported image type. Choose PNG, JPG or WebP.",
  "حجم اللوجو أكبر من 2 ميجابايت.": "The logo is larger than 2 MB.",
  "الملف المختار فارغ.": "The selected file is empty.",
  "تعذر رفع اللوجو.": "The logo could not be uploaded.",
  "تعذر تحديث ملاحظة المراجعة.": "The review note could not be updated.",
  "تعذر تحديث الملاحظة.": "The finding could not be updated.",
  "نوع الملف غير مدعوم.": "Unsupported file type.",
  "حجم الملف يتجاوز الحد المسموح: 50 MB.": "The file exceeds the allowed limit: 50 MB.",
  "تعذر قراءة الملف المحدد من الجهاز.": "The selected file could not be read from the device.",
  "فشل تحليل المخطط.": "Drawing analysis failed.",
  "فشلت إعادة تحليل المخطط.": "Drawing re-analysis failed.",
};

export function localizedErrorMessage(
  message: string | null | undefined,
  locale: MobileLocale,
): string | null {
  if (!message) return null;
  if (locale !== "en") return message;
  const exact = SERVICE_MESSAGE_EN[message];
  if (exact) return exact;
  const savedPrefix = "حُفظت الحالة لكن تعذر تسجيل حدث بلدي في السجل: ";
  if (message.startsWith(savedPrefix)) {
    return `Status saved, but the Balady event could not be logged: ${message.slice(savedPrefix.length)}`;
  }
  return message;
}
