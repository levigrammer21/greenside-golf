import {ELEMENTS,ITEM_SETS,MUTATIONS,PAIRINGS,pairKey,RARITIES,SECONDARY,SLOTS,SPECIES,STATS,VARIANTS} from './content.mjs';
export const MAX_LEVEL=100;
export const BREAKTHROUGHS=[5,12,25,45,75,120,180,260,400];
export const ESSENCE_YIELDS=[1,3,10,30,100,300];
export const xpNeeded=level=>Math.floor(25+level*5+level**1.48*2.5);
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function hash(seed) {
  let value=2166136261;
  for(const ch of String(seed)){value^=ch.charCodeAt(0);value=Math.imul(value,16777619);}
  return value>>>0;
}
export function random(seed) {
  let s=hash(seed);
  return ()=>{
    s=(s+0x6d2b79f5)|0;
    let t=Math.imul(s^s>>>15,s|1);
    t^=t+Math.imul(t^t>>>7,t|61);
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
export const pick=(list,rng)=>list[Math.floor(rng()*list.length)];
export const avg=values=>values.reduce((a,b)=>a+b,0)/values.length;
export const potential=c=>Math.round(avg(c.natural)*100);
export const inheritedOdds=(a,b,tag)=>a.variants.includes(tag)&&b.variants.includes(tag)?.6:a.variants.includes(tag)||b.variants.includes(tag)?.25:VARIANTS[tag];
function newPotential(rng) {
  const bell=Math.sqrt(-2*Math.log(Math.max(Number.EPSILON,rng())))*Math.cos(2*Math.PI*rng());
  return Math.round(Math.exp(bell*.102-.0052)*10000)/10000;
}
export function creature(species,id,rng,level=1,parents=null) {
  if(!SPECIES[species])throw Error('Unknown creature species.');
  const natural=STATS.map((_,i)=>{
    const roll=newPotential(rng);
    return parents?Math.round((roll*.65+avg(parents.map(c=>c.natural[i]))*.35)*10000)/10000:roll;
  });
  const variants=Object.keys(VARIANTS).filter(k=>rng()<(parents?inheritedOdds(...parents,k):VARIANTS[k]));
  const inherited=parents?.map(c=>c.mutation).filter(Boolean);
  return {id,species,level:clamp(level,1,100),xp:0,natural,variants,fused:!!parents,mutation:
    variants.includes('Anomaly')?pick(inherited?.length?inherited:Object.keys(MUTATIONS),rng):null,
    gear:{},locked:false,favorite:false};
}
export const newId=()=>globalThis.crypto.randomUUID();
export function giveXp(c,xp) {
  if(c.level>=MAX_LEVEL)return 0;
  const before=c.level;
  c.xp+=Math.max(0,Math.floor(xp));
  while(c.level%10!==0&&c.level<MAX_LEVEL&&c.xp>=xpNeeded(c.level)){c.xp-=xpNeeded(c.level);c.level++;}
  if(c.level===MAX_LEVEL)c.xp=0;
  return c.level-before;
}
export function elementalSplit(species,total) {
  return Object.fromEntries(SPECIES[species].elements.map((element,i,all)=>[element,i===0?Math.ceil(total/all.length):Math.floor(total/all.length)]));
}
export function breakthroughCost(c) {
  if(!c||c.level>=MAX_LEVEL||c.level%10!==0||c.xp<xpNeeded(c.level))return null;
  return elementalSplit(c.species,BREAKTHROUGHS[c.level/10-1]);
}
export function breakthrough(c,essence) {
  const cost=breakthroughCost(c);
  if(!cost||Object.entries(cost).some(([el,n])=>essence[el]<n))throw Error('This creature needs enough experience and elemental essence.');
  for(const [el,n] of Object.entries(cost))essence[el]-=n;
  c.xp-=xpNeeded(c.level);c.level++;
  giveXp(c,0);
}
export function extractionValue(c) {
  const spent=BREAKTHROUGHS.slice(0,Math.floor((c.level-1)/10)).reduce((a,b)=>a+b,0);
  return elementalSplit(c.species,ESSENCE_YIELDS[SPECIES[c.species].rarity]+Math.floor(spent*.25));
}
export function fuse(a,b,id,rng) {
  if(!a||!b||a.id===b.id||[a,b].some(c=>c.locked||c.fused||c.level<30))throw Error('Choose two different unlocked, mature, unfused creatures.');
  const species=PAIRINGS[pairKey(a.species,b.species)];
  if(!species)throw Error('Only base creatures can fuse.');
  return creature(species,id,rng,1,[a,b]);
}
const ITEM_NAMES = {
  Weapon:['Spear','Cutlass','Longbow','Claw','Staff','Hammer','Dirk','Wand'],
  Armor:['Coat','Mail','Cuirass','Gorget','Mantle','Carapace','Vest','Guard'],
  Accessory:['Loop','Ring','Girdle','Cuffs','Chain','Bracelet','Pendant','Loop'],
  Relic:['Seal','Tablet','Codex','Talisman','Idol','Totem','Bead','Icon'],
  Charm:['Wreath','Feather','Stone','Bell','Brooch','Knot','Token','Bauble'],
  Artifact:['Compass','Lantern','Astrolabe','Vessel','Hourglass','Prism','Orb','Crown']
};
const ITEM_FOCI={Weapon:['attack','magic'],Armor:['health','defense','resistance'],Accessory:['crit','speed','accuracy'],
  Relic:['magic','tenacity','energy'],Charm:['resistance','healing','shielding'],Artifact:['attack','magic','health','speed']};
const EFFECT_ARTIFACT=['hemorrhage','aegis','renown','conduct','laststand'];
export const UNIQUE = {
  hemorrhage:'The first critical hit of each encounter also inflicts Bleeding.',
  aegis:'Healing an ally also grants a small shield.',
  renown:'Defeating an enemy restores 15 energy.',
  conduct:'Attacking a Soaked enemy deals extra Lightning damage.',
  laststand:'Survive one fatal hit per dungeon with 1 HP.'
};
export function equipment(seed,level,tier=0,guaranteed=false) {
  const rng=random(seed), slot=pick(SLOTS,rng);
  const roll=rng()+tier*.071+level*.00055;
  const grade=guaranteed?1:[.49,.73,.87,.95,1.025].filter(p=>roll>p).length;
  const set=grade>=2&&rng()<.43?pick(Object.keys(ITEM_SETS),rng):null;
  const stat=pick(ITEM_FOCI[slot],rng), rollStat=k=>Math.round((.72+rng()**2*.9)*(k==='health'?4:1)*(1+level/15+grade*.66)*10)/10;
  const main={[stat]:rollStat(stat)};
  const bonus={};
  const choices=[...STATS,...SECONDARY].filter(x=>x!==stat);
  for(let i=0;i<grade;i++){
    const k=choices.splice(Math.floor(rng()*choices.length),1)[0];bonus[k]=rollStat(k);
  }
  const element=grade>=3&&rng()<.19?pick(Object.keys(ELEMENTS),rng):null;
  return {id:String(seed),name:(set??['Trail','Forged','Etched','Runebound','Crown','Elder'][grade])+' '+pick(ITEM_NAMES[slot],rng),
    slot,rarity:grade,level,upgrade:0,invested:0,main,bonus,set,element,unique:grade===5?pick(EFFECT_ARTIFACT,rng):null,locked:false};
}
export const upgradeCost=item=>({gold:(item.upgrade+1)*(20+item.rarity*13+item.level*2),scrap:(item.upgrade+1)*(1+item.rarity)});
export const scrapValue=item=>1+item.rarity*2+Math.floor(item.level/10)+Math.floor(item.invested*.5);
export function gearValues(item, normal=null) {
  const downscale=normal!==null&&item.level>normal?(.9+normal/15+item.rarity*.66)/(.9+item.level/15+item.rarity*.66):1;
  const upgrades=(normal===50?Math.min(10,item.upgrade):item.upgrade)*.04;
  return Object.fromEntries(Object.entries({...item.main,...item.bonus}).map(([k,v])=>[k,v*downscale*(1+upgrades)]));
}
export function attributes(c,gear={},normal=null) {
  const species=SPECIES[c.species], level=Math.min(c.level,normal??MAX_LEVEL), alpha=c.variants.includes('Alpha')?1.1:1;
  const growth=1+(level-1)*.054+(level-1)**1.22*.009;
  const stat=Object.fromEntries(STATS.map((key,i)=>[key,Math.round(species.stats[i]*c.natural[i]*alpha*growth)]));
  Object.assign(stat,{crit:7,critDamage:150,accuracy:97,evasion:2,tenacity:0,lifesteal:0,reflection:0,healing:0,shielding:0,energy:0});
  const sets={}, traits=[], uniques=[];
  const apply=values=>{for(const [k,v] of Object.entries(values))stat[k]+=v;};
  for(const item of Object.values(c.gear).map(key=>gear[key]).filter(Boolean)){
    apply(gearValues(item,normal));
    if(item.set)sets[item.set]=(sets[item.set]??0)+1;
    if(item.unique&&!uniques.includes(item.unique))uniques.push(item.unique);
  }
  if(level>=20)traits.push(species.passive);
  for(const [name,count] of Object.entries(sets)){
    const set=ITEM_SETS[name];
    for(const [need,values] of Object.entries(set.stats))if(count>=Number(need))apply(values);
    if(count>=4&&!traits.includes(set.effect))traits.push(set.effect);
  }
  if(traits.includes('focus'))stat.crit+=9;
  if(c.mutation==='quick')stat.speed*=1.12;
  stat.health=Math.round(stat.health);
  return {stat,traits,uniques,level};
}
export const speciesLabel=c=>SPECIES[c.species].name;
export const rarityLabel=c=>RARITIES[SPECIES[c.species].rarity];
