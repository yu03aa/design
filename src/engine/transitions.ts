import { viewportNumber } from "../styles/tokens";
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Cubic-bezier(.65, 0, .35, 1), solving x before evaluating y. */
export function viewEase(value: number) {
  const x = clamp01(value);
  let low = 0,
    high = 1,
    t = x;
  for (let i = 0; i < 16; i++) {
    t = (low + high) / 2;
    const q = 1 - t;
    const bx = 3 * q * q * t * 0.65 + 3 * q * t * t * 0.35 + t * t * t;
    if (bx < x) low = t;
    else high = t;
  }
  return x === 0 || x === 1 ? x : 3 * (1 - t) * t * t + t * t * t;
}
export const expoOut = viewEase;
export function layerTransition(
  elapsed: number,
  _index: number,
  _count: number,
  from: number,
  goal: number,
  _intro = false,
) {
  return (
    from +
    (goal - from) *
      viewEase(elapsed / (viewportNumber("camera.transition-duration") / 1000))
  );
}
export const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
export function autoplayTemplate() {
  return true;
}
