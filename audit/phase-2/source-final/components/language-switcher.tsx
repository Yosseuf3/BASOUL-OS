"use client";

import { useRouter } from "next/navigation";

export function LanguageSwitcher({ locale, label }: { locale: "ar" | "en"; label: string }) {
  const router = useRouter();

  function toggle() {
    const next = locale === "ar" ? "en" : "ar";
    document.cookie = `basoul_locale=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <button type="button" className="localeButton" onClick={toggle} aria-label="Switch language">
      {label}
    </button>
  );
}
