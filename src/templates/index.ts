import { monochromeBackdrop } from "./monochrome";
import {
  makeLayer,
  materialPreset,
  type Layer,
  type LayerKind,
  type Project,
} from "../model/project";
function layer<K extends LayerKind>(
  kind: K,
  props: Partial<Extract<Layer, { kind: K }>>,
  x = 0,
  y = 0,
): Extract<Layer, { kind: K }> {
  const l = { ...makeLayer(kind), ...props } as Extract<Layer, { kind: K }>;
  l.transform.position = [x, y, 0];
  return l;
}
const orange = "#ff4a1c";
const cream = "#ebe6da";
function base(name: string, color: string): Project {
  return {
    version: 1,
    name,
    canvas: {
      aspect: "4:5",
      width: 800,
      height: 1000,
      color,
      environment: "studio",
    },
    loop: { duration: 3, fps: 15 },
    view: { mode: "explode", depth: 56, breathe: 0 },
    camera: { motion: "orbitSwing", amount: 12 },
    layers: [layer("background", { color })],
  };
}
function finish(p: Project): Project {
  const solids = p.layers.filter(
    (l) => l.kind === "object3d" || l.kind === "type3d",
  );
  p.layers = [
    ...p.layers.filter((l) => l.kind !== "object3d" && l.kind !== "type3d"),
    ...solids,
  ];
  const maxPlaneZ = Math.max(
    0,
    ...p.layers
      .filter((l) => l.kind !== "object3d" && l.kind !== "type3d")
      .map((l) => l.z),
  );
  for (const l of solids) {
    if (l.kind === "object3d")
      l.z = maxPlaneZ + Math.max(l.width, l.height, l.depth) / 2 + 30;
    if (l.kind === "type3d") l.z = maxPlaneZ + l.extrusion / 2 + 30;
  }
  return p;
}
export function explodePoster(): Project {
  const p = base("KŌHA — 創造の構造", "#0a0a0a");
  p.layers.push(
    layer("marks", {
      name: "Technical grid",
      mark: "grid",
      width: 672,
      height: 872,
      color: "#3c3c3c",
      spacing: 50,
      opacity: 0.9,
    }),
    layer(
      "text",
      {
        name: "KŌHA / logotype",
        text: "KŌHA",
        width: 672,
        height: 200,
        fontSize: 168,
        fontWeight: 900,
        letterSpacing: -10,
      },
      0,
      330,
    ),
    layer(
      "shape",
      { name: "Signal bar", width: 672, height: 8, fill: orange },
      0,
      205,
    ),
    layer(
      "text",
      {
        name: "Studio annotation",
        text: "CREATIVE TECH STUDIO\nTOKYO, JP / EST. 2026\nFORM × SPACE × MOTION",
        width: 340,
        height: 100,
        fontSize: 17,
        color: orange,
        letterSpacing: 1,
        lineHeight: 1.5,
      },
      -172,
      120,
    ),
    layer(
      "marks",
      {
        name: "Registration marks",
        mark: "registration",
        width: 670,
        height: 450,
        color: "#9a9a9a",
        registrationSize: 28,
        spacing: 50,
      },
      0,
      -35,
    ),
    layer(
      "object3d",
      {
        name: "Glass sphere",
        width: 260,
        height: 260,
        depth: 220,
        motion: {
          preset: "float",
          amplitude: 18,
          cycles: 1,
          phase: 0,
          axis: "y",
        },
      },
      170,
      30,
    ),
    layer(
      "text",
      {
        name: "創造 / headline",
        text: "創造",
        width: 660,
        height: 300,
        fontSize: 260,
        fontWeight: 900,
        fontFamily: "Noto Sans JP",
        color: orange,
        letterSpacing: -15,
        motion: {
          preset: "depthBreathing",
          amplitude: 14,
          cycles: 1,
          phase: 0.25,
          axis: "z",
        },
      },
      0,
      -150,
    ),
    layer(
      "marks",
      {
        name: "Barcode / 001",
        mark: "barcode",
        width: 210,
        height: 65,
        color: orange,
        label: "001 / KOHA",
      },
      231,
      -390,
    ),
    layer(
      "text",
      {
        name: "Edition details",
        text: "STRATA — EXPERIMENT 001\nLAYERED REALITIES / LOOP STUDY",
        width: 440,
        height: 60,
        fontSize: 15,
        color: "#b0b0b0",
        letterSpacing: 1,
        lineHeight: 1.5,
      },
      -120,
      -400,
    ),
  );
  const kana = layer(
    "text",
    {
      name: "コウハ",
      text: "コウハ",
      fontFamily: "Noto Sans JP",
      fontSize: 22,
      fontWeight: 700,
      color: orange,
      width: 100,
      height: 34,
    },
    250,
    330,
  );
  kana.z = 20;
  const vertical = layer(
    "text",
    {
      name: "Vertical caption",
      text: "CREATIVE TECH STUDIO",
      fontSize: 14,
      letterSpacing: 3,
      color: "#b0b0b0",
      width: 300,
      height: 24,
    },
    -318,
    -40,
  );
  vertical.transform.rotation[2] = 90;
  const sticker = layer(
    "shape",
    {
      name: "001 sticker",
      label: "001",
      labelColor: "#ffffff",
      shape: "ellipse",
      width: 76,
      height: 76,
      fill: orange,
      strokeWidth: 0,
      motion: {
        preset: "float",
        amplitude: 8,
        cycles: 1,
        phase: 0.5,
        axis: "y",
      },
    },
    255,
    140,
  );
  sticker.z = 90;
  p.layers.push(
    kana,
    vertical,
    sticker,
    layer("marks", {
      name: "Corner frame",
      mark: "cornerFrame",
      width: 672,
      height: 872,
      color: orange,
      opacity: 0.8,
      z: 60,
    }),
  );
  for (const [x, y] of [
    [-240, 230],
    [300, -270],
    [-190, -330],
  ])
    p.layers.push(
      layer(
        "marks",
        {
          name: "Cross / detail",
          mark: "crosshair",
          width: 14,
          height: 14,
          color: orange,
        },
        x,
        y,
      ),
    );
  for (const l of p.layers) {
    if (l.name === "KŌHA / logotype" || l.name === "Signal bar") l.z = 40;
    if (l.name === "Registration marks") l.z = 10;
    if (l.name === "創造 / headline") l.z = 80;
  }
  return finish(p);
}
export function calibration(): Project {
  const p = base("Glass — Calibration 002", cream);
  p.view = { mode: "2d", depth: 64, breathe: 0 };
  const torus = layer(
    "object3d",
    {
      name: "Torus / glass",
      object: "torus",
      width: 300,
      height: 300,
      depth: 120,
      motion: { preset: "sway", amplitude: 8, cycles: 1, phase: 0, axis: "y" },
    },
    -10,
    -40,
  );
  torus.transform.rotation = [42, -22, 8];
  const prism = layer(
    "object3d",
    {
      name: "Prism / glass",
      object: "prism",
      width: 150,
      height: 300,
      depth: 170,
    },
    200,
    80,
  );
  prism.transform.rotation = [20, 28, -38];
  p.layers.push(
    layer(
      "shape",
      {
        name: "Diagonal stripe field",
        shape: "stripes",
        width: 150,
        height: 872,
        fill: "#1c1c1a",
        strokeWidth: 0,
        stripeWidth: 34,
        stripePitch: 64,
        stripeAngle: 45,
      },
      -261,
      0,
    ),
    layer("marks", {
      name: "Calibration grid",
      mark: "grid",
      width: 672,
      height: 872,
      color: "#b8b4a4",
      majorColor: "#9c9888",
      opacity: 0.55,
      spacing: 50,
      lineWidth: 0.7,
    }),
    layer(
      "marks",
      {
        name: "Crosshair",
        mark: "crosshair",
        width: 600,
        height: 600,
        color: "#1c1c1a",
        spacing: 10,
      },
      60,
      -50,
    ),
    layer(
      "marks",
      {
        name: "Optical rings",
        mark: "crosshair",
        width: 600,
        height: 600,
        color: "#c4553a",
        ringRadii: [150, 230],
        lineWidth: 0.8,
      },
      60,
      -50,
    ),
    layer("marks", {
      name: "Corner brackets",
      mark: "cornerFrame",
      width: 720,
      height: 920,
      color: "#c4553a",
      cornerArm: 48,
      lineWidth: 1.5,
    }),
    layer("shape", {
      name: "Paper vignette",
      shape: "vignette",
      width: 800,
      height: 1000,
      fill: "#000000",
      opacity: 0.04,
      strokeWidth: 0,
    }),
    layer(
      "text",
      {
        name: "Calibration header",
        text: "OPTICAL\nCALIBRATION",
        fontSize: 48,
        fontWeight: 800,
        letterSpacing: -1,
        color: "#1c1c1a",
        width: 486,
        height: 104,
        align: "left",
      },
      93,
      384,
    ),
    layer(
      "text",
      {
        name: "Calibration sublabel",
        text: "MOD. 04 / REFRACTION n = 1.50",
        fontSize: 14,
        fontFamily: "monospace",
        letterSpacing: 2,
        color: "#6b685c",
        width: 486,
        height: 30,
        align: "left",
      },
      93,
      320,
    ),
    layer(
      "marks",
      {
        name: "Ruler / millimeters",
        mark: "ruler",
        width: 486,
        height: 48,
        color: "#32322d",
        spacing: 20,
      },
      93,
      -370,
    ),
    layer(
      "text",
      {
        name: "Specimen label",
        text: "FIG.002 — REFRACTION INDEX / n = 1.50",
        fontSize: 14,
        fontFamily: "monospace",
        letterSpacing: 0,
        color: "#222222",
        width: 486,
        height: 28,
        align: "left",
      },
      93,
      -420,
    ),
    torus,
    prism,
    layer(
      "object3d",
      { name: "Sphere / glass", width: 190, height: 190, depth: 190 },
      170,
      -150,
    ),
  );
  return finish(p);
}
export function glassType(): Project {
  const p = base("Glass — Sliced type 003", "#090b0c");
  p.view = { mode: "2d", depth: 96, breathe: 0 };
  p.canvas.environment = "night";
  p.layers.push(
    layer("image", {
      name: "Monochrome / depth specimen",
      src: monochromeBackdrop(),
      width: 800,
      height: 1000,
      depthMode: "luminance",
      displacement: 24,
      segments: 96,
    }),
    layer(
      "text",
      {
        name: "Experiment number",
        text: "MATERIAL STUDIES / 003\nLIGHT IN FRAGMENTS",
        width: 672,
        height: 85,
        fontSize: 16,
        color: "#d6d9dc",
        opacity: 0.85,
        letterSpacing: 2,
        lineHeight: 1.5,
      },
      0,
      360,
    ),
    layer(
      "type3d",
      {
        name: "Sliced / GLASS",
        text: "GLASS",
        fontSize: 128,
        extrusion: 44,
        slices: 9,
        tintedSlices: [2, 6],
        tintColor: "#4cc9d8",
        slicePattern: "staggered",
        sliceWave: true,
        maxWidth: 600,
        sliceGap: 3,
        sliceOffset: 18,
        material: {
          ...materialPreset("glass"),
          roughness: 0.03,
          thickness: 1.2,
          autoThickness: false,
        },
        motion: {
          preset: "sway",
          amplitude: 12,
          cycles: 1,
          phase: 0,
          axis: "y",
        },
      },
      0,
      30,
    ),
    layer(
      "text",
      {
        name: "Footer",
        text: "TRANSMISSION 1.00\nDISPERSION 0.12\nSTRATA / MOTION LAB",
        width: 672,
        height: 66,
        fontSize: 16,
        color: "#d6d9dc",
        opacity: 0.85,
        letterSpacing: 2,
        lineHeight: 1.5,
      },
      0,
      -390,
    ),
  );
  return finish(p);
}
export const templates = [
  {
    id: "explode",
    title: "01 / KŌHA",
    description: "文字とガラスの分解ポスター",
    create: explodePoster,
  },
  {
    id: "calibration",
    title: "02 / Calibration",
    description: "グリッドとガラスの光学実験",
    create: calibration,
  },
  {
    id: "glass",
    title: "03 / Glass type",
    description: "水平スライスの立体文字",
    create: glassType,
  },
];
