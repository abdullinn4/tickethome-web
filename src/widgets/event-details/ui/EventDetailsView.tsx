"use client";

import Button from "@mui/material/Button";

import { buildEventJsonLd, minTicketPrice } from "@/entities/event";
import { useGetEventQuery } from "@/shared/api";
import { formatShowDateTime } from "@/shared/lib/date";
import { formatMoney } from "@/shared/lib/money";
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui";

import styles from "./EventDetailsView.module.scss";

/**
 * Подробности показа. Запрос клиентский: моки (MSW) серверный рендер не видят (T0.9, вариант A).
 * Секция #seats — якорь для кнопок из каталога, внутри неё страница показывает схему зала.
 */
export function EventDetailsView({
  eventId,
  children,
}: {
  eventId: string;
  /** Схема зала: подключается на уровне страницы (виджеты друг друга не импортируют). */
  children?: React.ReactNode;
}) {
  const { data: event, error, isLoading, refetch } = useGetEventQuery({ eventId });

  if (isLoading) return <ListSkeleton />;
  if (error) {
    if ("kind" in error && error.kind === "not-found") {
      return (
        <EmptyState
          title="Показ не найден"
          description="Возможно, он был отменён или ссылка устарела."
          action={
            <Button href="/" variant="contained">
              На главную
            </Button>
          }
        />
      );
    }
    return (
      <ErrorState error={{ message: error.message ?? "Неизвестная ошибка" }} onRetry={refetch} />
    );
  }
  if (!event) return null;

  const price = minTicketPrice(event.ticketPrices);

  return (
    <article className={styles.root}>
      {/* JSON-LD вставляется через dangerouslySetInnerHTML: `<` экранируется в buildEventJsonLd. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: buildEventJsonLd(event) }}
      />

      <header className={styles.header}>
        <p className={styles.time}>
          {formatShowDateTime(event.startsAt)} · {event.location.name}
        </p>
        <h1 className={styles.name}>{event.name}</h1>
        <p className={styles.venue}>{event.location.address}</p>
      </header>

      <p className={styles.description}>{event.description}</p>

      {price !== undefined && (
        <p className={styles.price}>
          Билеты от <strong>{formatMoney(price)}</strong>
        </p>
      )}

      <section id="seats" className={styles.seats} aria-label="Схема зала">
        <h2>Схема зала</h2>
        {children ?? <p>Схема зала недоступна.</p>}
      </section>
    </article>
  );
}
