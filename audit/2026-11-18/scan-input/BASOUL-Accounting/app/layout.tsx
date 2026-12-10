import type { Metadata } from "next";
import "./globals.css";
import "./basoul-v08.css";
import "./mobile-responsive.css";
import "./basoul-yvl-system.css";
import "./mobile-shell-correction.css";
import "./mobile-shell-polish.css";
import "./desktop-yvl-polish.css";
import "./desktop-composition-v2.css";
import "./dashboard-os-isolation.css";
import "./approved-brand-assets.css";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: "BASOUL Accounting",
  description: "Modern accounting platform powered by BASOUL.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body>{children}</body>
    </html>
  );
}
