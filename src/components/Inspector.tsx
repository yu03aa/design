import { useState } from "react";
import {
  cameraMotions,
  markKinds,
  materialKinds,
  materialPreset,
  motionPresets,
  objectKinds,
  type Layer,
  type MaterialSettings,
} from "../model/project";
import { useEditor } from "../store/editor";
import {
  ColorField,
  NumberField,
  RangeField,
  Section,
  SelectField,
} from "./fields";
import { readDataUrl } from "./files";
export function Inspector() {
  const project = useEditor((s) => s.project),
    id = useEditor((s) => s.selectedId),
    [error, setError] = useState("");
  const l = project.layers.find((l) => l.id === id);
  const update = (fn: (l: Layer) => void) => {
    if (id) useEditor.getState().updateLayer(id, fn);
  };
  const patch = (values: Partial<Layer>) =>
    update((v) => Object.assign(v, values));
  const number = (
    label: string,
    value: number,
    onChange: (n: number) => void,
    min = 0,
    max = 8192,
    step = 1,
  ) => (
    <NumberField
      key={label}
      label={label}
      value={value}
      onChange={onChange}
      min={min}
      max={max}
      step={step}
    />
  );
  return (
    <aside className="inspector panel">
      <div className="panel-heading">
        <h2>Inspector</h2>
        <span className="eyebrow">{l?.kind ?? "PROJECT"}</span>
      </div>
      <div className="inspector-scroll">
        {l ? (
          <>
            <Section title="Layer">
              <label className="field">
                <span>Name</span>
                <input
                  value={l.name}
                  onFocus={() => useEditor.getState().begin()}
                  onBlur={() => useEditor.getState().commit()}
                  onChange={(e) => patch({ name: e.target.value })}
                />
              </label>
              <RangeField
                label="Opacity"
                value={l.opacity}
                min={0}
                max={1}
                step={0.01}
                onChange={(n) => patch({ opacity: n })}
              />
              <SelectField
                label="Blend"
                value={l.blend}
                options={["normal", "add", "multiply"]}
                onChange={(blend) => patch({ blend: blend as Layer["blend"] })}
              />
            </Section>
            <Section title="Transform">
              <div className="axis-grid">
                {(["x", "y", "z"] as const).map((axis, i) =>
                  number(
                    `Position ${axis.toUpperCase()}`,
                    l.transform.position[i],
                    (n) =>
                      update((v) => {
                        v.transform.position[i] = n;
                      }),
                    -10000,
                    10000,
                  ),
                )}
              </div>
              <div className="axis-grid">
                {(["x", "y", "z"] as const).map((axis, i) =>
                  number(
                    `Rotate ${axis.toUpperCase()}`,
                    l.transform.rotation[i],
                    (n) =>
                      update((v) => {
                        v.transform.rotation[i] = n;
                      }),
                    -3600,
                    3600,
                  ),
                )}
              </div>
              <div className="axis-grid">
                {(["x", "y", "z"] as const).map((axis, i) =>
                  number(
                    `Scale ${axis.toUpperCase()}`,
                    l.transform.scale[i],
                    (n) =>
                      update((v) => {
                        v.transform.scale[i] = n;
                      }),
                    0.01,
                    100,
                    0.01,
                  ),
                )}
              </div>
              {number(
                "Layer Z (px)",
                l.z,
                (n) => patch({ z: n }),
                -10000,
                10000,
              )}
            </Section>
            {"width" in l && (
              <Section title="Dimensions">
                <div className="two-columns">
                  {number("Width", l.width, (n) => patch({ width: n }), 1)}
                  {number("Height", l.height, (n) => patch({ height: n }), 1)}
                </div>
              </Section>
            )}
            {l.kind === "text" && (
              <Section title="Typography">
                <label className="stack-field">
                  Text
                  <textarea
                    value={l.text}
                    onFocus={() => useEditor.getState().begin()}
                    onBlur={() => useEditor.getState().commit()}
                    onChange={(e) => patch({ text: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Font family</span>
                  <input
                    value={l.fontFamily}
                    onChange={(e) => patch({ fontFamily: e.target.value })}
                  />
                </label>
                <div className="two-columns">
                  {number(
                    "Size (px)",
                    l.fontSize,
                    (n) => patch({ fontSize: n }),
                    1,
                    1000,
                  )}
                  {number(
                    "Weight",
                    l.fontWeight,
                    (n) => patch({ fontWeight: n }),
                    100,
                    900,
                    100,
                  )}
                  {number(
                    "Tracking",
                    l.letterSpacing,
                    (n) => patch({ letterSpacing: n }),
                    -30,
                    100,
                    0.5,
                  )}
                  {number(
                    "Line height",
                    l.lineHeight,
                    (n) => patch({ lineHeight: n }),
                    0.5,
                    4,
                    0.1,
                  )}
                </div>
                <SelectField
                  label="Align"
                  value={l.align}
                  options={["left", "center", "right"]}
                  onChange={(v) => patch({ align: v as typeof l.align })}
                />
                <ColorField
                  label="Color"
                  value={l.color}
                  onChange={(color) => patch({ color })}
                />
              </Section>
            )}
            {l.kind === "shape" && (
              <Section title="Shape">
                <SelectField
                  label="Geometry"
                  value={l.shape}
                  options={[
                    "rectangle",
                    "ellipse",
                    "line",
                    "polygon",
                    "star",
                    "stripes",
                  ]}
                  onChange={(v) => patch({ shape: v as typeof l.shape })}
                />
                <ColorField
                  label="Fill"
                  value={l.fill}
                  onChange={(fill) => patch({ fill })}
                />
                <ColorField
                  label="Stroke"
                  value={l.stroke}
                  onChange={(stroke) => patch({ stroke })}
                />
                {number(
                  "Stroke width",
                  l.strokeWidth,
                  (n) => patch({ strokeWidth: n }),
                  0,
                  100,
                  0.5,
                )}
                {l.shape === "stripes" && (
                  <>
                    {number(
                      "Stripe width",
                      l.stripeWidth ?? 12,
                      (n) => patch({ stripeWidth: n }),
                      1,
                      200,
                    )}
                    {number(
                      "Stripe pitch",
                      l.stripePitch ?? 24,
                      (n) => patch({ stripePitch: n }),
                      2,
                      500,
                    )}
                    {number(
                      "Stripe angle",
                      l.stripeAngle ?? 45,
                      (n) => patch({ stripeAngle: n }),
                      -180,
                      180,
                    )}
                  </>
                )}
                {number(
                  "Sides",
                  l.sides,
                  (n) => patch({ sides: Math.round(n) }),
                  3,
                  32,
                )}
              </Section>
            )}
            {l.kind === "marks" && (
              <Section title="Technical marks">
                <SelectField
                  label="Type"
                  value={l.mark}
                  options={markKinds}
                  onChange={(v) => patch({ mark: v as typeof l.mark })}
                />
                <ColorField
                  label="Ink"
                  value={l.color}
                  onChange={(color) => patch({ color })}
                />
                {number(
                  "Spacing",
                  l.spacing,
                  (n) => patch({ spacing: n }),
                  4,
                  1000,
                )}
                {number(
                  "Line width",
                  l.lineWidth,
                  (n) => patch({ lineWidth: n }),
                  0.1,
                  20,
                  0.1,
                )}
                <label className="stack-field">
                  Label
                  <input
                    value={l.label}
                    onChange={(e) => patch({ label: e.target.value })}
                  />
                </label>
              </Section>
            )}
            {l.kind === "image" && (
              <Section title="Image / Relief">
                <label className="upload-button">
                  Replace image
                  <input
                    hidden
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f)
                        try {
                          patch({ src: await readDataUrl(f) });
                          setError("");
                        } catch (err) {
                          setError(String(err));
                        }
                    }}
                  />
                </label>
                <SelectField
                  label="Depth source"
                  value={l.depthMode}
                  options={["none", "luminance", "map"]}
                  onChange={(v) =>
                    patch({ depthMode: v as typeof l.depthMode })
                  }
                />
                <label className="upload-button">
                  Load depth map
                  <input
                    hidden
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f)
                        try {
                          patch({
                            depthMap: await readDataUrl(f),
                            depthMode: "map",
                          });
                          setError("");
                        } catch (err) {
                          setError(String(err));
                        }
                    }}
                  />
                </label>
                <RangeField
                  label="Relief (px)"
                  value={l.displacement}
                  max={500}
                  onChange={(n) => patch({ displacement: n })}
                />
                {number(
                  "Subdivisions",
                  l.segments,
                  (n) => patch({ segments: Math.round(n) }),
                  8,
                  256,
                )}
                {error && (
                  <p className="error" role="alert">
                    {error}
                  </p>
                )}
              </Section>
            )}
            {l.kind === "object3d" && (
              <Section title="3D object">
                <SelectField
                  label="Primitive"
                  value={l.object}
                  options={objectKinds}
                  onChange={(v) => patch({ object: v as typeof l.object })}
                />
                {number("Depth (px)", l.depth, (n) => patch({ depth: n }), 1)}
              </Section>
            )}
            {l.kind === "type3d" && (
              <Section title="Extruded type">
                <label className="stack-field">
                  Latin text
                  <input
                    value={l.text}
                    maxLength={100}
                    onFocus={() => useEditor.getState().begin()}
                    onBlur={() => useEditor.getState().commit()}
                    onChange={(e) => patch({ text: e.target.value })}
                  />
                </label>
                {number(
                  "Font size",
                  l.fontSize,
                  (n) => patch({ fontSize: n }),
                  1,
                  1000,
                )}
                {number(
                  "Extrusion",
                  l.extrusion,
                  (n) => patch({ extrusion: n }),
                  1,
                  500,
                )}
                {number(
                  "Bevel",
                  l.bevel,
                  (n) => patch({ bevel: n }),
                  0,
                  20,
                  0.1,
                )}
                {number(
                  "Horizontal slices",
                  l.slices,
                  (n) => patch({ slices: Math.round(n) }),
                  1,
                  24,
                )}
                {number(
                  "Slice gap",
                  l.sliceGap,
                  (n) => patch({ sliceGap: n }),
                  0,
                  100,
                )}
                {number(
                  "Slice offset",
                  l.sliceOffset,
                  (n) => patch({ sliceOffset: n }),
                  -100,
                  100,
                )}
                <ColorField
                  label="Slice tint"
                  value={l.tintColor ?? "#4cc9d8"}
                  onChange={(tintColor) => patch({ tintColor })}
                />
                <label className="stack-field">
                  Tinted slices (0-based)
                  <input
                    value={(l.tintedSlices ?? []).join(",")}
                    onChange={(e) =>
                      patch({
                        tintedSlices: e.target.value
                          .split(",")
                          .map(Number)
                          .filter(
                            (n) =>
                              Number.isInteger(n) && n >= 0 && n < l.slices,
                          ),
                      })
                    }
                  />
                </label>
                <p className="subtle">Helvetiker Bold / bundled locally</p>
              </Section>
            )}
            {(l.kind === "object3d" || l.kind === "type3d") && (
              <Section title="Material">
                <SelectField
                  label="Preset"
                  value={l.material.preset}
                  options={materialKinds}
                  onChange={(v) =>
                    patch({
                      material: materialPreset(v as MaterialSettings["preset"]),
                    })
                  }
                />
                <ColorField
                  label="Tint"
                  value={l.material.color}
                  onChange={(color) =>
                    update((v) => {
                      if ("material" in v) v.material.color = color;
                    })
                  }
                />
                <ColorField
                  label="Tint"
                  value={l.material.tintColor ?? "#dff1ff"}
                  onChange={(tintColor) =>
                    update((v) => {
                      if ("material" in v) v.material.tintColor = tintColor;
                    })
                  }
                />
                {l.material.preset === "glass" && (
                  <label className="field">
                    <span>Auto thickness</span>
                    <input
                      type="checkbox"
                      checked={l.material.autoThickness ?? false}
                      onChange={(e) =>
                        update((v) => {
                          if ("material" in v)
                            v.material.autoThickness = e.target.checked;
                        })
                      }
                    />
                  </label>
                )}
                {(
                  [
                    "roughness",
                    "metalness",
                    "transmission",
                    "ior",
                    "thickness",
                    "dispersion",
                    "emissiveIntensity",
                  ] as const
                ).map((key) =>
                  number(
                    key,
                    l.material[key],
                    (n) =>
                      update((v) => {
                        if ("material" in v) {
                          v.material[key] = n;
                          if (key === "thickness")
                            v.material.autoThickness = false;
                        }
                      }),
                    key === "ior" ? 1 : 0,
                    key === "ior"
                      ? 2.5
                      : key === "dispersion"
                        ? 1
                        : key === "thickness" || key === "emissiveIntensity"
                          ? 10
                          : 1,
                    0.01,
                  ),
                )}
              </Section>
            )}
            <Section title="Loop motion">
              <SelectField
                label="Preset"
                value={l.motion.preset}
                options={motionPresets}
                onChange={(v) =>
                  update((l) => {
                    l.motion.preset = v as typeof l.motion.preset;
                  })
                }
              />
              <RangeField
                label="Amplitude"
                value={l.motion.amplitude}
                max={300}
                onChange={(n) =>
                  update((l) => {
                    l.motion.amplitude = n;
                  })
                }
              />
              {number(
                "Cycles / loop",
                l.motion.cycles,
                (n) =>
                  update((l) => {
                    l.motion.cycles = Math.round(n);
                  }),
                1,
                20,
              )}
              <RangeField
                label="Phase offset"
                value={l.motion.phase}
                max={1}
                step={0.01}
                onChange={(n) =>
                  update((l) => {
                    l.motion.phase = n;
                  })
                }
              />
              <SelectField
                label="Axis"
                value={l.motion.axis}
                options={["x", "y", "z"]}
                onChange={(v) =>
                  update((l) => {
                    l.motion.axis = v as typeof l.motion.axis;
                  })
                }
              />
            </Section>
          </>
        ) : (
          <div className="inspector-empty">
            <span>＋</span>
            <p>レイヤーを選択して編集</p>
            <small>位置・素材・モーションを調整できます</small>
          </div>
        )}
        <Section title="Camera / Workspace">
          <SelectField
            label="Camera motion"
            value={project.camera.motion}
            options={cameraMotions}
            onChange={(v) =>
              useEditor.getState().edit((p) => {
                p.camera.motion = v as typeof p.camera.motion;
              })
            }
          />
          <RangeField
            label="Amount"
            value={project.camera.amount}
            onChange={(n) =>
              useEditor.getState().edit((p) => {
                p.camera.amount = n;
              })
            }
          />
          <RangeField
            label="Explode breathe"
            value={project.view.breathe}
            max={0.5}
            step={0.01}
            onChange={(n) =>
              useEditor.getState().edit((p) => {
                p.view.breathe = n;
              })
            }
          />
        </Section>
      </div>
    </aside>
  );
}
