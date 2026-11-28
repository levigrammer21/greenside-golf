export const GARDEN_VERSION = '1.1.0';
export const YARD_LIMIT = 6;
const MINUTE = 60_000;
const WINDOW = 12 * MINUTE;
const DAY = 24 * 60 * MINUTE;
const WEEK = 7 * DAY;
const MOD = 4_294_967_296;

export const CROPS = {
  radish:     { name: 'Cherry Radish',  icon: '🌱', color: '#d85472', family: 'root',  tier: 1, price: 5,   value: 9,   time: 18,   weight: 85,  harvests: 1 },
  carrot:     { name: 'Honey Carrot',   icon: '🥕', color: '#f2994e', family: 'root',  tier: 1, price: 11,  value: 19,  time: 42,   weight: 180, harvests: 1 },
  strawberry: { name: 'Strawberry',    icon: '🍓', color: '#e94c58', family: 'berry', tier: 1, price: 32,  value: 24,  time: 72,   weight: 105, harvests: 3 },
  sunflower:  { name: 'Sunflower',     icon: '🌻', color: '#f4b94d', family: 'bloom', tier: 2, price: 48,  value: 79,  time: 145,  weight: 320, harvests: 1 },
  squash:     { name: 'Butter Squash', icon: '🍐', color: '#ffc97b', family: 'vine',  tier: 2, price: 63,  value: 67,  time: 180,  weight: 990, harvests: 2 },
  blueberry:  { name: 'Blueberry',     icon: '🫐', color: '#766ac9', family: 'berry', tier: 3, price: 102, value: 86,  time: 235,  weight: 130, harvests: 3 },
  pumpkin:    { name: 'Cider Pumpkin', icon: '🎃', color: '#e5793c', family: 'vine',  tier: 3, price: 129, value: 226, time: 350,  weight: 3860,harvests: 1 },
  peach:      { name: 'Orchard Peach', icon: '🍑', color: '#f2a58a', family: 'tree',  tier: 4, price: 193, value: 160, time: 480,  weight: 475, harvests: 3 },
  moonbloom:  { name: 'Moonbell',      icon: '🌙', color: '#c7b1f1', family: 'bloom', tier: 4, price: 238, value: 438, time: 530,  weight: 260, harvests: 1, rare: true },
  frostberry: { name: 'Frostberry',    icon: '❄️', color: '#93d8eb', family: 'berry', tier: 4, price: 286, value: 255, time: 660,  weight: 148, harvests: 3, rare: true },
  lantern:    { name: 'Lantern Gourd', icon: '🏮', color: '#f6a060', family: 'vine',  tier: 5, price: 388, value: 392, time: 820,  weight: 2850,harvests: 2, rare: true },
  sunpeach:   { name: 'Sunspun Peach', icon: '☀️', color: '#ffe181', family: 'tree',  tier: 6, price: 540, value: 424, time: 1080, weight: 650, harvests: 3, rare: true },
  starfruit:  { name: 'Starleaf',      icon: '✦',  color: '#ffdb97', family: 'root',  tier: 7, price: 668, value: 1240,time: 1510, weight: 840, harvests: 1, rare: true }
};

export const MUTATIONS = {
  dew:    { name: 'Pearldew',    color: '#abedee', value: 1.55, chance: .27 },
  vein:   { name: 'Coppervein', color: '#ffd28b', value: 2.8,  chance: .38 },
  ice:    { name: 'Glassfrost', color: '#bdf2ff', value: 2.4,  chance: .46 },
  gold:   { name: 'Honeyglow',  color: '#ffdc70', value: 1.9,  chance: .26 },
  aurora: { name: 'Aurorabloom',color: '#eaa1ff', value: 4.7,  chance: .5 },
  giant:  { name: 'Colossal',   color: '#fbab8b', value: 2.1,  chance: .055 },
  mosaic: { name: 'Petalmosaic',color: '#fea4b3', value: 3.15, chance: .039 }
};

const WEATHER = [
  { name: 'Sunbreak', icon: '☀', mutation: 'gold' },
  { name: 'Overcast', icon: '☁', mutation: 'mosaic' },
  { name: 'Silver Rain', icon: '☂', mutation: 'dew' },
  { name: 'Golden Hour', icon: '✦', mutation: 'gold' },
  { name: 'Thunder Shower', icon: 'ϟ', mutation: 'vein' },
  { name: 'Frostfall', icon: '❄', mutation: 'ice' },
  { name: 'Aurora Night', icon: '✧', mutation: 'aurora' }
];
const WEATHER_ODDS = [0,0,0,0,1,1,2,2,2,3,3,4,4,5,6,2,4,5,3,6];
export const EGGS = {
  meadow: { name: 'Meadow Egg', icon: '🥚', color: '#ead4ad', price: 115, time: 105, species: ['bee','rabbit','snail','duck','frog'], odds: [29,28,19,14,10] },
  creek:  { name: 'Riverstone Egg', icon: '🪺', color: '#89c9c4', price: 285, time: 360, species: ['duck','frog','otter','moth','bee'], odds: [26,29,18,17,10] },
  dusk:   { name: 'Twilight Egg', icon: '🌙', color: '#b99ddf', price: 620, time: 840, species: ['moth','otter','fox','bee'], odds: [30,25,25,20] }
};
export const PETS = {
  bee:    { name: 'Bumblebee', icon: '🐝', color: '#f5c558', perk: 'Improves inherited mutations at the seed bench.', effect: 'breed' },
  rabbit: { name: 'Cottontail', icon: '🐇', color: '#e7c0aa', perk: 'Finds spare seeds during harvest.', effect: 'seeds' },
  snail:  { name: 'Garden Snail', icon: '🐌', color: '#bf9e73', perk: 'Raises the selling price of harvested produce.', effect: 'sale' },
  duck:   { name: 'Puddle Duck', icon: '🦆', color: '#f4d695', perk: 'Makes watering more effective.', effect: 'water' },
  frog:   { name: 'Moss Frog', icon: '🐸', color: '#91bd74', perk: 'Improves the chance of weather mutations.', effect: 'mutation' },
  otter:  { name: 'Creek Otter', icon: '🦦', color: '#b8907f', perk: 'Finds eggs and spare seeds more often.', effect: 'seeds' },
  moth:   { name: 'Luna Moth', icon: '🦋', color: '#bdccc4', perk: 'Improves mutations and breeding.', effect: 'mutation' },
  fox:    { name: 'Fox Kit', icon: '🦊', color: '#df936c', perk: 'Finds rare seeds and raises produce prices.', effect: 'sale' }
};
export const EXPANSIONS = [
  { name: 'Kitchen Garden', count: 4, cost: 0, level: 1 },
  { name: 'Cottage Beds', count: 8, cost: 145, level: 2 },
  { name: 'Orchard Walk', count: 12, cost: 365, level: 3 },
  { name: 'Creekside', count: 18, cost: 825, level: 5 },
  { name: 'Fern Meadow', count: 24, cost: 1420, level: 7 }
];

export const DECOR = {
  flowers: { name:'Wildflowers', icon:'🌼', price:28 },
  lantern: { name:'Path Lantern', icon:'🏮', price:54 },
  bench: { name:'Cedar Bench', icon:'🪑', price:85 },
  trellis: { name:'Rose Arch', icon:'🌹', price:125 }
};
export const DECOR_SPOTS = [
  {x:445,y:477}, {x:505,y:477}, {x:591,y:466}, {x:694,y:468}, {x:580,y:600}, {x:744,y:480},
  {x:348,y:372}, {x:761,y:376}
];

export const PLOTS = [
  [420,301],[502,301],[420,389],[502,389],
  [605,301],[687,301],[605,389],[687,389],
  [405,191],[488,191],[607,191],[689,191],
  [785,267],[867,267],[785,355],[867,355],[785,443],[867,443],
  [246,278],[327,278],[246,366],[327,366],[245,449],[327,449]
].map(([x,y], i) => ({x,y,i}));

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
export const level = g => Math.min(30, 1 + Math.floor(Math.sqrt(g.xp / 21)));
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
const weatherAt = slot => WEATHER[pick(WEATHER_ODDS, random('weather:' + slot))];
export function weather(now) {
  const slot = cycle(now);
  return {...weatherAt(slot), next:weatherAt(slot+1).name, end:(slot+1)*WINDOW};
}
export function market(g, now) {
  const slot = cycle(now);
  const featured = pick(Object.keys(CROPS).filter(k => CROPS[k].rare), random('market:' + slot));
  return Object.entries(CROPS)
    .filter(([id,crop]) => !crop.rare || id === featured)
    .map(([id,crop]) => ({id, ...crop, locked:level(g) < crop.tier,
      left:crop.rare ? Math.max(0, 2-(g.shop.slot === slot ? g.shop.buys : 0)) : null}));
}
const dayOf = now => Math.floor(now / DAY);
export const fairWeek = now => Math.floor((now - 4 * DAY) / WEEK);
export const fairEnd = now => (fairWeek(now)+1)*WEEK+4*DAY;

export function orders(g, now) {
  const day = dayOf(now);
  const roll = random('orders:' + day);
  const lists = [['radish','carrot'], ['carrot','strawberry'], ['sunflower','squash','blueberry','pumpkin']];
  return lists.map((list,i) => {
    const crop = pick(list, roll);
    const qty = i === 2 ? 2 : 2 + Math.floor(roll()*2);
    const payout = Math.round(CROPS[crop].value * qty * (i === 2 ? 2.25 : 2));
    return {id:day+'-'+i,crop,qty,payout,xp:[12,17,26][i],lock:i === 2 && level(g)<3,done:!!g.orders[day+'-'+i]};
  });
}

function newSeed(crop, id, roll = random(id)) {
  const genes = Object.fromEntries(GENES.map(gene => [gene, 28+Math.floor(roll()*48)]));
  return {id,crop,genes,mutation:null,generation:1,parents:[],label:''};
}
const starterSeed = (crop,i,owner) => newSeed(crop,'starter-'+owner+'-'+crop+'-'+i);
export function newGarden(now, owner = "guest") {
  return {
    schema:1, rev:0, coins:72, xp:0, expansion:0, born:now, slots:Array(24).fill(null),
    seeds:['radish','radish','radish','radish','carrot','carrot','strawberry','strawberry'].map((crop,i)=>starterSeed(crop,i,owner)),
    produce:[], display:[], eggs:[{id:'starter-meadow-'+owner,type:'meadow'}], nest:null, pets:[], pet:null, yardPets:[],
    orders:{}, shop:{slot:-1,buys:0}, decor:{}, stats:{harvests:0,spent:0,earned:0,bred:0,eggs:0,mutations:0},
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

export function seedGroups(seeds) {
  const groups = new Map();
  for (const seed of seeds) {
    if (!groups.has(seed.crop)) groups.set(seed.crop,{crop:seed.crop,bred:0,seeds:[]});
    const group = groups.get(seed.crop);
    group.seeds.push(seed);
    if (seed.generation > 1) group.bred++;
  }
  return [...groups.values()].sort((a,b) => CROPS[a.crop].name.localeCompare(CROPS[b.crop].name));
}
export function petOf(g) {
  const pet = g.pets.find(candidate => candidate.id === g.pet);
  return pet ? {...pet,...PETS[pet.species], bond:1+Math.min(4,Math.floor(Math.sqrt(pet.xp/8)))} : null;
}
const perk = (g,kind) => {
  const pet = petOf(g);
  if (!pet) return 0;
  if (PETS[pet.species].effect === kind || pet.species === 'fox' && kind === 'seeds' ||
      pet.species === 'moth' && kind === 'breed') return .12 + pet.bond*.04;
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
export const canFair = (crop, kind) => kind === 'weight' || (kind==='bloom' ? CROPS[crop.crop].family==='bloom' : !!crop.mutation);

export function phenotype(plant, g) {
  const roll = random(plant.id+'#'+plant.n);
  const crop = CROPS[plant.seed.crop];
  const genes = plant.seed.genes;
  const conditions = new Set();
  for (let i = cycle(plant.started); i <= cycle(plant.ready); i++) conditions.add(weatherAt(i).mutation);
  const bound = [...conditions].sort((a,b) => MUTATIONS[b].value - MUTATIONS[a].value);
  if (genes.size>=72) bound.push('giant');
  if (!conditions.has('mosaic')) bound.push('mosaic');
  let mutation = null;
  if (plant.seed.mutation && roll() < retainedMutationChance(g)) mutation = plant.seed.mutation;
  else {
    for (const key of bound) {
      if (roll() < MUTATIONS[key].chance * (1+perk(g,'mutation'))) { mutation=key; break; }
    }
  }
  const weight = Math.round(crop.weight * weightFactor(genes.size) * (.73+roll()*.65) * (mutation==='giant'?2.8:1));
  const count = 1 + (roll() < doubleChance(genes.yield) ? 1 : 0);
  const heritable = !!mutation && (mutation === plant.seed.mutation || roll() < (mutation==='aurora'?.20:.37)+perk(g,'breed')*.38);
  const unit = Math.round(crop.value * (.73+weight/crop.weight*.27) * (MUTATIONS[mutation]?.value ?? 1) * (1+perk(g,'sale')));
  return {id:plant.id+'-'+plant.n,crop:plant.seed.crop,genes,weight,count,value:Math.max(1,unit)*count,
    mutation,heritable,generation:plant.seed.generation,parents:plant.seed.parents,seedId:plant.seed.id,label:plant.seed.label};
}
const weightFactor = size => .56 + size/79;
const doubleChance = yieldGene => Math.max(0,(yieldGene-44)/165);
const retainedMutationChance = garden => .79 + perk(garden,'breed')*.35;
export function previewSeed(seed, garden) {
  const crop = CROPS[seed.crop], genes = seed.genes;
  const base = {...seed,genes:{...genes,vigor:50}};
  const predicted = crop.weight*weightFactor(genes.size);
  return {
    growth:plantTime(seed), baseGrowth:plantTime(base),
    lowWeight:Math.round(predicted*.73), highWeight:Math.round(predicted*1.38),
    sizeChange:Math.round((weightFactor(genes.size)/weightFactor(50)-1)*100),
    extraChance:Math.round(doubleChance(genes.yield)*100),
    colossal:genes.size>=72, returnChance:seed.mutation?Math.round(retainedMutationChance(garden)*100):0
  };
}
function plantTime(seed, repeat = false) {
  return Math.round(CROPS[seed.crop].time * 1000 * (1.19 - seed.genes.vigor/240) * (repeat ? .64 : 1));
}
function collect(g, plant, now, roll) {
  const result = {...phenotype(plant,g),at:now};
  if (g.produce.length>=145) throw Error('Your basket is full. Sell or display some produce first.');
  g.produce.unshift(result);
  const log = g.journal[result.crop] ?? {count:0,weight:0,best:0,mutations:[],generation:0};
  log.count+=result.count;
  log.weight=Math.max(log.weight,result.weight);
  log.best=Math.max(log.best,result.value);
  log.generation=Math.max(log.generation,result.generation);
  if (result.mutation && !log.mutations.includes(result.mutation)) log.mutations.push(result.mutation);
  g.journal[result.crop]=log;
  g.stats.harvests++;
  if (result.mutation) g.stats.mutations++;
  addXP(g, 4+CROPS[result.crop].tier*2+(result.mutation?6:0));
  const extras = [];
  if (g.seeds.length<115 && roll() < .13 + perk(g,'seeds')) {
    const rare = Object.keys(CROPS).filter(k=>CROPS[k].rare && CROPS[k].tier <= level(g)+1);
    const crop = rare.length && roll()<.13 ? pick(rare,roll) : result.crop;
    g.seeds.push(newSeed(crop,result.id+'-found',roll));
    extras.push(CROPS[crop].name+' seed');
  }
  if (g.eggs.length<12 && roll()<.045+perk(g,'seeds')*.15) {
    const type=level(g)>=5 && roll()<.35?'dusk':level(g)>=3 && roll()<.55?'creek':'meadow';
    g.eggs.push({id:result.id+'-egg',type});
    extras.push(EGGS[type].name);
  }
  bond(g);
  return {result,extras};
}

export function seedInheritance(a, b, garden) {
  const mutations=[...new Set([a,b].filter(p=>p?.heritable).map(p=>p.mutation))];
  return {mutations,chance:mutations.length?.6+perk(garden,'breed'):0};
}

export function compatible(a,b) {
  return !!a && !!b && a.id!==b.id && CROPS[a.crop].family===CROPS[b.crop].family && a.seedId!==b.seedId;
}

export function action(garden, op) {
  const g = structuredClone(garden);
  g.yardPets = yardIds(g);
  const {type, at, id} = op;
  const roll = random(id);
  let message='', payload=null;
  if (type==='buy') {
    const offer = market(g,at).find(x=>x.id===op.crop);
    const qty = Number(op.qty);
    if (!offer || offer.locked || !Number.isInteger(qty) || qty<1 || qty>5) throw Error('That seed is unavailable.');
    if (offer.left!==null && qty>offer.left) throw Error('The rare seed is sold out for this rotation.');
    if (g.seeds.length + qty > 115) throw Error('Your seed tin is full.');
    coins(g,offer.price*qty);
    for (let i=0; i<qty; i++) g.seeds.push(newSeed(op.crop,id+'-'+i,roll));
    if (offer.rare) g.shop={slot:cycle(at),buys:2-offer.left+qty};
    message = 'Picked up '+qty+' '+offer.name+' '+(qty===1?'seed.':'seeds.');
  } else if (['plant','water','harvest','clear'].includes(type)) {
    const i = op.plot;
    if (!Number.isInteger(i) || i<0 || i>=plotCount(g)) throw Error('That bed is still locked.');
    const plant = g.slots[i];
    if (type==='plant') {
      if (plant) throw Error('This bed already has a plant.');
      const seed=get(g.seeds,op.seed,'That seed');
      remove(g.seeds,seed.id);
      g.slots[i]={id,seed,started:at,ready:at+plantTime(seed),watered:false,n:0};
      message='Planted '+CROPS[seed.crop].name+'.';
    } else {
      if (!plant) throw Error('This bed is empty.');
      if (type==='clear') {
        if (plant.n===0 && at<plant.ready && g.seeds.length<115) g.seeds.push(plant.seed);
        g.slots[i]=null;
        message='Bed cleared.';
      } else if (type==='water') {
        if (plant.watered || at>=plant.ready) throw Error('This plant has enough water.');
        plant.watered=true;
        plant.ready=Math.max(at+1000,plant.ready-Math.floor((plant.ready-plant.started)*(.22+perk(g,'water'))));
        message='Watered. It’ll be ready sooner.';
      } else {
        if (at<plant.ready) throw Error('That harvest needs a little more time.');
        payload=collect(g,plant,at,roll);
        plant.n++;
        g.slots[i]=plant.n>=CROPS[plant.seed.crop].harvests ? null :
          {...plant,started:at,ready:at+plantTime(plant.seed,true),watered:false};
        message='Harvested '+CROPS[payload.result.crop].name+'.';
      }
    }
  } else if (type==='harvestReady') {
    const ready=g.slots.map((plant,i)=>({plant,i})).filter(({plant})=>plant && at>=plant.ready);
    if (!ready.length) throw Error('Your next harvest is still growing.');
    const results=[];
    for (const {plant,i} of ready.slice(0,145-g.produce.length)) {
      results.push({plot:i,...collect(g,plant,at,roll)});
      plant.n++;
      g.slots[i]=plant.n>=CROPS[plant.seed.crop].harvests?null:
        {...plant,started:at,ready:at+plantTime(plant.seed,true),watered:false};
    }
    if (!results.length) throw Error('Your basket is full.');
    payload=results;
    message='Harvested '+results.length+' '+(results.length===1?'bed.':'beds.');
  } else if (type==='sell'||type==='sellAll') {
    const items=type==='sellAll' ? g.produce.filter(p=>!p.mutation) : [get(g.produce,op.crop,'That harvest')];
    if (!items.length) throw Error('There’s no ordinary produce to sell.');
    const value=items.reduce((sum,p)=>sum+p.value,0);
    const ids=new Set(items.map(p=>p.id));
    g.produce=g.produce.filter(p=>!ids.has(p.id));
    earn(g,value);
    message='Sold produce for '+saleLabel(value)+' coins.';
  } else if (type==='discardSeed') {
    get(g.seeds,op.seed,'That seed');
    remove(g.seeds,op.seed);
    message='Seed removed from your tin.';
  } else if (type==='display'||type==='undisplay') {
    const from=type==='display'?g.produce:g.display;
    const to=type==='display'?g.display:g.produce;
    if (to.length>=(type==='display'?16:145)) throw Error('There’s no room to move this harvest.');
    get(from,op.crop,'That harvest');
    to.unshift(remove(from,op.crop));
    message=type==='display'?'Added to your display.':'Moved back to your basket.';
  } else if (type==='saveSeed'||type==='cross') {
    const count=type==='cross'?2:1;
    if (g.seeds.length+count>115) throw Error('Your seed tin is full.');
    const a=get(g.produce,op.a,'Your first harvest');
    const b=type==='cross'?get(g.produce,op.b,'Your second harvest'):null;
    if (b&&!compatible(a,b)) throw Error('Choose two plants from the same crop family and different original seeds.');
    if (b&&level(g)<2) throw Error('Crossbreeding unlocks at Garden Level 2.');
    const inherited=seedInheritance(a,b,g);
    for (let i=0;i<count;i++) {
      const crop=b&&roll()<.5?b.crop:a.crop;
      const genes=Object.fromEntries(GENES.map(gene=>{
        const trait=b&&roll()<.5?b.genes[gene]:a.genes[gene];
        return [gene,clamp(trait+Math.round((roll()-.42)*(b?28:16)),0,100)];
      }));
      const mutation=inherited.chance && roll()<inherited.chance?pick(inherited.mutations,roll):null;
      g.seeds.push({id:id+'-'+i,crop,genes,mutation,generation:Math.max(a.generation,b?.generation??0)+1,
        parents:[a.id,...(b?[b.id]:[])],label:String(op.label??'').trim().slice(0,24) || a.label || b?.label || ''});
    }
    remove(g.produce,a.id);
    if (b) remove(g.produce,b.id);
    g.stats.bred+=count;
    addXP(g,b?12:4);
    bond(g);
    payload=g.seeds.slice(-count);
    message=count===1?'1 seed saved to your tin.':'2 crossed seeds added to your tin.';
  } else if (type==='order') {
    const order=orders(g,at).find(o=>o.id===op.order);
    if (!order || order.done || order.lock) throw Error('That order is unavailable.');
    const items=g.produce.filter(p=>p.crop===order.crop&&!p.mutation).sort((a,b)=>a.value/a.count-b.value/b.count);
    if (items.reduce((n,p)=>n+p.count,0)<order.qty) throw Error('The farm stand needs '+order.qty+' unmutated '+CROPS[order.crop].name+'.');
    let needed=order.qty;
    for (const item of items) {
      if (item.count<=needed) {needed-=item.count;remove(g.produce,item.id);}
      else {item.value=Math.round(item.value/item.count*(item.count-needed));item.count-=needed;needed=0;}
      if (!needed) break;
    }
    g.orders=Object.fromEntries(Object.entries(g.orders).filter(([key])=>key.startsWith(dayOf(at)+'-')));
    g.orders[order.id]=true;
    earn(g,order.payout);
    addXP(g,order.xp);
    if (g.eggs.length<12 && (g.stats.eggs===0 && g.eggs.length===0 && !g.nest || roll()<.22)) {
      g.eggs.push({id:id+'-egg',type:level(g)>=5?'creek':'meadow'});
      message='Order filled. The customer left an egg!';
    } else message='Order filled for '+saleLabel(order.payout)+' coins.';
  } else if (type==='expand') {
    const unlock=EXPANSIONS[g.expansion+1];
    if (!unlock) throw Error('Your garden is fully expanded.');
    if (level(g)<unlock.level) throw Error('Reach Garden Level '+unlock.level+' first.');
    coins(g,unlock.cost);
    g.expansion++;
    message=unlock.name+' is open!';
  } else if (type==='buyEgg') {
    const egg=EGGS[op.egg];
    if (!egg || level(g)<({meadow:2,creek:4,dusk:6}[op.egg])) throw Error('That egg is still locked.');
    if (g.eggs.length>=12) throw Error('Your egg basket is full.');
    coins(g,egg.price);
    g.eggs.push({id,type:op.egg});
    message=egg.name+' added to your basket.';
  } else if (type==='incubate') {
    if (g.nest) throw Error('There’s already an egg in the incubator.');
    const egg=get(g.eggs,op.egg,'That egg');
    g.nest={...remove(g.eggs,egg.id),ready:at+EGGS[egg.type].time*1000};
    message='Egg is warming up.';
  } else if (type==='hatch') {
    if (!g.nest||at<g.nest.ready) throw Error('Your egg needs more time.');
    if (g.pets.length>=24) throw Error('Your pet lodge is full. Make room first.');
    const egg=EGGS[g.nest.type], draw=random('egg:'+g.nest.id);
    let index=0, ticket=draw()*100;
    while (index<egg.odds.length-1 && ticket>=egg.odds[index]) {ticket-=egg.odds[index];index++;}
    const species=egg.species[index];
    const pet={id:'pet-'+g.nest.id,species,coat:Math.floor(draw()*6),mark:Math.floor(draw()*4),name:'',xp:0,hatched:at};
    g.pets.push(pet);
    if (g.yardPets.length<YARD_LIMIT) {
      g.yardPets.push(pet.id);
      g.pet??=pet.id;
    }
    g.nest=null;
    g.stats.eggs++;
    addXP(g,14);
    payload=pet;
    message='A '+PETS[species].name+' hatched!';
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
      remove(g.pets,pet.id);
      g.yardPets=g.yardPets.filter(id=>id!==pet.id);
      if (g.pet===pet.id) g.pet=null;
      message='Pet released into the meadow.';
    }
  } else if (type==='decorate') {
    const slot=op.slot;
    if (!Number.isInteger(slot)||slot<0||slot>=DECOR_SPOTS.length) throw Error('Choose an open decor spot.');
    if (op.decor===null) {delete g.decor[slot];message='Decoration cleared.';}
    else {
      const decor=DECOR[op.decor];
      if (!decor) throw Error('Choose a decoration.');
      if (g.decor[slot]===op.decor) throw Error('That decoration is already there.');
      coins(g,decor.price);
      g.decor[slot]=op.decor;
      message=decor.name+' placed.';
    }
  } else if (type==='fair') {
    const item=[...g.produce,...g.display].find(p=>p.id===op.crop);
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
  } else if (type==='sendSeed') {
    const seed=get(g.seeds,op.seed,'That seed');
    remove(g.seeds,seed.id);
    payload=seed;
    message=op.want?'Seed offered for trade.':'Seed gift sent.';
  } else if (type==='receiveSeed') {
    if (g.seeds.length>=115) throw Error('Your seed tin is full.');
    const seed=op.seed;
    if (!CROPS[seed?.crop]||g.seeds.some(s=>s.id===seed.id)) throw Error('That seed can’t be added.');
    g.seeds.push(seed);
    message=CROPS[seed.crop].name+' seed added to your tin.';
  } else throw Error('Unknown garden action.');
  g.updated=Math.max(at,g.updated);
  g.rev++;
  return {garden:g,message,payload};
}

export function gardenSnapshot(g, owner, name) {
  const describe=({id,species,coat,mark,name})=>({id,species,coat,mark,name});
  const pet=petOf(g), outside=new Set(yardIds(g));
  return {owner,name,level:level(g),expansion:g.expansion,slots:g.slots,decor:g.decor,
    display:g.display,fair:g.fair,pet:pet?describe(pet):null,
    roamingPets:g.pets.filter(p=>outside.has(p.id)&&p.id!==g.pet).map(describe),updated:g.updated};
}
