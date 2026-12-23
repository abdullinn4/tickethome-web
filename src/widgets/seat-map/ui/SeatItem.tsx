import { memo } from "react";

import { SEAT_STATE_LABELS } from "@/entities/seat";
import type { SeatView } from "@/entities/seat";
import { formatMoney } from "@/shared/lib/money";

import styles from "./SeatMap.module.scss";
import { SeatShape } from "./SeatShape";

interface SeatItemProps {
  id: string;
  row: number;
  number: number;
  priceRubles: SeatView["priceRubles"];
  state: SeatView["state"];
  coordinates: SeatView["coordinates"];
  /** Это место сейчас доступно с клавиатуры (roving tabindex). */
  tabbable: boolean;
}

export function seatLabel(
  seat: Pick<SeatView, "row" | "number" | "priceRubles" | "state">,
): string {
  const price = seat.priceRubles === undefined ? "" : `, ${formatMoney(seat.priceRubles)}`;
  return `Ряд ${seat.row}, место ${seat.number}${price}, ${SEAT_STATE_LABELS[seat.state].toLowerCase()}`;
}

/**
 * Место на схеме. Props только простые значения и ссылка на неизменные координаты зала,
 * поэтому `memo` пропускает перерисовку всех мест, кроме тех, у которых изменилось состояние.
 * Обработчиков у места нет: клики и клавиши ловит `<svg>` (делегирование по `data-seat-id`).
 */
export const SeatItem = memo(function SeatItem({
  id,
  row,
  number,
  priceRubles,
  state,
  coordinates,
  tabbable,
}: SeatItemProps) {
  const disabled = state === "unavailable";
  return (
    <g
      className={styles.seat}
      data-seat-id={id}
      role="button"
      tabIndex={tabbable ? 0 : -1}
      aria-label={seatLabel({ row, number, priceRubles, state })}
      aria-pressed={disabled ? undefined : state === "selected"}
      aria-disabled={disabled || undefined}
    >
      <SeatShape state={state} coordinates={coordinates} text={String(number)} />
    </g>
  );
});
