import { serializeProject } from "../model/project";
import { downloadBlob } from "../export/render";
import { autoplayTemplate } from "../engine/transitions";
import { useEffect, useState } from "react";
import { useEditor, startAutosave, STORAGE_KEY } from "../store/editor";
import { useClock } from "../engine/clock";
import { TopBar } from "./TopBar";
import { LayersPanel } from "./LayersPanel";
import { Viewport } from "./Viewport";
import { Inspector } from "./Inspector";
import { Timeline } from "./Timeline";
import { ExportDialog } from "./ExportDialog";
import { TemplatePicker } from "./TemplatePicker";
import { Modal } from "./fields";
const shortcuts = [
  ["W / E / R", "Move / Rotate / Scale"],
  ["Delete / Backspace", "Delete layer"],
  ["⌘ / Ctrl + D", "Duplicate"],
  ["⌘ / Ctrl + Z", "Undo"],
  ["⇧⌘ / Ctrl + Shift + Z", "Redo"],
  ["Space", "Play / Pause"],
  ["1 / 2 / 3", "2D / Explode / Orbit"],
  ["H / L", "Visibility / Lock"],
  ["[ / ]", "Move back / forward"],
  ["Esc", "Deselect"],
  ["?", "Show shortcuts"],
];
export function AppShell() {
  const [dialog, setDialog] = useState<"export" | "templates" | "help" | null>(
    (() => {
      try {
        return localStorage.getItem(STORAGE_KEY) ? null : "templates";
      } catch {
        return "templates";
      }
    })(),
  );
  useEffect(startAutosave, []);
  useEffect(() => {
    if (autoplayTemplate()) useClock.getState().play();
  }, []);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (dialog === "help" && e.key === "?") {
        setDialog(null);
        return;
      }
      if (
        dialog ||
        target.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
        useEditor.getState().exporting
      )
        return;
      const s = useEditor.getState(),
        key = e.key.toLowerCase(),
        command = e.metaKey || e.ctrlKey;
      if (command && key === "z") {
        e.preventDefault();
        e.shiftKey ? s.redo() : s.undo();
        return;
      }
      if (command && key === "d") {
        e.preventDefault();
        s.duplicate();
        return;
      }
      if (command) {
        if (["s", "o", "e", "n", "i"].includes(key)) e.preventDefault();
        if (key === "s")
          downloadBlob(
            new Blob([serializeProject(s.project)], {
              type: "application/json",
            }),
            `${s.project.name}.strata.json`,
          );
        if (key === "o") document.getElementById("open-project")?.click();
        if (key === "e") setDialog("export");
        if (key === "n") setDialog("templates");
        if (key === "i") window.dispatchEvent(new Event("strata:import"));
        return;
      }
      if (key.startsWith("arrow") && s.selectedId) {
        e.preventDefault();
        s.updateLayer(s.selectedId, (l) => {
          const axis = e.altKey
            ? 2
            : ["arrowup", "arrowdown"].includes(key)
              ? 1
              : 0;
          l.transform.position[axis] +=
            (["arrowup", "arrowright"].includes(key) ? 1 : -1) *
            (e.shiftKey ? 10 : 1);
        });
        return;
      }
      if (e.altKey) return;
      switch (key) {
        case "g":
          if (e.shiftKey) useEditor.setState({ grid: !s.grid });
          else s.toggleSnap();
          break;
        case "0":
          useEditor.setState({ zoom: null });
          break;
        case "home":
          useClock.getState().scrub(0);
          break;
        case ",":
        case ".":
          useClock
            .getState()
            .scrub(
              Math.max(
                0,
                Math.min(
                  1 - 1 / (s.project.loop.duration * s.project.loop.fps),
                  useClock.getState().phase +
                    (key === "." ? 1 : -1) /
                      (s.project.loop.duration * s.project.loop.fps),
                ),
              ),
            );
          break;
        case "w":
          s.setMode("translate");
          break;
        case "e":
          s.setMode("rotate");
          break;
        case "r":
          s.setMode("scale");
          break;
        case "backspace":
        case "delete":
          e.preventDefault();
          s.remove();
          break;
        case " ":
          e.preventDefault();
          useClock.getState().toggle();
          break;
        case "1":
        case "2":
        case "3":
          s.edit((p) => {
            p.view.mode =
              key === "1" ? "2d" : key === "2" ? "explode" : "orbit";
          });
          break;
        case "h":
          if (s.selectedId) s.toggleVisible(s.selectedId);
          break;
        case "l":
          if (s.selectedId) s.toggleLock(s.selectedId);
          break;
        case "[":
        case "]":
          if (s.selectedId)
            s.move(
              s.selectedId,
              s.project.layers.findIndex((l) => l.id === s.selectedId) +
                (key === "[" ? -1 : 1),
            );
          break;
        case "escape":
          s.select(null);
          break;
        case "?":
          setDialog("help");
          break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [dialog]);
  return (
    <div className="app-shell">
      <TopBar
        onExport={() => setDialog("export")}
        onTemplates={() => setDialog("templates")}
        onHelp={() => setDialog("help")}
      />
      <div className="workspace">
        <LayersPanel />
        <div className="center-workspace">
          <Viewport />
          <Timeline />
        </div>
        <Inspector />
      </div>
      {dialog === "export" && <ExportDialog onClose={() => setDialog(null)} />}
      {dialog === "templates" && (
        <TemplatePicker onClose={() => setDialog(null)} />
      )}
      {dialog === "help" && (
        <Modal title="Keyboard shortcuts" onClose={() => setDialog(null)}>
          <dl className="shortcut-list">
            {shortcuts.map(([key, label]) => (
              <div key={key}>
                <dt>
                  <kbd>{key}</kbd>
                </dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </Modal>
      )}
    </div>
  );
}
