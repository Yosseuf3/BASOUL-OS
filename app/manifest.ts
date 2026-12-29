import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BASOUL OS",
    short_name: "BASOUL",
    description:
      "BASOUL OS منصة عمل للفرق والمؤسسات الصغيرة: مشاريع ومهام وملفات ومعرفة ومعاملات حكومية في مساحة عمل واحدة بصلاحيات واضحة. في اختبار مغلق وبالدعوات حالياً.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#080b0d",
    theme_color: "#2563EB",
    orientation: "any",
    lang: "ar",
    dir: "rtl",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/basoul-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/basoul-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/basoul-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
