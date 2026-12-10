import { useEffect, useRef, useState } from "react";
import { useEditor } from "../store/editor";
import { useClock } from "../engine/clock";
import {
  downloadBlob,
  exportGif,
  exportPng,
  exportWebm,
} from "../export/render";
import { framePhases, type GifOptions } from "../export/types";
import { Modal, NumberField, SelectField, Segmented } from "./fields";
import { Icon } from "./Icon";
export function ExportDialog({ onClose }: { onClose: () => void }) {
  const project = useEditor((s) => s.project);
  const [format, setFormat] = useState("gif"),
    [pngScale, setPngScale] = useState(1),
    [transparent, setTransparent] = useState(false),
    [first, setFirst] = useState(false),
    [name, setName] = useState(
      project.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-"),
    );
  const [options, setOptions] = useState<GifOptions>({
    width: 800,
    duration: project.loop.duration,
    fps: project.loop.fps,
    colors: 128,
    palette: "global",
    supersample: true,
    dither: true,
    ditherMode: "floyd",
  });
  const [progress, setProgress] = useState(0),
    [stage, setStage] = useState("Render"),
    [busy, setBusy] = useState(false),
    [preview, setPreview] = useState(""),
    [frame, setFrame] = useState(0),
    [elapsed, setElapsed] = useState(0),
    [canceled, setCanceled] = useState(false),
    [error, setError] = useState("");
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    format: string;
  } | null>(null);
  const abort = useRef<AbortController | null>(null),
    previewRef = useRef<HTMLCanvasElement>(null),
    wasPlaying = useRef(useClock.getState().playing),
    started = useRef(0);
  useEffect(() => {
    useClock.getState().pause();
    const controller = new AbortController();
    const task = exportPng(
      Math.min(1, 336 / project.canvas.width),
      controller.signal,
    )
      .then((blob) => {
        const reader = new FileReader();
        reader.onload = () => setPreview(String(reader.result));
        reader.readAsDataURL(blob);
      })
      .catch(() => {});
    return () => {
      controller.abort();
      abort.current?.abort();
      void task.finally(() => {
        if (wasPlaying.current) useClock.getState().play();
      });
    };
  }, []);
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );
  const count = framePhases(options.duration, options.fps).length;
  const outW =
      format === "png" ? project.canvas.width * pngScale : options.width,
    outH = Math.ceil((outW * project.canvas.height) / project.canvas.width);
  const estimate =
    (((options.width *
      Math.round(
        (options.width * project.canvas.height) / project.canvas.width,
      ) *
      count *
      Math.log2(options.colors)) /
      8) *
      0.18) /
    1e6;
  const change = (patch: Partial<GifOptions>) => {
    setOptions((o) => ({ ...o, ...patch }));
    setResult(null);
  };
  const run = async () => {
    abort.current = new AbortController();
    setBusy(true);
    setStage("Render");
    setFrame(0);
    setElapsed(0);
    setProgress(0);
    setError("");
    setResult(null);
    setCanceled(false);
    started.current = performance.now();
    try {
      const onFrame = (
        canvas: HTMLCanvasElement,
        index: number,
        _count: number,
        nextStage: string,
      ) => {
        setStage(nextStage);
        setFrame(index);
        setElapsed((performance.now() - started.current) / 1000);
        const target = previewRef.current;
        if (target) {
          target.width = 336;
          target.height = Math.round((336 * canvas.height) / canvas.width);
          target
            .getContext("2d")
            ?.drawImage(canvas, 0, 0, target.width, target.height);
        }
      };
      const blob =
        format === "png"
          ? await exportPng(pngScale, abort.current.signal, transparent, first)
          : format === "webm"
            ? await exportWebm(options, abort.current.signal, setProgress)
            : await exportGif(
                options,
                abort.current.signal,
                setProgress,
                onFrame,
              );
      setResult({ blob, url: URL.createObjectURL(blob), format });
      setProgress(1);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setCanceled(true);
        setProgress(0);
      } else setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Export" onClose={onClose} busy={busy} wide>
      <div className="export-dialog">
        <div className="export-tabs" role="tablist" aria-label="Export format">
          {["gif", "png", "webm"].map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={format === f}
              disabled={busy || (f === "webm" && !window.MediaRecorder)}
              title={
                f === "webm" && !window.MediaRecorder
                  ? "Not supported in this browser."
                  : undefined
              }
              onClick={() => {
                setFormat(f);
                setResult(null);
              }}
              onKeyDown={(e) => {
                if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                  e.preventDefault();
                  const formats = window.MediaRecorder
                    ? ["gif", "png", "webm"]
                    : ["gif", "png"];
                  setFormat(
                    formats[
                      (formats.indexOf(f) +
                        (e.key === "ArrowRight" ? 1 : formats.length - 1)) %
                        formats.length
                    ],
                  );
                }
              }}
            >
              {f.toUpperCase()}
              {f === "webm" && <small>BETA</small>}
            </button>
          ))}
        </div>
        <div className="export-body">
          <div className="export-preview">
            <div className="preview-well">
              {busy ? (
                <>
                  <canvas ref={previewRef} />
                  <span className="frame-chip">
                    ● FRAME {frame} / {count}
                  </span>
                </>
              ) : result ? (
                result.format === "webm" ? (
                  <video src={result.url} autoPlay loop controls />
                ) : (
                  <img src={result.url} alt="Export preview" />
                )
              ) : preview ? (
                <img src={preview} alt="Finder frame preview" />
              ) : (
                <span>Preparing preview…</span>
              )}
            </div>
            <code>
              {outW} × {outH} px · {count} frames ·{" "}
              {options.duration.toFixed(2)} s · {options.fps} fps
            </code>
          </div>
          <div className="export-settings">
            {busy && (
              <div className="status-band">
                <Icon name="lock" />
                Settings are locked while rendering.
              </div>
            )}
            {result && (
              <div className="status-band success">
                <Icon name="check" />
                Seamless loop. The last frame leads back to the first.
              </div>
            )}
            {error && (
              <div className="status-band error" role="alert">
                <Icon name="error" />
                <div>
                  Export failed. Try again, or lower the size.
                  <small>{error}</small>
                  <button onClick={() => navigator.clipboard.writeText(error)}>
                    Copy details
                  </button>
                </div>
              </div>
            )}
            <fieldset className="export-fields" disabled={busy}>
              <label className="field">
                <span>File name</span>
                <span className="file-name">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  <code>.{format}</code>
                </span>
              </label>
              {format === "png" ? (
                <>
                  <SelectField
                    label="Scale"
                    value={pngScale}
                    options={["1", "2", "3"]}
                    onChange={(v) => setPngScale(Number(v))}
                  />
                  <SelectField
                    label="Frame"
                    value={first ? "first" : "current"}
                    options={[
                      { value: "current", label: "Current frame" },
                      { value: "first", label: "First frame (F 0)" },
                    ]}
                    onChange={(v) => setFirst(v === "first")}
                  />
                  <label className="checkbox-field">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={transparent}
                      onChange={(e) => setTransparent(e.target.checked)}
                    />
                    Transparent background
                  </label>
                </>
              ) : (
                <>
                  <SelectField
                    label="Size"
                    value={options.width}
                    options={["480", "640", "800", "1080"]}
                    onChange={(v) => change({ width: Number(v) })}
                  />
                  <div className="field">
                    <span>FPS</span>
                    <Segmented
                      label="Export FPS"
                      value={String(options.fps)}
                      options={[12, 15, 24, 30].map((n) => ({
                        value: String(n),
                        label: n,
                      }))}
                      onChange={(v) => change({ fps: Number(v) })}
                    />
                  </div>
                  <NumberField
                    label="Duration"
                    value={options.duration}
                    unit="s"
                    min={1}
                    max={10}
                    step={0.1}
                    onChange={(duration) => {
                      change({ duration });
                      useEditor.getState().edit((p) => {
                        p.loop.duration = duration;
                      });
                    }}
                  />
                  <p className="subtle linked-duration">
                    <Icon name="link" />
                    Linked to timeline · {count} frames
                  </p>
                  {format === "gif" && (
                    <>
                      <NumberField
                        label="Colors"
                        value={options.colors}
                        min={16}
                        max={256}
                        onChange={(colors) =>
                          change({ colors: Math.round(colors) })
                        }
                      />
                      <div className="field">
                        <span>Palette</span>
                        <Segmented
                          label="Palette"
                          value={options.palette}
                          options={[
                            { value: "global", label: "Global" },
                            { value: "frame", label: "Per frame" },
                          ]}
                          onChange={(palette) =>
                            change({
                              palette: palette as GifOptions["palette"],
                            })
                          }
                        />
                      </div>
                      <SelectField
                        label="Dither"
                        value={options.ditherMode ?? "none"}
                        options={[
                          { value: "none", label: "None" },
                          { value: "bayer", label: "Bayer 4×4" },
                          { value: "floyd", label: "Floyd–Steinberg" },
                        ]}
                        onChange={(v) =>
                          change({
                            ditherMode: v as GifOptions["ditherMode"],
                            dither: v !== "none",
                          })
                        }
                      />
                    </>
                  )}
                  <label className="checkbox-field">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={options.supersample}
                      onChange={(e) =>
                        change({ supersample: e.target.checked })
                      }
                    />
                    Render at 2×, then downscale
                  </label>
                </>
              )}
              <div className="export-estimate">
                <span className="eyebrow">Estimated</span>
                <code>≈ {estimate.toFixed(1)} MB · loops forever</code>
              </div>
              {estimate > 15 && (
                <p className="warning">
                  Large file. Try a smaller size or fewer colors.
                </p>
              )}
              {format === "webm" && (
                <p className="subtle">
                  Recorded in real time. Keep this tab open.
                </p>
              )}
            </fieldset>
          </div>
        </div>
        <div className="export-footer">
          <div className="export-status">
            {busy || error ? (
              <>
                <span>
                  {error
                    ? "Export stopped"
                    : stage === "Quantize"
                      ? "Building palette"
                      : stage === "Encode"
                        ? "Encoding GIF"
                        : "Rendering frames"}{" "}
                  <code>
                    {frame} / {count} · {Math.round(progress * 100)}%
                  </code>
                </span>
                <progress
                  aria-label="Export progress"
                  value={progress}
                  max={1}
                />
                <small>
                  {stage === "Render" ? "●" : "○"} 1 RENDER　
                  {stage === "Quantize" ? "●" : "○"} 2 QUANTIZE　
                  {stage === "Encode" ? "●" : "○"} 3 ENCODE　
                  {progress > 0 && !error
                    ? `~${Math.ceil((elapsed / progress) * (1 - progress))} s left`
                    : ""}
                </small>
              </>
            ) : result ? (
              <>
                <span>Export complete</span>
                <code>
                  {(result.blob.size / 1e6).toFixed(1)} MB · {outW} × {outH} ·{" "}
                  {count} frames
                </code>
              </>
            ) : (
              <small>
                {canceled
                  ? "Export canceled."
                  : "Exports the area inside the finder frame. Editor guides are not included."}
              </small>
            )}
          </div>
          <div className="modal-actions">
            {busy ? (
              <>
                <button className="primary" disabled>
                  Download
                </button>
                <button onClick={() => abort.current?.abort()}>Cancel</button>
              </>
            ) : (
              <>
                <button onClick={onClose}>{result ? "Close" : "Cancel"}</button>
                {result ? (
                  <button
                    className="primary"
                    onClick={() =>
                      downloadBlob(
                        result.blob,
                        `${name || "strata"}.${result.format}`,
                      )
                    }
                  >
                    <Icon name="download" />
                    Download .{result.format}
                  </button>
                ) : (
                  <button className="primary" onClick={run}>
                    {error ? "Retry" : `Export ${format.toUpperCase()}`}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
