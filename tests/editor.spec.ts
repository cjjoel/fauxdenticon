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

const centerColor = async (page: Page, row: number, column: number) => {
  await movePointerOffGrid(page);
  const png = await cell(page, row, column).screenshot();
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const [red, green, blue] = context.getImageData(
      Math.floor(image.width / 2),
      Math.floor(image.height / 2),
      1,
      1,
    ).data;
    return `rgb(${red}, ${green}, ${blue})`;
  }, png.toString("base64"));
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
