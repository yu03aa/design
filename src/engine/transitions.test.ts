import { expect, it } from "vitest";
import * as THREE from "three";
import { layerTransition } from "./transitions";
import { glassType, calibration, explodePoster } from "../templates";
import { applyLayerPose } from "./sceneMath";
import { textGeometries } from "../scene/geometry";

it("interpolates every layer together over 600ms without overshoot", () => {
  expect(layerTransition(0, 0, 10, 0, 1)).toBe(0);
  expect(layerTransition(0.3, 0, 10, 0, 1)).toBeCloseTo(0.5, 4);
  expect(layerTransition(0.3, 9, 10, 0, 1)).toBeCloseTo(0.5, 4);
  expect(layerTransition(0.6, 0, 10, 0, 1)).toBe(1);
  expect(layerTransition(0.6, 0, 10, 1, 0)).toBe(0);
});
it("glass type bands loop exactly at 0/1 and stay inside a document width envelope", () => {
  const p = glassType(),
    layer = p.layers.find((l) => l.kind === "type3d")!;
  if (layer.kind !== "type3d") throw new Error();
  const root = new THREE.Group(),
    geometries = textGeometries(layer);
  geometries.forEach((g, i) => {
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    mesh.userData.sliceIndex = i;
    root.add(mesh);
  });
  applyLayerPose(root, layer, p.layers.indexOf(layer), p, 0, 0);
  const positions = root.children.map((c) => c.position.toArray());
  applyLayerPose(root, layer, p.layers.indexOf(layer), p, 1, 0);
  expect(root.children.map((c) => c.position.toArray())).toEqual(positions);
  for (let i = 0; i < 45; i++) {
    applyLayerPose(root, layer, p.layers.indexOf(layer), p, i / 45, 0);
    root.updateWorldMatrix(true, true);
    const size = new THREE.Box3()
      .setFromObject(root)
      .getSize(new THREE.Vector3());
    expect(size.x * 100).toBeLessThanOrEqual(layer.maxWidth! + 0.001);
  }
  geometries.forEach((g) => g.dispose());
});
it("keeps the v1 art-directed layer order, dimensions and glass offsets", () => {
  const a = explodePoster(),
    b = calibration(),
    c = glassType();
  expect([a.layers.length, b.layers.length, c.layers.length]).toEqual([
    12, 12, 9,
  ]);
  expect([
    a.canvas.width,
    a.canvas.height,
    a.view.depth,
    a.camera.amount,
  ]).toEqual([1080, 1350, 80, 6]);
  expect([
    b.canvas.width,
    b.canvas.height,
    b.view.mode,
    b.camera.amount,
  ]).toEqual([1920, 1080, "2d", 48]);
  expect(
    c.layers.filter((l) => l.kind === "type3d").map((l) => l.sliceOffsets),
  ).toEqual([
    [0, 24, -12, 36, -24, 12, 0],
    [0, -24, 12, -36, 24, -12, 0],
  ]);
});
