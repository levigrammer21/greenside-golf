import {CHRISTMAS_START, CHRISTMAS_END, christmasOpen, christmasDay, winterState, WINTER_MARKET} from "./garden-holiday.mjs";
import {incubatorNests, INCUBATOR_PRICES} from "./garden-incubators.mjs";
import {BUILD_GRID, bedSite, layoutBeds, unplacedBeds, freeBedSquares, gridPieces, placementConflict} from "./garden-landscape.mjs";
import {encounter} from "./garden-tackle.mjs";
import {advancedTasks} from "./garden-quest-progress.mjs";
import {FAIR_BEGINS,roundEnds,fairEvents,fairScore,fairEndgame,fairStandings} from "./garden-endgame.mjs";
import {farmFigures} from './garden-farm-map.mjs';
import {PET_MOTION,advancePetMotion,branchBend,newPetMotion,petPose} from './garden-motion.mjs';
import {CROP_SPRITES,PET_SPRITES} from './garden-sprites.mjs';
import {familyTree,lineScene,pasture,recentSales,farmScene} from "./garden-homestead.mjs";
import {HANDS,crewDose,handActive,pendingCrew} from "./garden-crew.mjs";
import {STALKS,stalkTick,stalkClose,stalkPrice,stalkHolding,tradeQuote} from "./garden-stalks.mjs";
import {FISH,LIVESTOCK,animalPrice,animalTitle,animalWorth,animalGenetics,applyHomestead,homestead,penOccupancy,productReady,townOrders} from './garden-homestead.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GardenStore} from './garden-store.mjs';
import {STORAGE_LIMIT,stockItems} from './garden-inventory.mjs';
import {
  action, compatible, cycle, random, MUTATIONS, FERTILIZERS, seedBuyback, ordinarySeed, spareSeedIds, uniqueSeedReason, CROPS, EGGS, PETS, EXPANSIONS, fairEnd, fairWeek, gardenSnapshot, level, market,
  newGarden, petOf, phenotype, plotCount, weather, winterWeather, seedGroups, previewSeed, seedInheritance, yardIds, YARD_LIMIT, pendingWeather, orders, ordersEnd, marketPayout, seedBonusChance, breedingLesson, awayReport, clubMatch, isShiny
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

test('A seed star skips quick common selection and remains independent of the sale lock',()=>{
  const p=play('starred-test'), seed=p.garden.seeds[0];
  assert.throws(()=>p.do('starSeed',{seed:seed.id,starred:'yes'}),/Choose whether/);
  p.do('starSeed',{seed:seed.id,starred:true});
  assert.equal(p.garden.seeds.find(s=>s.id===seed.id).starred,true);
  assert.equal(spareSeedIds(p.garden.seeds).has(seed.id),false);
  p.do('moveStock',{kind:'seed',stored:false,items:[seed.id]});
  p.do('moveStock',{kind:'seed',stored:true,items:[seed.id]});
  assert.equal(p.garden.seeds.find(s=>s.id===seed.id).starred,true);
  p.do('sellSeeds',{seeds:[seed.id]});
  assert.equal(p.garden.seeds.some(s=>s.id===seed.id),false);
});

test('Holiday skies grant exclusive mutations only during the season, with one gift per Santa flyover',()=>{
  const windows=[];
  for(let at=CHRISTMAS_START;at<CHRISTMAS_END;at+=12*60_000)windows.push([at,winterWeather(at)]);
  const santaWindows=windows.filter(([,sky])=>sky?.id==='santa');
  assert.ok(santaWindows.length>0&&santaWindows.length<24);
  assert.equal(winterWeather(CHRISTMAS_START-1),null);
  assert.equal(winterWeather(CHRISTMAS_END),null);
  assert.equal(WINTER_MARKET.winterEgg.price,52);
  const [at,santa]=santaWindows[0], p=play('santa-test',at);
  p.garden.coins=500;
  p.do('expand');
  p.do('placeBed',{plot:1,site:freeBedSquares(p.garden,plotCount(p.garden))[0].i});
  p.do('plant',{plot:0,seed:p.garden.seeds[0].id});
  p.do('plant',{plot:1,seed:p.garden.seeds[0].id});
  assert.ok(pendingWeather(p.garden,at));
  const grants=p.do('weatherPulse').filter(hit=>hit.mutation===santa.mutation);
  assert.equal(grants.length,1);
  assert.equal(p.do('weatherPulse',{},at+1).filter(hit=>hit.mutation===santa.mutation).length,0);
  assert.equal(pendingWeather(p.garden,at+1),false);
  const plant=p.garden.slots[grants[0].plot];
  const plain=phenotype({...plant,weatherHits:[]},p.garden), gift=phenotype(plant,p.garden);
  assert.ok(gift.weight>plain.weight*2);
  assert.ok(gift.value>plain.value*12);
  for(const id of ['snow','candy']){
    const [time,sky]=windows.find(([,event])=>event?.id===id);
    const q=play('weather-'+id,time);
    q.do('plant',{plot:0,seed:q.garden.seeds[0].id});
    const crop=q.garden.slots[0];
    while(random('winter-presence:'+crop.id+':'+crop.n+':'+sky.slot)()>=sky.chance)crop.id+='x';
    assert.ok(q.do('weatherPulse').some(hit=>hit.mutation===sky.mutation));
    assert.equal(q.garden.slots[0].seenWinter,sky.slot);
    assert.equal(gardenSnapshot(q.garden,'weather-'+id,'Garden').slots[0].seenWinter,undefined);
    assert.ok(!q.do('weatherPulse',{},time+1).some(hit=>hit.mutation===sky.mutation));
  }
});

test('Cloud saves only publish when the garden visit changes',()=>{
  const store=new GardenStore({identity:{uid:'gardener'},user:{name:'The Garden'},doc:path=>path});
  const saved=newGarden(start,'gardener'), p=play();
  const writes=new Map(), tx={set:(path,data)=>writes.set(path,structuredClone(data))};
  store.write(tx,saved,null);
  assert.equal(writes.size,2);
  const previous=writes.get(store.saveRef());
  const privateUpdate={...previous,coins:previous.coins+25,updated:start+1000};
  writes.clear();
  store.write(tx,privateUpdate,previous);
  assert.deepEqual([...writes.keys()],[store.saveRef()]);
  assert.equal(writes.get(store.saveRef()).coins,privateUpdate.coins);

  p.do('plant',{plot:0,seed:p.garden.seeds[0].id});
  const planted={...p.garden,sceneName:store.name};
  store.write(tx,planted,privateUpdate);
  assert.equal(writes.get(store.sceneRef()).slots[0].seed.id,planted.slots[0].seed.id);
  assert.equal(writes.get(store.sceneRef()).slots[0].seenWeather,undefined);

  const weatherCheck=structuredClone(planted);
  weatherCheck.slots[0].seenWeather=cycle(start);
  writes.clear();
  store.write(tx,weatherCheck,planted);
  assert.deepEqual([...writes.keys()],[store.saveRef()]);
  assert.equal(writes.get(store.saveRef()).slots[0].seenWeather,cycle(start));
  const weatherHit=structuredClone(weatherCheck);
  weatherHit.slots[0].weatherHits=['dewdrop'];
  store.write(tx,weatherHit,weatherCheck);
  assert.deepEqual(writes.get(store.sceneRef()).slots[0].weatherHits,['dewdrop']);

  store.name='New Garden Name';
  store.write(tx,structuredClone(weatherHit),weatherHit);
  assert.equal(writes.get(store.sceneRef()).name,'New Garden Name');
});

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
  p.do('placeBed',{plot:1,site:freeBedSquares(p.garden,plotCount(p.garden))[0].i});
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
  assert.match(animalTitle(chick,pregnant.ready),/^Baby /);
  assert.equal(animalTitle({...chick,name:'Peaches'},chick.matureAt-1),'Baby Peaches');
  assert.equal(animalTitle({...chick,name:'Peaches'},chick.matureAt),'Peaches');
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
  assert.equal(Object.keys(FISH).length,18);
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

test('Seed buyback pays the exact selected seeds once and keeps the rest',()=>{
  const p=play();
  const [a,b,c]=p.garden.seeds;
  const coins=p.garden.coins;
  assert.ok(seedBuyback(c)<CROPS[c.crop].price);
  assert.throws(()=>p.do('sellSeeds',{seeds:[a.id,a.id]}),/once/);
  assert.throws(()=>p.do('sellSeeds',{seeds:[b.id,'missing']}),/no longer available/);
  p.do('sellSeeds',{seeds:[a.id,c.id]});
  assert.deepEqual(p.garden.seeds.map(s=>s.id),[b.id]);
  assert.equal(p.garden.coins,coins+seedBuyback(a)+seedBuyback(c));
  assert.throws(()=>p.do('sellSeeds',{seeds:[c.id]}),/no longer available/);
});

test('Growing crops can get one fertilizer dose which boosts a new online weather roll',()=>{
  let time=start;
  while(!weather(time).mutation)time+=720_000;
  const event=weather(time), slot=cycle(time);
  let n=0,id;
  while(!id){
    const key='fertilizer-plot-'+(++n);
    const roll=random('presence:'+key+':0:'+slot)();
    if(roll>=event.online&&roll<event.online*2)id=key;
  }
  const p=play('fertilizer',time);
  p.garden.coins=10000;
  p.do('plant',{id,plot:0,seed:p.garden.seeds[2].id});
  const baseline=structuredClone(p.garden);
  const wrong='unrelated#0';
  assert.throws(()=>p.do('fertilize',{plot:0,expectedPlant:wrong,fertilizer:'stardust'}),/bed changed/);
  p.do('fertilize',{plot:0,expectedPlant:id+'#0',fertilizer:'stardust'});
  assert.equal(p.garden.coins,baseline.coins-FERTILIZERS.stardust.price);
  assert.throws(()=>p.do('fertilize',{plot:0,fertilizer:'bloom'}),/already has/);
  assert.equal(action(baseline,{type:'weatherPulse',id:'control',at:time+1}).payload.length,0);
  assert.equal(p.do('weatherPulse',{},time+1)[0].mutation,event.mutation);
  assert.equal(p.do('weatherPulse',{},time+2).length,0);
  p.do('harvest',{plot:0},p.garden.slots[0].ready);
  const q=play();
  q.garden.coins=2000;
  q.do('buy',{crop:'strawberry',qty:1});
  q.do('plant',{plot:0,seed:q.garden.seeds.at(-1).id});
  q.do('fertilize',{plot:0,fertilizer:'bloom'});
  q.do('harvest',{plot:0},q.garden.slots[0].ready);
  assert.equal(q.garden.slots[0].fertilizer,null);
});

test('Farmhands water once, sort traits, collect, and breed enabled pens while wages are current',()=>{
  const p=play('crew');
  p.garden.coins=30000;
  p.garden.seeds.at(-1).generation=3;
  const first=p.garden.seeds.at(-1).id;
  const upfront=Object.values(HANDS).reduce((sum,h)=>sum+h.hire+h.wage,0);
  for(const hand of Object.keys(HANDS))p.do('hireHand',{hand});
  assert.equal(p.garden.coins,30000-upfront);
  assert.equal(p.garden.seeds[0].id,first);
  assert.throws(()=>p.do('hireHand',{hand:'sorter'}),/already hired/);
  p.do('plant',{plot:0,seed:first});
  const ready=p.garden.slots[0].ready;
  assert.equal(pendingCrew(p.garden,start),true);
  assert.equal(p.do('crewPulse').watered,1);
  assert.ok(p.garden.slots[0].ready<ready);
  assert.equal(p.do('crewPulse').watered,0);
  const hen=p.do('buyAnimal',{species:'chicken',sex:'female'});
  p.do('buyAnimal',{species:'chicken',sex:'male'});
  assert.equal(p.do('crewPulse').bred,0);
  p.do('crewPen',{species:'chicken',enabled:true});
  assert.equal(p.do('crewPulse').bred,1);
  assert.equal(penOccupancy(homestead(p.garden),'chicken'),3);
  const later=Math.max(hen.productAt,p.garden.homestead.animals[0].pregnancy.ready);
  const {gathered,born}=p.do('crewPulse',{},later);
  assert.ok(gathered>=1);
  assert.equal(born.length,1);
  const expiry=start+3_600_000;
  p.do('toggleHand',{hand:'sorter',enabled:false},later);
  const coins=p.garden.coins;
  p.do('crewPulse',{},expiry);
  assert.equal(p.garden.coins,coins-HANDS.waterer.wage-HANDS.collector.wage-HANDS.breeder.wage-HANDS.fertilizer.wage);
  assert.equal(handActive(p.garden,'sorter',expiry),false);
  const after=p.garden.coins;
  p.do('toggleHand',{hand:'sorter',enabled:true},expiry);
  assert.equal(p.garden.coins,after-HANDS.sorter.wage);
  p.garden.coins=0;
  assert.equal(p.do('crewPulse',{},expiry+3_600_000).paused.length,5);
  assert.equal(pendingCrew(p.garden,expiry+3_600_001),false);
});

test('The Fertilizer Hand treats assigned beds once per growing cycle at the regular dose prices',()=>{
  const p=play('fertilizer');
  p.garden.coins=13000;
  assert.throws(()=>p.do('crewBed',{plot:0,dose:'bloom'}),/Hire the Fertilizer Hand/);
  p.do('hireHand',{hand:'fertilizer'});
  p.do('expand',{expectedPlot:1});
  assert.throws(()=>p.do('crewBed',{plot:1,dose:'bloom'}),/placed garden bed/);
  p.do('placeBed',{plot:1,site:freeBedSquares(p.garden,plotCount(p.garden))[0].i});
  p.do('buy',{crop:'strawberry',qty:1});
  p.do('crewBed',{plot:0,dose:'stardust'});
  p.do('plant',{plot:0,seed:p.garden.seeds.at(-1).id});
  p.do('plant',{plot:1,seed:p.garden.seeds[0].id});
  const before=p.garden.coins;
  assert.equal(p.do('crewPulse').fertilized,1);
  assert.equal(p.garden.coins,before-FERTILIZERS.stardust.price);
  assert.equal(p.garden.slots[0].fertilizer,'stardust');
  assert.equal(p.garden.slots[1].fertilizer,undefined);
  assert.equal(p.do('crewPulse').fertilized,0);
  p.do('crewBed',{plot:0,dose:'bloom'});
  const ready=p.garden.slots[0].ready;
  p.do('harvest',{plot:0},ready);
  p.garden.coins=FERTILIZERS.bloom.price-1;
  assert.equal(pendingCrew(p.garden,ready),false);
  assert.equal(p.do('crewPulse',{},ready).fertilized,0);
  p.garden.coins=FERTILIZERS.bloom.price;
  assert.equal(pendingCrew(p.garden,ready),true);
  assert.equal(p.do('crewPulse',{},ready).fertilized,1);
  assert.equal(p.garden.slots[0].fertilizer,'bloom');
  p.do('crewBed',{plot:0,dose:null});
  assert.equal(crewDose(p.garden,0),null);
  assert.equal(p.garden.coins,0);
});

test('Unique seed labels separate unbuyable variants from plain rare Seed Shed rotation seeds',()=>{
  const seed=newGarden(start).seeds[0];
  assert.equal(uniqueSeedReason(seed),null);
  const rotating={...seed,crop:'moonbloom'};
  assert.equal(uniqueSeedReason(rotating),null);
  assert.equal(ordinarySeed(rotating),false);
  assert.equal(uniqueSeedReason({...seed,crop:'peppermint'}),'Seasonal');
  assert.equal(uniqueSeedReason({...seed,mutation:'gold'}),'Mutated');
  assert.equal(uniqueSeedReason({...seed,inherited:['gold']}),'Mutated');
  assert.equal(uniqueSeedReason({...seed,generation:2}),'Bred line');
  assert.equal(uniqueSeedReason({...seed,parents:['ancestor']}),'Bred line');
});

test('Shared Stalk Market quotes fluctuate and track fees, saved shares, and realized gains and losses',()=>{
  const p=play('trader'), baseTick=stalkTick(start);
  assert.equal(Object.keys(STALKS).length,3);
  assert.deepEqual(tradeQuote(105,3,'buy'),{gross:315,fee:19,total:334});
  assert.deepEqual(tradeQuote(105,3,'sell'),{gross:315,fee:19,total:296});
  const ticks=Array.from({length:240},(_,i)=>baseTick+i);
  for(const tick of ticks){
    assert.ok(stalkPrice('sprout',tick)<stalkPrice('creek',tick));
    assert.ok(stalkPrice('creek',tick)<stalkPrice('moon',tick));
  }
  const trade=(side,shares,tick,at=stalkClose(tick)-1)=>p.do('stalkTrade',{stock:'moon',side,shares,tick},at);
  const startMarket=ticks.slice(0,120).reduce((a,b)=>stalkPrice('moon',b)<stalkPrice('moon',a)?b:a);
  const peak=ticks.slice(120).reduce((a,b)=>stalkPrice('moon',b)>stalkPrice('moon',a)?b:a);
  assert.throws(()=>trade('buy',1,startMarket),/more coins/);
  p.garden.coins=5000000;
  assert.throws(()=>trade('buy',1,startMarket,stalkClose(startMarket)),/Prices updated/);
  const buy=trade('buy',3,startMarket);
  assert.deepEqual(stalkHolding(p.garden,'moon'),{shares:3,cost:buy.total});
  assert.equal(buy.fee,tradeQuote(buy.price,3,'buy').fee);
  assert.throws(()=>trade('sell',4,startMarket),/many shares/);
  const flip=trade('sell',1,startMarket);
  assert.ok(flip.profit<0);
  assert.equal(stalkHolding(JSON.parse(JSON.stringify(p.garden)),'moon').shares,2);
  const sell=trade('sell',2,peak);
  assert.ok(sell.profit>0);
  assert.equal(stalkHolding(p.garden,'moon').shares,0);
  assert.equal(flip.profit+sell.profit,flip.total+sell.total-buy.total);
  assert.equal(p.garden.coins,5000000+flip.profit+sell.profit);
  assert.equal(gardenSnapshot(p.garden,'trader','Trader').stalks,undefined);
});


test('Storage preserves genes and locks, and locked seeds stay out of planting, sale, or trade',()=>{
  const p=play('seed-storage');
  const seed=structuredClone(p.garden.seeds[0]);
  p.do('lockStock',{kind:'seed',item:seed.id,stored:false,locked:true});
  for(const [type,props] of [['plant',{plot:0,seed:seed.id}],['sellSeeds',{seeds:[seed.id]}],
    ['sendSeed',{seed:seed.id}],['marketList',{kind:'seed',item:seed.id,price:15}]]){
    assert.throws(()=>p.do(type,props),/Unlock the item first/);
  }
  p.do('moveStock',{kind:'seed',stored:false,items:[seed.id]});
  assert.equal(p.garden.seeds.length,2);
  assert.deepEqual(stockItems(p.garden,'seed',true)[0],{...seed,locked:true});
  assert.equal(gardenSnapshot(p.garden,'seed-storage','Garden').inventoryStorage,undefined);
  assert.throws(()=>p.do('receiveSeed',{seed}),/can’t be added/);
  assert.throws(()=>p.do('moveStock',{kind:'seed',stored:false,items:[seed.id]}),/already moved/);
  p.do('moveStock',{kind:'seed',stored:true,items:[seed.id]});
  p.do('lockStock',{kind:'seed',item:seed.id,stored:false,locked:false});
  assert.deepEqual(p.garden.seeds.at(-1),seed);
  const stock=p.garden.inventoryStorage.seeds;
  for(let i=0;i<STORAGE_LIMIT.seed;i++)stock.push({...seed,id:'stored-'+i});
  assert.throws(()=>p.do('moveStock',{kind:'seed',stored:false,items:[seed.id]}),/Make room in Storage/);
  assert.equal(p.garden.seeds.length,3);
});

test('Bulk sales support mutated harvests and never spend locked or moved stacks',()=>{
  const p=play('crop-storage');
  p.do('plant',{plot:0,seed:p.garden.seeds[0].id});
  const fresh=p.do('harvest',{plot:0},p.garden.slots[0].ready).result;
  const mutation={...fresh,id:'glow',count:2,value:420,unit:210,mutation:'gold',mutations:['gold']};
  p.garden.produce.push(mutation,{...fresh,id:'plain',mutation:null,mutations:[]});
  p.do('lockStock',{kind:'crop',item:'glow',stored:false,locked:true});
  const coins=p.garden.coins;
  assert.throws(()=>p.do('sellCrops',{items:['glow','plain'],stored:false}),/Unlock the item first/);
  assert.equal(p.garden.coins,coins);
  assert.throws(()=>p.do('saveSeed',{a:'glow'}),/Unlock the item first/);
  p.do('showCrop',{site:0,crop:'glow'});
  p.do('moveStock',{kind:'crop',stored:false,items:['glow']});
  p.do('unshowCrop',{site:0});
  p.do('moveStock',{kind:'crop',stored:true,items:['glow']});
  assert.deepEqual(p.garden.produce.find(x=>x.id==='glow'),{...mutation,locked:true});
  p.do('moveStock',{kind:'crop',stored:false,items:['glow']});
  p.do('lockStock',{kind:'crop',item:'glow',stored:true,locked:false});
  assert.throws(()=>p.do('sellCrops',{items:['glow','plain'],stored:false}),/already moved/);
  p.do('sellCrops',{items:['glow'],stored:true});
  p.do('sellCrops',{items:['plain'],stored:false});
  assert.equal(p.garden.coins,coins+420+fresh.value);
  assert.deepEqual(p.garden.produce,[fresh]);
});

test('Spare common selection keeps the best plain seed per crop and preserves special seeds',()=>{
  const g=newGarden(start,'spares');
  const [first,better,carrot]=g.seeds;
  first.genes={...first.genes,size:10,yield:10,vigor:10};
  better.genes={...better.genes,size:85,yield:82,vigor:91};
  const named={...first,id:'named',label:'Sunset'};
  const bred={...first,id:'bred',generation:2};
  const mutated={...first,id:'mutated',mutations:['dew','gold']};
  const oldMutation={...first,id:'legacy-mutated',mutation:'ice'};
  const rare={...first,id:'rare',crop:'moonbloom'};
  const batch=[first,carrot,better,named,bred,mutated,oldMutation,rare];
  assert.deepEqual(batch.filter(ordinarySeed).map(seed=>seed.id),[first.id,carrot.id,better.id]);
  assert.deepEqual([...spareSeedIds(batch)],[first.id]);
  assert.deepEqual([...spareSeedIds(['w','x','y'].map(id=>({...first,id})))],['x','y']);
});


test('Herd genetics describe the same traits used in pricing and protected sales are atomic',()=>{
  const p=play('herd');
  p.garden.coins=20000;
  const [hen,rooster,goat,pig]=[['chicken','female'],['chicken','male'],['goat','female'],['pig','female']].map(
    ([species,sex])=>p.do('buyAnimal',{species,sex}));
  p.garden.homestead.animals[0].genes={size:91,yield:72,quality:88,fertility:82};
  assert.equal(animalGenetics(p.garden.homestead.animals[0]),83.25);
  p.do('keepAnimal',{animal:hen.id,kept:true});
  p.do('breedAnimal',{animal:hen.id,father:rooster.id});
  assert.throws(()=>p.do('sellAnimal',{animal:hen.id}),/Keep protection/);
  const before=p.garden.coins;
  assert.throws(()=>p.do('sellAnimals',{animals:[pig.id,hen.id]}),/Keep protection/);
  p.do('keepAnimal',{animal:hen.id,kept:false});
  assert.throws(()=>p.do('sellAnimals',{animals:[pig.id,hen.id]}),/until the baby is born/);
  assert.throws(()=>p.do('sellAnimals',{animals:[goat.id,'sold-elsewhere']}),/no longer/);
  assert.throws(()=>p.do('sellAnimals',{animals:[goat.id,goat.id]}),/Choose which/);
  assert.equal(p.garden.coins,before);
  assert.equal(p.garden.homestead.animals.length,4);
  p.do('sellAnimals',{animals:[goat.id,pig.id]});
  assert.equal(p.garden.coins,before+animalWorth(goat,start)+animalWorth(pig,start));
  assert.deepEqual(p.garden.homestead.animals.map(a=>a.id),[hen.id,rooster.id]);
});

test('Fair entries preserve inventory, personal ribbons display, and low weights rank first',()=>{
  const p=play('entry');
  const now=FAIR_BEGINS+2500, event=fairEvents(0).find(e=>e.kind==='fish');
  p.garden.homestead={...homestead(p.garden),fish:[
    {id:'tiny',species:'bluegill',weight:86,value:12,trophy:false,at:now},
    {id:'large',species:'bluegill',weight:350,value:29,trophy:false,at:now}
  ]};
  assert.ok(fairScore(event,p.garden.homestead.fish[0])>fairScore(event,p.garden.homestead.fish[1]));
  assert.throws(()=>p.do('fairSubmit',{round:1,kind:'fish',item:'tiny'},now),/week changed/);
  p.do('fairSubmit',{round:0,kind:'fish',item:'tiny'},now);
  assert.equal(p.garden.homestead.fish.length,2);
  assert.equal(fairEndgame(p.garden).awards['ribbon-0-fish'].tone,'ribbon');
  assert.throws(()=>p.do('fairSubmit',{round:0,kind:'fish',item:'large'},now),/at least as high/);
  p.do('fairDisplay',{award:'ribbon-0-fish'},now);
  assert.equal(gardenSnapshot(p.garden,'p','Player').trophies[0].tone,'ribbon');
  assert.throws(()=>p.do('fairClaim',{season:0,rank:1},now),/no finished award/);
  p.do('fairClaim',{season:0,rank:1},roundEnds(3));
  assert.equal(fairEndgame(p.garden).awards['season-0'].tone,'gold');
  assert.throws(()=>p.do('fairClaim',{season:0,rank:1},roundEnds(3)),/no finished award/);
});

test('Fair standings take the best three weekly scores and share exact ties',()=>{
  const member=(owner,score)=>({owner,name:owner,entries:{crop:{score}}});
  const rows=fairStandings([
    [member('Alice',7),member('Bob',5)],
    [member('Alice',4),member('Bob',9)],
    [member('Alice',8),member('Bob',6)],
    [member('Alice',6),member('Bob',6),member('Cora',7)]
  ]);
  assert.deepEqual(rows.map(r=>[r.name,r.total,r.rank]),[['Alice',27,1],['Bob',24,2],['Cora',10,3]]);
  assert.deepEqual(fairStandings([[member('A',7),member('B',7)],[],[],[]]).map(r=>r.rank),[1,1]);
});

test('Named lines follow children and retain dated family snapshots when an ancestor is sold',()=>{
  const p=play('line');
  p.garden.coins=3000;
  const hen=p.do('buyAnimal',{species:'chicken',sex:'female'});
  const father=p.do('buyAnimal',{species:'chicken',sex:'male'});
  assert.throws(()=>p.do('foundLine',{animal:hen.id,name:'Sunset'}),/generation 3/);
  p.garden.homestead.animals[0].generation=3;
  p.garden.homestead.animals[0].genes.quality=95;
  p.do('foundLine',{animal:hen.id,name:'Sunset'});
  p.do('displayLine',{line:hen.id});
  p.do('breedAnimal',{animal:hen.id,father:father.id});
  const ready=p.garden.homestead.animals[0].pregnancy.ready;
  p.do('sellAnimal',{animal:father.id});
  const child=p.do('birthAnimal',{animal:hen.id},ready);
  assert.equal(child.line,hen.id);
  assert.equal(familyTree(homestead(p.garden),child).parents[1].id,father.id);
  assert.equal(lineScene(p.garden.homestead).descendants,1);
  assert.equal(gardenSnapshot(p.garden,'p','Player').featuredLine.name,'Sunset');
});

test('Creek restoration consumes exact eligible items and gives personal contribution credit',()=>{
  const p=play('mill');
  p.garden.coins=1800;
  p.garden.homestead={...homestead(p.garden),stock:{'sheep:0':2,'sheep:2':1},fish:[
    {id:'rich',species:'gar',weight:3000,value:400,trophy:true,at:start},
    {id:'cheap',species:'shiner',weight:20,value:8,trophy:false,at:start}
  ]};
  p.do('millDonate',{track:'coins',amount:1000});
  assert.equal(p.garden.coins,800);
  p.do('millDonate',{track:'fleece',amount:2});
  assert.deepEqual(p.garden.homestead.stock,{'sheep:2':1});
  p.do('millDonate',{track:'fish',amount:1});
  assert.equal(p.garden.homestead.fish[0].id,'rich');
  assert.throws(()=>p.do('millDonate',{track:'crops',amount:1,item:'invalid'}),/mutated crop/);
  assert.deepEqual(fairEndgame(p.garden).mill,{coins:1000,fleece:2,fish:1});
});

test('Layout moves keep crop and compost and publish exact showcase specimens',()=>{
  const p=play();
  p.garden.coins=1500;
  p.do('compost',{plot:0});
  p.do('plant',{plot:0,seed:p.garden.seeds[0].id});
  const planted=p.garden.slots[0];
  p.do('moveBed',{plot:0,site:1,from:0});
  assert.equal(p.garden.decor.bedSites[0],1);
  assert.deepEqual(p.garden.slots[0],planted);
  assert.equal(p.garden.compost[0],true);
  assert.throws(()=>p.do('moveBed',{plot:0,site:24,from:0}),/bed moved/);
  p.do('moveBed',{plot:0,site:24,from:1});
  const crop=p.do('harvest',{plot:0},planted.ready).result;
  p.do('showCrop',{site:0,crop:crop.id},planted.ready);
  const scene=gardenSnapshot(p.garden,'guest','Guest');
  assert.equal(scene.decor.specimens[0].weight,crop.weight);
  assert.deepEqual(scene.decor.specimens[0].genes,crop.genes);
  assert.deepEqual(scene.decor.specimens[0].mutations,crop.mutations);
  p.do('unshowCrop',{site:0},planted.ready);
  assert.deepEqual(p.garden.produce.find(c=>c.id===crop.id),crop);
  p.do('gardenPath',{site:0,style:'mosaic'});
  assert.equal(p.garden.decor.paths[0],'mosaic');
});

test('Rare fish require bait and rod tiers, each pull must land, and catches advance the relevant quest',()=>{
  const p=play();
  p.garden.coins=375000;
  const cast={id:'gated-rare',rod:'moon',bait:'glow'};
  const gear={rod:'moon',bait:'glow',stock:{glow:6}};
  while(encounter(gear,random(cast.id)).species!=='moonray')cast.id+='.';
  const target=encounter(gear,random(cast.id));
  assert.equal(target.beats.length,3);
  assert.notEqual(encounter({...gear,rod:'willow'},random(cast.id)).species,'moonray');
  assert.notEqual(encounter({...gear,bait:'none'},random(cast.id)).species,'moonray');
  p.do('buyRod',{gear:'moon'});
  p.do('buyBait',{gear:'glow'});
  const previous=p.garden;
  const hits=target.beats.map(beat=>beat.center);
  assert.throws(()=>p.do('catchFish',{cast,hits:hits.slice(0,1)}),/off the hook/);
  const fish=p.do('catchFish',{cast,hits});
  assert.equal(fish.species,'moonray');
  assert.equal(p.garden.homestead.gear.stock.glow,5);
  assert.throws(()=>p.do('catchFish',{cast,hits},start+1000),/already ended/);
  assert.ok(advancedTasks(previous,p.garden,start).some(x=>x.label==='fish'&&x.count===1&&x.total===4));
  p.do('missFish',{cast:{...cast,id:'new-cast'}},start+1000);
  assert.equal(p.garden.homestead.gear.stock.glow,4);
});

test('Titan genetics survive harvest and preserve full specimen data',()=>{
  const p=play();
  const seed=p.garden.seeds[0];
  seed.mutations=['titan','cosmos'];seed.mutation='cosmos';
  let id='titan-';
  while(random(id+'#0')()>.79)id+='x';
  p.do('plant',{plot:0,seed:seed.id,id});
  const plant=p.garden.slots[0], result=phenotype(plant,p.garden);
  assert.ok(result.mutations.includes('titan'));
  assert.ok(result.weight>CROPS.radish.weight*2.7);
  assert.ok(result.mutations.every(key=>MUTATIONS[key]));
});

test('Upgrading the Pet Lodge preserves legacy eggs and lets all three slots hatch independently',()=>{
  const p=play();
  p.garden.coins=400000;
  p.do('incubate',{egg:p.garden.eggs[0].id});
  const legacy=p.garden.nest;
  p.do('buyIncubator',{count:1});
  assert.throws(()=>p.do('buyIncubator',{count:1}),/changed/);
  p.do('buyIncubator',{count:2});
  assert.throws(()=>p.do('buyIncubator',{count:3}),/already has three/);
  assert.equal(p.garden.coins,400000-INCUBATOR_PRICES[1]-INCUBATOR_PRICES[2]);
  p.garden.eggs.push({id:'nest-2',type:'winter'},{id:'nest-3',type:'meadow'});
  p.do('incubate',{slot:1,egg:'nest-2'});
  p.do('incubate',{egg:'nest-3'});
  assert.deepEqual(incubatorNests(p.garden).map(e=>e.id),[legacy.id,'nest-2','nest-3']);
  assert.throws(()=>p.do('hatch',{slot:0,expectedEgg:'nest-3'},legacy.ready),/changed/);
  const winter=incubatorNests(p.garden)[1];
  p.do('hatch',{slot:1,expectedEgg:'nest-2'},winter.ready);
  assert.equal(incubatorNests(p.garden)[1],null);
  assert.deepEqual(p.garden.nest,legacy);
  assert.equal(incubatorNests(p.garden)[2].id,'nest-3');
});

test('The design grid protects fixed areas and moves and stores furniture without consuming it',()=>{
  const p=play();
  p.garden.coins=3000;
  p.do('decorate',{slot:0,decor:'lantern'});
  const source={kind:'decor',site:0};
  const free=BUILD_GRID.filter(g=>!placementConflict(p.garden,1,g.i,'d',{from:source}));
  assert.ok(free.length>55);
  assert.throws(()=>p.do('gridMove',{from:source,site:2,piece:'d:lantern'}),/clear grid/);
  const balance=p.garden.coins;
  p.do('gridMove',{from:source,site:free[0].i,piece:'d:lantern'});
  assert.equal(p.garden.decor[0],undefined);
  assert.equal(gridPieces(p.garden)[free[0].i],'d:lantern');
  assert.equal(p.garden.coins,balance);
  assert.throws(()=>p.do('gridPlace',{site:free[0].i,piece:'p:mosaic'}),/clear grid/);
  p.do('gridStore',{from:{kind:'grid',site:free[0].i},piece:'d:lantern'});
  assert.equal(p.garden.decor.storage.lantern,1);
  p.do('gridPlace',{site:free[1].i,piece:'d:lantern'});
  assert.equal(p.garden.coins,balance);
  assert.equal(p.garden.decor.storage.lantern,undefined);
  assert.equal(gardenSnapshot(p.garden,'owner','Garden').decor.grid[free[1].i],'d:lantern');

});

test('New beds wait for placement while already placed beds keep their sites',()=>{
  const p=play('expansion');
  p.garden.coins=3000;
  p.do('moveBed',{plot:0,site:1,from:0});
  assert.deepEqual(layoutBeds(p.garden,plotCount(p.garden)).map(b=>b.i),[0]);
  const tile=BUILD_GRID.find(p=>p.x===493&&p.y===404);
  p.do('gridPlace',{site:tile.i,piece:'p:brick'});
  const balance=p.garden.coins;
  assert.equal(p.do('expand',{expectedPlot:1}),1);
  assert.equal(p.garden.coins,balance-EXPANSIONS[1].cost);
  assert.throws(()=>p.do('expand',{expectedPlot:1}),/next bed changed/);
  const reloaded=JSON.parse(JSON.stringify(p.garden));
  assert.equal(bedSite(reloaded,1),null);
  assert.deepEqual(unplacedBeds(reloaded,plotCount(reloaded)),[1]);
  const snapshot=gardenSnapshot(reloaded,'owner','Garden');
  assert.deepEqual(layoutBeds(snapshot,plotCount(snapshot)).map(b=>b.i),[0]);
  const seed=p.garden.seeds[0].id;
  assert.throws(()=>p.do('plant',{plot:1,seed}),/Place this bed/);
  assert.throws(()=>p.do('placeBed',{plot:2,site:tile.i}),/Choose a bed/);
  assert.throws(()=>p.do('placeBed',{plot:1,site:tile.i}),/nearby beds and decorations/);
  assert.throws(()=>p.do('placeBed',{plot:1,site:1}),/design grid/);
  const open=freeBedSquares(p.garden,plotCount(p.garden))[0];
  p.do('placeBed',{plot:1,site:open.i});
  assert.throws(()=>p.do('placeBed',{plot:1,site:open.i}),/already placed/);
  assert.equal(bedSite(p.garden,0),1);
  assert.equal(bedSite(p.garden,1),open.i);
  assert.equal(p.garden.coins,balance-EXPANSIONS[1].cost);
  p.do('plant',{plot:1,seed});
  assert.equal(p.garden.slots[1].seed.id,seed);
});

test('Christmas errands roll over at Central midnight and market goods remain usable after closing',()=>{
  const p=play('winter',CHRISTMAS_START);
  assert.equal(christmasOpen(CHRISTMAS_START-1),false);
  assert.equal(christmasOpen(CHRISTMAS_END-1),true);
  assert.equal(christmasOpen(CHRISTMAS_END),false);
  const slot=christmasDay(CHRISTMAS_START);
  assert.throws(()=>p.do('winterClaim',{day:slot,task:'fish'}),/isn’t ready/);
  for(let i=0;i<4;i++)p.do('catchFish',{skill:.5},CHRISTMAS_START+800*(i+1));
  p.do('winterClaim',{day:slot,task:'fish'},CHRISTMAS_START+3600);
  assert.throws(()=>p.do('winterClaim',{day:slot,task:'fish'},CHRISTMAS_START+4000),/isn’t ready/);
  assert.equal(winterState(p.garden,CHRISTMAS_START+86400000).bells,11);
  assert.equal(winterState(p.garden,CHRISTMAS_START+86400000).progress.fish,undefined);
  p.do('winterBuy',{item:'peppermint'},CHRISTMAS_END-1);
  const festive=p.garden.seeds.find(s=>s.crop==='peppermint');
  assert.ok(festive);
  assert.throws(()=>p.do('winterBuy',{item:'peppermint'},CHRISTMAS_END),/has ended/);
  assert.throws(()=>p.do('buyEgg',{egg:'winter'},CHRISTMAS_END),/still locked/);
  assert.ok(!market(p.garden,CHRISTMAS_START).some(c=>c.seasonal));
  p.do('plant',{plot:0,seed:festive.id},CHRISTMAS_END+1000);
  assert.equal(p.garden.slots[0].seed.crop,'peppermint');
});


test('Every crop and pet has unique artwork and a valid ground anchor',()=>{
  for(const [species,catalog] of [[CROPS,CROP_SPRITES],[PETS,PET_SPRITES]]){
    assert.deepEqual(Object.keys(catalog).sort(),Object.keys(species).sort());
    const slots=Object.values(catalog).map(({sheet,x,y,bottom})=>{
      assert.ok(bottom>0&&bottom<1);
      assert.ok(x>=0&&x<sheet.cols&&y>=0&&y<sheet.rows);
      return sheet.url+' '+x+' '+y;
    });
    assert.equal(new Set(slots).size,slots.length);
  }
});

test('Show Pasture frees a pen slot and returning preserves identity, ancestry and protection',()=>{
  const p=play('pasture');
  p.garden.coins=12000;
  const hen=p.do('buyAnimal',{species:'chicken',sex:'female'});
  const roo=p.do('buyAnimal',{species:'chicken',sex:'male'});
  assert.throws(()=>p.do('pastureAnimal',{animal:hen.id}),/for shiny/);
  p.do('breedAnimal',{animal:hen.id,father:roo.id});
  p.garden.homestead.animals[0].shiny=true;
  assert.throws(()=>p.do('pastureAnimal',{animal:hen.id}),/Welcome the baby/);
  const born=p.garden.homestead.animals[0].pregnancy.ready;
  const chick=p.do('birthAnimal',{animal:hen.id},born);
  chick.shiny=true;
  p.do('nameAnimal',{animal:chick.id,name:'Goldie'},born);
  p.do('keepAnimal',{animal:chick.id,kept:true},born);
  const before=p.garden.homestead.animals.find(a=>a.id===chick.id);
  p.do('pastureAnimal',{animal:chick.id},born);
  assert.equal(penOccupancy(p.garden.homestead,'chicken'),2);
  assert.deepEqual(pasture(p.garden.homestead)[0].animal,before);
  assert.ok(farmScene(p.garden.homestead).some(a=>a.id===chick.id&&a.pastured));
  assert.throws(()=>p.do('sellAnimal',{animal:chick.id}),/no longer/);
  const filler=p.do('buyAnimal',{species:'chicken',sex:'female'},born);
  assert.throws(()=>p.do('returnAnimal',{animal:chick.id}),/Make room/);
  p.do('sellAnimal',{animal:filler.id},born);
  const returnedAt=before.matureAt+60000;
  p.do('returnAnimal',{animal:chick.id},returnedAt);
  assert.equal(pasture(p.garden.homestead).length,0);
  const returned=p.garden.homestead.animals.find(a=>a.id===chick.id);
  assert.deepEqual(returned,{...before,productAt:before.productAt+60000});
});

test('A recent sale can be bought back once for the price actually paid',()=>{
  const p=play('buyback');
  p.garden.coins=1500;
  const a=p.do('buyAnimal',{species:'chicken',sex:'female'});
  p.do('nameAnimal',{animal:a.id,name:'Poppy'});
  const balance=p.garden.coins;
  p.do('sellAnimal',{animal:a.id});
  const [sale]=recentSales(p.garden.homestead);
  assert.equal(sale.price,animalWorth(a,start));
  assert.equal(sale.animal.name,'Poppy');
  assert.equal(p.garden.coins,balance+sale.price);
  p.do('buyBackAnimal',{animal:a.id});
  assert.deepEqual(p.garden.homestead.animals,[sale.animal]);
  assert.equal(p.garden.coins,balance);
  assert.throws(()=>p.do('buyBackAnimal',{animal:a.id}),/no longer/);
});

test('A cloud write cannot silently start a fresh garden after the old save goes missing',()=>{
  const store=new GardenStore({identity:{uid:'gardener'},user:{name:'Gardener'}});
  store.hadCloudSave=true;
  assert.throws(()=>store.cloudGarden(null),/could not be found/);
});


test('Animals with identical wander phases stay visible in separate parts of a pen',()=>{
  const idWithSamePhase=['cow-0','cow-130'];
  const herd=idWithSamePhase.map(id=>({id,species:'cow',sex:'female',coat:0,matureAt:start}));
  const positions=[], noop=()=>{};
  const ctx={save:noop,translate:(x,y)=>positions.push({x,y}),scale:noop,restore:noop};
  const tools={oval:noop,path:noop,poly:noop};
  for(const figure of farmFigures(ctx,herd,1234,start,tools))figure.draw();
  assert.equal(positions.length,2);
  assert.ok(Math.abs(positions[0].x-positions[1].x)>40);
});


test('Every pet has a rig and its gait responds to actual travel, stops and turns',()=>{
  assert.deepEqual(Object.keys(PET_MOTION).sort(),Object.keys(PETS).sort());
  const rabbit=PET_MOTION.rabbit, turtle=PET_MOTION.turtle;
  const moving=newPetMotion();
  advancePetMotion(moving,rabbit,-rabbit.stride/2,0,90);
  assert.ok(petPose(rabbit,moving,300).lift>4);
  assert.equal(petPose(rabbit,moving,300).facing,-1);
  const at=moving.gait;
  advancePetMotion(moving,rabbit,0,0,135);
  assert.equal(moving.gait,at);
  assert.equal(petPose(rabbit,moving,300).lift,0);
  advancePetMotion(moving,turtle,9,0,90);
  assert.equal(petPose(turtle,moving,300).lift,0);
  assert.notEqual(petPose(PET_MOTION.phoenix,newPetMotion(),210).channels.wing,
    petPose(PET_MOTION.phoenix,newPetMotion(),460).channels.wing);
});

test('Plants bend from their tips and weather intensifies the movement without shifting their roots',()=>{
  assert.equal(branchBend('tree',0,1500,0,2.4),0);
  assert.equal(branchBend('root',.4,1500,0,2.4),0);
  assert.equal(branchBend('bloom',.92,0,0,2.4),0);
  const maxBend=wind=>Math.max(...Array.from({length:50},(_,i)=>Math.abs(branchBend('bloom',.92,i*60,0,wind))));
  assert.ok(maxBend(2.4)>1.8*maxBend(1));
});
