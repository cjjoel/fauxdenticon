# 05 — Draw with the keyboard and a screen reader

**What to build:** A keyboard user tabs to the grid, moves between cells with the arrow keys and toggles them with Space or Enter. A screen reader user hears where they are and whether each cell is filled.

**Blocked by:** 01 — Draw on the canvas by clicking

**Status:** resolved

**Spec:** `.scratch/identicon-editor/spec.md` (stories 35–38)

Work locally. Do not push. Ticket 04 also changes how cells take input, so check for overlap if both are in progress.

- [x] The grid is a single Tab stop. Tab enters it once, and the next Tab leaves it.
- [x] The grid remembers the last focused cell, so tabbing back returns to it.
- [x] Arrow keys move focus one cell and stop at the edges. They don't scroll the page.
- [x] Space and Enter each toggle the focused cell exactly once.
- [x] The focus indicator stands out on empty cells and on filled cells of any color in GitHub's range. Use a two-tone ring; the prototype's single blue ring was hard to see on blue cells.
- [x] The grid has an accessible name that explains how to use it.
- [x] Each cell announces its row, column and filled state, for example "Row 1, column 3".
- [x] Tests cover arrow movement, stopping at all four edges, Space, Enter, leaving the grid in one Tab, and returning to the last focused cell.
