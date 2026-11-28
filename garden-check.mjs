import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  action, compatible, CROPS, EGGS, fairEnd, fairWeek, gardenSnapshot, level, market,
  newGarden, petOf, phenotype, plotCount, weather
} from './garden-core.mjs';

const start=Date.UTC(2026,10,28,14);
function play(owner='gardener', at=start) {
  let garden=newGarden(at,owner), sequence=0;
  return {
    get garden(){return garden;},
    do(type,props={},time=at) {
      const result=action(garden,{type,id:owner+'-op-'+(++sequence),at:time,...props});
      garden=result.garden;
      return result.payload;
    }
  };
}

test('Plants grow and are ready after time away, watering is single-use, and regrowth is bounded',()=>{
  const p=play();
  p.do('plant',{plot:0,seed:p.garden.seeds[6].id});
  const first=p.garden.slots[0];
  assert.throws(()=>p.do('harvest',{plot:0},first.ready-1),/more time/);
  p.do('water',{plot:0},start+1000);
  assert.ok(p.garden.slots[0].ready<first.ready);
  assert.throws(()=>p.do('water',{plot:0},start+2000),/enough water/);
  const late=start+12*3600000;
  const grow=p.garden.slots[0], expected=phenotype(grow,p.garden);
  assert.deepEqual(p.do('harvest',{plot:0},late).result,{...expected,at:late});
  assert.equal(p.garden.slots[0].n,1);
  assert.ok(p.garden.slots[0].ready>late);
  p.do('harvest',{plot:0},p.garden.slots[0].ready);
  p.do('harvest',{plot:0},p.garden.slots[0].ready);
  assert.equal(p.garden.slots[0],null);
  assert.equal(p.garden.produce.length,3);
});

test('Harvests retain lineage, mutations can be inherited, bulk sales protect mutated specimens',()=>{
  let stable=null;
  for(let i=0;i<200;i++) {
    const g=newGarden(start,'test');
    g.xp=40;
    const seed={...g.seeds[0],mutation:'vein',genes:{size:97,yield:71,color:52,vigor:49}};
    const one={id:'parent'+i,seed,n:0,started:start,ready:start+20000};
    const two={...one,id:one.id+'b',seed:g.seeds[4]};
    const a={...phenotype(one,g),at:start+20000};
    const b={...phenotype(two,g),at:start+20000};
    if(a.mutation!=='vein'||!a.heritable||b.mutation)continue;
    assert.ok(compatible(a,b));
    g.produce=[a,b];
    const crossed=action(g,{type:'cross',id:'cross-'+i,at:start+21000,a:a.id,b:b.id,label:'Copper Creek'}).garden;
    assert.equal(crossed.produce.length,0);
    assert.equal(crossed.seeds.at(-1).generation,2);
    const inherited=crossed.seeds.slice(-2).find(s=>s.mutation==='vein');
    if(!inherited)continue;
    assert.ok(inherited.parents.includes(a.id));
    assert.equal(inherited.label,'Copper Creek');
    stable=action(g,{type:'sellAll',at:start+22000,id:'sell'}).garden;
    assert.ok(stable.produce.some(p=>p.id===a.id));
    break;
  }
  assert.ok(stable);
});

test('Garden progression, egg hatching, garden snapshots, and fair weeks',()=>{
  const p=play();
  p.do('incubate',{egg:p.garden.eggs[0].id});
  assert.equal(p.garden.nest.ready,start+EGGS.meadow.time*1000);
  assert.throws(()=>p.do('hatch',{},start+5),/more time/);
  const pet=p.do('hatch',{},p.garden.nest.ready);
  assert.equal(petOf(p.garden).id,pet.id);
  assert.equal(p.garden.nest,null);
  const seeds=p.garden.seeds.slice(0,4);
  for(let i=0;i<seeds.length;i++)p.do('plant',{plot:i,seed:seeds[i].id},start+200000);
  const done=Math.max(...p.garden.slots.filter(Boolean).map(s=>s.ready));
  p.do('harvestReady',{},done);
  assert.ok(level(p.garden)>=2);
  assert.ok(petOf(p.garden).xp>0);
  assert.throws(()=>p.do('expand',{},done),/coins/);
  const harvest=p.garden.produce[0];
  p.do('display',{crop:harvest.id},done);
  const result=p.do('fair',{crop:harvest.id,contest:0},done);
  assert.equal(result.week,fairWeek(done));
  assert.equal(fairWeek(fairEnd(done)),result.week+1);
  assert.throws(()=>p.do('fair',{crop:harvest.id,contest:0},done),/current entry/);
  const scene=gardenSnapshot(p.garden,'player','Backyard');
  assert.equal(scene.display[0].id,harvest.id);
  assert.equal(scene.pet.species,pet.species);
  assert.deepEqual(Object.keys(scene).sort(),['decor','display','expansion','fair','level','name','owner','pet','slots','updated']);
  assert.equal(plotCount(p.garden),4);
});

test('Market selection rotates, and seeds keep their exact traits when gifted',()=>{
  const a=play('a'),b=play('b');
  assert.equal(market(a.garden,start).filter(x=>x.rare).length,1);
  assert.ok(market(a.garden,start).some(x=>x.id==='radish'&&!x.locked));
  assert.equal(weather(start).end>start,true);
  const id=a.garden.seeds[0].id;
  const seed=a.do('sendSeed',{seed:id});
  b.do('receiveSeed',{seed});
  assert.equal(a.garden.seeds.some(s=>s.id===id),false);
  assert.deepEqual(b.garden.seeds.at(-1),seed);
  assert.ok(CROPS[seed.crop]);
  assert.throws(()=>b.do('receiveSeed',{seed}),/can’t be added/);
});
