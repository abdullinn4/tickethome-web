import { EventDetailsView } from "@/widgets/event-details";

export interface EventDetailsPageProps {
  params: Promise<{ eventId: string }>;
}

export async function EventDetailsPage({ params }: EventDetailsPageProps) {
  const { eventId } = await params;
  return <EventDetailsView eventId={eventId} />;
}
