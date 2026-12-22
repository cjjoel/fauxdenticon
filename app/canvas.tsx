import { toCss, type Color } from "./color";
import {
  BACKGROUND,
  CELL_SIZE,
  IMAGE_SIZE,
  MARGIN,
  GRID_SIZE,
  origin,
  position,
} from "./image";

const GRID_LINES = Array.from({ length: GRID_SIZE + 1 }, (_, i) => {
  const offset = MARGIN + i * CELL_SIZE;
  return `M${offset} ${MARGIN}V${IMAGE_SIZE - MARGIN}M${MARGIN} ${offset}H${IMAGE_SIZE - MARGIN}`;
}).join("");

const OUTSIDE_CIRCLE = `M0 0H${IMAGE_SIZE}V${IMAGE_SIZE}H0ZM${IMAGE_SIZE / 2} 0A${IMAGE_SIZE / 2} ${IMAGE_SIZE / 2} 0 1 0 ${IMAGE_SIZE / 2} ${IMAGE_SIZE}A${IMAGE_SIZE / 2} ${IMAGE_SIZE / 2} 0 1 0 ${IMAGE_SIZE / 2} 0Z`;

export function Canvas({
  cells,
  color,
  onToggle,
}: {
  cells: boolean[];
  color: Color;
  onToggle: (index: number) => void;
}) {
  return (
    <div className="relative aspect-square">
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
            onClick={() => onToggle(i)}
            className="cursor-pointer hover:bg-black/6"
          />
        ))}
      </div>
    </div>
  );
}
