# Progress

## 01 — Draw on the canvas by clicking (done)

- `app/page.tsx` is the server shell, `app/editor.tsx` holds the state and settings box, and `app/canvas.tsx` draws the SVG with transparent cell buttons on top.
- The fill color is hardcoded in `app/canvas.tsx`. Ticket 02 should pass it in.
- The action area's top border uses `not-first:border-t`, so it appears once ticket 02 adds content above it.
- Grid lines are drawn over filled cells because the ticket says they are always visible. The prototype drew them underneath.
- `npm run test:e2e` builds the app and tests it on port 3100. Run `npx playwright install chromium` first on a new machine.

## 02 — Pick a color (done)

- `app/color.ts` holds the `Color` type, the swatches and `toCss`. `app/color-picker.tsx` holds the swatches and sliders. The color state is in `app/editor.tsx`.
- Slider styles are in `app/globals.css` and apply to every range input. They were checked by eye in Chromium, Firefox and WebKit. The automated tests run only in Chromium.
- Track gradients are inset by half a thumb, so the color under the thumb matches the selected color.
- In the tests, `centerColor` reads a cell's on-screen color from a screenshot.

## 03 — Download the PNG (done)

- `app/image.ts` holds the image geometry, shared with `app/canvas.tsx`, and `downloadPng`, which draws the file from state.
- In the tests, `decodePng` reads pixels from any PNG and `downloadPng` returns the file's name and bytes.
- On-screen and downloaded colors were compared once across GitHub's range in Chromium and matched exactly. The download was not checked in Firefox or Safari.
- Don't run lint while Playwright is running. Playwright deletes `test-results`, which can crash ESLint.

### For ticket 06

- The Download button color is `--primary` in `app/globals.css` and needs its dark value.
- The prototype fails lint and format check, so it is ignored in `eslint.config.mjs` and `.prettierignore`. Remove both entries when deleting it.
- The prototype is committed (`0a18444`), although the ticket and spec say it isn't.
- The starter dark mode styles were removed. Colors are CSS variables in `app/globals.css`, ready for dark values.
- The selected swatch ring sits 2–4 px outside the swatch, exactly where a 2 px focus ring with a 2 px offset would go. The two need to be told apart.

## 04 — Draw with strokes (done)

- The canvas wrapper in `app/canvas.tsx` handles all pointer input, using pointer capture. `app/stroke.ts` works out which cells lie between two pointer positions.
- `Canvas` now has a single `onPaint(indexes, filled)` callback instead of `onToggle`.
- Control-click never draws, because it is a secondary click on macOS. This also applies on Windows and Linux.
- Pressing the primary button while another button is already held doesn't start a stroke.
- Strokes were tested only in Chromium, with a mouse and simulated touch. Pen, Safari, Firefox and real phones were not checked.
- In the tests, `drag` draws with the mouse, and `swipe` and `touchScreen` simulate fingers.

### For ticket 05

- Each cell's `onClick` acts only when `event.detail` is 0, which means Space, Enter or a screen reader. Pointer clicks are already handled by the stroke, so removing the check would toggle cells twice.
- Pressing a cell with the mouse still focuses it, so the last focused cell can follow the pointer.

## 05 — Draw with the keyboard and a screen reader (done)

- `app/canvas.tsx` renders `grid` > `row` > `gridcell` > `button`. The grid role lets screen readers pass arrow keys through to the page. The buttons keep `aria-pressed`, which the tests read.
- Arrow keys at an edge are swallowed so the page doesn't scroll. With Alt, Ctrl or Cmd held they keep their browser meaning.
- Space and Enter toggle on keydown, ignoring repeats. The native click flipped cells while Enter was held, and lost the toggle when an arrow was pressed before Space was released. `onClick` now serves only screen readers.
- Clicking a cell with the mouse also makes it the one Tab returns to.
- The focus ring is black outside and white inside. At least one band has 4.5:1 contrast or better against every allowed color, including under the crop guide.
- Checked only in Chromium. Firefox, Safari and real screen readers were not checked.

### For ticket 06

- The canvas focus ring uses fixed black and white because the canvas looks the same in both modes. Don't switch it to theme variables.
- Controls outside the canvas still use the browser's default focus ring.

## 06 — Phones, dark mode and removing the prototype (done)

- Dark values are in one media query in `app/globals.css`. `color-scheme` is set there and in `app/layout.tsx`, whose meta tag applies before the CSS loads.
- Below 768 px the editor is capped at 420 px and centered. The prototype let the canvas grow to 735 px, which filled a landscape phone and left little room to scroll, because the canvas blocks touch scrolling.
- The selected swatch's focus ring has a 4 px offset instead of 2 px, so it sits outside the selection ring.
- The prototype and its lint and format ignores are gone. It can be restored from `0a18444`.
- In the tests, `colorAt` samples one page pixel. Prefer it to decoding full-page screenshots, which is slow enough to time out.
- Checked only in Chromium, with emulated phones. Firefox, Safari and real phones were not checked.
- Nothing was pushed. Pushing `master` deploys to production.
