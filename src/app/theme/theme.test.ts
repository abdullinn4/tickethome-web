import { describe, expect, it } from "vitest";

import { colors } from "./tokens";

function channel(value: number) {
  const v = value / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT_MIN = 4.5;

describe("theme tokens contrast (WCAG AA)", () => {
  const backgrounds = [colors.background, colors.surface, colors.surfaceRaised];

  it.each(backgrounds)("primary and secondary text are readable on %s", (bg) => {
    expect(contrast(colors.textPrimary, bg)).toBeGreaterThanOrEqual(TEXT_MIN);
    expect(contrast(colors.textSecondary, bg)).toBeGreaterThanOrEqual(TEXT_MIN);
  });

  it.each(backgrounds)("accent and status colors are readable as text on %s", (bg) => {
    for (const color of [colors.primaryLight, colors.success, colors.warning, colors.error]) {
      expect(contrast(color, bg)).toBeGreaterThanOrEqual(TEXT_MIN);
    }
  });

  it("button label is readable on the primary color", () => {
    expect(contrast(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(TEXT_MIN);
  });

  it("documents why the raw primary color is not used for text", () => {
    expect(contrast(colors.primary, colors.background)).toBeLessThan(TEXT_MIN);
  });
});
