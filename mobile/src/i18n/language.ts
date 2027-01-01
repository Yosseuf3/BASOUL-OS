// Mobile language preference. The web app already switches ar/en and stores
// the choice under "basoul.locale" (components/i18n/language-provider.tsx);
// mobile had no language system at all — every screen string is hardcoded
// Arabic. This module is the real, persisted switch for the app chrome
// (header, organization bar, side drawer). Screen bodies stay Arabic until
// they are extracted string by string; the toggle never pretends otherwise.
export type MobileLocale = "ar" | "en";

export const MOBILE_LOCALE_STORAGE_KEY = "basoul.locale";
export const DEFAULT_MOBILE_LOCALE: MobileLocale = "ar";

export function resolveMobileLocale(value: string | null | undefined): MobileLocale {
  return value === "en" ? "en" : "ar";
}

export function nextMobileLocale(locale: MobileLocale): MobileLocale {
  return locale === "ar" ? "en" : "ar";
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
