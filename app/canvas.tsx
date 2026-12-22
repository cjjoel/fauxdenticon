import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { toCss, type Color } from "./color";
import {
  BACKGROUND,
  CELL_SIZE,
  GRID_OFFSETS,
  GRID_SIZE,
  IMAGE_SIZE,
  MARGIN,
  indexAt,
  origin,
  position,
  type Point,
} from "./image";
import { cellsBetween } from "./stroke";

const ROWS = Array.from({ length: GRID_SIZE }, (_, row) =>
  Array.from({ length: GRID_SIZE }, (_, column) => indexAt(row, column)),
);

const GRID_LINES = GRID_OFFSETS.map(
  (offset) =>
    `M${offset} ${MARGIN}V${IMAGE_SIZE - MARGIN}M${MARGIN} ${offset}H${IMAGE_SIZE - MARGIN}`,
).join("");

const OUTSIDE_CIRCLE = `M0 0H${IMAGE_SIZE}V${IMAGE_SIZE}H0ZM${IMAGE_SIZE / 2} 0A${IMAGE_SIZE / 2} ${IMAGE_SIZE / 2} 0 1 0 ${IMAGE_SIZE / 2} ${IMAGE_SIZE}A${IMAGE_SIZE / 2} ${IMAGE_SIZE / 2} 0 1 0 ${IMAGE_SIZE / 2} 0Z`;

const ARROW_STEPS: Record<string, { rows: number; columns: number }> = {
  ArrowUp: { rows: -1, columns: 0 },
  ArrowDown: { rows: 1, columns: 0 },
  ArrowLeft: { rows: 0, columns: -1 },
  ArrowRight: { rows: 0, columns: 1 },
};

const clampToGrid = (n: number) => Math.min(Math.max(n, 0), GRID_SIZE - 1);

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
  const [tabStop, setTabStop] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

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

  function handleKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) onPaint([index], !cells[index]);
      return;
    }
    const step = ARROW_STEPS[event.key];
    const hasModifier = event.altKey || event.ctrlKey || event.metaKey;
    if (!step || hasModifier) return;
    event.preventDefault();
    const row = clampToGrid(position(index).row + step.rows);
    const column = clampToGrid(position(index).column + step.columns);
    buttons.current[indexAt(row, column)]?.focus();
  }

  function suppressSpaceClick(event: KeyboardEvent) {
    if (event.key === " ") event.preventDefault();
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
      <div
        role="grid"
        aria-label="Identicon canvas, 5 by 5. Use the arrow keys to move between cells and Space or Enter to fill or empty one."
        className="absolute inset-1/12 grid grid-rows-5"
      >
        {ROWS.map((indexes, row) => (
          <div key={row} role="row" className="grid grid-cols-5">
            {indexes.map((i, column) => (
              <div key={i} role="gridcell" className="grid">
                <button
                  ref={(button) => {
                    buttons.current[i] = button;
                  }}
                  type="button"
                  aria-label={`Row ${row + 1}, column ${column + 1}`}
                  aria-pressed={cells[i]}
                  tabIndex={i === tabStop ? 0 : -1}
                  onFocus={() => setTabStop(i)}
                  onKeyDown={(event) => handleKeyDown(event, i)}
                  onKeyUp={suppressSpaceClick}
                  onClick={(event) => {
                    const isFromScreenReader = event.detail === 0;
                    if (isFromScreenReader) onPaint([i], !cells[i]);
                  }}
                  className="cursor-pointer -outline-offset-2 outline-black hover:bg-black/6 focus-visible:inset-ring-4 focus-visible:inset-ring-white focus-visible:outline-2"
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
