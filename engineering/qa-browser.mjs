// PM runner (uses the existing dev server; never starts a server).
// STRATA_PLAYWRIGHT=/private/tmp/strata-qa/node_modules/playwright/index.mjs node engineering/qa-browser.mjs
// Optional: STRATA_CHROMIUM=/path/to/chromium STRATA_URL=http://localhost:5173
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { parseGIF, decompressFrames } from "gifuct-js";

const { chromium } = await import(
  process.env.STRATA_PLAYWRIGHT
    ? pathToFileURL(process.env.STRATA_PLAYWRIGHT).href
    : "playwright"
);
const out = new URL("./artifacts/T004/", import.meta.url);
await mkdir(out, { recursive: true });
const report = { checks: [], errors: [], exports: [] };
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    ...(process.env.STRATA_CHROMIUM
      ? { executablePath: process.env.STRATA_CHROMIUM }
      : {}),
    args: [
      "--enable-webgl",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(180000);
  page.on("pageerror", (e) => report.errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") report.errors.push(m.text());
  });
  await page.goto(process.env.STRATA_URL ?? "http://localhost:5173");
  await page.waitForFunction(() => window.__strata?.getState().ready);
  assert.equal(
    await page.evaluate(() => window.__strata.getState().playing),
    true,
  );
  assert.equal((await page.request.get("/favicon.svg")).status(), 200);
  report.checks.push("startup autoplay; favicon HTTP 200");
  const exportBytes = async (kind, opts) => {
    const before = await page.evaluate(() => window.__strata.getState());
    const result = await page.evaluate(
      async ({ kind, opts }) => {
        const start = performance.now();
        const blob = await window.__strata[kind](opts);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        // Base64 avoids JSON serializing millions of individual numbers.
        let binary = "";
        for (let i = 0; i < bytes.length; i += 32768)
          binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
        return {
          base64: btoa(binary),
          type: blob.type,
          ms: performance.now() - start,
        };
      },
      { kind, opts },
    );
    const after = await page.evaluate(() => window.__strata.getState());
    assert.equal(after.exporting, false);
    assert.equal(after.playing, before.playing);
    assert.equal(after.phase, before.phase); // Runner scrubs before every export.
    return { ...result, bytes: Buffer.from(result.base64, "base64") };
  };
  for (const id of ["explode", "calibration", "glass"]) {
    await page.evaluate((id) => window.__strata.loadTemplate(id), id);
    assert.equal(
      await page.evaluate(() => window.__strata.getState().playing),
      true,
    );
    for (const mode of ["2d", "explode", "orbit"]) {
      await page.evaluate((mode) => window.__strata.setView(mode), mode);
      await page.evaluate(() => window.__strata.setPhase(0));
      const overlap = await page.evaluate(() => {
        const frame = document.querySelector(".finder").getBoundingClientRect();
        return [".view-control", ".transform-tools"].some((selector) => {
          const r = document.querySelector(selector).getBoundingClientRect();
          return (
            r.left < frame.right &&
            r.right > frame.left &&
            r.top < frame.bottom &&
            r.bottom > frame.top
          );
        });
      });
      assert.equal(overlap, false);
      // Repeat the overlap check at the minimum supported desktop size.
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(300); // Finder CSS transition: 240ms.
      const compactOverlap = await page.evaluate(() => {
        const frame = document.querySelector(".finder").getBoundingClientRect();
        return [".view-control", ".transform-tools"].some((selector) => {
          const r = document.querySelector(selector).getBoundingClientRect();
          return (
            r.left < frame.right &&
            r.right > frame.left &&
            r.top < frame.bottom &&
            r.bottom > frame.top
          );
        });
      });
      assert.equal(compactOverlap, false);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate((mode) => window.__strata.setView(mode), mode);
      await page.waitForTimeout(300);
      await page.screenshot({
        path: new URL(`${id}-${mode}-preview.png`, out).pathname,
      });
      const png = await exportBytes("exportPNG", { width: 800 });
      assert.equal(png.type, "image/png");
      await writeFile(new URL(`${id}-${mode}.png`, out), png.bytes);
      // All helper objects are layer 1. Disabling that layer must not alter export.
      await page.evaluate(async () => {
        const { sceneBridge } = await import("/src/scene/bridge.ts");
        sceneBridge.current.camera.layers.disable(1);
      });
      const clean = await exportBytes("exportPNG", { width: 800 });
      assert.deepEqual(clean.bytes, png.bytes, "helpers leaked into export");
      await page.evaluate(async () => {
        const { sceneBridge } = await import("/src/scene/bridge.ts");
        sceneBridge.current.camera.layers.enable(1);
        window.__strata.setPhase(1);
      });
      const loopEnd = await exportBytes("exportPNG", { width: 800 });
      assert.deepEqual(loopEnd.bytes, png.bytes, "phase 0 and phase 1 differ");
      // A world point must project to the same finder-relative position in both cameras.
      const projectionError = await page.evaluate(async () => {
        const { sceneBridge } = await import("/src/scene/bridge.ts");
        const { cropCamera } = await import("/src/engine/sceneMath.ts");
        const r = sceneBridge.current,
          c = cropCamera(r.camera, r.size, r.finder);
        let error = 0;
        r.objects.forEach((o) => {
          const a = o.position.clone().project(r.camera),
            b = o.position.clone().project(c);
          error = Math.max(
            error,
            Math.abs(
              (b.x + 1) / 2 -
                (((a.x + 1) * r.size.width) / 2 - r.finder.x) / r.finder.width,
            ),
            Math.abs(
              (1 - b.y) / 2 -
                (((1 - a.y) * r.size.height) / 2 - r.finder.y) /
                  r.finder.height,
            ),
          );
        });
        return error;
      });
      assert.ok(projectionError < 1e-9);
      const gif = await exportBytes("exportGIF", {
        width: 800,
        fps: 15,
        duration: 3,
        colors: 256,
        dither: true,
      });
      await writeFile(new URL(`${id}-${mode}.gif`, out), gif.bytes);
      const parsed = parseGIF(Uint8Array.from(gif.bytes).buffer),
        frames = decompressFrames(parsed, true);
      assert.equal(frames.length, 45);
      assert.equal(parsed.lsd.width, 800);
      assert.equal(parsed.lsd.height, 1000);
      assert.equal(
        frames.reduce((n, f) => n + f.delay, 0),
        3000,
      );
      const app = parsed.frames.find(
        (f) => f.application?.id === "NETSCAPE2.0",
      );
      assert.deepEqual(app.application.blocks, new Uint8Array([1, 0, 0]));
      // Report wrap step against adjacent frame steps. Last frame intentionally differs
      // from the first (44/45 -> 0); exact endpoint continuity is asserted above.
      const difference = (a, b) => {
        let n = 0;
        for (let i = 0; i < a.length; i += 4)
          n +=
            Math.abs(a[i] - b[i]) +
            Math.abs(a[i + 1] - b[i + 1]) +
            Math.abs(a[i + 2] - b[i + 2]);
        return n / ((a.length / 4) * 3);
      };
      report.exports.push({
        id,
        mode,
        pngBytes: png.bytes.length,
        gifBytes: gif.bytes.length,
        gifMs: gif.ms,
        frames: frames.length,
        projectionError,
        wrapDifference: difference(frames.at(-1).patch, frames[0].patch),
        firstStepDifference: difference(frames[0].patch, frames[1].patch),
        lastStepDifference: difference(
          frames.at(-2).patch,
          frames.at(-1).patch,
        ),
      });
      report.checks.push(
        `${id}/${mode}: controls clear; PNG 0=1; helpers excluded; crop agrees; GIF 45 frames / 3s / infinite loop`,
      );
    }
  }
  assert.deepEqual(report.errors, []);
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  report.failure = String(error?.stack ?? error);
  process.exitCode = 1;
  console.error(report.failure);
} finally {
  await writeFile(new URL("report.json", out), JSON.stringify(report, null, 2));
  await browser?.close();
}
