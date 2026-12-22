# Progress

## 01 — Draw on the canvas by clicking (done)

- `app/page.tsx` is the server shell, `app/editor.tsx` holds the state and settings box, and `app/canvas.tsx` draws the SVG with transparent cell buttons on top.
- The fill color is hardcoded in `app/canvas.tsx`. Ticket 02 should pass it in.
- The action area's top border uses `not-first:border-t`, so it appears once ticket 02 adds content above it.
- Grid lines are drawn over filled cells because the ticket says they are always visible. The prototype drew them underneath.
- `npm run test:e2e` builds the app and tests it on port 3100. Run `npx playwright install chromium` first on a new machine.

### For ticket 06

- The prototype fails lint and format check, so it is ignored in `eslint.config.mjs` and `.prettierignore`. Remove both entries when deleting it.
- The prototype is committed (`0a18444`), although the ticket and spec say it isn't.
- The starter dark mode styles were removed. Colors are CSS variables in `app/globals.css`, ready for dark values.
