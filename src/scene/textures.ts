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
    const lines = layer.text.split("\n");
    ctx.textBaseline = "alphabetic";
    const metrics = lines.map((text) => ctx.measureText(text));
    const ascent = Math.max(...metrics.map((m) => m.actualBoundingBoxAscent)),
      descent = Math.max(...metrics.map((m) => m.actualBoundingBoxDescent));
    const inkHeight = Math.max(
      1,
      (lines.length - 1) * layer.fontSize * layer.lineHeight + ascent + descent,
    );
    const inkWidth = Math.max(
      1,
      ...lines.map(
        (text, i) =>
          metrics[i].width +
          Math.max(0, [...text].length - 1) * layer.letterSpacing,
      ),
    );
    const sx = Math.min(1, w / inkWidth),
      sy = Math.min(1, h / inkHeight);
    ctx.save();
    ctx.scale(sx, sy);
    const x =
      layer.align === "center"
        ? w / sx / 2
        : layer.align === "right"
          ? w / sx
          : 0;
    lines.forEach((line, i) =>
      trackedText(
        ctx,
        line,
        x,
        ascent + i * layer.fontSize * layer.lineHeight,
        layer.letterSpacing,
        layer.align,
      ),
    );
    ctx.restore();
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
    } else if (layer.shape === "vignette") {
      const g = ctx.createRadialGradient(
        w / 2,
        h / 2,
        0,
        w / 2,
        h / 2,
        Math.hypot(w, h) / 2,
      );
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, layer.fill);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (layer.shape === "stripes") {
      ctx.save();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(((layer.stripeAngle ?? 45) * Math.PI) / 180);
      const radius = Math.hypot(w, h);
      for (let x = -radius; x < radius; x += layer.stripePitch ?? 24)
        ctx.fillRect(x, -radius, layer.stripeWidth ?? 12, radius * 2);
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
    if (layer.label) {
      ctx.fillStyle = layer.labelColor ?? "#ffffff";
      ctx.font = "700 18px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(layer.label, w / 2, h / 2);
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
        if (layer.style === "hatch") {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, w, h);
          ctx.clip();
          ctx.translate(w / 2, h / 2);
          ctx.rotate(((layer.angle ?? 45) * Math.PI) / 180);
          const r = Math.hypot(w, h);
          for (let x = -r; x < r; x += layer.spacing)
            ctx.fillRect(x, -r, layer.lineWidth, r * 2);
          ctx.restore();
          break;
        }
        if (layer.style === "dots") {
          for (let x = 0; x < w; x += layer.spacing)
            for (let y = 0; y < h; y += layer.spacing)
              ctx.fillRect(x, y, layer.lineWidth, layer.lineWidth);
          break;
        }
        for (let x = 1, i = 0; x < w; x += layer.spacing, i++) {
          ctx.lineWidth = i % 5 ? layer.lineWidth : layer.lineWidth * 2;
          ctx.strokeStyle =
            i % 5 ? layer.color : (layer.majorColor ?? layer.color);
          line(x, 0, x, h);
        }
        for (let y = 1, i = 0; y < h; y += layer.spacing, i++) {
          ctx.lineWidth = i % 5 ? layer.lineWidth : layer.lineWidth * 2;
          ctx.strokeStyle =
            i % 5 ? layer.color : (layer.majorColor ?? layer.color);
          line(0, y, w, y);
        }
        break;
      case "crosshair":
        if (!layer.ringRadii) {
          const gap = (layer.gap ?? 0) / 2;
          line(0, h / 2, w / 2 - gap, h / 2);
          line(w / 2 + gap, h / 2, w, h / 2);
          line(w / 2, 0, w / 2, h / 2 - gap);
          line(w / 2, h / 2 + gap, w / 2, h);
          if (layer.style === "crossTicks" || layer.spacing <= 10)
            for (let i = 0; i < Math.max(w, h); i += layer.spacing) {
              if (i < w) line(i, h / 2 - 4, i, h / 2 + 4);
              if (i < h) line(w / 2 - 4, i, w / 2 + 4, i);
            }
        }
        if (w > 20 && layer.style !== "cross" && layer.style !== "crossTicks")
          for (const r of layer.ringRadii ?? [Math.min(w, h) * 0.28]) {
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
            ctx.stroke();
          }
        break;
      case "registration":
        if (layer.ringRadii) {
          layer.ringRadii.forEach((r, i) => {
            ctx.strokeStyle = i
              ? (layer.majorColor ?? layer.color)
              : layer.color;
            ctx.lineWidth = i ? layer.lineWidth * 2 : layer.lineWidth;
            ctx.beginPath();
            ctx.arc(
              w / 2,
              h / 2,
              r,
              i ? -Math.PI / 18 : 0,
              i ? Math.PI / 2 : Math.PI * 2,
            );
            ctx.stroke();
          });
          cross(w / 2, h / 2, 24);
          break;
        }
        for (const x of [20, w - 20])
          for (const y of [20, h - 20]) {
            cross(x, y, (layer.registrationSize ?? 28) / 2);
            ctx.beginPath();
            ctx.arc(x, y, layer.registrationSize ? 11 : 8, 0, Math.PI * 2);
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
        const n = layer.cornerArm ?? Math.min(w, h) * 0.12;
        for (const x of [1, w - 1])
          for (const y of [1, h - 1]) {
            line(x, y, x === 1 ? n : w - n, y);
            line(x, y, x, y === 1 ? n : h - n);
          }
        break;
      }
      case "label": {
        const size = layer.fontSize ?? Math.min(22, h * 0.5);
        ctx.font = `500 ${size}px ${layer.fontFamily ?? '"JetBrains Mono", monospace'}`;
        ctx.textBaseline = "middle";
        const lines = layer.label.split("\n");
        lines.forEach((text, i) =>
          trackedText(
            ctx,
            text,
            0,
            h / 2 + (i - (lines.length - 1) / 2) * size * 1.45,
            layer.tracking ?? 0,
            "left",
          ),
        );
        break;
      }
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

export function planeShadowTexture(
  source: THREE.CanvasTexture,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  const image = source.image as HTMLCanvasElement;
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d")!;
  ctx.filter = "blur(36px)";
  ctx.drawImage(image, 0, 0);
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
