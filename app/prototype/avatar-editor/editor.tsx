"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type Color = { h: number; s: number; l: number };
export type PickerKind = "swatches" | "sliders" | "both";
export type Guide = "faint" | "dashed" | "shaded";
export type Editor = {
  cells: boolean[];
  setCells: (update: (cells: boolean[]) => boolean[]) => void;
  color: Color;
  setColor: (color: Color) => void;
  picker: PickerKind;
  guide: Guide;
};

const SIZE = 5;
const CELL = 70;
const MARGIN = 35;
const IMAGE = 420;
const BACKGROUND = "#f0f0f0";
const HUE_NAMES = ["Red", "Orange", "Yellow", "Lime", "Green", "Mint", "Cyan", "Azure", "Blue", "Violet", "Magenta", "Rose"];

export const SWATCHES: Color[] = HUE_NAMES.map((_, i) => ({ h: i * 30, s: 55, l: 62 }));
export const BLANK: boolean[] = Array(SIZE * SIZE).fill(false);
export const css = ({ h, s, l }: Color) => `hsl(${h} ${s}% ${l}%)`;

export function Canvas({ cells, setCells, color, guide }: Editor) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const stroke = useRef<{ x: number; y: number; fill: boolean | null } | null>(null);

  function paint(event: PointerEvent<HTMLDivElement>) {
    const current = stroke.current;
    if (!current) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * IMAGE;
    const y = ((event.clientY - box.top) / box.height) * IMAGE;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - current.x, y - current.y) / 10));
    const hits = new Set<number>();
    for (let i = 0; i <= steps; i++) {
      const col = Math.floor((current.x + ((x - current.x) * i) / steps - MARGIN) / CELL);
      const row = Math.floor((current.y + ((y - current.y) * i) / steps - MARGIN) / CELL);
      if (col >= 0 && col < SIZE && row >= 0 && row < SIZE) hits.add(row * SIZE + col);
    }
    current.x = x;
    current.y = y;
    if (!hits.size) return;
    const fill = current.fill ?? !cells[[...hits][0]];
    current.fill = fill;
    setCells((previous) => previous.map((on, i) => (hits.has(i) ? fill : on)));
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = {
      x: ((event.clientX - box.left) / box.width) * IMAGE,
      y: ((event.clientY - box.top) / box.height) * IMAGE,
      fill: null,
    };
    paint(event);
  }

  function stop() {
    stroke.current = null;
  }

  function move(event: KeyboardEvent, index: number) {
    const row = Math.floor(index / SIZE);
    const col = index % SIZE;
    const target = {
      ArrowLeft: [row, col - 1],
      ArrowRight: [row, col + 1],
      ArrowUp: [row - 1, col],
      ArrowDown: [row + 1, col],
    }[event.key];
    if (!target) return;
    event.preventDefault();
    const [nextRow, nextCol] = target.map((n) => Math.min(SIZE - 1, Math.max(0, n)));
    const next = nextRow * SIZE + nextCol;
    setActive(next);
    buttons.current[next]?.focus();
  }

  return (
    <div
      className="proto-canvas relative aspect-square w-full overflow-hidden"
      role="group"
      aria-label="Avatar canvas, 5 by 5. Use arrow keys to move and Space to toggle."
      onPointerDown={start}
      onPointerMove={paint}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
    >
      <svg viewBox={`0 0 ${IMAGE} ${IMAGE}`} className="absolute inset-0 size-full" aria-hidden>
        <rect width={IMAGE} height={IMAGE} fill={BACKGROUND} />
        <path
          d={Array.from({ length: SIZE + 1 }, (_, i) => {
            const p = MARGIN + i * CELL;
            return `M${p} ${MARGIN}V${IMAGE - MARGIN}M${MARGIN} ${p}H${IMAGE - MARGIN}`;
          }).join("")}
          stroke="#000"
          strokeOpacity={0.09}
          vectorEffect="non-scaling-stroke"
        />
        {cells.map((on, i) =>
          on ? (
            <rect
              key={i}
              x={MARGIN + (i % SIZE) * CELL}
              y={MARGIN + Math.floor(i / SIZE) * CELL}
              width={CELL}
              height={CELL}
              fill={css(color)}
              shapeRendering="crispEdges"
            />
          ) : null,
        )}
        {guide === "shaded" && (
          <path
            d={`M0 0H${IMAGE}V${IMAGE}H0ZM210 0A210 210 0 1 0 210 420A210 210 0 1 0 210 0Z`}
            fill="#000"
            fillOpacity={0.14}
            fillRule="evenodd"
          />
        )}
        {guide !== "shaded" && (
          <circle
            cx={210}
            cy={210}
            r={209}
            fill="none"
            stroke="#000"
            strokeOpacity={guide === "faint" ? 0.18 : 0.5}
            strokeWidth={guide === "faint" ? 1 : 1.5}
            strokeDasharray={guide === "dashed" ? "6 5" : undefined}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <div className="absolute grid grid-cols-5 grid-rows-5" style={{ inset: `${(MARGIN / IMAGE) * 100}%` }}>
        {cells.map((on, i) => (
          <button
            key={i}
            ref={(node) => {
              buttons.current[i] = node;
            }}
            type="button"
            tabIndex={i === active ? 0 : -1}
            aria-pressed={on}
            aria-label={`Row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}`}
            onFocus={() => setActive(i)}
            onKeyDown={(event) => move(event, i)}
            onClick={(event) => {
              if (event.detail === 0) setCells((previous) => previous.map((value, j) => (j === i ? !value : value)));
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Range({ label, value, min, max, unit, track, color, onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  track: string;
  color: Color;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-[var(--muted)]">{value}{unit}</span>
      </span>
      <input
        className="proto-range"
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        aria-valuetext={`${value}${unit}`}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        style={{ "--track": track, "--thumb": css(color) } as CSSProperties}
      />
    </label>
  );
}

export function Picker({ color, setColor, picker, columns }: Editor & { columns: string }) {
  const hueTrack = `linear-gradient(to right, ${Array.from({ length: 13 }, (_, i) => css({ ...color, h: i * 30 })).join(", ")})`;
  return (
    <div className="flex flex-col gap-3">
      {picker !== "sliders" && (
        <div role="group" aria-label="Color swatches" className={`grid gap-2 ${columns}`}>
          {SWATCHES.map((swatch, i) => {
            const selected = css(swatch) === css(color);
            return (
              <button
                key={swatch.h}
                type="button"
                aria-label={HUE_NAMES[i]}
                aria-pressed={selected}
                onClick={() => setColor(swatch)}
                className="h-9 rounded-md"
                style={{
                  background: css(swatch),
                  boxShadow: selected ? "0 0 0 2px var(--bg), 0 0 0 4px var(--text)" : "inset 0 0 0 1px rgb(0 0 0 / 0.12)",
                }}
              />
            );
          })}
        </div>
      )}
      {picker !== "swatches" && (
        <Range
          label="Hue"
          value={color.h}
          min={0}
          max={359}
          unit="°"
          track={hueTrack}
          color={color}
          onChange={(h) => setColor({ ...color, h })}
        />
      )}
      {picker !== "swatches" && (
        <>
          <Range
            label="Saturation"
            value={color.s}
            min={45}
            max={65}
            unit="%"
            track={`linear-gradient(to right, ${css({ ...color, s: 45 })}, ${css({ ...color, s: 65 })})`}
            color={color}
            onChange={(s) => setColor({ ...color, s })}
          />
          <Range
            label="Lightness"
            value={color.l}
            min={55}
            max={75}
            unit="%"
            track={`linear-gradient(to right, ${css({ ...color, l: 55 })}, ${css({ ...color, l: 75 })})`}
            color={color}
            onChange={(l) => setColor({ ...color, l })}
          />
        </>
      )}
    </div>
  );
}

export function ClearButton({ setCells, className = "" }: Editor & { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => setCells(() => BLANK)}
      className={`h-9 rounded-md border border-[var(--line)] bg-[var(--panel)] px-4 font-medium ${className}`}
    >
      Clear
    </button>
  );
}

export function DownloadButton({ cells, color, className = "" }: Editor & { className?: string }) {
  function download() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = IMAGE;
    const context = canvas.getContext("2d")!;
    context.fillStyle = BACKGROUND;
    context.fillRect(0, 0, IMAGE, IMAGE);
    context.fillStyle = css(color);
    cells.forEach((on, i) => {
      if (on) context.fillRect(MARGIN + (i % SIZE) * CELL, MARGIN + Math.floor(i / SIZE) * CELL, CELL, CELL);
    });
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob!);
      const link = document.createElement("a");
      link.href = url;
      link.download = "identicon.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  }
  return (
    <button
      type="button"
      disabled={!cells.includes(true)}
      onClick={download}
      className={`h-9 rounded-md bg-[var(--primary)] px-4 font-medium text-white ${className}`}
    >
      Download PNG
    </button>
  );
}

export function Disclaimer() {
  return <p className="text-xs text-[var(--muted)]">Not affiliated with GitHub.</p>;
}
