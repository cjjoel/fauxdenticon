# 02 — Pick a color

**What to build:** The user picks a color from 12 swatches, then fine-tunes it with hue, saturation and lightness sliders limited to GitHub's range. Every filled cell changes color immediately.

**Blocked by:** 01 — Draw on the canvas by clicking

**Status:** ready-for-agent

**Spec:** `.scratch/identicon-editor/spec.md` (stories 14–25, 39)

Work locally. Do not push.

The editor's whole state is 25 booleans in row-major order and one color. Derive everything else, including which swatch is selected:

```ts
type Color = { h: number; s: number; l: number };
```

(From the prototype.)

## Swatches

- [ ] There are 12 swatches at 30° hue intervals from 0°, each with 55% saturation and 62% lightness.
- [ ] Their accessible names, in order, are Red, Orange, Yellow, Lime, Green, Mint, Cyan, Azure, Blue, Violet, Magenta and Rose.
- [ ] Red is selected on load.
- [ ] Clicking a swatch sets all three sliders.
- [ ] A swatch is marked as selected, visually and to screen readers, only when the current color matches it exactly.

## Sliders

- [ ] The sliders are native range inputs in whole steps: hue 0–359°, saturation 45–65%, lightness 55–75%.
- [ ] Moving a slider changes only its own value.
- [ ] Each slider has an accessible name and shows its current value with its unit, which screen readers also announce.
- [ ] Each track previews the colors it leads to, given the other two values.
- [ ] The tracks and thumbs are styled in Chromium, Firefox and Safari.

## Behavior

- [ ] A color change applies to every filled cell immediately.
- [ ] Clear keeps the selected color.
- [ ] The settings box shows the "Color" heading, swatches, then the hue, saturation and lightness sliders, above Clear.
- [ ] Tests cover the default selection, a swatch updating all sliders, a slider changing only its own value and clearing the swatch selection, the slider limits, filled cells changing color, and Clear keeping the color.

## Visual reference

Values from the approved prototype:

- Swatches in rows of 6 with an 8 px gap, each 36 px high with 6 px rounded corners and a thin inset border of black at 12%
- The selected swatch has a 2 px ring in the text color, separated from it by a 2 px gap in the page background color
- Slider label on the left and value on the right, both 12 px, with the value muted and in tabular figures
- Slider track is 10 px high and fully rounded, inside a 32 px high input
- Slider thumb is a 22 px circle filled with the current color, with a 3 px white border and a thin outer ring of black at 45%
