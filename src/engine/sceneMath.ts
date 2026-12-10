import * as THREE from "three";
import type { Layer, Project } from "../model/project";
import type { FinderRect } from "../scene/finder";
import { evaluateCamera, evaluateLayer, wrapPhase, TAU } from "./motion";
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
      if (
        layer.kind === "type3d" &&
        typeof child.userData.sliceIndex === "number"
      ) {
        child.position.set(0, 0, 0);
        if (layer.motion.preset === "wave") {
          const axis = { x: 0, y: 1, z: 2 }[layer.motion.axis];
          child.position.setComponent(
            axis,
            (layer.motion.amplitude / 100) *
              Math.sin(
                TAU *
                  wrapPhase(
                    wrapPhase(phase) * layer.motion.cycles +
                      layer.motion.phase -
                      child.userData.sliceIndex / layer.slices,
                  ),
              ),
          );
        }
        child.position.x += layer.sliceWave
          ? (layer.sliceOffset / 100) *
            Math.sin(
              TAU *
                (wrapPhase(phase) + child.userData.sliceIndex / layer.slices),
            )
          : 0;
      }
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];
      materials.forEach((m) => {
        const multiplier = child.userData.strataPlaneShadow
          ? explode *
            (layer.kind === "marks" && layer.mark === "grid"
              ? 0.15
              : project.canvas.color < "#555555"
                ? 0.5
                : 0.35)
          : 1;
        m.opacity = value.opacity * multiplier;
      });
    }
  });
}
export function centerCameraOnFinder(
  camera: THREE.PerspectiveCamera,
  size: { width: number; height: number },
  finder: FinderRect,
) {
  camera.setViewOffset(
    size.width,
    size.height,
    size.width / 2 - (finder.x + finder.width / 2),
    size.height / 2 - (finder.y + finder.height / 2),
    size.width,
    size.height,
  );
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
/** Distance needed to contain artwork corners inside the finder, with a UI-pixel inset. */
export function fitFinderDistance(
  points: THREE.Vector3[],
  target: THREE.Vector3,
  direction: THREE.Vector3,
  fov: number,
  size: { width: number; height: number },
  finder: FinderRect,
  inset: number | { x: number; y: number } = 24,
) {
  const normal = direction.clone().normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(normal).normalize();
  const up = normal.clone().cross(right).normalize();
  const tangent = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const ix = typeof inset === "number" ? inset : inset.x,
    iy = typeof inset === "number" ? inset : inset.y;
  const tx = (tangent * Math.max(1, finder.width - ix * 2)) / size.height;
  const ty = (tangent * Math.max(1, finder.height - iy * 2)) / size.height;
  return points.reduce((distance, point) => {
    const relative = point.clone().sub(target),
      z = relative.dot(normal);
    return Math.max(
      distance,
      z + Math.abs(relative.dot(right)) / tx,
      z + Math.abs(relative.dot(up)) / ty,
    );
  }, 0);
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
    finder.x + (camera.view?.enabled ? camera.view.offsetX : 0),
    finder.y + (camera.view?.enabled ? camera.view.offsetY : 0),
    finder.width,
    finder.height,
  );
  return cropped;
}
export function setHelperLayer(object: THREE.Object3D) {
  object.traverse((child) => child.layers.set(1));
}
