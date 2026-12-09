import { useClock } from "../engine/clock";
import { useEditor } from "../store/editor";
import { NumberField, SelectField } from "./fields";
export function Timeline() {
  const phase = useClock((s) => s.phase),
    playing = useClock((s) => s.playing),
    loop = useEditor((s) => s.project.loop);
  return (
    <footer
      className={`timeline ${playing && phase < 0.05 ? "loop-pulse" : ""}`}
    >
      <button
        className={`play-button ${playing ? "active" : ""}`}
        aria-label={playing ? "停止" : "再生"}
        title={playing ? "Pause (Space)" : "Play (Space)"}
        onClick={() => useClock.getState().toggle()}
      >
        {playing ? <span className="pause-label">Pause</span> : "▶"}
      </button>
      <div className="timecode">
        <strong>{(phase * loop.duration).toFixed(2)}s</strong>
        <small>/ {loop.duration.toFixed(2)}s</small>
      </div>
      <div className="scrubber">
        <div className="timeline-ticks">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i}>{((i * loop.duration) / 6).toFixed(1)}</span>
          ))}
        </div>
        <input
          aria-label="タイムライン"
          type="range"
          min="0"
          max="0.99999"
          step="0.0001"
          value={phase}
          onChange={(e) => useClock.getState().scrub(e.target.valueAsNumber)}
        />
      </div>
      <NumberField
        label="Duration"
        value={loop.duration}
        min={1}
        max={10}
        step={0.5}
        onChange={(n) =>
          useEditor.getState().edit((p) => {
            p.loop.duration = n;
          })
        }
      />
      <SelectField
        label="FPS"
        value={loop.fps}
        options={["12", "15", "24", "30", "60"]}
        onChange={(v) =>
          useEditor.getState().edit((p) => {
            p.loop.fps = Number(v);
          })
        }
      />
      <span className="loop-badge">↻ LOOP</span>
    </footer>
  );
}
