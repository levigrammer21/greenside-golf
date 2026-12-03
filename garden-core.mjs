import {INCUBATOR_PRICES,incubatorCount,incubatorNests,firstFreeIncubator,setIncubatorNest} from './garden-incubators.mjs?v=4.6.1';
import {CHRISTMAS_END,HOLIDAY_DECOR,WINTER_SKIES,christmasOpen,noteWinterAction,winterAction} from './garden-holiday.mjs?v=4.6.1';
import {STALKS,tradeStalks} from './garden-stalks.mjs?v=4.6.1';
import {stockItems,stockSelection,requireUnlocked,addHarvest,manageStock} from './garden-inventory.mjs?v=4.6.1';
import {PLOTS,BED_SITES,EXHIBITS,PATH_SPOTS,PATH_STYLES,DECOR_SPOTS,bedSite,setBedSite,siteOccupant,specimens,placementConflict,pieceAt,stashKey,removePiece} from './garden-landscape.mjs?v=4.6.1';
export {PLOTS,DECOR_SPOTS};
import {applyEndgame,trophyScene} from './garden-endgame.mjs?v=4.6.1';
import {applyCrew,compareSeeds,handActive} from './garden-crew.mjs?v=4.6.1';
import {HOMESTEAD_ACTIONS,applyHomestead,farmScene,lineScene} from './garden-homestead.mjs?v=4.6.1';
import {CROPS,FERTILIZERS,MUTATIONS,WEATHER,WEATHER_ODDS,EGGS,PETS,EXPANSIONS,MILESTONES, BREEDING_LESSONS, BREEDING_CONTRACTS, CLUB_TRACKS, CLUB_PRIZE, SHINY_CHANCE} from './garden-catalog.mjs?v=4.6.1';
export {CROPS,FERTILIZERS,MUTATIONS,WEATHER,EGGS,PETS,EXPANSIONS,MILESTONES, BREEDING_LESSONS, BREEDING_CONTRACTS, CLUB_TRACKS, CLUB_PRIZE, SHINY_CHANCE};
export const SEASON='long-haul-2026';
export const GARDEN_VERSION='4.6.1';
export const YARD_LIMIT=6;
export const PET_CAPACITY=64;
export const MARKET_LIMIT=12;
const fertilizerBoost=plant=>FERTILIZERS[plant.fertilizer]?.mult??1;
export const seedBuyback=seed=>Math.floor(CROPS[seed.crop].price*.35);
const MINUTE=60_000;
const WINDOW=12*MINUTE;
const DAY=24*60*MINUTE;
const WEEK=7*DAY;
const MOD=4_294_967_296;

export const DECOR = {
  flowers: { name:'Wildflowers', icon:'🌼', price:380 },
  lantern: { name:'Path Lantern', icon:'🏮', price:900 },
  bench: { name:'Cedar Bench', icon:'🪑', price:1800 },
  trellis: { name:'Rose Arch', icon:'🌹', price:5300 },
  fountain:{name:'Garden Fountain',icon:'⛲',price:28000,color:'#b5c9b4'},
  topiary:{name:'Sculpted Stag',icon:'♧',price:125000,color:'#5e8c6a'},
  pavilion:{name:'Moonstone Pavilion',icon:'✦',price:580000,color:'#b9bad9'},
  ...HOLIDAY_DECOR
};
export const FAIR_CLASSES = [
  { name:'Biggest Harvest', description:'Your heaviest single crop', field:'weight', kind:'weight' },
  { name:'Best in Bloom', description:'The most valuable flower', field:'value', kind:'bloom' },
  { name:'Curiosity Table', description:'The most valuable mutated crop', field:'value', kind:'mutation' }
];

export const START = {x:511,y:518};
const GENES = ['size','yield','color','vigor'];

function hash(text) {
  let n = 2166136261;
  for (const char of String(text)) n = Math.imul(n ^ char.charCodeAt(0), 16777619);
  return n >>> 0;
}
export function random(key) {
  let seed = hash(key);
  return () => {
    seed = (seed + 0x6D2B79F5) >>> 0;
    let t = Math.imul(seed ^ seed >>> 15, seed | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / MOD;
  };
}
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const pick = (items, roll) => items[Math.floor(roll() * items.length)];
const addXP = (g, points) => { g.xp += points; };
export const level = g => Math.min(40, 1 + Math.floor(Math.sqrt(g.xp / 21)));
export const levelTarget = g => 21 * level(g) ** 2;
export const weightLabel = n => n >= 1000 ? (n / 1000).toFixed(2) + ' kg' : n + ' g';
export const saleLabel = n => Math.round(n).toLocaleString();
export const duration = ms => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  if (seconds >= 3600) return Math.floor(seconds / 3600) + 'h ' + Math.floor(seconds % 3600 / 60) + 'm';
  if (seconds >= 60) return Math.floor(seconds / 60) + 'm ' + seconds % 60 + 's';
  return seconds + 's';
};
export const cycle = now => Math.floor(now / WINDOW);
export function weatherAt(slot) {
  let ticket=random('weather-v2:'+slot)()*100;
  for(let i=0;i<WEATHER.length;i++){
    ticket-=WEATHER_ODDS[i];
    if(ticket<0)return WEATHER[i];
  }
  return WEATHER.at(-1);
}
export const isShiny=pet=>pet?.variant==='shiny';
export function winterWeather(now){
  if(!christmasOpen(now))return null;
  const slot=cycle(now);
  let ticket=random('winter-skies-v1:'+slot)();
  for(const [id,event] of Object.entries(WINTER_SKIES)){
    ticket-=event.frequency;
    if(ticket<0)return {...event,id,slot,end:Math.min(CHRISTMAS_END,(slot+1)*WINDOW)};
  }
  return null;
}
const canGetGift=plant=>plant&&!plant.weatherHits?.includes('santagift');
export function pendingWeather(garden,now){
  const slot=cycle(now), winter=winterWeather(now);
  if(winter?.id==='santa'&&garden.lastSanta!==slot&&garden.slots.some(canGetGift))return true;
  if(winter?.chance&&garden.slots.some(plant=>plant&&(plant.seenWinter??-1)<slot))return true;
  return weatherAt(slot).mutation!==null&&garden.slots.some(plant=>plant&&(plant.seenWeather??-1)<slot);
}
export const mutationKeys=item=>item?.mutations??(item?.mutation?[item.mutation]:[]);
export const inheritedKeys=item=>item?.inherited??(item?.heritable?mutationKeys(item):[]);
function pulse(g,now) {
  const slot=cycle(now), event=weatherAt(slot);
  const winter=winterWeather(now), changed=[];
  const grant=(plot,plant,mutation)=>{
    (plant.weatherHits??=[]).push(mutation);
    changed.push({plot,mutation});
  };
  if(winter?.id==='santa'&&g.lastSanta!==slot){
    const eligible=g.slots.flatMap((plant,plot)=>canGetGift(plant)?[plot]:[]);
    if(eligible.length){
      const plot=pick(eligible,random('santa-bed:'+g.owner+':'+slot));
      g.lastSanta=slot;
      grant(plot,g.slots[plot],winter.mutation);
    }
  }
  for(const [plot,plant] of g.slots.entries()){
    if(plant&&winter?.chance&&(plant.seenWinter??-1)<slot){
      plant.seenWinter=slot;
      if(!plant.weatherHits?.includes(winter.mutation)&&random('winter-presence:'+plant.id+':'+plant.n+':'+slot)()<
        winter.chance*(1+perk(g,'mutation'))*fertilizerBoost(plant))grant(plot,plant,winter.mutation);
    }
    if(!event.mutation)continue;
    if(!plant||(plant.seenWeather??-1)>=slot)continue;
    plant.seenWeather=slot;
    const hits=plant.weatherHits??=[];
    const rolled=random('presence:'+plant.id+':'+plant.n+':'+slot)();
    if(!hits.includes(event.mutation)&&rolled<event.online*(1+perk(g,'mutation'))*fertilizerBoost(plant)){
      grant(plot,plant,event.mutation);
    }
  }
  return changed;
}

export function weather(now) {
  const slot = cycle(now);
  return {...weatherAt(slot), next:weatherAt(slot+1).name, end:(slot+1)*WINDOW,
    upcoming:[1,2].map(offset=>({...weatherAt(slot+offset),starts:(slot+offset)*WINDOW}))};
}
export function market(g,now) {
  const slot=cycle(now), rare=Object.keys(CROPS).filter(k=>CROPS[k].rare&&!CROPS[k].seasonal);
  const unlocked=rare.filter(k=>CROPS[k].tier<=level(g));
  const locked=rare.filter(k=>CROPS[k].tier>level(g));
  const roll=random('seed-shed:'+slot);
  const featured=new Set([...(unlocked.length?[pick(unlocked,roll)]:[]),...(locked.length?[pick(locked,roll)]:[])]);
  return Object.entries(CROPS).filter(([id,crop])=>!crop.seasonal&&(!crop.rare||featured.has(id)))
    .map(([id,crop])=>({id,...crop,locked:level(g)<crop.tier,
      left:crop.rare?Math.max(0,2-(g.shop.slot===slot?g.shop.buys:0)):null}));
}
const orderWindow=now=>Math.floor(now/(6*60*MINUTE));
export const ordersEnd=now=>(orderWindow(now)+1)*6*60*MINUTE;
export const fairWeek=now=>Math.floor((now-4*DAY)/WEEK);
export const fairEnd=now=>(fairWeek(now)+1)*WEEK+4*DAY;

export function orders(g,now) {
  const slot=orderWindow(now), roll=random('orders:'+slot);
  const rank=level(g);
  const band=rank<4?rank:Math.floor(rank/4)*4;
  const rowId=slot;
  const all=Object.entries(CROPS).filter(([,c])=>!c.seasonal);
  const lists=[['radish','carrot'],['carrot','strawberry'],
    all.filter(([,c])=>!c.rare&&c.tier>=2&&c.tier<=Math.max(2,band)).map(([id])=>id),
    all.filter(([,c])=>c.tier>=Math.max(3,band-4)&&c.tier<=Math.max(3,band)).map(([id])=>id)];
  return lists.map((list,i)=>{
    const crop=pick(list,roll)??'starfruit';
    const qty=i===0?2: i===3?1:2+Math.floor(roll()*2);
    const mutation=i===3;
    const payout=Math.round(CROPS[crop].value*qty*(mutation?5.1:2.05));
    const id=rowId+'-'+i;
    return {id,crop,qty,payout,xp:[12,17,30,55][i],mutation,
      lock:level(g)<CROPS[crop].tier || mutation&&level(g)<3,done:!!g.orders[id]};
  });
}

export function milestoneProgress(g,task) {
  return task.key==='species'?Object.keys(g.journal).length:(g.stats[task.key]??0);
}
export const compostCost=plot=>45+Math.round(EXPANSIONS[plot].cost*.42);
export const crossCost=(a,b)=>Math.max(12,Math.round((CROPS[a.crop].price+CROPS[b.crop].price)*.13));
export const marketPayout=price=>Math.floor(price*9/10);
export function breedingLesson(g,id) {
  if(id==='first')return g.stats.harvests>0;
  if(id==='save')return g.stats.bred>0;
  return (g.stats.homebred??0)>0||Object.values(g.journal).some(row=>row.generation>1&&row.homebred===undefined);
}
export function breedingMatch(crop,id) {
  if(id==='honey')return crop.crop==='carrot'&&mutationKeys(crop).includes('gold');
  if(id==='lineage')return crop.generation>=2;
  if(id==='double')return mutationKeys(crop).length>=2;
  return false;
}
export function clubProject(week) {
  const titles=['The Harvest Table','The Garden Picnic','The Saturday Produce Box','The Clubhouse Feast'];
  return {week,name:titles[(week%titles.length+titles.length)%titles.length],tracks:CLUB_TRACKS,prize:CLUB_PRIZE};
}
export const blankClubTotals=()=>({roots:0,flowers:0,fruit:0});
export const clubTotal=totals=>CLUB_TRACKS.reduce((sum,t)=>sum+(totals?.[t.id]??0),0);
export const clubComplete=totals=>CLUB_TRACKS.every(t=>(totals?.[t.id]??0)>=t.target);
export function clubMatch(crop,track) {
  const family=CROPS[crop.crop].family;
  if(track==='roots')return family==='root';
  if(track==='flowers')return family==='bloom';
  return track==='fruit'&&['berry','tree'].includes(family)&&mutationKeys(crop).length>0;
}
export function awayReport(g,from,now) {
  if(!Number.isFinite(from)||from<=0||now-from<60_000)return null;
  const ripe=g.slots.flatMap((p,i)=>p&&p.ready>from&&p.ready<=now?[{plot:i,...phenotype(p,g)}]:[]);
  ripe.sort((a,b)=>b.unit-a.unit);
  const eggs=incubatorNests(g).filter(egg=>egg&&egg.ready>from&&egg.ready<=now);
  const egg=eggs[0]?.type??null;
  const current=weather(now), previous=weather(from);
  const changedWeather=previous.name!==current.name?current:null;
  if(!ripe.length&&!egg&&!changedWeather)return null;
  return {ripe,egg,eggs,weather:changedWeather};
}
function newSeed(crop, id, roll = random(id)) {
  const genes = Object.fromEntries(GENES.map(gene => [gene, 28+Math.floor(roll()*48)]));
  return {id,crop,genes,mutation:null,generation:1,parents:[],label:''};
}
const starterSeed = (crop,i,owner) => newSeed(crop,'starter-'+owner+'-'+crop+'-'+i);
export function newGarden(now, owner = "guest") {
  return {
    schema:2, season:SEASON, owner, rev:0, coins:46, xp:0, expansion:0, born:now, slots:Array(24).fill(null),
    seeds:['radish','radish','carrot'].map((crop,i)=>starterSeed(crop,i,owner)),
    produce:[], display:[], eggs:[{id:'starter-meadow-'+owner,type:'meadow'}], nest:null, pets:[], pet:null, yardPets:[],
    orders:{}, milestones:{}, compost:{}, breeding:{lessons:{},week:null,contracts:{}}, marketCount:0,
    shop:{slot:-1,buys:0}, decor:{}, stats:{harvests:0,spent:0,earned:0,bred:0,eggs:0,mutations:0,orders:0,homebred:0},
    journal:{}, fair:{}, updated:now
  };
}

export function yardIds(g) {
  const owned = new Set(g.pets.map(p => p.id));
  const placed = g.yardPets ?? [g.pet, ...owned];
  return [...new Set([g.pet, ...placed].filter(id => owned.has(id)))].slice(0,YARD_LIMIT);
}
function placePet(g, id) {
  if (g.yardPets.includes(id)) return;
  if (g.yardPets.length >= YARD_LIMIT) throw Error('Six pets are outside. Move one to storage first.');
  g.yardPets.push(id);
}

export function seedGroups(seeds,sorted=false) {
  const groups = new Map();
  for (const seed of seeds) {
    if (!groups.has(seed.crop)) groups.set(seed.crop,{crop:seed.crop,bred:0,seeds:[]});
    const group = groups.get(seed.crop);
    group.seeds.push(seed);
    if (seed.generation > 1) group.bred++;
  }
  const result=[...groups.values()];
  return sorted?result:result.sort((a,b)=>CROPS[a.crop].name.localeCompare(CROPS[b.crop].name));
}
export function uniqueSeedReason(seed){
  if(CROPS[seed.crop].seasonal)return 'Seasonal';
  if(mutationKeys(seed).length||inheritedKeys(seed).length)return 'Mutated';
  if(seed.generation>1||seed.label||seed.parents?.length||seed.bredBy)return 'Bred line';
  return null;
}
export const ordinarySeed=seed=>!CROPS[seed.crop].rare&&seed.generation===1&&!uniqueSeedReason(seed);

export function spareSeedIds(seeds) {
  const kept=new Map(), spares=new Set();
  for(const seed of seeds){
    if(seed.locked||seed.starred||!ordinarySeed(seed))continue;
    const best=kept.get(seed.crop);
    if(!best){
      kept.set(seed.crop,seed);
    }else if(compareSeeds(seed,best)<0){
      spares.add(best.id);
      kept.set(seed.crop,seed);
    }else {
      spares.add(seed.id);
    }
  }
  return spares;
}
export function petOf(g) {
  const pet = g.pets.find(candidate => candidate.id === g.pet);
  return pet ? {...pet,...PETS[pet.species], bond:1+Math.min(4,Math.floor(Math.sqrt(pet.xp/8)))} : null;
}
const perk = (g,kind) => {
  const pet = petOf(g);
  if (!pet) return 0;
  if (pet.effect===kind){
    const base={Common:.07,Uncommon:.10,Rare:.14,Epic:.18,Legendary:.23,Mythic:.28}[pet.rarity];
    return base+pet.bond*.035;
  }
  return 0;
};
const bond = g => { const pet = g.pets.find(p => p.id === g.pet); if (pet) pet.xp++; };
const coins = (g,n) => { if (g.coins < n) throw Error('You need '+(n-g.coins)+' more coins.'); g.coins -= n; g.stats.spent += n; };
const earn = (g,n) => { g.coins += n; g.stats.earned += n; };
const read = (list,id) => list.find(item=>item.id===id);
const get = (list,id,what) => {
  const item = read(list,id);
  if (!item) throw Error(what+' is no longer available.');
  return item;
};
const remove = (list,id) => list.splice(list.findIndex(x=>x.id===id),1)[0];
export const plotCount = g => EXPANSIONS[g.expansion].count;
export const standoutCrop=p=>CROPS[p.crop].rare||p.weight>=CROPS[p.crop].weight*2.7||
  mutationKeys(p).length>=3||mutationKeys(p).some(key=>MUTATIONS[key]?.exotic||MUTATIONS[key]?.seasonal||['crystal','rainbow','aurora','giant'].includes(key));
export const canFair = (crop, kind) => kind === 'weight' || (kind==='bloom' ? CROPS[crop.crop].family==='bloom' : !!crop.mutation);

const exoticMutations=Object.entries(MUTATIONS).filter(([,m])=>m.exotic).reverse();
export function phenotype(plant, g) {
  const roll = random(plant.id+'#'+plant.n);
  const crop = CROPS[plant.seed.crop];
  const genes = plant.seed.genes;
  const conditions=new Set();
  for(let i=cycle(plant.started);i<=cycle(plant.ready);i++) {
    const key=weatherAt(i).mutation;
    if(key)conditions.add(key);
  }
  const passive=[...conditions].sort((a,b)=>MUTATIONS[b].value-MUTATIONS[a].value);
  if(genes.size>=72)passive.push('giant');
  if(!conditions.has('mosaic'))passive.push('mosaic');
  const inheritedSeed=mutationKeys(plant.seed);
  const hits=new Set(plant.weatherHits??[]);
  for(const key of inheritedSeed)if(roll()<retainedMutationChance(g))hits.add(key);
  for(const key of passive){
    if(!hits.has(key)&&roll()<MUTATIONS[key].chance*(1+perk(g,'mutation'))*fertilizerBoost(plant)){hits.add(key);break;}
  }
  if(plant.exotics){
    const wonder=random(plant.id+':wonder:'+plant.n);
    for(const [key,trait] of exoticMutations){
      if(!hits.has(key)&&wonder()<trait.chance*fertilizerBoost(plant)*(1+perk(g,'mutation'))){hits.add(key);break;}
    }
  }
  const mutations=[...hits].sort((a,b)=>MUTATIONS[b].value-MUTATIONS[a].value);
  const mutation=mutations[0]??null;
  const weight=Math.round(crop.weight*weightFactor(genes.size)*(.73+roll()*.65)*(hits.has('santagift')?7:hits.has('titan')?5:hits.has('giant')?2.8:1));
  const count=1+(roll()<doubleChance(genes.yield)?1:0);
  const inherited=mutations.filter(key=>inheritedSeed.includes(key)||roll()<(key==='aurora'||key==='crystal'?.20:.37)+perk(g,'breed')*.38);
  const boost=mutation?MUTATIONS[mutation].value+mutations.slice(1).reduce((sum,key)=>sum+(MUTATIONS[key].value-1)*.45,0):1;
  const unit=Math.max(1,Math.round(crop.value*(.73+weight/crop.weight*.27)*boost*(1+perk(g,'sale'))));
  return {id:plant.id+'-'+plant.n,crop:plant.seed.crop,genes,weight,count,value:unit*count,unit,
    mutation,mutations,heritable:inherited.length>0,inherited,generation:plant.seed.generation,
    parents:plant.seed.parents,seedId:plant.seed.id,label:plant.seed.label};
}
const weightFactor = size => .56 + size/79;
const doubleChance = yieldGene => Math.max(0,(yieldGene-44)/165);
const retainedMutationChance = garden => Math.min(.97,.79+perk(garden,'breed')*.35);
export function previewSeed(seed, garden) {
  const crop = CROPS[seed.crop], genes = seed.genes;
  const base = {...seed,genes:{...genes,vigor:50}};
  const predicted = crop.weight*weightFactor(genes.size);
  return {
    growth:plantTime(seed), baseGrowth:plantTime(base),
    lowWeight:Math.round(predicted*.73), highWeight:Math.round(predicted*1.38),
    sizeChange:Math.round((weightFactor(genes.size)/weightFactor(50)-1)*100),
    extraChance:Math.round(doubleChance(genes.yield)*100),
    colossal:genes.size>=72, returnChance:mutationKeys(seed).length?Math.round(retainedMutationChance(garden)*100):0
  };
}
function plantTime(seed, repeat = false, enriched = false) {
  return Math.round(CROPS[seed.crop].time * 1000 * (1.19 - seed.genes.vigor/240) * (repeat ? .64 : 1) * (enriched ? .85 : 1));
}
const harvestCycle=(plant,now,enriched)=>({...plant,started:now,ready:now+plantTime(plant.seed,true,enriched),
  watered:false,hold:false,fertilizer:null,seenWeather:-1,weatherHits:[]});

function waterPlant(g,plant,now) {
  plant.watered=true;
  plant.ready=Math.max(now+1000,plant.ready-Math.floor((plant.ready-plant.started)*(.22+perk(g,'water'))));
}

function fertilizePlant(g,plant,dose,at){
  const boost=Object.hasOwn(FERTILIZERS,dose)?FERTILIZERS[dose]:null;
  if(!boost)throw Error('Choose a fertilizer.');
  if(plant.fertilizer)throw Error('This crop already has fertilizer.');
  if(at>=plant.ready)throw Error('Apply fertilizer while the crop is still growing.');
  coins(g,boost.price);
  plant.fertilizer=dose;
  return boost.name;
}

function collect(g, plant, now, roll) {
  const result = {...phenotype(plant,g),at:now};
  if (g.produce.length>=145) throw Error('Your basket is full. Sell or display some produce first.');
  g.produce.unshift(result);
  const log = g.journal[result.crop] ?? {count:0,weight:0,best:0,mutations:[],generation:0};
  log.count+=result.count;
  log.weight=Math.max(log.weight,result.weight);
  if(result.unit>log.best){
    log.best=result.unit;
    log.record={value:result.unit,weight:result.weight,label:result.label,mutations:result.mutations,at:now};
  }
  log.generation=Math.max(log.generation,result.generation);
  const mine=result.generation>1&&(!plant.seed.bredBy||plant.seed.bredBy===g.owner);
  if(mine){g.stats.homebred=(g.stats.homebred??0)+1;log.homebred=true;}
  else if(result.generation>1&&log.homebred===undefined)log.homebred=false;
  log.mutations=[...new Set([...log.mutations,...result.mutations])];
  g.journal[result.crop]=log;
  g.stats.harvests++;
  if (result.mutation) g.stats.mutations++;
  addXP(g,4+CROPS[result.crop].tier*3+result.mutations.length*3);
  const extras = [];
  if (g.seeds.length<115 && roll() < .135 + perk(g,'seeds')*.7) {
    const rare = Object.keys(CROPS).filter(k=>CROPS[k].rare && !CROPS[k].seasonal && CROPS[k].tier <= level(g));
    const crop = rare.length && roll()<.13 ? pick(rare,roll) : result.crop;
    g.seeds.push(newSeed(crop,result.id+'-found',roll));
    extras.push(CROPS[crop].name+' seed');
  }
  if (g.eggs.length<12 && roll()<.045+perk(g,'seeds')*.15) {
    const type=eggDrop(g,roll);
    g.eggs.push({id:result.id+'-egg',type});
    extras.push(EGGS[type].name);
  }
  bond(g);
  return {result,extras};
}

function eggDrop(g,roll) {
  const pool=Object.entries(EGGS).filter(([,egg])=>!egg.seasonal&&level(g)>=egg.level);
  return pool[Math.floor(Math.pow(roll(),1.7)*pool.length)][0];
}
export function seedInheritance(a,b,garden) {
  const mutations=[...new Set([...inheritedKeys(a),...inheritedKeys(b)])];
  return {mutations,chance:mutations.length?Math.min(.92,.54+perk(garden,'breed')):0};
}
export function listingAsset(g,kind,id) {
  if(kind==='seed'){
    const seed=get(g.seeds,id,'That seed');
    requireUnlocked([seed]);
    return seed;
  }
  if(kind==='pet')return get(g.pets,id,'That pet');
  throw Error('Choose a seed or pet.');
}
function putAsset(g,kind,item) {
  const seed=kind==='seed', list=seed?g.seeds:g.pets;
  if(list.length>=(seed?115:PET_CAPACITY))throw Error(seed?'Your Seed Tin is full.':'Your pet storage is full.');
  if(!(seed?CROPS[item?.crop]:PETS[item?.species])||list.some(x=>x.id===item.id)||
    (seed&&stockItems(g,'seed',true).some(x=>x.id===item.id)))throw Error('This item is unavailable.');
  list.push(item);
}
function takeProduce(g,item) {
  if(item.count===1)remove(g.produce,item.id);
  else {item.value=(item.unit??Math.round(item.value/item.count))*(item.count-1);item.count--;}
}
function grant(g,reward,id) {
  if(reward.seed&&g.seeds.length>=115)throw Error('Make room in your Seed Tin to collect this reward.');
  if(reward.egg&&g.eggs.length>=12)throw Error('Make room in your egg basket to collect this reward.');
  if(reward.coins)earn(g,reward.coins);
  if(reward.seed)g.seeds.push(newSeed(reward.seed,id+'-seed'));
  if(reward.egg)g.eggs.push({id:id+'-egg',type:reward.egg});
}
export function seedBonusChance(g) {
  return Math.min(.72,.25+Math.max(perk(g,'seeds'),perk(g,'breed'))*1.3);
}
function takePet(g,id) {
  remove(g.pets,id);
  g.yardPets=g.yardPets.filter(x=>x!==id);
  if(g.pet===id)g.pet=null;
}


export function compatible(a,b) {
  return !!a && !!b && a.id!==b.id && CROPS[a.crop].family===CROPS[b.crop].family && a.seedId!==b.seedId;
}

export function action(garden, op) {
  const g = structuredClone(garden);
  g.yardPets = yardIds(g);
  g.owner=op.owner??g.owner??'guest';
  const {type, at, id} = op;
  const roll = random(id);
  let message='', payload=null;
  const weatherChanges=type!=='crewPulse'&&(op.online||type==='weatherPulse')?pulse(g,at):[];
  if(type==='starSeed'){
    if(typeof op.starred!=='boolean')throw Error('Choose whether to star this seed.');
    const seed=get(g.seeds,op.seed,'That seed');
    if(op.starred)seed.starred=true;
    else delete seed.starred;
    message=op.starred?'Seed starred.':'Seed star removed.';
  } else if(type==='moveStock'||type==='lockStock'){
    message=manageStock(g,op);
  } else if(HOMESTEAD_ACTIONS.has(type)){
    ({message,payload}=applyHomestead(g,op,roll,op.cast?random(op.cast.id):roll));
  } else if(['fairSubmit','fairClaim','fairDisplay','millDonate'].includes(type)){
    ({message,payload=null}=applyEndgame(g,op));
  } else if(['hireHand','toggleHand','crewPen','crewBed','crewPulse'].includes(type)){
    ({message,payload=null}=applyCrew(g,op,roll,coins,{waterPlant,fertilizePlant}));
    if(type==='crewPulse'&&op.online)payload.weather=pulse(g,at);
  } else if(type==='stalkTrade'){
    payload=tradeStalks(g,op,coins);
    const shares=payload.shares+' '+(payload.shares===1?'share':'shares');
    message=(payload.side==='buy'?'Bought ':'Sold ')+shares+' of '+STALKS[payload.stock].name+' for '+saleLabel(payload.total)+' coins.';
  } else if(type==='weatherPulse'){
    payload=weatherChanges;
  } else if (type==='buy') {
    const offer = market(g,at).find(x=>x.id===op.crop);
    const qty = Number(op.qty);
    if (!offer || offer.locked || !Number.isInteger(qty) || qty<1 || qty>5) throw Error('That seed is unavailable.');
    if (offer.left!==null && qty>offer.left) throw Error('The rare seed is sold out for this rotation.');
    if (g.seeds.length + qty > 115) throw Error('Your seed tin is full.');
    coins(g,offer.price*qty);
    for (let i=0; i<qty; i++) g.seeds.push(newSeed(op.crop,id+'-'+i,roll));
    if (offer.rare) g.shop={slot:cycle(at),buys:2-offer.left+qty};
    message = 'Picked up '+qty+' '+offer.name+' '+(qty===1?'seed.':'seeds.');
  } else if(type==='moveBed'||type==='placeBed'){
    const {plot,site,from}=op;
    if(!Number.isInteger(plot)||plot<0||plot>=plotCount(g)||!Number.isInteger(site)||!BED_SITES[site])throw Error('Choose a bed and an open site.');
    const current=bedSite(g,plot), placing=type==='placeBed';
    if(placing){
      if(current!==null)throw Error('That bed is already placed.');
      if(!BED_SITES[site].label)throw Error('Choose a square on the design grid.');
    }else{
      if(current===null)throw Error('Place this bed before moving it.');
      if(from!==undefined&&current!==from)throw Error('That bed moved. Open the layout again.');
    }
    if(siteOccupant(g,site,plotCount(g))!==undefined)throw Error('A bed already occupies that site.');
    if(placementConflict(g,plotCount(g),site,'bed',{plot}))throw Error('Leave room for nearby beds and decorations.');
    setBedSite(g,plot,site);
    message='Bed '+(plot+1)+(placing?' placed and ready to plant.':' moved with its crop and soil.');
  } else if(type==='gridPlace'||type==='gridMove'||type==='gridStore'){
    const from=op.from, moving=type!=='gridPlace';
    const piece=moving?pieceAt(g,from):op.piece;
    if(!piece||(moving&&piece!==op.piece))throw Error('That decoration or path moved. Select it again.');
    const [kind,id]=piece.split(':');
    const catalog=kind==='d'?DECOR:kind==='p'?PATH_STYLES:null;
    if(!catalog||!Object.hasOwn(catalog,id))throw Error('Choose a decoration or path.');
    const spec=catalog[id], storage=g.decor.storage??={}, key=stashKey(piece);
    const tiles=g.decor.grid??={};
    if(type==='gridStore'){
      if((storage[key]??0)>=99)throw Error('Storage is full for that item.');
      removePiece(g,from);
      storage[key]=(storage[key]??0)+1;
      message=spec.name+' moved to storage.';
    }else{
      const {site}=op;
      if(!Number.isInteger(site)||!BED_SITES[site]?.label||placementConflict(g,plotCount(g),site,kind,{from}))
        throw Error('Choose a clear grid square.');
      if(moving){
        if(from.kind==='grid'&&from.site===site)throw Error('Choose a different square.');
        removePiece(g,from);
      }else if(storage[key]){
        if(--storage[key]===0)delete storage[key];
      }else{
        if(!spec.price)throw Error('Get this decoration from the Christmas Market.');
        coins(g,spec.price);
      }
      tiles[site]=piece;
      message=spec.name+(moving?' moved.':' placed.');
    }
  } else if(type==='gardenPath'){
    if(!Number.isInteger(op.site)||!PATH_SPOTS[op.site]||(op.style!==null&&!Object.hasOwn(PATH_STYLES,op.style)))throw Error('Choose a path site and material.');
    const paths=g.decor.paths??={};
    if(paths[op.site]===op.style||(!paths[op.site]&&op.style===null))throw Error('This path already looks that way.');
    if(op.style){coins(g,PATH_STYLES[op.style].price);paths[op.site]=op.style;}
    else delete paths[op.site];
    message=op.style?'Path placed.':'Path removed.';
  } else if(type==='showCrop'||type==='unshowCrop'){
    if(!Number.isInteger(op.site)||!EXHIBITS[op.site])throw Error('Choose a showcase bed.');
    const showcase=g.decor.specimens??={};
    if(type==='showCrop'){
      if(showcase[op.site])throw Error('Clear that showcase bed first.');
      const item=get(g.produce,op.crop,'That harvest');
      showcase[op.site]={...item,count:1,value:item.unit};
      takeProduce(g,item);
      message='Specimen preserved in your showcase.';
    }else{
      const item=specimens(g)[op.site];
      if(!item)throw Error('This showcase bed is empty.');
      addHarvest(g.produce,item,145,'Make room in your basket first.');
      delete showcase[op.site];
      message='Specimen returned to your basket.';
    }
  } else if(type==='sellSeeds'){
    if(!Array.isArray(op.seeds)||!op.seeds.length||op.seeds.length>115)throw Error('Choose seeds to sell.');
    const ids=new Set(op.seeds);
    if(ids.size!==op.seeds.length)throw Error('Each seed can be sold once.');
    const seeds=[...ids].map(id=>get(g.seeds,id,'That seed'));
    requireUnlocked(seeds);
    const value=seeds.reduce((sum,seed)=>sum+seedBuyback(seed),0);
    g.seeds=g.seeds.filter(seed=>!ids.has(seed.id));
    earn(g,value);
    message='Sold '+seeds.length+(seeds.length===1?' seed for ':' seeds for ')+saleLabel(value)+' coins.';
  } else if (['plant','water','harvest','clear','compost','holdCrop','fertilize'].includes(type)) {
    const i = op.plot;
    if (!Number.isInteger(i) || i<0 || i>=plotCount(g)) throw Error('That bed is still locked.');
    if(bedSite(g,i)===null)throw Error('Place this bed in Garden Designer first.');
    const plant = g.slots[i];
    if(op.expectedPlant!==undefined&&op.expectedPlant!==(plant?plant.id+'#'+plant.n:null))throw Error('This bed changed. Open it again to continue.');
    if(type==='compost'){
      if(g.compost[i])throw Error('This bed already has enriched soil.');
      coins(g,compostCost(i));g.compost[i]=true;
      message='Soil enriched. Future crops in this bed grow 15% faster.';
    } else if (type==='plant') {
      if (plant) throw Error('This bed already has a plant.');
      const seed=get(g.seeds,op.seed,'That seed');
      requireUnlocked([seed]);
      remove(g.seeds,seed.id);
      g.slots[i]={id,seed,started:at,ready:at+plantTime(seed,false,g.compost[i]),watered:false,n:0,exotics:true,seenWeather:-1,weatherHits:[]};
      message='Planted '+CROPS[seed.crop].name+'.';
    } else {
      if (!plant) throw Error('This bed is empty.');
      if(type==='fertilize'){
        message=fertilizePlant(g,plant,op.fertilizer,at)+' applied.';
      }else if(type==='holdCrop'){
        plant.hold=typeof op.hold==='boolean'?op.hold:!plant.hold;
        message=plant.hold?'Saved for the storm. You can still pick it by hand.':'This bed can be picked with Harvest Ready.';
      } else if (type==='clear') {
        if (plant.n===0 && at<plant.ready && g.seeds.length<115) g.seeds.push(plant.seed);
        g.slots[i]=null;
        message='Bed cleared.';
      } else if (type==='water') {
        if (plant.watered || at>=plant.ready) throw Error('This plant has enough water.');
        waterPlant(g,plant,at);
        message='Watered. It’ll be ready sooner.';
      } else {
        if (at<plant.ready) throw Error('That harvest needs a little more time.');
        payload=collect(g,plant,at,roll);
        plant.n++;
        g.slots[i]=plant.n>=CROPS[plant.seed.crop].harvests ? null :
          harvestCycle(plant,at,g.compost[i]);
        message='Harvested '+CROPS[payload.result.crop].name+'.';
      }
    }
  } else if (type==='harvestReady') {
    const ready=g.slots.map((plant,i)=>({plant,i})).filter(({plant})=>plant&&!plant.hold&&at>=plant.ready);
    if (!ready.length) throw Error('Your next harvest is still growing.');
    const results=[];
    for (const {plant,i} of ready.slice(0,145-g.produce.length)) {
      results.push({plot:i,...collect(g,plant,at,roll)});
      plant.n++;
      g.slots[i]=plant.n>=CROPS[plant.seed.crop].harvests?null:
        harvestCycle(plant,at,g.compost[i]);
    }
    if (!results.length) throw Error('Your basket is full.');
    payload=results;
    message='Harvested '+results.length+' '+(results.length===1?'bed.':'beds.');
  } else if (type==='sell'||type==='sellAll'||type==='sellCrops') {
    const stored=type==='sellCrops'&&op.stored===true;
    const source=stockItems(g,'crop',stored);
    const items=type==='sellAll'?source.filter(p=>!p.locked&&!p.mutation&&!CROPS[p.crop].rare&&!standoutCrop(p)):
      type==='sellCrops'?stockSelection(source,op.items):[get(source,op.crop,'That harvest')];
    if (!items.length) throw Error('There’s no ordinary produce to sell.');
    requireUnlocked(items);
    const value=items.reduce((sum,p)=>sum+p.value,0);
    const ids=new Set(items.map(p=>p.id));
    const remaining=source.filter(p=>!ids.has(p.id));
    if(stored)g.inventoryStorage.produce=remaining;
    else g.produce=remaining;
    earn(g,value);
    message='Sold produce for '+saleLabel(value)+' coins.';
  } else if (type==='discardSeed') {
    requireUnlocked([get(g.seeds,op.seed,'That seed')]);
    remove(g.seeds,op.seed);
    message='Seed removed from your tin.';
  } else if (type==='display'||type==='undisplay') {
    const from=type==='display'?g.produce:g.display;
    const to=type==='display'?g.display:g.produce;
    const item=get(from,op.crop,'That harvest');
    addHarvest(to,item,type==='display'?16:145,'There’s no room to move this harvest.');
    remove(from,op.crop);
    message=type==='display'?'Added to your display.':'Moved back to your basket.';
  } else if (type==='saveSeed'||type==='cross') {
    const fruits=type==='cross'?2:1;
    const minimum=fruits*2;
    const available=115-g.seeds.length;
    if(available<minimum)throw Error('Make room for '+minimum+' seeds in your Seed Tin.');
    const bonusRoll=random(id+':seed-yield');
    const bonuses=Array.from({length:fruits},()=>bonusRoll()<seedBonusChance(g)?1:0).reduce((a,b)=>a+b,0);
    const count=Math.min(available,minimum+bonuses);
    const a=get(g.produce,op.a,'Your first harvest');
    const b=type==='cross'?get(g.produce,op.b,'Your second harvest'):null;
    requireUnlocked([a,b]);
    if (b&&!compatible(a,b)) throw Error('Choose two plants from the same crop family and different original seeds.');
    if (b&&level(g)<2) throw Error('Crossbreeding unlocks at Garden Level 2.');
    if(b)coins(g,crossCost(a,b));
    const inherited=seedInheritance(a,b,g);
    for (let i=0;i<count;i++) {
      const crop=b&&roll()<.5?b.crop:a.crop;
      const genes=Object.fromEntries(GENES.map(gene=>{
        const trait=b&&roll()<.5?b.genes[gene]:a.genes[gene];
        return [gene,clamp(trait+Math.round((roll()-.42)*(b?28:16)),0,100)];
      }));
      const mutations=inherited.mutations.filter(()=>roll()<inherited.chance);
      const mutation=mutations[0]??null;
      g.seeds.push({id:id+'-'+i,crop,genes,mutation,mutations,generation:Math.max(a.generation,b?.generation??0)+1,
        parents:[a.id,...(b?[b.id]:[])],bredBy:g.owner,label:String(op.label??'').trim().slice(0,24) || a.label || b?.label || ''});
    }
    for(const harvest of [a,b].filter(Boolean))takeProduce(g,harvest);
    g.stats.bred+=count;
    addXP(g,b?12:4);
    bond(g);
    payload=g.seeds.slice(-count);
    message=count+(b?' crossed':'')+' seeds added to your Seed Tin.';
  } else if(type==='breedingLesson'||type==='breedingContract'){
    const book=g.breeding??={lessons:{},week:null,contracts:{}};
    const lesson=type==='breedingLesson';
    const entry=(lesson?BREEDING_LESSONS:BREEDING_CONTRACTS).find(row=>row.id===op.task);
    const week=fairWeek(at);
    if(!entry)throw Error('This task is unavailable.');
    if(!lesson&&book.week!==week){book.week=week;book.contracts={};}
    const completed=lesson?book.lessons:book.contracts;
    if(completed[entry.id])throw Error('You already collected this reward.');
    if(lesson&&!breedingLesson(g,entry.id))throw Error('Finish the steps on the card first.');
    if(!lesson){
      const item=get(g.produce,op.crop,'That harvest');
      requireUnlocked([item]);
      if(!breedingMatch(item,entry.id))throw Error('This crop does not match the order.');
      takeProduce(g,item);
    }
    grant(g,entry,id);
    completed[entry.id]=true;
    message='Reward collected for '+entry.name+'!';
  } else if(type==='clubDonate'){
    const item=get(g.produce,op.crop,'That harvest');
    requireUnlocked([item]);
    if(!clubMatch(item,op.track))throw Error('That crop does not match this contribution.');
    takeProduce(g,item);
    message='One crop contributed to the club order.';
  } else if(type==='clubPrize'){
    grant(g,CLUB_PRIZE,id);
    message='Club reward collected!';
  } else if (type==='order') {
    const order=orders(g,at).find(o=>o.id===op.order);
    if (!order || order.done || order.lock) throw Error('That order is unavailable.');
    const items=g.produce.filter(p=>!p.locked&&p.crop===order.crop&&Boolean(p.mutation)===order.mutation).sort((a,b)=>a.value/a.count-b.value/b.count);
    if (items.reduce((n,p)=>n+p.count,0)<order.qty) throw Error('The farm stand needs '+order.qty+(order.mutation?' mutated ':' ordinary ')+CROPS[order.crop].name+'.');
    let needed=order.qty;
    for (const item of items) {
      if (item.count<=needed) {needed-=item.count;remove(g.produce,item.id);}
      else {item.value=Math.round(item.value/item.count*(item.count-needed));item.count-=needed;needed=0;}
      if (!needed) break;
    }
    g.orders=Object.fromEntries(Object.entries(g.orders).filter(([key])=>key.startsWith(orderWindow(at)+'-')));
    g.orders[order.id]=true;g.stats.orders++;
    earn(g,order.payout);
    addXP(g,order.xp);
    if (g.eggs.length<12 && roll()<.12) {
      g.eggs.push({id:id+'-egg',type:eggDrop(g,roll)});
      message='Order filled. The customer left an egg!';
    } else message='Order filled for '+saleLabel(order.payout)+' coins.';
  } else if(type==='milestone'){
    const task=MILESTONES.find(item=>item.id===op.task);
    if(!task||g.milestones[task.id]||milestoneProgress(g,task)<task.target)throw Error('This goal is not ready to claim.');
    g.milestones[task.id]=true;earn(g,task.coins);
    message='Goal complete! Earned '+saleLabel(task.coins)+' coins.';
  } else if (type==='expand') {
    const unlock=EXPANSIONS[g.expansion+1];
    if (!unlock) throw Error('Your garden is fully expanded.');
    const plot=unlock.count-1;
    if(op.expectedPlot!==undefined&&op.expectedPlot!==plot)throw Error('The next bed changed. Check the Garden menu.');
    if (level(g)<unlock.level) throw Error('Reach Garden Level '+unlock.level+' first.');
    coins(g,unlock.cost);
    setBedSite(g,plot,null);
    g.expansion++;
    payload=plot;
    message='Bed '+unlock.count+' unlocked. Pick a square to place it.';
  } else if(type==='winterClaim'||type==='winterBuy'){
    message=winterAction(g,op,newSeed);
  } else if(type==='buyIncubator'){
    const count=incubatorCount(g);
    if(count>=INCUBATOR_PRICES.length)throw Error('The lodge already has three incubators.');
    if(op.count!==count)throw Error('The incubator room changed. Open it again.');
    coins(g,INCUBATOR_PRICES[count]);
    g.incubatorCount=count+1;
    message='Incubator '+g.incubatorCount+' is ready to use.';
  } else if (type==='buyEgg') {
    const egg=EGGS[op.egg];
    if (!egg || egg.seasonal || level(g)<egg.level) throw Error('That egg is still locked.');
    if (g.eggs.length>=12) throw Error('Your egg basket is full.');
    coins(g,egg.price);
    g.eggs.push({id,type:op.egg});
    message=egg.name+' added to your basket.';
  } else if (type==='incubate') {
    const slot=op.slot??firstFreeIncubator(g);
    if(!Number.isInteger(slot)||slot<0||slot>=incubatorCount(g)||incubatorNests(g)[slot])
      throw Error('Choose an empty incubator.');
    const egg=get(g.eggs,op.egg,'That egg');
    setIncubatorNest(g,slot,{...remove(g.eggs,egg.id),ready:at+EGGS[egg.type].time*1000});
    message='Egg is warming up in incubator '+(slot+1)+'.';
  } else if (type==='hatch') {
    const nests=incubatorNests(g);
    const slot=op.slot??nests.findIndex(egg=>egg&&egg.ready<=at);
    const current=Number.isInteger(slot)?nests[slot]:null;
    if(!current||at<current.ready)throw Error('Your egg needs more time.');
    if(op.expectedEgg&&op.expectedEgg!==current.id)throw Error('This incubator changed. Check the egg again.');
    if (g.pets.length>=PET_CAPACITY) throw Error('Your pet lodge is full. Make room first.');
    const egg=EGGS[current.type], draw=random('egg:'+current.id);
    let index=0, ticket=draw()*100;
    while (index<egg.odds.length-1 && ticket>=egg.odds[index]) {ticket-=egg.odds[index];index++;}
    const species=egg.species[index];
    const shiny=random('shiny:'+current.id)()<SHINY_CHANCE;
    const pet={id:'pet-'+current.id,species,coat:Math.floor(draw()*6),mark:Math.floor(draw()*4),
      variant:shiny?'shiny':null,name:'',xp:0,hatched:at};
    g.pets.push(pet);
    if (g.yardPets.length<YARD_LIMIT) {
      g.yardPets.push(pet.id);
      g.pet??=pet.id;
    }
    setIncubatorNest(g,slot,null);
    g.stats.eggs++;
    addXP(g,14);
    payload=pet;
    message='A '+(shiny?'Shiny ':'')+PETS[species].name+' hatched!';
  } else if (['equip','movePet','renamePet','releasePet'].includes(type)) {
    const pet=get(g.pets,op.pet,'That pet');
    if (type==='equip') {
      if(g.pet===pet.id){g.pet=null;message='Your companion is roaming the garden.';}
      else {placePet(g,pet.id);g.pet=pet.id;message='Your companion is following you.';}
    } else if (type==='movePet') {
      if(op.out){placePet(g,pet.id);message='Pet let out to roam.';}
      else {
        g.yardPets=g.yardPets.filter(id=>id!==pet.id);
        if(g.pet===pet.id)g.pet=null;
        message='Pet moved to storage.';
      }
    } else if (type==='renamePet') {
      pet.name=String(op.name??'').trim().slice(0,20);
      message='Pet name saved.';
    } else {
      takePet(g,pet.id);
      message='Pet released into the meadow.';
    }
  } else if (type==='decorate') {
    const slot=op.slot;
    if (!Number.isInteger(slot)||slot<0||slot>=DECOR_SPOTS.length) throw Error('Choose an open decor spot.');
    if (op.decor===null) {delete g.decor[slot];message='Decoration cleared.';}
    else {
      const decor=DECOR[op.decor];
      if (!decor||!decor.price) throw Error('Choose a decoration.');
      if (g.decor[slot]===op.decor) throw Error('That decoration is already there.');
      coins(g,decor.price);
      g.decor[slot]=op.decor;
      message=decor.name+' placed.';
    }
  } else if (type==='fair') {
    const item=[...g.produce,...g.display,...Object.values(specimens(g))].find(p=>p.id===op.crop);
    const contest=FAIR_CLASSES[op.contest];
    if (!item || !contest || !canFair(item,contest.kind)) throw Error('That harvest is ineligible.');
    const week=fairWeek(at);
    const key=String(op.contest);
    const previous=g.fair[key];
    if (previous?.week===week && previous.score>=item[contest.field]) throw Error('Your current entry scores at least as high.');
    const row={week,contest:op.contest,crop:item.crop,mutation:item.mutation,label:item.label,score:item[contest.field]};
    g.fair[key]=row;
    payload=row;
    message='Entered '+contest.name+'.';
  } else if(type==='marketList'){
    if(g.marketCount>=MARKET_LIMIT)throw Error('Collect your sales or cancel a listing before listing more items.');
    if(!Number.isSafeInteger(op.price)||op.price<10||op.price>1_000_000_000)throw Error('Set a price from 10 to 1 billion coins.');
    payload=listingAsset(g,op.kind,op.item);
    if(op.kind==='seed')remove(g.seeds,payload.id);
    else takePet(g,payload.id);
    g.marketCount++;
    message='Listed in the Player Shop.';
  } else if(type==='marketBuy'){
    coins(g,op.price);putAsset(g,op.kind,op.asset);
    message='Bought from the Player Shop.';
  } else if(type==='marketReturn'||type==='marketClaim'){
    if(g.marketCount<1)throw Error('This listing has already been handled.');
    if(type==='marketReturn')putAsset(g,op.kind,op.asset);
    else earn(g,marketPayout(op.price));
    g.marketCount--;
    message=type==='marketReturn'?'Listing canceled and item returned.':'Collected '+saleLabel(marketPayout(op.price))+' coins from your sale.';
  } else if (type==='sendSeed') {
    const seed=get(g.seeds,op.seed,'That seed');
    requireUnlocked([seed]);
    remove(g.seeds,seed.id);
    payload=seed;
    message=op.want?'Seed offered for trade.':'Seed gift sent.';
  } else if (type==='receiveSeed') {
    if (g.seeds.length>=115) throw Error('Your seed tin is full.');
    const seed=op.seed;
    if (!CROPS[seed?.crop]||g.seeds.some(s=>s.id===seed.id)||stockItems(g,'seed',true).some(s=>s.id===seed.id)) throw Error('That seed can’t be added.');
    g.seeds.push(seed);
    message=CROPS[seed.crop].name+' seed added to your tin.';
  } else throw Error('Unknown garden action.');
  noteWinterAction(g,op,payload);
  if(handActive(g,'sorter',at))g.seeds.sort(compareSeeds);
  g.updated=Math.max(at,g.updated);
  g.rev++;
  return {garden:g,message,payload,...(type!=='weatherPulse'&&weatherChanges.length?{weatherChanges}: {})};
}

export function gardenSnapshot(g, owner, name) {
  const describe=({id,species,coat,mark,name,variant})=>({id,species,coat,mark,name,variant:variant??null});
  const pet=petOf(g), outside=new Set(yardIds(g)), trophies=trophyScene(g), featuredLine=lineScene(g.homestead);
  const {storage,...decor}=g.decor;
  const slots=g.slots.map(plant=>{
    if(!plant)return plant;
    const {seenWeather,seenWinter,...visible}=plant;
    return visible;
  });
  return {owner,name,level:level(g),expansion:g.expansion,slots,decor,
    display:g.display,fair:g.fair,pet:pet?describe(pet):null,
    roamingPets:g.pets.filter(p=>outside.has(p.id)&&p.id!==g.pet).map(describe),farmAnimals:farmScene(g.homestead),...(trophies.length?{trophies}:{}),...(featuredLine?{featuredLine}:{}),updated:g.updated};
}
