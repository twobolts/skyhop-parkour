export const TOWERS = [
  { id:'easy', name:'Лёгкий старт', label:'Паркур лёгкой сложности', difficulty:'ЛЁГКАЯ БАШНЯ', color:0x63bf91, dark:'#358568', soft:'#e0f3e7', x:-24,z:-17,steps:16,reward:50,radius:5.2,rise:1.1,angle:.58,width:2.8,checkEvery:4 },
  { id:'medium', name:'Поймай ритм', label:'Паркур средней сложности', difficulty:'СРЕДНЯЯ БАШНЯ', color:0xf0c562, dark:'#af8429',soft:'#fff0cb', x:0,z:-26,steps:20,reward:100,radius:5.5,rise:1.2,angle:.62,width:2.35,checkEvery:5 },
  { id:'pro', name:'Только вверх', label:'Паркур для профи', difficulty:'БАШНЯ ДЛЯ ПРОФИ', color:0xeb939a,dark:'#c15a66',soft:'#ffe4e4',x:24,z:-17,steps:24,reward:200,radius:5.6,rise:1.27,angle:.66,width:1.95,checkEvery:8 }
];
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
export function freshSave(){return {version:1,points:0,owned:[],equipped:null,wins:{easy:0,medium:0,pro:0},sound:true};}
export function validateSave(raw){
  const value=freshSave();
  if(!raw || typeof raw!=='object')return value;
  value.points=Number.isSafeInteger(raw.points)&&raw.points>=0?raw.points:0;
  value.owned=[...new Set(Array.isArray(raw.owned)?raw.owned.filter(id=>SPRINGS.some(s=>s.id===id)):[])];
  value.equipped=value.owned.includes(raw.equipped)?raw.equipped:null;
  for(const t of TOWERS)value.wins[t.id]=Number.isSafeInteger(raw.wins?.[t.id])&&raw.wins[t.id]>=0?raw.wins[t.id]:0;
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
  run.completed=true;save.points+=run.tower.reward;save.wins[run.tower.id]++;return true;
}
export function makePlatforms(tower){
  return Array.from({length:tower.steps+1},(_,i)=>{
    const a=i*tower.angle;const checkpoint=i%tower.checkEvery===0||i===tower.steps;
    return {index:i,x:tower.x+Math.sin(a)*tower.radius,y:2+i*tower.rise,z:tower.z+Math.cos(a)*tower.radius,
      width:i===tower.steps?4:checkpoint?Math.max(3,tower.width):tower.width,depth:i===tower.steps?4:checkpoint?Math.max(3,tower.width):tower.width,
      checkpoint,moving:!checkpoint&&tower.id!=='easy'&&i%3===2,vanishing:!checkpoint&&tower.id==='pro'&&i%4===3,
      hazard:!checkpoint&&tower.id!=='easy'&&i%6===3,phase:i*.73,active:true};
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
