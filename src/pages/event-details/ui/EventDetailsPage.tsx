import { parseSeatsParam } from "@/entities/seat";
import { parseBudgetParam } from "@/features/search-events";
import { EventDetailsView } from "@/widgets/event-details";
import { EventSeatMap } from "@/widgets/seat-map";

export interface EventDetailsPageProps {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function EventDetailsPage({ params, searchParams }: EventDetailsPageProps) {
  const { eventId } = await params;
  const query = await searchParams;
  const budgetRubles = parseBudgetParam(query.budget);
  const initialSeatIds = parseSeatsParam(query.seats);

  return (
    <EventDetailsView eventId={eventId}>
      <EventSeatMap eventId={eventId} budgetRubles={budgetRubles} initialSeatIds={initialSeatIds} />
    </EventDetailsView>
  );
}
