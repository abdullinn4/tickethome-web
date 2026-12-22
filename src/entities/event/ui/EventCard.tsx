import Image from "next/image";
import Button from "@mui/material/Button";

import type { EventSummary } from "@/shared/api";
import { formatShowDateTime } from "@/shared/lib/date";
import { formatMoney } from "@/shared/lib/money";

import { minTicketPrice } from "../lib/ticket-prices";
import styles from "./EventCard.module.scss";

interface EventCardProps {
  event: EventSummary;
}

export function EventCard({ event }: EventCardProps) {
  const price = minTicketPrice(event.ticketPrices);

  return (
    <article className={styles.card}>
      <div className={styles.main}>
        {event.image ? (
          <Image className={styles.poster} src={event.image} alt="" width={64} height={80} />
        ) : (
          <div className={styles.poster} aria-hidden />
        )}

        <div className={styles.info}>
          <p className={styles.time}>{formatShowDateTime(event.startsAt)}</p>
          <h3 className={styles.name}>{event.name}</h3>
          <p className={styles.venue}>{event.location.name}</p>
        </div>
      </div>

      {price !== undefined && (
        <p className={styles.price}>
          от <strong>{formatMoney(price)}</strong>
        </p>
      )}

      <div className={styles.actions}>
        <Button variant="contained" href={`/events/${event.id}`}>
          К оформлению
        </Button>
        <Button variant="outlined" href={`/events/${event.id}#seats`}>
          Места рядом
        </Button>
      </div>
    </article>
  );
}
