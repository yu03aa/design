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
      rotation[axis] += a * Math.round(amp);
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
      position[(axis + 1) % 3] += c * amp;
      position[(axis + 2) % 3] += s * amp;
      break;
    case "drift":
      position[axis] += s * amp;
      position[(axis + 1) % 3] += Math.sin(2 * a) * amp * 0.25;
      break;
    case "wave":
      if (layer.kind !== "type3d") position[axis] += s * amp;
      break;
    case "blink":
      opacity *= 1 - ((amp / 100) * (1 - Math.max(-1, Math.min(1, 3 * s)))) / 2;
      break;
    case "depthBreathing":
      position[2] += s * amp;
      break;
  }
  return { position, rotation, scale, opacity };
}
export function evaluateCamera(project: Project, phase: number) {
  const a = wrapPhase(wrapPhase(phase) * (project.camera.cycles ?? 1)) * TAU,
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
      position[0] = s * amount;
      position[1] = Math.cos(a) * amount * 0.5;
      break;
  }
  return {
    position,
    target,
    depthFactor:
      1 +
      Math.sin(
        wrapPhase(wrapPhase(phase) * (project.view.breatheCycles ?? 1)) * TAU,
      ) *
        (project.view.breatheAmplitude !== undefined
          ? project.view.breatheAmplitude / Math.max(1, project.view.depth)
          : project.view.breathe),
    yaw:
      project.camera.motion === "orbitSwing"
        ? (s * project.camera.amount * Math.PI) / 180
        : 0,
  };
}
