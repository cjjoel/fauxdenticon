# 01 — Draw on the canvas by clicking

**What to build:** The home page becomes the identicon editor. A visitor sees a blank 5×5 grid with faint grid lines and a crop guide, clicks cells to fill or empty them in the default red, and clears the canvas with one click. This ticket also sets up browser tests and runs them in CI.

**Blocked by:** None — can start immediately

**Status:** resolved

**Spec:** `.scratch/identicon-editor/spec.md` (stories 1–5, 11, 13, 26, 27, 42, 44)

Work locally. Do not push: every push to `master` deploys to production, and the editor ships only when all tickets are done.

## Page

- [x] The editor replaces the starter content. The page shell is server-rendered and the editor is a client component.
- [x] The page title is "Fauxdenticon", the visible heading is "Create your identicon", and the metadata description matches the app.
- [x] The starter fonts and unused starter images are removed.
- [x] The footer reads "Not affiliated with GitHub."
- [x] On wide screens, the canvas is on the left at 420 px and a bordered settings box is on the right. For now the box contains only Clear; tickets 02 and 03 add the rest.

## Canvas

- [x] The page opens with 25 empty cells on a `#f0f0f0` canvas, with a margin of half a cell on all sides.
- [x] Clicking a cell toggles it and leaves the other 24 unchanged. Filled cells use `hsl(0 55% 62%)`.
- [x] Filled neighbors have no visible gap between them.
- [x] Each cell is a button that exposes its filled state as its accessible pressed state, which the tests read.
- [x] Cells show a hover effect on devices that support hover.
- [x] Grid lines are always visible.
- [x] The crop guide always shades the area outside the circle inscribed in the full canvas. Cells under it can be clicked as normal.
- [x] Clear empties the grid immediately, with no confirmation.

## Tests and CI

- [x] Playwright is a dev dependency with a script to run it.
- [x] Tests cover the opening state of the grid, toggling one cell, clicking a cell under the crop guide, and Clear.
- [x] CI runs Playwright in its own job, in parallel with the existing check job.
- [x] The deploy job waits for both jobs to pass.
- [x] Lint, format check and typecheck pass.

## Visual reference

Values from the approved prototype (light mode):

- Page background `#ffffff`, panel `#f6f8fa`, border `#d1d9e0`, text `#1f2328`, muted text `#59636e`
- System font stack, 14 px base size, 1.5 line height
- Content is at most 800 px wide and centered, with a 32 px gap between the canvas and the settings box
- 24 px semibold heading with a thin border below it
- Settings box with 6 px rounded corners and 16 px padding. Its action area has the panel background and a border above it.
- Buttons are 36 px high with 6 px rounded corners. Clear has a thin border and the panel background.
- Grid lines are black at 9% opacity, crop shading is black at 14%, and cell hover is black at 6%
