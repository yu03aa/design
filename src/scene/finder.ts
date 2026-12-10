import { viewportNumber } from "../styles/tokens";
export interface FinderRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** CSS pixels: this exact rectangle drives both the overlay and camera crop. */
export function getFinderRect(
  width: number,
  height: number,
  aspect: number,
): FinderRect {
  const h = Math.min(
    height * viewportNumber("frame.fit-height"),
    (width * viewportNumber("frame.fit-width")) / aspect,
  );
  const w = h * aspect;
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
}
