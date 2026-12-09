const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const expoOut = (v: number) =>
  v >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(v));
/** UI transition only; exports settle this before phase-driven rendering. */
export function layerTransition(
  elapsed: number,
  index: number,
  count: number,
  from: number,
  goal: number,
  intro = false,
) {
  const delay = Math.min(
    0.36,
    (goal ? index : count - 1 - index) * (intro ? 0.04 : 0.03),
  );
  const t = Math.max(0, elapsed - delay);
  const progress = intro
    ? expoOut(t / 0.9)
    : goal && t < 0.88
      ? t <= 0.72
        ? expoOut(t / 0.72) * 1.06
        : 1.06 - 0.06 * expoOut((t - 0.72) / 0.16)
      : expoOut(t / 0.72);
  return from + (goal - from) * progress;
}
export const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
export function autoplayTemplate() {
  return !reducedMotion();
}
