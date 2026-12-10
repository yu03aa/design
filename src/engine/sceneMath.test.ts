import { expect, it } from "vitest";
import * as THREE from "three";
import { explodePoster } from "../templates";
import {
  applyLayerPose,
  cropCamera,
  frontDistance,
  fitFinderDistance,
  centerCameraOnFinder,
  setHelperLayer,
} from "./sceneMath";
import { getFinderRect } from "../scene/finder";
it("centers the v1 exact-aspect finder within its 64%/72% envelope", () => {
  for (const [width, height] of [
    [700, 650],
    [860, 750],
    [1200, 1000],
  ]) {
    for (const aspect of [0.8, 1, 9 / 16, 16 / 9, 3 / 4]) {
      const rect = getFinderRect(width, height, aspect);
      expect(rect.y).toBeGreaterThanOrEqual(64);
      expect(rect.y + rect.height).toBeLessThanOrEqual(height - 104);
      expect(rect.x).toBeGreaterThanOrEqual(80);
      expect(rect.width / rect.height).toBeCloseTo(aspect);
    }
  }
});
it("applies the document Z formula deterministically at arbitrary phases", () => {
  const p = explodePoster(),
    layer = p.layers[6],
    object = new THREE.Group();
  p.view.breatheAmplitude = 0;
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
    centerCameraOnFinder(camera, size, finder);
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
    centerCameraOnFinder(c, size, finder);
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

it("fits deep artwork corners with a 24px finder inset", async () => {
  const { fitFinderDistance } = await import("./sceneMath");
  const points = [-4, 4].flatMap((x) =>
    [-5, 5].flatMap((y) => [0, 18].map((z) => new THREE.Vector3(x, y, z))),
  );
  for (const size of [
    { width: 742, height: 662 },
    { width: 902, height: 762 },
  ]) {
    const finder = getFinderRect(size.width, size.height, 0.8),
      target = new THREE.Vector3(0, 0, 9);
    const direction = new THREE.Vector3(-0.46, 0.21, 0.86).normalize();
    const distance = fitFinderDistance(
      points,
      target,
      direction,
      26,
      size,
      finder,
    );
    const camera = new THREE.PerspectiveCamera(
      26,
      size.width / size.height,
      0.05,
      500,
    );
    centerCameraOnFinder(camera, size, finder);
    camera.position.copy(target).addScaledVector(direction, distance);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    for (const point of points) {
      const projected = point.clone().project(camera);
      const x = ((projected.x + 1) * size.width) / 2,
        y = ((1 - projected.y) * size.height) / 2;
      expect(x).toBeGreaterThanOrEqual(finder.x + 24 - 1e-8);
      expect(x).toBeLessThanOrEqual(finder.x + finder.width - 24 + 1e-8);
      expect(y).toBeGreaterThanOrEqual(finder.y + 24 - 1e-8);
      expect(y).toBeLessThanOrEqual(finder.y + finder.height - 24 + 1e-8);
    }
  }
});

it.each([0.8, 16 / 9, 3 / 4])(
  "fits an 80%% projected envelope for ratio %s",
  (aspect) => {
    const size = { width: 864, height: 684 },
      finder = getFinderRect(size.width, size.height, aspect);
    const points = [-5, 5].flatMap((x) =>
      [-4, 4].flatMap((y) => [0, 8].map((z) => new THREE.Vector3(x, y, z))),
    );
    const target = new THREE.Vector3(0, 0, 4),
      direction = new THREE.Vector3(-0.6, 0.24, 0.8).normalize();
    const distance = fitFinderDistance(
      points,
      target,
      direction,
      24,
      size,
      finder,
      { x: finder.width * 0.1, y: finder.height * 0.1 },
    );
    const camera = new THREE.PerspectiveCamera(
      24,
      size.width / size.height,
      0.05,
      500,
    );
    centerCameraOnFinder(camera, size, finder);
    camera.position.copy(target).addScaledVector(direction, distance);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const projected = points.map((p) => p.clone().project(camera));
    const width =
      ((Math.max(...projected.map((p) => p.x)) -
        Math.min(...projected.map((p) => p.x))) *
        size.width) /
      2 /
      finder.width;
    const height =
      ((Math.max(...projected.map((p) => p.y)) -
        Math.min(...projected.map((p) => p.y))) *
        size.height) /
      2 /
      finder.height;
    expect(Math.max(width, height)).toBeGreaterThan(0.74);
    expect(Math.max(width, height)).toBeLessThanOrEqual(0.800001);
  },
);
