import type { Layer } from "../model/project";
export const motionUI: Record<
  Layer["motion"]["preset"],
  { default: number; min: number; max: number; unit: string }
> = {
  none: { default: 0, min: 0, max: 0, unit: "" },
  float: { default: 10, min: 0, max: 400, unit: "px" },
  spin: { default: 1, min: -4, max: 4, unit: "turn" },
  sway: { default: 8, min: 0, max: 90, unit: "°" },
  pulse: { default: 6, min: 0, max: 50, unit: "%" },
  orbit: { default: 24, min: 0, max: 400, unit: "px" },
  drift: { default: 24, min: 0, max: 800, unit: "px" },
  wave: { default: 20, min: 0, max: 200, unit: "px" },
  blink: { default: 70, min: 0, max: 100, unit: "%" },
  depthBreathing: { default: 30, min: 0, max: 200, unit: "px" },
};
