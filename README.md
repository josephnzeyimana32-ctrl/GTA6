# GTA6 — REALWORLD Earth World v2

Upload the contents of this folder to the root of your GitHub `GTA6` repository.

## Included
- `index.html`: game page
- `style.css`: HUD and screen styling
- `game.js`: Three.js world with procedural hills, mountain ridges, ocean, river, lake, city, trees, grass, rocks, moving clouds, birds, rain, storms, stars, and a day/night cycle
- `assets/models/`: place a rigged human `.glb` model here
- `assets/textures/`: reserved for future texture images

## Controls
- WASD: move
- Shift: run
- C: switch first/third-person camera
- T: advance time by six hours
- R: switch Clear → Rain → Storm

## Add a realistic person
The game uses a basic placeholder until you add a legally reusable rigged 3D human model named `player.glb` at:
`assets/models/player.glb`
A model with a skeleton and idle/walk/run animations is recommended. Check the model's license.

## Publish
GitHub repository → Settings → Pages → Deploy from a branch → `main` → `/(root)` → Save.
Then open `https://josephnzeyimana32-ctrl.github.io/GTA6/`.

## Honest development note
This is a procedural environment prototype, not a complete planet simulator or finished AAA game. The Earth features are simplified game representations. Advanced seasons, realistic fluid simulation, detailed wildlife behavior, terrain streaming, and high-detail human animation are future development stages. Keep the pixel ratio limited on lower-powered Chromebooks.
