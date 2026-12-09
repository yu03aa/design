import { autoplayTemplate } from "../engine/transitions";
import { useEffect, useState } from "react";
import { useEditor, startAutosave } from "../store/editor";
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
  ["W / E / R", "移動 / 回転 / 拡縮"],
  ["Delete / Backspace", "レイヤー削除"],
  ["⌘ / Ctrl + D", "複製"],
  ["⌘ / Ctrl + Z", "元に戻す"],
  ["⇧⌘ / Ctrl + Shift + Z", "やり直す"],
  ["Space", "再生 / 停止"],
  ["1 / 2 / 3", "2D / Explode / Orbit"],
  ["H / L", "表示切替 / ロック"],
  ["[ / ]", "背面 / 前面へ"],
  ["Esc", "選択解除"],
  ["?", "この一覧を表示"],
];
export function AppShell() {
  const [dialog, setDialog] = useState<"export" | "templates" | "help" | null>(
    null,
  );
  useEffect(startAutosave, []);
  useEffect(() => {
    if (autoplayTemplate()) useClock.getState().play();
  }, []);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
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
      if (command || e.altKey) return;
      switch (key) {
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
        <Viewport />
        <Inspector />
      </div>
      <Timeline />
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
