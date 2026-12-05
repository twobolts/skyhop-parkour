export const TOWERS = [
  { id:'easy', name:'Лёгкий старт', label:'Паркур лёгкой сложности', difficulty:'ЛЁГКАЯ БАШНЯ', color:0x63bf91, dark:'#358568', soft:'#e0f3e7', x:-24,z:-17,steps:16,reward:50,radius:5.2,rise:1.1,angle:.58,width:2.8,checkEvery:4 },
  { id:'medium', name:'Поймай ритм', label:'Паркур средней сложности', difficulty:'СРЕДНЯЯ БАШНЯ', color:0xf0c562, dark:'#af8429',soft:'#fff0cb', x:0,z:-26,steps:20,reward:100,radius:5.5,rise:1.2,angle:.62,width:2.35,checkEvery:5 },
  { id:'pro', name:'Только вверх', label:'Паркур для профи', difficulty:'БАШНЯ ДЛЯ ПРОФИ', color:0xeb939a,dark:'#c15a66',soft:'#ffe4e4',x:24,z:-17,steps:24,reward:200,radius:5.6,rise:1.27,angle:.66,width:1.95,checkEvery:8 }
];
export const SPACE_TOWERS = [
  {...TOWERS[0],world:'space',name:'Лунный разгон',color:0x51e0dc,dark:'#168681',soft:'#d5fbf6',steps:20,reward:100,radius:5.5,rise:1.18,angle:.60,width:2.45,checkEvery:5,motionSpeed:1.35,motionAmplitude:.65,hazardSpeed:1.7},
  {...TOWERS[1],world:'space',name:'Орбитальный рывок',color:0xb6a0ff,dark:'#8061c9',soft:'#ece5ff',steps:24,reward:200,radius:5.7,rise:1.26,angle:.65,width:1.95,checkEvery:6,motionSpeed:1.8,motionAmplitude:.8,hazardSpeed:2.3},
  {...TOWERS[2],world:'space',name:'За край галактики',color:0xffa75b,dark:'#b97524',soft:'#fff0d7',steps:28,reward:400,radius:5.7,rise:1.30,angle:.68,width:1.65,checkEvery:9,motionSpeed:2.1,motionAmplitude:.85,hazardSpeed:3.1}
];
export const WORLDS = {
  sky:{id:'sky',name:'Выше облаков',hub:'Стартовая площадка',towers:TOWERS},
  space:{id:'space',name:'Дальше звёзд',hub:'Орбитальная станция',towers:SPACE_TOWERS}
};
export const WORLD_GATE={x:7,y:0,z:12};
export const completedSkyTowers=save=>TOWERS.filter(t=>save.wins[t.id]>0).length;
export const canEnterWorld=(save,id)=>id==='sky'||(id==='space'&&completedSkyTowers(save)===3);
export function selectWorld(save,id){if(!canEnterWorld(save,id))return false;save.world=id;return true;}
export function worldGateAt(player){return player.y>=-.15&&player.y<2.8&&Math.abs(player.x-WORLD_GATE.x)<.95&&Math.abs(player.z-WORLD_GATE.z)<.6;}
export const SPRINGS = [
  {id:'basic',name:'Обычная пружинка',price:100,jump:9.2,speed:7.5,air:10,color:0x69b993,description:'Чуть выше прыжок, чуть ближе следующая платформа.',spec:'Высота прыжка +20%'},
  {id:'boost',name:'Усиленная пружинка',price:250,jump:10.1,speed:8,air:12,color:0xedae52,description:'Больше высоты и дальности для уверенных прыжков.',spec:'Высота +45% · дальность +35%'},
  {id:'pro',name:'Пружинка профи',price:500,jump:11.2,speed:8.5,air:19,color:0xa58ad6,description:'Самый высокий прыжок и точное управление в воздухе.',spec:'Высота +78% · усиленный контроль'}
];
export const GRAVITY=22, BASE_JUMP=8.4, BASE_SPEED=7;
export const HUB={x:0,y:0,z:11,radius:12,active:true,index:-1};
export const HUB_PORTALS=TOWERS.map((tower,i)=>({tower:tower.id,x:(i-1)*5.7,y:0,z:4}));
export function portalAt(player){
  if(player.y<-.15||player.y>2.35)return null;
  return HUB_PORTALS.find(p=>Math.abs(player.x-p.x)<.83&&Math.abs(player.z-p.z)<.55)??null;
}
export function freshSave(){return {version:2,world:'sky',points:0,owned:[],equipped:null,wins:{easy:0,medium:0,pro:0},spaceWins:{easy:0,medium:0,pro:0},sound:true};}
export function validateSave(raw){
  const value=freshSave();
  if(!raw || typeof raw!=='object')return value;
  value.points=Number.isSafeInteger(raw.points)&&raw.points>=0?raw.points:0;
  value.owned=[...new Set(Array.isArray(raw.owned)?raw.owned.filter(id=>SPRINGS.some(s=>s.id===id)):[])];
  value.equipped=value.owned.includes(raw.equipped)?raw.equipped:null;
  for(const t of TOWERS)value.wins[t.id]=Number.isSafeInteger(raw.wins?.[t.id])&&raw.wins[t.id]>=0?raw.wins[t.id]:0;
  for(const t of TOWERS)value.spaceWins[t.id]=Number.isSafeInteger(raw.spaceWins?.[t.id])&&raw.spaceWins[t.id]>=0?raw.spaceWins[t.id]:0;
  if(raw.world==='space'&&canEnterWorld(value,'space'))value.world='space';
  value.sound=raw.sound!==false;return value;
}
export function buySpring(save,id){
  const spring=SPRINGS.find(s=>s.id===id);
  if(!spring)return {ok:false,reason:'unknown'};
  if(save.owned.includes(id)){save.equipped=id;return {ok:true,purchased:false};}
  if(save.points<spring.price)return {ok:false,reason:'insufficient',missing:spring.price-save.points};
  save.points-=spring.price;save.owned.push(id);save.equipped=id;return {ok:true,purchased:true};
}
export function finishRun(save,run){
  if(!run||run.completed||run.progress<run.tower.steps)return false;
  const world=run.tower.world||'sky';
  if(!canEnterWorld(save,world))return false;
  run.completed=true;save.points+=run.tower.reward;(world==='space'?save.spaceWins:save.wins)[run.tower.id]++;return true;
}
export function makePlatforms(tower){
  return Array.from({length:tower.steps+1},(_,i)=>{
    const a=i*tower.angle;const checkpoint=i%tower.checkEvery===0||i===tower.steps;
    return {index:i,x:tower.x+Math.sin(a)*tower.radius,y:2+i*tower.rise,z:tower.z+Math.cos(a)*tower.radius,
      width:i===tower.steps?4:checkpoint?Math.max(3,tower.width):tower.width,depth:i===tower.steps?4:checkpoint?Math.max(3,tower.width):tower.width,
      checkpoint,moving:!checkpoint&&(tower.world==='space'||tower.id!=='easy')&&i%3===2,
      vanishing:!checkpoint&&(tower.id==='pro'||(tower.world==='space'&&tower.id==='medium'))&&i%4===3,
      hazard:!checkpoint&&(tower.world==='space'||tower.id!=='easy')&&i%(tower.world==='space'?4:6)===3,
      motionSpeed:tower.motionSpeed??(tower.width<2.1?1.65:.95),motionAmplitude:tower.motionAmplitude??(tower.width<2.1?.8:.55),
      vanishPeriod:tower.world==='space'?3.8:4.4,vanishVisible:tower.world==='space'?2.65:3.3,
      phase:i*.73,active:true};
  });
}
export function landingPlatform(platforms,player,previousY){
  if(player.vy>0)return null;
  return platforms.filter(p=>p.active&&previousY>=p.y-.025&&player.y<=p.y+.02&&(p.radius?Math.hypot(player.x-p.x,player.z-p.z)<p.radius-.15:Math.abs(player.x-p.x)<p.width/2+.2&&Math.abs(player.z-p.z)<p.depth/2+.2)).sort((a,b)=>b.y-a.y)[0]??null;
}
export function advancePlayer(player,dx,dz,dt,platforms,spring=null){
  const speed=spring?.speed||BASE_SPEED,accel=player.grounded?20:(spring?.air||9);
  const factor=1-Math.exp(-accel*dt);player.vx+=(dx*speed-player.vx)*factor;player.vz+=(dz*speed-player.vz)*factor;
  player.jumpBuffer=Math.max(0,player.jumpBuffer-dt);player.coyote=player.grounded?.1:Math.max(0,player.coyote-dt);
  let jumped=false;
  if(player.jumpBuffer>0&&player.coyote>0){player.vy=spring?.jump||BASE_JUMP;player.grounded=false;player.on=null;player.coyote=0;player.jumpBuffer=0;jumped=true;}
  const previousY=player.y;player.x+=player.vx*dt;player.z+=player.vz*dt;player.vy-=GRAVITY*dt;player.y+=player.vy*dt;
  const landed=landingPlatform(platforms,player,previousY);player.grounded=!!landed;
  if(landed){player.y=landed.y;player.vy=0;player.on=landed;}else player.on=null;
  return {landed,jumped,previousY};
}
