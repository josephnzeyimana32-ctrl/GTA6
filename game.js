import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

// REALWORLD Earth environment — lightweight procedural starter for Chromebook.
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91b9d4);
scene.fog = new THREE.Fog(0x91b9d4, 150, 620);

const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 1400);
camera.position.set(0, 5, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xd9edff, 0x53634a, 1.8);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xffe4bd, 2.4);
sunLight.position.set(-80, 110, 40);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.left = -90; sunLight.shadow.camera.right = 90;
sunLight.shadow.camera.top = 90; sunLight.shadow.camera.bottom = -90;
scene.add(sunLight);

// Deterministic random helper
let seed = 81273;
function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function mat(color, roughness=0.9, extra={}) { return new THREE.MeshStandardMaterial({ color, roughness, ...extra }); }

// Height field: rolling terrain plus distant mountain ridges.
function terrainHeight(x, z) {
  const hills = Math.sin(x * 0.018) * 3.8 + Math.cos(z * 0.021) * 3.2 +
    Math.sin((x + z) * 0.012) * 4.2;
  const ridgeA = Math.max(0, 1 - Math.abs(x - 92) / 75) * Math.max(0, 1 - Math.abs(z + 35) / 210) * 43;
  const ridgeB = Math.max(0, 1 - Math.abs(x + 125) / 65) * Math.max(0, 1 - Math.abs(z - 25) / 190) * 32;
  return hills + ridgeA + ridgeB;
}
const terrainGeo = new THREE.PlaneGeometry(700, 700, 110, 110);
const pos = terrainGeo.attributes.position;
for (let i=0; i<pos.count; i++) {
  const x = pos.getX(i), z = -pos.getY(i);
  pos.setZ(i, terrainHeight(x, z));
}
terrainGeo.computeVertexNormals();
const terrain = new THREE.Mesh(terrainGeo, mat(0x668052, 1));
terrain.rotation.x = -Math.PI / 2;
terrain.receiveShadow = true;
scene.add(terrain);

// Ocean around the playable land.
const ocean = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshStandardMaterial({
  color: 0x287caa, roughness: 0.28, metalness: 0.12, transparent: true, opacity: 0.94
}));
ocean.rotation.x = -Math.PI / 2;
ocean.position.y = -3.4;
scene.add(ocean);

// River ribbon, with a small lake.
const riverMat = new THREE.MeshStandardMaterial({ color: 0x3c9fc1, roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.9 });
const river = new THREE.Mesh(new THREE.PlaneGeometry(13, 430), riverMat);
river.rotation.x = -Math.PI / 2;
river.rotation.z = 0.18;
river.position.set(-55, 0.25, -30);
scene.add(river);
const lake = new THREE.Mesh(new THREE.CircleGeometry(24, 40), riverMat);
lake.rotation.x = -Math.PI / 2;
lake.position.set(55, 0.35, 75);
scene.add(lake);

// City road corridor, kept relatively flat around the spawn point.
const road = new THREE.Mesh(new THREE.PlaneGeometry(17, 390), mat(0x30363b, 1));
road.rotation.x = -Math.PI / 2; road.position.set(0, 0.16, 0); scene.add(road);
const sidewalkMat = mat(0xb5b2a5);
for (const x of [-10, 10]) {
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 390), sidewalkMat);
  walk.rotation.x = -Math.PI/2; walk.position.set(x, 0.2, 0); scene.add(walk);
}
for (let z=-185; z<200; z+=13) {
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 5), mat(0xf1e4b6));
  stripe.rotation.x=-Math.PI/2; stripe.position.set(0,0.22,z); scene.add(stripe);
}

// City blocks and reflective windows.
for (let i=0; i<30; i++) {
  const side = i%2 ? 1 : -1, z=-145+i*10.2;
  const h=10+(i*19%30), w=7+(i*5%7);
  const b = new THREE.Mesh(new THREE.BoxGeometry(w,h,8), mat([0x777e83,0x9a8e7c,0x667783,0xb2a28d][i%4],0.82));
  b.position.set(side*(18+w/2), h/2+terrainHeight(side*22,z), z);
  b.castShadow=true; b.receiveShadow=true; scene.add(b);
  const wm=mat(0x9bc5d9,0.28,{ metalness:0.18, emissive:0x152a36, emissiveIntensity:0.12 });
  for(let row=0;row<Math.floor(h/3);row++) for(let col=0;col<2;col++){
    const win=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.35,0.08),wm);
    win.position.set(b.position.x+(col-.5)*(w*.42),b.position.y-h/2+2+row*3,z+4.05);
    scene.add(win);
  }
}

// Vegetation: instanced low-poly trees for better performance.
const trunkGeo = new THREE.CylinderGeometry(0.22,0.34,2.2,6);
const crownGeo = new THREE.ConeGeometry(1.55,4.2,7);
const trunkMat = mat(0x61442d), leafMats = [mat(0x315c38),mat(0x416d3e),mat(0x557c43)];
const treeTrunks = new THREE.InstancedMesh(trunkGeo,trunkMat,230);
const treeCrowns = leafMats.map(m=>new THREE.InstancedMesh(crownGeo,m,90));
const dummy = new THREE.Object3D();
let trunkN=0, crownNs=[0,0,0];
for(let i=0;i<230;i++){
  let x=(rand()-.5)*560, z=(rand()-.5)*560;
  if(Math.abs(x)<27 && Math.abs(z)<205) continue;
  if(Math.abs(x+55)<12 && Math.abs(z+30)<220) continue;
  const y=terrainHeight(x,z);
  dummy.position.set(x,y+1.1,z); dummy.scale.setScalar(.7+rand()*.75); dummy.rotation.y=rand()*Math.PI*2; dummy.updateMatrix();
  treeTrunks.setMatrixAt(trunkN++,dummy.matrix);
  const type=i%3; dummy.position.set(x,y+4.0,z); dummy.scale.setScalar(.7+rand()*.8); dummy.rotation.y=rand()*Math.PI*2; dummy.updateMatrix();
  treeCrowns[type].setMatrixAt(crownNs[type]++,dummy.matrix);
}
treeTrunks.count=trunkN; treeTrunks.instanceMatrix.needsUpdate=true; scene.add(treeTrunks);
treeCrowns.forEach((mesh,i)=>{mesh.count=crownNs[i];mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);});

// Grass and rocks as simple scattered objects.
const grassGeo = new THREE.ConeGeometry(0.12,0.65,4);
const grassMesh = new THREE.InstancedMesh(grassGeo,mat(0x78964b),650);
let grassN=0;
for(let i=0;i<650;i++){
  const x=(rand()-.5)*520,z=(rand()-.5)*520;
  if(Math.abs(x)<14 && Math.abs(z)<190) continue;
  dummy.position.set(x,terrainHeight(x,z)+0.3,z); dummy.rotation.set(0,rand()*6.28,0);
  dummy.scale.set(.6+rand(),.6+rand(),.6+rand()); dummy.updateMatrix(); grassMesh.setMatrixAt(grassN++,dummy.matrix);
}
grassMesh.count=grassN; grassMesh.instanceMatrix.needsUpdate=true; scene.add(grassMesh);
for(let i=0;i<95;i++){
  const x=(rand()-.5)*500,z=(rand()-.5)*500;
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.5+rand()*1.7,0),mat(0x77786e));
  rock.position.set(x,terrainHeight(x,z)+.35,z); rock.rotation.set(rand(),rand(),rand()); rock.scale.y=.55; scene.add(rock);
}

// Clouds: moving groups of soft spheres.
const clouds=[];
const cloudMat=new THREE.MeshStandardMaterial({color:0xf4f7f8,roughness:1});
for(let i=0;i<18;i++){
  const group=new THREE.Group();
  for(let j=0;j<5;j++){
    const puff=new THREE.Mesh(new THREE.SphereGeometry(3+rand()*3,8,6),cloudMat);
    puff.position.set((rand()-.5)*10,rand()*2,(rand()-.5)*5); group.add(puff);
  }
  group.position.set((rand()-.5)*420,48+rand()*28,(rand()-.5)*420);
  group.userData.speed=.6+rand()*.6; clouds.push(group); scene.add(group);
}

// Distant birds, represented by small flying silhouettes.
const birds=[];
for(let i=0;i<10;i++){
  const g=new THREE.Group();
  const wingMat=mat(0x26343a);
  for(const s of [-1,1]){
    const wing=new THREE.Mesh(new THREE.ConeGeometry(.12,1.2,3),wingMat);
    wing.rotation.z=s*Math.PI/2; wing.position.x=s*.35; g.add(wing);
  }
  g.position.set((rand()-.5)*180,24+rand()*22,(rand()-.5)*180);
  g.userData.phase=rand()*6.28; birds.push(g); scene.add(g);
}

// Optional human character model; fallback is intentionally simple.
const player=new THREE.Group();
const skin=mat(0x9a684b), clothes=mat(0x263c52);
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.72,5,10),clothes); body.position.y=1.3; player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.25,16,12),skin); head.position.y=2.05; player.add(head);
player.position.set(0,terrainHeight(0,3),3); scene.add(player);
let mixer=null, actions={}, activeAction=null;
const loader=new GLTFLoader();
loader.load('./assets/models/player.glb',(gltf)=>{
  scene.remove(player);
  const model=gltf.scene; model.scale.setScalar(1);
  model.position.copy(player.position);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  scene.add(model); window.realPlayerModel=model;
  if(gltf.animations.length){
    mixer=new THREE.AnimationMixer(model);
    for(const clip of gltf.animations){
      const n=clip.name.toLowerCase();
      if(n.includes('idle')) actions.idle=mixer.clipAction(clip);
      if(n.includes('walk')) actions.walk=mixer.clipAction(clip);
      if(n.includes('run')) actions.run=mixer.clipAction(clip);
    }
    activeAction=actions.idle||mixer.clipAction(gltf.animations[0]); activeAction.play();
  }
},undefined,()=>{document.getElementById('status').textContent='Add assets/models/player.glb for a detailed human character';});

// Weather particle system.
const rainCount=900, rainPositions=new Float32Array(rainCount*3);
for(let i=0;i<rainCount;i++){
  rainPositions[i*3]=(rand()-.5)*150; rainPositions[i*3+1]=rand()*65; rainPositions[i*3+2]=(rand()-.5)*150;
}
const rainGeo=new THREE.BufferGeometry(); rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xb9d9ed,size:.16,transparent:true,opacity:.8}));
rain.visible=false; scene.add(rain);
let weather='Clear', timeOfDay=10.5, weatherMode=0;

// Star field, visible at night.
const starGeo=new THREE.BufferGeometry(), starPositions=[];
for(let i=0;i<500;i++){
  const a=rand()*Math.PI*2, r=300+rand()*250;
  starPositions.push(Math.cos(a)*r,80+rand()*180,Math.sin(a)*r);
}
starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:1.2}));
stars.visible=false; scene.add(stars);

// Input
const keys={};
addEventListener('keydown',e=>{
  keys[e.key.toLowerCase()]=true;
  if(e.key.toLowerCase()==='c') thirdPerson=!thirdPerson;
  if(e.key.toLowerCase()==='t') timeOfDay=(timeOfDay+6)%24;
  if(e.key.toLowerCase()==='r'){weatherMode=(weatherMode+1)%3;weather=['Clear','Rain','Storm'][weatherMode];}
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let thirdPerson=true;
const clock=new THREE.Clock();
const envLabel=document.getElementById('environment');

function updateEnvironment(dt){
  timeOfDay=(timeOfDay+dt*.035)%24; // one full in-game day over roughly 28 minutes
  const daylight=Math.max(0,Math.sin((timeOfDay-6)/12*Math.PI));
  const night=1-daylight;
  const skyDay=new THREE.Color(0x91b9d4), skyNight=new THREE.Color(0x071323);
  const sky=skyNight.clone().lerp(skyDay,daylight);
  if(weather==='Rain') sky.lerp(new THREE.Color(0x657782),.35);
  if(weather==='Storm') sky.lerp(new THREE.Color(0x343f4b),.65);
  scene.background.copy(sky); scene.fog.color.copy(sky);
  sunLight.intensity=.12+daylight*2.5;
  sunLight.position.set(Math.cos(timeOfDay/24*Math.PI*2)*100,Math.max(8,Math.sin(timeOfDay/24*Math.PI*2)*110),40);
  hemi.intensity=.35+daylight*1.55;
  stars.visible=daylight<.12;
  rain.visible=weather!=='Clear';
  rain.material.opacity=weather==='Storm'?.95:.55;
  clouds.forEach(c=>{c.position.x+=dt*c.userData.speed*(weather==='Storm'?1.8:1);if(c.position.x>250)c.position.x=-250;});
  const p=rain.geometry.attributes.position;
  if(rain.visible){
    for(let i=0;i<rainCount;i++){
      p.array[i*3+1]-=dt*(weather==='Storm'?48:30);
      p.array[i*3]-=dt*(weather==='Storm'?8:2);
      if(p.array[i*3+1]<0){p.array[i*3+1]=55+rand()*15;p.array[i*3]=(rand()-.5)*150;p.array[i*3+2]=(rand()-.5)*150;}
    }
    p.needsUpdate=true;
  }
  birds.forEach(b=>{b.position.x+=dt*2.5;b.position.z+=Math.sin(clock.elapsedTime+b.userData.phase)*dt*1.2;if(b.position.x>120)b.position.x=-120;});
  envLabel.textContent=`${weather} · ${timeOfDay<6||timeOfDay>18?'Night':'Day'} · ${Math.floor(timeOfDay).toString().padStart(2,'0')}:00`;
}

function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  updateEnvironment(dt);
  const model=window.realPlayerModel||player;
  const moving=keys.w||keys.a||keys.s||keys.d;
  const speed=keys.shift?8:4;
  if(keys.w)model.position.z-=speed*dt;
  if(keys.s)model.position.z+=speed*dt;
  if(keys.a)model.position.x-=speed*dt;
  if(keys.d)model.position.x+=speed*dt;
  model.position.y=terrainHeight(model.position.x,model.position.z);
  if(mixer)mixer.update(dt);
  if(thirdPerson){
    const target=new THREE.Vector3(model.position.x,model.position.y+4,model.position.z+8);
    camera.position.lerp(target,.08); camera.lookAt(model.position.x,model.position.y+1.1,model.position.z);
  }else{
    camera.position.set(model.position.x,model.position.y+1.65,model.position.z);
    camera.lookAt(model.position.x,model.position.y+1.65,model.position.z-5);
  }
  document.getElementById('status').textContent=moving?'Exploring the Earth':'World ready';
  renderer.render(scene,camera);
}
document.getElementById('loading').style.display='none';
animate();

addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
