import { createContext } from "react";
import * as THREE from "three";

export const TransmissionBuffer = createContext<THREE.Texture | null>(null);
export const isTransmission = (material: THREE.Material) =>
  material.userData.strataTransmission === true;

/** One shared background pass. Never refract helpers or read our own target. */
export function renderTransmission(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  target: THREE.WebGLRenderTarget,
  width: number,
  height: number,
) {
  const hidden: THREE.Mesh[] = [];
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh && o.visible) {
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      if (materials.some(isTransmission)) hidden.push(o);
    }
  });
  if (!hidden.length) return;
  const previous = gl.getRenderTarget(),
    viewport = gl.getViewport(new THREE.Vector4()),
    scissor = gl.getScissor(new THREE.Vector4()),
    scissorTest = gl.getScissorTest(),
    tone = gl.toneMapping,
    mask = camera.layers.mask;
  try {
    hidden.forEach((o) => (o.visible = false));
    camera.layers.set(0);
    target.setSize(width, height);
    gl.toneMapping = THREE.NoToneMapping;
    gl.setRenderTarget(target);
    gl.setViewport(0, 0, width, height);
    gl.setScissorTest(false);
    gl.clear();
    gl.render(scene, camera);
  } finally {
    hidden.forEach((o) => (o.visible = true));
    camera.layers.mask = mask;
    gl.toneMapping = tone;
    gl.setRenderTarget(previous);
    gl.setViewport(viewport);
    gl.setScissor(scissor);
    gl.setScissorTest(scissorTest);
  }
}
