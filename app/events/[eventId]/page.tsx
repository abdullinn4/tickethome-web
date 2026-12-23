import { Suspense } from "react";

import { EventDetailsPage, buildEventMetadata } from "@/pages/event-details";
import { ListSkeleton } from "@/shared/ui";

export function generateMetadata({ params }: PageProps<"/events/[eventId]">) {
  return buildEventMetadata({ params });
}

export default function Page({ params, searchParams }: PageProps<"/events/[eventId]">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <EventDetailsPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
