import test from 'node:test';
import assert from 'node:assert/strict';
import {TOWERS,SPACE_TOWERS,SPRINGS,HUB,HUB_PORTALS,WORLD_GATE,portalAt,worldGateAt,completedSkyTowers,canEnterWorld,selectWorld,freshSave,validateSave,buySpring,finishRun,makePlatforms,landingPlatform,advancePlayer} from '../dist/rules.js';

test('Every consecutive jump on all six routes is reachable with no spring',()=>{
  for(const tower of [...TOWERS,...SPACE_TOWERS]){const platforms=makePlatforms(tower);
    for(let i=0;i<platforms.length-1;i++){
      const start=platforms[i],target=platforms[i+1];
      const p={x:start.x,y:start.y,z:start.z,vx:0,vz:0,vy:0,grounded:true,coyote:.1,jumpBuffer:.14,on:start};
      let landed=null;
      for(let frame=0;frame<160;frame++){
        const dx=target.x-p.x,dz=target.z-p.z,distance=Math.hypot(dx,dz);const input=Math.min(1,distance*1.5);
        const result=advancePlayer(p,distance?dx/distance*input:0,distance?dz/distance*input:0,1/120,[start,target]);
        if(result.landed===target){landed=target;break;}
      }
      assert.equal(landed,target,`${tower.world||'sky'}/${tower.id}: jump ${i} → ${i+1} must be possible`);
    }
  }
});
test('A full climb pays once; repeat climbs pay separately',()=>{
  const save=freshSave();
  for(const tower of TOWERS){const run={tower,progress:0,completed:false};assert.equal(finishRun(save,run),false);run.progress=tower.steps;assert.equal(finishRun(save,run),true);assert.equal(finishRun(save,run),false);}
  assert.equal(save.points,350);assert.deepEqual(save.wins,{easy:1,medium:1,pro:1});
  assert.equal(finishRun(save,{tower:TOWERS[0],progress:16,completed:false}),true);assert.equal(save.points,400);
});
test('Purchases reject insufficient funds, debit once, and equip owned springs for free',()=>{
  const save=freshSave();assert.deepEqual(buySpring(save,'basic'),{ok:false,reason:'insufficient',missing:100});assert.equal(save.points,0);
  save.points=850;
  for(const spring of SPRINGS)assert.equal(buySpring(save,spring.id).ok,true);
  assert.equal(save.points,0);assert.equal(save.equipped,'pro');assert.equal(buySpring(save,'basic').purchased,false);assert.equal(save.points,0);assert.equal(save.equipped,'basic');
  assert.deepEqual(validateSave(JSON.parse(JSON.stringify(save))),save);
});
test('Malformed saved progress recovers safely',()=>{
  const save=validateSave({points:-100,owned:['hacked','basic','basic'],equipped:'pro',wins:{pro:-2}});
  assert.equal(save.points,0);assert.deepEqual(save.owned,['basic']);assert.equal(save.equipped,null);assert.equal(save.wins.pro,0);
});
test('Vanished platforms and upward crossings never count as landings',()=>{
  const platform={x:0,y:1,z:0,width:3,depth:3,active:false};
  assert.equal(landingPlatform([platform],{x:0,y:.9,z:0,vy:-1},1.1),null);platform.active=true;
  assert.equal(landingPlatform([platform],{x:0,y:.9,z:0,vy:1},1.1),null);
  assert.equal(landingPlatform([platform],{x:0,y:.9,z:0,vy:-1},1.1),platform);
});
test('Standing, jumping and walking off use the actual shared physics',()=>{
  const platform={x:0,y:0,z:0,width:3,depth:3,active:true};
  const p={x:0,y:0,z:0,vx:0,vy:0,vz:0,grounded:true,coyote:0,jumpBuffer:0,on:platform};
  for(let i=0;i<240;i++)advancePlayer(p,0,0,1/120,[platform]);assert.equal(p.y,0);assert.equal(p.grounded,true);
  p.jumpBuffer=.14;assert.equal(advancePlayer(p,0,0,1/120,[platform]).jumped,true);assert.ok(p.y>0);
  for(let i=0;i<120;i++)advancePlayer(p,0,0,1/120,[platform]);assert.equal(p.y,0);
  for(let i=0;i<120;i++)advancePlayer(p,1,0,1/120,[platform]);assert.ok(p.y<0);assert.equal(p.grounded,false);
});
test('Walking from the hub spawn reaches each actual portal without falling',()=>{
  for(const portal of HUB_PORTALS){
    const p={x:0,y:0,z:12,vx:0,vy:0,vz:0,grounded:true,coyote:0,jumpBuffer:0,on:HUB};
    let entered=null;
    for(let frame=0;frame<500;frame++){
      const dx=portal.x-p.x,dz=portal.z-p.z,distance=Math.hypot(dx,dz),strength=Math.min(1,distance*1.5);
      advancePlayer(p,dx/distance*strength,dz/distance*strength,1/120,[HUB]);
      assert.equal(p.y,0,'Walk remains on the visible hub floor');
      entered=portalAt(p);if(entered)break;
    }
    assert.equal(entered?.tower,portal.tower);
  }
});
test('The circular island supports its outer edge and rejects ground beyond it',()=>{
  assert.equal(landingPlatform([HUB],{x:10,y:-.01,z:14,vy:-1},.01),HUB);
  assert.equal(landingPlatform([HUB],{x:11,y:-.01,z:22,vy:-1},.01),null);
});
test('Portals only activate in their doorway and at the correct height',()=>{
  assert.equal(portalAt({x:0,y:0,z:4})?.tower,'medium');
  assert.equal(portalAt({x:0,y:-2,z:4}),null);
  assert.equal(portalAt({x:0,y:4,z:4}),null);
  assert.equal(portalAt({x:1.5,y:0,z:4}),null);
});

test('Space unlocks only after all three distinct sky towers, persists, and cannot be selected early',()=>{
  const save=freshSave();assert.equal(selectWorld(save,'space'),false);assert.equal(save.world,'sky');
  const win=tower=>finishRun(save,{tower,progress:tower.steps});
  for(let i=0;i<3;i++)win(TOWERS[0]);
  assert.equal(completedSkyTowers(save),1);assert.equal(canEnterWorld(save,'space'),false);
  win(TOWERS[1]);assert.equal(selectWorld(save,'space'),false);
  win(TOWERS[2]);assert.equal(canEnterWorld(save,'space'),true);assert.equal(selectWorld(save,'space'),true);
  assert.equal(validateSave(JSON.parse(JSON.stringify(save))).world,'space');assert.equal(selectWorld(save,'unknown'),false);
});

test('Old saves retain earned points, spring purchases, sky victories and the resulting unlock',()=>{
  const old={version:1,points:475,owned:['basic','boost'],equipped:'boost',wins:{easy:2,medium:1,pro:1},sound:false};
  const migrated=validateSave(old);
  for(const key of ['points','owned','equipped','wins','sound'])assert.deepEqual(migrated[key],old[key]);
  assert.deepEqual(migrated.spaceWins,{easy:0,medium:0,pro:0});assert.equal(canEnterWorld(migrated,'space'),true);
  assert.equal(validateSave({world:'space',spaceWins:{pro:4}}).world,'sky');
});

test('Worlds have separate victories and a shared wallet and equipment, with one payout per run',()=>{
  const save=freshSave();assert.equal(finishRun(save,{tower:SPACE_TOWERS[0],progress:20}),false);
  for(const tower of TOWERS)finishRun(save,{tower,progress:tower.steps});
  buySpring(save,'boost');assert.equal(save.points,100);selectWorld(save,'space');
  for(const tower of SPACE_TOWERS){const run={tower,progress:tower.steps};assert.equal(finishRun(save,run),true);assert.equal(finishRun(save,run),false);}
  assert.equal(save.points,800);assert.deepEqual(save.wins,{easy:1,medium:1,pro:1});assert.deepEqual(save.spaceWins,{easy:1,medium:1,pro:1});
  selectWorld(save,'sky');assert.equal(save.equipped,'boost');assert.deepEqual(save.owned,['boost']);assert.equal(save.points,800);
  assert.deepEqual(validateSave(JSON.parse(JSON.stringify(save))),save);
});

test('Every space route is longer, narrower and adds hazards without moving checkpoints',()=>{
  for(const [i,tower] of SPACE_TOWERS.entries()){
    const original=TOWERS[i],platforms=makePlatforms(tower),first=makePlatforms(original);
    assert.ok(tower.steps>original.steps&&tower.width<original.width&&tower.rise>original.rise&&tower.reward>original.reward);
    assert.ok(platforms.filter(p=>p.hazard).length>first.filter(p=>p.hazard).length);
    assert.ok(platforms.some(p=>p.moving));
    assert.ok(platforms.filter(p=>p.checkpoint).every(p=>!p.moving&&!p.hazard&&!p.vanishing));
  }
});

test('The world gate is reachable on foot and cannot trigger above or below the station',()=>{
  const p={x:0,y:0,z:12,vx:0,vy:0,vz:0,grounded:true,coyote:0,jumpBuffer:0,on:HUB};
  for(let i=0;i<180&&!worldGateAt(p);i++)advancePlayer(p,1,0,1/120,[HUB]);
  assert.equal(worldGateAt(p),true);assert.equal(p.y,0);
  assert.equal(worldGateAt({...WORLD_GATE,y:4}),false);assert.equal(worldGateAt({...WORLD_GATE,y:-2}),false);
});
