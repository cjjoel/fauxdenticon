"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BLANK, SWATCHES, css, type Editor, type Guide, type PickerKind } from "./editor";
import { VariantA, VariantB, VariantC } from "./variants";

const VARIANTS = [
  { key: "A", name: "Single column", Component: VariantA, picker: "swatches" },
  { key: "B", name: "Side panel", Component: VariantB, picker: "sliders" },
  { key: "C", name: "Full-screen editor", Component: VariantC, picker: "both" },
] as const;
const PICKERS: PickerKind[] = ["swatches", "sliders", "both"];
const GUIDES: Guide[] = ["faint", "dashed", "shaded"];

export function Prototype() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [cells, setCells] = useState(BLANK);
  const [color, setColor] = useState(SWATCHES[0]);

  const index = Math.max(0, VARIANTS.findIndex(({ key }) => key === params.get("variant")));
  const variant = VARIANTS[index];
  const override = PICKERS.find((kind) => kind === params.get("picker"));
  const guide = GUIDES.find((kind) => kind === params.get("guide")) ?? "faint";
  const editor: Editor = { cells, setCells, color, setColor, picker: override ?? variant.picker, guide };

  const setParam = useCallback(
    (name: string, value: string) => {
      const next = new URLSearchParams(params);
      if (value) next.set(name, value);
      else next.delete(name);
      router.replace(`${pathname}?${next}`, { scroll: false });
    },
    [params, pathname, router],
  );

  const cycle = useCallback(
    (step: number) => setParam("variant", VARIANTS[(index + step + VARIANTS.length) % VARIANTS.length].key),
    [index, setParam],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowLeft") cycle(-1);
      if (event.key === "ArrowRight") cycle(1);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cycle]);

  return (
    <div className="proto min-h-dvh pb-20">
      <variant.Component {...editor} />
      <div className="fixed bottom-3 left-1/2 z-10 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-fuchsia-700 px-3 py-1.5 text-xs text-white shadow-lg">
        <button type="button" aria-label="Previous variant" className="px-1 text-base" onClick={() => cycle(-1)}>←</button>
        <span className="whitespace-nowrap font-semibold">
          {variant.key}<span className="hidden sm:inline"> ({variant.name})</span>
        </span>
        <button type="button" aria-label="Next variant" className="px-1 text-base" onClick={() => cycle(1)}>→</button>
        <select
          aria-label="Color picker"
          className="rounded bg-fuchsia-900 px-1 py-1"
          value={override ?? ""}
          onChange={(event) => setParam("picker", event.target.value)}
        >
          <option value="">Picker: default</option>
          <option value="swatches">Swatches</option>
          <option value="sliders">Sliders</option>
          <option value="both">Swatches + sliders</option>
        </select>
        <select
          aria-label="Crop guide"
          className="rounded bg-fuchsia-900 px-1 py-1"
          value={guide}
          onChange={(event) => setParam("guide", event.target.value)}
        >
          <option value="faint">Guide: faint</option>
          <option value="dashed">Guide: dashed</option>
          <option value="shaded">Guide: shaded</option>
        </select>
        <span className="hidden whitespace-nowrap tabular-nums md:inline">{cells.filter(Boolean).length}/25 · {css(color)}</span>
      </div>
    </div>
  );
}
