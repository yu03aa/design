// usage: node orchestration/bin/qa-gif.mjs [template] [view] [width]
// Exports a GIF through the DEV-only window.__strata API in real Chrome, then decodes it and checks the loop.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { chromium } from "/opt/homebrew/lib/node_modules/playwright/index.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const ENG = path.join(ROOT, ".worktrees/engineering");
const require = createRequire(path.join(ENG, "package.json"));
const { parseGIF, decompressFrames } = require("gifuct-js");

const [template = "explode", view = "explode", width = "640"] = process.argv.slice(2);
const OUT = path.join(ROOT, "orchestration/artifacts/gif");
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const warnings = [];
page.on("pageerror", (e) => warnings.push(`pageerror: ${e.message}`));

let result;
for (let attempt = 0; attempt < 4 && !result; attempt++) {
  try {
    await page.goto("http://localhost:5173/");
    await page.waitForFunction(() => window.__strata?.getState().ready, null, { timeout: 30000 });
    await page.evaluate((t) => window.__strata.loadTemplate(t), template);
    await page.evaluate((v) => window.__strata.setView(v), view);
    result = await page.evaluate(async (w) => {
      const t0 = performance.now();
      const blob = await window.__strata.exportGIF({ width: w, fps: 15, duration: 3 });
      const ms = performance.now() - t0;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return { ms: Math.round(ms), b64: btoa(bin) };
    }, Number(width));
  } catch (e) {
    warnings.push(`attempt ${attempt}: ${String(e).slice(0, 160)}`);
    await page.waitForTimeout(4000);
  }
}
await browser.close();
if (!result) {
  console.log(JSON.stringify({ ok: false, warnings }, null, 2));
  process.exit(1);
}

const buf = Buffer.from(result.b64, "base64");
const file = path.join(OUT, `${template}-${view}-${width}.gif`);
fs.writeFileSync(file, buf);

const gif = parseGIF(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const frames = decompressFrames(gif, true);
const loopExt = gif.frames.some((f) => f.application?.id?.startsWith("NETSCAPE"));
const diff = (a, b) => {
  let s = 0;
  for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
  return +(s / (a.length / 4) / 3).toFixed(2);
};
const steps = frames.slice(1).map((f, i) => diff(frames[i].patch, f.patch));
const seam = diff(frames[frames.length - 1].patch, frames[0].patch);
const avgStep = +(steps.reduce((a, b) => a + b, 0) / steps.length).toFixed(2);

console.log(
  JSON.stringify(
    {
      ok: true,
      file: path.relative(ROOT, file),
      exportMs: result.ms,
      sizeKB: Math.round(buf.length / 1024),
      dims: `${gif.lsd.width}x${gif.lsd.height}`,
      frames: frames.length,
      totalDelayMs: frames.reduce((a, f) => a + f.delay, 0),
      infiniteLoop: loopExt,
      seamDiff: seam,
      avgStepDiff: avgStep,
      maxStepDiff: Math.max(...steps),
      seamlessLoop: seam <= Math.max(...steps) * 1.5,
      warnings,
    },
    null,
    2,
  ),
);
