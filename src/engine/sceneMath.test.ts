import { expect, it } from "vitest";
import * as THREE from "three";
import { explodePoster } from "../templates";
import {
  applyLayerPose,
  cropCamera,
  frontDistance,
  setHelperLayer,
} from "./sceneMath";
import { getFinderRect } from "../scene/finder";
it("applies the document Z formula deterministically at arbitrary phases", () => {
  const p = explodePoster(),
    layer = p.layers[6],
    object = new THREE.Group();
  layer.motion.preset = "none";
  layer.z = 35;
  layer.transform.position[2] = 12;
  applyLayerPose(object, layer, 6, p, 0.4, 0);
  expect(object.position.z).toBe(0.47);
  applyLayerPose(object, layer, 6, p, 0.4, 1);
  expect(object.position.z).toBe((12 + 35 + 6 * p.view.depth) / 100);
  layer.motion.preset = "float";
  applyLayerPose(object, layer, 6, p, 0.6, 1);
  const first = object.position.clone();
  applyLayerPose(object, layer, 6, p, 0.9, 1);
  applyLayerPose(object, layer, 6, p, 0.6, 1);
  expect(object.position).toEqual(first);
});
it("fits the background exactly to all aspect-ratio finders in 2D", () => {
  for (const aspect of [0.8, 1, 9 / 16, 16 / 9, 3 / 4]) {
    const p = explodePoster();
    p.canvas.height = p.canvas.width / aspect;
    const size = { width: 900, height: 700 },
      finder = getFinderRect(size.width, size.height, aspect),
      camera = new THREE.PerspectiveCamera(
        20,
        size.width / size.height,
        0.05,
        500,
      );
    camera.position.set(
      0,
      0,
      frontDistance(p, camera.fov, size.height, finder),
    );
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const cropped = cropCamera(camera, size, finder);
    const corner = new THREE.Vector3(
      p.canvas.width / 200,
      p.canvas.height / 200,
      0,
    ).project(cropped);
    expect(corner.x).toBeCloseTo(1, 10);
    expect(corner.y).toBeCloseTo(1, 10);
  }
});
it("crop preserves the preview projection in angled and orbit cameras", () => {
  const size = { width: 900, height: 700 },
    finder = getFinderRect(size.width, size.height, 0.8);
  for (const pos of [
    [-15, 8, 40],
    [10, -5, 25],
  ]) {
    const c = new THREE.PerspectiveCamera(
      20,
      size.width / size.height,
      0.05,
      500,
    );
    c.position.set(...(pos as [number, number, number]));
    c.lookAt(0, 0, 1);
    c.updateMatrixWorld();
    const cropped = cropCamera(c, size, finder),
      point = new THREE.Vector3(1, 2, 2),
      preview = point.clone().project(c),
      exported = point.clone().project(cropped);
    const x = ((preview.x + 1) * size.width) / 2,
      y = ((1 - preview.y) * size.height) / 2;
    expect((exported.x + 1) / 2).toBeCloseTo((x - finder.x) / finder.width, 10);
    expect((1 - exported.y) / 2).toBeCloseTo(
      (y - finder.y) / finder.height,
      10,
    );
    expect(cropped.layers.mask).toBe(1);
  }
});
it("moves every helper descendant out of the export camera layer", () => {
  const root = new THREE.Group(),
    mesh = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshBasicMaterial(),
    );
  root.add(mesh);
  setHelperLayer(root);
  expect(root.layers.mask).toBe(2);
  expect(mesh.layers.mask).toBe(2);
  expect(new THREE.Camera().layers.test(mesh.layers)).toBe(false);
});
