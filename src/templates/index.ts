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
const cream = "#e8e5d9";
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
    view: { mode: "explode", depth: 28, breathe: 0 },
    camera: { motion: "static", amount: 20 },
    layers: [layer("background", { color })],
  };
}
export function explodePoster(): Project {
  const p = base("KŌHA — 創造の構造", "#0a0a0a");
  p.layers.push(
    layer("marks", {
      name: "Technical grid",
      mark: "grid",
      width: 700,
      height: 880,
      color: "#333333",
      spacing: 50,
      opacity: 0.6,
    }),
    layer(
      "text",
      {
        name: "KŌHA / logotype",
        text: "KŌHA",
        width: 700,
        height: 210,
        fontSize: 178,
        fontWeight: 900,
        letterSpacing: -10,
      },
      0,
      340,
    ),
    layer(
      "shape",
      { name: "Signal bar", width: 700, height: 10, fill: orange },
      0,
      215,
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
      -180,
      120,
    ),
    layer(
      "marks",
      {
        name: "Registration marks",
        mark: "registration",
        width: 670,
        height: 450,
        color: "#888888",
        spacing: 50,
      },
      0,
      -35,
    ),
    layer(
      "object3d",
      {
        name: "Glass sphere",
        width: 310,
        height: 310,
        depth: 310,
        motion: {
          preset: "float",
          amplitude: 18,
          cycles: 1,
          phase: 0,
          axis: "y",
        },
      },
      140,
      -20,
    ),
    layer(
      "text",
      {
        name: "創造 / headline",
        text: "創造",
        width: 660,
        height: 330,
        fontSize: 285,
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
      -190,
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
      235,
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
  return p;
}
export function calibration(): Project {
  const p = base("Glass — Calibration 002", cream);
  p.view.mode = "2d";
  p.layers.push(
    layer(
      "shape",
      {
        name: "Diagonal stripe field",
        shape: "stripes",
        width: 700,
        height: 180,
        fill: "#222222",
        strokeWidth: 2,
      },
      0,
      320,
    ),
    layer("marks", {
      name: "Calibration grid",
      mark: "grid",
      width: 720,
      height: 900,
      color: "#77776c",
      spacing: 40,
      lineWidth: 0.7,
    }),
    layer("marks", {
      name: "Crosshair",
      mark: "crosshair",
      width: 660,
      height: 680,
      color: "#32322d",
    }),
    layer(
      "marks",
      {
        name: "Ruler / millimeters",
        mark: "ruler",
        width: 680,
        height: 70,
        color: "#32322d",
        spacing: 20,
      },
      0,
      -390,
    ),
    layer(
      "text",
      {
        name: "Calibration header",
        text: "OPTICAL\nCALIBRATION",
        width: 600,
        height: 140,
        fontSize: 64,
        fontWeight: 900,
        color: "#222222",
        letterSpacing: -2,
      },
      0,
      230,
    ),
    layer(
      "object3d",
      {
        name: "Torus / glass",
        object: "torus",
        width: 300,
        height: 300,
        depth: 120,
        motion: {
          preset: "sway",
          amplitude: 20,
          cycles: 1,
          phase: 0,
          axis: "y",
        },
      },
      -155,
      -80,
    ),
    layer(
      "object3d",
      {
        name: "Prism / glass",
        object: "prism",
        width: 200,
        height: 270,
        depth: 170,
      },
      185,
      -80,
    ),
    layer(
      "object3d",
      { name: "Sphere / glass", width: 180, height: 180, depth: 180 },
      80,
      -290,
    ),
    layer(
      "marks",
      {
        name: "Specimen label",
        mark: "label",
        width: 540,
        height: 50,
        label: "FIG.002 — REFRACTION INDEX / n = 1.50",
        color: "#222222",
      },
      0,
      -450,
    ),
  );
  return p;
}
export function glassType(): Project {
  const p = base("Glass — Sliced type 003", "#090b0c");
  p.view.mode = "2d";
  p.canvas.environment = "night";
  p.layers.push(
    layer("marks", {
      name: "Fine grid",
      mark: "grid",
      width: 720,
      height: 900,
      color: "#383c40",
      spacing: 50,
    }),
    layer(
      "text",
      {
        name: "Experiment number",
        text: "MATERIAL STUDIES / 003\nLIGHT IN FRAGMENTS",
        width: 660,
        height: 85,
        fontSize: 19,
        letterSpacing: 2,
        lineHeight: 1.5,
      },
      0,
      360,
    ),
    layer(
      "shape",
      { name: "Cyan signal", width: 690, height: 85, fill: "#36edee" },
      0,
      -5,
    ),
    layer(
      "type3d",
      {
        name: "Sliced / GLASS",
        text: "GLASS",
        fontSize: 155,
        extrusion: 50,
        slices: 7,
        sliceGap: 9,
        sliceOffset: 6,
        material: {
          ...materialPreset("glass"),
          roughness: 0.12,
          thickness: 1.5,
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
      20,
    ),
    layer(
      "text",
      {
        name: "Footer",
        text: "TRANSMISSION 1.00\nDISPERSION 0.12\nSTRATA / MOTION LAB",
        width: 640,
        height: 120,
        fontSize: 20,
        letterSpacing: 2,
        lineHeight: 1.5,
      },
      0,
      -340,
    ),
  );
  return p;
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
