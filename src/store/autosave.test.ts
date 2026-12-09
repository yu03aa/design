import { afterEach, expect, it, vi } from "vitest";
import { startAutosave, STORAGE_KEY, useEditor } from "./editor";
import { explodePoster } from "../templates";
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it("debounces project saves and reports storage quota failures without losing the document", () => {
  vi.useFakeTimers();
  const saved = new Map<string, string>();
  const setItem = vi.fn((k: string, v: string) => saved.set(k, v));
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => saved.get(k) ?? null,
    setItem,
  });
  vi.stubGlobal("window", {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  useEditor.setState({
    project: explodePoster(),
    past: [],
    future: [],
    transaction: null,
    exporting: false,
  });
  const stop = startAutosave();
  for (let i = 0; i < 10; i++)
    useEditor.getState().edit((p) => {
      p.name = `Edit ${i}`;
    });
  vi.advanceTimersByTime(699);
  expect(setItem).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(setItem).toHaveBeenCalledTimes(1);
  expect(JSON.parse(saved.get(STORAGE_KEY)!).name).toBe("Edit 9");
  setItem.mockImplementation(() => {
    throw new Error("Quota");
  });
  useEditor.getState().edit((p) => {
    p.name = "Still here";
  });
  vi.advanceTimersByTime(700);
  expect(useEditor.getState().storageMessage).toContain("JSON");
  expect(useEditor.getState().project.name).toBe("Still here");
  stop();
});
