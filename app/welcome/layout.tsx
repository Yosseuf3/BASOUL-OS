import type { Metadata } from "next";
import type { ReactNode } from "react";

const WELCOME_URL = "https://os.basoul.net/welcome";
const WELCOME_EN_URL = "https://os.basoul.net/welcome?lang=en";
const TITLE = "BASOUL OS | مساحة عمل مؤسستك";
const DESCRIPTION =
  "BASOUL OS منصة عمل للفرق والمؤسسات الصغيرة: مشاريع ومهام وملفات ومعرفة وإشعارات في مساحة عمل واحدة بصلاحيات واضحة. في اختبار مغلق حالياً.";
const SHARE_DESCRIPTION =
  "مشاريع ومهام وملفات ومعرفة وإشعارات في مساحة عمل واحدة بصلاحيات واضحة. في اختبار مغلق حالياً.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: WELCOME_URL,
    languages: {
      ar: WELCOME_URL,
      en: WELCOME_EN_URL,
      "x-default": WELCOME_URL,
    },
  },
  openGraph: {
    title: TITLE,
    description: SHARE_DESCRIPTION,
    url: WELCOME_URL,
    siteName: "BASOUL OS",
    locale: "ar_SA",
    alternateLocale: ["en_US"],
    type: "website",
    // The share image itself comes from app/welcome/opengraph-image.tsx,
    // which renders the approved primary logo asset unchanged.
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: SHARE_DESCRIPTION,
    // Image comes from app/welcome/twitter-image.tsx (same approved logo).
  },
  robots: { index: true, follow: true },
};

export default function WelcomeLayout({ children }: { children: ReactNode }) {
  return children;
}
