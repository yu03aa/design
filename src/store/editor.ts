import { sceneBridge } from "../scene/bridge";
import { create } from "zustand";
import {
  cloneProject,
  makeLayer,
  newId,
  parseProject,
  serializeProject,
  type Layer,
  type LayerKind,
  type Project,
} from "../model/project";
import { explodePoster } from "../templates";
export const STORAGE_KEY = "strata.project.v1";
const HISTORY_LIMIT = 60;
export type TransformMode = "translate" | "rotate" | "scale";
interface EditorState {
  project: Project;
  selectedId: string | null;
  selectedIds: string[];
  hoveredId: string | null;
  hoverSource: "viewport" | "panel";
  hoverPoint: [number, number];
  depthPreview: boolean;
  loadRevision: number;
  hover: (
    id: string | null,
    source?: "viewport" | "panel",
    point?: [number, number],
  ) => void;
  past: Project[];
  future: Project[];
  transaction: Project | null;
  transformMode: TransformMode;
  snap: boolean;
  grid: boolean;
  zoom: number | null;
  exporting: boolean;
  storageMessage: string;
  loadingImage: boolean;
  select: (id: string | null, additive?: boolean) => void;
  edit: (recipe: (project: Project) => void) => void;
  updateLayer: (id: string, recipe: (layer: Layer) => void) => void;
  begin: () => void;
  commit: () => void;
  rollback: () => void;
  undo: () => void;
  redo: () => void;
  add: (kind: LayerKind) => string | undefined;
  duplicate: () => void;
  remove: () => void;
  toggleVisible: (id: string) => void;
  toggleLock: (id: string) => void;
  move: (id: string, index: number) => void;
  load: (project: Project) => void;
  setMode: (mode: TransformMode) => void;
  toggleSnap: () => void;
}
function same(a: Project, b: Project) {
  return JSON.stringify(a) === JSON.stringify(b);
}
function normalize(p: Project) {
  const bg = p.layers.find((l) => l.kind === "background");
  if (bg?.kind === "background") bg.color = p.canvas.color;
}
export const useEditor = create<EditorState>((set, get) => ({
  project: explodePoster(),
  selectedId: null,
  selectedIds: [],
  hoveredId: null,
  hoverSource: "viewport",
  hoverPoint: [0, 0],
  depthPreview: false,
  loadRevision: 0,
  hover: (hoveredId, hoverSource = "viewport", hoverPoint = [0, 0]) => {
    if (!get().exporting) set({ hoveredId, hoverSource, hoverPoint });
  },
  past: [],
  future: [],
  transaction: null,
  transformMode: "translate",
  snap: false,
  grid: true,
  zoom: null,
  exporting: false,
  storageMessage: "",
  loadingImage: false,
  select: (id, additive = false) => {
    if (get().exporting) return;
    const l = get().project.layers.find((l) => l.id === id);
    const ids =
      l && id
        ? additive
          ? get().selectedIds.includes(id)
            ? get().selectedIds.filter((v) => v !== id)
            : [...get().selectedIds, id]
          : [id]
        : [];
    set({ selectedId: ids.at(-1) ?? null, selectedIds: ids });
  },
  edit: (recipe) => {
    const s = get();
    if (s.exporting) return;
    const next = cloneProject(s.project);
    recipe(next);
    normalize(next);
    if (same(next, s.project)) return;
    set({
      project: next,
      ...(s.transaction
        ? {}
        : { past: [...s.past, s.project].slice(-HISTORY_LIMIT), future: [] }),
    });
  },
  updateLayer: (id, recipe) =>
    get().edit((p) => {
      const l = p.layers.find((l) => l.id === id);
      if (l && !l.locked) {
        const ids = get().selectedIds.includes(id) ? get().selectedIds : [id];
        p.layers.forEach((v) => {
          if (ids.includes(v.id) && !v.locked) recipe(v);
        });
      }
    }),
  begin: () => {
    if (!get().transaction && !get().exporting)
      set({ transaction: cloneProject(get().project) });
  },
  commit: () => {
    const s = get();
    if (!s.transaction) return;
    set({
      transaction: null,
      ...(!same(s.transaction, s.project)
        ? { past: [...s.past, s.transaction].slice(-HISTORY_LIMIT), future: [] }
        : {}),
    });
  },
  rollback: () => {
    const p = get().transaction;
    if (p) set({ project: p, transaction: null });
  },
  undo: () => {
    get().commit();
    const s = get();
    const p = s.past.at(-1);
    if (p && !s.exporting)
      set({
        project: p,
        past: s.past.slice(0, -1),
        future: [s.project, ...s.future],
        selectedId: null,
        selectedIds: [],
      });
  },
  redo: () => {
    get().commit();
    const s = get();
    const p = s.future[0];
    if (p && !s.exporting)
      set({
        project: p,
        past: [...s.past, s.project],
        future: s.future.slice(1),
        selectedId: null,
        selectedIds: [],
      });
  },
  add: (kind) => {
    const s = get();
    if (kind === "background" || s.project.layers.length >= 100 || s.exporting)
      return;
    const l = makeLayer(kind);
    s.edit((p) => {
      const selectedIndex = p.layers.findIndex((v) => v.id === s.selectedId);
      p.layers.splice(
        selectedIndex < 0 ? p.layers.length : selectedIndex + 1,
        0,
        l,
      );
    });
    set({ selectedId: l.id, selectedIds: [l.id] });
    return l.id;
  },
  duplicate: () => {
    const s = get();
    const l = s.project.layers.find((l) => l.id === s.selectedId);
    if (!l || l.locked || s.project.layers.length >= 100 || s.exporting) return;
    const copy = structuredClone(l);
    copy.id = newId();
    copy.name += " copy";
    copy.transform.position[0] += 20;
    copy.transform.position[1] -= 20;
    s.edit((p) => {
      p.layers.splice(p.layers.findIndex((v) => v.id === l.id) + 1, 0, copy);
    });
    set({ selectedId: copy.id, selectedIds: [copy.id] });
  },
  remove: () => {
    const s = get();
    const l = s.project.layers.find((l) => l.id === s.selectedId);
    if (!l || l.locked || l.kind === "background" || s.exporting) return;
    s.edit((p) => {
      p.layers = p.layers.filter((v) => v.id !== l.id);
    });
    set({ selectedId: null, selectedIds: [] });
  },
  toggleVisible: (id) =>
    get().edit((p) => {
      const l = p.layers.find((l) => l.id === id);
      if (l && l.kind !== "background") l.visible = !l.visible;
    }),
  toggleLock: (id) => {
    get().edit((p) => {
      const l = p.layers.find((l) => l.id === id);
      if (l && l.kind !== "background") l.locked = !l.locked;
    });
  },
  move: (id, index) =>
    get().edit((p) => {
      const i = p.layers.findIndex((l) => l.id === id);
      if (i < 1 || p.layers[i].locked) return;
      const [l] = p.layers.splice(i, 1);
      p.layers.splice(Math.max(1, Math.min(p.layers.length, index)), 0, l);
    }),
  load: (project) => {
    if (get().exporting) return;
    sceneBridge.current?.pending.clear();
    sceneBridge.current?.errors.clear();
    get().commit();
    get().edit((p) => Object.assign(p, cloneProject(project)));
    set({
      selectedId: null,
      selectedIds: [],
      hoveredId: null,
      loadRevision: get().loadRevision + 1,
    });
  },
  setMode: (transformMode) => set({ transformMode }),
  toggleSnap: () => set((s) => ({ snap: !s.snap })),
}));
export function startAutosave(): () => void {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) useEditor.setState({ project: parseProject(saved) });
  } catch {
    useEditor.setState({
      storageMessage:
        "Could not restore the saved project. Open a JSON backup.",
    });
  }
  let timer: ReturnType<typeof setTimeout>;
  const save = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        serializeProject(useEditor.getState().project),
      );
      useEditor.setState({ storageMessage: "Saved" });
    } catch {
      useEditor.setState({
        storageMessage: "Save failed. Save a JSON backup.",
      });
    }
  };
  const unsubscribe = useEditor.subscribe((s, prev) => {
    if (s.project !== prev.project) {
      clearTimeout(timer);
      useEditor.setState({ storageMessage: "Saving…" });
      timer = setTimeout(save, 800);
    }
  });
  window.addEventListener("pagehide", save);
  return () => {
    clearTimeout(timer);
    unsubscribe();
    window.removeEventListener("pagehide", save);
  };
}
