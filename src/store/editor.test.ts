import { beforeEach, expect, it } from "vitest";
import { useEditor } from "./editor";
import { explodePoster } from "../templates";
import { parseProject, serializeProject } from "../model/project";
beforeEach(() =>
  useEditor.setState({
    project: explodePoster(),
    selectedId: null,
    past: [],
    future: [],
    transaction: null,
    exporting: false,
  }),
);
it("groups a drag into one undo step and restores redo", () => {
  const s = useEditor.getState(),
    id = s.project.layers[1].id;
  s.begin();
  for (let x = 0; x < 50; x++)
    s.updateLayer(id, (l) => {
      l.transform.position[0] = x;
    });
  s.commit();
  expect(useEditor.getState().past).toHaveLength(1);
  s.undo();
  expect(useEditor.getState().project.layers[1].transform.position[0]).toBe(0);
  s.redo();
  expect(useEditor.getState().project.layers[1].transform.position[0]).toBe(49);
});
it("protects locked layers and supports duplicate/reorder/remove", () => {
  const s = useEditor.getState();
  s.select(s.project.layers[0].id);
  expect(useEditor.getState().selectedId).toBe(s.project.layers[0].id);
  const background = structuredClone(s.project.layers[0]);
  s.updateLayer(background.id, (l) => {
    l.name = "Changed";
  });
  expect(useEditor.getState().project.layers[0]).toEqual(background);
  const id = s.add("shape")!;
  s.updateLayer(id, (l) => {
    l.name = "Test";
  });
  s.duplicate();
  const copy = useEditor.getState().selectedId!;
  s.move(copy, 1);
  expect(useEditor.getState().project.layers[1].id).toBe(copy);
  s.remove();
  expect(useEditor.getState().project.layers.some((l) => l.id === copy)).toBe(
    false,
  );
  s.toggleLock(id);
  s.updateLayer(id, (l) => {
    l.name = "Changed";
  });
  expect(
    useEditor.getState().project.layers.find((l) => l.id === id)?.name,
  ).toBe("Test");
});
it("validates schema, duplicate IDs, integer cycles and version on import", () => {
  const p = explodePoster();
  expect(parseProject(serializeProject(p))).toEqual(p);
  expect(() => parseProject(JSON.stringify({ ...p, version: 2 }))).toThrow();
  p.layers[1].motion.cycles = 1.5;
  expect(() => parseProject(serializeProject(p))).toThrow();
  p.layers[1].motion.cycles = 1;
  p.layers[1].id = p.layers[0].id;
  expect(() => parseProject(serializeProject(p))).toThrow();
});
