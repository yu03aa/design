import { useEffect, useRef, useState } from "react";
import { useEditor } from "../store/editor";
import { ColorField, SelectField } from "./fields";
import { addImage } from "./files";
import type { LayerKind } from "../model/project";
const symbols: Record<LayerKind, string> = {
  background: "▧",
  text: "T",
  shape: "◩",
  image: "▧",
  marks: "⌗",
  object3d: "◉",
  type3d: "Aa",
};
export function LayersPanel() {
  const p = useEditor((s) => s.project),
    selected = useEditor((s) => s.selectedId),
    hovered = useEditor((s) => s.hoveredId),
    source = useEditor((s) => s.hoverSource),
    storage = useEditor((s) => s.storageMessage);
  const [rename, setRename] = useState<string | null>(null),
    [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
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
        <select
          aria-label="レイヤーを追加"
          value=""
          onChange={(e) => {
            const kind = e.target.value as LayerKind;
            if (kind === "image") file.current?.click();
            else useEditor.getState().add(kind);
          }}
        >
          <option value="" disabled>
            ＋ Add
          </option>
          {(
            ["text", "shape", "image", "marks", "object3d", "type3d"] as const
          ).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>
      <div className="layer-tools">
        <button
          onClick={() => useEditor.getState().duplicate()}
          disabled={!selected}
        >
          複製 ⌘D
        </button>
        <button
          onClick={() => useEditor.getState().remove()}
          disabled={!selected}
        >
          削除 ⌫
        </button>
      </div>
      <div className="layer-list" ref={list}>
        {[...p.layers].reverse().map((l, row) => (
          <div
            key={l.id}
            data-layer-id={l.id}
            onMouseEnter={() => useEditor.getState().hover(l.id, "panel")}
            onMouseLeave={() => useEditor.getState().hover(null, "panel")}
            className={`layer-row ${hovered === l.id ? "hovered" : ""} ${selected === l.id ? "selected" : ""} ${!l.visible ? "muted" : ""}`}
            draggable={!l.locked}
            onDragStart={(e) => {
              e.dataTransfer.setData("application/strata-layer", l.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("application/strata-layer");
              if (id) useEditor.getState().move(id, p.layers.length - 1 - row);
            }}
          >
            <div
              role="button"
              tabIndex={0}
              className="layer-main"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  useEditor.getState().select(l.id);
                }
              }}
              onClick={() => useEditor.getState().select(l.id)}
              title={l.locked ? "ロック中" : l.name}
            >
              <span className={`layer-thumb kind-${l.kind}`}>
                {symbols[l.kind]}
              </span>
              <span className="layer-info">
                {rename === l.id ? (
                  <input
                    autoFocus
                    aria-label="レイヤー名"
                    value={l.name}
                    onFocus={() => useEditor.getState().begin()}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      useEditor.getState().updateLayer(l.id, (v) => {
                        v.name = e.target.value;
                      })
                    }
                    onBlur={() => {
                      setRename(null);
                      useEditor.getState().commit();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                  />
                ) : (
                  <span
                    onDoubleClick={() => {
                      if (!l.locked) setRename(l.id);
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
              aria-label={`${l.name} ${l.visible ? "非表示" : "表示"}`}
              title="表示 H"
              onClick={() => useEditor.getState().toggleVisible(l.id)}
            >
              {l.visible ? "◉" : "○"}
            </button>
            <button
              className="icon-button"
              aria-label={`${l.name} ロック切替`}
              title="ロック L"
              disabled={l.kind === "background"}
              onClick={() => useEditor.getState().toggleLock(l.id)}
            >
              {l.locked ? "▣" : "·"}
            </button>
          </div>
        ))}
      </div>
      <div className="canvas-settings">
        <h3>Canvas</h3>
        <SelectField
          label="Aspect"
          value={p.canvas.aspect}
          options={["4:5", "1:1", "9:16", "16:9", "3:4"]}
          onChange={(aspect) =>
            useEditor.getState().edit((p) => {
              const [w, h] = aspect.split(":").map(Number);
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
          label="Environment"
          value={p.canvas.environment}
          options={["studio", "sunset", "night"]}
          onChange={(v) =>
            useEditor.getState().edit((p) => {
              p.canvas.environment = v as typeof p.canvas.environment;
            })
          }
        />
        <p className="save-status">
          {storage || "自動保存 / このブラウザー内"}
        </p>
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
