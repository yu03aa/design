import { Canvas } from "@react-three/fiber";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Scene } from "../scene/Scene";
import { getFinderRect } from "../scene/finder";
import { useEditor } from "../store/editor";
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
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const draggingDepth = useRef(false);
  const feedback = () => {
    clearTimeout(timer.current);
    useEditor.setState({ depthPreview: true });
    if (!draggingDepth.current)
      timer.current = setTimeout(
        () => useEditor.setState({ depthPreview: false }),
        600,
      );
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="view-control">
      <label className="depth-control">
        <span>Depth</span>
        <input
          aria-label="Depth"
          type="range"
          min={0}
          max={200}
          step={1}
          value={view.depth}
          onPointerDown={() => {
            draggingDepth.current = true;
            feedback();
            useEditor.getState().begin();
          }}
          onPointerUp={() => {
            draggingDepth.current = false;
            feedback();
            useEditor.getState().commit();
          }}
          onPointerCancel={() => {
            draggingDepth.current = false;
            feedback();
            useEditor.getState().commit();
          }}
          onFocus={() => useEditor.getState().begin()}
          onBlur={() => useEditor.getState().commit()}
          onChange={(e) => {
            useEditor.getState().edit((p) => {
              p.view.depth = e.target.valueAsNumber;
            });
            feedback();
          }}
        />
        <output>{view.depth} px</output>
      </label>
      <div className="segmented" data-view={view.mode}>
        {(["2d", "explode", "orbit"] as const).map((mode, i) => (
          <button
            key={mode}
            className={view.mode === mode ? "active" : ""}
            title={`${mode} (${i + 1})`}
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
                : "Orbit"}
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
    view = useEditor((s) => s.project.view.mode),
    depth = useEditor((s) => s.project.view.depth),
    depthPreview = useEditor((s) => s.depthPreview),
    hovered = useEditor((s) =>
      s.project.layers.find((l) => l.id === s.hoveredId),
    ),
    hoverPoint = useEditor((s) => s.hoverPoint),
    hoverSource = useEditor((s) => s.hoverSource);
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
      className={`viewport view-${view} ${drop ? "dropping" : ""}`}
      style={{
        cursor:
          hovered && hoverSource === "viewport"
            ? hovered.locked
              ? "not-allowed"
              : "pointer"
            : "default",
      }}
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
      <div className="viewport-meta">WORKSPACE / {view.toUpperCase()}</div>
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
        <span className="finder-dimensions">
          {canvas.width} × {canvas.height} px
        </span>
        <span className={`depth-feedback ${depthPreview ? "visible" : ""}`}>
          {depth} px
        </span>
        <i className="finder-corner top-left" />
        <i className="finder-corner bottom-right" />
        <i className="finder-corner top-right" />
        <i className="finder-corner bottom-left" />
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
      {hovered && hoverSource === "viewport" && (
        <span
          className="hover-tag"
          style={{ left: hoverPoint[0] + 12, top: hoverPoint[1] + 12 }}
        >
          {hovered.name}
          {hovered.locked ? " · LOCKED" : ""}
        </span>
      )}
      {drop && <div className="drop-indicator">Drop image to add layer</div>}
      {error && (
        <button className="toast" onClick={() => setError("")}>
          {error} ×
        </button>
      )}
    </main>
  );
}
