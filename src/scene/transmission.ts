import { createContext } from "react";
import * as THREE from "three";

export const TransmissionBuffer = createContext<THREE.Texture | null>(null);
export const isTransmission = (material: THREE.Material) =>
  material.userData.strataTransmission === true || "_transmission" in material;

/** One shared background pass. Never refract helpers or read our own target. */
export function renderTransmission(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  target: THREE.WebGLRenderTarget,
  width: number,
  height: number,
) {
  const hidden: THREE.Mesh[] = [];
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh && o.visible) {
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      if (materials.some(isTransmission)) hidden.push(o);
    }
  });
  if (!hidden.length) return;
  const previous = gl.getRenderTarget(),
    viewport = gl.getViewport(new THREE.Vector4()),
    scissor = gl.getScissor(new THREE.Vector4()),
    scissorTest = gl.getScissorTest(),
    tone = gl.toneMapping,
    mask = camera.layers.mask;
  try {
    hidden.forEach((o) => (o.visible = false));
    camera.layers.set(0);
    target.setSize(width, height);
    gl.toneMapping = THREE.NoToneMapping;
    gl.setRenderTarget(target);
    gl.setViewport(0, 0, width, height);
    gl.setScissorTest(false);
    gl.clear();
    gl.render(scene, camera);
    // Resolve/detach before any material samples the buffer (including MSAA drivers).
    gl.setRenderTarget(previous);
    if (import.meta.env.DEV) inspectTransmission(gl, target);
  } finally {
    hidden.forEach((o) => (o.visible = true));
    camera.layers.mask = mask;
    gl.toneMapping = tone;
    gl.setRenderTarget(previous);
    gl.setViewport(viewport);
    gl.setScissor(scissor);
    gl.setScissorTest(scissorTest);
  }
}

let debugCanvas: HTMLCanvasElement | null = null;
let lastInspection = -Infinity;
let badFrames = 0;
let warned = false;
export const transmissionDiagnostics = {
  samples: 0,
  max: 0,
  mean: 0,
  empty: false,
};
export function debugTransmission(enabled: boolean) {
  debugCanvas?.remove();
  debugCanvas = null;
  if (!enabled) return;
  debugCanvas = document.createElement("canvas");
  debugCanvas.setAttribute("aria-label", "Transmission buffer (linear RGB)");
  debugCanvas.style.cssText =
    "position:fixed;right:320px;top:64px;width:200px;height:150px;object-fit:contain;background:#000;border:1px solid #ff4a1c;z-index:1000;pointer-events:none";
  document.body.append(debugCanvas);
  lastInspection = -Infinity;
}
function inspectTransmission(
  gl: THREE.WebGLRenderer,
  target: THREE.WebGLRenderTarget,
) {
  if (performance.now() - lastInspection < 1000) return;
  lastInspection = performance.now();
  const w = Math.min(64, target.width),
    h = Math.max(1, Math.round((w * target.height) / target.width));
  const pixels = new Uint8Array(w * h * 4);
  // Read once per second in DEV, then downsample representative pixels.
  const full = new Uint8Array(target.width * target.height * 4);
  gl.readRenderTargetPixels(target, 0, 0, target.width, target.height, full);
  let max = 0,
    sum = 0,
    alpha = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const source =
        (Math.floor((y * target.height) / h) * target.width +
          Math.floor((x * target.width) / w)) *
        4;
      const tile = full.subarray(source, source + 4);
      const offset = ((h - 1 - y) * w + x) * 4;
      pixels.set(tile, offset);
      max = Math.max(max, tile[0], tile[1], tile[2]);
      sum += tile[0] + tile[1] + tile[2];
      alpha += tile[3];
    }
  const empty = max < 3 || alpha === 0;
  Object.assign(transmissionDiagnostics, {
    samples: transmissionDiagnostics.samples + 1,
    max,
    mean: sum / (w * h * 3),
    empty,
  });
  badFrames = empty ? badFrames + 1 : 0;
  if (badFrames >= 2 && !warned) {
    console.warn(
      "[STRATA] Transmission buffer is black or empty. Enable __strata.debugTransmission(true) to inspect it.",
      transmissionDiagnostics,
    );
    warned = true;
  }
  if (!empty) warned = false;
  if (debugCanvas) {
    debugCanvas.style.height = `${(200 * target.height) / target.width}px`;
    debugCanvas.width = w;
    debugCanvas.height = h;
    debugCanvas
      .getContext("2d")
      ?.putImageData(
        new ImageData(new Uint8ClampedArray(pixels.buffer), w, h),
        0,
        0,
      );
  }
}
