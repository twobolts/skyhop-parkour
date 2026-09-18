import test from 'node:test';
import assert from 'node:assert/strict';
import {TOWERS,SPRINGS,freshSave,validateSave,buySpring,finishRun,makePlatforms,landingPlatform,advancePlayer} from '../dist/rules.js';

test('Every consecutive jump on all three routes is reachable with no spring',()=>{
  for(const tower of TOWERS){const platforms=makePlatforms(tower);
    for(let i=0;i<platforms.length-1;i++){
      const start=platforms[i],target=platforms[i+1];
      const p={x:start.x,y:start.y,z:start.z,vx:0,vz:0,vy:0,grounded:true,coyote:.1,jumpBuffer:.14,on:start};
      let landed=null;
      for(let frame=0;frame<160;frame++){
        const dx=target.x-p.x,dz=target.z-p.z,distance=Math.hypot(dx,dz);const input=Math.min(1,distance*1.5);
        const result=advancePlayer(p,distance?dx/distance*input:0,distance?dz/distance*input:0,1/120,[start,target]);
        if(result.landed===target){landed=target;break;}
      }
      assert.equal(landed,target,`${tower.id}: jump ${i} → ${i+1} must be possible`);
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
