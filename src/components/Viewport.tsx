import { Canvas } from "@react-three/fiber";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Scene } from "../scene/Scene";
import { getFinderRect } from "../scene/finder";
import { useEditor } from "../store/editor";
import { RangeField } from "./fields";
import { addImage } from "./files";
class SceneBoundary extends Component<
  { children: ReactNode },
  { error: string }
> {
  state = { error: "" };
  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }
  render() {
    return this.state.error ? (
      <div className="scene-error" role="alert">
        シーンを表示できません。
        <br />
        {this.state.error}
        <br />
        再読み込みしてください。
      </div>
    ) : (
      this.props.children
    );
  }
}
export function ViewControl() {
  const view = useEditor((s) => s.project.view);
  return (
    <div className="view-control">
      <RangeField
        label="Depth"
        value={view.depth}
        max={150}
        unit=" px"
        onChange={(n) =>
          useEditor.getState().edit((p) => {
            p.view.depth = n;
          })
        }
      />
      <div className="segmented">
        {(["2d", "explode", "orbit"] as const).map((mode, i) => (
          <button
            key={mode}
            className={view.mode === mode ? "active" : ""}
            onClick={() =>
              useEditor.getState().edit((p) => {
                p.view.mode = mode;
              })
            }
          >
            {mode === "2d"
              ? "2D View"
              : mode === "explode"
                ? "Explode"
                : "Orbit"}{" "}
            <kbd>{i + 1}</kbd>
          </button>
        ))}
      </div>
    </div>
  );
}
export function Viewport() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 600 }),
    [error, setError] = useState(""),
    [drop, setDrop] = useState(false);
  const canvas = useEditor((s) => s.project.canvas),
    mode = useEditor((s) => s.transformMode),
    snap = useEditor((s) => s.snap),
    view = useEditor((s) => s.project.view.mode);
  const finder = getFinderRect(
    size.width,
    size.height,
    canvas.width / canvas.height,
  );
  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      setSize({ width: r.width, height: r.height });
    });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <main
      className={`viewport ${drop ? "dropping" : ""}`}
      ref={ref}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDrop(true);
        }
      }}
      onDragLeave={() => setDrop(false)}
      onDrop={async (e) => {
        e.preventDefault();
        setDrop(false);
        for (const f of [...e.dataTransfer.files])
          try {
            await addImage(f);
            setError("");
          } catch (err) {
            setError(String(err));
          }
      }}
    >
      <SceneBoundary>
        <Canvas
          camera={{ fov: 20, near: 0.05, far: 500, position: [0, 0, 40] }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: false }}
          onPointerMissed={() => {
            useEditor.getState().select(null);
          }}
          fallback={
            <div className="scene-error">
              WebGLを利用できません。Chromeで開いてください。
            </div>
          }
        >
          <Scene />
        </Canvas>
      </SceneBoundary>
      <div className="viewport-meta">
        <span>WORKSPACE / {view.toUpperCase()}</span>
        <span>
          {canvas.width} × {canvas.height} px
        </span>
      </div>
      <div
        aria-hidden
        className="finder"
        style={{
          left: finder.x,
          top: finder.y,
          width: finder.width,
          height: finder.height,
        }}
      >
        <span className="finder-label">EXPORT FRAME / {canvas.aspect}</span>
        <i className="finder-corner top-left" />
        <i className="finder-corner bottom-right" />
      </div>
      <div className="transform-tools">
        {(["translate", "rotate", "scale"] as const).map((m, i) => (
          <button
            key={m}
            title={m}
            className={mode === m ? "active" : ""}
            onClick={() => useEditor.getState().setMode(m)}
          >
            {["↔", "↻", "⤢"][i]} <kbd>{["W", "E", "R"][i]}</kbd>
          </button>
        ))}
        <button
          className={snap ? "active" : ""}
          onClick={() => useEditor.getState().toggleSnap()}
          title="10px / 15° snap"
        >
          ⌗ Snap
        </button>
      </div>
      <ViewControl />
      <div className="viewport-hint">
        {view === "orbit"
          ? "ドラッグで回転 · 右ドラッグで移動 · スクロールでズーム"
          : "クリックで選択 · W / E / R で変形"}{" "}
        · 画像をドロップして追加
      </div>
      {drop && <div className="drop-indicator">Drop image to add layer</div>}
      {error && (
        <button className="toast" onClick={() => setError("")}>
          {error} ×
        </button>
      )}
    </main>
  );
}
