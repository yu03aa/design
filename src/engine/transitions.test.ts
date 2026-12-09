import { expect, it } from "vitest";
import * as THREE from "three";
import { layerTransition } from "./transitions";
import { glassType, calibration, explodePoster } from "../templates";
import { applyLayerPose } from "./sceneMath";
import { textGeometries } from "../scene/geometry";

it("staggers the front/back ordering, overshoots only Explode and settles exactly", () => {
  expect(layerTransition(0.1, 0, 10, 0, 1)).toBeGreaterThan(
    layerTransition(0.1, 9, 10, 0, 1),
  );
  expect(layerTransition(0.1, 9, 10, 1, 0)).toBeLessThan(
    layerTransition(0.1, 0, 10, 1, 0),
  );
  expect(layerTransition(0.72, 0, 10, 0, 1)).toBeCloseTo(1.06);
  for (let i = 0; i < 24; i++) {
    expect(layerTransition(2, i, 24, 0, 1)).toBe(1);
    expect(layerTransition(2, i, 24, 1, 0)).toBe(0);
  }
});
it("glass type bands loop exactly at 0/1 and stay inside a 600px width envelope", () => {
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
    expect(size.x * 100).toBeLessThanOrEqual(600.001);
  }
  geometries.forEach((g) => g.dispose());
});
it("template glass slots sit entirely in front of all flat layers in 2D and Explode", () => {
  for (const p of [explodePoster(), calibration(), glassType()]) {
    for (const mix of [0, 1]) {
      const maxFlat = Math.max(
        ...p.layers.map((l, i) =>
          l.kind === "object3d" || l.kind === "type3d"
            ? -Infinity
            : i * p.view.depth * mix + l.z,
        ),
      );
      p.layers.forEach((l, i) => {
        if (l.kind === "object3d" || l.kind === "type3d") {
          const halfDepth =
            l.kind === "type3d"
              ? l.extrusion / 2
              : Math.max(l.width, l.height, l.depth) / 2;
          expect(i * p.view.depth * mix + l.z - halfDepth).toBeGreaterThan(
            maxFlat,
          );
        }
      });
    }
  }
});
