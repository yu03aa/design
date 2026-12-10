import { afterEach, expect, it, vi } from "vitest";
import { decompressFrames, parseGIF } from "gifuct-js";
import type { WorkerRequest, WorkerResponse } from "./types";
afterEach(() => vi.unstubAllGlobals());
it.each(
  (["global", "frame"] as const).flatMap((palette) =>
    (["none", "bayer", "floyd"] as const).map((ditherMode) => ({
      palette,
      ditherMode,
    })),
  ),
)(
  "encodes decodable infinite-loop GIF with $palette palette and $ditherMode dithering",
  async ({ palette, ditherMode }) => {
    const responses: WorkerResponse[] = [];
    const scope = {
      postMessage: (m: WorkerResponse) => responses.push(m),
      onmessage: (_e: { data: WorkerRequest }) => {},
    };
    vi.stubGlobal("self", scope);
    vi.resetModules();
    await import("./gif.worker");
    const red = new Uint8Array(8 * 6 * 4),
      blue = new Uint8Array(8 * 6 * 4);
    for (let i = 0; i < red.length; i += 4) {
      red.set([255, 0, 0, 255], i);
      blue.set([0, 0, 255, 255], i);
    }
    scope.onmessage({
      data: {
        type: "init",
        width: 8,
        height: 6,
        fps: 15,
        colors: 32,
        dither: ditherMode !== "none",
        ditherMode,
        samples:
          palette === "global" ? new Uint8Array([...red, ...blue]) : undefined,
      },
    });
    scope.onmessage({ data: { type: "frame", pixels: red, index: 0 } });
    scope.onmessage({ data: { type: "frame", pixels: blue, index: 1 } });
    scope.onmessage({ data: { type: "finish" } });
    expect(
      responses.filter((r) => r.type !== "stage").map((r) => r.type),
    ).toEqual(["ready", "frame", "frame", "done"]);
    expect(
      responses.some((r) => r.type === "stage" && r.stage === "Encode"),
    ).toBe(true);
    const result = responses.at(-1);
    if (result?.type !== "done") throw new Error("No GIF");
    const gif = parseGIF(new Uint8Array(result.bytes).buffer),
      frames = decompressFrames(gif, true);
    expect(gif.header.signature).toBe("GIF");
    expect(gif.lsd.width).toBe(8);
    expect(gif.lsd.height).toBe(6);
    expect(frames).toHaveLength(2);
    expect(frames[0].delay + frames[1].delay).toBe(130);
    expect(frames[0].patch[0]).toBeGreaterThan(240);
    expect(frames[1].patch[2]).toBeGreaterThan(240);
    const app = gif.frames.find((f) => "application" in f);
    expect(app && "application" in app && app.application.id).toBe(
      "NETSCAPE2.0",
    );
    expect(app && "application" in app && app.application.blocks).toEqual(
      new Uint8Array([1, 0, 0]),
    );
  },
);
