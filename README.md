# anniversary-site

Township-style idle farm mini-game for the 2026 anniversary. Single static page, no build step.

## Run locally

Open [`index.html`](index.html) in a browser (double-click or “Open with”). Drag on the canvas to walk the farmer. Stand on zones to pick up eggs, serve customers, collect cash, and buy upgrades.

Progress is saved in the browser (`localStorage` key `township-farm-v1`).

## GitHub Pages

1. Push this repo to GitHub.
2. Repository **Settings** → **Pages**.
3. **Build and deployment**: Source = **Deploy from a branch**, Branch = **main**, Folder = **/ (root)**.
4. After deploy, the game is at `https://willjliu02.github.io/anniversary-site/` (adjust user/repo if yours differ).

Optional art: add PNGs under `assets/` and set paths in the `SPRITE_MANIFEST` inside `index.html` (R2 block), e.g. `assets/player.png`. Empty entries use procedural fallbacks.