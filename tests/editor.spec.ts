import { expect, test, type Page } from "@playwright/test";

const cells = (page: Page) =>
  page.getByRole("button", { name: /^Row \d, column \d$/ });

const cell = (page: Page, row: number, column: number) =>
  page.getByRole("button", { name: `Row ${row}, column ${column}` });

const pressedStates = (page: Page) =>
  cells(page).evaluateAll((buttons) =>
    buttons.map((button) => button.getAttribute("aria-pressed") === "true"),
  );

const gridWithFilled = (...filled: number[]) =>
  Array.from({ length: 25 }, (_, i) => filled.includes(i));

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
