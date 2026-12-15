import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc4df);
scene.fog = new THREE.Fog(0x9fc4df, 90, 420);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 1000);
camera.position.set(0, 5, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xddeeff, 0x536044, 2.0));
const sun = new THREE.DirectionalLight(0xfff1d6, 3.0);
sun.position.set(-35, 65, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(500, 500),
  new THREE.MeshStandardMaterial({ color: 0x55734c, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Road and sidewalks
function slab(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = true; scene.add(m); return m;
}
slab(16, 0.12, 360, 0x30363b, 0, 0.06, 0);
slab(2.5, 0.18, 360, 0xb6b5a9, -9.2, 0.09, 0);
slab(2.5, 0.18, 360, 0xb6b5a9, 9.2, 0.09, 0);
for (let z = -170; z < 180; z += 12) slab(0.18, 0.025, 5, 0xe8dfb1, 0, 0.14, z);

// Buildings with varied heights and simple window grids
for (let i = 0; i < 34; i++) {
  const side = i % 2 ? 1 : -1;
  const z = -155 + i * 9.5;
  const height = 9 + (i * 17 % 27);
  const width = 7 + (i * 7 % 7);
  const building = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 7),
    new THREE.MeshStandardMaterial({ color: [0x777d82, 0x9b927f, 0x667783, 0xb0a18b][i % 4], roughness: 0.85 })
  );
  building.position.set(side * (17 + width / 2), height / 2, z);
  building.castShadow = true; building.receiveShadow = true; scene.add(building);
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x9dc5d8, metalness: 0.15, roughness: 0.25 });
  for (let row = 0; row < Math.floor(height / 3); row++) {
    for (let col = 0; col < 2; col++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.35, 0.08), windowMat);
      win.position.set(building.position.x + (col - 0.5) * (width * 0.42), 2 + row * 3, z + 3.56);
      scene.add(win);
    }
  }
}

// Player fallback: replace with a rigged GLB for realistic human appearance.
const player = new THREE.Group();
const skin = new THREE.MeshStandardMaterial({ color: 0x9a684b, roughness: 0.82 });
const clothes = new THREE.MeshStandardMaterial({ color: 0x263c52, roughness: 0.9 });
const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.75, 5, 10), clothes);
torso.position.y = 1.35; player.add(torso);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), skin);
head.position.y = 2.12; player.add(head);
for (const x of [-0.2, 0.2]) {
  const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.65, 4, 8), clothes);
  leg.position.set(x, 0.48, 0); player.add(leg);
}
player.position.set(0, 0, 3); scene.add(player);

// Load a detailed, rigged human character from the uploaded GLB file.
let mixer = null;
let actions = {};
let activeAction = null;
const loader = new GLTFLoader();
loader.load('./assets/models/player.glb', (gltf) => {
  scene.remove(player);
  const model = gltf.scene;
  model.scale.setScalar(1); // Adjust if your downloaded model is not about 1.7m tall.
  model.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
  model.position.copy(player.position);
  scene.add(model);
  window.realPlayerModel = model;
  if (gltf.animations.length) {
    mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) {
      const key = clip.name.toLowerCase();
      if (key.includes('idle')) actions.idle = mixer.clipAction(clip);
      if (key.includes('walk')) actions.walk = mixer.clipAction(clip);
      if (key.includes('run')) actions.run = mixer.clipAction(clip);
    }
    activeAction = actions.idle || mixer.clipAction(gltf.animations[0]);
    activeAction.play();
  }
}, undefined, () => {
  document.getElementById('status').textContent = 'Using starter character — add player.glb for a realistic human';
});

const keys = {};
addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
let thirdPerson = true;
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'c') thirdPerson = !thirdPerson; });

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const model = window.realPlayerModel || player;
  const moving = keys.w || keys.a || keys.s || keys.d;
  const speed = keys.shift ? 8 : 4;
  if (keys.w) model.position.z -= speed * dt;
  if (keys.s) model.position.z += speed * dt;
  if (keys.a) model.position.x -= speed * dt;
  if (keys.d) model.position.x += speed * dt;
  if (mixer) mixer.update(dt);

  if (thirdPerson) {
    const target = new THREE.Vector3(model.position.x, model.position.y + 2.5, model.position.z + 6);
    camera.position.lerp(target, 0.08);
    camera.lookAt(model.position.x, model.position.y + 1.2, model.position.z);
  } else {
    camera.position.set(model.position.x, model.position.y + 1.65, model.position.z);
    camera.lookAt(model.position.x, model.position.y + 1.65, model.position.z - 5);
  }
  document.getElementById('status').textContent = moving ? 'Exploring the city' : 'Ready';
  renderer.render(scene, camera);
}
document.getElementById('loading').style.display = 'none';
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
