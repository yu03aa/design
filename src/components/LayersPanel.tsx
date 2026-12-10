import { useEffect, useRef, useState } from "react";
import { useEditor } from "../store/editor";
import { ColorField, SelectField, NumberField } from "./fields";
import { addImage } from "./files";
import { markKinds, objectKinds, type LayerKind } from "../model/project";
import { Icon, kindIcon } from "./Icon";
export function LayersPanel() {
  const p = useEditor((s) => s.project),
    selected = useEditor((s) => s.selectedId),
    selectedIds = useEditor((s) => s.selectedIds),
    hovered = useEditor((s) => s.hoveredId),
    source = useEditor((s) => s.hoverSource),
    storage = useEditor((s) => s.storageMessage);
  const [rename, setRename] = useState<string | null>(null),
    [error, setError] = useState(""),
    [dropTarget, setDropTarget] = useState<string | null>(null),
    [dragging, setDragging] = useState<string | null>(null);
  const renameOriginal = useRef("");
  const addMenu = useRef<HTMLDetailsElement>(null);
  const add = (kind: LayerKind, sub?: string) => {
    if (kind === "image") file.current?.click();
    else {
      const id = useEditor.getState().add(kind);
      if (id && kind === "text")
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLTextAreaElement>(".inspector textarea")
            ?.focus(),
        );
      if (id && sub)
        useEditor.getState().updateLayer(id, (l) => {
          if (l.kind === "shape") l.shape = sub as typeof l.shape;
          if (l.kind === "marks") l.mark = sub as typeof l.mark;
          if (l.kind === "object3d") l.object = sub as typeof l.object;
        });
    }
    if (addMenu.current) addMenu.current.open = false;
  };
  const file = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = () => file.current?.click();
    window.addEventListener("strata:import", handler);
    return () => window.removeEventListener("strata:import", handler);
  }, []);
  useEffect(() => {
    if (hovered && source === "viewport")
      list.current
        ?.querySelector(`[data-layer-id="${CSS.escape(hovered)}"]`)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [hovered, source]);
  return (
    <aside className="layers-panel panel">
      <div className="panel-heading">
        <h2>
          Layers <small>{String(p.layers.length).padStart(2, "0")}</small>
        </h2>
        <details className="add-menu" ref={addMenu}>
          <summary aria-label="Add layer">
            <Icon name="plus" />
          </summary>
          <div className="menu" role="menu">
            <button role="menuitem" onClick={() => add("text")}>
              <Icon name="text" />
              Text
            </button>
            <details>
              <summary>
                Shape <Icon name="chevron-right" />
              </summary>
              <div className="submenu">
                {["rectangle", "ellipse", "line", "polygon", "star"].map(
                  (k) => (
                    <button
                      key={k}
                      role="menuitem"
                      onClick={() => add("shape", k)}
                    >
                      {k.replace(/^./, (c) => c.toUpperCase())}
                    </button>
                  ),
                )}
              </div>
            </details>
            <button role="menuitem" onClick={() => add("image")}>
              <Icon name="image" />
              Image…
            </button>
            <details>
              <summary>
                Marks <Icon name="chevron-right" />
              </summary>
              <div className="submenu">
                {markKinds.map((k) => (
                  <button
                    key={k}
                    role="menuitem"
                    onClick={() => add("marks", k)}
                  >
                    {k
                      .replace(/([A-Z])/g, " $1")
                      .replace(/^./, (c) => c.toUpperCase())}
                  </button>
                ))}
              </div>
            </details>
            <details>
              <summary>
                3D Object <Icon name="chevron-right" />
              </summary>
              <div className="submenu">
                {objectKinds.map((k) => (
                  <button
                    key={k}
                    role="menuitem"
                    onClick={() => add("object3d", k)}
                  >
                    {k.replace(/^./, (c) => c.toUpperCase())}
                  </button>
                ))}
              </div>
            </details>
            <button role="menuitem" onClick={() => add("type3d")}>
              <Icon name="type3d" />
              3D Type
            </button>
          </div>
        </details>
      </div>
      <div className="layer-tools">
        <button
          onClick={() => useEditor.getState().duplicate()}
          disabled={!selected}
        >
          Duplicate ⌘D
        </button>
        <button
          onClick={() => useEditor.getState().remove()}
          disabled={!selected}
        >
          Delete ⌫
        </button>
      </div>
      <div
        className="layer-list"
        ref={list}
        role="listbox"
        aria-label="Layers"
        aria-multiselectable="true"
      >
        {[...p.layers].reverse().map((l, row) => (
          <div
            key={l.id}
            data-layer-id={l.id}
            role="option"
            aria-selected={selectedIds.includes(l.id)}
            onMouseEnter={() => useEditor.getState().hover(l.id, "panel")}
            onMouseLeave={() => useEditor.getState().hover(null, "panel")}
            className={`layer-row ${selectedIds.includes(l.id) && selected !== l.id ? "multi" : ""} ${l.locked ? "locked" : ""} ${dragging === l.id ? "dragging" : ""} ${dropTarget === l.id ? "drop-target" : ""} ${hovered === l.id ? "hovered" : ""} ${selected === l.id ? "selected" : ""} ${!l.visible ? "muted" : ""}`}
            draggable={!l.locked}
            onDragStart={(e) => {
              setDragging(l.id);
              e.dataTransfer.setData("application/strata-layer", l.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragEnd={() => {
              setDragging(null);
              setDropTarget(null);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (l.kind !== "background") setDropTarget(l.id);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDropTarget(null);
              setDragging(null);
              const id = e.dataTransfer.getData("application/strata-layer");
              if (id) useEditor.getState().move(id, p.layers.length - 1 - row);
            }}
          >
            <div
              role="button"
              tabIndex={0}
              className="layer-main"
              onKeyDown={(e) => {
                if (e.key === "F2" && !l.locked) {
                  renameOriginal.current = l.name;
                  setRename(l.id);
                }
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  useEditor.getState().select(l.id);
                }
              }}
              onClick={(e) =>
                useEditor
                  .getState()
                  .select(l.id, e.shiftKey || e.metaKey || e.ctrlKey)
              }
              title={l.locked ? "Locked" : l.name}
            >
              <span className={`layer-thumb kind-${l.kind}`}>
                <Icon name={kindIcon[l.kind]} />
              </span>
              <span className="layer-info">
                {rename === l.id ? (
                  <input
                    autoFocus
                    aria-label="Layer name"
                    value={l.name}
                    onFocus={() => useEditor.getState().begin()}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      useEditor.getState().updateLayer(l.id, (v) => {
                        v.name = e.target.value;
                      })
                    }
                    onBlur={() => {
                      if (!l.name.trim())
                        useEditor.getState().updateLayer(l.id, (v) => {
                          v.name = renameOriginal.current;
                        });
                      setRename(null);
                      useEditor.getState().commit();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.stopPropagation();
                        useEditor.getState().rollback();
                        setRename(null);
                      }
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                  />
                ) : (
                  <span
                    onDoubleClick={() => {
                      if (!l.locked) {
                        renameOriginal.current = l.name;
                        setRename(l.id);
                      }
                    }}
                  >
                    {l.name}
                  </span>
                )}
                <small>
                  {l.kind}{" "}
                  {"width" in l
                    ? ` / ${Math.round(l.width)} × ${Math.round(l.height)}`
                    : ""}
                </small>
              </span>
            </div>
            <button
              className="icon-button"
              aria-label={`${l.visible ? "Hide" : "Show"} ${l.name}`}
              title="Visibility (H)"
              disabled={l.kind === "background"}
              onClick={() => useEditor.getState().toggleVisible(l.id)}
            >
              <Icon name={l.visible ? "eye" : "eye-off"} />
            </button>
            <button
              className="icon-button"
              aria-label={`Toggle lock ${l.name}`}
              title="Lock (L)"
              disabled={l.kind === "background"}
              onClick={() => useEditor.getState().toggleLock(l.id)}
            >
              <Icon name={l.locked ? "lock" : "unlock"} />
            </button>
          </div>
        ))}
        {p.layers.length === 1 && (
          <div className="empty-note">
            <Icon name="plus" />
            <h2>No layers yet</h2>
            <p>Add one with +, or drop an image.</p>
          </div>
        )}
      </div>
      <div className="canvas-settings">
        <h3>Canvas</h3>
        <SelectField
          label="Ratio"
          value={p.canvas.aspect}
          options={["4:5", "1:1", "9:16", "16:9", "3:4"]}
          onChange={(aspect) =>
            useEditor.getState().edit((p) => {
              const [w, h] = aspect.split(":").map(Number);
              p.canvas.width = aspect === "16:9" ? 1920 : 1080;
              p.canvas.aspect = aspect as typeof p.canvas.aspect;
              p.canvas.height = Math.round((p.canvas.width * h) / w);
            })
          }
        />
        <ColorField
          label="Color"
          value={p.canvas.color}
          onChange={(color) =>
            useEditor.getState().edit((p) => {
              p.canvas.color = color;
            })
          }
        />
        <SelectField
          label="Light"
          value={p.canvas.environment}
          options={["studio", "sunset", "night"]}
          onChange={(v) =>
            useEditor.getState().edit((p) => {
              p.canvas.environment = v as typeof p.canvas.environment;
            })
          }
        />
        <NumberField
          label="Intensity"
          value={p.canvas.intensity ?? 1}
          min={0}
          max={2}
          step={0.1}
          onChange={(intensity) =>
            useEditor.getState().edit((p) => {
              p.canvas.intensity = intensity;
            })
          }
        />
        <p className="save-status">{storage || "Saved locally"}</p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
      <input
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        ref={file}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f)
            try {
              await addImage(f);
              setError("");
            } catch (err) {
              setError(String(err));
            }
          e.target.value = "";
        }}
      />
    </aside>
  );
}
