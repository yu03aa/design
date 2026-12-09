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
  palette: number[][] | undefined;
const reply = (message: WorkerResponse, transfer: Transferable[] = []) =>
  ctx.postMessage(message, transfer);
ctx.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const m = event.data;
    if (m.type === "init") {
      gif = GIFEncoder();
      ({ width, height, fps, colors, dither } = m);
      palette = m.samples ? quantize(m.samples, colors) : undefined;
      reply({ type: "ready" });
    } else if (m.type === "frame") {
      const p = palette ?? quantize(m.pixels, colors);
      if (dither) {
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
      gif.writeFrame(applyPalette(m.pixels, p), width, height, {
        palette: !palette || m.index === 0 ? p : undefined,
        delay: frameDelay(m.index, fps),
        repeat: 0,
        dispose: 1,
      });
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
