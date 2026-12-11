/**
 * Miami Nights — mobile-first offline open world
 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

const $ = (id) => document.getElementById(id);

const appearance = {
  skin: '#c98f69',
  hair: '#1a1512',
  shirt: '#1e3a5f',
  pants: '#252a32',
  hat: null, // color or null
  top: 'shirt', // shirt | none
  bottom: 'pants', // pants | briefs | none
};

const SKINS = ['#f0c6a0','#e0a878','#c98f69','#a66b45','#8b5a3c','#5c3a2a'];
const HAIRS = ['#1a1512','#2c1810','#4a3728','#6b4423','#c4a35a','#d4d4d8','#8b0000'];
const SHIRTS = [
  { id:'none', label:'Без верха', color:null },
  { id:'navy', label:'Синяя', color:'#1e3a5f' },
  { id:'white', label:'Белая', color:'#e8e6e1' },
  { id:'black', label:'Чёрная', color:'#1a1a1a' },
  { id:'red', label:'Красная', color:'#9b1b1b' },
  { id:'teal', label:'Бирюза', color:'#0f766e' },
  { id:'sand', label:'Песок', color:'#c4a574' },
];
const PANTS = [
  { id:'briefs', label:'Бельё', color:'#d8dce2' },
  { id:'jeans', label:'Джинсы', color:'#1e3a5f' },
  { id:'black', label:'Чёрные', color:'#1a1a1a' },
  { id:'gray', label:'Серые', color:'#4b5563' },
  { id:'olive', label:'Олива', color:'#3f6212' },
  { id:'none', label:'Без низа', color:null },
];
const HATS = [
  { id:'none', label:'Без', color:null },
  { id:'cap', label:'Кепка', color:'#1e293b' },
  { id:'red', label:'Красная', color:'#b91c1c' },
  { id:'beige', label:'Бежевая', color:'#d6c6a8' },
  { id:'black', label:'Чёрная', color:'#111' },
];

const state = {
  cash: 3200, wanted: 0, inCar: false, boost: 0, mapOpen: false, freeze: false,
  mission: 0, stage: 'boot', waypoint: null,
  player: { x: -60, y: 0, z: 30, vy: 0, rotY: 0, grounded: true },
  car: { x: -48, z: 38, rotY: Math.PI * 0.35, speed: 0 },
  dialogue: null, dlgIdx: 0, _dlgDone: null,
};

const CHAR = { alex:'АЛЕКС', viktor:'ВИКТОР', rosa:'РОЗА', danny:'ДЭННИ', radio:'РАЦИЯ' };
const MISSIONS = [
  { id:1, title:'ПЕРВЫЙ БЕРЕГ', objective:'Доедь до мотеля Palm Court', target:{x:90,z:-24}, radius:14, reward:800,
    start:[{s:CHAR.viktor,t:'Алекс. Мотель Palm Court. Приезжай.'},{s:CHAR.alex,t:'Уже еду.'}],
    end:[{s:CHAR.viktor,t:'Есть работа: пакет на Южный пляж. Без вопросов.'}] },
  { id:2, title:'ПАКЕТ', objective:'Доставь пакет на пирс', target:{x:40,z:165}, radius:14, reward:2800,
    start:[{s:CHAR.viktor,t:'Дэнни у пирса. Не открывай пакет.'}],
    end:[{s:CHAR.danny,t:'Волков? Держи ухо востро — копы рядом.'}] },
  { id:3, title:'ГОРЯЧИЙ СЛЕД', objective:'Гараж Розы', target:{x:-120,z:-90}, radius:16, reward:4500, wanted:3,
    start:[{s:CHAR.radio,t:'Красный седан, район пляжа. Преследовать.'},{s:CHAR.rosa,t:'Гараж на севере. Езжай.'}],
    end:[{s:CHAR.rosa,t:'Будь осторожен с Дэнни. И с дядей.'}] },
  { id:4, title:'ДОЛГ', objective:'Порт, склад C', target:{x:150,z:80}, radius:14, reward:9000,
    start:[{s:CHAR.viktor,t:'Порт. Склад C. Приезжай один.'}],
    end:[{s:CHAR.viktor,t:'Дэнни хочет тебя напрямую. Выбирай сторону.'}] },
  { id:5, title:'ПОСЛЕДНИЙ СВЕТ', objective:'Пирс или мотель — твой выбор', target:{x:40,z:165}, radius:14, reward:16000,
    start:[{s:CHAR.danny,t:'Пирс. Или с нами — или песок.'},{s:CHAR.viktor,t:'Мотель. Приедешь — вытащу.'}],
    end:[{s:CHAR.alex,t:'Я сделал выбор.'},{s:null,t:'— КОНЕЦ ГЛАВЫ 1 —'}] },
];

let scene, camera, renderer, clock;
let playerRoot, carRoot, leftLeg, rightLeg, leftArm, rightArm;
let police=[], traffic=[], colliders=[];
let missionMarker, waypointMarker;
let models={ sedan:null, sports:null, suv:null };
const keys={};
const touch={ jx:0, jy:0, gas:false, brake:false, joy:false };
const WORLD=400;
const loader=new GLTFLoader();
let camYaw=0, camPitch=0.2;

function setLoad(p,msg){ const f=$('load-fill'), t=$('load-text'); if(f)f.style.width=Math.round(p*100)+'%'; if(t&&msg)t.textContent=msg; }

function setupCreator(){
  const skinRow=$('opt-skin');
  SKINS.forEach((c,i)=>{
    const b=document.createElement('button'); b.className='swatch'+(i===2?' on':''); b.style.background=c;
    b.onclick=()=>{ appearance.skin=c; skinRow.querySelectorAll('.swatch').forEach(x=>x.classList.remove('on')); b.classList.add('on'); refreshPV(); };
    skinRow.appendChild(b);
  });
  const hairRow=$('opt-hair');
  HAIRS.forEach((c,i)=>{
    const b=document.createElement('button'); b.className='swatch'+(i===0?' on':''); b.style.background=c;
    b.onclick=()=>{ appearance.hair=c; hairRow.querySelectorAll('.swatch').forEach(x=>x.classList.remove('on')); b.classList.add('on'); refreshPV(); };
    hairRow.appendChild(b);
  });
  const shirtRow=$('opt-shirt');
  SHIRTS.forEach((s,i)=>{
    const b=document.createElement('button'); b.className='chip'+(i===1?' on':''); b.textContent=s.label;
    b.onclick=()=>{ appearance.top=s.id==='none'?'none':'shirt'; appearance.shirt=s.color||appearance.skin; shirtRow.querySelectorAll('.chip').forEach(x=>x.classList.remove('on')); b.classList.add('on'); refreshPV(); };
    shirtRow.appendChild(b);
  });
  const pantsRow=$('opt-pants');
  PANTS.forEach((s,i)=>{
    const b=document.createElement('button'); b.className='chip'+(i===1?' on':''); b.textContent=s.label;
    b.onclick=()=>{
      if(s.id==='briefs'){ appearance.bottom='briefs'; }
      else if(s.id==='none'){ appearance.bottom='none'; }
      else { appearance.bottom='pants'; appearance.pants=s.color; }
      pantsRow.querySelectorAll('.chip').forEach(x=>x.classList.remove('on')); b.classList.add('on'); refreshPV();
    };
    pantsRow.appendChild(b);
  });
  const hatRow=$('opt-hat');
  HATS.forEach((s,i)=>{
    const b=document.createElement('button'); b.className='chip'+(i===0?' on':''); b.textContent=s.label;
    b.onclick=()=>{ appearance.hat=s.color; hatRow.querySelectorAll('.chip').forEach(x=>x.classList.remove('on')); b.classList.add('on'); refreshPV(); };
    hatRow.appendChild(b);
  });
  refreshPV();
  $('btn-enter').onclick=()=>{
    $('creator').style.display='none';
    startGame();
  };
}

function refreshPV(){
  const root=$('pv');
  root.style.setProperty('--skin', appearance.skin);
  root.style.setProperty('--hair', appearance.hair);
  root.style.setProperty('--shirt', appearance.top==='none'?appearance.skin:appearance.shirt);
  root.style.setProperty('--pants', appearance.bottom==='pants'?appearance.pants:appearance.skin);
  if(appearance.hat){ root.style.setProperty('--hat', appearance.hat); $('pv-hat').classList.add('show'); }
  else $('pv-hat').classList.remove('show');
  $('pv-body').classList.toggle('nude', appearance.top==='none');
  $('pv-pants').classList.toggle('nude', appearance.bottom!=='pants');
  $('pv-briefs').classList.toggle('show', appearance.bottom==='briefs');
}

const tex = {}; // shared textures
async function loadModels(){
  setLoad(0.05,'Текстуры…');
  const TL = new THREE.TextureLoader();
  const texFiles = [
    ['asphalt','asphalt.png'],['sidewalk','sidewalk.png'],['sand','sand.png'],
    ['water','water.png'],['grass','grass.png'],['brick','brick.png'],['roof','roof.png'],
    ['facade0','facade_0.png'],['facade1','facade_1.png'],['facade2','facade_2.png'],
    ['facade3','facade_3.png'],['facade4','facade_4.png'],['facade5','facade_5.png'],
    ['facade6','facade_6.png'],['facade7','facade_7.png'],
  ];
  for(let i=0;i<texFiles.length;i++){
    const [k,f]=texFiles[i];
    try{
      const t=await TL.loadAsync('assets/textures/'+f);
      t.colorSpace=THREE.SRGBColorSpace;
      t.wrapS=t.wrapT=THREE.RepeatWrapping;
      tex[k]=t;
    }catch(e){ console.warn('tex',k,e); }
    setLoad(0.05+0.35*(i+1)/texFiles.length,'Текстура '+k);
  }
  setLoad(0.45,'Машины GLB…');
  const carList=[
    ['sedan','sedan.glb'],['sports','sports.glb'],['suv','suv.glb'],
    ['hatch','hatchback-01.glb'],['race','race-car-01.glb'],['taxi','taxi-01.glb'],
  ];
  for(let i=0;i<carList.length;i++){
    const [k,f]=carList[i];
    try{
      const g=await loader.loadAsync('assets/models/'+f);
      models[k]=g.scene;
      models[k].traverse(c=>{ if(c.isMesh){ c.castShadow=true; c.receiveShadow=true; }});
    }catch(e){ console.warn(k,e); }
    setLoad(0.45+0.5*(i+1)/carList.length,'Машина '+k);
  }
  setLoad(1,'Готово');
}

function addCol(x,z,hw,hd){ colliders.push({minX:x-hw,maxX:x+hw,minZ:z-hd,maxZ:z+hd}); }
function hit(nx,nz,r=1.2){
  if(Math.abs(nx)>WORLD||Math.abs(nz)>WORLD)return true;
  for(const c of colliders) if(nx+r>c.minX&&nx-r<c.maxX&&nz+r>c.minZ&&nz-r<c.maxZ)return true;
  return false;
}

function makeWin(seed){
  const c=document.createElement('canvas'); c.width=256; c.height=512;
  const x=c.getContext('2d');
  x.fillStyle=['#d4c4a8','#c9b8a0','#e8dcc8','#b8c4c8'][seed%4]; x.fillRect(0,0,256,512);
  for(let yy=18;yy<500;yy+=46) for(let xx=10;xx<246;xx+=38){
    x.fillStyle=Math.random()>0.3?'#6eb4d0':'#243040'; x.fillRect(xx,yy,26,30);
  }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
function makeNeon(label,col){
  const c=document.createElement('canvas'); c.width=512; c.height=128;
  const x=c.getContext('2d');
  x.fillStyle='#0a0e14'; x.fillRect(0,0,512,128);
  x.strokeStyle=col; x.lineWidth=3; x.strokeRect(6,6,500,116);
  x.fillStyle=col; x.font='bold 32px Arial'; x.textAlign='center'; x.textBaseline='middle';
  x.shadowColor=col; x.shadowBlur=12; x.fillText(label,256,64,470);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}

function buildWorld(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x5eb0d8);
  scene.fog=new THREE.FogExp2(0x87ceeb,0.0013);
  camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,0.35,700);
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  $('canvas-host').appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffe8c8,0x3d5a6c,0.95));
  const sun=new THREE.DirectionalLight(0xfff0d0,1.85);
  sun.position.set(110,200,90); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=sun.shadow.camera.bottom=-220;
  sun.shadow.camera.right=sun.shadow.camera.top=220;
  scene.add(sun);

  const grassMap=(tex.grass||null); if(grassMap){grassMap.repeat.set(40,40);}
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),new THREE.MeshStandardMaterial({map:grassMap,color:grassMap?0xffffff:0x3a5a3a,roughness:0.95}));
  ground.rotation.x=-Math.PI/2; ground.position.y=-0.05; ground.receiveShadow=true; scene.add(ground);
  const sandMap=tex.sand; if(sandMap)sandMap.repeat.set(20,4);
  const sand=new THREE.Mesh(new THREE.PlaneGeometry(1000,120),new THREE.MeshStandardMaterial({map:sandMap,color:sandMap?0xffffff:0xf5e6c8,roughness:0.9}));
  sand.rotation.x=-Math.PI/2; sand.position.set(0,0,180); scene.add(sand);
  const waterMap=tex.water; if(waterMap)waterMap.repeat.set(8,3);
  const ocean=new THREE.Mesh(new THREE.PlaneGeometry(1100,220),new THREE.MeshStandardMaterial({map:waterMap,color:waterMap?0xffffff:0x1a8fbf,roughness:0.35,metalness:0.1}));
  ocean.rotation.x=-Math.PI/2; ocean.position.set(0,-0.02,280); scene.add(ocean);

  const asp=tex.asphalt; if(asp)asp.repeat.set(20,1);
  const roadM=new THREE.MeshStandardMaterial({map:asp,color:asp?0xffffff:0x2a2e35,roughness:0.92});
  const lineM=new THREE.MeshBasicMaterial({color:0xf0e6a0});
  for(let p=-360;p<=360;p+=80){
    const ew=new THREE.Mesh(new THREE.PlaneGeometry(900,16),roadM);
    ew.rotation.x=-Math.PI/2; ew.position.set(0,0.02,p); scene.add(ew);
    const ns=new THREE.Mesh(new THREE.PlaneGeometry(16,900),roadM);
    ns.rotation.x=-Math.PI/2; ns.position.set(p,0.02,0); scene.add(ns);
    const s1=new THREE.Mesh(new THREE.PlaneGeometry(900,0.28),lineM);
    s1.rotation.x=-Math.PI/2; s1.position.set(0,0.03,p); scene.add(s1);
    const s2=new THREE.Mesh(new THREE.PlaneGeometry(0.28,900),lineM);
    s2.rotation.x=-Math.PI/2; s2.position.set(p,0.03,0); scene.add(s2);
  }

  // Many buildings + shops (off road centers)
  const places=[
    [-40,-40,48,'FLAMINGO',0xe8b4b8], [40,-40,56,'OCEAN',0xa8d5e5], [-40,40,36,'SUNSET',0xf5d0a9],
    [40,40,50,'NEON',0xc5b4e3], [-120,-40,28,'CORAL',0xb8e0d2], [90,-24,16,'PALM COURT',0xf0d9b5],
    [-120,-90,14,'ROSA',0x4a5568], [40,165,10,'PIER BAR',0xb45309], [150,80,20,'HARBOR',0x2c7a7b],
    [-200,-200,22,'CUBANO',0xc45c26], [-80,-200,18,'VINYL',0x5b4b8a], [80,-200,24,'GYM',0x2d6a6a],
    [200,-80,20,'OWL',0x1a3a5c], [-200,80,18,'BAR',0x9f1239], [200,80,26,'HOTEL',0x566579],
    [-200,200,16,'GYM 2',0x4b5563], [0,-280,30,'TOWER',0x334155], [280,0,34,'TOWER 2',0x475569],
    [-280,0,28,'BLOCK',0x64748b], [120,200,18,'BEACH CLUB',0x0e7490], [-40,200,14,'RENTAL',0xd97706],
    // denser mid blocks (GTA3-style filled city)
    [-160,-120,20,'SHOP A',0x8b5a2b], [-80,-120,18,'SHOP B',0x4a5568], [0,-120,22,'SHOP C',0x2d6a6a],
    [80,-120,16,'CAFE',0xb45309], [160,-120,24,'CLUB',0x5b4b8a], [240,-40,20,'MOTEL 2',0xc4a574],
    [-240,-40,18,'DINER',0x9f1239], [-160,40,20,'PAWN',0x334155], [-80,120,16,'LAUND',0x0e7490],
    [0,120,22,'PIZZA',0xb91c1c], [80,120,18,'BANK',0x1e3a5f], [160,120,26,'MALL',0x475569],
    [240,120,20,'DEALER',0x3f6212], [-240,120,18,'CHOP',0x1a1a1a], [-160,200,14,'DOCKS',0x2c7a7b],
    [200,-200,28,'HIGHRISE',0x334155], [-240,-200,18,'WAREHOUSE',0x64748b], [0,40,12,'KIOSK',0xd97706],
  ];
  places.forEach((p,i)=>{
    let [x,z,h,name,col]=p;
    const snap=v=>Math.round(v/80)*80;
    if(Math.abs(x-snap(x))<18) x+=(x>=0?26:-26);
    if(Math.abs(z-snap(z))<18) z+=(z>=0?26:-26);
    const w=20+(i%4)*3, d=18+(i%3)*2;
    const fkey='facade'+(i%8);
    const fmap=tex[fkey]||tex.facade0;
    const mat=new THREE.MeshStandardMaterial({map:fmap||makeWin(i),color:fmap?0xffffff:0xcccccc,roughness:0.82});
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    mesh.position.set(x,h/2,z); mesh.castShadow=true; mesh.receiveShadow=true; scene.add(mesh);
    addCol(x,z,w/2+1.2,d/2+1.2);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(w+1.2,0.6,d+1.2),new THREE.MeshStandardMaterial({map:tex.roof||null,color:tex.roof?0xffffff:0x1e293b,roughness:0.85}));
    roof.position.set(x,h+0.3,z); scene.add(roof);
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w*0.9,16),2.4),new THREE.MeshBasicMaterial({map:makeNeon(name,'#ff6b9d'),transparent:true}));
    sign.position.set(x,h*0.45,z+d/2+0.1); scene.add(sign);
  });

  const pier=new THREE.Mesh(new THREE.BoxGeometry(18,0.6,70),new THREE.MeshStandardMaterial({color:0x8b6914,roughness:0.8}));
  pier.position.set(40,0.3,200); pier.castShadow=true; scene.add(pier); addCol(40,200,9,35);

  const tm=new THREE.MeshStandardMaterial({color:0x6b4423,roughness:0.85});
  const lm=new THREE.MeshStandardMaterial({color:0x2d8a4e,roughness:0.75});
  for(let i=-160;i<=160;i+=36){ addPalm(i,160,tm,lm); addPalm(-160,i,tm,lm); }

  const geo=new THREE.CylinderGeometry(3,3,14,16,1,true);
  missionMarker=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xfbbf24,transparent:true,opacity:0.45,side:THREE.DoubleSide}));
  missionMarker.position.set(90,8,-24); scene.add(missionMarker);
  waypointMarker=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xa855f7,transparent:true,opacity:0.45,side:THREE.DoubleSide}));
  waypointMarker.visible=false; scene.add(waypointMarker);

  buildPlayer();
  carRoot=placeCar(models.sedan||models.taxi||models.sports, state.car.x, state.car.z, state.car.rotY);
  spawnTraffic();
  clock=new THREE.Clock();
  window.addEventListener('resize',()=>{ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); });
}

function addPalm(x,z,tm,lm){
  const g=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.48,11,8),tm);
  trunk.position.y=5.5; trunk.castShadow=true; g.add(trunk);
  for(let i=0;i<6;i++){
    const f=new THREE.Mesh(new THREE.ConeGeometry(2.5-i*0.2,1.4,7),lm);
    f.position.y=10.4+i*0.28; f.rotation.y=i*0.65; f.rotation.x=0.2; f.castShadow=true; g.add(f);
  }
  g.position.set(x,0,z); scene.add(g);
}

function buildPlayer(){
  playerRoot=new THREE.Group();
  const skin=new THREE.MeshStandardMaterial({color:appearance.skin,roughness:0.72});
  const hairM=new THREE.MeshStandardMaterial({color:appearance.hair,roughness:0.95});
  const shirtM=new THREE.MeshStandardMaterial({color:appearance.top==='none'?appearance.skin:appearance.shirt,roughness:0.86});
  const pantsM=new THREE.MeshStandardMaterial({color:appearance.bottom==='pants'?appearance.pants:appearance.skin,roughness:0.9});
  const shoeM=new THREE.MeshStandardMaterial({color:0x111214,roughness:0.7});
  const cap=(r,len,mat,pos,sc=[1,1,1])=>{
    const g=new THREE.Group();
    const sh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,12),mat);
    const t=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),mat);
    const b=t.clone(); t.position.y=len/2; b.position.y=-len/2;
    [sh,t,b].forEach(p=>{p.castShadow=true;g.add(p)});
    g.position.set(...pos); g.scale.set(...sc); playerRoot.add(g); return g;
  };
  // torso layer
  cap(0.4,0.78,shirtM,[0,1.52,0],[1.05,0.95,0.75]);
  const chest=new THREE.Mesh(new THREE.SphereGeometry(0.36,14,12),shirtM);
  chest.scale.set(1.1,0.5,0.8); chest.position.set(0,1.82,0); chest.castShadow=true; playerRoot.add(chest);
  cap(0.13,0.2,skin,[0,2.05,0]);
  // head
  const hg=new THREE.Group();
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.34,22,18),skin);
  head.scale.set(0.9,1.12,0.92); head.castShadow=true; hg.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(0.36,16,12),hairM);
  hair.scale.set(1.05,0.5,1); hair.position.set(0,0.26,-0.02); hg.add(hair);
  [-1,1].forEach(s=>{
    const ear=new THREE.Mesh(new THREE.SphereGeometry(0.08,10,8),skin); ear.scale.set(0.7,1.1,0.5); ear.position.set(s*0.32,0.02,0); hg.add(ear);
    const ew=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,6),new THREE.MeshStandardMaterial({color:0xf8fafc})); ew.position.set(s*0.11,0.05,0.3); hg.add(ew);
    const pu=new THREE.Mesh(new THREE.SphereGeometry(0.025,6,6),new THREE.MeshBasicMaterial({color:0x1a1208})); pu.position.set(s*0.11,0.05,0.34); hg.add(pu);
  });
  const nose=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,6),skin); nose.position.set(0,-0.02,0.35); hg.add(nose);
  hg.position.set(0,2.38,0); playerRoot.add(hg);
  // hat layer
  if(appearance.hat){
    const hat=new THREE.Mesh(new THREE.CylinderGeometry(0.38,0.4,0.18,16),new THREE.MeshStandardMaterial({color:appearance.hat,roughness:0.8}));
    hat.position.set(0,2.72,0); hat.castShadow=true; playerRoot.add(hat);
    const brim=new THREE.Mesh(new THREE.CylinderGeometry(0.48,0.48,0.04,16),new THREE.MeshStandardMaterial({color:appearance.hat,roughness:0.8}));
    brim.position.set(0,2.64,0.05); playerRoot.add(brim);
  }
  leftLeg=cap(0.17,0.65,pantsM,[-0.2,0.55,0]); rightLeg=cap(0.17,0.65,pantsM,[0.2,0.55,0]);
  if(appearance.bottom==='briefs'){
    const briefs=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.26,0.42),new THREE.MeshStandardMaterial({color:0xd8dce2,roughness:0.95}));
    briefs.position.set(0,0.98,0); playerRoot.add(briefs);
  }
  leftArm=cap(0.11,0.55,skin,[-0.55,1.45,0]); rightArm=cap(0.11,0.55,skin,[0.55,1.45,0]);
  const ls=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.12,0.44),shoeM); ls.position.set(-0.2,0.07,0.06); playerRoot.add(ls);
  const rs=ls.clone(); rs.position.x=0.2; playerRoot.add(rs);
  playerRoot.position.set(state.player.x,0,state.player.z); scene.add(playerRoot);
}

function placeCar(src,x,z,rotY){
  const root=new THREE.Group();
  if(src){
    const m=src.clone();
    const box=new THREE.Box3().setFromObject(m);
    const size=new THREE.Vector3(); box.getSize(size);
    const scale=4.6/Math.max(size.z,size.x,0.01);
    m.scale.setScalar(scale); m.position.y=-box.min.y*scale; root.add(m);
  } else {
    const body=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.7,4.4),new THREE.MeshStandardMaterial({color:0xc41e3a,metalness:0.5,roughness:0.3}));
    body.position.y=0.7; body.castShadow=true; root.add(body);
  }
  root.position.set(x,0,z); root.rotation.y=rotY; scene.add(root); return root;
}

function spawnTraffic(){
  const kinds=[models.sports,models.suv,models.sedan,models.hatch,models.taxi,models.race].filter(Boolean);
  if(!kinds.length) kinds.push(null);
  const rows=[-120,-40,40,120,200];
  rows.forEach((z,i)=>{
    for(let j=0;j<2;j++){
      const x=-140+i*50+j*90;
      const m=placeCar(kinds[(i+j)%kinds.length], x, z+4+(j%2)*6, Math.PI/2);
      traffic.push({mesh:m,x,z:z+4,dir:j%2?1:-1,speed:11+((i+j)%4)*2});
    }
  });
}
function spawnPolice(){
  clearPolice();
  const ref=state.inCar?state.car:state.player;
  [{dx:48,dz:28},{dx:-42,dz:38},{dx:28,dz:-48}].forEach(o=>{
    const px=Math.max(-170,Math.min(170,ref.x+o.dx));
    const pz=Math.max(-170,Math.min(170,ref.z+o.dz));
    const m=placeCar(models.suv||models.sedan,px,pz,0);
    m.traverse(c=>{ if(c.isMesh&&c.material){ c.material=c.material.clone(); if(c.material.color)c.material.color.multiplyScalar(0.35);} });
    police.push({mesh:m,x:px,z:pz,rotY:0});
  });
}
function clearPolice(){ police.forEach(p=>scene.remove(p.mesh)); police=[]; }

function showDialogue(lines,onDone){
  if(!lines?.length){ onDone?.(); return; }
  state.dialogue=lines; state.dlgIdx=0; state.freeze=true; state._dlgDone=onDone;
  $('dialogue').style.display='flex'; renderDlg();
}
function renderDlg(){ const line=state.dialogue[state.dlgIdx]; $('dlg-name').textContent=line.s||'—'; $('dlg-text').textContent=line.t; }
function advanceDlg(){
  if(!state.dialogue)return;
  state.dlgIdx++;
  if(state.dlgIdx>=state.dialogue.length){
    $('dialogue').style.display='none'; state.dialogue=null; state.freeze=false;
    const cb=state._dlgDone; state._dlgDone=null; cb?.();
  } else renderDlg();
}
function flashBanner(sub,title){ $('banner-sub').textContent=sub; $('banner-title').textContent=title; $('banner').style.display='block'; setTimeout(()=>$('banner').style.display='none',3000); }
function setCash(){ $('cash').textContent='$'+state.cash.toLocaleString('en-US'); }
function setWanted(){ $('wanted').innerHTML=[0,1,2,3,4].map(i=>`<span class="${i<state.wanted?'text-amber':'text-dim'}">★</span>`).join(''); }
function setSubtitle(t){ $('subtitle').textContent=t; }

function startMission(i){
  state.mission=i; state.stage='active';
  const m=MISSIONS[i];
  $('mission-title').textContent=`M${m.id}: ${m.title}`;
  if(m.wanted){ state.wanted=m.wanted; setWanted(); spawnPolice(); }
  else { state.wanted=0; setWanted(); clearPolice(); }
  flashBanner('МИССИЯ '+m.id, m.title);
  showDialogue(m.start,()=>{ setSubtitle(m.objective); if(missionMarker){ missionMarker.position.set(m.target.x,8,m.target.z); missionMarker.visible=true; }});
}
function completeMission(){
  const m=MISSIONS[state.mission];
  state.cash+=m.reward; setCash();
  showDialogue(m.end,()=>{
    if(state.mission+1<MISSIONS.length) setTimeout(()=>startMission(state.mission+1),500);
    else {
      state.stage='done'; state.wanted=0; setWanted(); clearPolice();
      if(missionMarker) missionMarker.visible=false;
      $('mission-title').textContent='СВОБОДНЫЙ РЕЖИМ';
      setSubtitle('Глава 1 завершена. Катайся по Майами.');
    }
  });
}

function tryCar(){
  if(state.freeze)return;
  const d=Math.hypot(state.player.x-state.car.x,state.player.z-state.car.z);
  if(!state.inCar&&d<7){ state.inCar=true; playerRoot.visible=false; return; }
  if(state.inCar){
    state.inCar=false;
    state.player.x=state.car.x+Math.cos(state.car.rotY)*-3;
    state.player.z=state.car.z-Math.sin(state.car.rotY)*-3;
    state.player.rotY=state.car.rotY; playerRoot.visible=true;
  }
}

function setupInput(){
  window.addEventListener('keydown',e=>{
    keys[e.code]=true;
    if(e.code==='Space'&&state.dialogue){ e.preventDefault(); advanceDlg(); return; }
    if(e.code==='KeyM'||(e.code==='Escape'&&state.mapOpen)) toggleMap();
    if(!state.freeze&&!state.mapOpen){ if(e.code==='KeyE'||e.code==='KeyF') tryCar(); if(e.code==='ShiftLeft') state.boost=3.2; }
  });
  window.addEventListener('keyup',e=>keys[e.code]=false);
  $('dialogue').addEventListener('click',advanceDlg);

  // touch look on canvas
  let lookId=null, lx=0, ly=0;
  const host=$('canvas-host');
  host.addEventListener('touchstart',e=>{
    if(lookId!=null)return;
    const t=e.changedTouches[0];
    // ignore if on joystick/buttons zone roughly
    if(t.clientX<130&&t.clientY>innerHeight-140)return;
    if(t.clientX>innerWidth-130&&t.clientY>innerHeight-160)return;
    lookId=t.identifier; lx=t.clientX; ly=t.clientY;
  },{passive:true});
  host.addEventListener('touchmove',e=>{
    for(const t of e.changedTouches){
      if(t.identifier===lookId){
        camYaw-=(t.clientX-lx)*0.006;
        camPitch=Math.max(-0.3,Math.min(1.0,camPitch+(t.clientY-ly)*0.004));
        lx=t.clientX; ly=t.clientY;
      }
    }
  },{passive:true});
  host.addEventListener('touchend',e=>{ for(const t of e.changedTouches) if(t.identifier===lookId) lookId=null; });

  const joy=$('joy'), thumb=$('joy-thumb'), JR=40;
  const joyFrom=(cx,cy)=>{
    const r=joy.getBoundingClientRect();
    let dx=cx-(r.left+r.width/2), dy=cy-(r.top+r.height/2);
    const d=Math.hypot(dx,dy); if(d>JR){ dx*=JR/d; dy*=JR/d; }
    thumb.style.transform=`translate(${dx}px,${dy}px)`;
    touch.jx=dx/JR; touch.jy=dy/JR;
  };
  const joyReset=()=>{ touch.joy=false; touch.jx=0; touch.jy=0; thumb.style.transform='translate(0,0)'; };
  joy.addEventListener('touchstart',e=>{ e.preventDefault(); touch.joy=true; joyFrom(e.changedTouches[0].clientX,e.changedTouches[0].clientY); },{passive:false});
  joy.addEventListener('touchmove',e=>{ e.preventDefault(); if(touch.joy) joyFrom(e.changedTouches[0].clientX,e.changedTouches[0].clientY); },{passive:false});
  joy.addEventListener('touchend',joyReset);
  joy.addEventListener('touchcancel',joyReset);

  const hold=(id,down,up)=>{
    const el=$(id);
    el.addEventListener('touchstart',e=>{ e.preventDefault(); el.classList.add('on'); down(); },{passive:false});
    el.addEventListener('touchend',()=>{ el.classList.remove('on'); up?.(); });
  };
  hold('t-car',()=>tryCar());
  hold('t-boost',()=>{ state.boost=3.2; });
  hold('t-gas',()=>{ touch.gas=true; },()=>{ touch.gas=false; });
  hold('t-brake',()=>{
    touch.brake=true;
    if(!state.inCar&&state.player.grounded){ state.player.vy=10; state.player.grounded=false; }
  },()=>{ touch.brake=false; });
}

function loop(){
  requestAnimationFrame(loop);
  const dt=Math.min(0.05,clock.getDelta());
  if(state.mapOpen||state.freeze){ renderer.render(scene,camera); return; }

  const boost=state.boost>0?1.45:1;
  if(state.boost>0) state.boost=Math.max(0,state.boost-dt);

  let fwd=0, turn=0;
  if(keys.KeyW||keys.ArrowUp)fwd+=1;
  if(keys.KeyS||keys.ArrowDown)fwd-=1;
  if(keys.KeyA||keys.ArrowLeft)turn+=1;
  if(keys.KeyD||keys.ArrowRight)turn-=1;
  if(Math.abs(touch.jy)>0.12)fwd-=touch.jy;
  if(Math.abs(touch.jx)>0.12)turn-=touch.jx;

  const target=state.inCar?state.car:state.player;

  if(!state.inCar){
    const sprint=keys.ShiftLeft||touch.gas||Math.hypot(touch.jx,touch.jy)>0.85;
    const spd=(sprint?17:11)*boost;
    state.player.rotY+=turn*2.6*dt;
    // also turn with camera drag influence
    const f=Math.max(-1,Math.min(1,fwd));
    const moveYaw=state.player.rotY;
    const vx=Math.sin(moveYaw)*f*spd;
    const vz=Math.cos(moveYaw)*f*spd;
    const nx=state.player.x+vx*dt, nz=state.player.z+vz*dt;
    if(!hit(nx,state.player.z,0.9))state.player.x=nx;
    if(!hit(state.player.x,nz,0.9))state.player.z=nz;
    if(keys.Space&&state.player.grounded&&!state.dialogue){ state.player.vy=10; state.player.grounded=false; }
    state.player.vy-=26*dt; state.player.y+=state.player.vy*dt;
    if(state.player.y<=0){ state.player.y=0; state.player.vy=0; state.player.grounded=true; }
    playerRoot.position.set(state.player.x,state.player.y,state.player.z);
    playerRoot.rotation.y=state.player.rotY;
    if(Math.abs(f)>0.1){
      const sw=Math.sin(performance.now()*0.012)*0.55;
      if(leftLeg){ leftLeg.rotation.x=sw; rightLeg.rotation.x=-sw; leftArm.rotation.x=-sw*0.6; rightArm.rotation.x=sw*0.6; }
    } else if(leftLeg){ leftLeg.rotation.x=rightLeg.rotation.x=leftArm.rotation.x=rightArm.rotation.x=0; }
    const dCar=Math.hypot(state.player.x-state.car.x,state.player.z-state.car.z);
    const pr=$('prompt');
    if(dCar<7){ pr.textContent='CAR — сесть'; pr.style.display='block'; } else pr.style.display='none';
  } else {
    $('prompt').style.display='none';
    let thr=fwd; if(touch.gas)thr=1; if(touch.brake||keys.Space)thr=-1;
    thr=Math.max(-1,Math.min(1,thr));
    const maxS=48*boost;
    state.car.speed+=(thr>=0?thr*34*boost:thr*28)*dt;
    state.car.speed*=Math.pow(0.28,dt);
    state.car.speed=Math.max(-16,Math.min(maxS,state.car.speed));
    if(Math.abs(state.car.speed)>0.7) state.car.rotY+=turn*2.15*(state.car.speed>=0?1:-1)*dt;
    const nx=state.car.x+Math.sin(state.car.rotY)*state.car.speed*dt;
    const nz=state.car.z+Math.cos(state.car.rotY)*state.car.speed*dt;
    if(!hit(nx,state.car.z,2.1))state.car.x=nx; else state.car.speed*=-0.3;
    if(!hit(state.car.x,nz,2.1))state.car.z=nz; else state.car.speed*=-0.3;
    state.player.x=state.car.x; state.player.z=state.car.z; state.player.rotY=state.car.rotY;
    carRoot.position.set(state.car.x,0,state.car.z); carRoot.rotation.y=state.car.rotY;
  }

  const camD=state.inCar?11:7.2;
  const camH=(state.inCar?4.6:3.5)+camPitch*2;
  const yaw=target.rotY+camYaw;
  const cx=target.x-Math.sin(yaw)*camD, cz=target.z-Math.cos(yaw)*camD;
  camera.position.x+=(cx-camera.position.x)*8*dt;
  camera.position.z+=(cz-camera.position.z)*8*dt;
  camera.position.y+=(camH-camera.position.y)*8*dt;
  camera.lookAt(target.x,1.5,target.z);

  traffic.forEach(t=>{
    t.x+=t.dir*t.speed*dt;
    if(t.x>170){t.dir=-1;t.mesh.rotation.y=-Math.PI/2;}
    if(t.x<-170){t.dir=1;t.mesh.rotation.y=Math.PI/2;}
    t.mesh.position.x=t.x;
  });

  police.forEach(pc=>{
    const dx=target.x-pc.x, dz=target.z-pc.z, dist=Math.hypot(dx,dz);
    const ang=Math.atan2(dx,dz);
    let dy=ang-pc.rotY; while(dy>Math.PI)dy-=Math.PI*2; while(dy<-Math.PI)dy+=Math.PI*2;
    pc.rotY+=Math.max(-2.4,Math.min(2.4,dy))*dt*3;
    const minD=state.inCar?6.5:4;
    let sp=24; if(dist<minD+4)sp=9; if(dist<minD)sp=-5;
    const nx=pc.x+Math.sin(pc.rotY)*sp*dt, nz=pc.z+Math.cos(pc.rotY)*sp*dt;
    let blocked=hit(nx,nz,2);
    if(!blocked&&Math.hypot(nx-target.x,nz-target.z)<minD)blocked=true;
    if(!blocked){pc.x=nx;pc.z=nz;}
    pc.mesh.position.set(pc.x,0,pc.z); pc.mesh.rotation.y=pc.rotY;
  });

  if(state.stage==='active'){
    const m=MISSIONS[state.mission];
    if(missionMarker) missionMarker.rotation.y+=1.2*dt;
    if(Math.hypot(target.x-m.target.x,target.z-m.target.z)<m.radius) completeMission();
  }
  if(state.waypoint&&Math.hypot(target.x-state.waypoint.x,target.z-state.waypoint.z)<10){
    state.waypoint=null; waypointMarker.visible=false;
  }

  renderer.render(scene,camera);
  drawMini();
}

function drawMini(){
  const c=$('minimap-c'); if(!c)return;
  const ctx=c.getContext('2d'), w=c.width, h=c.height;
  const t=state.inCar?state.car:state.player, sc=0.2;
  ctx.clearRect(0,0,w,h); ctx.save(); ctx.translate(w/2,h/2); ctx.rotate(t.rotY-Math.PI);
  ctx.fillStyle='#1a2332'; ctx.fillRect(-200,-200,400,400);
  ctx.fillStyle='#0e7490'; ctx.fillRect(-200,(175-t.z)*sc,400,100);
  ctx.fillStyle='#475569';
  for(let r=-360;r<=360;r+=80){ ctx.fillRect(-200*sc,(r-t.z)*sc-2,400*sc,4); ctx.fillRect((r-t.x)*sc-2,-200*sc,4,400*sc); }
  const dest=state.waypoint||(state.stage==='active'?MISSIONS[state.mission].target:null);
  if(dest){
    ctx.strokeStyle=state.waypoint?'#a855f7':'#fbbf24'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo((dest.x-t.x)*sc,(dest.z-t.z)*sc); ctx.stroke();
    ctx.fillStyle=ctx.strokeStyle; ctx.beginPath(); ctx.arc((dest.x-t.x)*sc,(dest.z-t.z)*sc,4,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle='#fff'; ctx.beginPath(); ctx.moveTo(w/2,h/2-5); ctx.lineTo(w/2+4,h/2+4); ctx.lineTo(w/2-4,h/2+4); ctx.fill();
}

function renderBig(){
  const c=$('bigmap'), ctx=c.getContext('2d'), w=c.width, h=c.height;
  ctx.fillStyle='#1a2332'; ctx.fillRect(0,0,w,h);
  const toM=(x,z)=>({mx:((x+420)/840)*w, mz:((z+420)/840)*h});
  ctx.fillStyle='#f5e6c8'; const bt=toM(0,145).mz, ot=toM(0,195).mz;
  ctx.fillRect(0,bt,w,ot-bt); ctx.fillStyle='#0e7490'; ctx.fillRect(0,ot,w,h-ot);
  ctx.strokeStyle='#475569'; ctx.lineWidth=7;
  for(let r=-360;r<=360;r+=80){
    const a=toM(-420,r),b=toM(420,r); ctx.beginPath(); ctx.moveTo(a.mx,a.mz); ctx.lineTo(b.mx,b.mz); ctx.stroke();
    const c1=toM(r,-420),d=toM(r,420); ctx.beginPath(); ctx.moveTo(c1.mx,c1.mz); ctx.lineTo(d.mx,d.mz); ctx.stroke();
  }
  const t=state.inCar?state.car:state.player, p=toM(t.x,t.z);
  const dest=state.waypoint||(state.stage==='active'?MISSIONS[state.mission].target:null);
  if(dest){ const d=toM(dest.x,dest.z); ctx.strokeStyle=state.waypoint?'#a855f7':'#fbbf24'; ctx.setLineDash([6,4]); ctx.beginPath(); ctx.moveTo(p.mx,p.mz); ctx.lineTo(d.mx,d.mz); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle=ctx.strokeStyle; ctx.beginPath(); ctx.arc(d.mx,d.mz,8,0,Math.PI*2); ctx.fill(); }
  ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(p.mx,p.mz,7,0,Math.PI*2); ctx.fill();
}

function toggleMap(){
  state.mapOpen=!state.mapOpen;
  $('map-modal').style.display=state.mapOpen?'flex':'none';
  if(state.mapOpen) renderBig();
}

function startGame(){
  $('hud').style.display='flex';
  buildWorld();
  setupInput();
  setCash(); setWanted();
  requestAnimationFrame(loop);
  showDialogue([
    {s:null,t:'Майами. Город, где солнце светит даже на грязь.'},
    {s:CHAR.alex,t:'Один чемодан. Номер дяди в кармане.'},
  ],()=>startMission(0));
}

async function main(){
  try{
    setupCreator();
    await loadModels();
    $('loadbar').style.display='none';
    $('creator').style.display='flex';
    $('btn-map').onclick=toggleMap;
    $('btn-close-map').onclick=toggleMap;
    $('minimap').onclick=toggleMap;
    $('bigmap').onclick=e=>{
      const r=$('bigmap').getBoundingClientRect();
      const mx=((e.clientX-r.left)/r.width)*$('bigmap').width;
      const mz=((e.clientY-r.top)/r.height)*$('bigmap').height;
      state.waypoint={x:(mx/$('bigmap').width)*840-420, z:(mz/$('bigmap').height)*840-420};
      waypointMarker.position.set(state.waypoint.x,8,state.waypoint.z); waypointMarker.visible=true; renderBig();
    };
  }catch(e){
    console.error(e);
    $('error').style.display='flex';
    $('err-msg').textContent=e.message||String(e);
  }
}
main();
