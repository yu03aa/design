import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import fontJson from "three/examples/fonts/helvetiker_bold.typeface.json";
import type { Layer } from "../model/project";
const font = new FontLoader().parse(fontJson);
export function objectGeometry(
  l: Extract<Layer, { kind: "object3d" }>,
): THREE.BufferGeometry {
  const w = l.width / 100,
    h = l.height / 100,
    d = l.depth / 100;
  switch (l.object) {
    case "sphere":
      return new THREE.SphereGeometry(0.5, 64, 40).scale(w, h, d);
    case "torus":
      return new THREE.TorusGeometry(0.36, 0.14, 24, 72).scale(w, h, d * 2);
    case "box":
      return new THREE.BoxGeometry(w, h, d);
    case "prism":
      return new THREE.CylinderGeometry(w / 2, w / 2, h, 3).scale(1, 1, d / w);
    case "cylinder":
      return new THREE.CylinderGeometry(w / 2, w / 2, h, 64).scale(1, 1, d / w);
    case "capsule":
      return new THREE.CapsuleGeometry(
        Math.min(w / 2, h / 2),
        Math.max(0.001, h - w),
        12,
        40,
      ).scale(1, 1, d / w);
    case "ring":
      return new THREE.TorusGeometry(0.43, 0.07, 16, 72).scale(w, h, d * 5);
  }
}
interface Vertex {
  p: THREE.Vector3;
  n: THREE.Vector3;
  uv: THREE.Vector2;
}
function clip(vertices: Vertex[], y: number, above: boolean): Vertex[] {
  const out: Vertex[] = [];
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i],
      b = vertices[(i + 1) % vertices.length];
    const insideA = above ? a.p.y >= y : a.p.y <= y,
      insideB = above ? b.p.y >= y : b.p.y <= y;
    if (insideA) out.push(a);
    if (insideA !== insideB) {
      const t = (y - a.p.y) / (b.p.y - a.p.y);
      out.push({
        p: a.p.clone().lerp(b.p, t),
        n: a.n.clone().lerp(b.n, t).normalize(),
        uv: a.uv.clone().lerp(b.uv, t),
      });
    }
  }
  return out;
}
export function textGeometries(
  l: Extract<Layer, { kind: "type3d" }>,
): THREE.BufferGeometry[] {
  const text = [...l.text].map((c) => (font.data.glyphs[c] ? c : "?")).join("");
  const geometry = new TextGeometry(text || " ", {
    font,
    size: l.fontSize / 100,
    depth: l.extrusion / 100,
    curveSegments: 8,
    bevelEnabled: l.bevel > 0,
    bevelThickness: l.bevel / 100,
    bevelSize: l.bevel / 100,
    bevelSegments: 2,
  });
  geometry.computeBoundingBox();
  geometry.center();
  if (l.slices <= 1 || !geometry.attributes.position.count) return [geometry];
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const position = geometry.attributes.position,
    normal = geometry.attributes.normal,
    uv = geometry.attributes.uv;
  const result: THREE.BufferGeometry[] = [];
  for (let s = 0; s < l.slices; s++) {
    const low = THREE.MathUtils.lerp(box.min.y, box.max.y, s / l.slices),
      high = THREE.MathUtils.lerp(box.min.y, box.max.y, (s + 1) / l.slices);
    const ps: number[] = [],
      ns: number[] = [],
      uvs: number[] = [];
    for (let i = 0; i < position.count; i += 3) {
      const tri: Vertex[] = [0, 1, 2].map((k) => ({
        p: new THREE.Vector3().fromBufferAttribute(position, i + k),
        n: new THREE.Vector3().fromBufferAttribute(normal, i + k),
        uv: new THREE.Vector2(uv.getX(i + k), uv.getY(i + k)),
      }));
      const polygon = clip(clip(tri, low, true), high, false);
      for (let j = 1; j < polygon.length - 1; j++)
        for (const v of [polygon[0], polygon[j], polygon[j + 1]]) {
          ps.push(
            v.p.x + ((s % 2 ? 1 : -1) * l.sliceOffset) / 200,
            v.p.y + ((s - (l.slices - 1) / 2) * l.sliceGap) / 100,
            v.p.z,
          );
          ns.push(v.n.x, v.n.y, v.n.z);
          uvs.push(v.uv.x, v.uv.y);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(ns, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.computeBoundingSphere();
    result.push(g);
  }
  geometry.dispose();
  return result;
}
