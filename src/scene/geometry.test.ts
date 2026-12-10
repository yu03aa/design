import { expect, it } from "vitest";
import { glassType } from "../templates";
import { textGeometries } from "./geometry";

it("caps every interior glass text band at both horizontal cuts", () => {
  const layer = glassType().layers.find((l) => l.kind === "type3d")!;
  if (layer.kind !== "type3d") throw new Error("No glass type");
  const geometries = textGeometries(layer);
  expect(geometries).toHaveLength(layer.slices);
  geometries.forEach((g, band) => {
    g.computeBoundingBox();
    const position = g.attributes.position,
      normal = g.attributes.normal,
      box = g.boundingBox!;
    for (const [boundary, ny] of [
      [box.min.y, -1],
      [box.max.y, 1],
    ]) {
      let area = 0;
      for (let i = 0; i < position.count; i += 3) {
        if (
          [0, 1, 2].every(
            (j) =>
              Math.abs(position.getY(i + j) - boundary) < 1e-6 &&
              normal.getY(i + j) === ny,
          )
        ) {
          const ax = position.getX(i + 1) - position.getX(i),
            az = position.getZ(i + 1) - position.getZ(i),
            bx = position.getX(i + 2) - position.getX(i),
            bz = position.getZ(i + 2) - position.getZ(i);
          area += Math.abs(ax * bz - az * bx) / 2;
        }
      }
      // The outermost bevel tips already have their own geometry; check internal cuts.
      if ((ny === -1 && band > 0) || (ny === 1 && band < layer.slices - 1))
        expect(area).toBeGreaterThan(0.01);
    }
    g.dispose();
  });
});

it("preserves the front surface of every letter when slicing a complete word", () => {
  const layer = glassType().layers.find((l) => l.kind === "type3d")!;
  if (layer.kind !== "type3d") throw new Error("No type");
  const base = {
    ...layer,
    text: "GLASS",
    sliceOffset: 0,
    sliceGap: 0,
    maxWidth: 600,
  };
  const area = (g: ReturnType<typeof textGeometries>[number]) => {
    const p = g.attributes.position,
      n = g.attributes.normal;
    let sum = 0;
    for (let i = 0; i < p.count; i += 3) {
      if ([0, 1, 2].every((j) => n.getZ(i + j) > 0.99))
        sum +=
          Math.abs(
            (p.getX(i + 1) - p.getX(i)) * (p.getY(i + 2) - p.getY(i)) -
              (p.getY(i + 1) - p.getY(i)) * (p.getX(i + 2) - p.getX(i)),
          ) / 2;
    }
    return sum;
  };
  const original = textGeometries({ ...base, slices: 1 }),
    bands = textGeometries(base);
  expect(bands.reduce((s, g) => s + area(g), 0)).toBeCloseTo(
    area(original[0]),
    5,
  );
  [...original, ...bands].forEach((g) => g.dispose());
});
