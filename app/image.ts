import { toCss, type Color } from "./color";

export const GRID_SIZE = 5;
export const CELL_SIZE = 70;
export const MARGIN = CELL_SIZE / 2;
export const IMAGE_SIZE = GRID_SIZE * CELL_SIZE + 2 * MARGIN;
export const BACKGROUND = "#f0f0f0";

export const GRID_OFFSETS = Array.from(
  { length: GRID_SIZE + 1 },
  (_, i) => MARGIN + i * CELL_SIZE,
);

export type Point = { x: number; y: number };

export const position = (index: number) => ({
  row: Math.floor(index / GRID_SIZE),
  column: index % GRID_SIZE,
});

export const indexAt = (row: number, column: number) =>
  row * GRID_SIZE + column;

export const origin = (index: number): Point => ({
  x: MARGIN + position(index).column * CELL_SIZE,
  y: MARGIN + position(index).row * CELL_SIZE,
});

export const cellAt = ({ x, y }: Point) => {
  const column = Math.floor((x - MARGIN) / CELL_SIZE);
  const row = Math.floor((y - MARGIN) / CELL_SIZE);
  const isOnGrid = [column, row].every((n) => n >= 0 && n < GRID_SIZE);
  return isOnGrid ? indexAt(row, column) : null;
};

export async function downloadPng(cells: boolean[], color: Color) {
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_SIZE;
  canvas.height = IMAGE_SIZE;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not available.");
  context.fillStyle = BACKGROUND;
  context.fillRect(0, 0, IMAGE_SIZE, IMAGE_SIZE);
  context.fillStyle = toCss(color);
  cells.forEach((filled, i) => {
    const { x, y } = origin(i);
    if (filled) context.fillRect(x, y, CELL_SIZE, CELL_SIZE);
  });

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("The image could not be encoded as a PNG.");

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "identicon.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
