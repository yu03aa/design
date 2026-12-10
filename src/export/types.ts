export interface GifOptions {
  width: number;
  fps: number;
  duration: number;
  colors: number;
  palette: "global" | "frame";
  supersample: boolean;
  dither: boolean;
  ditherMode?: "none" | "bayer" | "floyd";
}
export type WorkerRequest =
  | {
      type: "init";
      width: number;
      height: number;
      fps: number;
      colors: number;
      dither: boolean;
      ditherMode?: "none" | "bayer" | "floyd";
      samples?: Uint8Array;
    }
  | { type: "frame"; pixels: Uint8Array; index: number }
  | { type: "finish" };
export type WorkerResponse =
  | { type: "ready" | "frame" }
  | { type: "stage"; stage: "Quantize" | "Encode" }
  | { type: "done"; bytes: Uint8Array }
  | { type: "error"; message: string };
export const framePhases = (duration: number, fps: number) =>
  Array.from(
    { length: Math.max(1, Math.round(duration * fps)) },
    (_, i) => i / Math.max(1, Math.round(duration * fps)),
  );
/** GIF stores hundredths of a second. Distribute rounding error across frames. */
export const frameDelay = (index: number, fps: number) =>
  (Math.round(((index + 1) * 100) / fps) - Math.round((index * 100) / fps)) *
  10;
export function flipPixels(
  pixels: Uint8Array,
  width: number,
  height: number,
  result = new Uint8ClampedArray(pixels.length),
) {
  const stride = width * 4;
  for (let y = 0; y < height; y++)
    result.set(
      pixels.subarray(y * stride, (y + 1) * stride),
      (height - y - 1) * stride,
    );
  return result;
}
