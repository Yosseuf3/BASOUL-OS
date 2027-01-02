import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/welcome", "/privacy", "/terms", "/sitemap.xml"],
        disallow: "/",
      },
    ],
    sitemap: "https://os.basoul.net/sitemap.xml",
  };
}
