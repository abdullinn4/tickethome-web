/**
 * Время показов — по часовому поясу площадки (ТЗ, раздел 7).
 * Все форматирования дат — только здесь, никаких `new Date().toLocaleString()`
 * в компонентах.
 */

import { TZDate } from "@date-fns/tz";
import { format, isSameDay } from "date-fns";
import { ru } from "date-fns/locale";

/**
 * Часовой пояс площадок контрольного набора (Казань).
 * Отдельной зоны «Europe/Kazan» не существует — Казань живёт по московскому времени.
 * Когда появятся площадки в других городах, пояс будет приходить из API вместе с площадкой.
 */
export const VENUE_TIME_ZONE = "Europe/Moscow";

/**
 * Дата и время показа для карточки: «Сегодня, 19:00» или «13 декабря, 19:00».
 *
 * @param isoString время начала показа из API (ISO-строка со смещением или в UTC)
 * @param timeZone  часовой пояс площадки (IANA-имя, например "Europe/Moscow")
 * @param now       «текущий момент» — параметр, чтобы «сегодня» можно было тестировать
 *
 * «Сегодня» определяется по календарному дню в поясе площадки, а не в поясе
 * компьютера зрителя и не в UTC.
 */
export function formatShowDateTime(
  isoString: string,
  timeZone: string = VENUE_TIME_ZONE,
  now: Date = new Date(),
): string {
  const showDate = new TZDate(isoString, timeZone);
  const nowInVenueTz = new TZDate(now, timeZone);
  const time = format(showDate, "HH:mm");

  if (isSameDay(showDate, nowInVenueTz)) {
    return `Сегодня, ${time}`;
  }
  return `${format(showDate, "d MMMM", { locale: ru })}, ${time}`;
}

/** Сегодняшняя дата в поясе площадки в формате input[type=date]: "2026-12-22". */
export function todayIsoDate(now: Date = new Date()): string {
  return format(new TZDate(now, VENUE_TIME_ZONE), "yyyy-MM-dd");
}
