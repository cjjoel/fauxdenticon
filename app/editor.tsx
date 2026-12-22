"use client";

import { useState } from "react";
import { Canvas, SIZE } from "./canvas";
import { SWATCHES } from "./color";
import { ColorPicker } from "./color-picker";

const BLANK: boolean[] = Array(SIZE * SIZE).fill(false);

export function Editor() {
  const [cells, setCells] = useState(BLANK);
  const [color, setColor] = useState(SWATCHES[0].color);

  function toggle(index: number) {
    setCells((previous) =>
      previous.map((filled, i) => (i === index ? !filled : filled)),
    );
  }

  return (
    <div className="mt-6 grid gap-8 md:grid-cols-[420px_1fr]">
      <Canvas cells={cells} color={color} onToggle={toggle} />
      <div className="self-start overflow-hidden rounded-md border border-line">
        <div className="p-4">
          <h2 className="mb-3 font-semibold">Color</h2>
          <ColorPicker color={color} onChange={setColor} />
        </div>
        <div className="border-t border-line bg-panel p-4">
          <button
            type="button"
            onClick={() => setCells(BLANK)}
            className="h-9 w-full cursor-pointer rounded-md border border-line bg-panel px-4 font-medium"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
