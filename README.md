# GTA6 – REALWORLD

A browser-based, original open-world 3D game prototype built with HTML, CSS, JavaScript and Three.js.

> This is an independent fan-made project and is not an official Grand Theft Auto or Rockstar Games product.

## Files

- `index.html` — page structure and Three.js module import map.
- `style.css` — HUD, loading screen and touch controls.
- `game.js` — 3D scene, city, landscape, player, vehicle and controls.

## Run locally

The game uses JavaScript modules, so open it through a local web server rather than double-clicking `index.html`.

If Python is installed, open a terminal in this folder and run:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Publish with GitHub Pages

1. Open your `GTA6` repository.
2. Choose **Add file → Upload files**.
3. Upload `index.html`, `style.css`, `game.js`, and `README.md` together.
4. Commit the upload to the `main` branch.
5. Open **Settings → Pages**.
6. Under **Build and deployment**, choose **Deploy from a branch**.
7. Select branch `main` and folder `/(root)`, then save.
8. Wait for the Pages deployment to finish.

Your website address should be:

`https://josephnzeyimana32-ctrl.github.io/GTA6/`

## Controls

- `W A S D` — move on foot / drive
- Mouse — look around (click the game first)
- `C` — switch first-person and third-person camera
- `E` — enter or exit the red vehicle when nearby
- `W` / `S` — accelerate / reverse while driving
- `A` / `D` — steer while driving
- `Space` — brake while driving

Touch controls are shown on touch-screen devices.

## Important

This is the first playable foundation, not a finished AAA game. The player, car, buildings, trees and terrain are generated from simple 3D shapes. Realistic character models, detailed vehicle models, advanced terrain, missions, traffic, pedestrians, sound and save systems can be added in later development stages. The game downloads Three.js from jsDelivr, so an internet connection is required.
