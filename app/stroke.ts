import { GRID_OFFSETS, cellAt, type Point } from "./image";

const MIN_PROGRESS = 1e-6;

export function cellsBetween(from: Point, to: Point) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const stops = GRID_OFFSETS.flatMap((offset) => [
    (offset - from.x) / dx,
    (offset - from.y) / dy,
  ])
    .filter((progress) => progress > 0 && progress < 1)
    .concat(0, 1)
    .sort((a, b) => a - b);

  return stops.slice(1).flatMap((stop, i) => {
    if (stop - stops[i] < MIN_PROGRESS) return [];
    const middle = (stops[i] + stop) / 2;
    return cellAt({ x: from.x + dx * middle, y: from.y + dy * middle }) ?? [];
  });
}
