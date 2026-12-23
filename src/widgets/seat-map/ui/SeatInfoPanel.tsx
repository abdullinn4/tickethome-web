import { SEAT_CATEGORY_LABELS, SEAT_STATE_LABELS } from "@/entities/seat";
import type { SeatView } from "@/entities/seat";
import { formatMoney } from "@/shared/lib/money";

import styles from "./SeatMap.module.scss";

/**
 * Разбивка по месту. Работает и для мыши (наведение), и для касания/клавиатуры (фокус).
 * Без aria-live: ряд, место, цена и статус уже есть в имени самого места, повтор озвучивался бы дважды.
 */
export function SeatInfoPanel({ seat }: { seat: SeatView | undefined }) {
  return (
    <section className={styles.panel} aria-label="Информация о месте">
      {seat ? (
        <>
          <h3 className={styles.panelTitle}>
            Ряд {seat.row}, место {seat.number}
          </h3>
          <dl className={styles.panelList}>
            <dt>Категория</dt>
            <dd>{SEAT_CATEGORY_LABELS[seat.category]}</dd>
            <dt>Полная цена</dt>
            <dd>
              {seat.priceRubles === undefined ? (
                "Цена не задана"
              ) : (
                <>
                  <strong>{formatMoney(seat.priceRubles)}</strong>, сервисный сбор включён
                </>
              )}
            </dd>
            <dt>Статус</dt>
            <dd>{SEAT_STATE_LABELS[seat.state]}</dd>
          </dl>
        </>
      ) : (
        <p className={styles.panelHint}>Выберите место на схеме, чтобы увидеть цену.</p>
      )}
    </section>
  );
}
