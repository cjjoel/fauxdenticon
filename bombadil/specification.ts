import { always, next } from "@antithesishq/bombadil";
import { isAction } from "@antithesishq/bombadil/actions";
import { actions, extract } from "@antithesishq/bombadil/browser";
import {
  clicks,
  lastAction,
} from "@antithesishq/bombadil/browser/defaults/actions";

export * from "@antithesishq/bombadil/browser/defaults";

const CELL_SIZE = 70;
const CELL_ORIGINS = Array.from({ length: 25 }, (_, i) => ({
  x: 35 + (i % 5) * CELL_SIZE,
  y: 35 + Math.floor(i / 5) * CELL_SIZE,
}));
const SLIDER_STOPS = Array.from({ length: 21 }, (_, i) => i / 20);
const THUMB_SIZE = 22;
const KEY_CODES = [13, 32, 37, 38, 39, 40];

type Point = { x: number; y: number };

const isSamePoint = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

const cells = extract(({ document, window }) =>
  Array.from(
    document.querySelectorAll<HTMLButtonElement>('[role="gridcell"] button'),
    (button) => {
      const box = button.getBoundingClientRect();
      const center = {
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
      };
      return {
        name: button.getAttribute("aria-label"),
        isFilled: button.getAttribute("aria-pressed") === "true",
        isTabStop: button.tabIndex === 0,
        isFocused: button === document.activeElement,
        isOnScreen: center.y > 0 && center.y < window.innerHeight,
        center,
      };
    },
  ),
);

const cellColors = extract(({ document }) =>
  CELL_ORIGINS.map(({ x, y }) => {
    const selector = `svg rect[x="${x}"][y="${y}"][width="${CELL_SIZE}"]`;
    return document.querySelector(selector)?.getAttribute("fill") ?? null;
  }),
);

const sliders = extract(({ document, window }) =>
  Array.from(
    document.querySelectorAll<HTMLInputElement>('input[type="range"]'),
    (input) => {
      const box = input.getBoundingClientRect();
      const y = box.top + box.height / 2;
      return {
        value: input.valueAsNumber,
        min: Number(input.min),
        max: Number(input.max),
        start: box.left + THUMB_SIZE / 2,
        travel: box.width - THUMB_SIZE,
        y,
        isOnScreen: y > 0 && y < window.innerHeight,
      };
    },
  ),
);

const swatches = extract(({ document, window }) =>
  Array.from(
    document.querySelectorAll('[aria-label="Color swatches"] button'),
    (button) => ({
      name: button.getAttribute("aria-label"),
      isPressed: button.getAttribute("aria-pressed") === "true",
      rgb: window
        .getComputedStyle(button)
        .backgroundColor.match(/[\d.]+/g)!
        .map(Number),
    }),
  ),
);

const canDownload = extract(({ document }) =>
  Array.from(document.querySelectorAll("button")).some(
    (button) => button.textContent === "Download PNG" && !button.disabled,
  ),
);

type Slider = (typeof sliders.current)[number];

const thumbCenter = ({ value, min, max, start, travel, y }: Slider): Point => ({
  x: start + ((value - min) / (max - min)) * travel,
  y,
});

const selectedColor = () => {
  const [h, s, l] = sliders.current.map(({ value }) => value);
  return `hsl(${h} ${s}% ${l}%)`;
};

const selectedRgb = () => {
  const [h, s, l] = sliders.current.map(({ value }) => value);
  const chroma = (s / 100) * Math.min(l / 100, 1 - l / 100);
  return [0, 8, 4].map((offset) => {
    const k = (offset + h / 30) % 12;
    return 255 * (l / 100 - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  });
};

const filledCells = () => cells.current.map(({ isFilled }) => isFilled);

const isSame = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

const clickedName = () => {
  const action = lastAction.current;
  if (!action || !isAction(action, "Click")) return null;
  const { accessibleName, textContent } = action.Click.fingerprint;
  return accessibleName ?? textContent;
};

const lastDrag = () => {
  const action = lastAction.current;
  return action && isAction(action, "MouseDrag") ? action.MouseDrag : null;
};

const hasNavigated = () =>
  ["Reload", "Back", "Forward"].some((name) => name === lastAction.current);

export const downloadIsEnabledOnlyWhenACellIsFilled = always(
  () => canDownload.current === filledCells().some(Boolean),
);

export const gridHasOneTabStop = always(
  () => cells.current.filter(({ isTabStop }) => isTabStop).length === 1,
);

export const clickingACellTogglesOnlyThatCell = always(() => {
  const before = cells.current;
  return next(() => {
    const clicked = before.findIndex(({ name }) => name === clickedName());
    if (clicked === -1) return true;
    const expected = before.map(({ isFilled }, i) =>
      i === clicked ? !isFilled : isFilled,
    );
    return isSame(filledCells(), expected);
  });
});

export const draggingLeavesBothEndsInTheSameState = always(() => {
  const before = cells.current;
  return next(() => {
    const drag = lastDrag();
    if (!drag) return true;
    const from = before.findIndex(({ center }) =>
      isSamePoint(center, drag.from),
    );
    const to = before.findIndex(({ center }) => isSamePoint(center, drag.to));
    if (from === -1 || to === -1) return true;
    const filled = filledCells();
    const expected = !before[from].isFilled;
    return filled[from] === expected && filled[to] === expected;
  });
});

export const clearEmptiesTheGridAndKeepsTheColor = always(() => {
  const colorBefore = selectedColor();
  return next(
    () =>
      clickedName() !== "Clear" ||
      (!filledCells().some(Boolean) && selectedColor() === colorBefore),
  );
});

export const clickingASwatchSelectsItsColor = always(() => {
  const clicked = swatches.current.find(({ name }) => name === clickedName());
  if (!clicked) return true;
  const pressed = swatches.current.filter(({ isPressed }) => isPressed);
  return (
    isSame(pressed, [clicked]) &&
    selectedRgb().every((channel, i) => Math.abs(channel - clicked.rgb[i]) <= 1)
  );
});

export const draggingASliderSetsOnlyItsValue = always(() => {
  const before = sliders.current;
  return next(() => {
    const drag = lastDrag();
    if (!drag) return true;
    const dragged = before.findIndex((slider) =>
      isSamePoint(thumbCenter(slider), drag.from),
    );
    if (dragged === -1) return true;
    return sliders.current.every(({ value }, i) => {
      if (i !== dragged) return value === before[i].value;
      const { min, max, start, travel } = before[i];
      const unitsPerPixel = (max - min) / travel;
      const expected = min + (drag.to.x - start) * unitsPerPixel;
      return Math.abs(value - expected) <= 1 + unitsPerPixel;
    });
  });
});

export const paintedCellsGetTheSelectedColor = always(() => {
  const before = cellColors.current;
  return next(() =>
    cellColors.current.every(
      (color, i) =>
        color === null || color === before[i] || color === selectedColor(),
    ),
  );
});

export const changingTheColorKeepsTheSameCellsFilled = always(() => {
  const colorBefore = selectedColor();
  const filledBefore = filledCells();
  return next(
    () =>
      hasNavigated() ||
      selectedColor() === colorBefore ||
      isSame(filledCells(), filledBefore),
  );
});

export const changingTheColorNeverRecolorsCells = always(() => {
  const colorBefore = selectedColor();
  const cellColorsBefore = cellColors.current;
  return next(
    () =>
      hasNavigated() ||
      selectedColor() === colorBefore ||
      cellColors.current.every(
        (color, i) => color === null || color === cellColorsBefore[i],
      ),
  );
});

export const controlClicks = clicks.filter(
  (action) =>
    isAction(action, "Click") &&
    !action.Click.fingerprint.accessibleName?.startsWith("Row "),
);

export const canvasDrags = actions(() => {
  const reachable = cells.current.filter(({ isOnScreen }) => isOnScreen);
  return reachable.flatMap((from) =>
    reachable
      .filter((to) => to !== from)
      .map((to) => ({
        MouseDrag: {
          from: from.center,
          to: to.center,
          steps: [1, 10] as [number, number],
          delayMillis: 1,
        },
      })),
  );
});

export const sliderDrags = actions(() =>
  sliders.current
    .filter(({ isOnScreen }) => isOnScreen)
    .flatMap((slider) =>
      SLIDER_STOPS.map((stop) => ({
        MouseDrag: {
          from: thumbCenter(slider),
          to: { x: slider.start + stop * slider.travel, y: slider.y },
          steps: [1, 10] as [number, number],
          delayMillis: 1,
        },
      })),
    ),
);

export const cellKeys = actions(() =>
  cells.current.some(({ isFocused }) => isFocused)
    ? KEY_CODES.map((code) => ({ PressKey: { code } }))
    : [],
);
