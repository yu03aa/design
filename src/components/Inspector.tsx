import { Wave } from "./Wave";
import { Icon, kindIcon } from "./Icon";
import { motionUI } from "../engine/motionUI";
import { useState } from "react";
import {
  cameraMotions,
  markKinds,
  materialKinds,
  materialPreset,
  motionPresets,
  objectKinds,
  type Layer,
} from "../model/project";
import { useEditor } from "../store/editor";
import {
  ColorField,
  NumberField,
  RangeField,
  Section,
  SelectField,
  Segmented,
  Stepper,
} from "./fields";
import { readDataUrl } from "./files";
export function Inspector() {
  const project = useEditor((s) => s.project),
    id = useEditor((s) => s.selectedId),
    selectedIds = useEditor((s) => s.selectedIds),
    [error, setError] = useState("");
  const commonOnly =
    selectedIds.length > 1 &&
    new Set(
      project.layers
        .filter((l) => selectedIds.includes(l.id))
        .map((l) => l.kind),
    ).size > 1;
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
        <span className="layer-thumb">
          <Icon name={l ? kindIcon[l.kind] : "camera"} />
        </span>
        <div>
          <h2>
            {selectedIds.length > 1
              ? `${selectedIds.length} layers`
              : (l?.name ?? "Scene")}
          </h2>
          <span className="eyebrow">
            {l?.kind ??
              `${project.canvas.width} × ${project.canvas.height} · ${project.loop.duration.toFixed(1)} S`}
          </span>
        </div>
      </div>
      <div className="inspector-scroll">
        {l?.locked && (
          <div className="status-band">
            <Icon name="lock" />
            This layer is locked. Unlock it to edit.
            {l.kind !== "background" && (
              <button onClick={() => useEditor.getState().toggleLock(l.id)}>
                Unlock
              </button>
            )}
          </div>
        )}
        <fieldset className="inspector-fields" disabled={Boolean(l?.locked)}>
          {l ? (
            <>
              <Section title="Transform">
                <div className="transform-row">
                  <span>Pos</span>
                  <div className="axis-grid">
                    {(["x", "y", "z"] as const).map((axis, i) =>
                      number(
                        axis.toUpperCase(),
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
                </div>
                <div className="transform-row">
                  <span>Rot</span>
                  <div className="axis-grid">
                    {(["x", "y", "z"] as const).map((axis, i) =>
                      number(
                        axis.toUpperCase(),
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
                </div>
                <div className="transform-row">
                  <span>Scale</span>
                  <div className="axis-grid">
                    {(["x", "y", "z"] as const).map((axis, i) =>
                      number(
                        axis.toUpperCase(),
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
                </div>
              </Section>
              <Section title="Depth">
                {number("Z", l.z, (n) => patch({ z: n }), -1000, 1000)}
                <RangeField
                  label="Z"
                  value={l.z}
                  min={-200}
                  max={200}
                  onChange={(z) => patch({ z })}
                />
                <div className="depth-readout">
                  <span>
                    Order {project.layers.indexOf(l) + 1} /{" "}
                    {project.layers.length}
                  </span>
                  <code>
                    Z{" "}
                    {Math.round(
                      project.layers.indexOf(l) *
                        project.view.depth *
                        (project.view.mode === "2d" ? 0 : 1) +
                        l.z,
                    )}{" "}
                    px
                  </code>
                </div>
              </Section>
              <Section title="Appearance">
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
                  value={l.opacity * 100}
                  min={0}
                  max={100}
                  step={1}
                  unit="%"
                  onChange={(n) => patch({ opacity: n / 100 })}
                />
                <SelectField
                  label="Blend"
                  value={l.blend}
                  options={["normal", "add", "multiply"]}
                  onChange={(blend) =>
                    patch({ blend: blend as Layer["blend"] })
                  }
                />
              </Section>
              {!commonOnly && "width" in l && (
                <Section title="Dimensions">
                  <div className="two-columns">
                    {number("Width", l.width, (n) => patch({ width: n }), 1)}
                    {number("Height", l.height, (n) => patch({ height: n }), 1)}
                  </div>
                </Section>
              )}
              {!commonOnly && l.kind === "text" && (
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
              {!commonOnly && l.kind === "shape" && (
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
              {!commonOnly && l.kind === "marks" && (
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
              {!commonOnly && l.kind === "image" && (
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
              {!commonOnly && l.kind === "object3d" && (
                <Section title="3D object">
                  <SelectField
                    label="Primitive"
                    value={l.object}
                    options={objectKinds}
                    onChange={(v) => patch({ object: v as typeof l.object })}
                  />
                  {number("Depth (px)", l.depth, (n) => patch({ depth: n }), 1)}
                  {l.object === "ring" &&
                    number(
                      "Inner",
                      l.innerDiameter ?? l.width * 0.86,
                      (n) => patch({ innerDiameter: n } as Partial<Layer>),
                      1,
                      l.width - 1,
                    )}
                </Section>
              )}
              {!commonOnly && l.kind === "type3d" && (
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
                    (n) =>
                      patch({
                        fontSize: n,
                        ...(l.capHeight
                          ? {
                              capHeight: Math.max(
                                1,
                                (l.capHeight * n) / l.fontSize,
                              ),
                            }
                          : {}),
                      }),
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
              {!commonOnly &&
                (l.kind === "object3d" || l.kind === "type3d") && (
                  <Section title="Material">
                    <div
                      className="material-presets"
                      role="radiogroup"
                      aria-label="Material preset"
                    >
                      {materialKinds.map((preset) => (
                        <button
                          key={preset}
                          role="radio"
                          aria-checked={l.material.preset === preset}
                          className={
                            l.material.preset === preset ? "selected" : ""
                          }
                          onClick={() =>
                            patch({
                              material: {
                                ...materialPreset(preset),
                                color: l.material.color,
                                roughness: l.material.roughness,
                              },
                            })
                          }
                        >
                          <span className={`material-ball ${preset}`} />
                          <small>
                            {preset.replace(/^./, (c) => c.toUpperCase())}
                          </small>
                        </button>
                      ))}
                    </div>
                    <ColorField
                      label="Color"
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
                        "envIntensity",
                        "grain",
                      ] as const
                    )
                      .filter((key) =>
                        l.material.preset === "glass"
                          ? [
                              "transmission",
                              "ior",
                              "thickness",
                              "roughness",
                              "dispersion",
                            ].includes(key)
                          : l.material.preset === "chrome"
                            ? ["roughness", "envIntensity"].includes(key)
                            : l.material.preset === "emissive"
                              ? key === "emissiveIntensity"
                              : l.material.preset === "clay"
                                ? key === "grain"
                                : key === "roughness",
                      )
                      .map((key) =>
                        number(
                          {
                            transmission: "Trans",
                            ior: "IOR",
                            thickness: "Thick",
                            roughness: "Rough",
                            dispersion: "Dispers",
                            metalness: "Metal",
                            emissiveIntensity: "Intensity",
                            envIntensity: "Env",
                            grain: "Grain",
                          }[key],
                          key === "thickness"
                            ? l.material[key] * 100
                            : (l.material[key] ?? 1.2),
                          (n) =>
                            update((v) => {
                              if ("material" in v) {
                                v.material[key] =
                                  key === "thickness" ? n / 100 : n;
                                if (key === "thickness")
                                  v.material.autoThickness = false;
                              }
                            }),
                          key === "ior" ? 1 : 0,
                          key === "ior"
                            ? 2.5
                            : key === "dispersion"
                              ? 1
                              : key === "thickness"
                                ? 400
                                : key === "envIntensity"
                                  ? 3
                                  : key === "emissiveIntensity"
                                    ? 10
                                    : 1,
                          0.01,
                        ),
                      )}
                  </Section>
                )}
              <Section title="Motion">
                <SelectField
                  label="Preset"
                  value={l.motion.preset}
                  options={motionPresets}
                  onChange={(v) =>
                    update((l) => {
                      l.motion.preset = v as typeof l.motion.preset;
                      l.motion.amplitude = motionUI[l.motion.preset].default;
                      if (
                        v === "spin" &&
                        l.kind !== "type3d" &&
                        l.kind !== "object3d"
                      )
                        l.motion.axis = "z";
                    })
                  }
                />
                <fieldset
                  className="inspector-fields"
                  disabled={l.motion.preset === "none"}
                >
                  <NumberField
                    label="Amp"
                    unit={motionUI[l.motion.preset].unit}
                    value={l.motion.amplitude}
                    min={motionUI[l.motion.preset].min}
                    max={motionUI[l.motion.preset].max}
                    step={l.motion.preset === "spin" ? 1 : 0.1}
                    onChange={(amplitude) =>
                      update((l) => {
                        l.motion.amplitude =
                          l.motion.preset === "spin"
                            ? Math.round(amplitude)
                            : amplitude;
                      })
                    }
                  />
                  <RangeField
                    label="Amp"
                    value={l.motion.amplitude}
                    min={motionUI[l.motion.preset].min}
                    max={motionUI[l.motion.preset].max}
                    onChange={(amplitude) =>
                      update((l) => {
                        l.motion.amplitude = amplitude;
                      })
                    }
                  />
                  <Stepper
                    label="Cycles"
                    value={l.motion.cycles}
                    onChange={(cycles) =>
                      update((l) => {
                        l.motion.cycles = cycles;
                      })
                    }
                  />
                  <RangeField
                    label="Phase"
                    value={l.motion.phase}
                    max={1}
                    step={0.01}
                    onChange={(phase) =>
                      update((l) => {
                        l.motion.phase = phase === 1 ? 0 : phase;
                      })
                    }
                  />
                  <div
                    className="field"
                    title={
                      ["pulse", "blink", "depthBreathing"].includes(
                        l.motion.preset,
                      )
                        ? "This preset ignores the axis."
                        : undefined
                    }
                  >
                    <span>Axis</span>
                    <Segmented
                      label="Axis"
                      value={
                        l.motion.preset === "depthBreathing"
                          ? "z"
                          : l.motion.axis
                      }
                      options={["x", "y", "z"].map((value) => ({
                        value,
                        label: value.toUpperCase(),
                      }))}
                      disabled={["pulse", "blink", "depthBreathing"].includes(
                        l.motion.preset,
                      )}
                      onChange={(axis) =>
                        update((l) => {
                          l.motion.axis = axis as typeof l.motion.axis;
                        })
                      }
                    />
                  </div>
                </fieldset>
                <Wave motion={l.motion} preview />
              </Section>
            </>
          ) : (
            <></>
          )}
          {!l && (
            <>
              <Section title="Camera">
                <SelectField
                  label="Motion"
                  value={project.camera.motion}
                  options={cameraMotions}
                  onChange={(v) =>
                    useEditor.getState().edit((p) => {
                      p.camera.motion = v as typeof p.camera.motion;
                      p.camera.amount =
                        v === "orbitSwing"
                          ? 6
                          : v === "dollyBreathe"
                            ? 4
                            : v === "parallaxDrift"
                              ? 48
                              : 0;
                    })
                  }
                />
                <fieldset
                  className="inspector-fields"
                  disabled={project.camera.motion === "static"}
                >
                  <NumberField
                    label="Amount"
                    value={project.camera.amount}
                    min={0}
                    max={
                      project.camera.motion === "parallaxDrift"
                        ? 400
                        : project.camera.motion === "dollyBreathe"
                          ? 20
                          : 45
                    }
                    onChange={(amount) =>
                      useEditor.getState().edit((p) => {
                        p.camera.amount = amount;
                      })
                    }
                  />
                  <Stepper
                    label="Cycles"
                    value={project.camera.cycles ?? 1}
                    onChange={(cycles) =>
                      useEditor.getState().edit((p) => {
                        p.camera.cycles = cycles;
                      })
                    }
                  />
                </fieldset>
              </Section>
              <Section title="Explode">
                <NumberField
                  label="Depth"
                  value={project.view.depth}
                  min={0}
                  max={240}
                  unit="px"
                  onChange={(depth) =>
                    useEditor.getState().edit((p) => {
                      p.view.depth = depth;
                    })
                  }
                />
                <NumberField
                  label="Amp"
                  value={
                    project.view.breatheAmplitude ??
                    project.view.breathe * project.view.depth
                  }
                  min={0}
                  max={120}
                  unit="px"
                  onChange={(amp) =>
                    useEditor.getState().edit((p) => {
                      p.view.breatheAmplitude = amp;
                    })
                  }
                />
                <Stepper
                  label="Cycles"
                  value={project.view.breatheCycles ?? 1}
                  onChange={(cycles) =>
                    useEditor.getState().edit((p) => {
                      p.view.breatheCycles = cycles;
                    })
                  }
                />
              </Section>
              <Section title="Loop">
                <NumberField
                  label="Duration"
                  unit="s"
                  value={project.loop.duration}
                  min={1}
                  max={10}
                  step={0.1}
                  onChange={(duration) =>
                    useEditor.getState().edit((p) => {
                      p.loop.duration = duration;
                    })
                  }
                />
                <Segmented
                  label="FPS"
                  value={String(project.loop.fps)}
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
                <p className="subtle">
                  {Math.round(project.loop.duration * project.loop.fps)} frames
                  · seamless
                </p>
              </Section>
            </>
          )}
        </fieldset>
      </div>
    </aside>
  );
}
