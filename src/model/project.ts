import { copy } from "../ui/copy";
import { z } from "zod";

export const PROJECT_VERSION = 1;
export const PX_PER_UNIT = 100;
export const motionPresets = [
  "none",
  "float",
  "spin",
  "sway",
  "pulse",
  "orbit",
  "drift",
  "wave",
  "blink",
  "depthBreathing",
] as const;
export const cameraMotions = [
  "static",
  "orbitSwing",
  "dollyBreathe",
  "parallaxDrift",
] as const;
export const objectKinds = [
  "sphere",
  "torus",
  "box",
  "prism",
  "cylinder",
  "capsule",
  "ring",
] as const;
export const markKinds = [
  "grid",
  "crosshair",
  "ruler",
  "registration",
  "barcode",
  "cornerFrame",
  "label",
] as const;
export const materialKinds = [
  "glass",
  "chrome",
  "matte",
  "emissive",
  "clay",
] as const;
export const layerKinds = [
  "background",
  "text",
  "shape",
  "image",
  "marks",
  "object3d",
  "type3d",
] as const;
const finite = z.number().finite();
const vec3 = z.tuple([finite, finite, finite]);
const color = z.string().regex(/^#[\da-f]{6}$/i);
const dimension = finite.min(1).max(8192);
export const materialSchema = z.object({
  preset: z.enum(materialKinds),
  color,
  roughness: finite.min(0).max(1),
  metalness: finite.min(0).max(1),
  transmission: finite.min(0).max(1),
  ior: finite.min(1).max(2.5),
  thickness: finite.min(0).max(10),
  dispersion: finite.min(0).max(2),
  emissiveIntensity: finite.min(0).max(10),
  tintColor: color.optional(),
  autoThickness: z.boolean().optional(),
  envIntensity: finite.min(0).max(3).optional(),
  grain: finite.min(0).max(1).optional(),
});
const base = z.object({
  id: z.string().min(1).max(100),
  name: z.string().max(200),
  visible: z.boolean(),
  locked: z.boolean(),
  transform: z.object({
    position: vec3,
    rotation: vec3,
    scale: z.tuple([
      finite.min(0.01).max(100),
      finite.min(0.01).max(100),
      finite.min(0.01).max(100),
    ]),
  }),
  z: finite.min(-10000).max(10000),
  opacity: finite.min(0).max(1),
  blend: z.enum(["normal", "add", "multiply"]),
  motion: z.object({
    preset: z.enum(motionPresets),
    amplitude: finite.min(-1000).max(1000),
    cycles: z.number().int().min(1).max(20),
    phase: finite.min(0).max(1),
    axis: z.enum(["x", "y", "z"]),
  }),
});
const plane = { width: dimension, height: dimension };
export const layerSchema = z.discriminatedUnion("kind", [
  base.extend({ kind: z.literal("background"), color }),
  base.extend({
    kind: z.literal("text"),
    ...plane,
    text: z.string().max(10000),
    color,
    fontFamily: z.string().max(200),
    fontSize: finite.min(1).max(1000),
    fontWeight: finite.min(100).max(900),
    letterSpacing: finite.min(-30).max(100),
    lineHeight: finite.min(0.5).max(4),
    align: z.enum(["left", "center", "right"]),
  }),
  base.extend({
    kind: z.literal("shape"),
    ...plane,
    shape: z.enum([
      "rectangle",
      "ellipse",
      "line",
      "polygon",
      "star",
      "stripes",
      "vignette",
    ]),
    fill: color,
    stroke: color,
    strokeWidth: finite.min(0).max(100),
    sides: z.number().int().min(3).max(32),
    stripeWidth: finite.min(1).max(200).optional(),
    stripePitch: finite.min(2).max(500).optional(),
    stripeAngle: finite.min(-180).max(180).optional(),
    label: z.string().max(100).optional(),
    labelColor: color.optional(),
  }),
  base.extend({
    kind: z.literal("marks"),
    ...plane,
    mark: z.enum(markKinds),
    color,
    spacing: finite.min(4).max(1000),
    lineWidth: finite.min(0.1).max(64),
    label: z.string().max(1000),
    majorColor: color.optional(),
    cornerArm: finite.min(1).max(200).optional(),
    registrationSize: finite.min(1).max(100).optional(),
    style: z
      .enum(["lines", "dots", "hatch", "cross", "crossTicks", "circleTicks"])
      .optional(),
    angle: finite.optional(),
    gap: finite.min(0).max(500).optional(),
    fontSize: finite.min(1).max(1000).optional(),
    tracking: finite.optional(),
    fontFamily: z.string().max(200).optional(),
    seed: z.number().int().optional(),
    ringRadii: z.array(finite.min(1).max(2000)).max(8).optional(),
  }),
  base.extend({
    kind: z.literal("image"),
    ...plane,
    src: z
      .string()
      .max(30_000_000)
      .refine(
        (s) => s === "" || /^data:image\/(png|jpeg|webp|gif);base64,/.test(s),
        copy.imageData,
      ),
    depthMap: z
      .string()
      .max(30_000_000)
      .refine(
        (s) => s === "" || /^data:image\/(png|jpeg|webp);base64,/.test(s),
      ),
    depthMode: z.enum(["none", "map", "luminance"]),
    displacement: finite.min(0).max(500),
    segments: z.number().int().min(8).max(256),
  }),
  base.extend({
    kind: z.literal("object3d"),
    object: z.enum(objectKinds),
    width: dimension,
    height: dimension,
    depth: dimension,
    innerDiameter: dimension.optional(),
    material: materialSchema,
  }),
  base.extend({
    kind: z.literal("type3d"),
    text: z.string().max(100),
    fontSize: finite.min(1).max(1000),
    capHeight: dimension.optional(),
    extrusion: finite.min(1).max(500),
    bevel: finite.min(0).max(20),
    slices: z.number().int().min(1).max(24),
    sliceGap: finite.min(0).max(100),
    sliceOffset: finite.min(-100).max(100),
    tintedSlices: z.array(z.number().int().min(0).max(23)).max(24).optional(),
    tintColor: color.optional(),
    slicePattern: z.enum(["alternating", "staggered"]).optional(),
    sliceWave: z.boolean().optional(),
    sliceOffsets: z.array(finite.min(-100).max(100)).max(24).optional(),
    maxWidth: dimension.optional(),
    material: materialSchema,
  }),
]);
export const projectSchema = z
  .object({
    version: z.literal(PROJECT_VERSION),
    name: z.string().max(200),
    canvas: z.object({
      aspect: z.enum(["4:5", "1:1", "9:16", "16:9", "3:4"]),
      width: dimension,
      height: dimension,
      color,
      intensity: finite.min(0).max(2).optional(),
      environment: z.enum(["studio", "sunset", "night"]),
    }),
    loop: z.object({
      duration: finite.min(1).max(10),
      fps: z.number().int().min(1).max(60),
    }),
    view: z.object({
      mode: z.enum(["2d", "explode", "orbit"]),
      depth: finite.min(0).max(240),
      breathe: finite.min(0).max(0.5),
      breatheAmplitude: finite.min(0).max(120).optional(),
      breatheCycles: z.number().int().min(1).max(8).optional(),
    }),
    camera: z.object({
      motion: z.enum(cameraMotions),
      amount: finite.min(0).max(400),
      cycles: z.number().int().min(1).max(8).optional(),
    }),
    layers: z.array(layerSchema).min(1).max(100),
  })
  .superRefine((p, ctx) => {
    if (new Set(p.layers.map((l) => l.id)).size !== p.layers.length)
      ctx.addIssue({ code: "custom", message: copy.duplicateIds });
    if (
      p.layers[0]?.kind !== "background" ||
      p.layers.filter((l) => l.kind === "background").length !== 1
    )
      ctx.addIssue({ code: "custom", message: copy.backgroundRequired });
    const [w, h] = p.canvas.aspect.split(":").map(Number);
    if (Math.abs(p.canvas.width / p.canvas.height - w / h) > 0.002)
      ctx.addIssue({
        code: "custom",
        message: copy.ratioMismatch,
      });
  });
export type Layer = z.infer<typeof layerSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Vec3 = [number, number, number];
export type MaterialSettings = z.infer<typeof materialSchema>;
export type LayerKind = Layer["kind"];
export const cloneProject = (p: Project): Project => structuredClone(p);
export const newId = () => crypto.randomUUID();
export const systemFont =
  '"Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif';
export function materialPreset(
  preset: MaterialSettings["preset"],
): MaterialSettings {
  return {
    preset,
    color:
      preset === "clay"
        ? "#c9a892"
        : preset === "chrome"
          ? "#d8d8d8"
          : preset === "matte"
            ? "#8c8c8c"
            : preset === "emissive"
              ? "#ff4a1c"
              : "#ffffff",
    roughness: preset === "glass" ? 0.04 : preset === "chrome" ? 0.08 : 0.8,
    metalness: preset === "chrome" ? 1 : 0,
    transmission: preset === "glass" ? 1 : 0,
    ior: 1.5,
    thickness: 1.2,
    dispersion: 0.4,
    envIntensity: 1.2,
    grain: 0.3,
    emissiveIntensity: preset === "emissive" ? 2 : 0,
    ...(preset === "glass"
      ? { tintColor: "#ffffff", autoThickness: false }
      : {}),
  };
}
export function makeLayer(kind: LayerKind): Layer {
  const common = {
    id: newId(),
    name: kind === "background" ? "Background" : `New ${kind}`,
    visible: true,
    locked: kind === "background",
    transform: {
      position: [0, 0, 0] as Vec3,
      rotation: [0, 0, 0] as Vec3,
      scale: [1, 1, 1] as Vec3,
    },
    z: 0,
    opacity: 1,
    blend: "normal" as const,
    motion: {
      preset: "none" as const,
      amplitude: 30,
      cycles: 1,
      phase: 0,
      axis: "y" as const,
    },
  };
  switch (kind) {
    case "background":
      return { ...common, kind, color: "#0a0a0a" };
    case "text":
      return {
        ...common,
        kind,
        width: 600,
        height: 180,
        text: "新しい創造",
        color: "#ffffff",
        fontFamily: systemFont,
        fontSize: 90,
        fontWeight: 800,
        letterSpacing: -2,
        lineHeight: 1.1,
        align: "left",
      };
    case "shape":
      return {
        ...common,
        kind,
        width: 240,
        height: 160,
        shape: "rectangle",
        fill: "#ff4a1c",
        stroke: "#ffffff",
        strokeWidth: 0,
        sides: 5,
      };
    case "marks":
      return {
        ...common,
        kind,
        width: 400,
        height: 300,
        mark: "grid",
        color: "#ffffff",
        spacing: 40,
        lineWidth: 1,
        label: "STRATA / SYSTEM 001",
      };
    case "image":
      return {
        ...common,
        kind,
        width: 400,
        height: 400,
        src: "",
        depthMap: "",
        depthMode: "none",
        displacement: 50,
        segments: 64,
      };
    case "object3d":
      return {
        ...common,
        kind,
        object: "sphere",
        width: 260,
        height: 260,
        depth: 260,
        material: materialPreset("glass"),
      };
    case "type3d":
      return {
        ...common,
        kind,
        text: "STRATA",
        fontSize: 140,
        extrusion: 35,
        bevel: 3,
        slices: 1,
        sliceGap: 4,
        sliceOffset: 5,
        tintedSlices: [],
        tintColor: "#4cc9d8",
        material: materialPreset("glass"),
      };
  }
}
export function parseProject(json: string): Project {
  if (json.length > 45_000_000) throw new Error(copy.projectLarge);
  const result = projectSchema.safeParse(JSON.parse(json));
  if (!result.success)
    throw new Error(
      `${copy.projectFailed}: ${result.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join(" / ")}`,
    );
  const p = result.data;
  (p.layers[0] as Extract<Layer, { kind: "background" }>).color =
    p.canvas.color;
  return p;
}
export const serializeProject = (p: Project) => JSON.stringify(p, null, 2);
