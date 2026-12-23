"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@mui/material/Button";

import { findSeatInDirection, isSelectable } from "@/entities/seat";
import type { Direction, SeatMapModel } from "@/entities/seat";

import { SeatInfoPanel } from "./SeatInfoPanel";
import { SeatItem } from "./SeatItem";
import { SeatLegend } from "./SeatLegend";
import styles from "./SeatMap.module.scss";

/** Минимальный размер места на экране при масштабе 100% (зона нажатия, ТЗ раздел 6). */
const SEAT_PX = 44;
const ZOOM_MIN = 0.25;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.25;

const ARROWS: Record<string, Direction> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

const clampZoom = (zoom: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));

const seatIdOf = (target: EventTarget) =>
  (target as Element).closest?.("[data-seat-id]")?.getAttribute("data-seat-id") ?? null;

interface SeatMapProps {
  model: SeatMapModel;
  onToggleSeat: (seatId: string) => void;
}

/**
 * Схема зала: SVG по координатам, легенда, панель с ценой, выбор мышью, пальцем и клавиатурой,
 * масштаб кнопками. Обработчики стоят на `<svg>` и находят место по `data-seat-id`,
 * поэтому у каждого из сотен мест нет собственных функций (и `memo` у места работает).
 * Клавиатура: Tab заходит в схему одной остановкой, стрелки двигают по местам, Enter/пробел выбирают.
 */
export function SeatMap({ model, onToggleSeat }: SeatMapProps) {
  const [zoom, setZoom] = useState(1);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { seats, rows, viewBox } = model;
  const seatsById = new Map(seats.map((seat) => [seat.id, seat]));
  const tabbableId =
    focusedId && seatsById.has(focusedId) ? focusedId : (seats.find(isSelectable) ?? seats[0])?.id;
  const activeSeat = seatsById.get(hoveredId ?? focusedId ?? "");
  const firstGoodSeatId = seats.find(
    (seat) => seat.state === "recommended" || seat.state === "available-in-budget",
  )?.id;
  const centered = useRef(false);

  // На узком экране схема шире окна: при первом показе прокручиваем её к первому подходящему месту.
  useEffect(() => {
    const container = scrollRef.current;
    const target = firstGoodSeatId
      ? svgRef.current?.querySelector(`[data-seat-id="${firstGoodSeatId}"]`)
      : null;
    if (centered.current || !container || !target) return;
    centered.current = true;
    const box = container.getBoundingClientRect();
    const seat = target.getBoundingClientRect();
    container.scrollLeft += seat.left - box.left - (box.width - seat.width) / 2;
    container.scrollTop += seat.top - box.top - (box.height - seat.height) / 2;
  }, [firstGoodSeatId]);

  const xs = seats[0]?.coordinates.map((p) => p.x) ?? [0, 1];
  const seatSize = Math.max(...xs) - Math.min(...xs) || 1;
  const labelMargin = seatSize * 1.8;
  const border = seatSize * 0.07;
  const vbX = viewBox.x - labelMargin;
  const vbY = viewBox.y - border;
  const vbWidth = viewBox.width + labelMargin + border;
  const vbHeight = viewBox.height + border * 2;
  const pxPerUnit = (SEAT_PX / seatSize) * zoom;

  const toggle = (id: string) => {
    const seat = seatsById.get(id);
    if (seat && isSelectable(seat)) onToggleSeat(id);
  };

  // «Вписать» может уйти ниже ZOOM_MIN: широкий зал (40 мест в ряду) на телефоне иначе не помещается.
  const fitToWidth = () => {
    const container = scrollRef.current;
    if (!container) return;
    const style = getComputedStyle(container);
    const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const available = container.clientWidth - padding;
    if (available > 0) setZoom(Math.min(ZOOM_MAX, available / (vbWidth * (SEAT_PX / seatSize))));
  };

  const handleClick = (event: React.MouseEvent) => {
    const id = seatIdOf(event.target);
    if (!id) return;
    setFocusedId(id);
    toggle(id);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const id = seatIdOf(event.target);
    if (!id) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggle(id);
      return;
    }
    const direction = ARROWS[event.key];
    const next = direction && findSeatInDirection(seats, id, direction);
    if (next) {
      event.preventDefault();
      svgRef.current?.querySelector<SVGGElement>(`[data-seat-id="${next.id}"]`)?.focus();
    }
  };

  return (
    <div className={styles.root}>
      <div className={styles.toolbar}>
        <span className={styles.toolbarLabel}>Масштаб: {Math.round(zoom * 100)}%</span>
        <Button
          variant="outlined"
          aria-label="Уменьшить схему"
          disabled={zoom <= ZOOM_MIN}
          onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
        >
          −
        </Button>
        <Button
          variant="outlined"
          aria-label="Увеличить схему"
          disabled={zoom >= ZOOM_MAX}
          onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
        >
          +
        </Button>
        <Button variant="outlined" onClick={fitToWidth}>
          Вписать в экран
        </Button>
      </div>

      <div ref={scrollRef} className={styles.scroll}>
        {/* Делегирование: клавиши и клики ловит svg, а сами места — role="button" с tabindex. */}
        <svg
          ref={svgRef}
          className={styles.svg}
          width={vbWidth * pxPerUnit}
          height={vbHeight * pxPerUnit}
          viewBox={`${vbX} ${vbY} ${vbWidth} ${vbHeight}`}
          role="group"
          aria-label="Схема зала. Стрелки перемещают по местам, Enter выбирает место."
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          onFocus={(event) => {
            const id = seatIdOf(event.target);
            if (id) setFocusedId(id);
          }}
          onPointerOver={(event) => {
            if (event.pointerType === "mouse") setHoveredId(seatIdOf(event.target));
          }}
          onPointerLeave={() => setHoveredId(null)}
        >
          {rows.map((row) => {
            const first = seats.find((seat) => seat.row === row)!;
            const ys = first.coordinates.map((p) => p.y);
            return (
              <text
                key={row}
                className={styles.rowLabel}
                x={viewBox.x - seatSize * 0.4}
                y={(Math.min(...ys) + Math.max(...ys)) / 2}
                fontSize={seatSize * 0.47}
                aria-hidden
              >
                Ряд {row}
              </text>
            );
          })}
          {seats.map((seat) => (
            <SeatItem
              key={seat.id}
              id={seat.id}
              row={seat.row}
              number={seat.number}
              priceRubles={seat.priceRubles}
              state={seat.state}
              coordinates={seat.coordinates}
              tabbable={seat.id === tabbableId}
            />
          ))}
        </svg>
      </div>

      <SeatLegend />
      <SeatInfoPanel seat={activeSeat} />
    </div>
  );
}
