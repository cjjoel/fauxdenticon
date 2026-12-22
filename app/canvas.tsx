import { useRef, type PointerEvent } from "react";
import { toCss, type Color } from "./color";
import {
  BACKGROUND,
  CELL_SIZE,
  GRID_OFFSETS,
  IMAGE_SIZE,
  MARGIN,
  origin,
  position,
  type Point,
} from "./image";
import { cellsBetween } from "./stroke";

const GRID_LINES = GRID_OFFSETS.map(
  (offset) =>
    `M${offset} ${MARGIN}V${IMAGE_SIZE - MARGIN}M${MARGIN} ${offset}H${IMAGE_SIZE - MARGIN}`,
).join("");

const OUTSIDE_CIRCLE = `M0 0H${IMAGE_SIZE}V${IMAGE_SIZE}H0ZM${IMAGE_SIZE / 2} 0A${IMAGE_SIZE / 2} ${IMAGE_SIZE / 2} 0 1 0 ${IMAGE_SIZE / 2} ${IMAGE_SIZE}A${IMAGE_SIZE / 2} ${IMAGE_SIZE / 2} 0 1 0 ${IMAGE_SIZE / 2} 0Z`;

type Stroke = { pointerId: number; last: Point; fills: boolean | null };

function pointOnImage(event: PointerEvent<HTMLElement>): Point {
  const box = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * IMAGE_SIZE,
    y: ((event.clientY - box.top) / box.height) * IMAGE_SIZE,
  };
}

export function Canvas({
  cells,
  color,
  onPaint,
}: {
  cells: boolean[];
  color: Color;
  onPaint: (indexes: number[], filled: boolean) => void;
}) {
  const stroke = useRef<Stroke | null>(null);

  function startStroke(event: PointerEvent<HTMLElement>) {
    const isPrimaryPress =
      event.isPrimary && event.button === 0 && !event.ctrlKey;
    if (stroke.current || !isPrimaryPress) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointOnImage(event);
    stroke.current = { pointerId: event.pointerId, last: point, fills: null };
    paintTo(stroke.current, point);
  }

  function continueStroke(event: PointerEvent<HTMLElement>) {
    if (stroke.current?.pointerId !== event.pointerId) return;
    const isPrimaryHeld = (event.buttons & 1) === 1;
    if (!isPrimaryHeld) return endStroke(event);
    paintTo(stroke.current, pointOnImage(event));
  }

  function endStroke(event: PointerEvent<HTMLElement>) {
    if (stroke.current?.pointerId === event.pointerId) stroke.current = null;
  }

  function paintTo(current: Stroke, point: Point) {
    const path = cellsBetween(current.last, point);
    current.last = point;
    if (path.length === 0) return;
    current.fills ??= !cells[path[0]];
    onPaint(path, current.fills);
  }

  return (
    <div
      className="relative aspect-square touch-none select-none active:cursor-pointer"
      onPointerDown={startStroke}
      onPointerMove={continueStroke}
      onPointerUp={endStroke}
      onPointerCancel={endStroke}
    >
      <svg
        viewBox={`0 0 ${IMAGE_SIZE} ${IMAGE_SIZE}`}
        className="absolute inset-0 size-full"
        aria-hidden
      >
        <rect width={IMAGE_SIZE} height={IMAGE_SIZE} fill={BACKGROUND} />
        {cells.map(
          (filled, i) =>
            filled && (
              <rect
                key={i}
                {...origin(i)}
                width={CELL_SIZE}
                height={CELL_SIZE}
                fill={toCss(color)}
                shapeRendering="crispEdges"
              />
            ),
        )}
        <path
          d={GRID_LINES}
          stroke="#000"
          strokeOpacity={0.09}
          vectorEffect="non-scaling-stroke"
          transform="translate(0.5 0.5)"
        />
        <path
          d={OUTSIDE_CIRCLE}
          fill="#000"
          fillOpacity={0.14}
          fillRule="evenodd"
        />
      </svg>
      <div className="absolute inset-1/12 grid grid-cols-5 grid-rows-5">
        {cells.map((filled, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Row ${position(i).row + 1}, column ${position(i).column + 1}`}
            aria-pressed={filled}
            onClick={(event) => {
              const isFromKeyboard = event.detail === 0;
              if (isFromKeyboard) onPaint([i], !filled);
            }}
            className="cursor-pointer hover:bg-black/6"
          />
        ))}
      </div>
    </div>
  );
}
