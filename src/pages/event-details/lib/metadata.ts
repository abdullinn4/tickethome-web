import type { Metadata } from "next";

import { getEvent } from "@/shared/api/server";

import type { EventDetailsPageProps } from "../ui/EventDetailsPage";

/**
 * Заголовок страницы показа. Данные запрашиваются у бэкенда на сервере;
 * бэкенд недоступен (в разработке почти всегда: моки сервер не видит) — общий заголовок.
 */
export async function buildEventMetadata({
  params,
}: Pick<EventDetailsPageProps, "params">): Promise<Metadata> {
  const { eventId } = await params;
  const event = await getEvent(eventId);
  if (!event) return { title: "Показ" };
  return {
    title: event.name,
    description: `${event.name}: ${event.location.name}, ${event.location.address}`,
  };
}
