import {DUNGEONS,ELEMENTS,FACILITIES,PAIRINGS,RARITIES,SLOTS,SPECIES,STARTERS,pairKey} from './content.mjs';
import {attributes,breakthrough,creature,equipment,extractionValue,fuse,giveXp,newId,pick,random,scrapValue,upgradeCost} from './creatures.mjs';
import {act,auto,carry,startBattle,unit} from './combat.mjs?v=1.0.1';

export const SCHEMA=2;
const HOUR=3600000;
export const OFFLINE_CAP=12*HOUR;
export const TAME_ODDS=[[.30,.65,.9],[.22,.5,.75],[.15,.35,.6],[.1,.22,.45],[.06,.12,.3],[.03,.06,.18]];
export const TAME_COST=[12,30,85,200,450,1000];
export const ROOM_TYPES={fight:'Skirmish',elite:'Elite patrol',rare:'Rare tracks',treasure:'Treasure',shrine:'Rest shrine',merchant:'Camp trader',event:'Strange altar',secret:'Secret cache',boss:'Boss chamber'};
export const initialState=now=>({schema:SCHEMA,rev:0,gold:75,scrap:0,essence:Object.fromEntries(Object.keys(ELEMENTS).map(x=>[x,0])),
  potions:2,arenaTokens:0,friendTokens:0,creditClaims:{},outgoingCredits:{},creatures:{},gear:{},
  party:Array(5).fill(null),offense:Array(5).fill(null),defense:Array(5).fill(null),presets:{},
  wardrobe:{owned:['Hearthcross'],equipped:'Hearthcross'}, lifetime:{},
  companion:null,run:null,arena:null,rating:1000,matches:[],claim:{},records:{},fusions:{},
  cleared:{},reserve:Object.fromEntries(Object.keys(FACILITIES).map(x=>[x,{slots:[null],since:now,stock:0}])),
  stats:{seconds:0,attempts:0,arenaMatches:0,battles:0,battlesWon:0,battlesLost:0,clears:0,bosses:0,tames:0,failed:0,
    fusions:0,extracts:0,upgrades:0,breakthroughs:0,flawless:0,ranked:0,friendRuns:0,damage:0,received:0,healing:0,criticals:0,
    encounters:0,items:0,salvaged:0,goldEarned:0,goldSpent:0,essenceEarned:0,essenceSpent:0,reserveXP:0,reserveEssence:0,reserveScrap:0},
  settings:{battle:false,path:false,repeat:false,speed:1,tame:'all',autoGold:false,music:25,sfx:45,stopPotion:0},
  project:'critterforge'});
export function migrate(data,now=Date.now()){
  if(!data)return initialState(now);
  if(data.schema>SCHEMA)throw Error('This save needs a newer Critterforge build.');
  const defaults=initialState(now), s={...defaults,...data,schema:SCHEMA};
  s.settings={...defaults.settings,...data.settings};
  s.stats={...defaults.stats,...data.stats};
  if(data.schema===1){
    if(data.creditDay>=0)s.creditClaims[data.creditDay]=data.creditsSeen??[];
    delete s.creditDay;delete s.creditsSeen;
    s.stats.battlesWon=data.stats?.battles??0;
  }
  return s;
}
const count=(o)=>Object.keys(o).length;
function get(s,id){
  const c=s.creatures[id];
  if(!c)throw Error('This creature is no longer in the sanctuary.');
  return c;
}
export function register(s,c,place,kind){
  const r=s.records[c.species]??={encounter:0,tamed:0,failed:0,ever:false,seen:[],variants:[],places:[],level:0,best:Array(6).fill(0)};
  if(kind==='encounter'){r.encounter++;s.stats.encounters++;}
  if(kind==='tame')r.tamed++;
  if(kind==='fail')r.failed++;
  if(['tame','own','fuse'].includes(kind)){
    r.ever=true;r.level=Math.max(r.level,c.level);
    r.variants=[...new Set([...r.variants,...c.variants])];
    r.best=c.natural.map((v,i)=>Math.max(v,r.best[i]));
  }
  r.seen=[...new Set([...r.seen,...c.variants])];
  if(place&&!r.places.includes(place))r.places.push(place);
}
const reserveLocation=(s,id)=>Object.keys(s.reserve).find(k=>s.reserve[k].slots.includes(id));
export const registered=(s,c)=>s.party.includes(c.id)||s.offense.includes(c.id)||s.defense.includes(c.id)||s.companion===c.id||!!reserveLocation(s,c.id);
export const coreParty=s=>s.party.map(id=>s.creatures[id]).filter(Boolean);
export const protection=(s,c)=>c.locked?'Locked':registered(s,c)?'Assigned to a team, Reserve, or companion slot':null;
function protectRemoval(s,c){
  const why=protection(s,c);
  if(why)throw Error(why+'. Unassign or unlock this creature first.');
}
function equipmentUser(s,id){return Object.values(s.creatures).find(c=>Object.values(c.gear).includes(id));}
function spend(s,k,amount){
  if(s[k]<amount)throw Error('You need '+amount+' '+k+'.');
  s[k]-=amount;if(k==='gold')s.stats.goldSpent+=amount;
}
function gain(s,key,n){s[key]+=n;if(key==='gold')s.stats.goldEarned+=n;}
function grantEssence(s,el,n){s.essence[el]+=n;s.stats.essenceEarned+=n;}
function grants(s,award){for(const [k,v] of Object.entries(award))if(k==='essence'){
  for(const [el,n] of Object.entries(v))grantEssence(s,el,n);
}else gain(s,k,v);}
export const QUESTS=[
  {id:'starter',label:'A friend at the forge',hint:'Choose your first creature.',test:s=>count(s.creatures)>0,reward:{gold:15}},
  {id:'skirmish',label:'Beyond Hearthcross',hint:'Win your first battle.',test:s=>s.stats.battles>0,reward:{potions:2,gold:20}},
  {id:'tamer',label:'Room for one more',hint:'Tame a creature after an encounter.',test:s=>s.stats.tames>0,reward:{gold:35}},
  {id:'root',label:'Pull the roots',hint:'Clear Briarstep Ruins on Normal.',test:s=>!!s.cleared['briarsteps:0'],reward:{gold:70,scrap:6}},
  {id:'enhance',label:'A blacksmith’s favor',hint:'Upgrade equipment once.',test:s=>s.stats.upgrades>0,reward:{scrap:8}},
  {id:'growth',label:'Past the first gate',hint:'Complete an essence breakthrough.',test:s=>s.stats.breakthroughs>0,reward:{gold:100,essence:{Fire:3,Water:3,Nature:3,Earth:3,Lightning:3,Dark:3}}},
  {id:'twain',label:'Two become one',hint:'Discover a fusion.',test:s=>s.stats.fusions>0,reward:{scrap:20,gold:150}},
  {id:'strange',label:'A sight seldom seen',hint:'Acquire a Shiny, Alpha or Anomaly creature.',test:s=>Object.values(s.records).some(r=>r.variants.length),reward:{gold:250}},
  {id:'formation',label:'In good company',hint:'Clear a dungeon with at least three creatures and none defeated.',test:s=>s.stats.flawless>0,reward:{gold:160}},
  {id:'hard',label:'Back for seconds',hint:'Clear a dungeon on Hard or higher.',test:s=>Object.keys(s.cleared).some(x=>Number(x.split(':')[1])>0),reward:{scrap:25,gold:300}},
  {id:'circuit',label:'On the board',hint:'Win a ranked Arena match.',test:s=>s.stats.ranked>0,reward:{arenaTokens:3}},
  {id:'journey',label:'The last bridge',hint:'Clear Nightweir Temple on Normal.',test:s=>!!s.cleared['nightweir:0'],reward:{gold:1500,scrap:60}},
  {id:'archivist',label:'Living field guide',hint:'Discover all thirty base species.',test:s=>Object.keys(s.records).filter(id=>!SPECIES[id].heritage&&s.records[id].ever).length===30,reward:{gold:2000}},
  {id:'architect',label:'One of every kind',hint:'Discover all 465 fusion pairings.',test:s=>count(s.fusions)===465,reward:{gold:8500,scrap:250}}
];
export const dungeonOpen=(s,d,tier)=>tier===0?(d.index===0||!!s.cleared[DUNGEONS[d.index-1].id+':0']):!!s.cleared[d.id+':'+(tier-1)];
export const dungeonLevel=(d,t)=>Math.min(100,d.level+t*10);
export function layout(seed,dungeonIndex,tier){
  const rng=random(seed+':layout'), layers=6+(dungeonIndex>3?1:0)+(tier>2?1:0);
  const out=[[{id:'0-0',depth:0,kind:'entry'}]];
  const branches=['fight','fight','fight','treasure','shrine','merchant','event','secret','elite','rare'];
  for(let depth=1;depth<layers;depth++){
    const count=depth===1||depth===layers-1?2:rng()<.27?3:2;
    const ordinary=depth===1?'fight':depth===layers-1?'shrine':rng()<.7?'fight':'elite';
    out.push(Array.from({length:count},(_,i)=>({id:depth+'-'+i,kind:i===0?ordinary:pick(branches,rng),depth})));
  }
  out.push([{id:layers+'-0',depth:layers,kind:'boss'}]);
  for(const [depth,list] of out.entries())for(const room of list){
    const next=out[depth+1]??[];
    room.next=next.length===3&&list.length>1?next.filter((_,i)=>i!==((Number(room.id.split('-')[1])+2)%3)).map(r=>r.id):next.map(r=>r.id);
  }
  return out.flat();
}
function enemyPool(d,tier,kind,rng,tutorial){
  const pool=d.pool.map(id=>SPECIES[id]);
  if(tutorial)return pool.find(s=>s.id==='cloverjack');
  if(kind==='rare'||kind==='boss')return pick(pool.filter(s=>s.rarity>=2),rng);
  const grade=rng()+tier*.035;
  const eligible=pool.filter(s=>s.rarity<=(grade>.985?5:grade>.91?4:grade>.77?3:grade>.60?2:1));
  return pick(eligible.length?eligible:pool,rng);
}
export function begin(s,dId,tier,seed,borrow=null){
  const d=DUNGEONS.find(d=>d.id===dId);
  if(!d||!Number.isInteger(tier)||tier<0||tier>4||!dungeonOpen(s,d,tier))throw Error('Clear the previous dungeon or difficulty first.');
  if(s.run)throw Error('Finish or abandon the current expedition first.');
  const count=coreParty(s).length;
  if(!count)throw Error('Put a creature in your party first.');
  if(borrow&&(count>4||borrow.owner===null))throw Error('Leave one seat open for a friend companion.');
  const rooms=layout(seed,d.index,tier);
  s.stats.attempts++;
  s.run={dungeon:dId,tier,seed,rooms,room:rooms[0].id,visited:[rooms[0].id],battle:null,carry:{},
    team:[...s.party],borrow,encounters:0,tame:null,report:null,closed:null,rewarded:false,usedAltars:[]};
}
export function dungeon(s){return DUNGEONS.find(d=>d.id===s.run?.dungeon);}
const borrowedCap=(s,c)=>Math.min(c.level,Math.max(...Object.values(s.creatures).map(x=>x.level),1)+10);
function friendlyUnits(s,slots,saved={},normal=null,borrow=null){
  const team=slots.map((id,seat)=>s.creatures[id]&&unit(s.creatures[id],'you',seat,s.gear,{saved:saved[id],normal})).filter(Boolean);
  if(borrow){
    const seat=slots.indexOf(null), c={...borrow.creature,id:'friend-'+borrow.owner};
    team.push(unit(c,'you',seat,borrow.gear,{saved:saved[c.id],normal:borrowedCap(s,c)}));
  }
  return team;
}
function prepareBattle(s,room){
  const r=s.run,d=dungeon(s), seed=r.seed+':'+room.id, rng=random(seed);
  const dLevel=dungeonLevel(d,r.tier);
  const boss=room.kind==='boss', elite=room.kind==='elite';
  const intro=d.index===0&&r.tier===0, tutorial=intro&&!s.stats.battles&&!boss;
  const n=(boss?1:(elite?2:1))+Math.min(4-(boss?0:1),Math.floor(d.index/3)+Math.floor(r.tier/2)+(boss&&d.index>=2?1:0));
  const enemies=Array.from({length:Math.min(5,n)},(_,i)=>{
    const def=enemyPool(d,r.tier,room.kind,rng,tutorial&&i===0), isBoss=boss&&i===0;
    const observed=creature(''+def.id,seed+'-enemy-'+i,rng,Math.min(100,dLevel+(boss?2:elite?1:0)));
    if(!isBoss)register(s,observed,d.name,'encounter');
    const boost=tutorial?.45:(isBoss?1.27:elite?1.10:.87)+r.tier*.14-(intro?.31:0);
    const u=unit(observed,'enemy',i,{}, {boss:isBoss?d.mechanic:null,title:isBoss?d.boss:null,boost});
    if(r.tier>=2)u.energy=15+r.tier*4;
    return {u,observed,tameable:!isBoss};
  });
  r.encounters++;
  r.battle=startBattle(friendlyUnits(s,r.team,r.carry,null,r.borrow),enemies.map(x=>x.u),seed,r.tier);
  r.enemies=enemies.filter(x=>x.tameable).map(x=>x.observed);
}
function healParty(s,fraction){
  const r=s.run;
  for(const u of friendlyUnits(s,r.team,r.carry,null,r.borrow)){
    const saved=r.carry[u.id]??={hp:u.hp,energy:u.energy,lastUsed:false};
    saved.hp=Math.min(u.stats.health,saved.hp+Math.round(u.stats.health*fraction));
  }
}
function drop(s,seed,level,tier,guaranteed=false){
  const item=equipment(seed,level,tier,guaranteed);s.gear[item.id]=item;s.stats.items++;return item;
}
export function enter(s,id){
  const r=s.run;
  if(!r||r.closed||r.battle||r.tame)throw Error('Finish the current encounter before continuing.');
  const current=r.rooms.find(x=>x.id===r.room);
  if(!current.next.includes(id))throw Error('That room is not connected to your path.');
  const room=r.rooms.find(x=>x.id===id);r.room=id;r.visited.push(id);
  const seed=r.seed+':'+id,d=dungeon(s);
  if(['fight','elite','rare','boss'].includes(room.kind)){prepareBattle(s,room);return;}
  switch(room.kind){
    case 'treasure':case 'secret':{
      const item=drop(s,seed+'-chest',dungeonLevel(d,r.tier),r.tier+(room.kind==='secret'?1:0));
      const gold=15+d.level*3;gain(s,'gold',gold);r.report='Found '+item.name+' and '+gold+' gold.';break;
    }
    case 'shrine':healParty(s,.44);r.report='The shrine restored 44% of each creature’s maximum health.';break;
    case 'merchant':r.report='A wandering trader has recovery salves for sale.';break;
    case 'event':grantEssence(s,d.element,2+r.tier);r.report='The altar offered '+(2+r.tier)+' '+d.element+' essence.';break;
  }
}
export function resolveBattle(s,now=Date.now()){
  const r=s.run,b=r?.battle;
  if(!b?.winner)return;
  r.carry=carry(b);r.lastLog=b.log.slice(-12);
  recordCombat(s,b);
  r.battle=null;
  if(b.winner==='enemy'){r.closed='defeat';r.report='Your party fell. Pick up the trail in Hearthcross.';return;}
  const d=dungeon(s), room=r.rooms.find(x=>x.id===r.room), boss=room.kind==='boss', seed=r.seed+':result:'+room.id;
  const rng=random(seed), first=s.stats.battlesWon===1;
  const gold=10+d.level*2+r.tier*8+(boss?45:0), xp=(first?35:25)+d.level*6+r.tier*13+(boss?100:0);
  gain(s,'gold',gold);
  for(const id of r.team.filter(Boolean)){
    const c=get(s,id);giveXp(c,xp);register(s,c,null,'own');
  }
  let item;
  if(first||boss||rng()<.65){item=drop(s,seed+'-loot',first?1:Math.max(1,dungeonLevel(d,r.tier)-2),r.tier,first);}
  r.report='Victory · '+gold+' gold · '+xp+' XP'+(item?' · '+item.name:'');
  if(boss){
    const key=d.id+':'+r.tier;
    s.cleared[key]=(s.cleared[key]??0)+1;s.stats.clears++;s.stats.bosses++;
    if(Object.values(r.carry).every(v=>v.hp>0)&&r.team.filter(Boolean).length>=3)s.stats.flawless++;
    if(r.borrow){
      s.stats.friendRuns++;
      const day=Math.floor(now/86400000);
      s.outgoingCredits[r.borrow.owner+'_'+day]={owner:r.borrow.owner,day};
      for(const [k,receipt] of Object.entries(s.outgoingCredits))if(receipt.day<day-7)delete s.outgoingCredits[k];
    }
    grantEssence(s,d.element,3+r.tier*2);s.scrap+=2+r.tier*3;
    r.closed='victory';r.rewarded=true;
  }
  const candidates=[...r.enemies].sort((a,b)=>b.variants.length-a.variants.length||SPECIES[b.species].rarity-SPECIES[a.species].rarity);
  const found=candidates.find(c=>first||rng()<TAME_ODDS[SPECIES[c.species].rarity][0]*(room.kind==='rare'?2.35:1));
  if(found)r.tame={c:found,first,roll:rng()};
  delete r.enemies;
}
function tame(s,method){
  const r=s.run,t=r?.tame;if(!t)throw Error('There is no creature waiting to be tamed.');
  if(!['skip','free','paid'].includes(method))throw Error('Choose a taming method.');
  const {c,first,roll}=t, rarity=SPECIES[c.species].rarity;
  if(method==='paid')spend(s,'gold',TAME_COST[rarity]);
  if(method==='skip'){r.tame=null;return;}
  if(first||roll<TAME_ODDS[rarity][method==='paid'?2:1]){
    c.level=Math.min(c.level,Math.max(...Object.values(s.creatures).map(c=>c.level),1));
    s.creatures[c.id]=c; s.stats.tames++;register(s,c,dungeon(s).name,'tame');
    r.report=SPECIES[c.species].name+' joined your sanctuary.';
    if(first&&s.party.includes(null)){
      const slot=s.party.indexOf(null);
      if(!r.team[slot]&&(!r.borrow||r.team.indexOf(null)!==slot))r.team[slot]=c.id;
      s.party[slot]=c.id;
    }
  }else{s.stats.failed++;register(s,c,dungeon(s).name,'fail');r.report=SPECIES[c.species].name+' slipped away.';}
  r.tame=null;
}
function reserveRate(s,key,id){
  const c=s.creatures[id];if(!c)return 0;
  const spec=SPECIES[c.species], stat=attributes(c,s.gear).stat[FACILITIES[key].stat];
  if(key==='training')return 18+c.level*.92+stat*.14+spec.rarity*2;
  if(key==='well')return .45+c.level*.014+stat*.006+spec.rarity*.16;
  return .42+c.level*.016+stat*.006+spec.rarity*.16;
}
export function reservePreview(s,key,now){
  const f=s.reserve[key],elapsed=Math.min(OFFLINE_CAP,Math.max(0,now-f.since));
  return f.slots.map(id=>({id,earned:id?reserveRate(s,key,id)*elapsed/HOUR:0}));
}
function settle(s,key,now){
  const f=s.reserve[key];
  for(const {id,earned} of reservePreview(s,key,now)){
    if(!id||!earned)continue;
    if(key==='training'){
      const c=get(s,id), previous=c.reserveXp??0,total=previous+earned;
      s.stats.reserveXP+=Math.floor(total);giveXp(c,Math.floor(total));c.reserveXp=total%1;register(s,c,null,'own');
    }else if(key==='workshop'){
      f.stock+=earned;
    }else{
      f.stockByElement??={};
      const elements=SPECIES[get(s,id).species].elements;
      for(const el of elements)f.stockByElement[el]=(f.stockByElement[el]??0)+earned/elements.length;
    }
  }
  const scrap=Math.floor(f.stock);s.scrap+=scrap;s.stats.reserveScrap+=scrap;f.stock%=1;
  for(const [el,n] of Object.entries(f.stockByElement??{})){
    grantEssence(s,el,Math.floor(n));s.stats.reserveEssence+=Math.floor(n);f.stockByElement[el]=n%1;
  }
  f.since=Math.max(f.since,now);
}
export function aggregate(s){
  const discovered=Object.values(s.records).filter(r=>r.ever);
  const completions=Object.keys(s.cleared);
  return {rating:s.rating,clears:s.stats.clears,difficulty:Math.max(0,...completions.map(k=>1+Number(k.split(':')[1]))),
    species:discovered.length,fusions:count(s.fusions),variants:discovered.reduce((n,r)=>n+r.variants.length,0),
    level:Math.max(0,...discovered.map(r=>r.level)),achievements:count(s.claim),bosses:completions.length};
}
export function snapshot(s,c){
  if(!c)return null;
  return {creature:c,gear:Object.fromEntries(Object.values(c.gear).filter(id=>s.gear[id]).map(id=>[id,s.gear[id]]))};
}
export function playerBoard(s,owner,name){
  return {owner,name,stats:aggregate(s),crest:s.wardrobe.equipped,companion:snapshot(s,s.creatures[s.companion]),defense:s.defense.map(id=>snapshot(s,s.creatures[id]))};
}
export function startArena(s,opponent,ranked,seed){
  if(s.run||s.arena)throw Error('Finish your current battle first.');
  const you=friendlyUnits(s,s.offense.some(Boolean)?s.offense:s.party,{},50);
  const enemy=opponent.defense.map((entry,seat)=>entry&&unit({...entry.creature,id:'opponent-'+entry.creature.id},'enemy',seat,entry.gear,{normal:50})).filter(Boolean);
  if(!you.length||!enemy.length)throw Error('Both players need a prepared team.');
  s.arena={owner:opponent.owner,name:opponent.name,rating:opponent.stats.rating,ranked,battle:startBattle(you,enemy,seed,3),recorded:false};
}
function resolveArena(s,now){
  const a=s.arena;
  if(!a?.battle.winner||a.recorded)return;
  const won=a.battle.winner==='you';
  recordCombat(s,a.battle);s.stats.arenaMatches++;
  const today=Math.floor(now/86400000), previous=s.matches.filter(m=>m.owner===a.owner&&m.ranked&&m.day===today).length;
  const ranked=a.ranked&&previous<2;
  let change=0;
  if(ranked){
    const expected=1/(1+10**((a.rating-s.rating)/400));
    change=Math.round(24*((won?1:0)-expected));s.rating+=change;
    if(won){s.arenaTokens+=2;s.stats.ranked++;}
  }
  s.matches.unshift({owner:a.owner,name:a.name,won,change,ranked,day:today,at:now,id:a.battle.seed});
  s.matches=s.matches.slice(0,60);a.recorded=true;a.change=change;
}
export function canClaimCredit(s,{id,key},now){
  const day=Math.floor(now/86400000);
  const prior=s.creditClaims[key]??[];
  return Number.isInteger(key)&&key<=day&&key>=day-7&&prior.length<5&&!prior.includes(id);
}
export const COSMETICS={
  Hearthcross:{symbol:'✦',currency:'gold',price:0},Trailblazer:{symbol:'✷',currency:'gold',price:800},
  'Kindred Flame':{symbol:'✺',currency:'friendTokens',price:5},
  'Copper Laurel':{symbol:'❖',currency:'arenaTokens',price:8}
};
function settleGear(s,creatures,now){
  const facilities=new Set(creatures.filter(Boolean).map(c=>reserveLocation(s,c.id)).filter(Boolean));
  for(const key of facilities)settle(s,key,now);
}
function recordCombat(s,b){
  s.stats.battles++;s.stats[b.winner==='you'?'battlesWon':'battlesLost']++;
  for(const unit of b.units){
    if(unit.side!=='you')continue;
    const totals=b.totals?.[unit.id];
    if(!totals)continue;
    const record=s.creatures[unit.id]?(s.lifetime[unit.id]??={battles:0,damage:0,received:0,healing:0,criticals:0}):null;
    if(record)record.battles++;
    for(const key of ['damage','received','healing','criticals']){
      s.stats[key]+=totals[key]??0;if(record)record[key]+=totals[key]??0;
    }
  }
}
const assertTown=s=>{if(s.run||s.arena)throw Error('Return to Hearthcross before changing your party or inventory.');};
export function change(s,op,now=Date.now()){
  const {type,id,value}=op;
  const town=['starter','party','offense','defense','preset','loadPreset','extract','fuse','breakthrough','equip','unequip','upgrade','salvage','reserveAssign','reserveExpand','companion'];
  if(town.includes(type))assertTown(s);
  switch(type){
    case 'starter':{
      if(count(s.creatures)||!STARTERS.includes(id))throw Error('Your starting creature has already been selected.');
      const c=creature(id,op.seed,random(op.seed));s.creatures[c.id]=c;s.party[0]=c.id;register(s,c,null,'own');break;
    }
    case 'party':case 'offense':case 'defense':{
      if(!Number.isInteger(op.seat)||op.seat<0||op.seat>=5)throw Error('Choose a formation position.');
      if(id){get(s,id);if(reserveLocation(s,id))throw Error('Take this creature out of the Reserve first.');}
      const old=s[type].indexOf(id);
      if(old>=0&&id)s[type][old]=s[type][op.seat];
      s[type][op.seat]=id||null;break;
    }
    case 'companion':if(id){get(s,id);if(reserveLocation(s,id))throw Error('Unassign this creature from the Reserve first.');}s.companion=id||null;break;
    case 'preset':if(!['1','2','3'].includes(id))throw Error('Choose a preset slot.');s.presets[id]=[...s.party];break;
    case 'loadPreset':if(!s.presets[id])throw Error('Save a party to that slot first.');s.party=s.presets[id].map(x=>s.creatures[x]&&!reserveLocation(s,x)?x:null);break;
    case 'lock':case 'favorite':get(s,id)[type==='lock'?'locked':'favorite']=!!value;break;
    case 'itemLock':if(!s.gear[id])throw Error('Item not found.');s.gear[id].locked=!!value;break;
    case 'quest':{
      const q=QUESTS.find(x=>x.id===id);if(!q||s.claim[id]||!q.test(s))throw Error('That reward is unavailable.');
      grants(s,q.reward);s.claim[id]=true;break;
    }
    case 'breakthrough':{
      const c=get(s,id), key=reserveLocation(s,id);
      if(key)settle(s,key,now);
      const stocked=Object.values(s.essence).reduce((a,b)=>a+b,0);
      breakthrough(c,s.essence);register(s,c,null,'own');s.stats.breakthroughs++;
      s.stats.essenceSpent+=stocked-Object.values(s.essence).reduce((a,b)=>a+b,0);
      break;
    }
    case 'extract':{
      const items=[...new Set(op.ids)].map(id=>get(s,id));
      if(!items.length||items.length>=count(s.creatures))throw Error('Keep at least one creature in your sanctuary.');
      for(const c of items){
        protectRemoval(s,c);
        if(c.variants.length&&!op.variants)throw Error('Confirm extraction of variant creatures.');
      }
      for(const c of items){grants(s,{essence:extractionValue(c)});delete s.creatures[c.id];delete s.lifetime[c.id];s.stats.extracts++;}
      break;
    }
    case 'fuse':{
      const a=get(s,id),b=get(s,op.second);
      const c=fuse(a,b,op.seed,random(op.seed)), key=pairKey(a.species,b.species);
      const parents=new Set([a.id,b.id]);
      for(const key of ['party','offense','defense'])s[key]=s[key].map(id=>parents.has(id)?null:id);
      for(const [key,party] of Object.entries(s.presets))s.presets[key]=party.map(id=>parents.has(id)?null:id);
      if(parents.has(s.companion))s.companion=null;
      for(const [key,facility] of Object.entries(s.reserve))if(facility.slots.some(id=>parents.has(id))){
        settle(s,key,now);facility.slots=facility.slots.map(id=>parents.has(id)?null:id);
      }
      if(s.party.every(id=>id===null))s.party[0]=c.id;
      const r=s.fusions[key]??={species:PAIRINGS[key],count:0,variants:[]};
      r.count++;r.variants=[...new Set([...r.variants,c.variants.join(' + ')||'Normal'])];
      delete s.creatures[a.id];delete s.creatures[b.id];delete s.lifetime[a.id];delete s.lifetime[b.id];s.creatures[c.id]=c;
      s.stats.fusions++;register(s,c,null,'fuse');break;
    }
    case 'equip':{
      const c=get(s,op.creature),item=s.gear[id];if(!item)throw Error('Item not found.');
      if(item.level>c.level||item.element&&!SPECIES[c.species].elements.includes(item.element))throw Error('This creature does not meet the equipment requirements.');
      const old=equipmentUser(s,id);
      settleGear(s,[c,old],now);
      if(old)delete old.gear[item.slot];
      c.gear[item.slot]=id;break;
    }
    case 'unequip':if(SLOTS.includes(value)){
      const c=get(s,id);settleGear(s,[c],now);delete c.gear[value];
    }break;
    case 'upgrade':{
      const item=s.gear[id];if(!item||item.upgrade>=15)throw Error('This item can’t be upgraded further.');
      const cost=upgradeCost(item);if(cost.gold>s.gold||cost.scrap>s.scrap)throw Error('You need '+cost.gold+' gold and '+cost.scrap+' scrap.');
      settleGear(s,[equipmentUser(s,id)],now);spend(s,'gold',cost.gold);spend(s,'scrap',cost.scrap);item.upgrade++;item.invested+=cost.scrap;s.stats.upgrades++;break;
    }
    case 'salvage':{
      const ids=[...new Set(op.ids??[id])];
      if(ids.some(id=>!s.gear[id]||s.gear[id].locked||equipmentUser(s,id)))throw Error('Unlock or unequip the selected equipment first.');
      for(const id of ids){s.scrap+=scrapValue(s.gear[id]);delete s.gear[id];s.stats.salvaged++;}break;
    }
    case 'reserveClaim':if(s.reserve[id])settle(s,id,now);break;
    case 'reserveAssign':{
      const f=s.reserve[id];if(!f||!Number.isInteger(op.seat)||op.seat<0||op.seat>=f.slots.length)throw Error('Choose a reserve position.');
      if(value){const c=get(s,value);if(registered(s,c))throw Error('Only an inactive unassigned creature can enter the Reserve.');}
      settle(s,id,now);f.slots[op.seat]=value||null;break;
    }
    case 'reserveExpand':{
      const f=s.reserve[id];if(!f||f.slots.length>=3)throw Error('This facility has reached its capacity.');
      spend(s,'gold',400*f.slots.length**2);settle(s,id,now);f.slots.push(null);break;
    }
    case 'creditClaim':{
      const day=Math.floor(now/86400000);
      for(const old of Object.keys(s.creditClaims))if(Number(old)<day-8)delete s.creditClaims[old];
      for(const {id,key} of op.receipts){
        if(!canClaimCredit(s,{id,key},now))continue;
        (s.creditClaims[key]??=[]).push(id);s.friendTokens++;
      }
      break;
    }
    case 'clock':
      if(Number.isInteger(value)&&value>0&&value<=900)s.stats.seconds+=value;
      break;
    case 'cosmetic': {
      const item=COSMETICS[id];
      if(!item)throw Error('Choose a known profile crest.');
      if(!s.wardrobe.owned.includes(id)){
        spend(s,item.currency,item.price);s.wardrobe.owned.push(id);
      }
      s.wardrobe.equipped=id;break;
    }
    case 'begin':begin(s,id,op.tier,op.seed,op.borrow??null);break;
    case 'room':enter(s,id);break;
    case 'battle':{
      const battle=s.run?.battle??s.arena?.battle;if(!battle)throw Error('There is no battle in progress.');
      if(op.auto)auto(battle);
      else{
        if(!battle.units.some(u=>u.id===battle.actor&&u.side==='you'))throw Error('Wait for the enemy’s move.');
        act(battle,op.slot,id);
      }
      if(s.run)resolveBattle(s,now);else resolveArena(s,now);break;
    }
    case 'tame':tame(s,value);break;
    case 'potion':{
      const r=s.run;if(!r||r.closed||r.battle)throw Error('Use a salve between encounters.');
      spend(s,'potions',1);healParty(s,.64);r.report='The salve restored 64% of each creature’s maximum health.';break;
    }
    case 'shop':{
      if(value==='potions'){spend(s,'gold',28);s.potions++;}
      else if(value==='arena'){spend(s,'arenaTokens',3);s.potions+=2;}
      else if(value==='friend'){spend(s,'friendTokens',3);s.potions+=2;}
      else throw Error('That supply is unavailable.');
      break;
    }
    case 'exitRun':s.run=null;break;
    case 'arenaStart':startArena(s,op.opponent,!!op.ranked,op.seed);break;
    case 'arenaExit':if(s.arena?.battle.winner)s.arena=null;else throw Error('Finish the battle first.');break;
    case 'settings':{
      if(!(id in s.settings)||typeof value!==typeof s.settings[id])throw Error('Unknown setting.');
      if(id==='speed'&&![1,2,3].includes(value))throw Error('Unknown combat speed.');
      if(['music','sfx'].includes(id)&&(value<0||value>100))throw Error('Choose a volume between 0 and 100.');
      if(id==='tame'&&!['all','rare','variant','skip'].includes(value))throw Error('Unknown taming preference.');
      s.settings[id]=value;break;
    }
    default:throw Error('Unknown Critterforge action.');
  }
  return s;
}
export const command=(type,detail={})=>({type,seed:newId(),...detail});
export const labelItem=item=>item.name+' · '+RARITIES[item.rarity]+(item.upgrade?' +'+item.upgrade:'');
