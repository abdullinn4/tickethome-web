import type { SeatView } from "./seat-map";

export type Direction = "left" | "right" | "up" | "down";

const center = (seat: SeatView) => ({
  x: seat.coordinates.reduce((sum, p) => sum + p.x, 0) / seat.coordinates.length,
  y: seat.coordinates.reduce((sum, p) => sum + p.y, 0) / seat.coordinates.length,
});

const height = (seat: SeatView) => {
  const ys = seat.coordinates.map((p) => p.y);
  return Math.max(...ys) - Math.min(...ys);
};

/**
 * Соседнее место в нужную сторону для управления стрелками (по геометрии схемы).
 * Влево/вправо — ближайшее место в том же ряду; вверх/вниз — ближайшее место в соседнем ряду
 * с самым близким по горизонтали центром. Нет соседа — undefined.
 */
export function findSeatInDirection(
  seats: SeatView[],
  fromId: string,
  direction: Direction,
): SeatView | undefined {
  const from = seats.find((seat) => seat.id === fromId);
  if (!from) return undefined;
  const origin = center(from);
  const tolerance = height(from) / 2;
  const others = seats
    .filter((seat) => seat.id !== fromId)
    .map((seat) => ({ seat, ...center(seat) }));

  if (direction === "left" || direction === "right") {
    const sign = direction === "right" ? 1 : -1;
    return others
      .filter((c) => Math.abs(c.y - origin.y) <= tolerance && (c.x - origin.x) * sign > 0)
      .sort((a, b) => Math.abs(a.x - origin.x) - Math.abs(b.x - origin.x))[0]?.seat;
  }

  const sign = direction === "down" ? 1 : -1;
  const beyond = others.filter((c) => (c.y - origin.y) * sign > tolerance);
  if (beyond.length === 0) return undefined;
  const nearestRowDistance = Math.min(...beyond.map((c) => Math.abs(c.y - origin.y)));
  return beyond
    .filter((c) => Math.abs(c.y - origin.y) - nearestRowDistance <= tolerance)
    .sort((a, b) => Math.abs(a.x - origin.x) - Math.abs(b.x - origin.x))[0]?.seat;
}
