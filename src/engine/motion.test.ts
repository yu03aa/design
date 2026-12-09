import { describe, expect, it } from "vitest";
import { cameraMotions, makeLayer, motionPresets } from "../model/project";
import { explodePoster } from "../templates";
import { evaluateCamera, evaluateLayer } from "./motion";
import { useClock } from "./clock";
describe("loop seams", () => {
  for (const preset of motionPresets)
    for (const cycles of [1, 2, 5])
      for (const phase of [0, 0.13, 0.25, 0.37, 0.999, 1]) {
        it(`${preset}: cycles=${cycles}, offset=${phase}`, () => {
          const l = makeLayer("shape");
          l.motion = { preset, cycles, phase, amplitude: 45, axis: "y" };
          const snapshot = structuredClone(l);
          expect(evaluateLayer(l, 0)).toEqual(evaluateLayer(l, 1));
          expect(l).toEqual(snapshot);
          const a = evaluateLayer(l, 0.2),
            b = evaluateLayer(l, 1.2);
          for (const key of ["position", "rotation", "scale"] as const)
            a[key].forEach((n, i) => expect(n).toBeCloseTo(b[key][i], 10));
          expect(a.opacity).toBeCloseTo(b.opacity, 10);
        });
      }
  for (const motion of cameraMotions)
    it(`${motion} + explode breathing`, () => {
      const p = explodePoster();
      p.camera.motion = motion;
      p.view.breathe = 0.3;
      expect(evaluateCamera(p, 0)).toEqual(evaluateCamera(p, 1));
    });
  it("clock supports deterministic external phases", () => {
    useClock.setState({ phase: 0, playing: false, external: false });
    useClock.getState().play();
    useClock.getState().tick(0.1, 2);
    expect(useClock.getState().phase).toBeCloseTo(0.05);
    useClock.getState().drive(0.75);
    useClock.getState().tick(0.1, 2);
    expect(useClock.getState().phase).toBe(0.75);
    useClock.getState().drive(null);
    useClock.getState().scrub(1);
    expect(useClock.getState().phase).toBe(0);
  });
});
