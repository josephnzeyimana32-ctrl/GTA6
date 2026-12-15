import * as THREE from 'three';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

const statusEl=document.querySelector('#status');
const envEl=document.querySelector('#environment');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x91b9d4);
scene.fog=new THREE.Fog(0x91b9d4,160,650);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,1200);
camera.position.set(0,5,11);
let renderer;
try {
  renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});
} catch(error) {
  throw new Error('WebGL is unavailable or disabled in this browser: '+error.message);
}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9edff,0x53634a,1.7));
const sun=new THREE.DirectionalLight(0xffe4bd,2.2);
sun.position.set(-60,90,35);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);scene.add(sun);

let seed=98765;
const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const material=(color,roughness=0.9)=>new THREE.MeshStandardMaterial({color,roughness});

function groundHeight(x,z){
 return Math.sin(x*.018)*2.3+Math.cos(z*.02)*2.1+
        Math.sin((x+z)*.012)*2.2+
        Math.max(0,1-Math.abs(x-105)/85)*Math.max(0,1-Math.abs(z+30)/220)*34+
        Math.max(0,1-Math.abs(x+145)/75)*Math.max(0,1-Math.abs(z-20)/190)*26;
}
// Terrain geometry is a horizontal plane whose vertex heights are displaced upward.
const terrainGeo=new THREE.PlaneGeometry(680,680,100,100);
const vertices=terrainGeo.attributes.position;
for(let i=0;i<vertices.count;i++){
 const x=vertices.getX(i),z=-vertices.getY(i);
 vertices.setZ(i,groundHeight(x,z));
}
terrainGeo.computeVertexNormals();
const terrain=new THREE.Mesh(terrainGeo,material(0x668052,1));
terrain.rotation.x=-Math.PI/2;terrain.receiveShadow=true;scene.add(terrain);

// Water bodies
const waterMat=new THREE.MeshStandardMaterial({color:0x287caa,roughness:.3,metalness:.08,transparent:true,opacity:.94});
const ocean=new THREE.Mesh(new THREE.PlaneGeometry(1600,1600),waterMat);
ocean.rotation.x=-Math.PI/2;ocean.position.y=-4;scene.add(ocean);
const river=new THREE.Mesh(new THREE.PlaneGeometry(12,390),new THREE.MeshStandardMaterial({color:0x3c9fc1,roughness:.25}));
river.rotation.x=-Math.PI/2;river.rotation.z=.16;river.position.set(-58,.3,-25);scene.add(river);
const lake=new THREE.Mesh(new THREE.CircleGeometry(22,32),river.material);
lake.rotation.x=-Math.PI/2;lake.position.set(60,.35,75);scene.add(lake);

// Road and sidewalks
function flatRect(w,d,color,x,y,z){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material(color,1));
 m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);return m;
}
flatRect(17,390,0x30363b,0,.18,0);
flatRect(2.4,390,0xb5b2a5,-10,.2,0);
flatRect(2.4,390,0xb5b2a5,10,.2,0);
for(let z=-185;z<195;z+=13)flatRect(.18,5,0xf1e4b6,0,.23,z);

// City buildings and windows
for(let i=0;i<28;i++){
 const side=i%2?1:-1,z=-135+i*10.1,h=12+(i*17%25),w=8+(i*5%6);
 const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,8),material([0x777e83,0x9a8e7c,0x667783,0xb2a28d][i%4],.85));
 b.position.set(side*(18+w/2),h/2+groundHeight(side*22,z),z);b.castShadow=true;b.receiveShadow=true;scene.add(b);
 const glass=material(0x9bc5d9,.3);
 for(let row=0;row<Math.floor(h/3);row++)for(let col=0;col<2;col++){
  const win=new THREE.Mesh(new THREE.BoxGeometry(1.15,1.3,.08),glass);
  win.position.set(b.position.x+(col-.5)*w*.42,b.position.y-h/2+2+row*3,z+4.05);scene.add(win);
 }
}

// Trees and grass use instancing to reduce draw calls.
const dummy=new THREE.Object3D();
const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.2,.3,2,6),material(0x61442d),180);
const crown=new THREE.InstancedMesh(new THREE.ConeGeometry(1.5,4,7),material(0x416d3e),180);
let treeCount=0;
for(let i=0;i<180;i++){
 const x=(random()-.5)*540,z=(random()-.5)*540;
 if(Math.abs(x)<27&&Math.abs(z)<195)continue;
 if(Math.abs(x+58)<13&&Math.abs(z+25)<190)continue;
 const y=groundHeight(x,z),s=.7+random()*.7;
 dummy.position.set(x,y+1,z);dummy.scale.setScalar(s);dummy.updateMatrix();trunk.setMatrixAt(treeCount,dummy.matrix);
 dummy.position.set(x,y+3.9*s,z);dummy.updateMatrix();crown.setMatrixAt(treeCount,dummy.matrix);
 treeCount++;
}
trunk.count=treeCount;crown.count=treeCount;trunk.instanceMatrix.needsUpdate=true;crown.instanceMatrix.needsUpdate=true;
scene.add(trunk,crown);
const grass=new THREE.InstancedMesh(new THREE.ConeGeometry(.1,.55,4),material(0x78964b),450);
let grassCount=0;
for(let i=0;i<450;i++){
 const x=(random()-.5)*500,z=(random()-.5)*500;
 if(Math.abs(x)<14&&Math.abs(z)<190)continue;
 dummy.position.set(x,groundHeight(x,z)+.25,z);dummy.rotation.set(0,random()*6.28,0);
 dummy.scale.setScalar(.5+random());dummy.updateMatrix();grass.setMatrixAt(grassCount++,dummy.matrix);
}
grass.count=grassCount;grass.instanceMatrix.needsUpdate=true;scene.add(grass);

// Moving clouds and small distant birds
const clouds=[];
for(let i=0;i<14;i++){
 const group=new THREE.Group();
 for(let j=0;j<4;j++){
  const puff=new THREE.Mesh(new THREE.SphereGeometry(3+random()*2,8,6),material(0xf3f6f7,1));
  puff.position.set((random()-.5)*8,random(),(random()-.5)*4);group.add(puff);
 }
 group.position.set((random()-.5)*400,48+random()*22,(random()-.5)*400);
 group.userData.speed=.5+random()*.5;clouds.push(group);scene.add(group);
}
const birds=[];
for(let i=0;i<8;i++){
 const bird=new THREE.Group();
 for(const side of [-1,1]){
  const wing=new THREE.Mesh(new THREE.ConeGeometry(.1,.9,3),material(0x26343a));
  wing.rotation.z=side*Math.PI/2;wing.position.x=side*.3;bird.add(wing);
 }
 bird.position.set((random()-.5)*160,25+random()*18,(random()-.5)*160);
 bird.userData.phase=random()*6.28;birds.push(bird);scene.add(bird);
}

// Player placeholder remains visible if no external model is installed.
const player=new THREE.Group();
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.7,5,8),material(0x263c52));
torso.position.y=1.2;player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.23,16,12),material(0x9a684b));
head.position.y=1.95;player.add(head);
player.position.set(0,groundHeight(0,3),3);scene.add(player);
let activePlayer=player,mixer=null;
const loader=new GLTFLoader();
loader.load('./assets/models/player.glb',gltf=>{
 scene.remove(player);
 activePlayer=gltf.scene;
 const box=new THREE.Box3().setFromObject(activePlayer),size=new THREE.Vector3();
 box.getSize(size);
 const scale=1.75/(size.y||1);activePlayer.scale.setScalar(scale);
 activePlayer.position.set(0,groundHeight(0,3),3);
 activePlayer.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 scene.add(activePlayer);
 if(gltf.animations?.length){mixer=new THREE.AnimationMixer(activePlayer);const idle=gltf.animations.find(a=>a.name.toLowerCase().includes('idle'))||gltf.animations[0];mixer.clipAction(idle).play();}
 statusEl.textContent='Detailed character loaded';
},undefined,()=>{statusEl.textContent='Starter character active · optional player.glb not found';});

// Rain and stars
const rainCount=500,rainArray=new Float32Array(rainCount*3);
for(let i=0;i<rainCount;i++){rainArray[i*3]=(random()-.5)*130;rainArray[i*3+1]=random()*60;rainArray[i*3+2]=(random()-.5)*130;}
const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainArray,3));
const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xb9d9ed,size:.14,transparent:true,opacity:.7}));
rain.visible=false;scene.add(rain);
const starPositions=[];
for(let i=0;i<350;i++){const a=random()*Math.PI*2,r=280+random()*180;starPositions.push(Math.cos(a)*r,90+random()*130,Math.sin(a)*r);}
const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:1}));stars.visible=false;scene.add(stars);

const keys={};let thirdPerson=true,weatherIndex=0,weather='Clear',time=10.5;
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();keys[k]=true;
 if(k==='c')thirdPerson=!thirdPerson;
 if(k==='t')time=(time+6)%24;
 if(k==='r'){weatherIndex=(weatherIndex+1)%3;weather=['Clear','Rain','Storm'][weatherIndex];}
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
const clock=new THREE.Clock();
function updateWorld(dt){
 time=(time+dt*.035)%24;
 const daylight=Math.max(0,Math.sin((time-6)/12*Math.PI));
 const sky=new THREE.Color(0x071323).lerp(new THREE.Color(0x91b9d4),daylight);
 if(weather==='Rain')sky.lerp(new THREE.Color(0x657782),.35);
 if(weather==='Storm')sky.lerp(new THREE.Color(0x343f4b),.6);
 scene.background.copy(sky);scene.fog.color.copy(sky);
 sun.intensity=.15+daylight*2.3;sun.position.set(Math.cos(time/24*Math.PI*2)*90,Math.max(8,Math.sin(time/24*Math.PI*2)*100),35);
 hemi.intensity=.35+daylight*1.4;stars.visible=daylight<.12;rain.visible=weather!=='Clear';
 clouds.forEach(c=>{c.position.x+=dt*c.userData.speed*(weather==='Storm'?1.6:1);if(c.position.x>230)c.position.x=-230;});
 const p=rain.geometry.attributes.position;
 if(rain.visible){for(let i=0;i<rainCount;i++){p.array[i*3+1]-=dt*(weather==='Storm'?40:26);if(p.array[i*3+1]<0)p.array[i*3+1]=55+random()*10;}p.needsUpdate=true;}
 birds.forEach(b=>{b.position.x+=dt*2;b.position.z+=Math.sin(clock.elapsedTime+b.userData.phase)*dt;if(b.position.x>110)b.position.x=-110;});
 envEl.textContent=`${weather} · ${time<6||time>18?'Night':'Day'} · ${String(Math.floor(time)).padStart(2,'0')}:00`;
}
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.05);
 updateWorld(dt);
 const moving=keys.w||keys.a||keys.s||keys.d;
 const speed=keys.shift?7:3.5;
 if(keys.w)activePlayer.position.z-=speed*dt;
 if(keys.s)activePlayer.position.z+=speed*dt;
 if(keys.a)activePlayer.position.x-=speed*dt;
 if(keys.d)activePlayer.position.x+=speed*dt;
 activePlayer.position.y=groundHeight(activePlayer.position.x,activePlayer.position.z);
 if(mixer)mixer.update(dt);
 if(thirdPerson){
  camera.position.lerp(new THREE.Vector3(activePlayer.position.x,activePlayer.position.y+3.5,activePlayer.position.z+7),.1);
  camera.lookAt(activePlayer.position.x,activePlayer.position.y+1.1,activePlayer.position.z);
 }else{
  camera.position.set(activePlayer.position.x,activePlayer.position.y+1.6,activePlayer.position.z);
  camera.lookAt(activePlayer.position.x,activePlayer.position.y+1.6,activePlayer.position.z-5);
 }
 statusEl.textContent=moving?'Exploring the world':'World ready';
 renderer.render(scene,camera);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
window.REALWORLD_READY=true;
statusEl.textContent='World ready';
animate();
