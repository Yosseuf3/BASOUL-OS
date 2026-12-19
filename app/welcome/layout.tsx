import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "BASOUL OS | مساحة عمل مؤسستك",
  description:
    "BASOUL OS منصة عمل للفرق والمؤسسات الصغيرة: مشاريع ومهام وملفات ومعرفة وإشعارات في مساحة عمل واحدة بصلاحيات واضحة. في اختبار مغلق حالياً.",
  alternates: { canonical: "https://os.basoul.net/welcome" },
  openGraph: {
    title: "BASOUL OS | مساحة عمل مؤسستك",
    description:
      "مشاريع ومهام وملفات ومعرفة وإشعارات في مساحة عمل واحدة بصلاحيات واضحة. في اختبار مغلق حالياً.",
    url: "https://os.basoul.net/welcome",
    siteName: "BASOUL OS",
    locale: "ar_SA",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default function WelcomeLayout({ children }: { children: ReactNode }) {
  return children;
}
