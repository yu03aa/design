import { create } from "zustand";
import { wrapPhase } from "./motion";
interface ClockState {
  phase: number;
  playing: boolean;
  external: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  scrub: (phase: number) => void;
  drive: (phase: number | null) => void;
  tick: (delta: number, duration: number) => void;
}
export const useClock = create<ClockState>((set, get) => ({
  phase: 0,
  playing: false,
  external: false,
  play: () => {
    if (!get().external) set({ playing: true });
  },
  pause: () => set({ playing: false }),
  toggle: () => {
    if (!get().external) set((s) => ({ playing: !s.playing }));
  },
  scrub: (phase) => {
    if (!get().external) set({ phase: wrapPhase(phase), playing: false });
  },
  drive: (phase) =>
    phase === null
      ? set({ external: false })
      : set({ phase: wrapPhase(phase), external: true, playing: false }),
  tick: (delta, duration) => {
    const s = get();
    if (s.playing && !s.external)
      set({ phase: wrapPhase(s.phase + Math.min(delta, 0.1) / duration) });
  },
}));
