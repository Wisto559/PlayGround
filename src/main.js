import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91bdd8);
scene.fog = new THREE.Fog(0x91bdd8, 32, 78);
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.1, 120);
camera.position.set(8, 8, 18);

const renderer = new THREE.WebGLRenderer({ antialias:true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xccecff, 0x60704d, 2.1));
const sun = new THREE.DirectionalLight(0xffefd2, 2.4);
sun.position.set(-18,30,12); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;
scene.add(sun);

const blocks = new Map();
const blockGeo = new THREE.BoxGeometry(1,1,1);
const mats = {
  grass:new THREE.MeshStandardMaterial({color:0x557b3e,roughness:.9}),
  stone:new THREE.MeshStandardMaterial({color:0x7b8490,roughness:.95}),
  wood:new THREE.MeshStandardMaterial({color:0x80613e,roughness:.9}),
  crystal:new THREE.MeshStandardMaterial({color:0x55caff,emissive:0x2266aa,emissiveIntensity:.8,roughness:.25,metalness:.15}),
  moss:new THREE.MeshStandardMaterial({color:0x769c56,roughness:.9}),
  gold:new THREE.MeshStandardMaterial({color:0xd0a94e,emissive:0x553300,emissiveIntensity:.25,roughness:.6})
};
function key(x,y,z){return `${x},${y},${z}`}
function addBlock(x,y,z,type='grass',above=false){
  const k=key(x,y,z); if(blocks.has(k))return;
  let mat=mats[type];
  const mesh=new THREE.Mesh(blockGeo,mat);
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true;
  mesh.userData={x,y,z,type}; blocks.set(k,mesh);scene.add(mesh);
}

const rand=(x,z)=> Math.floor(Math.sin(x*12.9898+z*78.233)*43758.5453)%1;
for(let x=-24;x<=24;x++) for(let z=-24;z<=24;z++){
  let h=Math.floor(Math.sin(x*.23)*1.2+Math.cos(z*.19)*1.1);
  for(let y=-1;y<=h;y++) addBlock(x,y,z,y===h?'grass':'stone');
}
// Floating island path and ruins
for(let x=-8;x<=8;x++) for(let z=-8;z<=8;z++){ if(Math.abs(x)+Math.abs(z)<11 && (x*x+z*z)<75) addBlock(x,3-Math.floor(Math.abs(x+z)*.06),z,'moss'); }
for(let x=-2;x<=2;x++){addBlock(x,4,-10,'stone');addBlock(x,5,-10,x===-2||x===2?'stone':'wood');}
for(let z=-10;z<=-6;z++) addBlock(-3,4,z,'stone');
for(let z=-10;z<=-6;z++) addBlock(3,4,z,'stone');
// Trees
function tree(x,z){
  for(let y=4;y<=7;y++) addBlock(x,y,z,'wood');
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=7;dy<=9;dy++) if(Math.abs(dx)+Math.abs(dz)+Math.abs(dy-8)<4) addBlock(x+dx,dy,z+dz,'moss');
}
tree(-12,-8);tree(12,7);tree(-11,10);
// Crystals
const crystals=[];
for(const p of [[-6,4,-4],[6,4,2],[13,4,-10],[-14,4,8]]){
  const g=new THREE.ConeGeometry(.38,1.3,5); const m=new THREE.Mesh(g,mats.crystal); m.position.set(p[0],p[1]+1,p[2]); m.castShadow=true; m.userData.crystal=true; scene.add(m); crystals.push(m);
}
// Portal/altar
for(let x=-1;x<=1;x++) addBlock(x,4,8,'gold');
for(let z=7;z<=9;z++){addBlock(-2,4,z,'stone');addBlock(2,4,z,'stone')}

// Clouds
const cloudMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:.78});
for(let i=0;i<12;i++){const g=new THREE.Group();for(let j=0;j<4;j++){const c=new THREE.Mesh(new THREE.BoxGeometry(5-j*.5,1.2,3),cloudMat);c.position.set(j*3.2,Math.sin(j)*.5,0);g.add(c)}g.position.set(-45+i*9,22+(i%3)*3,-25+i*5);scene.add(g)}

const types=['grass','stone','wood','crystal','moss','gold'];
const names=['Hierba','Piedra','Madera','Cristal','Musgo','Oro'];
const colors=['#557b3e','#7b8490','#80613e','#55caff','#769c56','#d0a94e'];
let selected=0, shards=0, mana=100, locked=false, yaw=0, pitch=-.12;
const hotbar=document.querySelector('#hotbar');
types.forEach((t,i)=>{const s=document.createElement('div');s.className='slot'+(i===0?' active':'');s.innerHTML=`<span class="key">${i+1}</span><span class="cube" style="background:${colors[i]}"></span><span class="name">${names[i]}</span>`;s.onclick=()=>select(i);hotbar.appendChild(s)});
function select(i){selected=i;document.queryAll?.();document.querySelectorAll('.slot').forEach((e,j)=>e.classList.toggle('active',j===i));}
window.addEventListener('keydown',e=>{if(/^Digit[1-6]$/.test(e.code)){select(+e.code.slice(-1)-1)}if(e.code==='Escape')locked=false});

const ray=new THREE.Raycaster(); const pointer=new THREE.Vector2(0,0);
function getTarget(){ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects([...blocks.values()],false);return hits.find(h=>h.distance<8)}
function toast(text){const el=document.querySelector('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1800)}

const keys={};addEventListener('keydown',e=>keys[e.code]=true);addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('mousemove',e=>{if(!locked)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0020;pitch=Math.max(-1.45,Math.min(1.45,pitch))});
document.querySelector('#play').onclick=()=>{document.querySelector('#start').style.display='none';renderer.domElement.requestPointerLock?.()};
document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
renderer.domElement.addEventListener('contextmenu',e=>e.preventEvent?.());

renderer.domElement.addEventListener('mousedown',e=>{
  if(!locked) {renderer.domElement.requestPointerLock?.();return}
  const hit=getTarget();
  if(e.button===0 && hit){const o=hit.object.userData;blocks.delete(key(o.x,o.y,o.z));scene.remove(hit.object);toast('Bloque retirado')}
  if(e.button===2){
    if(mana<15){toast('Maná insuficiente');return}
    if(hit){const n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);const o=hit.object.userData;const p={x:o.x+Math.round(n.x),y:o.y+Math.round(n.y),z:o.z+Math.round(n.z)};addBlock(p.x,p.y,p.z,types[selected])}
    else {const dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));const p=camera.position.clone().add(dir.multiplyScalar(4));addBlock(Math.round(p.x),Math.round(p.y),Math.round(p.z),types[selected])}
    mana-=15;
  }
});

let crystalFlash=0;
function update(dt){
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const move=new THREE.Vector3();if(keys.KeyW)move.add(forward);if(keys.KeyS)move.sub(forward);if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);if(move.lengthSq())move.normalize().multiplyScalar(dt*7);
  const next=camera.position.clone().add(move);
  if(!blocks.has(key(Math.round(next.x),Math.floor(next.y-1),Math.round(next.z)))){};
  camera.position.add(move);
  camera.position.y=5.5; camera.rotation.set(pitch,yaw,0,'YXZ');
  mana=Math.min(100,mana+dt*7);document.querySelector('#manaFill').style.width=mana+'%';document.querySelector('#manaText').textContent=Math.floor(mana)+'%';
  crystals.forEach((c,i)=>{c.rotation.y+=dt*.8;c.position.y+=Math.sin(performance.now*.002+i)*dt*.08;if(c.position.distanceTo(camera.position)<2.1){scene.remove(c);const idx=crystals.indexOf(c);if(idx>=0)crystals.splice(idx,1);shards++;document.querySelector('#shards').textContent=shards;toast('Fragmento arcano +1');if(shards>=4){document.querySelector('#questText').textContent='Tu santuario está despierto. ¡Construye libremente!';document.querySelector('#level').textContent='2'}}});
}

let last=performance.now();function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;update(dt);renderer.render(scene,camera)}animate(last);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
