import { useRef, useState } from "react";
import { useClock } from "../engine/clock";
import { useEditor } from "../store/editor";
import { cameraMotions } from "../model/project";
import { NumberField, SelectField, Segmented } from "./fields";
import { Icon } from "./Icon";
import { Wave } from "./Wave";
export function Timeline() {
  const phase = useClock((s) => s.phase),
    playing = useClock((s) => s.playing),
    p = useEditor((s) => s.project),
    selected = useEditor((s) => s.selectedId);
  const [height, setHeight] = useState(168),
    expanded = useRef(168),
    ruler = useRef<HTMLDivElement>(null);
  const loop = p.loop,
    count = Math.round(loop.duration * loop.fps);
  const time = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;
  const scrub = (clientX: number) => {
    const r = ruler.current!.getBoundingClientRect();
    const f = Math.max(
      0,
      Math.min(count - 1, Math.round(((clientX - r.left) / r.width) * count)),
    );
    useClock.getState().scrub(f / count);
  };
  const drag = (event: React.PointerEvent, fn: (x: number) => void) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const move = (e: PointerEvent) => fn(e.clientX);
    const end = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", end);
      useEditor.getState().commit();
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", end, { once: true });
  };
  return (
    <footer className="timeline" style={{ height }} aria-label="Timeline">
      <div
        className="timeline-resize"
        onDoubleClick={() => {
          if (height === 40) setHeight(expanded.current);
          else {
            expanded.current = height;
            setHeight(40);
          }
        }}
        onPointerDown={(e) => {
          const y = e.clientY,
            start = height;
          const move = (event: PointerEvent) =>
            setHeight(Math.max(40, Math.min(320, start + y - event.clientY)));
          const end = () => {
            document.removeEventListener("pointermove", move);
            document.removeEventListener("pointerup", end);
          };
          document.addEventListener("pointermove", move);
          document.addEventListener("pointerup", end, { once: true });
        }}
      />
      <div className="timeline-header">
        <button
          aria-label="Go to start"
          onClick={() => useClock.getState().scrub(0)}
        >
          <Icon name="skip-back" />
        </button>
        <button
          className={playing ? "active" : ""}
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => useClock.getState().toggle()}
        >
          <Icon name={playing ? "pause" : "play"} />
        </button>
        <span className="timecode">
          {time(phase * loop.duration)} <small>/ {time(loop.duration)}</small>
        </span>
        <code>
          F {Math.min(count - 1, Math.floor(phase * count))}/{count}
        </code>
        <div className="timeline-settings">
          <NumberField
            label="LOOP"
            unit="s"
            min={1}
            max={10}
            step={0.1}
            value={loop.duration}
            onChange={(duration) =>
              useEditor.getState().edit((p) => {
                p.loop.duration = duration;
              })
            }
          />
          <span className="eyebrow">FPS</span>
          <Segmented
            label="FPS"
            value={String(loop.fps)}
            options={[12, 15, 24, 30].map((n) => ({
              value: String(n),
              label: n,
            }))}
            onChange={(v) =>
              useEditor.getState().edit((p) => {
                p.loop.fps = Number(v);
              })
            }
          />
          <SelectField
            label="Camera"
            value={p.camera.motion}
            options={cameraMotions.map((value) => ({
              value,
              label: value
                .replace(/([A-Z])/g, " $1")
                .replace(/^./, (s) => s.toUpperCase()),
            }))}
            onChange={(v) =>
              useEditor.getState().edit((p) => {
                p.camera.motion = v as typeof p.camera.motion;
              })
            }
          />
        </div>
      </div>
      {height > 40 && (
        <div className="timeline-body">
          <div className="timeline-ruler">
            <span className="lane-label">
              LOOP {loop.duration.toFixed(1)} S · {count} F
            </span>
            <div
              ref={ruler}
              className="ruler-track"
              role="slider"
              aria-label="Time"
              tabIndex={0}
              aria-valuemin={0}
              aria-valuemax={count - 1}
              aria-valuenow={Math.floor(phase * count)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  useClock
                    .getState()
                    .scrub(
                      Math.max(
                        0,
                        Math.min(
                          count - 1,
                          Math.round(phase * count) +
                            (e.key === "ArrowRight" ? 1 : -1),
                        ),
                      ) / count,
                    );
                }
              }}
              onPointerDown={(e) => {
                scrub(e.clientX);
                drag(e, scrub);
              }}
            >
              {Array.from(
                { length: Math.round(loop.duration * 10) + 1 },
                (_, i) => (
                  <i
                    key={i}
                    style={{ left: `${(i / (loop.duration * 10)) * 100}%` }}
                    className={i % 5 === 0 ? "major" : ""}
                  >
                    {i % 5 === 0 ? (i / 10).toFixed(1) : ""}
                  </i>
                ),
              )}
              <button
                className="loop-edge"
                aria-label="Loop duration"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  useEditor.getState().begin();
                  const start = e.clientX,
                    duration = loop.duration;
                  drag(e, (x) =>
                    useEditor.getState().edit((p) => {
                      p.loop.duration = Math.max(
                        1,
                        Math.min(
                          10,
                          Math.round((duration + (x - start) / 100) * 10) / 10,
                        ),
                      );
                    }),
                  );
                }}
              />
            </div>
          </div>
          <div className="timeline-lanes">
            {[
              {
                id: "camera",
                name: "Camera",
                icon: "camera",
                text: p.camera.motion,
              },
              {
                id: "depth",
                name: "Depth",
                icon: "view-explode",
                text: `${p.view.breatheAmplitude ?? p.view.breathe * p.view.depth} px`,
              },
            ].map((l) => (
              <div key={l.id} className="timeline-lane">
                <span className="lane-label">
                  <Icon name={l.icon} />
                  {l.name}
                  <small>{l.text}</small>
                </span>
                <Wave
                  camera={
                    l.id === "camera"
                      ? p.camera.motion
                      : p.view.breatheAmplitude || p.view.breathe
                        ? "float"
                        : "none"
                  }
                />
              </div>
            ))}
            {[...p.layers]
              .reverse()
              .filter((l) => l.motion.preset !== "none")
              .map((l) => (
                <div
                  key={l.id}
                  className={`timeline-lane ${selected === l.id ? "selected" : ""}`}
                >
                  <button
                    className="lane-label"
                    onClick={() => useEditor.getState().select(l.id)}
                  >
                    {l.name}
                    <small>
                      {l.motion.preset} {l.motion.amplitude}
                    </small>
                  </button>
                  <div
                    className="lane-wave"
                    onPointerDown={(e) => {
                      useEditor.getState().select(l.id);
                      useEditor.getState().begin();
                      const x = e.clientX,
                        start = l.motion.phase,
                        width = e.currentTarget.clientWidth;
                      drag(e, (next) =>
                        useEditor.getState().updateLayer(l.id, (v) => {
                          const step = e.shiftKey ? 0.05 : 0.01;
                          v.motion.phase =
                            (((Math.round((start + (next - x) / width) / step) *
                              step) %
                              1) +
                              1) %
                            1;
                        }),
                      );
                    }}
                  >
                    <Wave motion={l.motion} />
                  </div>
                </div>
              ))}
            {!p.layers.some((l) => l.motion.preset !== "none") && (
              <p className="empty-note">
                No motion yet. Choose a motion preset in the Inspector.
              </p>
            )}
          </div>
          <div
            className="playhead"
            style={{ left: `calc(200px + (100% - 208px) * ${phase})` }}
          >
            <i />
          </div>
        </div>
      )}
    </footer>
  );
}
