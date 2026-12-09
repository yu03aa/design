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
  const availableW = Math.max(1, width - 120),
    availableH = Math.max(1, height - 180);
  const h = Math.min(availableH, availableW / aspect),
    w = h * aspect;
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
}
