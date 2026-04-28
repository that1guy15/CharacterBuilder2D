# CharacterBuilder2D

A browser app for mixing and matching player-character sprite sheets as
layers (head, torso, hair, weapon, etc.) so you can quickly explore and
build game characters.

## Run it

It's plain HTML / CSS / JS — no build step.

- Open `index.html` directly, or
- Serve the folder: `python3 -m http.server 8765` then visit
  `http://127.0.0.1:8765/`.

For iPad: copy the folder to a hosting service or to your iPad and open
`index.html` in Safari (or use a local file server app). Sprite files
load through the file picker, so they don't need to live next to the app.

## Features

- **Add sprite files** — pick any number of PNG/GIF/WEBP/BMP sprites.
- **Add folder** — load an entire folder; subfolders become layer
  category names automatically (e.g. `PVCGames/Hair/blonde.png` →
  category `Hair`).
- **Layer panel** — reorder by drag, ↑/↓ buttons, toggle visibility,
  rename, set opacity, multiply-tint with any color, and override per-layer
  frame size / offset.
- **Sheet config** — frame width/height and grid cols/rows, with presets
  for LPC 64×64, RPG Maker 48×48 (3×4) and 32×32, or single-frame.
- **Animation preview** — play/pause, FPS, frame slider, direction (row)
  selector with auto-labels for 4-row sheets (Down/Left/Right/Up).
- **Export** — current frame as PNG, or full composed sheet as PNG.
- **Presets** — save the current layer stack to localStorage and reload
  it later. Presets remember sprite *paths* so reloading the same files
  reattaches them automatically.

## Layout assumptions

The default grid assumes uniform-size frames laid out left-to-right,
top-to-bottom. Each row is a "direction" (or animation). If your sheets
follow a different convention, set Cols/Rows or override per layer.

## File structure

```
index.html      shell + DOM template for layer items
styles.css      dark, iPad-friendly UI
src/storage.js  localStorage preset store
src/sheet.js    grid/frame math + layout presets
src/library.js  loaded-sprite registry
src/layers.js   layer state + ordering
src/render.js   canvas compositor (handles tinting + alpha)
src/export.js   PNG export (single frame / full sheet)
src/app.js      wires the UI together
```
