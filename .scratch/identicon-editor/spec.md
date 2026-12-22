# Identicon editor

Status: ready-for-agent

## Problem Statement

GitHub generates an identicon for every user who hasn't uploaded a profile picture. The user has no say in its shape or color. Someone who likes the identicon style but wants a specific shape or color has to recreate it by hand in an image editor, matching the grid, margins, background and color range themselves.

## Solution

A single-page web app where the user draws on a 5×5 grid, picks a color from the range GitHub uses, and downloads a PNG in the same format as a GitHub identicon. Uploaded as a profile picture, it should look like a default identicon.

Everything runs in the browser. There are no accounts, and nothing is saved or sent to a server.

## Terms

- **Cell**: one of the 25 squares in the grid. It is either filled or empty.
- **Canvas**: the square drawing area, made up of the grid and the margin around it.
- **Crop guide**: the shading over the canvas corners that GitHub's circular avatar will cut off.
- **Swatch**: a preset color.
- **Stroke**: one press-drag-release gesture on the canvas.

## User Stories

### Drawing

1. As a visitor, I want to see a blank 5×5 grid when I open the app, so that I can start drawing straight away.
2. As a visitor, I want faint grid lines on the canvas, so that I can see where the cells are before I draw.
3. As a user, I want to click an empty cell to fill it, so that I can build a shape.
4. As a user, I want to click a filled cell to empty it, so that I can fix mistakes.
5. As a user, I want every cell to be independent, so that I can draw asymmetric shapes such as letters.
6. As a user, I want to drag from an empty cell to fill every cell I cross, so that I can draw lines quickly.
7. As a user, I want to drag from a filled cell to empty every cell I cross, so that I can erase quickly.
8. As a user, I want a stroke to keep filling or keep erasing until I release, so that crossing cells in a mixed state doesn't flip them unpredictably.
9. As a user, I want fast drags to include every cell on the path, so that lines have no gaps.
10. As a user, I want a stroke to continue if my pointer briefly leaves the canvas, so that I don't have to start again.
11. As a mouse user, I want a hover effect on cells, so that I know they are clickable.
12. As a touch user, I want to draw with my finger without scrolling the page, so that the app works on my phone.
13. As a user, I want to clear the canvas with one click, so that I can start over.
14. As a user, I want Clear to keep my selected color, so that I don't have to pick it again.

### Color

15. As a user, I want a color already selected when I arrive, so that my first click shows a result.
16. As a user, I want a set of swatches, so that I can pick a good color in one click.
17. As a user, I want the selected swatch to be marked, so that I know which one is active.
18. As a user, I want a hue slider, so that I can choose a hue between the swatches.
19. As a user, I want saturation and lightness sliders, so that I can reach the rest of GitHub's color range.
20. As a user, I want the sliders limited to GitHub's range, so that every color I pick looks authentic.
21. As a user, I want clicking a swatch to move the sliders to that color, so that I can use it as a starting point.
22. As a user, I want moving one slider to leave the other two alone, so that I can fine-tune one property at a time.
23. As a user, I want each slider to show its current value, so that I can note or repeat a color.
24. As a user, I want each slider's track to preview the colors it leads to, so that I can aim for the one I want.
25. As a user, I want a color change to apply to every filled cell immediately, so that the image keeps a single color like a real identicon.

### Crop guide

26. As a user, I want the canvas corners outside GitHub's circular crop to be shaded, so that I know what will be cut off before I upload.
27. As a user, I want to draw on cells under the shading as normal, so that the guide never gets in the way.
28. As a user, I want the crop guide and grid lines left out of my download, so that the image is clean.

### Download

29. As a user, I want to download my design as a PNG, so that I can upload it to GitHub.
30. As a user, I want the image to match GitHub's identicon size, margins and background, so that it looks like a default identicon.
31. As a user, I want the colors in the file to match the canvas, so that there are no surprises.
32. As a user, I want Download disabled while the canvas is blank, so that I don't save an empty image.
33. As a user, I want the file to have a sensible name, so that I can find it in my downloads.
34. As a user, I want to keep editing after a download, so that I can save variations.

### Accessibility and appearance

35. As a keyboard user, I want to reach the grid with Tab, move between cells with the arrow keys and toggle with Space or Enter, so that I can draw without a mouse.
36. As a keyboard user, I want the grid to be a single Tab stop, so that I don't have to tab through 25 cells to reach the controls.
37. As a keyboard user, I want a focus indicator that is visible on empty cells and on filled cells of any color, so that I always know where I am.
38. As a screen reader user, I want each cell to announce its row, column and filled state, so that I can follow the drawing.
39. As a screen reader user, I want swatches and sliders to have names and values, so that I can choose a color.
40. As a user, I want the page to follow my system's light or dark setting, so that it is comfortable to look at.
41. As a dark mode user, I want the canvas background to stay light gray, so that it matches the downloaded image.
42. As a desktop user, I want the canvas and the settings side by side, so that I can see everything at once.
43. As a phone user, I want the settings stacked below the canvas with no sideways scrolling, so that everything is reachable.
44. As a visitor, I want a note that the app isn't affiliated with GitHub, so that I'm not misled about who made it.

## Implementation Decisions

### Page

- The editor replaces the starter content on the home page. It is the only page.
- The page shell is server-rendered and the editor is a client component. There is no backend, network request, storage or URL state. Refreshing the page resets the drawing and the color.
- The page title is "Fauxdenticon" and the visible heading is "Create your identicon". The metadata description is updated to match the app.
- The starter fonts and unused starter images are removed.
- Next.js in this repo differs from older versions. Read the bundled docs before writing code, as the project's agent instructions require.

### State

Two values hold all the state: 25 booleans in row-major order, and one color.

```ts
type Color = { h: number; s: number; l: number };
```

(From the prototype.)

Everything else is derived from them, including which swatch is selected and whether Download is enabled.

### Image format

- 420×420 px PNG named `identicon.png`.
- 5×5 cells of 70 px each, with a 35 px margin on all sides.
- Opaque `#f0f0f0` background. Filled cells use the selected color.
- Cell edges are sharp, with no gaps or blending between neighboring cells.
- The image is generated in the browser from state. It is not a capture of the on-screen canvas, so the grid lines and crop guide can't leak into it.

### Color

- Hue is 0–359°, saturation 45–65% and lightness 55–75%, all in whole steps.
- There are 12 swatches at 30° hue intervals starting from 0°, each with 55% saturation and 62% lightness. The first (red) is selected on load.
- Clicking a swatch sets all three values. Moving a slider changes only its own value.
- A swatch is marked as selected only when the current color matches it exactly. After fine-tuning, none may be selected.
- The sliders are native range inputs, styled so that the track previews the colors.

### Drawing

- A stroke starts with the primary mouse button, a pen or a single touch. Other buttons and extra touches are ignored.
- The first cell a stroke touches decides its mode: fill if that cell was empty, erase if it was filled. The mode holds until release.
- Cells between two pointer positions are included, so fast movement leaves no gaps.
- A stroke may start in the margin. Its mode is then set by the first cell it reaches.
- The stroke ends when the pointer is released or cancelled.
- Touch gestures on the canvas don't scroll the page. Scrolling works normally elsewhere.

### Keyboard

- The grid is one Tab stop and remembers the last focused cell.
- Arrow keys move focus one cell and stop at the edges. Space or Enter toggles the focused cell.
- The prototype's blue focus ring is hard to see on blue cells. Use an indicator that stands out on every allowed color, such as a two-tone ring.

### Canvas overlays

- The crop guide shades the area outside the circle inscribed in the full 420×420 image. It is always visible and doesn't intercept input.
- Grid lines are faint and always visible.

### Layout and style

- The approved design is prototype variant B with the "Swatches + sliders" picker and the shaded guide.
- On wide screens, the canvas is on the left at 420 px and a bordered settings box is on the right. On narrow screens, the box stacks below the canvas, which shrinks to fit.
- The settings box contains, in order: the "Color" heading, swatches, hue, saturation and lightness sliders, Download PNG (primary button), Clear, and a note that the file is a 420×420 PNG ready to upload as a profile picture.
- Clear acts immediately, with no confirmation.
- The style is GitHub-like: neutral grays, thin borders and system fonts, with light and dark modes that follow the system setting. Don't use GitHub's logo or branding.
- The footer reads "Not affiliated with GitHub."

### Prototype

- The prototype is a reference for look and behavior. Rewrite it cleanly rather than promoting its code.
- Delete the prototype route, including its variant switcher, once the real page is in place.

## Testing Decisions

- Tests use one seam: the home page in a real browser. They act as a user would and check what the user would see or receive. They don't check component state, internal functions or class names.
- This level is needed because the main risks are pointer handling, keyboard focus and PNG generation, which simulated DOM environments don't reproduce well.
- The repo has no tests or test runner, so there is no prior art. Add Playwright as a dev dependency, with a script to run it.
- Read a cell's state from its accessible pressed state. Check the image by decoding the downloaded file and sampling pixels.

Cover these behaviors:

1. The page opens with 25 empty cells, the first swatch selected and Download disabled.
2. Clicking toggles one cell and leaves the rest unchanged.
3. Dragging from an empty cell fills the path. Dragging from a filled cell erases it. Crossing cells in a mixed state follows the stroke's mode.
4. A fast drag across a row leaves no gaps.
5. The arrow keys move focus and stop at the edges. Space and Enter toggle. Tab leaves the grid in one step.
6. A swatch updates all three sliders. A slider changes only its own value and clears the swatch selection. Slider limits match GitHub's range.
7. Clear empties the grid, keeps the color and disables Download.
8. The download is named `identicon.png` and measures 420×420. Sampled pixels confirm the background, margins, cell edges and color, and show no grid lines or crop shading.
9. Touch drawing works in a mobile viewport without scrolling the page, and the page has no horizontal overflow.
10. In dark mode, the canvas background is still `#f0f0f0`.

## Out of Scope

- Mirrored or symmetric drawing
- Grid sizes other than 5×5
- More than one color per image, or a custom background color
- Colors outside GitHub's range, and hex or RGB input
- Undo and redo
- Randomize, or generating an identicon from a username
- Importing an existing avatar
- Copy to clipboard, shareable links and saved designs
- Other export sizes or formats
- Separate avatar previews
- A manual light/dark switch
- Uploading to GitHub
- Accounts, analytics and deployment

## Further Notes

- The image format and color range were checked against [dgraham/identicon](https://github.com/dgraham/identicon), a public Rust port of GitHub's algorithm. GitHub's own service was not checked directly.
- That algorithm produces fractional hue, saturation and lightness values. Whole steps cover the same range, but an existing identicon's exact color may be off by an imperceptible amount.
- GitHub displays personal avatars as circles, so filled corner cells are partly cut off. The crop guide exists to show this.
- The prototype was checked with a mouse and keyboard in Chrome. Real touch input and other browsers have not been tested.
- The prototype is uncommitted at the time of writing, so it won't be present in a fresh checkout. This spec is written to stand on its own.
