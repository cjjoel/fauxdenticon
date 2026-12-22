import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";

const cells = (page: Page) =>
  page.getByRole("button", { name: /^Row \d, column \d$/ });

const cell = (page: Page, row: number, column: number) =>
  page.getByRole("button", { name: `Row ${row}, column ${column}` });

const pressedStates = (page: Page) =>
  cells(page).evaluateAll((buttons) =>
    buttons.map((button) => button.getAttribute("aria-pressed") === "true"),
  );

const movePointerOffGrid = (page: Page) => page.mouse.move(0, 0);

const decodePng = async (page: Page, png: Buffer) => {
  const { width, height, data } = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    return {
      width: image.width,
      height: image.height,
      data: Array.from(
        context.getImageData(0, 0, image.width, image.height).data,
      ),
    };
  }, png.toString("base64"));

  return {
    width,
    height,
    pixel: (x: number, y: number) => {
      const start = (Math.floor(y) * width + Math.floor(x)) * 4;
      return data.slice(start, start + 4);
    },
  };
};

const colorAt = async (page: Page, x: number, y: number) => {
  const clip = { x: Math.floor(x), y: Math.floor(y), width: 1, height: 1 };
  const { pixel } = await decodePng(page, await page.screenshot({ clip }));
  return pixel(0, 0);
};

const centerColor = async (page: Page, row: number, column: number) => {
  await movePointerOffGrid(page);
  const { width, height, pixel } = await decodePng(
    page,
    await cell(page, row, column).screenshot(),
  );
  const [red, green, blue] = pixel(width / 2, height / 2);
  return `rgb(${red}, ${green}, ${blue})`;
};

const gridWithFilled = (...filled: number[]) =>
  Array.from({ length: 25 }, (_, i) => filled.includes(i));

type Point = { x: number; y: number };

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

const canvasBox = async (page: Page) => {
  const grid = await boxOf(page.getByRole("grid"));
  const margin = grid.width / 10;
  return {
    x: grid.x - margin,
    y: grid.y - margin,
    width: grid.width + 2 * margin,
    height: grid.height + 2 * margin,
  };
};

const cellCenter = async (
  page: Page,
  row: number,
  column: number,
): Promise<Point> => {
  const box = await boxOf(cell(page, row, column));
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const drag = async (page: Page, [start, ...rest]: Point[], steps = 10) => {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (const { x, y } of rest) await page.mouse.move(x, y, { steps });
  await page.mouse.up();
};

const touchScreen = async (page: Page) => {
  const session = await page.context().newCDPSession(page);
  const send = (
    type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
    touchPoints: Point[],
  ) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: touchPoints.map((point, id) => ({ ...point, id })),
    });
  return {
    press: (...points: Point[]) => send("touchStart", points),
    move: (...points: Point[]) => send("touchMove", points),
    release: () => send("touchEnd", []),
    cancel: () => send("touchCancel", []),
  };
};

const swipe = async (page: Page, from: Point, to: Point) => {
  const touch = await touchScreen(page);
  const steps = 10;
  await touch.press(from);
  for (let i = 1; i <= steps; i++) {
    await touch.move({
      x: from.x + ((to.x - from.x) * i) / steps,
      y: from.y + ((to.y - from.y) * i) / steps,
    });
  }
  await touch.release();
};

const scrollPosition = (page: Page) => page.evaluate(() => window.scrollY);

const swatchGroup = (page: Page) =>
  page.getByRole("group", { name: "Color swatches" });

const swatches = (page: Page) => swatchGroup(page).getByRole("button");

const selectedSwatches = (page: Page) =>
  swatchGroup(page).getByRole("button", { pressed: true });

const slider = (page: Page, name: "Hue" | "Saturation" | "Lightness") =>
  page.getByRole("slider", { name });

const downloadButton = (page: Page) =>
  page.getByRole("button", { name: "Download PNG" });

const clearButton = (page: Page) => page.getByRole("button", { name: "Clear" });

const downloadPng = async (page: Page) => {
  const downloading = page.waitForEvent("download");
  await downloadButton(page).click();
  const download = await downloading;
  return {
    name: download.suggestedFilename(),
    file: await readFile(await download.path()),
  };
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("opens with a blank 5×5 grid", async ({ page }) => {
  await expect(page).toHaveTitle("Fauxdenticon");
  await expect(
    page.getByRole("heading", { name: "Create your identicon" }),
  ).toBeVisible();
  await expect(cells(page)).toHaveCount(25);
  expect(await pressedStates(page)).toEqual(gridWithFilled());
});

test("clicking a cell toggles only that cell", async ({ page }) => {
  await cell(page, 2, 3).click();
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(7));

  await cell(page, 4, 1).click();
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(7, 15));

  await cell(page, 2, 3).click();
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(15));
});

test("a cell can be clicked where the crop guide shades it", async ({
  page,
}) => {
  await cell(page, 1, 1).click({ position: { x: 5, y: 5 } });
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(0));
});

test("dragging from an empty cell fills every cell on the path", async ({
  page,
}) => {
  await drag(page, [
    await cellCenter(page, 2, 1),
    await cellCenter(page, 2, 4),
    await cellCenter(page, 4, 4),
  ]);
  await expect
    .poll(() => pressedStates(page))
    .toEqual(gridWithFilled(5, 6, 7, 8, 13, 18));
});

test("dragging from a filled cell erases every cell on the path", async ({
  page,
}) => {
  await drag(page, [
    await cellCenter(page, 2, 1),
    await cellCenter(page, 2, 5),
  ]);
  await expect
    .poll(() => pressedStates(page))
    .toEqual(gridWithFilled(5, 6, 7, 8, 9));

  await drag(page, [
    await cellCenter(page, 2, 2),
    await cellCenter(page, 2, 4),
  ]);
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(5, 9));
});

test("a stroke keeps its mode across filled and empty cells", async ({
  page,
}) => {
  await cell(page, 3, 2).click();
  await cell(page, 3, 4).click();
  await drag(page, [
    await cellCenter(page, 3, 1),
    await cellCenter(page, 3, 5),
  ]);
  await expect
    .poll(() => pressedStates(page))
    .toEqual(gridWithFilled(10, 11, 12, 13, 14));

  await cell(page, 3, 2).click();
  await cell(page, 3, 4).click();
  await drag(page, [
    await cellCenter(page, 3, 1),
    await cellCenter(page, 3, 5),
  ]);
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled());
});

test("a stroke can cross the same cell twice without flipping it", async ({
  page,
}) => {
  await drag(page, [
    await cellCenter(page, 1, 1),
    await cellCenter(page, 1, 3),
    await cellCenter(page, 1, 1),
  ]);
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(0, 1, 2));
});

test("a fast drag across a row leaves no gaps", async ({ page }) => {
  await drag(
    page,
    [await cellCenter(page, 4, 1), await cellCenter(page, 4, 5)],
    1,
  );
  await expect
    .poll(() => pressedStates(page))
    .toEqual(gridWithFilled(15, 16, 17, 18, 19));
});

test("a stroke from the margin takes its mode from the first cell it reaches", async ({
  page,
}) => {
  const end = await cellCenter(page, 2, 3);
  const margin = { x: (await cellCenter(page, 2, 1)).x - 50, y: end.y };

  await cell(page, 2, 2).click();
  await drag(page, [margin, end]);
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(5, 6, 7));

  await cell(page, 2, 2).click();
  await drag(page, [margin, end], 1);
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled());
});

test("a stroke continues after leaving and re-entering the canvas", async ({
  page,
}) => {
  const start = await cellCenter(page, 1, 2);
  const end = await cellCenter(page, 1, 4);
  await drag(page, [
    start,
    { x: start.x, y: start.y - 120 },
    { x: end.x, y: end.y - 120 },
    end,
  ]);
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(1, 3));
});

test("a stroke ends when released outside the canvas", async ({ page }) => {
  const start = await cellCenter(page, 1, 2);
  await drag(page, [start, { x: start.x, y: start.y - 120 }]);
  const { x, y } = await cellCenter(page, 3, 2);
  await page.mouse.move(x, y, { steps: 10 });
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(1));
});

test("a stroke ends when the primary button is released while another is held", async ({
  page,
}) => {
  const start = await cellCenter(page, 1, 1);
  const end = await cellCenter(page, 1, 4);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.down({ button: "right" });
  await page.mouse.up();
  await page.mouse.move(end.x, end.y, { steps: 10 });
  await page.mouse.up({ button: "right" });
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(0));
});

test("only a plain primary button press draws", async ({ page }) => {
  await cell(page, 1, 1).click({ button: "right" });
  await cell(page, 1, 2).click({ button: "middle" });
  await cell(page, 1, 3).click({ modifiers: ["Control"] });
  await cell(page, 5, 5).click();
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(24));
});

test("dragging from the canvas selects no text", async ({ page }) => {
  const footer = await boxOf(page.getByRole("contentinfo"));
  const corner = await cellCenter(page, 5, 1);
  const margin = { x: corner.x - 50, y: corner.y + 50 };
  for (const start of [margin, corner]) {
    await drag(page, [start, { x: footer.x + 100, y: footer.y + 10 }]);
    expect(await page.evaluate(() => String(getSelection()))).toBe("");
  }
});

test.describe("on a touch screen", () => {
  test.use({
    viewport: { width: 375, height: 500 },
    hasTouch: true,
    isMobile: true,
  });

  test("a tap toggles one cell once", async ({ page }) => {
    await cell(page, 2, 2).tap();
    await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(6));

    await cell(page, 2, 2).tap();
    await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled());
  });

  test("a finger draws without scrolling the page", async ({ page }) => {
    await swipe(
      page,
      await cellCenter(page, 5, 3),
      await cellCenter(page, 1, 3),
    );
    await expect
      .poll(() => pressedStates(page))
      .toEqual(gridWithFilled(2, 7, 12, 17, 22));
    expect(await scrollPosition(page)).toBe(0);
  });

  test("the page still scrolls from outside the canvas", async ({ page }) => {
    const heading = await boxOf(page.getByRole("heading", { name: "Color" }));
    const start = { x: heading.x + 10, y: heading.y + 5 };
    await swipe(page, start, { x: start.x, y: start.y - 200 });
    await expect.poll(() => scrollPosition(page)).toBeGreaterThan(0);
    expect(await pressedStates(page)).toEqual(gridWithFilled());
  });

  test("a second finger is ignored", async ({ page }) => {
    const touch = await touchScreen(page);
    const first = await cellCenter(page, 1, 1);
    await touch.press(first);
    await touch.press(first, await cellCenter(page, 4, 1));
    await touch.move(first, await cellCenter(page, 4, 5));
    await touch.move(
      await cellCenter(page, 1, 3),
      await cellCenter(page, 4, 5),
    );
    await touch.release();
    await expect
      .poll(() => pressedStates(page))
      .toEqual(gridWithFilled(0, 1, 2));
  });

  test("a finger on the canvas can't start a stroke while another is down elsewhere", async ({
    page,
  }) => {
    const heading = await boxOf(
      page.getByRole("heading", { name: "Create your identicon" }),
    );
    const resting = { x: heading.x + 10, y: heading.y + 10 };
    const touch = await touchScreen(page);
    await touch.press(resting);
    await touch.press(resting, await cellCenter(page, 2, 2));
    await touch.release();

    await cell(page, 4, 4).tap();
    await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(18));
  });

  test("a cancelled touch ends the stroke", async ({ page }) => {
    const touch = await touchScreen(page);
    await touch.press(await cellCenter(page, 1, 1));
    await touch.cancel();
    await touch.press(await cellCenter(page, 3, 1));
    await touch.move(await cellCenter(page, 3, 3));
    await touch.release();
    await expect
      .poll(() => pressedStates(page))
      .toEqual(gridWithFilled(0, 10, 11, 12));
  });
});

for (const { width, height, canvasSize } of [
  { width: 320, height: 568, canvasSize: 288 },
  { width: 375, height: 667, canvasSize: 343 },
  { width: 740, height: 360, canvasSize: 420 },
]) {
  test.describe(`on a ${width}×${height} phone`, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

    test("the settings stack below a square canvas without horizontal overflow", async ({
      page,
    }) => {
      const canvas = await canvasBox(page);
      expect(canvas.width).toBeCloseTo(canvasSize, 0);
      expect(canvas.height).toBeCloseTo(canvasSize, 0);

      const heading = await boxOf(page.getByRole("heading", { name: "Color" }));
      expect(heading.y).toBeGreaterThan(canvas.y + canvas.height);

      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    });

    test("every control can be reached and used", async ({ page }) => {
      await cell(page, 5, 5).tap();
      await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(24));
      await swatches(page).last().tap();
      await expect(selectedSwatches(page)).toHaveAccessibleName("Rose");
      for (const name of ["Hue", "Saturation", "Lightness"] as const) {
        const before = await slider(page, name).inputValue();
        await slider(page, name).tap({ position: { x: 20, y: 16 } });
        await expect(slider(page, name)).not.toHaveValue(before);
      }
      await downloadPng(page);
      await clearButton(page).tap();
      await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled());
    });

    test("strokes fill the cells under the finger", async ({ page }) => {
      const topLeft = await boxOf(cell(page, 2, 2));
      const bottomRight = await boxOf(cell(page, 2, 4));
      await swipe(
        page,
        { x: topLeft.x + 2, y: topLeft.y + 2 },
        {
          x: bottomRight.x + bottomRight.width - 2,
          y: bottomRight.y + bottomRight.height - 2,
        },
      );
      await expect
        .poll(() => pressedStates(page))
        .toEqual(gridWithFilled(6, 7, 8));
    });

    test("the download is still 420×420", async ({ page }) => {
      await cell(page, 1, 1).tap();
      const { file } = await downloadPng(page);
      const image = await decodePng(page, file);
      expect([image.width, image.height]).toEqual([420, 420]);
    });
  });
}

test("the settings sit beside a 420 px canvas from 768 px wide", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 900 });
  const canvas = await canvasBox(page);
  expect(canvas.width).toBeCloseTo(420, 0);
  expect(canvas.height).toBeCloseTo(420, 0);

  const heading = await boxOf(page.getByRole("heading", { name: "Color" }));
  expect(heading.x).toBeGreaterThan(canvas.x + canvas.width);
  expect(heading.y).toBeLessThan(canvas.y + canvas.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    768,
  );
});

test("arrow keys move focus one cell in each direction", async ({ page }) => {
  await page.keyboard.press("Tab");
  await expect(cell(page, 1, 1)).toBeFocused();

  for (const [key, row, column] of [
    ["ArrowRight", 1, 2],
    ["ArrowDown", 2, 2],
    ["ArrowLeft", 2, 1],
    ["ArrowUp", 1, 1],
  ] as const) {
    await page.keyboard.press(key);
    await expect(cell(page, row, column)).toBeFocused();
  }
  expect(await pressedStates(page)).toEqual(gridWithFilled());
});

test("arrow keys stop at all four edges without scrolling the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 300 });
  await page.keyboard.press("Tab");
  await expect(cell(page, 1, 1)).toBeFocused();

  for (const [key, row, column] of [
    ["ArrowRight", 1, 5],
    ["ArrowDown", 5, 5],
    ["ArrowLeft", 5, 1],
    ["ArrowUp", 1, 1],
  ] as const) {
    for (let i = 0; i < 4; i++) await page.keyboard.press(key);
    await expect(cell(page, row, column)).toBeFocused();

    const before = await scrollPosition(page);
    await page.keyboard.press(key);
    await page.waitForTimeout(200);
    await expect(cell(page, row, column)).toBeFocused();
    expect(await scrollPosition(page)).toBe(before);
  }
});

test("the grid is one Tab stop and remembers the last focused cell", async ({
  page,
}) => {
  await page.keyboard.press("Tab");
  await expect(cell(page, 1, 1)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await expect(cell(page, 2, 2)).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(swatches(page).first()).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(cell(page, 2, 2)).toBeFocused();

  await cell(page, 4, 3).click();
  await page.keyboard.press("Tab");
  await expect(swatches(page).first()).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(cell(page, 4, 3)).toBeFocused();
});

for (const key of ["Space", "Enter"]) {
  test(`${key} toggles the focused cell once per press`, async ({ page }) => {
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press(key);
    await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(1));
    await expect(cell(page, 1, 2)).toBeFocused();

    await page.keyboard.press(key);
    await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled());

    for (let i = 0; i < 4; i++) await page.keyboard.down(key);
    await page.keyboard.up(key);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press(key);
    await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(1, 6));
  });
}

test("Space still toggles the cell when an arrow is pressed before it is released", async ({
  page,
}) => {
  await page.keyboard.press("Tab");
  await page.keyboard.down("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.up("Space");
  await expect(cell(page, 1, 2)).toBeFocused();
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(0));
});

test("a screen reader's click toggles the cell", async ({ page }) => {
  await cell(page, 2, 3).evaluate((button: HTMLElement) => button.click());
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(7));
});

test("the grid and its cells describe themselves to a screen reader", async ({
  page,
}) => {
  const grid = page.getByRole("grid", {
    name: "Identicon canvas, 5 by 5. Use the arrow keys to move between cells and Space or Enter to fill or empty one.",
  });
  await expect(grid.getByRole("row")).toHaveCount(5);
  await expect(grid.getByRole("row").nth(1).getByRole("gridcell").nth(2))
    .toMatchAriaSnapshot(`
    - gridcell "Row 2, column 3":
      - button "Row 2, column 3"
  `);

  await cell(page, 2, 3).click();
  await expect(grid.getByRole("button", { pressed: true })).toHaveCount(1);
  await expect(
    grid.getByRole("button", { pressed: true }),
  ).toHaveAccessibleName("Row 2, column 3");
});

test("the focus ring has a dark and a light band on empty and filled cells", async ({
  page,
}) => {
  const ring = async () => {
    await movePointerOffGrid(page);
    const { height, pixel } = await decodePng(
      page,
      await cell(page, 1, 2).screenshot(),
    );
    return [pixel(1, height / 2), pixel(3, height / 2)];
  };
  const bands = [
    [0, 0, 0, 255],
    [255, 255, 255, 255],
  ];

  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowRight");
  await expect.poll(ring).toEqual(bands);

  await page.keyboard.press("Space");
  await expect.poll(ring).toEqual(bands);

  await page.keyboard.press("ArrowRight");
  await expect.poll(ring).not.toEqual(bands);
});

test("Clear empties the grid", async ({ page }) => {
  await cell(page, 1, 1).click();
  await cell(page, 3, 3).click();
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(0, 12));

  await clearButton(page).click();
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled());
});

test("opens with 12 named swatches and Red selected", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Color" })).toBeVisible();
  await expect(swatches(page)).toHaveCount(12);
  for (const [i, name] of [
    "Red",
    "Orange",
    "Yellow",
    "Lime",
    "Green",
    "Mint",
    "Cyan",
    "Azure",
    "Blue",
    "Violet",
    "Magenta",
    "Rose",
  ].entries()) {
    await expect(swatches(page).nth(i)).toHaveAccessibleName(name);
  }
  await expect(selectedSwatches(page)).toHaveCount(1);
  await expect(selectedSwatches(page)).toHaveAccessibleName("Red");
});

test("clicking a swatch selects it and sets all three sliders", async ({
  page,
}) => {
  await slider(page, "Hue").fill("100");
  await slider(page, "Saturation").fill("50");
  await slider(page, "Lightness").fill("70");

  await page.getByRole("button", { name: "Azure" }).click();

  await expect(slider(page, "Hue")).toHaveValue("210");
  await expect(slider(page, "Saturation")).toHaveValue("55");
  await expect(slider(page, "Lightness")).toHaveValue("62");
  await expect(selectedSwatches(page)).toHaveCount(1);
  await expect(selectedSwatches(page)).toHaveAccessibleName("Azure");
});

test("a color change applies only to cells painted afterwards", async ({
  page,
}) => {
  await cell(page, 1, 1).click();
  await page.getByRole("button", { name: "Azure" }).click();
  await cell(page, 3, 3).click();
  await slider(page, "Hue").fill("120");
  await cell(page, 5, 5).click();

  await expect.poll(() => centerColor(page, 1, 1)).toBe("rgb(211, 105, 105)");
  await expect.poll(() => centerColor(page, 3, 3)).toBe("rgb(105, 158, 211)");
  await expect.poll(() => centerColor(page, 2, 2)).toBe("rgb(240, 240, 240)");

  const { file } = await downloadPng(page);
  const { pixel } = await decodePng(page, file);
  expect(pixel(70, 70)).toEqual([211, 105, 105, 255]);
  expect(pixel(210, 210)).toEqual([105, 158, 211, 255]);
  expect(pixel(350, 350)).toEqual([105, 211, 105, 255]);
});

test("moving a slider changes only its own value and clears the swatch selection", async ({
  page,
}) => {
  await slider(page, "Hue").press("ArrowRight");
  await expect(slider(page, "Hue")).toHaveValue("1");
  await expect(slider(page, "Saturation")).toHaveValue("55");
  await expect(slider(page, "Lightness")).toHaveValue("62");
  await expect(selectedSwatches(page)).toHaveCount(0);

  await slider(page, "Saturation").press("ArrowRight");
  await expect(slider(page, "Hue")).toHaveValue("1");
  await expect(slider(page, "Saturation")).toHaveValue("56");
  await expect(slider(page, "Lightness")).toHaveValue("62");

  await slider(page, "Lightness").press("ArrowRight");
  await expect(slider(page, "Hue")).toHaveValue("1");
  await expect(slider(page, "Saturation")).toHaveValue("56");
  await expect(slider(page, "Lightness")).toHaveValue("63");
});

test("moving the sliders back to a swatch's color selects it again", async ({
  page,
}) => {
  await slider(page, "Hue").press("ArrowRight");
  await expect(selectedSwatches(page)).toHaveCount(0);

  await slider(page, "Hue").press("ArrowLeft");
  await expect(selectedSwatches(page)).toHaveAccessibleName("Red");
});

for (const { name, lowest, highest } of [
  { name: "Hue", lowest: "0°", highest: "359°" },
  { name: "Saturation", lowest: "45%", highest: "65%" },
  { name: "Lightness", lowest: "55%", highest: "75%" },
] as const) {
  test(`${name} goes from ${lowest} to ${highest} and shows its value`, async ({
    page,
  }) => {
    for (const [key, value] of [
      ["Home", lowest],
      ["End", highest],
    ]) {
      await slider(page, name).press(key);
      await expect(slider(page, name)).toHaveValue(value.slice(0, -1));
      await expect(slider(page, name)).toHaveAttribute("aria-valuetext", value);
      await expect(
        page.locator("label", { hasText: name }).getByText(value),
      ).toBeVisible();
    }
  });
}

test("Clear keeps the selected color", async ({ page }) => {
  await page.getByRole("button", { name: "Azure" }).click();
  await cell(page, 1, 1).click();
  await clearButton(page).click();

  await expect(selectedSwatches(page)).toHaveAccessibleName("Azure");
  await expect(slider(page, "Hue")).toHaveValue("210");

  await cell(page, 2, 2).click();
  await expect.poll(() => centerColor(page, 2, 2)).toBe("rgb(105, 158, 211)");
});

test("Download is disabled while the canvas is blank", async ({ page }) => {
  await expect(downloadButton(page)).toBeDisabled();

  await cell(page, 2, 3).click();
  await expect(downloadButton(page)).toBeEnabled();

  await cell(page, 2, 3).click();
  await expect(downloadButton(page)).toBeDisabled();

  await cell(page, 2, 3).click();
  await clearButton(page).click();
  await expect(downloadButton(page)).toBeDisabled();
});

test("downloads a 420×420 PNG named identicon.png", async ({ page }) => {
  await cell(page, 1, 1).click();
  const { name, file } = await downloadPng(page);

  expect(name).toBe("identicon.png");
  expect(file.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  const { width, height } = await decodePng(page, file);
  expect([width, height]).toEqual([420, 420]);
});

test("the PNG contains only the background and the filled cells", async ({
  page,
}) => {
  await slider(page, "Hue").fill("100");
  await slider(page, "Saturation").fill("50");
  await slider(page, "Lightness").fill("70");
  await cell(page, 1, 1).click();
  await cell(page, 1, 2).click();
  await cell(page, 2, 1).click();
  await cell(page, 2, 4).click();
  await cell(page, 5, 5).click();
  await expect.poll(() => centerColor(page, 1, 1)).toBe("rgb(166, 217, 140)");

  const { file } = await downloadPng(page);
  const { pixel } = await decodePng(page, file);
  const filled = [166, 217, 140, 255];
  const background = [240, 240, 240, 255];

  for (const [name, x, y, expected] of [
    ["top left corner", 0, 0, background],
    ["top right corner", 419, 0, background],
    ["bottom left corner", 0, 419, background],
    ["bottom right corner", 419, 419, background],
    ["left margin beside a filled cell", 34, 70, background],
    ["left edge of a filled cell", 35, 70, filled],
    ["left side of a vertical seam", 104, 70, filled],
    ["right side of a vertical seam", 105, 70, filled],
    ["right edge of a filled cell", 174, 70, filled],
    ["empty cell right of a filled cell", 175, 70, background],
    ["top margin above a filled cell", 70, 34, background],
    ["top edge of a filled cell", 70, 35, filled],
    ["upper side of a horizontal seam", 70, 104, filled],
    ["lower side of a horizontal seam", 70, 105, filled],
    ["bottom edge of a filled cell", 70, 174, filled],
    ["empty cell below a filled cell", 70, 175, background],
    ["center of row 2, column 4", 280, 140, filled],
    ["center of row 4, column 2", 140, 280, background],
    ["outer corner of a filled cell in the crop area", 384, 384, filled],
    ["margin past the last cell", 385, 385, background],
    ["left of a vertical grid line", 244, 210, background],
    ["on a vertical grid line", 245, 210, background],
    ["above a horizontal grid line", 210, 244, background],
    ["on a horizontal grid line", 210, 245, background],
  ] as const) {
    expect(pixel(x, y), name).toEqual(expected);
  }
});

test("the drawing and color stay editable after a download", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Azure" }).click();
  await cell(page, 1, 1).click();
  const first = await downloadPng(page);

  expect(await pressedStates(page)).toEqual(gridWithFilled(0));
  await expect(selectedSwatches(page)).toHaveAccessibleName("Azure");
  const second = await downloadPng(page);
  expect(second.file.equals(first.file)).toBe(true);

  await cell(page, 3, 3).click();
  const third = await downloadPng(page);
  const { pixel } = await decodePng(page, third.file);
  expect(pixel(70, 70)).toEqual([105, 158, 211, 255]);
  expect(pixel(210, 210)).toEqual([105, 158, 211, 255]);
});

for (const { colorScheme, ...colors } of [
  {
    colorScheme: "light",
    background: [255, 255, 255, 255],
    panel: [246, 248, 250, 255],
    border: [209, 217, 224, 255],
    primary: [31, 136, 61, 255],
    text: "rgb(31, 35, 40)",
    muted: "rgb(89, 99, 110)",
    nativeText: "rgb(0, 0, 0)",
  },
  {
    colorScheme: "dark",
    background: [13, 17, 23, 255],
    panel: [21, 27, 35, 255],
    border: [61, 68, 77, 255],
    primary: [35, 134, 54, 255],
    text: "rgb(240, 246, 252)",
    muted: "rgb(145, 152, 161)",
    nativeText: "rgb(255, 255, 255)",
  },
] as const) {
  test(`the page and its controls follow the system's ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await cell(page, 1, 1).click();
    await movePointerOffGrid(page);
    const clear = await boxOf(clearButton(page));
    const download = await boxOf(downloadButton(page));

    for (const [name, x, y, expected] of [
      ["page", 2, 2, colors.background],
      ["panel", clear.x - 8, clear.y + 18, colors.panel],
      ["border", clear.x + 100, clear.y, colors.border],
      ["Clear", clear.x + 20, clear.y + 18, colors.panel],
      ["Download", download.x + 10, download.y + 18, colors.primary],
    ] as const) {
      expect(await colorAt(page, x, y), name).toEqual(expected);
    }
    await expect(page.getByRole("heading", { name: "Color" })).toHaveCSS(
      "color",
      colors.text,
    );
    await expect(page.getByText("Not affiliated with GitHub.")).toHaveCSS(
      "color",
      colors.muted,
    );
    const nativeText = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.color = "canvastext";
      document.body.append(probe);
      return getComputedStyle(probe).color;
    });
    expect(nativeText).toBe(colors.nativeText);
  });
}

test("the canvas looks the same in light and dark mode", async ({ page }) => {
  await cell(page, 2, 2).click();
  await page.keyboard.press("ArrowRight");
  await movePointerOffGrid(page);
  const clip = await canvasBox(page);

  const screenshotIn = async (colorScheme: "light" | "dark") => {
    await page.emulateMedia({ colorScheme });
    return page.screenshot({ clip });
  };
  const light = await screenshotIn("light");
  const dark = await screenshotIn("dark");

  expect(dark.equals(light)).toBe(true);
  const { pixel } = await decodePng(page, dark);
  expect(pixel(210, 17)).toEqual([240, 240, 240, 255]);
  expect(pixel(280, 210)).toEqual([240, 240, 240, 255]);
});

for (const { colorScheme, focus, selected } of [
  {
    colorScheme: "light",
    focus: [9, 105, 218, 255],
    selected: [31, 35, 40, 255],
  },
  {
    colorScheme: "dark",
    focus: [68, 147, 248, 255],
    selected: [240, 246, 252, 255],
  },
] as const) {
  test(`focus and the selected swatch are both visible in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await cell(page, 1, 1).click();
    await movePointerOffGrid(page);

    const colorsAbove = async (control: Locator) => {
      const { x, y, width } = await boxOf(control);
      return [
        await colorAt(page, x + width / 2, y - 3),
        await colorAt(page, x + width / 2, y - 5),
      ];
    };
    const focusByKeyboard = async (control: Locator) => {
      await page.keyboard.press("Tab");
      await expect(control).toBeFocused();
    };

    const red = swatches(page).first();
    expect((await colorsAbove(red))[0]).toEqual(selected);
    await focusByKeyboard(red);
    expect(await colorsAbove(red)).toEqual([selected, focus]);

    const orange = swatches(page).nth(1);
    await focusByKeyboard(orange);
    expect((await colorsAbove(orange))[0]).toEqual(focus);

    await swatches(page).last().focus();
    for (const control of [
      slider(page, "Hue"),
      slider(page, "Saturation"),
      slider(page, "Lightness"),
      downloadButton(page),
      clearButton(page),
    ]) {
      await focusByKeyboard(control);
      expect((await colorsAbove(control))[0]).toEqual(focus);
    }
  });
}
