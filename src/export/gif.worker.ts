/// <reference lib="webworker" />
import { GIFEncoder, applyPalette, quantize } from "gifenc";
import { frameDelay, type WorkerRequest, type WorkerResponse } from "./types";
const ctx = self as unknown as DedicatedWorkerGlobalScope;
let gif = GIFEncoder(),
  width = 0,
  height = 0,
  fps = 15,
  colors = 128,
  dither = false,
  ditherMode: "none" | "bayer" | "floyd" | undefined,
  palette: number[][] | undefined;
const reply = (message: WorkerResponse, transfer: Transferable[] = []) =>
  ctx.postMessage(message, transfer);
ctx.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const m = event.data;
    if (m.type === "init") {
      gif = GIFEncoder();
      ({ width, height, fps, colors, dither, ditherMode } = m);
      if (m.samples) reply({ type: "stage", stage: "Quantize" });
      palette = m.samples ? quantize(m.samples, colors) : undefined;
      reply({ type: "ready" });
    } else if (m.type === "frame") {
      if (!palette) reply({ type: "stage", stage: "Quantize" });
      const p = palette ?? quantize(m.pixels, colors);
      if (dither && ditherMode !== "floyd") {
        const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
        for (let i = 0; i < m.pixels.length; i += 4) {
          const pixel = i / 4,
            offset =
              (bayer[(Math.floor(pixel / width) % 4) * 4 + (pixel % 4)] - 7.5) *
              1.5;
          for (let c = 0; c < 3; c++)
            m.pixels[i + c] = Math.max(
              0,
              Math.min(255, m.pixels[i + c] + offset),
            );
        }
      }
      reply({ type: "stage", stage: "Encode" });
      gif.writeFrame(
        ditherMode === "floyd"
          ? floyd(m.pixels, p, width, height)
          : applyPalette(m.pixels, p),
        width,
        height,
        {
          palette: !palette || m.index === 0 ? p : undefined,
          delay: frameDelay(m.index, fps),
          repeat: 0,
          dispose: 1,
        },
      );
      reply({ type: "frame" });
    } else {
      gif.finish();
      const bytes = gif.bytes();
      reply({ type: "done", bytes }, [bytes.buffer]);
    }
  } catch (error) {
    reply({
      type: "error",
      message: error instanceof Error ? error.message : String(error),
    });
  }
};

function floyd(
  pixels: Uint8Array,
  palette: number[][],
  width: number,
  height: number,
) {
  const result = new Uint8Array(width * height),
    cache = new Int16Array(32768).fill(-1);
  let row = new Float32Array((width + 2) * 3),
    next = new Float32Array(row.length);
  for (let y = 0; y < height; y++) {
    next.fill(0);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4,
        e = (x + 1) * 3;
      const rgb = [0, 1, 2].map((c) =>
        Math.max(0, Math.min(255, pixels[i + c] + row[e + c])),
      );
      const key =
        ((Math.round(rgb[0]) >> 3) << 10) |
        ((Math.round(rgb[1]) >> 3) << 5) |
        (Math.round(rgb[2]) >> 3);
      let index = cache[key];
      if (index < 0) {
        let distance = Infinity;
        index = 0;
        palette.forEach((color, k) => {
          const d = color.reduce((s, v, c) => s + (v - rgb[c]) ** 2, 0);
          if (d < distance) {
            distance = d;
            index = k;
          }
        });
        cache[key] = index;
      }
      result[y * width + x] = index;
      for (let c = 0; c < 3; c++) {
        const error = rgb[c] - palette[index][c];
        row[e + 3 + c] += (error * 7) / 16;
        next[e - 3 + c] += (error * 3) / 16;
        next[e + c] += (error * 5) / 16;
        next[e + 3 + c] += error / 16;
      }
    }
    [row, next] = [next, row];
  }
  return result;
}
