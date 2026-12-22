import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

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

const swatchGroup = (page: Page) =>
  page.getByRole("group", { name: "Color swatches" });

const swatches = (page: Page) => swatchGroup(page).getByRole("button");

const selectedSwatches = (page: Page) =>
  swatchGroup(page).getByRole("button", { pressed: true });

const slider = (page: Page, name: "Hue" | "Saturation" | "Lightness") =>
  page.getByRole("slider", { name });

const downloadButton = (page: Page) =>
  page.getByRole("button", { name: "Download PNG" });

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

test("Clear empties the grid", async ({ page }) => {
  await cell(page, 1, 1).click();
  await cell(page, 3, 3).click();
  await expect.poll(() => pressedStates(page)).toEqual(gridWithFilled(0, 12));

  await page.getByRole("button", { name: "Clear" }).click();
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

test("a color change applies to every filled cell", async ({ page }) => {
  await cell(page, 1, 1).click();
  await cell(page, 3, 3).click();
  await page.getByRole("button", { name: "Azure" }).click();

  await expect.poll(() => centerColor(page, 1, 1)).toBe("rgb(105, 158, 211)");
  await expect.poll(() => centerColor(page, 3, 3)).toBe("rgb(105, 158, 211)");
  await expect.poll(() => centerColor(page, 2, 2)).toBe("rgb(240, 240, 240)");

  await slider(page, "Hue").fill("120");
  await expect.poll(() => centerColor(page, 1, 1)).toBe("rgb(105, 211, 105)");
  await expect.poll(() => centerColor(page, 3, 3)).toBe("rgb(105, 211, 105)");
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
  await page.getByRole("button", { name: "Clear" }).click();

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
  await page.getByRole("button", { name: "Clear" }).click();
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
