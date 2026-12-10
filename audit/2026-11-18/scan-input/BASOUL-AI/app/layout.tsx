import type { Metadata } from "next";
import "./globals.css";
import "./companion.css";
import "./basoul-brand.css";
import "./basoul-product.css";
import "./basoul-storage.css";

export const metadata: Metadata = {
  title: { default: "BASOUL AI", template: "%s · BASOUL AI" },
  description: "Your governed AI workspace within the BASOUL ecosystem.",
  applicationName: "BASOUL AI",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
