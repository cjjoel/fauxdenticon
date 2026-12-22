"use client";

import { useState } from "react";
import { Canvas } from "./canvas";
import { SWATCHES } from "./color";
import { ColorPicker } from "./color-picker";
import { GRID_SIZE, downloadPng, type Cell } from "./image";

const BLANK: Cell[] = Array(GRID_SIZE * GRID_SIZE).fill(null);

export function Editor() {
  const [cells, setCells] = useState(BLANK);
  const [color, setColor] = useState(SWATCHES[0].color);

  function paint(indexes: number[], filled: boolean) {
    setCells((previous) =>
      previous.map((current, i) => {
        if (!indexes.includes(i)) return current;
        return filled ? color : null;
      }),
    );
  }

  return (
    <div className="mx-auto mt-6 grid max-w-105 gap-8 md:max-w-none md:grid-cols-[420px_1fr]">
      <Canvas cells={cells} onPaint={paint} />
      <div className="self-start overflow-hidden rounded-md border border-line">
        <div className="p-4">
          <h2 className="mb-3 font-semibold">Color</h2>
          <ColorPicker color={color} onChange={setColor} />
        </div>
        <div className="flex flex-col gap-2 border-t border-line bg-panel p-4">
          <button
            type="button"
            disabled={!cells.some(Boolean)}
            onClick={() => downloadPng(cells)}
            className="h-9 cursor-pointer rounded-md bg-primary px-4 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Download PNG
          </button>
          <button
            type="button"
            onClick={() => setCells(BLANK)}
            className="h-9 cursor-pointer rounded-md border border-line bg-panel px-4 font-medium"
          >
            Clear
          </button>
          <p className="mt-1 text-xs text-muted">
            420 × 420 PNG, ready to upload as a profile picture.
          </p>
        </div>
      </div>
    </div>
  );
}
