# 04 — Draw with strokes, by mouse, pen or touch

**What to build:** The user presses and drags across the canvas to fill or erase every cell on the path. It works the same with a mouse, a pen or a finger.

**Blocked by:** 01 — Draw on the canvas by clicking

**Status:** resolved

**Spec:** `.scratch/identicon-editor/spec.md` (stories 6–10, 12)

Work locally. Do not push. Ticket 05 also changes how cells take input, so check for overlap if both are in progress.

- [x] A stroke starts with the primary mouse button, a pen or a single touch. Other buttons and extra touches are ignored.
- [x] The first cell a stroke touches decides its mode: fill if that cell was empty, erase if it was filled. The mode holds until release, including across cells in a mixed state.
- [x] Every cell between two pointer positions is included, so fast drags leave no gaps.
- [x] A stroke that starts in the margin takes its mode from the first cell it reaches.
- [x] A stroke continues if the pointer leaves the canvas and comes back.
- [x] The stroke ends when the pointer is released or cancelled, even outside the canvas.
- [x] A single click or tap still toggles exactly one cell, once.
- [x] Touch gestures on the canvas don't scroll the page. Scrolling works normally elsewhere.
- [x] Dragging doesn't select text.
- [x] Tests cover fill strokes, erase strokes, mixed cells, a fast drag across a row, starting in the margin, and leaving and re-entering the canvas.
- [x] A test draws by touch in a mobile viewport and confirms that the page doesn't scroll.
