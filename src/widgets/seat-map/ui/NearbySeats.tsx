import Button from "@mui/material/Button";

import type { SeatView } from "@/entities/seat";
import { formatMoney } from "@/shared/lib/money";
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui";

import styles from "./NearbySeats.module.scss";

export type NearbyStatus = "loading" | "error" | "ready";

interface NearbySeatsProps {
  status: NearbyStatus;
  /** Свободные места в бюджете в порядке сервера: сначала тот же ряд, потом смежные. Порядок не меняем. */
  seats: SeatView[];
  onPick: (seatId: string) => void;
  onRetry: () => void;
  /** Возврат ко всем местам показа (AC-04). */
  onBack: () => void;
}

/** Список мест рядом с выбранным. Четыре состояния: загрузка, ошибка, пусто, список. */
export function NearbySeats({ status, seats, onPick, onRetry, onBack }: NearbySeatsProps) {
  return (
    <section className={styles.panel} aria-label="Места рядом">
      <h3 className={styles.title}>Места рядом</h3>
      {status === "loading" && <ListSkeleton count={1} />}
      {status === "error" && (
        <ErrorState
          title="Не удалось найти места рядом"
          error={{ message: "Попробуйте ещё раз" }}
          onRetry={onRetry}
        />
      )}
      {status === "ready" && seats.length === 0 && (
        <EmptyState
          title="Рядом нет подходящих мест"
          description="Свободных соседних мест в вашем бюджете не нашлось."
        />
      )}
      {status === "ready" && seats.length > 0 && (
        <ol className={styles.list}>
          {seats.map((seat) => (
            <li key={seat.id} className={styles.item}>
              <span className={styles.itemText}>
                Ряд {seat.row}, место {seat.number}
                {seat.priceRubles !== undefined && (
                  <span className={styles.price}> — {formatMoney(seat.priceRubles)}</span>
                )}
              </span>
              <Button
                size="small"
                variant="outlined"
                onClick={() => onPick(seat.id)}
                aria-label={`Выбрать ряд ${seat.row}, место ${seat.number}`}
              >
                Выбрать
              </Button>
            </li>
          ))}
        </ol>
      )}
      <Button variant="text" onClick={onBack}>
        Показать все места
      </Button>
    </section>
  );
}
