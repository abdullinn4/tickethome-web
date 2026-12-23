import type { Point } from "@/shared/api";
import type { SeatState } from "@/entities/seat";

import styles from "./SeatMap.module.scss";

const STATE_CLASS: Record<SeatState, string> = {
  "available-in-budget": styles["available-in-budget"],
  "available-over-budget": styles["available-over-budget"],
  unavailable: styles.unavailable,
  selected: styles.selected,
  recommended: styles.recommended,
};

const GLYPHS: Partial<Record<SeatState, string>> = {
  selected: "✓",
  recommended: "★",
};

interface SeatShapeProps {
  state: SeatState;
  coordinates: Point[];
  /** Подпись внутри места: номер. */
  text: string;
}

/**
 * Рисунок места без интерактивности (его же использует легенда).
 * Состояние отличается не только цветом: рамка (сплошная/пунктир), крест, галочка, звезда.
 */
export function SeatShape({ state, coordinates, text }: SeatShapeProps) {
  const points = coordinates.map((p) => `${p.x},${p.y}`).join(" ");
  const xs = coordinates.map((p) => p.x);
  const ys = coordinates.map((p) => p.y);
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const glyph = GLYPHS[state];
  // Масштаб координат зала контракт не фиксирует, поэтому шрифт и отступы считаются от размера места.
  const size = Math.min(maxX - minX, maxY - minY);
  const inset = size * 0.2;

  return (
    <g className={STATE_CLASS[state]}>
      <polygon className={styles.shape} points={points} />
      <text className={styles.number} x={cx} y={cy} fontSize={size * 0.4}>
        {text}
      </text>
      {state === "unavailable" && (
        <>
          <line
            className={styles.cross}
            x1={minX + inset}
            y1={minY + inset}
            x2={maxX - inset}
            y2={maxY - inset}
          />
          <line
            className={styles.cross}
            x1={maxX - inset}
            y1={minY + inset}
            x2={minX + inset}
            y2={maxY - inset}
          />
        </>
      )}
      {glyph && (
        <text className={styles.glyph} x={maxX - inset} y={minY + inset} fontSize={size * 0.37}>
          {glyph}
        </text>
      )}
    </g>
  );
}
