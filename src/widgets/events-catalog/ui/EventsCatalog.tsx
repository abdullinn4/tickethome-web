"use client";

import { EventCard } from "@/entities/event";
import { useListEventsQuery } from "@/shared/api";
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui";

import styles from "./EventsCatalog.module.scss";

/**
 * Выдача показов. Бэкенд пока отдаёт все мероприятия без фильтров, поэтому условия подбора
 * здесь не применяются: они живут в URL и показываются в форме над списком.
 * Запрос клиентский: моки (MSW) серверный рендер не видят.
 */
export function EventsCatalog({ budgetRubles }: { budgetRubles?: number }) {
  const { data, error, isLoading, refetch } = useListEventsQuery();

  if (isLoading) return <ListSkeleton />;
  if (error)
    return (
      <ErrorState error={{ message: error.message ?? "Неизвестная ошибка" }} onRetry={refetch} />
    );

  const events = data?.content ?? [];
  if (events.length === 0) {
    return (
      <EmptyState
        title="Ничего не найдено"
        description="Условия сохранены. Попробуйте выбрать другую дату или увеличить бюджет."
      />
    );
  }

  return (
    <ul className={styles.list} aria-label="Результаты подбора">
      {events.map((event) => (
        <li key={event.id}>
          <EventCard event={event} budgetRubles={budgetRubles} />
        </li>
      ))}
    </ul>
  );
}
