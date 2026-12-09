import * as THREE from "three";
import type { Layer, Project } from "../model/project";
type FlatLayer = Extract<
  Layer,
  { kind: "background" | "text" | "shape" | "marks" }
>;
export function planeSize(layer: Layer, project: Project): [number, number] {
  if (layer.kind === "background")
    return [project.canvas.width, project.canvas.height];
  if ("width" in layer) return [layer.width, layer.height];
  return [500, 200];
}
function trackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: CanvasTextAlign,
) {
  const chars = [...text],
    total =
      chars.reduce((n, ch) => n + ctx.measureText(ch).width, 0) +
      Math.max(0, chars.length - 1) * spacing;
  let cursor =
    x - (align === "center" ? total / 2 : align === "right" ? total : 0);
  for (const ch of chars) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
}
export function drawLayerTexture(
  layer: FlatLayer,
  project: Project,
): THREE.CanvasTexture {
  const [w, h] = planeSize(layer, project),
    ratio = Math.min(2, 4096 / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * ratio);
  canvas.height = Math.ceil(h * ratio);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(ratio, ratio);
  if (layer.kind === "background") {
    ctx.fillStyle = layer.color;
    ctx.fillRect(0, 0, w, h);
  }
  if (layer.kind === "text") {
    ctx.fillStyle = layer.color;
    ctx.font = `${layer.fontWeight} ${layer.fontSize}px ${layer.fontFamily}`;
    ctx.textBaseline = "top";
    const x =
      layer.align === "center" ? w / 2 : layer.align === "right" ? w : 0;
    layer.text
      .split("\n")
      .forEach((line, i) =>
        trackedText(
          ctx,
          line,
          x,
          i * layer.fontSize * layer.lineHeight,
          layer.letterSpacing,
          layer.align,
        ),
      );
  }
  if (layer.kind === "shape") {
    ctx.fillStyle = layer.fill;
    ctx.strokeStyle = layer.stroke;
    ctx.lineWidth = layer.strokeWidth;
    const inset = layer.strokeWidth / 2;
    ctx.beginPath();
    if (layer.shape === "ellipse")
      ctx.ellipse(
        w / 2,
        h / 2,
        Math.max(0.1, w / 2 - inset),
        Math.max(0.1, h / 2 - inset),
        0,
        0,
        Math.PI * 2,
      );
    else if (layer.shape === "line") {
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
    } else if (layer.shape === "polygon" || layer.shape === "star") {
      const count = layer.sides * (layer.shape === "star" ? 2 : 1);
      for (let i = 0; i < count; i++) {
        const angle = (i * Math.PI * 2) / count - Math.PI / 2,
          r = layer.shape === "star" && i % 2 ? 0.45 : 1;
        const x = w / 2 + (w / 2 - inset) * Math.cos(angle) * r,
          y = h / 2 + (h / 2 - inset) * Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    } else if (layer.shape === "stripes") {
      ctx.save();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      for (let x = -h; x < w + h; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 12, 0);
        ctx.lineTo(x + h + 12, h);
        ctx.lineTo(x + h, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else
      ctx.rect(
        inset,
        inset,
        Math.max(0, w - 2 * inset),
        Math.max(0, h - 2 * inset),
      );
    if (layer.shape !== "line") ctx.fill();
    if (layer.strokeWidth > 0) ctx.stroke();
    if (layer.shape === "line" && !layer.strokeWidth) {
      ctx.strokeStyle = layer.fill;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  if (layer.kind === "marks") {
    ctx.strokeStyle = layer.color;
    ctx.fillStyle = layer.color;
    ctx.lineWidth = layer.lineWidth;
    const line = (x: number, y: number, a: number, b: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(a, b);
      ctx.stroke();
    };
    const cross = (x: number, y: number, size = 14) => {
      line(x - size, y, x + size, y);
      line(x, y - size, x, y + size);
    };
    switch (layer.mark) {
      case "grid":
        for (let x = 1; x < w; x += layer.spacing) line(x, 0, x, h);
        for (let y = 1; y < h; y += layer.spacing) line(0, y, w, y);
        break;
      case "crosshair":
        cross(w / 2, h / 2, Math.min(w, h) / 2);
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.28, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case "registration":
        for (const x of [20, w - 20])
          for (const y of [20, h - 20]) {
            cross(x, y);
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.stroke();
          }
        cross(w / 2, h / 2);
        break;
      case "ruler":
        ctx.font = "10px monospace";
        line(0, h - 1, w, h - 1);
        for (let x = 0, i = 0; x < w; x += layer.spacing, i++) {
          line(x + 1, h, x + 1, h - (i % 5 ? 12 : 26));
          if (i % 5 === 0) ctx.fillText(String(i * 10), x + 4, h - 32);
        }
        break;
      case "barcode": {
        let x = 0,
          i = 0;
        while (x < w) {
          const bar = 1 + ((i * 7 + 3) % 5);
          ctx.fillRect(x, 0, bar, h - 17);
          x += bar + 1 + (i % 3);
          i++;
        }
        ctx.font = "11px monospace";
        ctx.fillText(layer.label, 0, h - 2);
        break;
      }
      case "cornerFrame": {
        const n = Math.min(w, h) * 0.12;
        for (const x of [1, w - 1])
          for (const y of [1, h - 1]) {
            line(x, y, x === 1 ? n : w - n, y);
            line(x, y, x, y === 1 ? n : h - n);
          }
        break;
      }
      case "label":
        ctx.font = `${Math.min(22, h * 0.5)}px monospace`;
        ctx.textBaseline = "middle";
        ctx.fillText(layer.label, 0, h / 2);
        break;
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
export function blending(mode: Layer["blend"]) {
  return mode === "add"
    ? THREE.AdditiveBlending
    : mode === "multiply"
      ? THREE.MultiplyBlending
      : THREE.NormalBlending;
}
