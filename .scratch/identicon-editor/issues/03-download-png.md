# 03 — Download the PNG

**What to build:** The user downloads their design as a PNG that matches GitHub's identicon format, then keeps editing.

**Blocked by:** 02 — Pick a color

**Status:** ready-for-agent

**Spec:** `.scratch/identicon-editor/spec.md` (stories 28–34)

Work locally. Do not push.

- [ ] The settings box has a "Download PNG" primary button above Clear, and a note below Clear: "420 × 420 PNG, ready to upload as a profile picture."
- [ ] Download is disabled while the canvas is blank, including after Clear.
- [ ] The file is a PNG named `identicon.png` and measures 420×420 px.
- [ ] The image has 5×5 cells of 70 px each, a 35 px margin on all sides and an opaque `#f0f0f0` background.
- [ ] Filled cells use the selected color and match the canvas.
- [ ] Cell edges are sharp, with no gaps or blending between neighbors.
- [ ] The image is generated in the browser from state, not captured from the on-screen canvas. It contains no grid lines or crop shading.
- [ ] The drawing and color are unchanged after a download, and the user can download again.
- [ ] Tests decode the downloaded file and sample pixels for the background, margins, cell edges and color, and the absence of grid lines and crop shading. They use a color other than the default.
- [ ] Tests cover the file name, the dimensions, and when Download is disabled.

## Visual reference

Values from the approved prototype:

- Both buttons span the full width of the action area, with an 8 px gap
- Download has a `#1f883d` background with white text
- Disabled buttons are at 50% opacity with a not-allowed cursor
- The note is 12 px muted text
