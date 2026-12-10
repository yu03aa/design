import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { useEditor } from "../store/editor";
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null),
    [invalid, setInvalid] = useState(false),
    [scrubbing, setScrubbing] = useState(false);
  const canceled = useRef(false);
  const original = useRef(value),
    stop = useRef<(() => void) | null>(null);
  const clamp = (n: number) =>
    Math.max(min ?? -Infinity, Math.min(max ?? Infinity, n));
  const finish = () => {
    if (canceled.current) {
      canceled.current = false;
      setDraft(null);
      onChange(original.current);
      useEditor.getState().rollback();
      return;
    }
    if (draft !== null) {
      const n = Number(draft);
      if (draft.trim() && Number.isFinite(n)) onChange(clamp(n));
      else {
        onChange(original.current);
        setInvalid(true);
        setTimeout(() => setInvalid(false), 1000);
      }
    }
    setDraft(null);
    useEditor.getState().commit();
  };
  useEffect(() => () => stop.current?.(), []);
  return (
    <label
      className={`field number-field ${scrubbing ? "scrubbing" : ""} ${invalid ? "invalid" : ""}`}
    >
      <span
        className="scrub-label"
        onDoubleClick={() => input.current?.select()}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          const element = e.currentTarget;
          const parsedDraft = draft !== null ? Number(draft) : NaN;
          if (draft !== null) input.current?.blur();
          let current = Number.isFinite(parsedDraft)
              ? clamp(parsedDraft)
              : value,
            lastX = e.clientX;
          useEditor.getState().begin();
          setScrubbing(true);
          let ended = false;
          void element
            .requestPointerLock?.()
            .then(() => {
              if (ended && document.pointerLockElement === element)
                document.exitPointerLock();
            })
            .catch(() => {});
          const move = (event: PointerEvent) => {
            const delta =
              document.pointerLockElement === element
                ? event.movementX
                : event.clientX - lastX;
            lastX = event.clientX;
            current = clamp(
              current +
                delta * step * (event.shiftKey ? 10 : event.altKey ? 0.1 : 1),
            );
            onChange(Number(current.toFixed(5)));
          };
          const end = () => {
            ended = true;
            document.removeEventListener("pointermove", move);
            document.removeEventListener("pointerup", end);
            document.removeEventListener("pointercancel", end);
            if (document.pointerLockElement === element)
              document.exitPointerLock();
            setScrubbing(false);
            useEditor.getState().commit();
            stop.current = null;
          };
          stop.current = end;
          document.addEventListener("pointermove", move);
          document.addEventListener("pointerup", end);
          document.addEventListener("pointercancel", end);
        }}
      >
        {label}
      </span>
      <span className="number-value">
        <input
          ref={input}
          aria-label={label}
          type="text"
          inputMode="decimal"
          value={draft ?? Number(value.toFixed(3))}
          onFocus={(e) => {
            original.current = value;
            useEditor.getState().begin();
            setDraft(String(value));
            e.currentTarget.select();
          }}
          onBlur={finish}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              e.stopPropagation();
              canceled.current = true;
              e.currentTarget.blur();
            }
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              const n = clamp(
                (draft !== null && Number.isFinite(Number(draft))
                  ? Number(draft)
                  : value) +
                  (e.key === "ArrowUp" ? 1 : -1) *
                    step *
                    (e.shiftKey ? 10 : e.altKey ? 0.1 : 1),
              );
              setDraft(String(n));
              onChange(n);
            }
          }}
        />
        {unit && <small>{unit}</small>}
      </span>
    </label>
  );
}

export function RangeField({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) {
  const begin = useEditor((s) => s.begin),
    commit = useEditor((s) => s.commit);
  return (
    <label className="range-field">
      <span>
        {label}
        <output>
          {Number(value.toFixed(2))}
          {unit}
        </output>
      </span>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onFocus={begin}
        onBlur={commit}
        onPointerDown={begin}
        onPointerUp={commit}
        onPointerCancel={commit}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
    </label>
  );
}
export function SelectField({
  label,
  value,
  onChange,
  options,
  disabled = false,
}: {
  label: string;
  value: string | number;
  onChange: (s: string) => void;
  disabled?: boolean;
  options: readonly string[] | { value: string; label: string }[];
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) =>
          typeof o === "string" ? (
            <option key={o} value={o}>
              {o
                .replace(/([a-z])([A-Z])/g, "$1 $2")
                .replace(/^./, (c) => c.toUpperCase())}
            </option>
          ) : (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ),
        )}
      </select>
    </label>
  );
}
export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="color-field">
        <input
          type="color"
          value={value}
          onFocus={() => useEditor.getState().begin()}
          onBlur={() => useEditor.getState().commit()}
          onChange={(e) => onChange(e.target.value)}
        />
        <code>{value.toUpperCase()}</code>
      </span>
    </label>
  );
}
export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details className="inspector-section" open={title !== "Appearance"}>
      <summary>
        <Icon name="chevron-right" />
        <h3>{title}</h3>
      </summary>
      <div className="section-body">{children}</div>
    </details>
  );
}
export function Modal({
  title,
  onClose,
  children,
  busy = false,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  busy?: boolean;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      aria-modal="true"
      className={wide ? "modal modal-wide" : "modal"}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={onClose} disabled={busy}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Segmented({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: { value: string; label: ReactNode }[];
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o, i) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          disabled={disabled}
          className={o.value === value ? "active" : ""}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => {
            const next =
              e.key === "ArrowRight"
                ? (i + 1) % options.length
                : e.key === "ArrowLeft"
                  ? (i - 1 + options.length) % options.length
                  : e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? options.length - 1
                      : -1;
            if (next < 0) return;
            e.preventDefault();
            onChange(options[next].value);
            (
              e.currentTarget.parentElement?.children[next] as HTMLButtonElement
            ).focus();
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
export function Stepper({
  label,
  value,
  onChange,
  min = 1,
  max = 8,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef(value);
  latest.current = value;
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const change = (delta: number) =>
    onChange(Math.max(min, Math.min(max, latest.current + delta)));
  return (
    <label className="field">
      <span>{label}</span>
      <span className="stepper">
        {[-1, 1].map((delta) => (
          <button
            key={delta}
            aria-label={`${delta < 0 ? "Decrease" : "Increase"} ${label}`}
            onClick={() => change(delta)}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const repeat = () => {
                change(delta);
                timer.current = setTimeout(repeat, 80);
              };
              timer.current = setTimeout(repeat, 400);
            }}
            onPointerUp={stop}
            onPointerCancel={stop}
          >
            <Icon name={delta < 0 ? "minus" : "plus"} />
          </button>
        ))}
        <input
          aria-label={label}
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            if (Number.isFinite(e.target.valueAsNumber))
              onChange(
                Math.max(
                  min,
                  Math.min(max, Math.round(e.target.valueAsNumber)),
                ),
              );
          }}
        />
      </span>
    </label>
  );
}
