import { useRef, useState } from "react";
import { parseProject, serializeProject } from "../model/project";
import { downloadBlob } from "../export/render";
import { useEditor } from "../store/editor";
export function TopBar({
  onExport,
  onTemplates,
  onHelp,
}: {
  onExport: () => void;
  onTemplates: () => void;
  onHelp: () => void;
}) {
  const project = useEditor((s) => s.project),
    past = useEditor((s) => s.past),
    future = useEditor((s) => s.future);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-symbol">▥</span> STRATA{" "}
        <small>MOTION STUDIO</small>
      </div>
      <span className="top-divider" />
      <input
        className="project-name"
        aria-label="プロジェクト名"
        value={project.name}
        onFocus={() => useEditor.getState().begin()}
        onBlur={() => useEditor.getState().commit()}
        onChange={(e) =>
          useEditor.getState().edit((p) => {
            p.name = e.target.value;
          })
        }
      />
      <div className="top-actions">
        <button
          title="元に戻す ⌘Z"
          disabled={!past.length}
          onClick={() => useEditor.getState().undo()}
        >
          ↶
        </button>
        <button
          title="やり直す ⇧⌘Z"
          disabled={!future.length}
          onClick={() => useEditor.getState().redo()}
        >
          ↷
        </button>
        <button onClick={onTemplates}>Templates</button>
        <button
          onClick={() =>
            downloadBlob(
              new Blob([serializeProject(project)], {
                type: "application/json",
              }),
              `${project.name}.strata.json`,
            )
          }
        >
          Save JSON
        </button>
        <button onClick={() => input.current?.click()}>Open</button>
        <button title="ショートカット ?" onClick={onHelp}>
          ?
        </button>
        <button className="primary" onClick={onExport}>
          Export ↗
        </button>
      </div>
      <input
        hidden
        ref={input}
        type="file"
        accept=".json,application/json"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            useEditor.getState().load(parseProject(await file.text()));
            setError("");
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
          }
          e.target.value = "";
        }}
      />
      {error && (
        <div className="toast" role="alert" onClick={() => setError("")}>
          {error} ×
        </div>
      )}
    </header>
  );
}
