import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  action, compatible, CROPS, EGGS, fairEnd, fairWeek, gardenSnapshot, level, market,
  newGarden, petOf, phenotype, plotCount, weather, seedGroups, previewSeed, seedInheritance, yardIds, YARD_LIMIT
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
    const cross=action(g,{type:'cross',id:'cross-'+i,at:start+21000,a:a.id,b:b.id,label:'Copper Creek'});
    const crossed=cross.garden;
    assert.equal(cross.payload.length,2);
    assert.deepEqual(cross.payload,crossed.seeds.slice(-2));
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
  assert.deepEqual(Object.keys(scene).sort(),['decor','display','expansion','fair','level','name','owner','pet','roamingPets','slots','updated']);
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

test('Seed counts include bred varieties and the preview comes from growth and harvest rules',()=>{
  const p=play();
  const plain=p.garden.seeds[0];
  const special={...plain,id:'line-1',generation:2,mutation:'vein',genes:{size:98,yield:96,vigor:93,color:57}};
  p.do('receiveSeed',{seed:special});
  const group=seedGroups(p.garden.seeds).find(g=>g.crop==='radish');
  assert.equal(group.seeds.length,5);
  assert.equal(group.bred,1);
  const info=previewSeed(special,p.garden);
  assert.ok(info.growth<info.baseGrowth);
  assert.ok(info.sizeChange>0&&info.colossal);
  assert.equal(info.extraChance,32);
  assert.equal(info.returnChance,79);
  assert.deepEqual(seedInheritance({mutation:'vein',heritable:true},null,p.garden),{mutations:['vein'],chance:.6});
  p.do('plant',{plot:0,seed:special.id});
  assert.equal(p.garden.slots[0].ready-start,info.growth);
});

test('Older pet saves migrate, the yard holds six, and the companion stays within the cap',()=>{
  const g=newGarden(start);
  delete g.yardPets;
  g.pets=Array.from({length:7},(_,i)=>({id:'pet-'+i,species:'bee',coat:i%6,mark:i%4,name:'',xp:0,hatched:start}));
  g.pet='pet-6';
  assert.equal(yardIds(g).length,YARD_LIMIT);
  assert.equal(yardIds(g)[0],g.pet);
  const mutate=(garden,type,props)=>action(garden,{type,id:type,at:start,...props}).garden;
  assert.throws(()=>mutate(g,'equip',{pet:'pet-5'}),/Six pets/);
  let save=mutate(g,'movePet',{pet:'pet-0',out:false});
  save=mutate(save,'equip',{pet:'pet-5'});
  assert.equal(save.pet,'pet-5');
  assert.equal(yardIds(save).length,YARD_LIMIT);
  assert.ok(yardIds(save).includes('pet-6'));
  const snapshot=gardenSnapshot(save,'test','Garden');
  assert.equal(snapshot.roamingPets.length,5);
  assert.equal(snapshot.pet.id,'pet-5');
  save=mutate(save,'movePet',{pet:'pet-5',out:false});
  assert.equal(save.pet,null);
  save=mutate(save,'movePet',{pet:'pet-0',out:true});
  assert.equal(yardIds(save).length,YARD_LIMIT);
  save=mutate(save,'incubate',{egg:save.eggs[0].id});
  const hatched=action(save,{type:'hatch',at:save.nest.ready,id:'hatch'}).garden;
  assert.equal(hatched.pets.length,8);
  assert.equal(yardIds(hatched).length,6);
  assert.equal(hatched.pet,null);
});
