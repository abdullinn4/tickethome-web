import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { buildSeatMap } from "@/entities/seat";
import type { BuildSeatMapInput } from "@/entities/seat";
import type { EventSeat, SeatShape as SeatGeometry } from "@/shared/api";

import { SeatMap } from "./SeatMap";
import { SeatShape } from "./SeatShape";

vi.mock("./SeatShape", async (importOriginal) => {
  const original = await importOriginal<typeof import("./SeatShape")>();
  return { ...original, SeatShape: vi.fn(original.SeatShape) };
});

const square = (x: number, y: number, size = 30) => [
  { x, y },
  { x: x + size, y },
  { x: x + size, y: y + size },
  { x, y: y + size },
];

function hall(
  rows: number,
  perRow: number,
  patch: (seat: EventSeat) => Partial<EventSeat> = () => ({}),
  /** Размер места в единицах координат зала (шаг между местами — 1.2 размера). */
  size = 30,
) {
  const eventSeats: EventSeat[] = [];
  const locationSeats: SeatGeometry[] = [];
  for (let row = 1; row <= rows; row++) {
    for (let number = 1; number <= perRow; number++) {
      const id = `s-${row}-${number}`;
      const seat: EventSeat = { id, row, number, category: "STANDARD", status: "AVAILABLE" };
      eventSeats.push({ ...seat, ...patch(seat) });
      locationSeats.push({
        id,
        row,
        number,
        category: "STANDARD",
        coordinates: square(number * size * 1.2, row * size * 1.2, size),
      });
    }
  }
  return { eventSeats, locationSeats };
}

function model(patch: Partial<BuildSeatMapInput> = {}, size: [number, number] = [2, 3]) {
  return buildSeatMap({
    ...hall(...size),
    ticketPrices: { STANDARD: 1500, PREMIUM: 2050 },
    ...patch,
  });
}

const seatButton = (name: string | RegExp) => screen.getByRole("button", { name });
const infoPanel = () => screen.getByRole("region", { name: "Информация о месте" });

beforeEach(() => {
  vi.mocked(SeatShape).mockClear();
});

describe("SeatMap rendering", () => {
  it("renders every seat as a button with row, number, price and state in its name", () => {
    render(<SeatMap model={model()} onToggleSeat={vi.fn()} />);

    expect(seatButton(/^Ряд 1, место 2, 1\s500\s₽, свободно$/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Ряд \d, место \d/ })).toHaveLength(6);
  });

  it("explains an over-budget seat in text (AC-02: 1 950 + 100 fee = 2 050 vs 2 000 budget)", async () => {
    const { eventSeats, locationSeats } = hall(1, 2);
    eventSeats[1].category = "PREMIUM";
    locationSeats[1].category = "PREMIUM";
    const map = buildSeatMap({
      eventSeats,
      locationSeats,
      ticketPrices: { STANDARD: 1500, PREMIUM: 2050 },
      budgetRubles: 2000,
    });
    render(<SeatMap model={map} onToggleSeat={vi.fn()} />);

    await userEvent.click(seatButton(/место 2, 2\s050\s₽, дороже бюджета/));

    expect(within(infoPanel()).getByText(/2\s050\s₽/)).toBeInTheDocument();
    expect(within(infoPanel()).getByText("Дороже бюджета")).toBeInTheDocument();
    expect(within(infoPanel()).getByText("Премиум")).toBeInTheDocument();
  });

  it("marks selected seats as pressed and unavailable seats as disabled", () => {
    const { eventSeats, locationSeats } = hall(1, 3, (seat) =>
      seat.number === 3 ? { status: "SOLD" } : {},
    );
    const map = buildSeatMap({
      eventSeats,
      locationSeats,
      ticketPrices: { STANDARD: 1500 },
      selectedSeatIds: ["s-1-1"],
    });
    render(<SeatMap model={map} onToggleSeat={vi.fn()} />);

    expect(seatButton(/место 1,.*выбрано/)).toHaveAttribute("aria-pressed", "true");
    expect(seatButton(/место 3,.*недоступно/)).toHaveAttribute("aria-disabled", "true");
  });

  it("shows a legend with every seat state", () => {
    render(<SeatMap model={model()} onToggleSeat={vi.fn()} />);

    const legend = screen.getByRole("list", { name: "Обозначения мест" });
    for (const label of ["Свободно", "Дороже бюджета", "Недоступно", "Выбрано", "Рекомендуем"]) {
      expect(within(legend).getByText(label)).toBeInTheDocument();
    }
  });

  it("shows a hint until a seat is picked", () => {
    render(<SeatMap model={model()} onToggleSeat={vi.fn()} />);

    expect(screen.getByText(/Выберите место на схеме/)).toBeInTheDocument();
  });
});

describe("SeatMap selection", () => {
  it("toggles a free seat on click", async () => {
    const onToggleSeat = vi.fn();
    render(<SeatMap model={model()} onToggleSeat={onToggleSeat} />);

    await userEvent.click(seatButton(/Ряд 2, место 3/));

    expect(onToggleSeat).toHaveBeenCalledExactlyOnceWith("s-2-3");
  });

  it("does not select an unavailable seat but still shows its info", async () => {
    const onToggleSeat = vi.fn();
    const { eventSeats, locationSeats } = hall(1, 2, (seat) =>
      seat.number === 1 ? { status: "SOLD" } : {},
    );
    const map = buildSeatMap({ eventSeats, locationSeats, ticketPrices: { STANDARD: 1500 } });
    render(<SeatMap model={map} onToggleSeat={onToggleSeat} />);

    await userEvent.click(seatButton(/место 1,.*недоступно/));

    expect(onToggleSeat).not.toHaveBeenCalled();
    expect(within(infoPanel()).getByText("Недоступно")).toBeInTheDocument();
  });

  it("works from the keyboard: Tab enters the map once, arrows move, Enter and Space toggle", async () => {
    const onToggleSeat = vi.fn();
    render(<SeatMap model={model()} onToggleSeat={onToggleSeat} />);

    const tabbable = document.querySelectorAll('[data-seat-id][tabindex="0"]');
    expect(tabbable).toHaveLength(1);

    (tabbable[0] as SVGGElement).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toHaveAttribute("data-seat-id", "s-1-2");

    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement).toHaveAttribute("data-seat-id", "s-2-2");

    await userEvent.keyboard("{Enter}");
    expect(onToggleSeat).toHaveBeenLastCalledWith("s-2-2");

    await userEvent.keyboard(" ");
    expect(onToggleSeat).toHaveBeenCalledTimes(2);
  });

  it("stays on the edge seat when there is no neighbour", async () => {
    render(<SeatMap model={model()} onToggleSeat={vi.fn()} />);

    (document.querySelector('[data-seat-id="s-1-1"]') as SVGGElement).focus();
    await userEvent.keyboard("{ArrowLeft}{ArrowUp}");

    expect(document.activeElement).toHaveAttribute("data-seat-id", "s-1-1");
  });
});

describe("SeatMap zoom", () => {
  const svgWidth = () =>
    Number(screen.getByRole("group", { name: /Схема зала/ }).getAttribute("width"));

  it("scales the schema with the zoom buttons and stops at the limit", async () => {
    render(<SeatMap model={model()} onToggleSeat={vi.fn()} />);
    const initial = svgWidth();

    await userEvent.click(screen.getByRole("button", { name: "Увеличить схему" }));
    expect(svgWidth()).toBeCloseTo(initial * 1.25);

    await userEvent.click(screen.getByRole("button", { name: "Уменьшить схему" }));
    await userEvent.click(screen.getByRole("button", { name: "Уменьшить схему" }));
    expect(svgWidth()).toBeCloseTo(initial * 0.75);
    expect(screen.getByText("Масштаб: 75%")).toBeInTheDocument();

    for (let i = 0; i < 2; i++)
      await userEvent.click(screen.getByRole("button", { name: "Уменьшить схему" }));
    expect(screen.getByRole("button", { name: "Уменьшить схему" })).toBeDisabled();
  });

  /** Сторона первого места в пикселях экрана: считаем по самому SVG, а не по формуле компонента. */
  const seatPx = () => {
    const svg = screen.getByRole("group", { name: /Схема зала/ });
    const xs = (svg.querySelector("[data-seat-id] polygon")!.getAttribute("points") ?? "")
      .split(" ")
      .map((pair) => Number(pair.split(",")[0]));
    const unitsWide = Number(svg.getAttribute("viewBox")!.split(" ")[2]);
    return ((Math.max(...xs) - Math.min(...xs)) * svgWidth()) / unitsWide;
  };

  it.each([10, 30, 100])(
    "renders a seat 44 px wide at the default zoom when a seat is %i units (touch target)",
    (size) => {
      const map = buildSeatMap({
        ...hall(2, 3, undefined, size),
        ticketPrices: { STANDARD: 1500 },
      });
      render(<SeatMap model={map} onToggleSeat={vi.fn()} />);

      expect(seatPx()).toBeCloseTo(44);
    },
  );

  it.each([10, 100])(
    "keeps numbers, row labels and the cross proportional when a seat is %i units",
    (size) => {
      const map = buildSeatMap({
        ...hall(1, 2, (seat) => (seat.number === 2 ? { status: "SOLD" } : {}), size),
        ticketPrices: { STANDARD: 1500 },
      });
      render(<SeatMap model={map} onToggleSeat={vi.fn()} />);
      const svg = screen.getByRole("group", { name: /Схема зала/ });

      // Текст помещается в место и не превращается в точку при любом масштабе координат.
      const texts = svg.querySelectorAll("text");
      expect(texts.length).toBeGreaterThan(0);
      for (const text of texts) {
        const fontSize = Number(text.getAttribute("font-size"));
        expect(fontSize).toBeGreaterThanOrEqual(size * 0.3);
        expect(fontSize).toBeLessThanOrEqual(size * 0.6);
      }
      // Крест лежит внутри места и идёт слева направо (при фиксированном отступе он выворачивался).
      const cross = svg.querySelector("line")!;
      const [x1, x2] = [Number(cross.getAttribute("x1")), Number(cross.getAttribute("x2"))];
      expect(x2 - x1).toBeGreaterThan(size * 0.4);
      expect(x2 - x1).toBeLessThan(size);
    },
  );

  it("fits a wide hall (40 seats per row) into a phone-width container", async () => {
    const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(328);
    const map = buildSeatMap({ ...hall(20, 40), ticketPrices: { STANDARD: 1500 } });
    render(<SeatMap model={map} onToggleSeat={vi.fn()} />);
    expect(svgWidth()).toBeGreaterThan(2000);

    await userEvent.click(screen.getByRole("button", { name: "Вписать в экран" }));

    expect(svgWidth()).toBeLessThanOrEqual(328);
    expect(svgWidth()).toBeGreaterThan(300);
    width.mockRestore();
  });
});

describe("SeatMap performance (800 seats)", () => {
  // Геометрия зала приходит из кэша RTK Query и между выборами не меняется: так же и здесь.
  const bigHall = hall(20, 40);

  function Harness() {
    const [selected, setSelected] = useState<string[]>([]);
    const map = buildSeatMap({
      ...bigHall,
      ticketPrices: { STANDARD: 1500 },
      selectedSeatIds: selected,
    });
    const toggle = (id: string) =>
      setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    return <SeatMap model={map} onToggleSeat={toggle} />;
  }

  it("re-renders only the seats that changed when one seat is selected", async () => {
    render(<Harness />);
    expect(screen.getAllByRole("button", { name: /^Ряд \d+, место \d+/ })).toHaveLength(800);
    vi.mocked(SeatShape).mockClear();

    await userEvent.click(seatButton(/^Ряд 10, место 20,/));

    // Без работающего `memo` было бы больше 800 вызовов за каждую перерисовку. Сейчас: несколько
    // мест (выбранное, прежнее и новое «tabbable») и по пять рисунков легенды на каждый из трёх
    // обновлений (наведение, фокус, выбор).
    expect(vi.mocked(SeatShape).mock.calls.length).toBeLessThanOrEqual(30);
    expect(seatButton(/^Ряд 10, место 20,.*выбрано/)).toBeInTheDocument();
  });
});
