import type { Metadata } from "next";
import "./globals.css";
import "./foundation-architecture.css";
import "@basoul/yvl-adapter/web.css";
import "@/components/ui/yvl-primitives.css";
import "./basoul-visual-truth.css";
import "./basoul-approved-assets.css";
import "./basoul-polish.css";
import "./basoul-product-surfaces.css";
import "./basoul-i18n.css";
import { LanguageProvider } from "@/components/i18n/language-provider";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker-registration";

export const metadata: Metadata = {
  metadataBase: new URL("https://os.basoul.net"),
  title: "BASOUL OS | مساحة عمل مؤسستك",
  description:
    "BASOUL OS منصة عمل للفرق والمؤسسات الصغيرة: مشاريع ومهام وملفات ومعرفة وإشعارات في مساحة عمل واحدة بصلاحيات واضحة. في اختبار مغلق حالياً.",
  applicationName: "BASOUL OS",
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/welcome" },
  openGraph: {
    title: "BASOUL OS | مساحة عمل مؤسستك",
    description:
      "مشاريع ومهام وملفات ومعرفة وإشعارات في مساحة عمل واحدة بصلاحيات واضحة. في اختبار مغلق حالياً.",
    url: "https://os.basoul.net/welcome",
    siteName: "BASOUL OS",
    locale: "ar_SA",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "BASOUL OS | مساحة عمل مؤسستك",
    description:
      "مشاريع ومهام وملفات ومعرفة وإشعارات في مساحة عمل واحدة بصلاحيات واضحة. في اختبار مغلق حالياً.",
  },
  robots: { index: false, follow: false },
  verification: { google: "oOHwMTW3cMju37DGYrvPoZiouyIKMpSuer1V49dEb5c" },
  appleWebApp: { capable: true, title: "BASOUL OS", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body><LanguageProvider><LanguageToggle /><ServiceWorkerRegistration />{children}</LanguageProvider></body>
    </html>
  );
}
