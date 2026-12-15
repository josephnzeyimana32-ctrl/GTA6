# REALWORLD Human Character System

## What this file does
`human.js` loads and controls a separate rigged 3D human model. It supports:
- skeletal animation clips named Idle, Walk, Run, and optionally Jump
- model scaling to approximately 1.75 metres
- shadows and physically based material settings
- optional facial morph targets for blink, smile, frown, and jaw opening
- movement animation switching and cleanup

## What it does NOT contain
The JavaScript file does not itself contain a photorealistic human body, face, hair, clothing, skeleton, or textures. Those are geometry and texture assets and must come in a separate legally reusable `.glb` model. A code file cannot turn simple geometric shapes into a detailed real human automatically.

## Required model
Add a rigged model with textures and preferably facial blendshapes and animation clips. Name it exactly:
`player.glb`

Put it at:
`assets/models/player.glb`

The GLB should contain:
- full body mesh with head, torso, arms, hands, legs, and feet
- a usable humanoid skeleton/armature
- skin, hair, and clothing materials/textures
- Idle, Walk, and Run animation clips
- optional facial morph targets (blendshapes)

Check the model's license and usage permissions before adding it to a public game.

## Integrate into game.js
1. At the top of `game.js`, add:
   `import { RealHuman } from './human.js';`
2. Remove the old player placeholder and old GLTFLoader character-loading section.
3. Where the old player is created, use:

```js
const human = new RealHuman(scene, {
  modelUrl: './assets/models/player.glb',
  heightMeters: 1.75,
  position: new THREE.Vector3(0, 0, 3)
});

human.load().then(() => {
  window.realHuman = human;
  human.setMovement('idle');
}).catch(error => {
  console.error(error);
  document.getElementById('status').textContent = error.message;
});
```

4. In the animation loop, call:
   `human.update(dt);`
5. When the player moves, call:
   `human.setMovement('walk');`
   When running, call:
   `human.setMovement('run');`
   When stopped, call:
   `human.setMovement('idle');`
6. Use `human.root.position` for player movement and camera tracking.

The page must have the Three.js import map for the bare `three` import used by `human.js`.
