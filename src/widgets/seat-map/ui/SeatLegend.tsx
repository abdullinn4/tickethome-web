import { SEAT_STATE_LABELS } from "@/entities/seat";
import type { SeatState } from "@/entities/seat";

import styles from "./SeatMap.module.scss";
import { SeatShape } from "./SeatShape";

const STATES: SeatState[] = [
  "available-in-budget",
  "available-over-budget",
  "unavailable",
  "selected",
  "recommended",
];

const SAMPLE = [
  { x: 1, y: 1 },
  { x: 29, y: 1 },
  { x: 29, y: 29 },
  { x: 1, y: 29 },
];

/** Легенда с теми же рисунками, что и на схеме: состояние понятно без опоры на цвет. */
export function SeatLegend() {
  return (
    <ul className={styles.legend} aria-label="Обозначения мест">
      {STATES.map((state) => (
        <li key={state} className={styles.legendItem}>
          <svg width={28} height={28} viewBox="0 0 30 30" aria-hidden>
            <SeatShape state={state} coordinates={SAMPLE} text="1" />
          </svg>
          {SEAT_STATE_LABELS[state]}
        </li>
      ))}
    </ul>
  );
}
