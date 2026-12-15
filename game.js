import * as THREE from "three";

const game = document.querySelector("#game");
const loading = document.querySelector("#loading");
const loadingBar = document.querySelector("#loading-bar");
const loadingMessage = document.querySelector("#loading-message");
const hud = document.querySelector("#hud");
const messageEl = document.querySelector("#message");
const speedEl = document.querySelector("#speed");
const modeEl = document.querySelector("#mode-label");
const clockEl = document.querySelector("#clock-label");
const objectiveEl = document.querySelector("#objective");
const hintEl = document.querySelector("#hint");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc4d4);
scene.fog = new THREE.Fog(0x9bc4d4, 100, 620);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
game.prepend(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xd9efff, 0x59634a, 2.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe4bd, 2.4);
sun.position.set(-100, 150, 80);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -100;
sun.shadow.camera.right = 100;
sun.shadow.camera.top = 100;
sun.shadow.camera.bottom = -100;
scene.add(sun);

const mats = {
  grass: new THREE.MeshStandardMaterial({ color: 0x597b4d, roughness: 1 }),
  road: new THREE.MeshStandardMaterial({ color: 0x30383a, roughness: 0.95 }),
  line: new THREE.MeshStandardMaterial({ color: 0xe8e0c4, roughness: 1 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: 0x9b9b8c, roughness: 1 }),
  water: new THREE.MeshStandardMaterial({ color: 0x247f9b, roughness: 0.28, metalness: 0.12 }),
  sand: new THREE.MeshStandardMaterial({ color: 0xcab987, roughness: 1 }),
  building: [0x9d9b8e, 0xb5a58e, 0x687c83, 0xc1b9a7, 0x777b76].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })),
  glass: new THREE.MeshStandardMaterial({ color: 0x34596a, metalness: 0.35, roughness: 0.25 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x574331, roughness: 1 }),
  leaves: new THREE.MeshStandardMaterial({ color: 0x315b3a, roughness: 1 })
};

function box(w, h, d, material, x, y, z, parent = scene) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function groundPlane(w, d, material, x, z) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0, z);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

loadingBar.style.width = "20%";
loadingMessage.textContent = "Creating the landscape";
groundPlane(900, 900, mats.grass, 0, 0);

// Coastline, beach and ocean.
const ocean = new THREE.Mesh(new THREE.PlaneGeometry(900, 420), mats.water);
ocean.rotation.x = -Math.PI / 2;
ocean.position.set(0, -0.35, -480);
scene.add(ocean);
groundPlane(900, 55, mats.sand, 0, -245);

// Roads and sidewalks.
function road(x, z, w, d) {
  box(w, 0.12, d, mats.road, x, 0.06, z);
  if (w > d) {
    box(w, 0.025, 0.22, mats.line, x, 0.13, z);
    box(w, 0.025, 0.22, mats.line, x, 0.13, z + d * 0.35);
  } else {
    box(0.22, 0.025, d, mats.line, x, 0.13, z);
    box(0.22, 0.025, d, mats.line, x + w * 0.35, 0.13, z);
  }
}
road(0, 0, 620, 18);
road(-80, 85, 18, 430);
road(105, -40, 18, 350);
road(210, 45, 18, 360);
road(-250, -10, 18, 400);
for (const x of [-310, -170, -20, 65, 150, 270, 330]) {
  box(5, 0.18, 620, mats.sidewalk, x, 0.16, 0);
}

// City buildings, with simple window bands.
loadingBar.style.width = "45%";
loadingMessage.textContent = "Constructing New Aurora";
function makeBuilding(x, z, w, d, h, material) {
  const b = box(w, h, d, material, x, h / 2, z);
  const floors = Math.max(2, Math.floor(h / 4));
  for (let f = 0; f < floors; f++) {
    const y = 1.5 + f * (h / floors);
    for (let side = -1; side <= 1; side += 2) {
      const pane = box(w * 0.72, 1.05, 0.07, mats.glass, x, y, z + side * (d / 2 + 0.04));
      pane.castShadow = false;
    }
  }
  return b;
}
const buildingSpots = [];
for (let x = -330; x <= 330; x += 48) {
  for (let z = -175; z <= 190; z += 55) {
    if (Math.abs(x) < 35 || Math.abs(z) < 22 || Math.abs(x + 80) < 18 || Math.abs(x - 105) < 18 || Math.abs(x - 210) < 18 || Math.abs(x + 250) < 18) continue;
    buildingSpots.push([x + (Math.random() - .5) * 9, z + (Math.random() - .5) * 9]);
  }
}
for (const [x, z] of buildingSpots) {
  const w = 22 + Math.random() * 14;
  const d = 22 + Math.random() * 14;
  const h = 16 + Math.random() * 58;
  makeBuilding(x, z, w, d, h, mats.building[Math.floor(Math.random() * mats.building.length)]);
}

// Distant hills and mountains.
loadingBar.style.width = "62%";
loadingMessage.textContent = "Adding nature and coastline";
const mountainMat = new THREE.MeshStandardMaterial({ color: 0x657b70, roughness: 1 });
for (let i = 0; i < 22; i++) {
  const height = 35 + Math.random() * 75;
  const mountain = new THREE.Mesh(new THREE.ConeGeometry(25 + Math.random() * 30, height, 7), mountainMat);
  mountain.position.set(-390 + Math.random() * 780, height / 2 - 1, -280 - Math.random() * 170);
  mountain.rotation.y = Math.random() * Math.PI;
  mountain.castShadow = true;
  scene.add(mountain);
}
function tree(x, z, scale = 1) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.45 * scale, .7 * scale, 4 * scale, 7), mats.trunk);
  trunk.position.y = 2 * scale;
  trunk.castShadow = true;
  group.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(2.6 * scale, 8, 7), mats.leaves);
  crown.position.y = 5 * scale;
  crown.castShadow = true;
  group.add(crown);
  group.position.set(x, 0, z);
  scene.add(group);
}
for (let i = 0; i < 100; i++) {
  const x = -430 + Math.random() * 860;
  const z = -210 + Math.random() * 460;
  if (Math.abs(x) < 345 && Math.abs(z) < 205) continue;
  tree(x, z, .7 + Math.random() * 1.1);
}

// Player character: a clean placeholder model, ready to be replaced by an animated GLB.
const player = new THREE.Group();
const skin = new THREE.MeshStandardMaterial({ color: 0x9a684c, roughness: .8 });
const shirt = new THREE.MeshStandardMaterial({ color: 0x283f50, roughness: .9 });
const trousers = new THREE.MeshStandardMaterial({ color: 0x252b31, roughness: .95 });
const head = new THREE.Mesh(new THREE.SphereGeometry(.38, 12, 10), skin);
head.position.y = 2.05;
player.add(head);
const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.43, .65, 4, 8), shirt);
torso.position.y = 1.25;
player.add(torso);
for (const side of [-1, 1]) {
  const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.16, .62, 3, 6), trousers);
  leg.position.set(side * .2, .48, 0);
  player.add(leg);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .55, 3, 6), shirt);
  arm.position.set(side * .53, 1.35, 0);
  arm.rotation.z = side * -.12;
  player.add(arm);
}
player.position.set(0, 0, 35);
scene.add(player);

// Vehicle with a simple but recognizable silhouette.
const car = new THREE.Group();
const carPaint = new THREE.MeshStandardMaterial({ color: 0xb52d2d, metalness: .45, roughness: .3 });
const darkGlass = new THREE.MeshStandardMaterial({ color: 0x172d38, metalness: .25, roughness: .2 });
box(4.2, .75, 8, carPaint, 0, 1.05, 0, car);
box(3.3, .9, 3.6, darkGlass, 0, 1.85, -.35, car);
box(3.8, .35, 2.1, carPaint, 0, 1.25, 2.5, car);
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111416, roughness: 1 });
const wheels = [];
for (const x of [-2.05, 2.05]) for (const z of [-2.5, 2.5]) {
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .35, 12), wheelMat);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(x, .62, z);
  car.add(wheel);
  wheels.push(wheel);
}
car.position.set(7, 0, 34);
scene.add(car);

// Small street lamps.
const lampMat = new THREE.MeshStandardMaterial({ color: 0x343a3b, metalness: .6, roughness: .5 });
for (let x = -300; x <= 300; x += 50) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, 7, 6), lampMat);
  pole.position.set(x, 3.5, 12);
  scene.add(pole);
  const arm = box(2, .14, .14, lampMat, x + 1, 6.7, 12);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffefc2 }));
  bulb.position.set(x + 1.8, 6.6, 12);
  scene.add(bulb);
}

loadingBar.style.width = "82%";
loadingMessage.textContent = "Preparing controls";

// Input and movement.
const keys = new Set();
let driving = false;
let cameraMode = 0; // 0 third person, 1 first person
let yaw = 0;
let carSpeed = 0;
let messageTimer = 0;
let elapsed = 0;
const clock = new THREE.Clock();
const forward = new THREE.Vector3();
const desiredCamera = new THREE.Vector3();
const lookTarget = new THREE.Vector3();

function showMessage(text) {
  messageEl.textContent = text;
  messageEl.classList.add("show");
  messageTimer = 2.2;
}
function updateMode() {
  modeEl.textContent = driving ? "DRIVING" : "ON FOOT";
  objectiveEl.textContent = driving ? "Cruise around New Aurora" : "Explore the city";
  hintEl.textContent = driving
    ? "W/S accelerate · A/D steer · Space brake · E exit · C camera"
    : "WASD move · Mouse look · C camera · E enter vehicle";
}
function toggleVehicle() {
  if (!driving && player.position.distanceTo(car.position) < 8) {
    driving = true;
    player.visible = false;
    showMessage("Vehicle entered");
    updateMode();
  } else if (driving) {
    driving = false;
    player.visible = true;
    player.position.copy(car.position).add(new THREE.Vector3(3, 0, 0));
    yaw = car.rotation.y;
    showMessage("Vehicle exited");
    updateMode();
  } else {
    showMessage("Move closer to the red car to enter");
  }
}
function toggleCamera() {
  cameraMode = 1 - cameraMode;
  showMessage(cameraMode === 0 ? "Third-person camera" : "First-person camera");
}
addEventListener("keydown", e => {
  const key = e.key.toLowerCase();
  keys.add(key);
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) e.preventDefault();
  if (key === "e" && !e.repeat) toggleVehicle();
  if (key === "c" && !e.repeat) toggleCamera();
});
addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());

let pointerLocked = false;
renderer.domElement.addEventListener("click", () => {
  if (!pointerLocked && matchMedia("(pointer:fine)").matches) renderer.domElement.requestPointerLock?.();
});
document.addEventListener("pointerlockchange", () => pointerLocked = document.pointerLockElement === renderer.domElement);
document.addEventListener("mousemove", e => {
  if (pointerLocked && !driving) yaw -= e.movementX * .0022;
  if (pointerLocked && driving) car.rotation.y -= e.movementX * .0018;
});

document.querySelectorAll("[data-key]").forEach(btn => {
  const key = btn.dataset.key;
  const down = e => { e.preventDefault(); keys.add(key); };
  const up = e => { e.preventDefault(); keys.delete(key); };
  btn.addEventListener("pointerdown", down);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointerleave", up);
  btn.addEventListener("pointercancel", up);
});
document.querySelector("#touch-enter").addEventListener("click", toggleVehicle);
document.querySelector("#touch-camera").addEventListener("click", toggleCamera);

function updatePlayer(dt) {
  const move = new THREE.Vector3();
  if (keys.has("w")) move.z -= 1;
  if (keys.has("s")) move.z += 1;
  if (keys.has("a")) move.x -= 1;
  if (keys.has("d")) move.x += 1;
  if (move.lengthSq() > 0) {
    move.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    player.position.addScaledVector(move, 12 * dt);
    yaw = Math.atan2(-move.x, -move.z);
    player.rotation.y = yaw;
  }
}
function updateCar(dt) {
  if (keys.has("w")) carSpeed = Math.min(carSpeed + 20 * dt, 48);
  else if (keys.has("s")) carSpeed = Math.max(carSpeed - 24 * dt, -12);
  else carSpeed *= Math.pow(.96, dt * 60);
  if (keys.has(" ")) carSpeed *= Math.pow(.82, dt * 60);
  const steering = (keys.has("a") ? 1 : 0) - (keys.has("d") ? 1 : 0);
  if (Math.abs(carSpeed) > .5) car.rotation.y += steering * 1.35 * dt * Math.sign(carSpeed);
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(car.quaternion);
  car.position.addScaledVector(dir, carSpeed * dt);
  wheels.forEach(w => w.rotation.x += carSpeed * dt / .62);
  speedEl.textContent = Math.round(Math.abs(carSpeed) * 3.6);
}
function updateCamera(dt) {
  const target = driving ? car.position : player.position;
  const facing = driving ? car.rotation.y : yaw;
  if (cameraMode === 1) {
    const eye = target.clone().add(new THREE.Vector3(0, driving ? 2.05 : 1.75, 0));
    const viewDir = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), facing);
    desiredCamera.copy(eye).addScaledVector(viewDir, .05);
    lookTarget.copy(eye).addScaledVector(viewDir, 18);
  } else {
    const offset = new THREE.Vector3(0, 5.2, 10.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), facing);
    desiredCamera.copy(target).add(offset);
    lookTarget.copy(target).add(new THREE.Vector3(0, 1.4, 0));
  }
  camera.position.lerp(desiredCamera, 1 - Math.pow(.001, dt));
  camera.lookAt(lookTarget);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04);
  elapsed += dt;
  if (driving) updateCar(dt); else { updatePlayer(dt); speedEl.textContent = "0"; }
  updateCamera(dt);
  const minutes = Math.floor((8 * 60 + elapsed * 2) % (24 * 60));
  clockEl.textContent = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  if (messageTimer > 0) {
    messageTimer -= dt;
    if (messageTimer <= 0) messageEl.classList.remove("show");
  }
  renderer.render(scene, camera);
}
updateMode();
loadingBar.style.width = "100%";
loadingMessage.textContent = "Ready";
setTimeout(() => {
  loading.classList.add("done");
  hud.classList.add("ready");
}, 350);
animate();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
});
