import {FISH,LIVESTOCK,animalPrice,animalWorth,applyHomestead,homestead,penOccupancy,productReady,townOrders} from './garden-homestead.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  action, compatible, CROPS, EGGS, PETS, EXPANSIONS, fairEnd, fairWeek, gardenSnapshot, level, market,
  newGarden, petOf, phenotype, plotCount, weather, seedGroups, previewSeed, seedInheritance, yardIds, YARD_LIMIT, pendingWeather, orders, ordersEnd, marketPayout, seedBonusChance, breedingLesson, awayReport, clubMatch, isShiny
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
  p.garden.coins=100;
  p.do('buy',{crop:'strawberry',qty:1});
  p.do('plant',{plot:0,seed:p.garden.seeds.at(-1).id});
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
    const seed={...g.seeds[0],mutation:'vein',genes:{size:97,yield:25,color:52,vigor:49}};
    const one={id:'parent'+i,seed,n:0,started:start,ready:start+20000};
    const two={...one,id:one.id+'b',seed:{...g.seeds[2],genes:{...g.seeds[2].genes,yield:25}}};
    const a={...phenotype(one,g),at:start+20000};
    const b={...phenotype(two,g),at:start+20000};
    if(a.mutation!=='vein'||!a.heritable||b.mutation)continue;
    assert.ok(compatible(a,b));
    g.produce=[a,b];
    const cross=action(g,{type:'cross',id:'cross-'+i,at:start+21000,a:a.id,b:b.id,label:'Copper Creek'});
    const crossed=cross.garden;
    assert.ok(cross.payload.length>=4&&cross.payload.length<=6);
    assert.deepEqual(cross.payload,crossed.seeds.slice(-cross.payload.length));
    assert.equal(crossed.produce.length,0);
    assert.equal(crossed.seeds.at(-1).generation,2);
    const inherited=cross.payload.find(s=>s.mutation==='vein');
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
  const seeds=p.garden.seeds.slice();
  let done=start+EGGS.meadow.time*1000+1000;
  for(const seed of seeds){
    p.do('plant',{plot:0,seed:seed.id},done);
    done=p.garden.slots[0].ready;
    p.do('harvestReady',{},done);
  }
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
  assert.deepEqual(Object.keys(scene).sort(),['decor','display','expansion','fair','farmAnimals','level','name','owner','pet','roamingPets','slots','updated']);
  assert.equal(plotCount(p.garden),1);
  p.garden.coins=1600;
  p.do('expand',{},done);
  assert.equal(plotCount(p.garden),2);
  p.do('expand',{},done);
  assert.equal(plotCount(p.garden),3);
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
  assert.equal(group.seeds.length,3);
  assert.equal(group.bred,1);
  const info=previewSeed(special,p.garden);
  assert.ok(info.growth<info.baseGrowth);
  assert.ok(info.sizeChange>0&&info.colossal);
  assert.equal(info.extraChance,32);
  assert.equal(info.returnChance,79);
  assert.deepEqual(seedInheritance({mutation:'vein',heritable:true},null,p.garden),{mutations:['vein'],chance:.54});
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

test('Online weather gives a ripe plant one roll per window and different mutations stack',()=>{
  const now=start-86400000;
  const p=play('weather',now);
  p.do('plant',{plot:0,seed:p.garden.seeds[0].id},now);
  const ready=p.garden.slots[0].ready;
  assert.ok(phenotype(p.garden.slots[0],p.garden).mutations.length<=1);
  const hits=[];
  for(let t=ready+720000;t<=ready+720000*150;t+=720000){
    if(!pendingWeather(p.garden,t))continue;
    hits.push(...p.do('weatherPulse',{},t));
    assert.equal(pendingWeather(p.garden,t),false);
    assert.equal(p.do('weatherPulse',{},t).length,0);
    if(hits.length>=2)break;
  }
  assert.ok(hits.length>=2);
  const harvest=p.do('harvest',{plot:0},p.garden.updated).result;
  for(const {mutation} of hits)assert.ok(harvest.mutations.includes(mutation));
  assert.equal(p.garden.journal.radish.record.value,harvest.unit);
});

test('Seed saving uses one picked crop and leaves the other crop in a doubled harvest',()=>{
  const p=play();
  p.do('plant',{plot:0,seed:p.garden.seeds[0].id});
  const harvest=p.do('harvest',{plot:0},p.garden.slots[0].ready).result;
  p.garden.produce[0]={...harvest,count:2,value:harvest.unit*2};
  const made=p.do('saveSeed',{a:harvest.id},harvest.at);
  assert.ok(made.length===2||made.length===3);
  assert.ok(made.every(seed=>seed.crop===harvest.crop));
  assert.equal(p.garden.produce[0].count,1);
  assert.equal(p.garden.produce[0].value,harvest.unit);
});

test('Prices rise per bed, crop times span hours, and rare pets have weighted odds',()=>{
  assert.equal(EXPANSIONS.length,24);
  assert.ok(EXPANSIONS.every((e,i)=>e.count===i+1&&(!i||e.cost>EXPANSIONS[i-1].cost)));
  assert.ok(EXPANSIONS.at(-1).cost>=1_000_000);
  assert.ok(Object.keys(CROPS).length>=35);
  assert.ok(Object.keys(PETS).length>=25);
  assert.ok(Object.values(EGGS).some(egg=>egg.odds.some(chance=>chance<.1)));
  for(const egg of Object.values(EGGS)){
    assert.ok(Math.abs(egg.odds.reduce((a,b)=>a+b,0)-100)<1e-8);
    assert.ok(egg.species.every(id=>PETS[id]));
  }
  const p=play();
  const before=orders(p.garden,start);
  assert.notEqual(orders(p.garden,ordersEnd(start))[0].id,before[0].id);
  const seed=p.garden.seeds[0];
  p.do('compost',{plot:0},start);
  p.do('plant',{plot:0,seed:seed.id},start);
  assert.ok(p.garden.slots[0].ready-start<previewSeed(seed,p.garden).growth);
});

test('Selling a pet removes it from the yard, buys go to storage, and sellers pay commission',()=>{
  const seller=play('seller'), buyer=play('buyer');
  seller.do('incubate',{egg:seller.garden.eggs[0].id});
  const pet=seller.do('hatch',{},seller.garden.nest.ready);
  const asset=seller.do('marketList',{kind:'pet',item:pet.id,price:23});
  assert.equal(seller.garden.pet,null);
  assert.equal(seller.garden.pets.length,0);
  buyer.do('marketBuy',{kind:'pet',asset,price:23});
  assert.equal(buyer.garden.coins,23);
  assert.equal(buyer.garden.pets[0].id,pet.id);
  assert.deepEqual(yardIds(buyer.garden),[]);
  seller.do('marketClaim',{price:23});
  assert.equal(seller.garden.coins,46+marketPayout(23));
  assert.throws(()=>seller.do('marketClaim',{price:23}),/already been handled/);
});

test('Seed output is at least two, pets improve the same bonus roll, and the lesson follows a homebred seed',()=>{
  const p=play('sam');
  p.do('plant',{plot:0,seed:p.garden.seeds[0].id});
  const harvest=p.do('harvest',{plot:0},p.garden.slots[0].ready).result;
  const g=p.garden, withPet=structuredClone(g);
  withPet.pets.push({id:'bee',species:'bee',xp:125});withPet.pet='bee';
  assert.equal(seedBonusChance(g),.25);
  assert.ok(seedBonusChance(withPet)>.25);
  let boosted=false,lucky=false;
  for(let i=0;i<150;i++){
    const op={type:'saveSeed',a:harvest.id,owner:'sam',id:'extraction-'+i,at:harvest.at};
    const base=action(g,op).payload.length,petted=action(withPet,op).payload.length;
    assert.ok(base===2||base===3);
    assert.ok(petted>=base&&petted<=3);
    boosted||=petted>base;lucky||=base===3;
  }
  assert.ok(boosted&&lucky);
  const [seed]=p.do('saveSeed',{a:harvest.id},harvest.at);
  assert.equal(seed.bredBy,'sam');
  assert.ok(breedingLesson(p.garden,'save'));
  p.do('breedingLesson',{task:'save'},harvest.at);
  assert.throws(()=>p.do('breedingLesson',{task:'save'},harvest.at),/already/);
  p.do('plant',{plot:0,seed:seed.id},harvest.at);
  p.do('harvest',{plot:0},p.garden.slots[0].ready);
  assert.ok(breedingLesson(p.garden,'grow'));
});

test('A storm hold excludes bulk picking, an away report spots ripening, and manual picking remains available',()=>{
  const p=play();
  p.garden.coins=500;
  p.do('expand');
  p.do('plant',{plot:0,seed:p.garden.seeds[0].id});
  p.do('plant',{plot:1,seed:p.garden.seeds[0].id});
  const now=start+125000;
  assert.equal(awayReport(p.garden,start,now).ripe.length,2);
  assert.ok(weather(now).upcoming[1].starts>weather(now).upcoming[0].starts);
  p.do('holdCrop',{plot:0},now);
  const picked=p.do('harvestReady',{},now);
  assert.deepEqual(picked.map(x=>x.plot),[1]);
  assert.ok(p.garden.slots[0].hold);
  const pickedHeld=p.do('harvest',{plot:0},now).result;
  assert.ok(clubMatch(pickedHeld,'roots'));
});

test('Shiny can hatch in an ordinary egg and stays with the pet in visits and the shop',()=>{
  const g=newGarden(start,'gardener');
  let shiny;
  for(let i=0;i<1500&&!shiny;i++){
    g.nest={id:'meadow-'+i,type:'meadow',ready:start};
    const h=action(g,{type:'hatch',at:start,id:'hatched'});
    if(isShiny(h.payload))shiny=h;
  }
  assert.ok(shiny);
  assert.equal(gardenSnapshot(shiny.garden,'gardener','Garden').pet.variant,'shiny');
  const sale=action(shiny.garden,{type:'marketList',kind:'pet',item:shiny.payload.id,price:15,at:start,id:'listing'});
  let buyer=newGarden(start,'buyer');
  buyer=action(buyer,{type:'marketBuy',kind:'pet',asset:sale.payload,price:15,at:start,id:'buy'}).garden;
  assert.ok(isShiny(buyer.pets[0]));
});

test('Barnyard economics reserve baby space and pass down traits and shiny variants',()=>{
  const p=play();
  p.garden.coins=50000;
  const h=homestead(p.garden);
  for(const [id,price] of Object.entries({chicken:250,pig:2500,sheep:6000,cow:10000})){
    assert.equal(animalPrice(h,id),price);
  }
  const hen=p.do('buyAnimal',{species:'chicken',sex:'female'});
  assert.equal(animalPrice(homestead(p.garden),'chicken'),315);
  const rooster=p.do('buyAnimal',{species:'chicken',sex:'male'});
  p.do('breedAnimal',{animal:hen.id,father:rooster.id});
  assert.equal(penOccupancy(p.garden.homestead,'chicken'),3);
  assert.throws(()=>p.do('buyAnimal',{species:'chicken',sex:'female'}),/pen is full/);
  const pregnant=p.garden.homestead.animals[0].pregnancy;
  assert.throws(()=>p.do('birthAnimal',{animal:hen.id}),/still on the way/);
  const chick=p.do('birthAnimal',{animal:hen.id},pregnant.ready);
  assert.equal(chick.generation,2);
  assert.deepEqual(chick.parents,[hen.id,rooster.id]);
  assert.ok(chick.matureAt>pregnant.ready);
  assert.ok(animalWorth({...chick,shiny:true},chick.matureAt)>3*animalWorth(chick,chick.matureAt));
  const soldPrice=animalWorth(chick,pregnant.ready);
  const before=p.garden.coins;
  p.do('sellAnimal',{animal:chick.id},pregnant.ready);
  assert.equal(p.garden.coins,before+soldPrice);
  assert.equal(productReady(rooster,rooster.productAt),0);
  p.do('collectAnimal',{animal:hen.id},hen.productAt+20*60_000);
  const order=townOrders(p.garden.homestead,hen.productAt+20*60_000).find(o=>o.id.endsWith('-eggs'));
  p.do('fillTown',{order:order.id},hen.productAt+20*60_000);
  assert.throws(()=>p.do('fillTown',{order:order.id},hen.productAt+20*60_000),/no longer ready/);
  const save=newGarden(start,'shiny-chicks');
  save.coins=2000;
  const op=(type,detail,roll=.0)=>applyHomestead(save,{type,at:start,id:type+'-'+save.homestead?.animals.length,...detail},()=>roll);
  const a=op('buyAnimal',{species:'chicken',sex:'female'}).payload;
  const b=op('buyAnimal',{species:'chicken',sex:'male'}).payload;
  op('breedAnimal',{animal:a.id,father:b.id});
  assert.equal(a.pregnancy.child.shiny,true);
  assert.equal(Object.keys(LIVESTOCK).length,6);
});

test('Creek records retain both extremes after sale and town orders use cheaper fish first',()=>{
  const g=newGarden(start,'creek-catches');
  const cast=(at,id,rolls)=>applyHomestead(g,{type:'catchFish',at,id,skill:1},()=>rolls.shift()).payload;
  const first=cast(start,'one',[.001,.1,.4]);
  const tiny=cast(start+1000,'two',[.001,.1,.01]);
  const trophy=cast(start+2000,'three',[.001,.0001,.8]);
  const ghost=cast(start+3000,'four',[.99999,.0001,.8]);
  cast(start+4000,'five',[.001,.1,.2]);
  assert.equal(Object.keys(FISH).length,10);
  assert.equal(first.species,'shiner');
  assert.equal(g.homestead.records.shiner.small.weight,tiny.weight);
  assert.equal(g.homestead.records.shiner.big.weight,trophy.weight);
  assert.equal(ghost.species,'ghost');
  assert.ok(ghost.trophy&&ghost.value>5000);
  assert.throws(()=>cast(start+4100,'too-fast',[0,0,0]),/moment/);
  const order=townOrders(g.homestead,start+5000).find(o=>o.id.endsWith('-fish'));
  applyHomestead(g,{type:'fillTown',at:start+5000,order:order.id});
  assert.deepEqual(g.homestead.fish.map(f=>f.id),[ghost.id]);
  applyHomestead(g,{type:'sellFish',at:start+5000,fish:ghost.id});
  assert.equal(g.homestead.fish.length,0);
  assert.equal(g.homestead.records.ghost.big.weight,ghost.weight);
});
