# 06 — Support phones and dark mode, then remove the prototype

**What to build:** The finished editor works on a phone without sideways scrolling and follows the system's light or dark setting. The prototype is gone, and the app is ready to ship.

**Blocked by:** 02 — Pick a color, 03 — Download the PNG, 04 — Draw with strokes, 05 — Draw with the keyboard and a screen reader

**Status:** ready-for-agent

**Spec:** `.scratch/identicon-editor/spec.md` (stories 40, 41, 43)

Work locally. Do not push. The user decides when to release.

## Phones

- [ ] On narrow screens, the settings box stacks below the canvas, which shrinks to fit and stays square.
- [ ] The page has no horizontal overflow, and every control is reachable.
- [ ] Clicks and strokes hit the right cells when the canvas is smaller than 420 px.
- [ ] The download is still 420×420 px from a narrow screen.

## Dark mode

- [ ] The page, settings box, buttons and native controls follow the system setting. There is no manual switch.
- [ ] The canvas looks the same in both modes, with a `#f0f0f0` background.
- [ ] Focus indicators and the selected swatch ring are visible in both modes.

## Prototype

- [ ] The prototype route, including its variant switcher, is deleted if it still exists. It is uncommitted, so git can't restore it.

## Checks

- [ ] Tests cover horizontal overflow and drawing in a mobile viewport, and the canvas background in dark mode.
- [ ] The full Playwright suite, lint, format check, typecheck and production build pass.

## Visual reference

Values from the approved prototype (dark mode):

- Page background `#0d1117`, panel `#151b23`, border `#3d444d`, text `#f0f6fc`, muted text `#9198a1`
- Download button background `#238636`
- Focus ring on controls outside the canvas: 2 px with a 2 px offset, `#0969da` in light mode and `#4493f8` in dark mode
- The layout switches to side by side at 768 px, with 16 px side padding on narrow screens
