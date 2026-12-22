import type { MetadataRoute } from "next";

/**
 * Пока только главная: список показов появится, когда бэкенд будет доступен
 * на сервере во время сборки (сейчас данные уходят через моки в браузере).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return [
    {
      url: baseUrl,
      changeFrequency: "daily",
      priority: 1,
    },
  ];
}
