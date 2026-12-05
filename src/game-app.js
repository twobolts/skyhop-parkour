const search=new URLSearchParams(location.search),localWorld=!search.has('chunks')&&(location.hostname==='127.0.0.1'||location.hostname==='localhost'||/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname));
let THREE;
if(localWorld){THREE=await import(new URL('./vendor/three.module.min.js',location.href).href);}
else{try{THREE=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js');}catch{THREE=await import('https://unpkg.com/three@0.180.0/build/three.module.min.js');}}

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const SAVE_KEY='skyhop-save-v1';
let save=freshSave(),storageAvailable=true;
try{save=validateSave(JSON.parse(localStorage.getItem(SAVE_KEY)));}catch{storageAvailable=false;}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch{storageAvailable=false;}updateSaveHint();}
function updateSaveHint(){ $('#save-hint').innerHTML=storageAvailable?'<span>✓</span> Прогресс сохраняется':'Прогресс только до закрытия игры'; }
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('#world'),antialias:true,alpha:false,powerPreference:'high-performance'});}catch(error){$('#loading').hidden=true;$('#fatal').hidden=false;throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0xc6e7f4);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xc6e7f4,75,195);
let worldId=save.world,buildRoot=scene;
const worldCache=new Map();
const camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,260);
const ambient=new THREE.HemisphereLight(0xf6fcff,0x809a9a,2.6);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xfff3d7,3.5);sun.position.set(-35,65,35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:160});sun.shadow.normalBias=.04;scene.add(sun);
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...extra});
const white=mat(0xfffcf2),rock=mat(0xabc6d0),gold=mat(0xfac453,{metalness:.35,roughness:.35}),ink=mat(0x354b60);
const temp=new THREE.Vector3();
function box(w,h,d,material,x=0,y=0,z=0,parent=buildRoot){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function cylinder(rt,rb,h,material,x,y,z,parent=buildRoot,n=40){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,n),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function sphere(radius,material,x,y,z,parent=buildRoot){const m=new THREE.Mesh(new THREE.SphereGeometry(radius,16,12),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
function ring(radius,tube,color,x,y,z,parent=buildRoot){const m=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,8,64),mat(color));m.rotation.x=Math.PI/2;m.position.set(x,y,z);parent.add(m);return m;}
function island(x,z,r,color,top=0){
  if(worldId==='space'){
    cylinder(r,r,.7,mat(0x23334f,{metalness:.5,roughness:.4}),x,top-.35,z);
    cylinder(r*.94,r*.65,1.2,mat(0x101d36),x,top-1.25,z);
    for(const y of [top+.025,top-.7]){const edge=ring(r-.15,.08,color,x,y,z);edge.material=new THREE.MeshBasicMaterial({color});}
    cylinder(r*.38,r*.5,.6,mat(color,{emissive:color,emissiveIntensity:.8}),x,top-2,z);
  }else{cylinder(r,r*.94,1,mat(color),x,top-.5,z);cylinder(r*.94,r*.56,2.8,rock,x,top-2.35,z);cylinder(r*.56,.2,3.1,mat(0x9bb8c6),x,top-5.15,z,buildRoot,7);ring(r-.3,.065,0xfafcf2,x,top+.025,z);}
}
function flag(x,y,z,color,parent=scene,scale=1){const g=new THREE.Group();parent.add(g);g.position.set(x,y,z);g.scale.setScalar(scale);cylinder(.045,.045,1.7,white,0,.85,0,g,8);const cloth=box(.67,.42,.035,mat(color),.33,1.38,0,g);sphere(.08,gold,0,1.73,0,g);return g;}
function tree(x,y,z,scale=1){const g=new THREE.Group();buildRoot.add(g);g.position.set(x,y,z);g.scale.setScalar(scale);cylinder(.15,.22,1.2,mat(0x9d8067),0,.6,0,g,8);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.9,0),mat(0x65a998));crown.position.y=1.5;g.add(crown);crown.castShadow=true;}
function billboard(text,x,y,z,w=5){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#fffdf1';ctx.beginPath();ctx.roundRect(0,0,512,128,20);ctx.fill();ctx.fillStyle='#3c5967';ctx.font='bold 42px Trebuchet MS';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,66);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w/4),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));m.position.set(x,y,z);buildRoot.add(m);return m;}

function createWorld(){
const root=new THREE.Group();scene.add(root);buildRoot=root;
const space=worldId==='space',deck=space?mat(0x354867,{metalness:.4}):white;
island(0,11,12,space?0x73befe:0xe3efdd,0);
cylinder(5,5,.18,deck,0,.07,11);ring(4.6,.08,space?0x6ce2f0:0xd7a25b,0,.18,11);
const spawnMark=ring(1.3,.07,0xf5b35d,0,.2,12);
for(let i=0;i<11;i++){const a=i/11*Math.PI*2;if(Math.cos(a)<.3)continue;const x=Math.sin(a)*10,z=11+Math.cos(a)*10;if(space){cylinder(.35,.6,1.3,mat(0x405674),x,.65,z);sphere(.25,new THREE.MeshBasicMaterial({color:0x77e8ff}),x,1.4,z);}else tree(x,-.05,z,.65+((i%3)*.15));}
// A walk-up spring shop on the central island.
const shopStand=new THREE.Group();shopStand.position.set(-7,0,11);root.add(shopStand);
box(3,.8,2,mat(0xf2c776),0,.4,0,shopStand);box(3.3,.16,2.2,white,0,.9,0,shopStand);
for(const x of [-1.35,1.35])cylinder(.08,.08,2.8,white,x,1.4,-.7,shopStand,8);
box(3.7,.22,2.6,mat(space?0x796ee8:0xf28563),0,2.9,0,shopStand);
for(let i=0;i<5;i++)box(.36,.24,2.65,white,-1.45+i*.72,2.91,0,shopStand);
billboard('ПРУЖИНКИ',-7,2.25,12.05,2.4);

const allPlatforms=[],towers=[],hazards=[],clouds=[],portals=[];
const cloudMat=mat(0xffffff,{transparent:true,opacity:.88});
for(let i=0;!space&&i<28;i++){
  const g=new THREE.Group();const a=i*2.399;const r=37+(i%5)*11;g.position.set(Math.sin(a)*r,-8+(i%7)*4.7,Math.cos(a)*r-10);root.add(g);
  const scale=1+(i%4)*.3;g.scale.setScalar(scale);
  for(let j=0;j<4;j++){const s=sphere(2.2+(j%2)*.6,cloudMat,(j-1.5)*2.3,j%2*.6,0,g);s.scale.set(1.4,.55,1);s.castShadow=false;}
  clouds.push({mesh:g,x:g.position.x,phase:i});
}
if(space){
  const stars=[];for(let i=0;i<1000;i++){const a=i*2.399963,r=110+(i%7)*13,y=(i*37%190)-60;stars.push(Math.cos(a)*r,y,Math.sin(a)*r-15);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));root.add(new THREE.Points(geometry,new THREE.PointsMaterial({color:0xc5ddff,size:.32,transparent:true,opacity:.85,fog:false})));
  const planet=new THREE.Group();planet.position.set(42,29,-72);planet.rotation.z=.35;root.add(planet);
  sphere(11,mat(0x7168c7,{emissive:0x35295e,emissiveIntensity:.4}),0,0,0,planet);
  const belt=new THREE.Mesh(new THREE.RingGeometry(14,19,96),new THREE.MeshBasicMaterial({color:0xafa3ed,side:THREE.DoubleSide,transparent:true,opacity:.6}));belt.rotation.x=-Math.PI/2+.2;planet.add(belt);
  sphere(6,mat(0x60a3be,{emissive:0x245a77,emissiveIntensity:.35}),-42,21,-58);
  for(let i=0;i<18;i++){const a=i*2.399,r=40+i%4*8;const asteroid=new THREE.Mesh(new THREE.IcosahedronGeometry(.6+i%3*.45,0),mat(0x4a506b));asteroid.position.set(Math.sin(a)*r,-10+i%5*4,Math.cos(a)*r-8);root.add(asteroid);}
}

for(const config of WORLDS[worldId].towers){
  const colorMat=mat(config.color,space?{emissive:config.color,emissiveIntensity:.25,metalness:.4}:{});const pale=mat(new THREE.Color(config.color).lerp(new THREE.Color(space?0x22334e:0xffffff),space?.55:.60));
  island(config.x,config.z,8.4,config.color,1);
  cylinder(3.8,3.9,.25,deck,config.x,1.15,config.z);
  // Open ribs leave the route visible and avoid camera-obscuring walls.
  const height=config.steps*config.rise+4;
  for(let k=0;k<4;k++){const a=k*Math.PI/2+.7;cylinder(.18,.23,height,pale,config.x+Math.sin(a)*2.7,1+height/2,config.z+Math.cos(a)*2.7);}
  for(let y=3;y<height;y+=5){ring(2.75,.13,config.color,config.x,y,config.z);}
  ring(2.9,.23,config.color,config.x,height+1,config.z);
  const p=makePlatforms(config);
  for(const platform of p){
    platform.baseX=platform.x;platform.baseZ=platform.z;
    platform.mesh=new THREE.Group();platform.mesh.position.set(platform.x,platform.y,platform.z);root.add(platform.mesh);
    const material=platform.checkpoint?white:colorMat;
    const base=box(platform.width,.42,platform.depth,material,0,-.21,0,platform.mesh);
    const top=box(platform.width-.14,.055,platform.depth-.14,platform.checkpoint?pale:mat(new THREE.Color(config.color).lerp(new THREE.Color(0xffffff),.27)),0,.027,0,platform.mesh);
    platform.visual=[base,top];
    if(space){const edge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(platform.width,.44,platform.depth)),new THREE.LineBasicMaterial({color:config.color}));edge.position.y=-.18;platform.mesh.add(edge);}
    if(platform.checkpoint){flag(-platform.width/2+.25,0,-platform.depth/2+.25,config.color,platform.mesh,.65);const halo=ring(.46,.025,config.color,0,.064,0,platform.mesh);platform.halo=halo;}
    if(platform.vanishing){for(const side of [-1,1])box(platform.width,.025,.055,gold,0,.065,side*(platform.depth/2-.08),platform.mesh);}
    if(platform.hazard){const spinner=new THREE.Group();spinner.position.set(platform.x,platform.y+.35,platform.z);root.add(spinner);box(platform.width+1,.14,.16,space?new THREE.MeshBasicMaterial({color:0xff558e}):mat(0xee725c),0,0,0,spinner);cylinder(.1,.1,.58,white,0,-.08,0,spinner,8);hazards.push({group:spinner,platform,length:(platform.width+1)/2,speed:config.hazardSpeed??(config.id==='pro'?2.4:1.2)});}
    allPlatforms.push(platform);
  }
  const finish=p.at(-1);const trophy=new THREE.Group();trophy.position.set(.9,0,-.8);finish.mesh.add(trophy);cylinder(.35,.48,.18,gold,0,.1,0,trophy);cylinder(.12,.12,.5,gold,0,.35,0,trophy);cylinder(.55,.24,.6,gold,0,.85,0,trophy);const handles=ring(.46,.055,0xfac453,0,.87,0,trophy);handles.rotation.x=0;handles.scale.x=1.6;
  flag(0,0,0,config.color,finish.mesh,1.7);
  const label=document.createElement('div');label.className=`world-label ${config.id}`;label.innerHTML=`<small>БАШНЯ 0${towers.length+1} · +${config.reward} ✦</small>${config.label}`;$('#world-labels').append(label);
  towers.push({...config,platforms:p,label,labelPosition:new THREE.Vector3(config.x,height+3.8,config.z)});
  const portalConfig=HUB_PORTALS[towers.length-1];
  const portal=new THREE.Group();portal.position.set(portalConfig.x,portalConfig.y,portalConfig.z);root.add(portal);const arch=new THREE.Mesh(new THREE.TorusGeometry(1.05,.13,10,40,Math.PI),colorMat);arch.position.y=1.6;portal.add(arch);for(const sx of [-1.05,1.05])cylinder(.13,.13,1.6,colorMat,sx,.8,0,portal,8);cylinder(1.5,1.5,.16,pale,0,.08,0,portal);
  const shape=new THREE.Shape();shape.moveTo(-.91,0);shape.lineTo(.91,0);shape.lineTo(.91,1.6);shape.absarc(0,1.6,.91,0,Math.PI,false);shape.lineTo(-.91,0);
  const glow=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({color:config.color,transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false}));glow.position.y=.1;portal.add(glow);
  const portalLabel=document.createElement('button');portalLabel.className=`portal-label ${config.id}`;portalLabel.setAttribute('aria-label',`Подойти к порталу: ${config.label}`);portalLabel.innerHTML=`<strong>${['Лёгкая','Средняя','Для профи'][towers.length-1]}</strong><span>+${config.reward} баллов</span>`;portalLabel.addEventListener('click',()=>{audioReady();walkTarget={x:portalConfig.x,z:portalConfig.z};});$('#portal-labels').append(portalLabel);
  portals.push({group:portal,tower:config.id,glow,label:portalLabel,labelPosition:new THREE.Vector3(portalConfig.x,3.4,portalConfig.z)});
}
const gate=new THREE.Group();gate.position.set(WORLD_GATE.x,0,WORLD_GATE.z);root.add(gate);
const gateRing=new THREE.Mesh(new THREE.TorusGeometry(1.3,.16,12,64),mat(0x9b86ff,{emissive:0x7160db,emissiveIntensity:.6}));gateRing.position.y=1.5;gate.add(gateRing);
const gateGlow=new THREE.Mesh(new THREE.CircleGeometry(1.2,48),new THREE.MeshBasicMaterial({color:0x8877ff,transparent:true,opacity:.27,side:THREE.DoubleSide,depthWrite:false}));gateGlow.position.y=1.5;gate.add(gateGlow);
cylinder(1.65,1.8,.2,mat(0xaaa0e7),0,.1,0,gate);
const gateLabel=document.createElement('button');gateLabel.className='portal-label warp-label';gateLabel.innerHTML=`<strong>✧ ${space?'Облака':'Космос'}</strong><span>${space?'В первый мир':'Мир 02'}</span>`;gateLabel.setAttribute('aria-label',space?'Подойти к порталу в первый мир':'Подойти к порталу в космос');gateLabel.addEventListener('click',()=>{audioReady();walkTarget={x:WORLD_GATE.x,z:WORLD_GATE.z};});$('#portal-labels').append(gateLabel);
portals.push({group:gate,worldGate:true,glow:gateGlow,label:gateLabel,labelPosition:new THREE.Vector3(WORLD_GATE.x,3.6,WORLD_GATE.z)});
for(let i=0;i<3;i++){const spring=springMesh(SPRINGS[i].color,shopStand,.35);spring.position.set(-.85+i*.85,1.38,0);}
buildRoot=scene;const result={root,allPlatforms,towers,hazards,clouds,portals};worldCache.set(worldId,result);return result;
}
let {allPlatforms,towers,hazards,clouds,portals}=createWorld();
const hubPlatform={...HUB};

function springMesh(color,parent,scale=.24){
  const pts=[];for(let i=0;i<=180;i++){const t=i/180;pts.push(new THREE.Vector3(Math.cos(t*Math.PI*10)*.68,t*2-1,Math.sin(t*Math.PI*10)*.68));}
  const curve=new THREE.CatmullRomCurve3(pts);const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,180,.105,8,false),mat(color,{metalness:.35,roughness:.35}));mesh.scale.setScalar(scale);parent.add(mesh);return mesh;
}
const avatar=new THREE.Group();scene.add(avatar);
const body=box(.65,.73,.4,mat(0xf58b53),0,.93,0,avatar);
box(.40,.44,.17,mat(0xf7c956),0,.98,.29,avatar);
const head=box(.53,.5,.49,mat(0xffddae),0,1.57,0,avatar);
box(.56,.14,.54,mat(0x304a5c),0,1.85,-.015,avatar);box(.56,.08,.28,mat(0x304a5c),0,1.76,-.24,avatar);
for(const x of [-.13,.13])box(.06,.07,.02,ink,x,1.57,-.253,avatar);
const arms=[],legs=[];
for(const side of [-1,1]){const arm=new THREE.Group();arm.position.set(side*.44,1.16,0);avatar.add(arm);box(.21,.5,.24,mat(0xf58b53),0,-.22,0,arm);box(.19,.16,.22,mat(0xffddae),0,-.51,0,arm);arms.push(arm);const leg=new THREE.Group();leg.position.set(side*.18,.61,0);avatar.add(leg);box(.24,.44,.26,ink,0,-.2,0,leg);box(.27,.16,.4,white,0,-.49,-.05,leg);legs.push(leg);}
const carriedSpring=springMesh(0x69b993,avatar,.25);carriedSpring.position.set(.55,.63,-.26);carriedSpring.visible=false;
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.5,24),new THREE.MeshBasicMaterial({color:0x325061,transparent:true,opacity:.15,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);
const player={x:0,y:0,z:12,vx:0,vy:0,vz:0,grounded:true,on:hubPlatform,coyote:0,jumpBuffer:0,facing:0};
let run=null,mode='lobby',walkTarget=null,simTime=0,yaw=0,pitch=.56,gameTime=0,accumulator=0,lastTime=performance.now(),toastTimer,portalCooldown=0,winTimer=null,gateArmed=true;
const walkMarker=ring(.28,.04,0xf97845,0,.21,0);walkMarker.visible=false;
const raycaster=new THREE.Raycaster(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),groundPoint=new THREE.Vector3();
function walkByClick(event){
  const rect=$('#world').getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),camera);
  const portalHit=raycaster.intersectObjects(portals.map(p=>p.group),true)[0];
  if(portalHit){const portal=portals.find(p=>p.group===portalHit.object.parent);if(portal){walkTarget={x:portal.group.position.x,z:portal.group.position.z};return;}}
  if(raycaster.ray.intersectPlane(groundPlane,groundPoint)&&Math.hypot(groundPoint.x-HUB.x,groundPoint.z-HUB.z)<HUB.radius-.4)walkTarget={x:groundPoint.x,z:groundPoint.z};
}
const cameraTarget=new THREE.Vector3(),desiredCamera=new THREE.Vector3(),lookAt=new THREE.Vector3();
let soundContext;
function audioReady(){if(!soundContext){try{soundContext=new (window.AudioContext||window.webkitAudioContext)();}catch{return;}}if(soundContext.state==='suspended')soundContext.resume().catch(()=>{});}
function tone(freq,duration=.1,type='sine',delay=0,volume=.055){if(!save.sound||!soundContext)return;const t=soundContext.currentTime+delay;const oscillator=soundContext.createOscillator(),gain=soundContext.createGain();oscillator.type=type;oscillator.frequency.setValueAtTime(freq,t);oscillator.frequency.exponentialRampToValueAtTime(freq*1.15,t+duration);gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);oscillator.connect(gain);gain.connect(soundContext.destination);oscillator.start(t);oscillator.stop(t+duration);}
function chime(){[523,659,784].forEach((f,i)=>tone(f,.16,'sine',i*.09));}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2700);}
const keys=new Set(),joy={x:0,y:0},drag={id:null,x:0,y:0};
function modalOpen(){return $$('dialog').some(d=>d.open);}
function clearInput(){keys.clear();joy.x=joy.y=0;walkTarget=null;$('#stick').style.transform='';player.jumpBuffer=0;drag.id=null;}
function queueJump(){audioReady();if(!modalOpen()){if(mode==='lobby')enterHub();player.jumpBuffer=.14;}}
window.addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&!modalOpen())e.preventDefault();
  if(e.code==='Escape'){if(!modalOpen()&&mode!=='lobby')openDialog($('#help-dialog'));return;}
  if(modalOpen())return;
  if(mode==='lobby'&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))enterHub();
  keys.add(e.code);audioReady();
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))walkTarget=null;
  if(e.code==='Space'&&!e.repeat)queueJump();
  if(e.code==='KeyR'&&!e.repeat&&run&&!run.completed)respawn();
  if(e.code==='KeyF'&&!e.repeat&&mode==='hub'&&Math.hypot(player.x+7,player.z-12)<3)openShop();
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{clearInput();lastTime=performance.now();accumulator=0;});
$('#world').addEventListener('pointerdown',e=>{if(modalOpen())return;audioReady();drag.id=e.pointerId;drag.x=drag.startX=e.clientX;drag.y=drag.startY=e.clientY;drag.moved=false;$('#world').setPointerCapture(e.pointerId);});
$('#world').addEventListener('pointermove',e=>{if(drag.id!==e.pointerId||mode==='lobby')return;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>6)drag.moved=true;yaw-=(e.clientX-drag.x)*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-drag.y)*.004,.2,1.15);drag.x=e.clientX;drag.y=e.clientY;});
$('#world').addEventListener('pointerup',e=>{if(drag.id===e.pointerId&&!drag.moved&&mode==='hub')walkByClick(e);drag.id=null;});
for(const event of ['pointercancel','lostpointercapture'])$('#world').addEventListener(event,()=>drag.id=null);
const joystick=$('#joystick');let joyPointer=null;
function moveJoystick(e){const r=joystick.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.35),y=(e.clientY-r.top-r.height/2)/(r.height*.35);const length=Math.hypot(x,y);if(length>1){x/=length;y/=length;}joy.x=x;joy.y=y;$('#stick').style.transform=`translate(${x*30}px,${y*30}px)`;}
joystick.addEventListener('pointerdown',e=>{walkTarget=null;joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoystick(e);audioReady();});joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)moveJoystick(e);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(event,()=>{joyPointer=null;joy.x=joy.y=0;$('#stick').style.transform='';});
$('#jump-button').addEventListener('pointerdown',e=>{e.preventDefault();queueJump();});

function updateBalance(){ $('#balance').textContent=save.points;$('#shop-balance').textContent=save.points;const spring=SPRINGS.find(s=>s.id===save.equipped);$('#equipped-name').textContent=spring?.name||'Без пружинки';carriedSpring.visible=!!spring;if(spring)carriedSpring.material.color.setHex(spring.color);$('#sound').textContent=save.sound?'♪':'♩';$('#sound').ariaLabel=save.sound?'Выключить звук':'Включить звук';$('#sound').title=$('#sound').ariaLabel;$('#sound').style.opacity=save.sound?'1':'.55'; }
function openDialog(dialog){clearInput();dialog.showModal();}
function closeDialog(dialog){dialog.close();clearInput();lastTime=performance.now();}
$$('[data-close]').forEach(b=>b.addEventListener('click',()=>closeDialog(b.closest('dialog'))));
$$('dialog').forEach(dialog=>{dialog.addEventListener('close',clearInput);dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(dialog);}});});
$('#help-open').addEventListener('click',()=>openDialog($('#help-dialog')));
$('#sound').addEventListener('click',()=>{audioReady();save.sound=!save.sound;persist();updateBalance();if(save.sound)tone(660);});

const springImages={};
function makeSpringImages(){
  const c=document.createElement('canvas');const r=new THREE.WebGLRenderer({canvas:c,alpha:true,antialias:true});r.setSize(170,170);r.setPixelRatio(1);r.outputColorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Scene();s.add(new THREE.HemisphereLight(0xffffff,0x6c8096,3));const light=new THREE.DirectionalLight(0xffffff,4);light.position.set(-3,4,4);s.add(light);const cam=new THREE.PerspectiveCamera(35,1,.1,20);cam.position.set(3,2.8,4);cam.lookAt(0,0,0);
  for(const item of SPRINGS){const mesh=springMesh(item.color,s,1);mesh.rotation.z=-.25;r.render(s,cam);springImages[item.id]=c.toDataURL('image/png');s.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}r.dispose();
}
function renderShop(){
  updateBalance();$('#shop-items').innerHTML=SPRINGS.map(item=>{const owned=save.owned.includes(item.id),equipped=save.equipped===item.id,missing=Math.max(0,item.price-save.points);return `<article class="shop-item${equipped?' is-equipped':''}"><div class="spring-art"><img src="${springImages[item.id]}" alt="${item.name}"></div><h3>${item.name}</h3><p>${item.description}</p><div class="spec">${item.spec}</div><button data-buy="${item.id}" ${equipped||(!owned&&missing)?'disabled':''}>${equipped?'✓ Надета':owned?'Надеть пружинку':`Купить за ${item.price} ✦`}</button><div class="shortfall">${!owned&&missing?`Не хватает ${missing} баллов`:owned?'В твоей коллекции':'Хватит на новый прыжок'}</div></article>`;}).join('');
  $$('[data-buy]').forEach(b=>b.addEventListener('click',()=>purchase(b.dataset.buy)));
  $('#unequip').disabled=!save.equipped;
}
function purchase(id){const result=buySpring(save,id);if(!result.ok){toast(result.reason==='insufficient'?`Не хватает ${result.missing} баллов`:'Пружинка не найдена');return result;}persist();renderShop();chime();return result;}
function openShop(){renderShop();openDialog($('#shop-dialog'));}
$('#shop-open').addEventListener('click',openShop);$('#equipment-open').addEventListener('click',openShop);
$('#shop-nearby').addEventListener('click',openShop);
$('#unequip').addEventListener('click',()=>{save.equipped=null;persist();renderShop();});

function updateWorldUI(){
  const space=worldId==='space',unlocked=canEnterWorld(save,'space'),count=completedSkyTowers(save);
  document.body.classList.toggle('theme-space',space);
  $('#world').ariaLabel=space?'Космический мир: три паркур-башни на орбите':'Игровой мир: три паркур-башни среди облаков';
  document.querySelector('meta[name="theme-color"]').content=space?'#10172e':'#c9eafa';
  renderer.setClearColor(space?0x10172e:0xc6e7f4);scene.fog.color.setHex(space?0x10172e:0xc6e7f4);
  ambient.color.setHex(space?0xb6cfff:0xf6fcff);ambient.groundColor.setHex(space?0x323555:0x809a9a);ambient.intensity=space?2:2.6;
  sun.color.setHex(space?0xc5d7ff:0xfff3d7);sun.intensity=space?2.5:3.5;
  $('.brand-tag').textContent=space?'ПАРКУР В КОСМОСЕ':'ПАРКУР В ОБЛАКАХ';
  $('#world-eyebrow').textContent=space?'МИР 02 · КОСМОС':'МИР 01 · ОБЛАКА';$('#hub-title').textContent=WORLDS[worldId].hub;
  $('#lobby h1').innerHTML=space?'Дальше<br> звёзд<span>.</span>':'Выше<br> облаков<span>.</span>';
  $('#lobby .intro').innerHTML=space?'Новая орбита. Выше сложность.<br> Три испытания на пути к звёздам.':'Три башни. Твой темп.<br> Выбери маршрут и прыгай к вершине.';
  $('#place').innerHTML=`<span></span> ${WORLDS[worldId].hub} <span class="pill-divider">/</span> Мир ${space?'02':'01'}`;
  $('#worlds-open > span').textContent=space?'☁ В первый мир':'✧ Космический мир';
  $('#world-unlock-count').textContent=space?'Возвращайся в облака в любой момент':unlocked?'Открыт! Отправляйся к звёздам':`Пройдено башен: ${count} / 3`;
  const wins=space?save.spaceWins:save.wins;
  for(const [i,t] of towers.entries()){
    const card=$(`[data-start="${t.id}"]`);card.querySelector('.tower-copy strong').textContent=t.name;
    card.querySelector('.tower-copy small').textContent=`${t.steps} ступеней · ${space?['Движение и лазеры','Исчезающие платформы','Максимальная точность'][i]:['Частые сохранения','Подвижные платформы','Проверка точности'][i]}`;
    card.querySelector('.tower-reward').innerHTML=`+${t.reward} <span>✦</span><b>${wins[t.id]?'✓':'↗'}</b>`;
    portals[i].label.querySelector('span').textContent=`${wins[t.id]?'✓ Пройдена · ':''}+${t.reward}`;
  }
  const gate=portals.find(p=>p.worldGate);gate.label.querySelector('span').textContent=space?'В первый мир':unlocked?'Мир 02 открыт':`Закрыт · ${count} / 3`;
  gate.glow.material.color.setHex(!space&&!unlocked?0x8c8b9e:0x8877ff);
  const chips=values=>TOWERS.map((t,i)=>`<span class="${values[t.id]?'done':''}">${values[t.id]?'✓':'○'} ${['Лёгкая','Средняя','Профи'][i]}</span>`).join('');
  $('#sky-completions').innerHTML=chips(save.wins);$('#space-completions').innerHTML=chips(save.spaceWins);
  $('#space-completions').hidden=!unlocked;
  $('#space-access').textContent=unlocked?'Доступ открыт · награды до 400 баллов':`Осталось пройти башен: ${3-count}`;
  $('#travel-sky').disabled=!space;$('#travel-sky').textContent=space?'Вернуться в облака ↗':'Ты в этом мире';
  $('#travel-space').disabled=!unlocked||space;$('#travel-space').textContent=space?'Ты в этом мире':unlocked?'Отправиться в космос ↗':`Пока закрыт · ${count} / 3`;
}
function openWorlds(){updateWorldUI();openDialog($('#worlds-dialog'));}
function travelTo(id){
  if(!selectWorld(save,id)){toast('Пройди все три башни первого мира, чтобы открыть космос.');return {ok:false,reason:'locked'};}
  for(const world of worldCache.values()){world.root.visible=false;for(const t of world.towers)t.label.hidden=true;for(const p of world.portals)p.label.hidden=true;}
  worldId=id;({allPlatforms,towers,hazards,clouds,portals}=worldCache.get(id)||createWorld());
  worldCache.get(id).root.visible=true;for(const t of towers)t.label.hidden=false;for(const p of portals)p.label.hidden=false;
  simTime=0;updateWorldUI();persist();goHome();chime();toast(id==='space'?'Добро пожаловать на орбиту! Здесь башни сложнее.':'С возвращением в облака!');return {ok:true,world:id};
}
$('#worlds-open').addEventListener('click',openWorlds);$('#travel-sky').addEventListener('click',()=>travelTo('sky'));$('#travel-space').addEventListener('click',()=>travelTo('space'));$('#win-space').addEventListener('click',()=>travelTo('space'));

function setPlayer(platform){player.x=platform.x;player.y=platform.y;player.z=platform.z;player.vx=player.vy=player.vz=0;player.on=platform;player.grounded=true;player.coyote=.1;player.jumpBuffer=0;}
function aimAtNext(){if(!run)return;const a=run.tower.platforms[Math.min(run.current+1,run.tower.steps)];yaw=Math.atan2(player.x-a.x,player.z-a.z);pitch=.63;}
function startRun(id){
  if(!canEnterWorld(save,worldId))return {ok:false,reason:'locked_world'};
  const tower=towers.find(t=>t.id===id);if(!tower)return {ok:false,reason:'unknown_tower'};
  clearTimeout(winTimer);$$('dialog[open]').forEach(closeDialog);clearInput();audioReady();
  run={tower,progress:0,current:0,checkpoint:0,elapsed:0,completed:false};mode='run';setPlayer(tower.platforms[0]);aimAtNext();
  $('#lobby').hidden=true;$('#world-labels').hidden=true;$('#run-hud').hidden=false;$('#place').hidden=true;$('#next-label').hidden=false;$('#hub-hud').hidden=true;$('#portal-labels').hidden=true;$('#shop-nearby').hidden=true;document.body.classList.remove('in-hub');document.body.classList.add('in-run');
  $('#run-hud').style.setProperty('--run-color',tower.dark);$('#run-hud').style.setProperty('--run-soft',tower.soft);$('#run-number').textContent=`0${towers.indexOf(tower)+1}`;$('#run-title').textContent=tower.name;$('#run-difficulty').textContent=`${worldId==='space'?'КОСМОС · ':''}${tower.difficulty}`;
  updateRunHUD();toast(innerWidth<=760?'Джойстик — движение, ↑ — прыжок!':'До вершины — прыжок за прыжком. Пробел — прыгнуть!');tone(523);return {ok:true,tower:id};
}
function enterHub(){mode='hub';clearInput();yaw=0;pitch=.56;$('#lobby').hidden=true;$('#world-labels').hidden=true;$('#run-hud').hidden=true;$('#place').hidden=true;$('#next-label').hidden=true;$('#hub-hud').hidden=false;$('#portal-labels').hidden=false;document.body.classList.remove('in-run');document.body.classList.add('in-hub');}
function goHome(){clearTimeout(winTimer);$$('dialog[open]').forEach(closeDialog);run=null;setPlayer(hubPlatform);player.z=12;portalCooldown=.8;enterHub();}
function showOverview(){clearInput();mode='lobby';$('#lobby').hidden=false;$('#world-labels').hidden=false;$('#hub-hud').hidden=true;$('#portal-labels').hidden=true;$('#shop-nearby').hidden=true;$('#place').hidden=false;document.body.classList.remove('in-hub');}
$('#explore').addEventListener('click',enterHub);$('#overview').addEventListener('click',showOverview);
function respawn(){if(!run||run.completed)return;clearInput();run.current=run.checkpoint;setPlayer(run.tower.platforms[run.checkpoint]);aimAtNext();tone(220,.14,'triangle');toast(run.checkpoint?`Снова у флага ${run.checkpoint}. Попробуй ещё!`:'Снова на старте. Ты справишься!');}
function updateRunHUD(){if(!run)return;$('#progress-text').textContent=`${run.progress} / ${run.tower.steps}`;$('#progress-fill').style.width=`${run.progress/run.tower.steps*100}%`;$('#checkpoint-text').textContent=run.checkpoint?`Флаг ${run.checkpoint}`:'Старт';$('#timer').textContent=timeText(run.elapsed);}
function timeText(time){return `${Math.floor(time/60).toString().padStart(2,'0')}:${Math.floor(time%60).toString().padStart(2,'0')}`;}
$$('[data-start]').forEach(b=>b.addEventListener('click',()=>startRun(b.dataset.start)));
$('#back').addEventListener('click',goHome);$('#brand').addEventListener('click',e=>{e.preventDefault();goHome();});$('#respawn').addEventListener('click',respawn);$('#win-home').addEventListener('click',goHome);$('#next-run').addEventListener('click',()=>{if(run)startRun(run.tower.id);});

const confetti=[];
function celebrate(){for(let i=0;i<85;i++){const m=box(.11,.20,.035,mat([0xf6c859,0xec8e99,0x69bb9b,0x6eaad8,0xffffff][i%5]),player.x,player.y+2,player.z);m.castShadow=false;const a=Math.random()*Math.PI*2;confetti.push({mesh:m,vx:Math.cos(a)*(2+Math.random()*3),vy:4+Math.random()*7,vz:Math.sin(a)*(2+Math.random()*3),life:3+Math.random()*2});}}
function win(){if(!finishRun(save,run))return;persist();updateBalance();updateWorldUI();clearInput();celebrate();[523,659,784,1047].forEach((f,i)=>tone(f,.3,'triangle',i*.13));$('#win-course').textContent=`«${run.tower.name}» — башня пройдена`;
  $('#win-space').hidden=worldId!=='sky'||!canEnterWorld(save,'space');
  $('#win-world-progress').textContent=worldId==='sky'?(canEnterWorld(save,'space')?'Все три башни пройдены. Пора к звёздам!':`До космоса: пройдено ${completedSkyTowers(save)} из 3 разных башен.`):`Космических башен пройдено: ${TOWERS.filter(t=>save.spaceWins[t.id]>0).length} / 3`;
  $('#win-reward').innerHTML=`+${run.tower.reward} <span>баллов</span>`;$('#win-time').textContent=`Время подъёма: ${timeText(run.elapsed)}`;winTimer=setTimeout(()=>{if(run?.completed)openDialog($('#win-dialog'));},1600);
}

function animatePlatforms(dt){
  for(const p of allPlatforms){
    const prevX=p.x,prevZ=p.z;
    if(p.moving)p.x=p.baseX+Math.sin(simTime*p.motionSpeed+p.phase)*p.motionAmplitude;
    p.active=!p.vanishing||(simTime+p.phase)%p.vanishPeriod<p.vanishVisible;
    p.mesh.visible=p.active;
    if(p.vanishing&&p.active){const warning=(simTime+p.phase)%p.vanishPeriod>p.vanishVisible-.8;p.mesh.scale.y=warning?(.8+Math.sin(simTime*20)*.2):1;}
    p.mesh.position.set(p.x,p.y,p.z);
    if(player.on===p&&player.grounded){player.x+=p.x-prevX;player.z+=p.z-prevZ;}
    if(p.halo)p.halo.rotation.z=simTime;
  }
  for(const h of hazards){h.group.visible=h.platform.active;h.group.position.x=h.platform.x;h.group.position.z=h.platform.z;h.group.rotation.y=simTime*h.speed+h.platform.phase;}
}

function step(dt){
  if(modalOpen()||document.hidden)return;
  simTime+=dt;gameTime+=dt;portalCooldown=Math.max(0,portalCooldown-dt);animatePlatforms(dt);
  if(run&&!run.completed)run.elapsed+=dt;
  if(run?.completed)return;
  if(keys.has('KeyQ'))yaw+=dt*1.8;if(keys.has('KeyE'))yaw-=dt*1.8;
  let ix=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+joy.x;
  let iz=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+joy.y;
  const length=Math.hypot(ix,iz);if(length>1){ix/=length;iz/=length;}
  const controlsYaw=mode==='lobby'?0:yaw;
  let dx=ix*Math.cos(controlsYaw)+iz*Math.sin(controlsYaw),dz=-ix*Math.sin(controlsYaw)+iz*Math.cos(controlsYaw);
  if(mode==='hub'&&walkTarget){const tx=walkTarget.x-player.x,tz=walkTarget.z-player.z,distance=Math.hypot(tx,tz);if(distance<.15)walkTarget=null;else{const strength=Math.min(1,distance*1.5);dx=tx/distance*strength;dz=tz/distance*strength;}}
  const platforms=run?run.tower.platforms:[hubPlatform];
  const wasOn=player.on;
  const {landed,jumped,previousY}=advancePlayer(player,dx,dz,dt,platforms,SPRINGS.find(s=>s.id===save.equipped));
  if(jumped)tone(360,.11,'sine');
  if(landed){
    if(run)run.current=landed.index;
    if(run&&landed.index>run.progress){run.progress=landed.index;if(landed.checkpoint&&landed.index>run.checkpoint){run.checkpoint=landed.index;if(landed.index<run.tower.steps){toast(`Контрольная точка ${landed.index}. Сохранено!`);chime();}}updateRunHUD();if(landed.index===run.tower.steps)win();}
    if(wasOn!==landed&&Math.abs(previousY-landed.y)>.03)tone(160,.045,'triangle',0,.025);
  }else player.on=null;
  if(Math.hypot(player.vx,player.vz)>.3)player.facing=Math.atan2(-player.vx,-player.vz);
  if(run){
    if(player.y<run.tower.platforms[run.current].y-7){respawn();return;}
    for(const h of hazards){if(!run.tower.platforms.includes(h.platform)||!h.platform.active)continue;if(player.y>h.platform.y+.62||player.y+1.7<h.platform.y+.22)continue;
      const hx=player.x-h.group.position.x,hz=player.z-h.group.position.z,a=h.group.rotation.y;
      const lx=hx*Math.cos(a)-hz*Math.sin(a),lz=hx*Math.sin(a)+hz*Math.cos(a);
      if(Math.abs(lx)<h.length+.24&&Math.abs(lz)<.29){respawn();return;}
    }
  }else{
    if(player.y<-7){walkTarget=null;setPlayer(hubPlatform);player.z=12;}
    if(mode==='hub'&&portalCooldown===0){const portal=portalAt(player);if(portal)startRun(portal.tower);}
    if(!worldGateAt(player))gateArmed=true;
    if(mode==='hub'&&portalCooldown===0&&gateArmed&&worldGateAt(player)){gateArmed=false;portalCooldown=2;if(worldId==='space')travelTo('sky');else if(canEnterWorld(save,'space'))travelTo('space');else openWorlds();}
    $('#shop-nearby').hidden=mode!=='hub'||Math.hypot(player.x+7,player.z-12)>=3;
  }
}
function updateCamera(dt){
  const mobile=innerWidth<=760;
  scene.fog.near=mobile&&mode==='lobby'?170:75;scene.fog.far=mobile&&mode==='lobby'?360:195;
  if(mode==='lobby'){
    if(mobile){desiredCamera.set(83,78,156);lookAt.set(0,-19,-10);camera.fov=48;}
    else{desiredCamera.set(61,51,93);lookAt.set(-11,9,-12);camera.fov=43;}
  }else{
    const distance=mode==='hub'?(mobile?26:14):(mobile?10.5:10);camera.fov=mobile?63:52;
    cameraTarget.set(player.x,player.y+1.1,player.z-(mode==='hub'?1.6:0));
    desiredCamera.set(player.x+Math.sin(yaw)*Math.cos(pitch)*distance,player.y+1.5+Math.sin(pitch)*distance,player.z+Math.cos(yaw)*Math.cos(pitch)*distance);
    lookAt.copy(cameraTarget);
  }
  camera.position.lerp(desiredCamera,1-Math.exp(-dt*5));camera.userData.look??=lookAt.clone();camera.userData.look.lerp(lookAt,1-Math.exp(-dt*7));camera.lookAt(camera.userData.look);camera.updateProjectionMatrix();
}
function project(position,element){temp.copy(position);temp.project(camera);const visible=temp.z<1&&temp.z>-1;const x=(temp.x*.5+.5)*innerWidth,y=(-temp.y*.5+.5)*innerHeight;element.style.display=visible?'':'none';element.style.left=x+'px';element.style.top=y+'px';}
function frame(now){
  requestAnimationFrame(frame);const delta=Math.min((now-lastTime)/1000,.06);lastTime=now;
  accumulator+=delta;let iterations=0;while(accumulator>=1/120&&iterations<8){step(1/120);accumulator-=1/120;iterations++;}
  if(iterations===8)accumulator=0;
  avatar.position.set(player.x,player.y,player.z);const diff=Math.atan2(Math.sin(player.facing-avatar.rotation.y),Math.cos(player.facing-avatar.rotation.y));avatar.rotation.y+=diff*Math.min(1,delta*15);
  const speed=Math.hypot(player.vx,player.vz);const walk=player.grounded?Math.sin(simTime*13)*Math.min(speed*.085,.55):.25;
  legs[0].rotation.x=walk;legs[1].rotation.x=-walk;arms[0].rotation.x=-walk;arms[1].rotation.x=walk;
  const ground=player.on?.y??(run?run.tower.platforms[Math.min(run.progress,run.tower.steps)].y:0);shadow.position.set(player.x,ground+.08,player.z);shadow.visible=player.grounded;shadow.scale.setScalar(1);
  updateCamera(delta);
  if(mode==='lobby')for(const t of towers)project(t.labelPosition,t.label);
  if(mode==='hub')for(const p of portals){project(p.labelPosition,p.label);p.glow.material.opacity=.22+Math.sin(simTime*2)*.06;}
  walkMarker.visible=mode==='hub'&&!!walkTarget;if(walkTarget)walkMarker.position.set(walkTarget.x,.21,walkTarget.z);
  if(run){$('#timer').textContent=timeText(run.elapsed);const next=run.tower.platforms[Math.min(run.current+1,run.tower.steps)];project(new THREE.Vector3(next.x,next.y+1.2,next.z),$('#next-label'));if(run.completed)$('#next-label').style.display='none';}
  for(const c of clouds)c.mesh.position.x=c.x+Math.sin(simTime*.04+c.phase)*1.6;
  for(let i=confetti.length-1;i>=0;i--){const c=confetti[i];c.life-=delta;c.vy-=delta*5;c.mesh.position.x+=c.vx*delta;c.mesh.position.y+=c.vy*delta;c.mesh.position.z+=c.vz*delta;c.mesh.rotation.x+=delta*3;c.mesh.rotation.y+=delta*4;if(c.life<=0){scene.remove(c.mesh);c.mesh.geometry.dispose();c.mesh.material.dispose();confetti.splice(i,1);}}
  renderer.render(scene,camera);
}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();makeSpringImages();updateBalance();updateWorldUI();persist();
goHome();camera.position.set(0,innerWidth<=760?15.3:9,innerWidth<=760?34:24);
$('#loading').hidden=true;requestAnimationFrame(frame);

// The agent interface uses the same actions and balances as the visible controls.
const context=document.modelContext;
if(context?.registerTool){
  const lifecycle=new AbortController();window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});
  const register=tool=>{try{Promise.resolve(context.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}};
  register({name:'read_parkour_progress',description:'Read current world, unlock progress, location, character position, tower, points and springs.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:()=>({world:worldId,spaceUnlocked:canEnterWorld(save,'space'),skyTowersCompleted:completedSkyTowers(save),location:mode,position:{x:player.x,y:player.y,z:player.z},points:save.points,owned:[...save.owned],equipped:save.equipped,tower:run?.tower.id??null,step:run?.progress??0,wins:{...save.wins},spaceWins:{...save.spaceWins}})});
  register({name:'travel_parkour_world',description:'Travel between worlds. Space requires completing all three sky towers. Points and springs stay; current climb ends.',inputSchema:{type:'object',properties:{world:{type:'string',enum:['sky','space']}},required:['world'],additionalProperties:false},execute:input=>travelTo(input?.world)});
  register({name:'start_parkour_tower',description:'Start a new climb at the selected tower. Current climb progress is replaced; earned points and purchases stay.',inputSchema:{type:'object',properties:{tower:{type:'string',enum:['easy','medium','pro']}},required:['tower'],additionalProperties:false},execute:input=>{if(!input||!TOWERS.some(t=>t.id===input.tower))throw new Error('Choose easy, medium or pro.');return startRun(input.tower);}});
  register({name:'open_spring_shop',description:'Open the spring shop and show prices. Does not purchase anything.',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>{if(modalOpen())$$('dialog[open]').forEach(closeDialog);openShop();return {opened:true,points:save.points};}});
}
