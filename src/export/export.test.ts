import { expect, it } from "vitest";
import { frameDelay, framePhases, flipPixels } from "./types";
import { getFinderRect } from "../scene/finder";
it("renders exactly N nonduplicated phases", () => {
  const p = framePhases(3, 15);
  expect(p).toHaveLength(45);
  expect(p[0]).toBe(0);
  expect(p.at(-1)).toBe(44 / 45);
  expect(new Set(p).size).toBe(45);
});
it("distributes GIF centisecond rounding without accumulating delay error", () => {
  expect(
    Array.from({ length: 45 }, (_, i) => frameDelay(i, 15)).reduce(
      (a, b) => a + b,
      0,
    ),
  ).toBe(3000);
});
it("flips the WebGL bottom-up row order", () => {
  expect([
    ...flipPixels(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]), 1, 2),
  ]).toEqual([5, 6, 7, 8, 1, 2, 3, 4]);
});
it("uses the R00 asymmetric exact-aspect finder for preview and crop", () => {
  const r = getFinderRect(900, 700, 0.8);
  expect(r.width / r.height).toBeCloseTo(0.8);
  expect(r.x * 2 + r.width).toBe(900);
  expect(r.y * 2 + r.height).toBe(660);
});
