# Practical Palette

Generates a four-colour base palette (primary, secondary, accent, neutral) and derives usable UI tokens from it: surfaces, text, on-colours, and success/warning/error/info in solid, subtle and text variants, for light and dark modes. Every text token is contrast-solved against its background (WCAG AA minimum, AAA for body text).

## Run

    npm install
    npm run dev

## Deploy

Push to a repo and connect it in Netlify. `netlify.toml` sets the build command and `dist` publish folder.

## Structure

- `src/color.js` – hex/HSL conversion, WCAG contrast, `ensureContrast` solver
- `src/palette.js` – base generation (harmony schemes, locks) and token derivation
- `src/PaletteView.jsx` – swatches, lock/edit, token grid, contrast checks, export
- `src/PreviewView.jsx` – working to-do app shell styled only with the tokens
