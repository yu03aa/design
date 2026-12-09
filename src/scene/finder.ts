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
  // R00 #18: asymmetric safe area, 64px top / 104px bottom / 80px sides.
  const availableW = Math.max(1, width - 160),
    availableH = Math.max(1, height - 168);
  const h = Math.min(availableH, availableW / aspect),
    w = h * aspect;
  return { x: (width - w) / 2, y: 64 + (availableH - h) / 2, width: w, height: h };
}
