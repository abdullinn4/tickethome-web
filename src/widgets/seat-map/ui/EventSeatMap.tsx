"use client";

import { useState } from "react";
import { useSelector } from "react-redux";
import dynamic from "next/dynamic";

import { buildSeatMap, buildSeatReturnTo, isSelectable } from "@/entities/seat";
import { selectSession } from "@/entities/user";
import Button from "@mui/material/Button";
import { useGetEventQuery, useListLocationsQuery } from "@/shared/api";
import { formatMoney } from "@/shared/lib/money";
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui";

import { NearbySeats, type NearbyStatus } from "./NearbySeats";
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
  /**
   * Запрос соседей по id исходного места: возвращает id в порядке сервера (тот же ряд, потом смежные).
   * В контракте такого эндпоинта пока нет — без этой функции кнопка «Показать рядом» не показывается.
   */
  fetchNearbySeatIds?: (seatId: string) => Promise<string[]>;
  /** Места, выбранные ранее (из URL после входа): выбор восстанавливается (AC-05). */
  initialSeatIds?: string[];
}

/** Загружает показ и зал, собирает модель схемы и хранит выбранные места. */
export function EventSeatMap({
  eventId,
  budgetRubles,
  recommendedSeatId,
  recommendedReason,
  fetchNearbySeatIds,
  initialSeatIds = [],
}: EventSeatMapProps) {
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>(initialSeatIds);
  const session = useSelector(selectSession);
  const [nearby, setNearby] = useState<{ status: NearbyStatus; ids: string[]; sourceId: string }>();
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

  const loadNearby = async (sourceId: string) => {
    if (!fetchNearbySeatIds) return;
    setNearby({ status: "loading", ids: [], sourceId });
    try {
      const ids = await fetchNearbySeatIds(sourceId);
      setNearby({ status: "ready", ids, sourceId });
    } catch {
      setNearby({ status: "error", ids: [], sourceId });
    }
  };

  // Порядок сервера сохраняем; свободные места в бюджете оставляем только по текущей модели
  // (место могли купить, пока список грузился), само место-источник исключаем.
  const nearbySeats = (nearby?.ids ?? [])
    .map((id) => model.seats.find((seat) => seat.id === id))
    .filter(
      (seat): seat is NonNullable<typeof seat> =>
        !!seat &&
        seat.id !== nearby?.sourceId &&
        isSelectable(seat) &&
        seat.state !== "available-over-budget",
    );

  // Вошедший идёт к оформлению; гость — на вход, откуда вернётся на этот же показ с теми же местами.
  const checkoutHrefFor = (seatIds: string[]) =>
    session.status === "authenticated"
      ? `/checkout?seats=${seatIds.join(",")}`
      : `/login?returnTo=${encodeURIComponent(buildSeatReturnTo({ eventId, budgetRubles, seatIds }))}`;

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
        <RecommendationPanel
          seat={recommendedSeat}
          reason={recommendedReason}
          checkoutHref={checkoutHrefFor([recommendedSeat.id])}
        />
      )}
      <SeatMap model={model} onToggleSeat={toggleSeat} />
      {nearby && (
        <NearbySeats
          status={nearby.status}
          seats={nearbySeats}
          onPick={(id) => {
            setSelectedSeatIds((ids) => (ids.includes(id) ? ids : [...ids, id]));
            setNearby(undefined);
          }}
          onRetry={() => loadNearby(nearby.sourceId)}
          onBack={() => setNearby(undefined)}
        />
      )}
      <div className={styles.selectionBar}>
        <p className={styles.toolbarLabel} role="status">
          {selectedSeats.length > 0
            ? `Выбрано мест: ${selectedSeats.length}`
            : "Места пока не выбраны"}
        </p>
        {fetchNearbySeatIds && selectedSeats.length === 1 && (
          <Button variant="outlined" onClick={() => loadNearby(selectedSeats[0].id)}>
            Показать рядом
          </Button>
        )}
        {selectedSeats.length > 0 && (
          <Button variant="contained" href={checkoutHrefFor(selectedSeats.map((seat) => seat.id))}>
            К оформлению
          </Button>
        )}
      </div>
    </div>
  );
}
