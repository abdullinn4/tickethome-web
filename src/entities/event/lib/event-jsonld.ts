import type { EventDetails } from "@/shared/api";

/**
 * JSON-LD schema.org/Event для поисковиков.
 * Вставляется через dangerouslySetInnerHTML, поэтому каждый `<` заменяется на шесть
 * символов \, иначе через данные показа можно внедрить `</script>` (AGENTS.md раздел 13).
 * Внимание: в строке-замене нужен двойной бэкслэш — одиночный даёт unicode-escape,
 * то есть сам символ `<`, и замена становится холостой (ловит тест).
 */
export function buildEventJsonLd(event: EventDetails): string {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    description: event.description,
    startDate: event.startsAt,
    endDate: event.endsAt,
    location: {
      "@type": "Place",
      name: event.location.name,
      address: event.location.address,
    },
    ...(event.images[0] ? { image: [event.images[0]] } : {}),
  };
  return JSON.stringify(jsonLd).replace(/</g, "\\u003c");
}
