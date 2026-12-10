import { copy } from "../ui/copy";
import * as THREE from "three";
import { sceneBridge, type SceneRuntime } from "../scene/bridge";
import { useEditor } from "../store/editor";
import { useClock } from "../engine/clock";
import { cropCamera } from "../engine/sceneMath";
import type { FinderRect } from "../scene/finder";
import {
  flipPixels,
  framePhases,
  type GifOptions,
  type WorkerRequest,
  type WorkerResponse,
} from "./types";
const yieldUI = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
function checkAbort(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException(copy.canceled, "AbortError");
}
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
class Capture {
  runtime: SceneRuntime;
  target: THREE.WebGLRenderTarget;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  oldPhase: number;
  oldPlaying: boolean;
  factor: number;
  width: number;
  height: number;
  cropSize: { width: number; height: number };
  cropFinder: FinderRect;
  source: HTMLCanvasElement;
  sourceCtx: CanvasRenderingContext2D;
  pixels: Uint8Array<ArrayBuffer>;
  image: ImageData;
  transparent = false;
  constructor(width: number, supersample: boolean) {
    const r = sceneBridge.current;
    if (!r) throw new Error(copy.notReady);
    if (r.dragging || useEditor.getState().exporting)
      throw new Error(copy.editing);
    this.runtime = r;
    this.width = width;
    this.height = Math.ceil(
      (width * useEditor.getState().project.canvas.height) /
        useEditor.getState().project.canvas.width,
    );
    this.factor = supersample ? 2 : 1;
    this.cropSize = { ...r.size };
    this.cropFinder = { ...r.finder };
    if (
      Math.max(this.width, this.height) * this.factor >
      r.gl.capabilities.maxTextureSize
    )
      throw new Error(copy.gpuLimit);
    this.source = document.createElement("canvas");
    this.source.width = this.width * this.factor;
    this.source.height = this.height * this.factor;
    this.sourceCtx = this.source.getContext("2d")!;
    this.pixels = new Uint8Array(this.source.width * this.source.height * 4);
    this.image = new ImageData(this.source.width, this.source.height);
    this.target = new THREE.WebGLRenderTarget(
      this.width * this.factor,
      this.height * this.factor,
      { samples: 4 },
    );
    this.target.texture.colorSpace = THREE.SRGBColorSpace;
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true })!;
    this.oldPhase = useClock.getState().phase;
    this.oldPlaying = useClock.getState().playing;
    useEditor.getState().commit();
    useEditor.setState({ exporting: true });
    useClock.getState().drive(this.oldPhase);
  }
  async ready(signal: AbortSignal) {
    // React must finish effects for image loading / gizmo removal first.
    await yieldUI();
    await yieldUI();
    const deadline = performance.now() + 15000;
    while (this.runtime.pending.size) {
      checkAbort(signal);
      if (performance.now() > deadline) throw new Error(copy.imageTimeout);
      await yieldUI();
    }
    if (this.runtime.errors.size)
      throw new Error([...this.runtime.errors.values()].join(" / "));
    await yieldUI();
    await yieldUI();
    // R00 #25: UI transitions never become part of an exported loop.
    this.runtime.update(this.oldPhase, 10);
    this.runtime.scene.environmentIntensity = 1;
  }
  render(phase: number): Uint8Array<ArrayBuffer> {
    const { gl, scene, camera } = this.runtime;
    useClock.getState().drive(phase);
    this.runtime.update(phase);
    if (this.transparent) {
      const bg = this.runtime.objects.get(
        useEditor.getState().project.layers[0].id,
      );
      if (bg) bg.visible = false;
    }
    const cropped = cropCamera(camera, this.cropSize, this.cropFinder);
    const previousTarget = gl.getRenderTarget();
    const previousViewport = gl.getViewport(new THREE.Vector4());
    const previousScissor = gl.getScissor(new THREE.Vector4());
    const previousScissorTest = gl.getScissorTest();
    const w = this.width * this.factor,
      h = this.height * this.factor,
      pixels = this.pixels;
    try {
      this.runtime.updateTransmission(cropped, w, h);
      gl.setRenderTarget(this.target);
      gl.setViewport(0, 0, w, h);
      gl.setScissorTest(false);
      gl.clear();
      gl.render(scene, cropped);
      gl.readRenderTargetPixels(this.target, 0, 0, w, h, pixels);
    } finally {
      gl.setRenderTarget(previousTarget);
      gl.setViewport(previousViewport);
      gl.setScissor(previousScissor);
      gl.setScissorTest(previousScissorTest);
    }
    flipPixels(pixels, w, h, this.image.data);
    this.sourceCtx.putImageData(this.image, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = "high";
    this.ctx.drawImage(this.source, 0, 0, this.width, this.height);
    return new Uint8Array(
      this.ctx.getImageData(0, 0, this.width, this.height).data.buffer,
    );
  }
  dispose() {
    this.target.dispose();
    useEditor.setState({ exporting: false });
    useClock.getState().drive(this.oldPhase);
    useClock.getState().drive(null);
    this.runtime.update(this.oldPhase);
    if (this.oldPlaying) useClock.getState().play();
  }
}
export async function exportGif(
  options: GifOptions,
  signal: AbortSignal,
  progress: (value: number) => void,
  onFrame?: (
    canvas: HTMLCanvasElement,
    index: number,
    count: number,
    stage: string,
  ) => void,
): Promise<Blob> {
  const capture = new Capture(options.width, options.supersample);
  let worker: Worker | undefined;
  try {
    await capture.ready(signal);
    checkAbort(signal);
    const phases = framePhases(options.duration, options.fps);
    let frameIndex = 0;
    let samples: Uint8Array<ArrayBuffer> | undefined;
    if (options.palette === "global") {
      const count = Math.min(10, phases.length),
        each = 4096;
      samples = new Uint8Array(count * each * 4);
      for (let i = 0; i < count; i++) {
        checkAbort(signal);
        const rgba = capture.render(
          phases[Math.floor((i * phases.length) / count)],
        );
        for (let j = 0; j < each; j++) {
          const start = Math.floor((j * rgba.length) / 4 / each) * 4;
          samples.set(rgba.subarray(start, start + 4), (i * each + j) * 4);
        }
        progress(((i + 1) / count) * 0.1);
        await yieldUI();
      }
    }
    worker = new Worker(new URL("./gif.worker.ts", import.meta.url), {
      type: "module",
    });
    const send = (message: WorkerRequest, transfer: Transferable[] = []) =>
      new Promise<WorkerResponse>((resolve, reject) => {
        checkAbort(signal);
        const w = worker!;
        const cleanup = () => {
          w.onmessage = null;
          w.onerror = null;
          signal.removeEventListener("abort", abort);
        };
        const abort = () => {
          cleanup();
          reject(new DOMException(copy.canceled, "AbortError"));
        };
        signal.addEventListener("abort", abort, { once: true });
        w.onmessage = (e: MessageEvent<WorkerResponse>) => {
          if (e.data.type === "stage") {
            onFrame?.(capture.canvas, frameIndex, phases.length, e.data.stage);
            return;
          }
          cleanup();
          e.data.type === "error"
            ? reject(new Error(e.data.message))
            : resolve(e.data);
        };
        w.onerror = (e) => {
          cleanup();
          reject(new Error(e.message));
        };
        w.postMessage(message, transfer);
      });
    await send(
      {
        type: "init",
        width: capture.width,
        height: capture.height,
        fps: options.fps,
        colors: options.colors,
        dither: options.dither,
        ditherMode: options.ditherMode,
        samples,
      },
      samples ? [samples.buffer] : [],
    );
    for (let i = 0; i < phases.length; i++) {
      checkAbort(signal);
      frameIndex = i + 1;
      const pixels = capture.render(phases[i]);
      onFrame?.(capture.canvas, frameIndex, phases.length, "Render");
      await send({ type: "frame", pixels, index: i }, [pixels.buffer]);
      progress(0.1 + (0.89 * (i + 1)) / phases.length);
      await yieldUI();
    }
    const result = await send({ type: "finish" });
    if (result.type !== "done") throw new Error(copy.gifFailed);
    progress(1);
    return new Blob([new Uint8Array(result.bytes)], { type: "image/gif" });
  } finally {
    worker?.terminate();
    capture.dispose();
  }
}
export async function exportPng(
  scale: number,
  signal: AbortSignal,
  transparent = false,
  first = false,
): Promise<Blob> {
  const capture = new Capture(
    useEditor.getState().project.canvas.width * scale,
    false,
  );
  try {
    await capture.ready(signal);
    checkAbort(signal);
    const background = capture.runtime.scene.background;
    const bg = capture.runtime.objects.get(
      useEditor.getState().project.layers[0].id,
    );
    const alpha = capture.runtime.gl.getClearAlpha();
    try {
      if (transparent) {
        capture.runtime.scene.background = null;
        capture.runtime.gl.setClearAlpha(0);
      }
      // update applies visibility; hide the background only after pose evaluation.
      capture.transparent = transparent;
      capture.render(first ? 0 : capture.oldPhase);
    } finally {
      capture.runtime.scene.background = background;
      capture.runtime.gl.setClearAlpha(alpha);
      if (bg) bg.visible = true;
    }
    return await new Promise<Blob>((resolve, reject) =>
      capture.canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error(copy.pngFailed))),
        "image/png",
      ),
    );
  } finally {
    capture.dispose();
  }
}
export async function exportWebm(
  options: GifOptions,
  signal: AbortSignal,
  progress: (v: number) => void,
): Promise<Blob> {
  if (!window.MediaRecorder) throw new Error(copy.webmUnsupported);
  const capture = new Capture(options.width, options.supersample);
  let recorder: MediaRecorder | undefined, stream: MediaStream | undefined;
  try {
    await capture.ready(signal);
    checkAbort(signal);
    stream = capture.canvas.captureStream(0);
    const type = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ].find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) throw new Error(copy.webmCodec);
    recorder = new MediaRecorder(stream, {
      mimeType: type,
      videoBitsPerSecond: 8_000_000,
    });
    const chunks: Blob[] = [];
    const done = new Promise<Blob>((resolve, reject) => {
      recorder!.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder!.onerror = () => reject(new Error(copy.recordingFailed));
      recorder!.onstop = () =>
        resolve(new Blob(chunks, { type: "video/webm" }));
    });
    recorder.start();
    const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;
    const phases = framePhases(options.duration, options.fps);
    for (let i = 0; i < phases.length; i++) {
      checkAbort(signal);
      capture.render(phases[i]);
      track.requestFrame();
      progress((i + 1) / phases.length);
      await new Promise((resolve) => setTimeout(resolve, 1000 / options.fps));
    }
    recorder.stop();
    return await done;
  } finally {
    if (recorder?.state === "recording") recorder.stop();
    stream?.getTracks().forEach((t) => t.stop());
    capture.dispose();
  }
}
