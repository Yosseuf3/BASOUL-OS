import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://os.basoul.net/welcome",
      changeFrequency: "monthly",
      priority: 1,
      alternates: {
        languages: {
          ar: "https://os.basoul.net/welcome",
          en: "https://os.basoul.net/welcome?lang=en",
          "x-default": "https://os.basoul.net/welcome",
        },
      },
    },
    {
      url: "https://os.basoul.net/privacy",
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: "https://os.basoul.net/terms",
      changeFrequency: "yearly",
      priority: 0.5,
    },
  ];
}
