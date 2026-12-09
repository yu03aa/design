import type { Layer, Project, Vec3 } from "../model/project";
export const TAU = Math.PI * 2;
export const wrapPhase = (phase: number) => ((phase % 1) + 1) % 1;
export interface EvaluatedLayer {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
  opacity: number;
}
/** Positions remain in px; rotations are radians. Never mutates the document. */
export function evaluateLayer(layer: Layer, phase: number): EvaluatedLayer {
  const m = layer.motion;
  const p = wrapPhase(
    wrapPhase(phase) * Math.max(1, Math.round(m.cycles)) + m.phase,
  );
  const a = p * TAU,
    s = Math.sin(a),
    c = Math.cos(a),
    amp = m.amplitude;
  const position = [...layer.transform.position] as Vec3;
  const rotation = layer.transform.rotation.map(
    (v) => (v * Math.PI) / 180,
  ) as Vec3;
  const scale = [...layer.transform.scale] as Vec3;
  let opacity = layer.opacity;
  const axis = { x: 0, y: 1, z: 2 }[m.axis];
  switch (m.preset) {
    case "float":
      position[axis] += s * amp;
      break;
    case "spin":
      rotation[axis] += a;
      break;
    case "sway":
      rotation[axis] += (s * amp * Math.PI) / 180;
      break;
    case "pulse": {
      const factor = Math.max(0.01, 1 + (s * amp) / 100);
      for (let i = 0; i < 3; i++) scale[i] *= factor;
      break;
    }
    case "orbit":
      position[axis] += c * amp;
      position[(axis + 1) % 3] += s * amp;
      break;
    case "drift":
      position[axis] += s * amp;
      position[(axis + 1) % 3] += Math.sin(2 * a) * amp * 0.25;
      break;
    case "wave":
      position[axis] += s * amp;
      rotation[(axis + 1) % 3] += (Math.cos(a) * amp * Math.PI) / 900;
      break;
    case "blink":
      opacity *= 0.15 + 0.85 * (0.5 + 0.5 * c) ** 3;
      break;
    case "depthBreathing":
      position[2] += s * amp;
      break;
  }
  return { position, rotation, scale, opacity };
}
export function evaluateCamera(project: Project, phase: number) {
  const a = wrapPhase(phase) * TAU,
    s = Math.sin(a),
    amount = project.camera.amount / 100;
  const position: Vec3 = [0, 0, 0];
  const target: Vec3 = [0, 0, 0];
  switch (project.camera.motion) {
    case "orbitSwing":
      break;
    case "dollyBreathe":
      position[2] = s * amount * 5;
      break;
    case "parallaxDrift":
      position[0] = s * amount * 2;
      position[1] = Math.sin(2 * a) * amount;
      target[0] = -s * amount * 0.4;
      break;
  }
  return {
    position,
    target,
    depthFactor: 1 + s * project.view.breathe,
    yaw:
      project.camera.motion === "orbitSwing"
        ? (((s * project.camera.amount) / 3) * Math.PI) / 180
        : 0,
  };
}
