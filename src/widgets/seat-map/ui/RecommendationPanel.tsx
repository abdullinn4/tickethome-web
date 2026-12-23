import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import type { SeatView } from "@/entities/seat";
import { formatMoney } from "@/shared/lib/money";
import styles from "./RecommendationPanel.module.scss";

interface RecommendationPanelProps {
  /**
   * Место, которое сервер рекомендовал. Состояние передаётся не только цветом: звезда и текст.
   * Цена обязательна: рекомендовать можно только место в бюджете, а у него цена есть всегда.
   */
  seat: SeatView & { priceRubles: number };
  /** Причина рекомендации словами сервера (например, «в центре ряда»). Клиент её не придумывает. */
  reason: string;
  /** Куда ведёт кнопка: оформление для вошедшего, вход с возвратом к месту для гостя. */
  checkoutHref: string;
}

/**
 * Панель рекомендованного места по макету: «Ряд 6, место 12 — в центре ряда» и кнопка оформления.
 * И место, и причина приходят от сервера: клиент рекомендацию не считает (AGENTS.md, раздел 6).
 */
export function RecommendationPanel({ seat, reason, checkoutHref }: RecommendationPanelProps) {
  return (
    <section className={styles.panel} aria-label="Рекомендуемое место">
      <div className={styles.text}>
        <Typography component="p" variant="body1" className={styles.title}>
          <span aria-hidden="true">★ </span>
          Ряд {seat.row}, место {seat.number} — {reason}
        </Typography>
        <Typography component="p" variant="body2" className={styles.price}>
          {formatMoney(seat.priceRubles)}, сервисный сбор включён
        </Typography>
      </div>
      <Button variant="contained" color="primary" href={checkoutHref}>
        К оформлению
      </Button>
    </section>
  );
}
