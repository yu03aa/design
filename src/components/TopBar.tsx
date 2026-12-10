import { useRef, useState } from "react";
import { parseProject, serializeProject } from "../model/project";
import { downloadBlob } from "../export/render";
import { useEditor } from "../store/editor";
import { Icon } from "./Icon";
export function TopBar({
  onExport,
  onTemplates,
  onHelp,
}: {
  onExport: () => void;
  onTemplates: () => void;
  onHelp: () => void;
}) {
  const p = useEditor((s) => s.project),
    past = useEditor((s) => s.past),
    future = useEditor((s) => s.future),
    storage = useEditor((s) => s.storageMessage);
  const input = useRef<HTMLInputElement>(null),
    menu = useRef<HTMLDetailsElement>(null),
    [error, setError] = useState("");
  const save = () =>
    downloadBlob(
      new Blob([serializeProject(p)], { type: "application/json" }),
      `${p.name}.strata.json`,
    );
  return (
    <header className="topbar">
      <div className="brand">
        <Icon name="view-explode" />
        STRATA
      </div>
      <span className="top-divider" />
      <details className="file-menu" ref={menu}>
        <summary>
          File
          <Icon name="chevron-down" />
        </summary>
        <div className="menu" role="menu">
          {[
            ["New project…", onTemplates, "⌘N"],
            ["Open project…", () => input.current?.click(), "⌘O"],
            ["Save project", save, "⌘S"],
            ["Templates…", onTemplates, ""],
            [
              "Import image…",
              () => window.dispatchEvent(new Event("strata:import")),
              "⌘I",
            ],
            ["Export…", onExport, "⌘E"],
            ["Keyboard shortcuts", onHelp, "?"],
          ].map(([label, action, key]) => (
            <button
              role="menuitem"
              key={String(label)}
              onClick={() => {
                (action as () => void)();
                if (menu.current) menu.current.open = false;
              }}
            >
              {String(label)}
              <kbd>{String(key)}</kbd>
            </button>
          ))}
        </div>
      </details>
      <div className="project-title">
        <input
          className="project-name"
          aria-label="Project name"
          value={p.name}
          onFocus={() => useEditor.getState().begin()}
          onBlur={() => useEditor.getState().commit()}
          onChange={(e) =>
            useEditor.getState().edit((p) => {
              p.name = e.target.value;
            })
          }
        />
        <small>{storage || "Saved"}</small>
      </div>
      <div className="top-actions">
        <button
          aria-label="Undo"
          title="Undo (⌘Z)"
          disabled={!past.length}
          onClick={() => useEditor.getState().undo()}
        >
          <Icon name="undo" />
        </button>
        <button
          aria-label="Redo"
          title="Redo (⇧⌘Z)"
          disabled={!future.length}
          onClick={() => useEditor.getState().redo()}
        >
          <Icon name="redo" />
        </button>
        <span className="top-divider" />
        <button className="primary export-button" onClick={onExport}>
          <Icon name="export" />
          Export
        </button>
      </div>
      <input
        hidden
        ref={input}
        id="open-project"
        type="file"
        accept=".json,application/json"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f)
            try {
              useEditor.getState().load(parseProject(await f.text()));
              setError("");
            } catch (err) {
              setError(String(err));
            }
          e.target.value = "";
        }}
      />
      {error && (
        <button className="toast" role="alert" onClick={() => setError("")}>
          {error}
          <Icon name="close" />
        </button>
      )}
    </header>
  );
}
