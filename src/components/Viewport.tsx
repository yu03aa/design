import * as THREE from "three";
import { sceneBridge } from "../scene/bridge";
import { Icon } from "./Icon";
import { Segmented } from "./fields";
import { viewportNumber } from "../styles/tokens";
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
        Could not display the scene.
        <br />
        {this.state.error}
        <br />
        Reload to try again.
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
          max={viewportNumber("depth.max")}
          disabled={view.mode === "2d"}
          title={view.mode === "2d" ? "Disabled in 2D view" : "Layer spacing"}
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
      <Segmented
        label="View"
        value={view.mode}
        options={(["2d", "explode", "orbit"] as const).map((mode) => ({
          value: mode,
          label: (
            <>
              <Icon name={`view-${mode}`} />
              {mode === "2d" ? "2D" : mode === "explode" ? "Explode" : "Orbit"}
            </>
          ),
        }))}
        onChange={(mode) =>
          useEditor.getState().edit((p) => {
            p.view.mode = mode as typeof p.view.mode;
          })
        }
      />
    </div>
  );
}
export function Viewport() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 600 }),
    [error, setError] = useState(""),
    [drop, setDrop] = useState(false),
    [added, setAdded] = useState("");
  const loadingImage = useEditor((s) => s.loadingImage);
  const canvas = useEditor((s) => s.project.canvas),
    mode = useEditor((s) => s.transformMode),
    snap = useEditor((s) => s.snap),
    view = useEditor((s) => s.project.view.mode),
    grid = useEditor((s) => s.grid),
    zoom = useEditor((s) => s.zoom),
    empty = useEditor((s) => s.project.layers.length === 1),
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
              ? "default"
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
            setAdded(`Added ${f.name}`);
            setTimeout(() => setAdded(""), 4000);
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
              WebGL is required. Open this project in Chrome.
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
        <span className="finder-label">
          {canvas.width} × {canvas.height}
        </span>
        <span className="finder-dimensions">{canvas.aspect}</span>
        <span className={`depth-feedback ${depthPreview ? "visible" : ""}`}>
          {depth} px
        </span>
        <svg
          className="finder-ticks"
          width={finder.width + 32}
          height={finder.height + 32}
          style={{ left: -16, top: -16 }}
          aria-hidden="true"
        >
          {Array.from(
            { length: Math.floor(canvas.width / 100) + 1 },
            (_, i) => (
              <path
                key={`x${i}`}
                d={`M${16 + ((i * 100) / canvas.width) * finder.width} ${10 - (i % 5 ? 4 : 8)}v${i % 5 ? 4 : 8}`}
              />
            ),
          )}
          {Array.from(
            { length: Math.floor(canvas.height / 100) + 1 },
            (_, i) => (
              <path
                key={`y${i}`}
                d={`M${10 - (i % 5 ? 4 : 8)} ${16 + ((i * 100) / canvas.height) * finder.height}h${i % 5 ? 4 : 8}`}
              />
            ),
          )}
        </svg>
        {empty && (
          <span className="canvas-empty">
            <Icon name="plus" />
            Add a layer to begin
          </span>
        )}
        <i className="finder-registration registration-right" />
        <i className="finder-registration registration-bottom" />
        <i className="finder-corner top-left" />
        <i className="finder-corner bottom-right" />
        <i className="finder-corner top-right" />
        <i className="finder-corner bottom-left" />
      </div>
      <div className="transform-tools">
        {(["translate", "rotate", "scale"] as const).map((m, i) => (
          <button
            key={m}
            title={`${m} (${["W", "E", "R"][i]})`}
            aria-label={m}
            className={mode === m ? "active" : ""}
            onClick={() => useEditor.getState().setMode(m)}
          >
            <Icon name={["move", "rotate", "scale"][i]} />
          </button>
        ))}
        <button
          className={snap ? "active" : ""}
          onClick={() => useEditor.getState().toggleSnap()}
          title="10px / 15° snap"
        >
          <Icon name="snap" />
        </button>
        <button
          aria-label="Toggle grid"
          title="Grid (⇧G)"
          className={grid ? "active" : ""}
          onClick={() => useEditor.setState({ grid: !grid })}
        >
          <Icon name="grid" />
        </button>
      </div>
      <button
        className="viewport-help"
        aria-label="Keyboard shortcuts"
        onClick={() =>
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "?" }))
        }
      >
        <Icon name="help" />
      </button>
      <ViewControl />
      <label className="zoom-chip">
        <select
          aria-label="Zoom"
          value={zoom ?? "fit"}
          onChange={(e) =>
            useEditor.setState({
              zoom: e.target.value === "fit" ? null : Number(e.target.value),
            })
          }
        >
          <option value="fit">
            {Math.round((finder.height / canvas.height) * 100)}% · Fit
          </option>
          {[12.5, 25, 50, 100, 200, 400].map((n) => (
            <option key={n} value={n}>
              {n}%
            </option>
          ))}
        </select>
      </label>
      <AxisTriad />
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
      {loadingImage && (
        <div className="loading-chip" role="status">
          Loading image…
        </div>
      )}
      {added && (
        <div className="toast" role="status">
          {added}
        </div>
      )}
      {error && (
        <button className="toast" onClick={() => setError("")}>
          {error} ×
        </button>
      )}
    </main>
  );
}

function AxisTriad() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      const camera = sceneBridge.current?.camera;
      if (camera && ref.current) {
        const q = camera.quaternion.clone().invert();
        [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ].forEach((a, i) => {
          const v = new THREE.Vector3(...a).applyQuaternion(q),
            line = ref.current!.querySelectorAll("line")[i],
            text = ref.current!.querySelectorAll("text")[i];
          line.setAttribute("x2", String(44 + v.x * 20));
          line.setAttribute("y2", String(44 - v.y * 20));
          text.setAttribute(
            "x",
            String(44 + v.x * 30 + (i === 2 && Math.abs(v.z) > 0.99 ? 12 : 0)),
          );
          text.setAttribute(
            "y",
            String(44 - v.y * 30 + (i === 2 && Math.abs(v.z) > 0.99 ? 14 : 3)),
          );
        });
      }
      frame = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <svg
      ref={ref}
      className="axis-triad"
      width="88"
      height="88"
      aria-label="Camera axes"
    >
      {["X", "Y", "Z"].map((a) => (
        <g key={a} className={`axis-${a.toLowerCase()}`}>
          <line x1="44" y1="44" x2="44" y2="44" />
          <text>{a}</text>
        </g>
      ))}
      <circle cx="44" cy="44" r="2.5" />
    </svg>
  );
}
