import { expect, it } from "vitest";
import {
  layerKinds,
  makeLayer,
  parseProject,
  projectSchema,
  serializeProject,
} from "./project";
import { templates } from "../templates";
it.each(templates)(
  "round-trips template $title with the versioned schema",
  (template) => {
    const p = template.create();
    expect(parseProject(serializeProject(p))).toEqual(p);
  },
);
it("validates defaults for every discriminated layer kind", () => {
  const p = templates[0].create();
  p.layers = [
    p.layers[0],
    ...layerKinds.filter((k) => k !== "background").map(makeLayer),
  ];
  expect(projectSchema.safeParse(p).success).toBe(true);
});
it("rejects remote image URLs, broken aspect ratios, and an absent background", () => {
  const p = templates[0].create(),
    image = makeLayer("image");
  if (image.kind !== "image") throw new Error();
  image.src = "https://example.com/image.png";
  p.layers.push(image);
  expect(() => parseProject(serializeProject(p))).toThrow();
  p.layers.pop();
  p.canvas.aspect = "16:9";
  expect(() => parseProject(serializeProject(p))).toThrow();
  p.canvas.aspect = "4:5";
  p.layers.shift();
  expect(() => parseProject(serializeProject(p))).toThrow();
});
it("accepts older v1 glass settings and validates the new per-slice tint data", () => {
  const p = templates[2].create();
  const type = p.layers.find((l) => l.kind === "type3d");
  if (type?.kind !== "type3d") throw new Error();
  delete type.tintedSlices;
  delete type.tintColor;
  delete type.slicePattern;
  delete type.sliceWave;
  delete type.maxWidth;
  delete type.material.tintColor;
  delete type.material.autoThickness;
  expect(parseProject(serializeProject(p))).toEqual(p);
  type.tintedSlices = [-1];
  expect(() => parseProject(serializeProject(p))).toThrow();
  type.tintedSlices = [2, 6];
  type.tintColor = "#4cc9d8";
  expect(parseProject(serializeProject(p))).toEqual(p);
});
