"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

import { buildSeatMap } from "@/entities/seat";
import Button from "@mui/material/Button";
import { useGetEventQuery, useListLocationsQuery } from "@/shared/api";
import { formatMoney } from "@/shared/lib/money";
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui";

import { RecommendationPanel } from "./RecommendationPanel";
import styles from "./SeatMap.module.scss";

// Схема тяжёлая (сотни SVG-элементов) и нужна только в браузере — грузим отдельным куском.
const SeatMap = dynamic(() => import("./SeatMap").then((module) => module.SeatMap), {
  ssr: false,
  loading: () => <ListSkeleton count={1} />,
});

interface EventSeatMapProps {
  eventId: string;
  /** Бюджет из условий подбора (в рублях). Без него «дороже бюджета» не показывается. */
  budgetRubles?: number;
  /** Место, которое рекомендует сервер. Пока в контракте поля нет, всегда undefined. */
  recommendedSeatId?: string;
  /** Причина рекомендации словами сервера («в центре ряда»). В контракте поля тоже пока нет. */
  recommendedReason?: string;
}

/** Загружает показ и зал, собирает модель схемы и хранит выбранные места. */
export function EventSeatMap({
  eventId,
  budgetRubles,
  recommendedSeatId,
  recommendedReason,
}: EventSeatMapProps) {
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const event = useGetEventQuery({ eventId });
  const locations = useListLocationsQuery();

  if (event.isLoading || locations.isLoading) return <ListSkeleton count={1} />;

  const error = event.error ?? locations.error;
  if (error) {
    return (
      <ErrorState
        title="Не удалось загрузить схему зала"
        error={{ message: error.message ?? "Неизвестная ошибка" }}
        onRetry={() => {
          event.refetch();
          locations.refetch();
        }}
      />
    );
  }

  const location = locations.data?.content.find((item) => item.id === event.data?.location.id);
  if (!event.data || !location) {
    return (
      <EmptyState
        title="Схема зала недоступна"
        description="Для этого показа схема пока не задана."
      />
    );
  }

  const model = buildSeatMap({
    eventSeats: event.data.seats,
    locationSeats: location.seats,
    ticketPrices: event.data.ticketPrices,
    budgetRubles,
    selectedSeatIds,
    recommendedSeatId,
  });
  if (model.seats.length === 0) {
    return (
      <EmptyState
        title="Схема зала недоступна"
        description="Для этого показа схема пока не задана."
      />
    );
  }

  const selectedSeats = model.seats.filter((seat) => seat.state === "selected");
  const recommendedSeat =
    recommendedSeatId && recommendedReason
      ? model.seats.find(
          (seat): seat is typeof seat & { priceRubles: number } =>
            seat.id === recommendedSeatId &&
            seat.state === "recommended" &&
            seat.priceRubles !== undefined,
        )
      : undefined;

  const toggleSeat = (seatId: string) =>
    setSelectedSeatIds((ids) =>
      ids.includes(seatId) ? ids.filter((id) => id !== seatId) : [...ids, seatId],
    );

  return (
    <div>
      {budgetRubles !== undefined && (
        <p className={styles.toolbarLabel}>Ваш бюджет: до {formatMoney(budgetRubles)} за билет</p>
      )}
      {recommendedSeat && recommendedReason && (
        <RecommendationPanel seat={recommendedSeat} reason={recommendedReason} />
      )}
      <SeatMap model={model} onToggleSeat={toggleSeat} />
      <div className={styles.selectionBar}>
        <p className={styles.toolbarLabel} role="status">
          {selectedSeats.length > 0 ? `Выбрано мест: ${selectedSeats.length}` : "Места пока не выбраны"}
        </p>
        {selectedSeats.length > 0 && (
          <Button
            variant="contained"
            href={`/checkout?seats=${selectedSeats.map((seat) => seat.id).join(",")}`}
          >
            К оформлению
          </Button>
        )}
      </div>
    </div>
  );
}
