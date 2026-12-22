import type { CSSProperties } from "react";
import { SWATCHES, toCss, type Color } from "./color";

const HUE_STOPS = [0, 60, 120, 180, 240, 300, 359];

function Slider({
  label,
  unit,
  min,
  max,
  value,
  stops = [min, max],
  toColor,
  onChange,
}: {
  label: string;
  unit: string;
  min: number;
  max: number;
  value: number;
  stops?: number[];
  toColor: (value: number) => Color;
  onChange: (color: Color) => void;
}) {
  const track = stops.map((stop) => {
    const progress = (stop - min) / (max - min);
    return `${toCss(toColor(stop))} calc(var(--slider-thumb-size) / 2 + (100% - var(--slider-thumb-size)) * ${progress})`;
  });

  return (
    <label className="block text-xs">
      <span className="flex justify-between">
        <span className="font-medium">{label}</span>
        <span className="text-muted tabular-nums">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        aria-valuetext={`${value}${unit}`}
        onChange={(event) => onChange(toColor(event.target.valueAsNumber))}
        style={
          {
            "--slider-track": `linear-gradient(to right, ${track.join(", ")})`,
            "--slider-thumb": toCss(toColor(value)),
          } as CSSProperties
        }
      />
    </label>
  );
}

export function ColorPicker({
  color,
  onChange,
}: {
  color: Color;
  onChange: (color: Color) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        aria-label="Color swatches"
        className="grid grid-cols-6 gap-2"
      >
        {SWATCHES.map((swatch) => (
          <button
            key={swatch.name}
            type="button"
            aria-label={swatch.name}
            aria-pressed={toCss(swatch.color) === toCss(color)}
            onClick={() => onChange(swatch.color)}
            className="h-9 cursor-pointer rounded-md inset-ring inset-ring-black/12 aria-pressed:ring-2 aria-pressed:ring-foreground aria-pressed:ring-offset-2 aria-pressed:ring-offset-background aria-pressed:outline-offset-4"
            style={{ backgroundColor: toCss(swatch.color) }}
          />
        ))}
      </div>
      <Slider
        label="Hue"
        unit="°"
        min={0}
        max={359}
        value={color.h}
        stops={HUE_STOPS}
        toColor={(h) => ({ ...color, h })}
        onChange={onChange}
      />
      <Slider
        label="Saturation"
        unit="%"
        min={45}
        max={65}
        value={color.s}
        toColor={(s) => ({ ...color, s })}
        onChange={onChange}
      />
      <Slider
        label="Lightness"
        unit="%"
        min={55}
        max={75}
        value={color.l}
        toColor={(l) => ({ ...color, l })}
        onChange={onChange}
      />
    </div>
  );
}
