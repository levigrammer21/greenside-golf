import {BAIT,RODS,FISH,standardFish,tackle,encounter,gearMatches} from './garden-tackle.mjs?v=4.6.0';
export {FISH};
const MINUTE=60000;
const DAY=1440*MINUTE;
const FISH_CAP=80;
const STOCK_CAP=250;
const GENES=['size','yield','quality','fertility'];
export const LIVESTOCK_LIMIT=42;
export const PASTURE_LIMIT=24;
export const PASTURE_DISPLAY=6;
export const ANIMAL_SHINY_CHANCE=.02;

const animal=(name,male,female,icon,color,base,birth,grow,product,productIcon,interval,value,both=false)=>
  ({name,male,female,icon,color,base,birth,grow,product,productIcon,interval,value,both});
export const LIVESTOCK={
  chicken:animal('Chicken','Rooster','Hen','🐔','#e5c3a2',250,6,8,'Chicken Egg','🥚',6,11),
  duck:animal('Duck','Drake','Hen','🦆','#dbc478',850,10,12,'Duck Egg','🥚',9,28),
  pig:animal('Pig','Boar','Sow','🐖','#edb6b2',2500,20,23,'Truffle','🍄',14,58,true),
  goat:animal('Goat','Buck','Doe','🐐','#beb5a4',4100,26,32,'Goat Milk','🥛',17,118),
  sheep:animal('Sheep','Ram','Ewe','🐑','#e4dabf',6000,33,42,'Fleece','🧶',20,165),
  cow:animal('Cow','Bull','Cow','🐄','#c09a7e',10000,46,55,'Cow Milk','🥛',23,260)
};
export const emptyHomestead=()=>({
  animals:[],purchases:{},pens:{},stock:{},fish:[],records:{},orders:{},castAt:0
});
const noHomestead=emptyHomestead();
export const homestead=g=>g.homestead??noHomestead;
export const pasture=h=>h.pasture??[];
export const recentSales=h=>h.recentSales??[];
export const adult=(a,now)=>a.matureAt<=now;
export const animalTitle=(a,now,fallback=(a.shiny?'Shiny ':'')+LIVESTOCK[a.species].name)=>
  (a.matureAt>now?'Baby ':'')+(a.name||fallback);
export const sexLabel=a=>LIVESTOCK[a.species][a.sex];
export const penCapacity=(h,id)=>3+2*(h.pens[id]??0);
export const penOccupancy=(h,id)=>h.animals.filter(a=>a.species===id).reduce((n,a)=>n+1+Number(!!a.pregnancy),0);
export const animalPrice=(h,id)=>Math.round(LIVESTOCK[id].base*Math.pow(1.26,h.purchases[id]??0));
export const penPrice=(h,id)=>Math.round(LIVESTOCK[id].base*(1.45+1.6*(h.pens[id]??0)));
export const breedingPrice=id=>Math.round(LIVESTOCK[id].base*.115);
export const fishAmount=(h,id)=>h.fish.filter(f=>f.species===id).length;
export const stockAmount=(h,id)=>Object.entries(h.stock).reduce((n,[key,count])=>n+(key.startsWith(id+':')?count:0),0);
export const productGrade=a=>a.genes.quality>=82?2:a.genes.quality>=58?1:0;
export const GRADE_NAMES=['Standard','Fine','Prize'];
export const productWorth=(id,grade)=>Math.round(LIVESTOCK[id].value*[1,1.32,1.85][grade]);
export const animalGenetics=a=>GENES.reduce((sum,key)=>sum+a.genes[key],0)/GENES.length;
export const animalSaleBlock=a=>a.kept?'Kept':a.pregnancy?'Expecting':'';
export function animalWorth(a,now) {
  const size=.63+animalGenetics(a)*.007;
  const age=adult(a,now)?.83:.60;
  return Math.max(5,Math.round(LIVESTOCK[a.species].base*size*age*(a.shiny?3.6:1)));
}
export const canProduce=a=>a.sex==='female'||LIVESTOCK[a.species].both;
const interval=a=>Math.round(LIVESTOCK[a.species].interval*MINUTE*(1.29-a.genes.yield*.0055));
export function productReady(a,now) {
  if(!canProduce(a)||!adult(a,now)||a.productAt>now)return 0;
  return Math.min(4,1+Math.floor((now-a.productAt)/interval(a)));
}
export const hasLivestockCollection=(h,at)=>h.animals.some(a=>
  productReady(a,at)>0&&(h.stock[a.species+':'+productGrade(a)]??0)<STOCK_CAP);
export function collectLivestock(h,animals,at) {
  let collected=0;
  for(const a of animals){
    const available=productReady(a,at);
    if(!available)continue;
    const key=a.species+':'+productGrade(a);
    const take=Math.min(available,STOCK_CAP-(h.stock[key]??0));
    if(!take)continue;
    h.stock[key]=(h.stock[key]??0)+take;
    const period=interval(a);
    const elapsed=1+Math.floor((at-a.productAt)/period);
    a.productAt+=(take===available?elapsed:take)*period;
    collected+=take;
  }
  return collected;
}
export function breedingMales(h,mother,now) {
  if(mother.sex!=='female'||!adult(mother,now)||mother.pregnancy||mother.breedAfter>now)return [];
  return h.animals.filter(a=>a.species===mother.species&&a.sex==='male'&&adult(a,now)&&a.breedAfter<=now);
}
export const LINE_TARGET={generation:3,quality:90};
export const canFoundLine=a=>!a.line&&a.generation>=LINE_TARGET.generation&&a.genes.quality>=LINE_TARGET.quality;
const portrait=a=>({id:a.id,name:a.name,species:a.species,sex:a.sex,genes:a.genes,shiny:a.shiny,generation:a.generation});
export function familyTree(h,a){
  const herd=[...h.animals,...pasture(h).map(entry=>entry.animal)];
  const parents=a.ancestry??a.parents.map(id=>herd.find(parent=>parent.id===id)).filter(Boolean).map(parent=>({
    ...portrait(parent),parents:parent.parents.map(id=>herd.find(grandparent=>grandparent.id===id)).filter(Boolean).map(portrait)
  }));
  return {...portrait(a),parents};
}
function addToLine(h,a){
  const line=h.lines?.find(l=>l.id===a.line);
  if(!line)return;
  line.descendants++;
  if(animalGenetics(a)>animalGenetics(line.champion))line.champion=familyTree(h,a);
}
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const rollGenes=roll=>Object.fromEntries(GENES.map(key=>[key,30+Math.floor(roll()*46)]));
const childGenes=(mother,father,roll)=>Object.fromEntries(GENES.map(key=>[
  key,clamp(Math.round((mother[key]+father[key])/2+(roll()-.42)*36),1,100)
]));
function animalModel(id,species,sex,genes,now,shiny=false,generation=1,parents=[],coat=0) {
  const matureAt=now+(generation===1?0:LIVESTOCK[species].grow*MINUTE);
  const record={id,species,sex,genes,name:'',shiny,generation,parents,coat,born:now,matureAt,productAt:0,breedAfter:matureAt,pregnancy:null};
  record.productAt=matureAt+interval(record);
  return record;
}
const harvestDay=now=>Math.floor(now/DAY);
export const townEnds=now=>(harvestDay(now)+1)*DAY;
export function townOrders(h,now) {
  const day=harvestDay(now), animals=Object.keys(LIVESTOCK);
  const product=animals[(day+2)%animals.length], species=standardFish[day%8];
  return [
    {id:day+'-eggs',name:'Breakfast at the Inn',kind:'stock',item:'chicken',qty:3,reward:64},
    {id:day+'-farm',name:'Barnyard Delivery',kind:'stock',item:product,qty:2,reward:Math.round(LIVESTOCK[product].value*4.1)},
    {id:day+'-fish',name:'The Fish Fry',kind:'fish',item:null,qty:4,reward:91},
    {id:day+'-choice',name:'Catch of the Day',kind:'fish',item:species,qty:3,reward:FISH[species].value*7}
  ].map(order=>({...order,done:!!h.orders[order.id]}));
}
export function orderItems(h,order) {
  if(order.kind==='stock')return stockAmount(h,order.item);
  return order.item?fishAmount(h,order.item):h.fish.length;
}
function debit(g,n) {
  if(!Number.isSafeInteger(n)||n<1||g.coins<n)throw Error('You don’t have enough coins for this.');
  g.coins-=n;g.stats.spent+=n;
}
function credit(g,n) {g.coins+=n;g.stats.earned+=n;}
function findAnimal(h,id) {
  const a=h.animals.find(animal=>animal.id===id);
  if(!a)throw Error('That animal is no longer in the barnyard.');
  return a;
}
function findCatch(h,id) {
  const f=h.fish.find(catch_=>catch_.id===id);
  if(!f)throw Error('That fish is no longer in your creel.');
  return f;
}
function takeStock(h,id,n) {
  const stock=Object.entries(h.stock).filter(([key])=>key.startsWith(id+':')).sort(([a],[b])=>a.localeCompare(b));
  for(const [key,amount] of stock){
    const take=Math.min(n,amount);
    h.stock[key]-=take;n-=take;
    if(!h.stock[key])delete h.stock[key];
    if(!n)return;
  }
}
function takeFish(h,ids) {
  const selected=new Set(ids);
  h.fish=h.fish.filter(f=>!selected.has(f.id));
}
export const HOMESTEAD_ACTIONS=new Set([
  'buyAnimal','expandPen','breedAnimal','birthAnimal','collectAnimal','sellAnimal','sellAnimals','keepAnimal','nameAnimal','foundLine','displayLine',
  'pastureAnimal','returnAnimal','buyBackAnimal',
  'collectBarn','sellStock','catchFish','missFish','buyRod','buyBait','useRod','useBait','sellFish','sellCreel','fillTown'
]);

function selectFish(roll,skill) {
  const entries=standardFish.map(id=>[id,FISH[id]]).map(([id,spec],i)=>[id,spec.odds*(1+skill*1.2*(i/9)**2)]);
  let ticket=roll()*entries.reduce((n,[,w])=>n+w,0);
  for(const [id,weight] of entries){
    ticket-=weight;
    if(ticket<0)return id;
  }
  return entries.at(-1)[0];
}

export function applyHomestead(g,op,roll,castRoll=roll) {
  const h=g.homestead??=emptyHomestead();
  const {type,at,id}=op;
  let payload=null,message='';
  if(type==='buyAnimal'||type==='expandPen'){
    const species=op.species, spec=LIVESTOCK[species];
    if(!spec)throw Error('Choose an animal.');
    if(type==='expandPen'){
      if((h.pens[species]??0)>=2)throw Error('This pen is fully expanded.');
      debit(g,penPrice(h,species));
      h.pens[species]=(h.pens[species]??0)+1;
      message='The '+spec.name.toLowerCase()+' pen now holds '+penCapacity(h,species)+'.';
    }else{
      if(!['male','female'].includes(op.sex))throw Error('Choose a female or male.');
      if(penOccupancy(h,species)>=penCapacity(h,species))throw Error('This pen is full.');
      const price=animalPrice(h,species);
      debit(g,price);
      payload=animalModel(id,species,op.sex,rollGenes(roll),at,false,1,[],Math.floor(roll()*5));
      h.animals.push(payload);h.purchases[species]=(h.purchases[species]??0)+1;
      message='Your '+spec[op.sex].toLowerCase()+' arrived at the farm.';
    }
  }else if(type==='sellAnimal'||type==='sellAnimals'){
    const ids=type==='sellAnimal'?[op.animal]:op.animals;
    if(!Array.isArray(ids)||!ids.length||ids.length>LIVESTOCK_LIMIT||new Set(ids).size!==ids.length)
      throw Error('Choose which animals to sell.');
    const animals=ids.map(id=>findAnimal(h,id));
    if(animals.some(a=>a.kept))throw Error('Remove Keep protection before selling that animal.');
    if(animals.some(a=>a.pregnancy))throw Error('Wait until the baby is born to sell this animal.');
    const keys=new Set(ids);
    const sales=animals.map(animal=>({animal,at,price:animalWorth(animal,at)}));
    const value=sales.reduce((total,entry)=>total+entry.price,0);
    h.animals=h.animals.filter(a=>!keys.has(a.id));
    h.recentSales=[...sales,...recentSales(h)].slice(0,LIVESTOCK_LIMIT);
    credit(g,value);
    message='Sold '+(animals.length===1?animalTitle(animals[0],at):animals.length+' animals')+' for '+value.toLocaleString()+' coins.';
  }else if(type==='pastureAnimal'){
    const a=findAnimal(h,op.animal);
    if(!a.shiny)throw Error('The Show Pasture is for shiny animals.');
    if(a.pregnancy)throw Error('Welcome the baby before moving this animal.');
    if(pasture(h).length>=PASTURE_LIMIT)throw Error('The Show Pasture is full.');
    h.pasture=[{animal:a,at},...pasture(h)];
    h.animals=h.animals.filter(animal=>animal.id!==a.id);
    message=animalTitle(a,at)+' moved to the Show Pasture.';
  }else if(type==='returnAnimal'||type==='buyBackAnimal'){
    const buying=type==='buyBackAnimal', shelf=buying?'recentSales':'pasture';
    const entries=h[shelf]??[], entry=entries.find(entry=>entry.animal.id===op.animal);
    if(!entry)throw Error(buying?'This sale is no longer available.':'This animal is already out of the Show Pasture.');
    const {animal:a}=entry;
    if(penOccupancy(h,a.species)>=penCapacity(h,a.species))throw Error('Make room in the '+LIVESTOCK[a.species].name.toLowerCase()+' pen first.');
    if(buying)debit(g,entry.price);
    a.productAt+=Math.max(0,at-Math.max(entry.at,a.matureAt));
    h.animals.push(a);
    h[shelf]=entries.filter(entry=>entry.animal.id!==a.id);
    message=animalTitle(a,at)+' is back in the barnyard.';
  }else if(type==='foundLine'){
    const a=findAnimal(h,op.animal), name=String(op.name??'').trim().slice(0,24);
    if(!canFoundLine(a))throw Error('A line needs a generation 3 or higher animal with at least 90 quality.');
    if(!name)throw Error('Name your breeding line.');
    const lines=h.lines??=[];
    if(lines.length>=24)throw Error('Your breeding book holds 24 lines.');
    const founder=familyTree(h,a);
    a.line=a.id;
    lines.push({id:a.id,name,founder,champion:founder,descendants:0,at});
    message=name+' added to your Breeding Book.';
  }else if(type==='displayLine'){
    const line=h.lines?.find(l=>l.id===op.line);
    if(!line)throw Error('Choose a breeding line.');
    h.featuredLine=op.line===h.featuredLine?null:op.line;
    message=h.featuredLine?line.name+' is on display.':'Breeding line removed from display.';
  }else if(type==='keepAnimal'){
    if(typeof op.kept!=='boolean')throw Error('Choose whether to keep this animal.');
    const a=findAnimal(h,op.animal);
    a.kept=op.kept;
    message=animalTitle(a,at)+(a.kept?' is protected from sale.':' is now available for sale.');
  }else if(['breedAnimal','birthAnimal','nameAnimal','collectAnimal'].includes(type)){
    const a=findAnimal(h,op.animal), spec=LIVESTOCK[a.species];
    if(type==='breedAnimal'){
      const father=breedingMales(h,a,at).find(m=>m.id===op.father);
      if(!father)throw Error('Choose a ready adult male and female of the same species.');
      if(penOccupancy(h,a.species)>=penCapacity(h,a.species))throw Error('Leave one space in the pen for the baby.');
      debit(g,breedingPrice(a.species));
      const fertility=(a.genes.fertility+father.genes.fertility)/2;
      const time=Math.round(spec.birth*MINUTE*(1.22-fertility*.0041));
      const sex=roll()<.5?'female':'male';
      const shiny=roll()<ANIMAL_SHINY_CHANCE+((a.shiny||father.shiny) ? .04 : 0);
      const child=animalModel(id+'-baby',a.species,sex,childGenes(a.genes,father.genes,roll),at+time,
        shiny,Math.max(a.generation,father.generation)+1,[a.id,father.id],roll()<.5?a.coat:father.coat);
      child.ancestry=[a,father].map(parent=>({
        ...portrait(parent),parents:familyTree(h,parent).parents.map(portrait)
      }));
      const line=a.line??father.line;
      if(line)child.line=line;
      a.pregnancy={ready:at+time,child};
      father.breedAfter=at+Math.round(time*.7);
      message='A baby '+spec.name.toLowerCase()+' is on the way.';
    }else if(type==='birthAnimal'){
      if(!a.pregnancy||a.pregnancy.ready>at)throw Error('The baby is still on the way.');
      payload=a.pregnancy.child;
      const father=h.animals.find(candidate=>candidate.id===payload.parents[1]);
      const line=payload.line??a.line??father?.line;
      if(line)payload.line=line;
      h.animals.push(payload);
      addToLine(h,payload);
      a.pregnancy=null;a.breedAfter=at+Math.round(spec.birth*MINUTE*.75);
      message=(payload.shiny?'A shiny baby ':'A baby ')+spec.name.toLowerCase()+' joined your farm!';
    } else if(type==='collectAnimal'){
      const animals=op.pen?h.animals.filter(x=>x.species===a.species):[a];
      const count=collectLivestock(h,animals,at);
      if(!count)throw Error('Nothing is ready, or the farm basket is full.');
      payload={count};
      message='Collected '+count+' × '+spec.product+'.';
    } else if(type==='nameAnimal'){
      a.name=String(op.name??'').trim().slice(0,20);
      message='Animal name saved.';
    }
  }else if(type==='collectBarn'){
    const count=collectLivestock(h,h.animals,at);
    if(!count)throw Error('No goods are ready to collect.');
    payload={count};
    message='Collected '+count+' farm goods.';
  }else if(type==='sellStock'){
    const [species,rawGrade]=String(op.stock).split(':');
    const grade=Number(rawGrade), amount=h.stock[op.stock]??0;
    if(!LIVESTOCK[species]||![0,1,2].includes(grade)||!amount)throw Error('That farm item is unavailable.');
    const count=op.all?amount:1;
    h.stock[op.stock]-=count;
    if(!h.stock[op.stock])delete h.stock[op.stock];
    const value=productWorth(species,grade)*count;
    credit(g,value);message='Sold '+count+' × '+LIVESTOCK[species].product+' for '+value.toLocaleString()+' coins.';
  }else if(['buyRod','useRod','buyBait','useBait'].includes(type)){
    const gear=h.gear??={rod:'willow',owned:['willow'],bait:'none',stock:{}};
    const key=op.gear, spec=(type.endsWith('Rod')?RODS:BAIT)[key];
    if(!spec||!Object.hasOwn(type.endsWith('Rod')?RODS:BAIT,key))throw Error('Choose a rod or bait.');
    if(type==='buyRod'){
      if(gear.owned.includes(key))throw Error('You already own this rod.');
      debit(g,spec.price);gear.owned.push(key);gear.rod=key;
      message=spec.name+' equipped.';
    }else if(type==='useRod'){
      if(!gear.owned.includes(key))throw Error('Buy this rod first.');
      gear.rod=key;message=spec.name+' equipped.';
    }else if(type==='buyBait'){
      if(!spec.price||(gear.stock[key]??0)+spec.count>99)throw Error('That bait pack won’t fit.');
      debit(g,spec.price);gear.stock[key]=(gear.stock[key]??0)+spec.count;gear.bait=key;
      message=spec.count+' bait added and equipped.';
    }else{
      if(key!=='none'&&!gear.stock[key])throw Error('Buy this bait first.');
      gear.bait=key;message=key==='none'?'Fishing without bait.':spec.name+' equipped.';
    }
  }else if(type==='catchFish'||type==='missFish'){
    if(h.fish.length>=FISH_CAP)throw Error('Your creel is full. Sell fish or fill a town order.');
    if(at-h.castAt<700)throw Error('Take a moment before casting again.');
    let species,weight,value,trophy,variant=null;
    if(op.cast){
      if(typeof op.cast.id!=='string'||op.cast.id===h.lastCastId)throw Error('This cast has already ended.');
      const gear=tackle(h);
      if(!gearMatches(gear,op.cast))throw Error('Your tackle changed. Cast again with the current setup.');
      const target=encounter(gear,castRoll);
      if(type==='catchFish'&&(!Array.isArray(op.hits)||op.hits.length!==target.beats.length||target.beats.some(
        (beat,i)=>!Number.isFinite(op.hits[i])||Math.abs(beat.center-op.hits[i])>beat.window)))throw Error('The fish slipped off the hook.');
      if(gear.bait!=='none'){
        if(!gear.stock[gear.bait])throw Error('You ran out of that bait.');
        if(--gear.stock[gear.bait]===0)gear.bait='none';
      }
      h.castAt=at;h.lastCastId=op.cast.id;
      if(type==='missFish')return {message:'The fish got away.',payload:null};
      ({species,weight,value,trophy,variant}=target);
    }else{
      if(type!=='catchFish'||typeof op.skill!=='number'||!Number.isFinite(op.skill)||op.skill<0||op.skill>1)throw Error('Reel in a fish first.');
      const skill=op.skill;
      species=selectFish(roll,skill);
      const spec=FISH[species], jackpot=roll()<.004+.006*skill;
      const size=jackpot?.93+roll()*.07:Math.pow(roll(),2.2-skill*.4);
      weight=Math.round(spec.min+(spec.max-spec.min)*size);
      trophy=jackpot||size>=.975;
      value=Math.max(2,Math.round(spec.value*(.72+size*1.95)*(trophy?3:1)));
    }
    payload={id,species,weight,value,trophy,variant,at};
    h.fish.unshift(payload);h.castAt=at;
    const record=h.records[species]??={big:null,small:null,count:0};
    const entry={weight,value,trophy,at};
    if(!record.big||weight>record.big.weight)record.big=entry;
    if(!record.small||weight<record.small.weight)record.small=entry;
    record.count++;
    message='Caught '+(trophy?'a trophy ':'')+FISH[species].name+'!';
  }else if(type==='sellFish'||type==='sellCreel'){
    const fish=type==='sellCreel'?h.fish:[findCatch(h,op.fish)];
    if(!fish.length)throw Error('Your creel is empty.');
    const n=fish.reduce((sum,item)=>sum+item.value,0);
    takeFish(h,fish.map(x=>x.id));credit(g,n);
    message='Sold '+fish.length+' fish for '+n.toLocaleString()+' coins.';
  }else if(type==='fillTown'){
    const order=townOrders(h,at).find(o=>o.id===op.order);
    if(!order||order.done||orderItems(h,order)<order.qty)throw Error('That town order is no longer ready.');
    if(order.kind==='stock')takeStock(h,order.item,order.qty);
    else takeFish(h,h.fish.filter(f=>!order.item||f.species===order.item).sort((a,b)=>a.value-b.value).slice(0,order.qty).map(f=>f.id));
    h.orders=Object.fromEntries(Object.entries(h.orders).filter(([key])=>key.startsWith(harvestDay(at)+'-')));
    h.orders[order.id]=true;credit(g,order.reward);
    message='Town order filled for '+order.reward.toLocaleString()+' coins.';
  }
  return {message,payload};
}

export function farmScene(h,limit=LIVESTOCK_LIMIT) {
  if(!h)return [];
  const describe=({id,species,sex,coat,shiny,name,matureAt})=>({id,species,sex,coat,shiny,name,matureAt});
  const visible=Math.max(0,Math.min(PASTURE_DISPLAY,limit-h.animals.length));
  return [...h.animals.map(describe),...pasture(h).slice(0,visible).map(({animal})=>({...describe(animal),pastured:true}))];
}

export function lineScene(h){
  const line=h?.lines?.find(entry=>entry.id===h.featuredLine);
  if(!line)return null;
  const {name,founder,champion,descendants}=line;
  return {name,founder,champion,descendants};
}
