import { silkBackdrop } from "./monochrome";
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
  l.transform = { ...l.transform, position: [x, y, 0] };
  return l;
}
const mono = '"JetBrains Mono", monospace',
  sans = '"Inter", sans-serif',
  jp = '"Noto Sans JP", "Hiragino Sans", sans-serif';
const motion = (
  preset: Layer["motion"]["preset"],
  amplitude: number,
  axis: Layer["motion"]["axis"] = "y",
  phase = 0,
  cycles = 1,
): Layer["motion"] => ({ preset, amplitude, axis, phase, cycles });
function base(
  name: string,
  width: number,
  height: number,
  aspect: Project["canvas"]["aspect"],
  color: string,
): Project {
  return {
    version: 1,
    name,
    canvas: {
      width,
      height,
      aspect,
      color,
      environment: "studio",
      intensity: 1,
    },
    loop: { duration: 4, fps: 15 },
    view: { mode: "explode", depth: 60, breathe: 0 },
    camera: { motion: "static", amount: 0 },
    layers: [layer("background", { color })],
  };
}
const glass = (
  ior: number,
  thickness: number,
  roughness: number,
  dispersion: number,
  tint = "#ffffff",
) => ({
  ...materialPreset("glass"),
  color: "#ffffff",
  tintColor: tint,
  autoThickness: false,
  ior,
  thickness: thickness / 100,
  roughness,
  dispersion,
});
export function explodePoster(): Project {
  const p = base("Explode Poster", 1080, 1350, "4:5", "#000000");
  p.canvas.environment = "night";
  p.loop.duration = 3;
  p.view.depth = 80;
  p.view.breatheAmplitude = 10;
  p.camera = { motion: "orbitSwing", amount: 6 };
  p.layers.push(
    layer("marks", {
      name: "Grid",
      mark: "grid",
      width: 960,
      height: 1200,
      spacing: 80,
      lineWidth: 2,
      color: "#2e2e2e",
    }),
    layer("marks", {
      name: "Corner Frame",
      mark: "cornerFrame",
      width: 1008,
      height: 1278,
      cornerArm: 56,
      lineWidth: 4,
      color: "#ff4a1c",
    }),
    layer(
      "text",
      {
        name: "Kanji",
        text: "積\n層",
        fontFamily: jp,
        fontSize: 460,
        fontWeight: 900,
        width: 460,
        height: 846,
        lineHeight: 0.92,
        letterSpacing: 0,
        align: "center",
        color: "#ff4a1c",
        motion: motion("float", 10),
      },
      235,
      -90,
    ),
    layer(
      "marks",
      {
        name: "Crosshair",
        mark: "crosshair",
        style: "circleTicks",
        ringRadii: [260],
        width: 600,
        height: 600,
        spacing: 15,
        lineWidth: 3,
        color: "#efebe3",
        opacity: 0.7,
        motion: motion("sway", 8, "z"),
      },
      -60,
      150,
    ),
    layer(
      "object3d",
      {
        name: "Glass Sphere",
        object: "sphere",
        width: 420,
        height: 420,
        depth: 420,
        z: 40,
        material: glass(1.45, 160, 0.03, 0.35),
        motion: motion("float", 28, "y", 0.25),
      },
      -60,
      150,
    ),
    layer(
      "object3d",
      {
        name: "Chrome Ring",
        innerDiameter: 500,
        object: "ring",
        width: 540,
        height: 540,
        depth: 16,
        z: 60,
        material: materialPreset("chrome"),
        motion: motion("spin", 1, "y"),
      },
      -60,
      150,
    ),
    layer(
      "text",
      {
        name: "Logotype",
        text: "KŌSŌ",
        fontFamily: sans,
        fontSize: 168,
        fontWeight: 900,
        width: 497,
        height: 121,
        letterSpacing: -3.36,
        color: "#efebe3",
        motion: motion("depthBreathing", 30, "z", 0.25),
      },
      -230,
      -470,
    ),
    layer(
      "text",
      {
        name: "Studio Line",
        text: "CREATIVE TECH STUDIO\nA NEW LAYER OF DEPTH.",
        fontFamily: mono,
        fontSize: 24,
        fontWeight: 500,
        width: 363,
        height: 64,
        letterSpacing: 2.88,
        lineHeight: 1.35,
        color: "#ff4a1c",
      },
      -297,
      -588,
    ),
    layer(
      "marks",
      {
        name: "Barcode",
        mark: "barcode",
        width: 240,
        height: 72,
        label: "STRATA-0001",
        color: "#efebe3",
        seed: 7,
      },
      -360,
      575,
    ),
    layer(
      "text",
      {
        name: "Tech Block",
        text: "LAYERS 12\nDEPTH 080 PX\nLOOP 3.0 S / 15 FPS",
        fontFamily: mono,
        fontSize: 15,
        fontWeight: 500,
        letterSpacing: 1.5,
        lineHeight: 1.6,
        width: 205,
        height: 72,
        color: "#ff4a1c",
        motion: motion("blink", 70, "y", 0, 3),
      },
      -376,
      479,
    ),
    layer(
      "text",
      {
        name: "Katakana Tag",
        text: "ストラタ",
        fontFamily: jp,
        fontSize: 64,
        fontWeight: 800,
        width: 266,
        height: 64,
        letterSpacing: 2.56,
        align: "center",
        color: "#ff4a1c",
        motion: motion("drift", 16, "x", 0.5),
      },
      340,
      570,
    ),
  );
  p.layers[6].transform.rotation = [-72, 0, 16];
  return p;
}
export function calibration(): Project {
  const p = base("Glass Calibration Chart", 1920, 1080, "16:9", "#ece6d6");
  p.view.mode = "2d";
  p.view.depth = 30;
  p.camera = { motion: "parallaxDrift", amount: 48 };
  p.layers.push(
    layer(
      "marks",
      {
        name: "Stripes",
        mark: "grid",
        style: "hatch",
        angle: 45,
        spacing: 64,
        lineWidth: 32,
        width: 461,
        height: 820,
        color: "#14130f",
      },
      -595,
      0,
    ),
    layer("marks", {
      name: "Grid",
      mark: "grid",
      width: 1920,
      height: 1080,
      spacing: 60,
      lineWidth: 2,
      color: "#d3ccb9",
    }),
    layer("marks", {
      name: "Corner Frame",
      mark: "cornerFrame",
      width: 1840,
      height: 1000,
      cornerArm: 160,
      lineWidth: 3,
      color: "#c65a3c",
    }),
    layer(
      "marks",
      {
        name: "Registration",
        mark: "registration",
        ringRadii: [300, 340, 380],
        width: 820,
        height: 820,
        lineWidth: 2,
        color: "#14130f",
        majorColor: "#c65a3c",
        motion: motion("spin", 1, "z"),
      },
      456,
      76,
    ),
    layer(
      "marks",
      {
        name: "Crosshair",
        mark: "crosshair",
        style: "crossTicks",
        gap: 48,
        width: 1500,
        height: 800,
        lineWidth: 2,
        spacing: 12,
        color: "#14130f",
      },
      0,
      -30,
    ),
    layer(
      "marks",
      {
        name: "Ruler",
        mark: "ruler",
        width: 1300,
        height: 36,
        spacing: 10,
        lineWidth: 2,
        color: "#14130f",
        motion: motion("drift", 40, "x"),
      },
      250,
      480,
    ),
    layer(
      "marks",
      {
        name: "Label · Title",
        mark: "label",
        label: "CALIBRATION CHART",
        width: 277,
        height: 22,
        fontSize: 22,
        tracking: 3.08,
        fontFamily: mono,
        color: "#14130f",
      },
      -687,
      -478,
    ),
    layer(
      "marks",
      {
        name: "Label · Mod",
        mark: "label",
        label: "0°    45°    90°          MOD. 04",
        width: 537,
        height: 22,
        fontSize: 22,
        tracking: 3.08,
        fontFamily: mono,
        color: "#14130f",
      },
      558,
      -478,
    ),
    layer(
      "object3d",
      {
        name: "Glass Prism",
        object: "prism",
        width: 560,
        height: 150,
        depth: 150,
        z: 40,
        material: glass(1.52, 200, 0.02, 0.8),
        motion: motion("sway", 6, "z"),
      },
      36,
      248,
    ),
    layer(
      "object3d",
      {
        name: "Glass Sphere",
        object: "sphere",
        width: 440,
        height: 440,
        depth: 440,
        z: 20,
        material: glass(1.5, 160, 0.02, 0.3),
        motion: motion("float", 18, "y", 0.33),
      },
      456,
      76,
    ),
    layer(
      "object3d",
      {
        name: "Glass Torus",
        object: "torus",
        width: 560,
        height: 412,
        depth: 156,
        z: 60,
        material: glass(1.45, 90, 0.05, 0.5, "#f4f8f8"),
        motion: motion("spin", 1, "z"),
      },
      240,
      -173,
    ),
  );
  p.layers[9].transform.rotation = [20, 0, 34];
  p.layers[11].transform.rotation = [-50, 0, 14];
  return p;
}
export function glassType(): Project {
  const p = base("Glass Type", 1080, 1440, "3:4", "#000000");
  p.canvas.intensity = 1.2;
  p.camera = { motion: "dollyBreathe", amount: 4 };
  const shifts = [0, 24, -12, 36, -24, 12, 0];
  p.layers.push(
    layer("image", {
      name: "Haze",
      src: silkBackdrop(),
      width: 1080,
      height: 1440,
      opacity: 0.9,
      displacement: 0,
      motion: motion("drift", 20, "x"),
    }),
    layer(
      "marks",
      {
        name: "Label · Fig",
        mark: "label",
        label: "FIG. 07\nSLICED GLASS",
        width: 277,
        height: 52,
        fontFamily: mono,
        fontSize: 18,
        tracking: 1.8,
        color: "#f4f4f4",
      },
      -341,
      634,
    ),
    layer(
      "shape",
      {
        name: "Cyan Bar A",
        width: 760,
        height: 30,
        fill: "#2fd0e3",
        opacity: 0.92,
        motion: motion("drift", 14, "x", 0.5),
      },
      -20,
      160,
    ),
    layer(
      "shape",
      {
        name: "Cyan Bar B",
        width: 700,
        height: 30,
        fill: "#2fd0e3",
        opacity: 0.92,
        motion: motion("drift", 14, "x"),
      },
      30,
      -155,
    ),
    ...(["STR", "ATA"] as const).map((text, i) =>
      layer(
        "type3d",
        {
          name: i ? "Type Lower" : "Type Upper",
          text,
          fontSize: 330,
          capHeight: 240,
          extrusion: 140,
          bevel: 6,
          slices: 7,
          sliceGap: 6,
          sliceOffset: 0,
          sliceOffsets: shifts.map((v) => (i && v ? -v : v)),
          maxWidth: 852,
          z: i ? 60 : 30,
          material: glass(1.5, 140, 0.02, 0.4),
          motion: motion("wave", 20, "x", i * 0.5),
        },
        0,
        i ? -190 : 230,
      ),
    ),
    layer(
      "marks",
      {
        name: "Crosshair",
        mark: "crosshair",
        style: "cross",
        gap: 16,
        width: 96,
        height: 96,
        lineWidth: 2,
        color: "#f4f4f4",
      },
      330,
      560,
    ),
    layer(
      "marks",
      {
        name: "Label · Index",
        mark: "label",
        label: "STRATA / 07",
        width: 139,
        height: 18,
        fontFamily: mono,
        fontSize: 18,
        tracking: 1.8,
        color: "#f4f4f4",
      },
      411,
      -650,
    ),
  );
  return p;
}
export const templates = [
  {
    id: "explode",
    title: "Explode Poster",
    description: "Typography, glass and chrome in depth.",
    create: explodePoster,
  },
  {
    id: "calibration",
    title: "Glass Calibration Chart",
    description: "Precision marks seen through refractive glass.",
    create: calibration,
  },
  {
    id: "glass",
    title: "Glass Type",
    description: "Sliced STR / ATA with cyan refraction.",
    create: glassType,
  },
];
