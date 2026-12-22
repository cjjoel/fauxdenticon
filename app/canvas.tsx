import { toCss, type Color } from "./color";

export const SIZE = 5;
const CELL = 70;
const MARGIN = CELL / 2;
const IMAGE = SIZE * CELL + 2 * MARGIN;

const GRID_LINES = Array.from({ length: SIZE + 1 }, (_, i) => {
  const offset = MARGIN + i * CELL;
  return `M${offset} ${MARGIN}V${IMAGE - MARGIN}M${MARGIN} ${offset}H${IMAGE - MARGIN}`;
}).join("");

const OUTSIDE_CIRCLE = `M0 0H${IMAGE}V${IMAGE}H0ZM${IMAGE / 2} 0A${IMAGE / 2} ${IMAGE / 2} 0 1 0 ${IMAGE / 2} ${IMAGE}A${IMAGE / 2} ${IMAGE / 2} 0 1 0 ${IMAGE / 2} 0Z`;

const position = (index: number) => ({
  row: Math.floor(index / SIZE),
  column: index % SIZE,
});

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
        viewBox={`0 0 ${IMAGE} ${IMAGE}`}
        className="absolute inset-0 size-full"
        aria-hidden
      >
        <rect width={IMAGE} height={IMAGE} fill="#f0f0f0" />
        {cells.map(
          (filled, i) =>
            filled && (
              <rect
                key={i}
                x={MARGIN + position(i).column * CELL}
                y={MARGIN + position(i).row * CELL}
                width={CELL}
                height={CELL}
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
