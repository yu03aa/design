import {
  debugTransmission,
  transmissionDiagnostics,
} from "../scene/transmission";
import { autoplayTemplate } from "../engine/transitions";
import { useEditor } from "../store/editor";
import { useClock } from "../engine/clock";
import { templates } from "../templates";
import { exportGif, exportPng } from "../export/render";
import type { GifOptions } from "../export/types";
import type { Project } from "../model/project";
import { sceneBridge } from "../scene/bridge";

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
function editable() {
  if (useEditor.getState().exporting || sceneBridge.current?.dragging)
    throw new Error("書き出し・編集操作の完了後に再試行してください");
}
async function ready() {
  await nextFrame();
  await nextFrame();
  const deadline = performance.now() + 15000;
  while (!sceneBridge.current || sceneBridge.current.pending.size) {
    if (performance.now() > deadline)
      throw new Error("シーンの準備がタイムアウトしました");
    await nextFrame();
  }
  if (sceneBridge.current.errors.size)
    throw new Error([...sceneBridge.current.errors.values()].join(" / "));
  await nextFrame();
  await nextFrame();
}
const api = {
  debugTransmission,
  async setView(mode: Project["view"]["mode"]) {
    editable();
    if (!["2d", "explode", "orbit"].includes(mode))
      throw new Error("不明なビューです");
    useEditor.getState().edit((p) => {
      p.view.mode = mode;
    });
    // The UI still animates. QA calls settle deterministically before capture.
    await ready();
    sceneBridge.current!.update(useClock.getState().phase, 10);
  },
  setPhase(phase: number) {
    editable();
    if (!Number.isFinite(phase)) throw new Error("位相は有限数にしてください");
    useClock.getState().scrub(phase);
    sceneBridge.current?.update(useClock.getState().phase);
  },
  async loadTemplate(id: string) {
    editable();
    const aliases: Record<string, string> = {
      a: "explode",
      b: "calibration",
      c: "glass",
    };
    const template = templates.find((t) => t.id === (aliases[id] ?? id));
    if (!template) throw new Error(`不明なテンプレート: ${id}`);
    useEditor.getState().load(template.create());
    useClock.getState().scrub(0);
    if (autoplayTemplate()) useClock.getState().play();
    await api.setView(useEditor.getState().project.view.mode);
  },
  async exportPNG(opts: { scale?: number; width?: number } = {}) {
    editable();
    await ready();
    const scale =
      opts.width !== undefined
        ? opts.width / useEditor.getState().project.canvas.width
        : (opts.scale ?? 1);
    if (
      !Number.isFinite(scale) ||
      scale <= 0 ||
      scale > 4 ||
      (opts.width !== undefined && !Number.isInteger(opts.width))
    )
      throw new Error("PNGサイズは0〜4倍の範囲で指定してください");
    return exportPng(scale, new AbortController().signal);
  },
  async exportGIF(opts: Partial<GifOptions> = {}) {
    editable();
    await ready();
    const p = useEditor.getState().project;
    const options: GifOptions = {
      width: 800,
      fps: p.loop.fps,
      duration: p.loop.duration,
      colors: 256,
      palette: "global",
      supersample: false,
      dither: true,
      ...opts,
    };
    if (
      !Number.isInteger(options.width) ||
      options.width < 1 ||
      options.width > 3200 ||
      !Number.isInteger(options.fps) ||
      options.fps < 1 ||
      options.fps > 60 ||
      !Number.isFinite(options.duration) ||
      options.duration < 1 ||
      options.duration > 10 ||
      !Number.isInteger(options.colors) ||
      options.colors < 16 ||
      options.colors > 256 ||
      !["global", "frame"].includes(options.palette)
    )
      throw new Error("GIFオプションが範囲外です");
    return exportGif(options, new AbortController().signal, () => {});
  },
  getState() {
    const s = useEditor.getState(),
      c = useClock.getState(),
      r = sceneBridge.current;
    return structuredClone({
      project: s.project,
      selectedId: s.selectedId,
      phase: c.phase,
      playing: c.playing,
      exporting: s.exporting,
      ready: Boolean(r && !r.pending.size && !r.errors.size),
      transmission: transmissionDiagnostics,
      pending: r ? [...r.pending] : [],
      errors: r ? [...r.errors] : [],
      finder: r?.finder,
      size: r?.size,
      camera: r
        ? { position: r.camera.position.toArray(), fov: r.camera.fov }
        : null,
    });
  },
};

declare global {
  interface Window {
    __strata?: typeof api;
  }
}
// This module is only loaded by a DEV-only dynamic import in main.tsx.
if (import.meta.env.DEV) window.__strata = api;
