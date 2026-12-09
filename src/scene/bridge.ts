import type * as THREE from "three";
import type { FinderRect } from "./finder";
export interface SceneRuntime {
  gl: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  size: { width: number; height: number };
  finder: FinderRect;
  objects: Map<string, THREE.Group>;
  pending: Set<string>;
  errors: Map<string, string>;
  dragging: boolean;
  update: (phase: number, delta?: number) => void;
  updateTransmission: (
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
  ) => void;
}
export const sceneBridge: { current: SceneRuntime | null } = { current: null };
