import * as THREE from "three";
import type { Layer, Project } from "../model/project";
import type { FinderRect } from "../scene/finder";
import { evaluateCamera, evaluateLayer } from "./motion";
/** All Object3D animation writes pass through this function, in preview and export. */
export function applyLayerPose(
  object: THREE.Group,
  layer: Layer,
  index: number,
  project: Project,
  phase: number,
  explode: number,
) {
  const value = evaluateLayer(layer, phase),
    depth = evaluateCamera(project, phase).depthFactor;
  object.position.set(
    value.position[0] / 100,
    value.position[1] / 100,
    (value.position[2] +
      layer.z +
      index * project.view.depth * explode * depth) /
      100,
  );
  object.rotation.set(...value.rotation);
  object.scale.set(...value.scale);
  object.visible = layer.visible;
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];
      materials.forEach((m) => {
        m.opacity = value.opacity;
      });
    }
  });
}
export function frontDistance(
  project: Project,
  fov: number,
  viewportHeight: number,
  finder: FinderRect,
) {
  return (
    ((project.canvas.height /
      100 /
      (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)))) *
      viewportHeight) /
    finder.height
  );
}
export function cropCamera(
  camera: THREE.PerspectiveCamera,
  size: { width: number; height: number },
  finder: FinderRect,
) {
  const cropped = camera.clone();
  cropped.layers.set(0);
  cropped.setViewOffset(
    size.width,
    size.height,
    finder.x,
    finder.y,
    finder.width,
    finder.height,
  );
  return cropped;
}
export function setHelperLayer(object: THREE.Object3D) {
  object.traverse((child) => child.layers.set(1));
}
