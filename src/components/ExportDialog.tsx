import { useEffect, useRef, useState } from "react";
import { useEditor } from "../store/editor";
import {
  downloadBlob,
  exportGif,
  exportPng,
  exportWebm,
} from "../export/render";
import { framePhases, type GifOptions } from "../export/types";
import { Modal, NumberField, SelectField } from "./fields";
export function ExportDialog({ onClose }: { onClose: () => void }) {
  const project = useEditor((s) => s.project),
    busy = useEditor((s) => s.exporting);
  const [format, setFormat] = useState("gif"),
    [pngScale, setPngScale] = useState(1);
  const [options, setOptions] = useState<GifOptions>({
    width: 640,
    duration: project.loop.duration,
    fps: Math.min(30, project.loop.fps),
    colors: 128,
    palette: "global",
    supersample: false,
    dither: false,
  });
  const [progress, setProgress] = useState(0),
    [result, setResult] = useState<{
      blob: Blob;
      url: string;
      format: string;
    } | null>(null),
    [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );
  const run = async () => {
    abort.current = new AbortController();
    setProgress(0);
    setError("");
    setResult(null);
    try {
      const blob =
        format === "png"
          ? await exportPng(pngScale, abort.current.signal)
          : format === "webm"
            ? await exportWebm(options, abort.current.signal, setProgress)
            : await exportGif(options, abort.current.signal, setProgress);
      setResult({ blob, url: URL.createObjectURL(blob), format });
      setProgress(1);
    } catch (err) {
      setError(
        err instanceof DOMException && err.name === "AbortError"
          ? "書き出しをキャンセルしました"
          : err instanceof Error
            ? err.message
            : String(err),
      );
    }
  };
  const change = (patch: Partial<GifOptions>) =>
    setOptions((o) => ({ ...o, ...patch }));
  return (
    <Modal title="Export artwork" onClose={onClose} busy={busy}>
      <p className="modal-description">
        現在のビューのファインダー内を書き出します。グリッドとギズモは含まれません。
      </p>
      <fieldset disabled={busy} className="export-fields">
        <SelectField
          label="Format"
          value={format}
          options={["gif", "png", "webm"]}
          onChange={setFormat}
        />
        {format === "png" ? (
          <SelectField
            label="Scale"
            value={pngScale}
            options={[
              { value: "1", label: `1× / ${project.canvas.width}px` },
              { value: "2", label: `2× / ${project.canvas.width * 2}px` },
            ]}
            onChange={(v) => setPngScale(Number(v))}
          />
        ) : (
          <>
            <SelectField
              label="Width"
              value={options.width}
              options={["480", "640", "800", "1080"]}
              onChange={(v) => change({ width: Number(v) })}
            />
            <div className="two-columns">
              <NumberField
                label="Duration (s)"
                value={options.duration}
                min={1}
                max={10}
                step={0.5}
                onChange={(n) => change({ duration: n })}
              />
              <SelectField
                label="FPS"
                value={options.fps}
                options={
                  format === "gif"
                    ? ["12", "15", "24", "30"]
                    : ["15", "24", "30", "60"]
                }
                onChange={(v) => change({ fps: Number(v) })}
              />
            </div>
            {format === "gif" && (
              <>
                <SelectField
                  label="Colors"
                  value={options.colors}
                  options={["32", "64", "128", "256"]}
                  onChange={(v) => change({ colors: Number(v) })}
                />
                <SelectField
                  label="Palette"
                  value={options.palette}
                  options={[
                    { value: "global", label: "Global / 安定した色" },
                    { value: "frame", label: "Per frame / フレームごと" },
                  ]}
                  onChange={(v) =>
                    change({ palette: v as GifOptions["palette"] })
                  }
                />
                <label className="checkbox-field">
                  <input
                    type="checkbox"
                    checked={options.dither}
                    onChange={(e) => change({ dither: e.target.checked })}
                  />
                  Ordered dithering
                </label>
              </>
            )}
            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={options.supersample}
                onChange={(e) => change({ supersample: e.target.checked })}
              />
              2× render / 高品質縮小
            </label>
            <p className="subtle">
              {framePhases(options.duration, options.fps).length} frames ·{" "}
              {options.width} ×{" "}
              {Math.round(
                (options.width * project.canvas.height) / project.canvas.width,
              )}{" "}
              px ·{" "}
              {format === "gif"
                ? "無限ループ"
                : "WebMの再生時間は録画環境に依存します"}
            </p>
          </>
        )}
      </fieldset>
      {busy && (
        <div className="export-progress" role="status">
          <progress value={progress} max={1} />
          <span>{Math.round(progress * 100)}% / Rendering & encoding…</span>
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div className="export-result">
          {result.format === "webm" ? (
            <video src={result.url} autoPlay loop controls />
          ) : (
            <img src={result.url} alt="書き出しプレビュー" />
          )}
          <p>{(result.blob.size / 1024 / 1024).toFixed(2)} MB · 完了</p>
        </div>
      )}
      <div className="modal-actions">
        {busy ? (
          <button onClick={() => abort.current?.abort()}>キャンセル</button>
        ) : (
          <>
            <button onClick={onClose}>閉じる</button>
            <button className="primary" onClick={run}>
              {result ? "再書き出し" : "書き出す"}
            </button>
            {result && (
              <button
                className="primary"
                onClick={() =>
                  downloadBlob(result.blob, `${project.name}.${result.format}`)
                }
              >
                Download ↓
              </button>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
