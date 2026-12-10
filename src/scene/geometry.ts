import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import fontJson from "three/examples/fonts/helvetiker_bold.typeface.json";
import { RoundedBoxGeometry } from "three-stdlib";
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
      return new RoundedBoxGeometry(
        w,
        h,
        d,
        3,
        Math.min(0.04, w / 4, h / 4, d / 4),
      );
    case "prism": {
      const shape = new THREE.Shape();
      shape.moveTo(-w / 2, -d / 2);
      shape.lineTo(w / 2, -d / 2);
      shape.lineTo(0, d / 2);
      shape.closePath();
      const bevel = Math.min(0.03, w / 6, h / 6, d / 6);
      return new THREE.ExtrudeGeometry(shape, {
        depth: Math.max(0.01, h - 2 * bevel),
        bevelEnabled: true,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 3,
        steps: 1,
      })
        .rotateX(-Math.PI / 2)
        .center();
    }
    case "cylinder":
      return new THREE.CylinderGeometry(w / 2, w / 2, h, 64).scale(1, 1, d / w);
    case "capsule":
      return new THREE.CapsuleGeometry(
        Math.min(w / 2, h / 2),
        Math.max(0.001, h - w),
        12,
        40,
      ).scale(1, 1, d / w);
    case "ring": {
      const inner = Math.min(
        w - 0.01,
        (l.innerDiameter ?? l.width * 0.86) / 100,
      );
      const tube = (w - inner) / 4;
      return new THREE.TorusGeometry((w + inner) / 4, tube, 24, 96).scale(
        1,
        h / w,
        d / (tube * 2),
      );
    }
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
/** Close horizontal cuts so refractive bands have actual solid cross sections. */
function capVertices(
  segments: [THREE.Vector3, THREE.Vector3][],
  y: number,
  normalY: number,
): Vertex[] {
  const key = (p: THREE.Vector3) =>
    `${Math.round(p.x * 1e6)},${Math.round(p.z * 1e6)}`;
  const edges = new Map<string, Set<string>>(),
    points = new Map<string, THREE.Vector3>();
  for (const [a, b] of segments) {
    const ka = key(a),
      kb = key(b);
    if (ka === kb) continue;
    points.set(ka, a);
    points.set(kb, b);
    if (!edges.has(ka)) edges.set(ka, new Set());
    if (!edges.has(kb)) edges.set(kb, new Set());
    edges.get(ka)!.add(kb);
    edges.get(kb)!.add(ka);
  }
  const vertices: Vertex[] = [];
  for (const [start, neighbors] of edges) {
    while (neighbors.size) {
      const loop: THREE.Vector2[] = [];
      let cursor = start;
      do {
        const p = points.get(cursor)!;
        loop.push(new THREE.Vector2(p.x, p.z));
        const next = edges.get(cursor)?.values().next().value;
        if (next === undefined) break;
        edges.get(cursor)!.delete(next);
        edges.get(next)!.delete(cursor);
        cursor = next;
      } while (cursor !== start && loop.length <= points.size);
      if (cursor !== start || loop.length < 3) continue;
      for (const indices of THREE.ShapeUtils.triangulateShape(loop, [])) {
        const triangle = indices.map(
          (i) => new THREE.Vector3(loop[i].x, y, loop[i].y),
        );
        const cross = triangle[1]
          .clone()
          .sub(triangle[0])
          .cross(triangle[2].clone().sub(triangle[0]));
        if (Math.abs(cross.y) < 1e-10) continue;
        if (cross.y * normalY < 0)
          [triangle[1], triangle[2]] = [triangle[2], triangle[1]];
        triangle.forEach((p) =>
          vertices.push({
            p,
            n: new THREE.Vector3(0, normalY, 0),
            uv: new THREE.Vector2(p.x, p.z),
          }),
        );
      }
    }
  }
  return vertices;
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
    bevelSegments: 4,
  });
  geometry.computeBoundingBox();
  geometry.center();
  geometry.computeBoundingBox();
  if (l.capHeight) {
    const height = geometry.boundingBox!.max.y - geometry.boundingBox!.min.y;
    geometry.scale(1, l.capHeight / 100 / Math.max(0.001, height), 1);
  }
  if (l.maxWidth) {
    const width = geometry.boundingBox!.max.x - geometry.boundingBox!.min.x;
    const available = Math.max(
      0.1,
      (l.maxWidth -
        Math.max(
          Math.abs(l.sliceOffset) * 4,
          ...(l.sliceOffsets ?? []).map(Math.abs),
        ) *
          2 -
        (l.motion.preset === "wave" ? Math.abs(l.motion.amplitude) * 2 : 0)) /
        100,
    );
    if (width > available) geometry.scale(available / width, 1, 1);
  }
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
    const lowerEdges: [THREE.Vector3, THREE.Vector3][] = [],
      upperEdges: [THREE.Vector3, THREE.Vector3][] = [];
    const push = (v: Vertex) => {
      ps.push(
        v.p.x +
          (l.sliceOffsets
            ? (l.sliceOffsets[s] ?? 0) / 100
            : l.slicePattern === "staggered"
              ? (Math.sin(s * 1.7) * l.sliceOffset) / 100
              : ((s % 2 ? 1 : -1) * l.sliceOffset) / 200),
        v.p.y + ((s - (l.slices - 1) / 2) * l.sliceGap) / 100,
        v.p.z,
      );
      ns.push(v.n.x, v.n.y, v.n.z);
      uvs.push(v.uv.x, v.uv.y);
    };
    for (let i = 0; i < position.count; i += 3) {
      const tri: Vertex[] = [0, 1, 2].map((k) => ({
        p: new THREE.Vector3().fromBufferAttribute(position, i + k),
        n: new THREE.Vector3().fromBufferAttribute(normal, i + k),
        uv: new THREE.Vector2(uv.getX(i + k), uv.getY(i + k)),
      }));
      const polygon = clip(clip(tri, low, true), high, false);
      polygon.forEach((v, j) => {
        const b = polygon[(j + 1) % polygon.length];
        if (Math.abs(v.p.y - low) < 1e-7 && Math.abs(b.p.y - low) < 1e-7)
          lowerEdges.push([v.p, b.p]);
        if (Math.abs(v.p.y - high) < 1e-7 && Math.abs(b.p.y - high) < 1e-7)
          upperEdges.push([v.p, b.p]);
      });
      for (let j = 1; j < polygon.length - 1; j++)
        for (const v of [polygon[0], polygon[j], polygon[j + 1]]) push(v);
    }
    if (s > 0) capVertices(lowerEdges, low, -1).forEach(push);
    if (s < l.slices - 1) capVertices(upperEdges, high, 1).forEach(push);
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
