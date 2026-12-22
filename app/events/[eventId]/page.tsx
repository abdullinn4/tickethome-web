import { Suspense } from "react";

import { EventDetailsPage, buildEventMetadata } from "@/pages/event-details";
import { ListSkeleton } from "@/shared/ui";

export function generateMetadata({ params }: PageProps<"/events/[eventId]">) {
  return buildEventMetadata({ params });
}

export default function Page({ params }: PageProps<"/events/[eventId]">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <EventDetailsPage params={params} />
    </Suspense>
  );
}
