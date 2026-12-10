import { useClock } from "../engine/clock";
import { wrapPhase } from "../engine/motion";
import type { Layer } from "../model/project";
export function waveValue(preset: string, u: number) {
  const a = wrapPhase(u) * Math.PI * 2;
  if (preset === "none" || preset === "static") return 0;
  if (preset === "spin") return 2 * wrapPhase(u) - 1;
  if (preset === "blink") return Math.max(-1, Math.min(1, 3 * Math.sin(a)));
  return Math.sin(a);
}
export function Wave({
  motion,
  camera,
  preview = false,
}: {
  motion?: Layer["motion"];
  camera?: string;
  preview?: boolean;
}) {
  const phase = useClock((s) => s.phase);
  const d = Array.from(
    { length: 161 },
    (_, i) =>
      `${i ? "L" : "M"}${i * 2},${18 - waveValue(motion?.preset ?? camera ?? "none", (i / 160) * (motion?.cycles ?? 1) + (motion?.phase ?? 0)) * 9}`,
  ).join(" ");
  return (
    <svg
      className={`wave ${preview ? "wave-preview" : ""}`}
      viewBox="0 0 320 36"
      preserveAspectRatio="none"
      aria-label="One loop waveform"
    >
      <path className="wave-zero" d="M0 18H320" />
      <path d={d} />
      {preview && <path className="wave-cursor" d={`M${phase * 320} 0v36`} />}
    </svg>
  );
}
