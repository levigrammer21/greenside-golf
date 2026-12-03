import {ELEMENTS,SPECIES} from './content.mjs';
import {attributes,clamp,random} from './creatures.mjs';

const HARMFUL=new Set(['Burning','Soaked','Poisoned','Bleeding','Frozen','Shocked','Weakened','Vulnerable','Silenced','Taunted','Slowed','Stunned','Cursed']);
const CONTROL=new Set(['Stunned','Frozen','Silenced']);
const exists=(u,status)=>!!u.status[status];
const trait=(u,kind)=>u.traits.includes(kind);
const unique=(u,kind)=>u.uniques.includes(kind);
const alive=u=>u.hp>0;
const speed=u=>Math.max(1,u.stats.speed*(exists(u,'Haste')?1.25:1)*(exists(u,'Slowed')?.75:1)*(exists(u,'Shocked')?.82:1));
export const unitsOn=(battle,side)=>battle.units.filter(u=>u.side===side&&alive(u));
const label=u=>u.title??SPECIES[u.species].name;
const basic=unit=>SPECIES[unit.species].moves[0];
const moves=u=>SPECIES[u.species].moves;
const event=(battle,text,unit=null,amount=null,kind='info',detail={})=>{
  battle.log.push({text,id:unit?.id??null,amount,kind,...detail});
  if(battle.log.length>36)battle.log.shift();
};
function effect(target,entry,from,roll,alsoBuff=false){
  if(!entry||!alive(target))return;
  const {status,power,chance}=entry;
  const harmful=!alsoBuff&&HARMFUL.has(status);
  if(harmful&&roll()>chance*(1-clamp(target.stats.tenacity/100,0,.7))*(target.boss&&CONTROL.has(status)?.38:1))return;
  if(CONTROL.has(status)&&target.controlGuard>0)return;
  const old=target.status[status];
  const turns=entry.turns+(status==='Poisoned'&&trait(from,'venom')?1:0);
  target.status[status]={turns:Math.max(turns,old?.turns??0),
    power:status==='Poisoned'?Math.min(5,(old?.power??0)+power):Math.max(power,old?.power??0),from:from.id};
  if(CONTROL.has(status))target.controlGuard=3;
}
function shield(u,amount){
  u.shield=Math.min(Math.floor(u.stats.health*.6),u.shield+Math.max(0,Math.round(amount*(1+u.stats.shielding/100))));
  if(u.shield)u.status.Shielded={turns:3,power:u.shield,from:u.id};
}
function totals(battle,id){
  if(!id)return null;
  battle.totals??={};
  return battle.totals[id]??={damage:0,received:0,healing:0,criticals:0};
}
function hurt(u,amount,battle,{pure=false,source=null}={}){
  const taken=Math.max(0,Math.round(amount));
  const blocked=pure?0:Math.min(u.shield,taken);
  u.shield-=blocked;
  if(!u.shield)delete u.status.Shielded;
  const before=u.hp;u.hp=Math.max(0,u.hp-(taken-blocked));
  if(!u.hp&&unique(u,'laststand')&&!u.lastUsed){u.lastUsed=true;u.hp=1;event(battle,label(u)+' held on with 1 HP.',u);}
  const actual=before-u.hp;
  totals(battle,u.id).received+=actual;
  const origin=totals(battle,source);
  if(origin)origin.damage+=actual;
  return actual;
}
function heal(u,amount,battle,source=u.id){
  const n=Math.max(0,Math.round(amount*(exists(u,'Cursed')?.60:1)));
  const gain=Math.min(u.stats.health-u.hp,n);
  u.hp+=gain;
  if(battle)totals(battle,source).healing+=gain;
  return {gain,over:n-gain};
}
export function unit(c,side,seat,gear={},options={}){
  const {stat,traits,uniques,level}=attributes(c,gear,options.normal??null);
  const {saved,boss,title,boost=1}=options;
  if(boost!==1)for(const k of ['health','attack','magic','defense','resistance'])stat[k]=Math.round(stat[k]*boost);
  const u={id:c.id,species:c.species,side,seat,level,variants:c.variants,mutation:c.mutation,title:title??null,boss:boss??null,
    stats:stat,traits,uniques,hp:clamp(saved?.hp??stat.health,0,stat.health),energy:clamp((saved?.energy??0)+(traits.includes('flow')?18:0),0,100),
    shield:0,tick:0,status:{},cool:{},controlGuard:0,firstCrit:false,lastUsed:saved?.lastUsed??false,redirect:null,turns:0};
  if(alive(u)&&(trait(u,'ward')||u.mutation==='guardian'))shield(u,stat.health*((trait(u,'ward')?.12:0)+(u.mutation==='guardian'?.13:0)));
  return u;
}
export function initiative(battle) {
  return battle.units.filter(alive).sort((a,b)=>(a.tick-b.tick)||speed(b)-speed(a)||a.side.localeCompare(b.side)||a.seat-b.seat);
}
function judge(battle){
  if(!unitsOn(battle,'you').length)battle.winner='enemy';
  else if(!unitsOn(battle,'enemy').length)battle.winner='you';
  else if(battle.step>=400)battle.winner='enemy';
}
function advance(battle) {
  judge(battle);
  let u=initiative(battle)[0];
  while(!battle.winner&&u){
    const dots={Burning:.045,Poisoned:.028,Bleeding:.039};
    for(const [key,pct] of Object.entries(dots)){
      if(!exists(u,key))continue;
      const amount=hurt(u,u.stats.health*pct*u.status[key].power,battle,{pure:key==='Poisoned',source:u.status[key].from});
      event(battle,label(u)+' took '+amount+' '+key.toLowerCase()+' damage.',u,amount,'damage');
    }
    if(alive(u)&&exists(u,'Regeneration')){
      const {gain}=heal(u,u.stats.health*.072,battle,u.status.Regeneration.from);if(gain)event(battle,label(u)+' regenerated '+gain+' HP.',u,gain,'heal');
    }
    const skipped=exists(u,'Frozen')||exists(u,'Stunned');
    if(alive(u)&&!skipped){battle.actor=u.id;return;}
    if(alive(u))event(battle,label(u)+' lost its action.',u);
    endTurn(battle,u,new Set(Object.keys(u.status)));
    judge(battle);u=initiative(battle)[0];
  }
  battle.actor=null;
}
export function startBattle(you,enemy,seed,tier=0){
  const battle={units:[...you,...enemy],seed,step:0,log:[],tier,actor:null,winner:null};
  for(const u of battle.units)u.tick=1000/speed(u);
  advance(battle);return battle;
}
export function available(u,slot){
  const m=moves(u)[slot];
  return !!m&&u.level>=m.unlock&&u.energy>=m.cost&&!(u.cool[slot]>0)&&!(slot&&exists(u,'Silenced'));
}
export function targets(battle,u,m){
  if(m.target==='self')return [u];
  if(m.target==='ally'||m.target==='allies')return unitsOn(battle,u.side);
  const others=unitsOn(battle,u.side==='you'?'enemy':'you');
  if(m.target==='enemies'||m.range)return others;
  const taunter=others.find(x=>x.id===u.status.Taunted?.from);
  if(taunter)return [taunter];
  const front=others.filter(x=>x.seat<2);
  return front.length?front:others;
}
export function elemental(attack,defenders){
  return defenders.reduce((sum,d)=>sum+(ELEMENTS[attack].beats===d?1.2:ELEMENTS[d].beats===attack?.84:1),0)/defenders.length;
}
function damage(u,t,m,roll,estimate=false) {
  const base=m.magic?u.stats.magic:u.stats.attack;
  const guard=m.magic?t.stats.resistance:t.stats.defense;
  let amount=(base*m.power*1.63+4)*(100/(100+guard*1.15));
  amount*=elemental(m.element,SPECIES[t.species].elements);
  if((m.bonus&&exists(t,m.bonus))||(m.element==='Lightning'&&(exists(t,'Soaked')||exists(t,'Shocked'))))amount*=1.32;
  if(exists(t,'Soaked')&&unique(u,'conduct'))amount*=1.20;
  if(m.element==='Dark'&&exists(t,'Cursed'))amount*=1.16;
  if(m.execute&&t.hp/t.stats.health<.34)amount*=1.48;
  if(trait(u,'kindle')&&exists(t,'Burning'))amount*=1.15;
  if(exists(u,'Weakened'))amount*=.76;
  if(exists(t,'Vulnerable'))amount*=1.23;
  if(t.seat<2&&trait(t,'shell'))amount*=.88;
  const critical=!estimate&&roll()<clamp((u.stats.crit+(m.crit??0))/100,0,.85);
  if(critical)amount*=u.stats.critDamage/100;
  if(!estimate)amount*=.91+roll()*.18;
  return {amount:Math.max(1,Math.round(amount)),critical};
}
function endTurn(battle,u,aged,used=-1){
  u.turns++;battle.step++;
  for(const key of aged){
    if(!u.status[key])continue;
    if(--u.status[key].turns<=0){delete u.status[key];if(key==='Shielded')u.shield=0;}
  }
  for(const key of Object.keys(u.cool))if(Number(key)!==used&&u.cool[key]>0)u.cool[key]--;
  u.controlGuard=Math.max(0,u.controlGuard-1);
  if(alive(u)&&(u.mutation==='mender'||trait(u,'balm')))heal(u,u.stats.health*((u.mutation==='mender'?.04:0)+(trait(u,'balm')?.03:0)),battle);
  u.tick+=1000/speed(u);
}
function resolve(battle,u,t,m,roll){
  if(m.kind==='heal'){
    const {gain,over}=heal(t,u.stats.magic*m.power*2.05*(1+u.stats.healing/100),battle,u.id);
    if(m.overheal)shield(t,over);
    if(trait(u,'restore')||unique(u,'aegis'))shield(t,gain*.22);
    const cleanse=m.cleanse&&Object.keys(t.status).find(k=>HARMFUL.has(k));
    if(cleanse)delete t.status[cleanse];
    effect(t,m.buff,u,roll,true);
    if(m.energy)t.energy=clamp(t.energy+m.energy,0,100);
    event(battle,label(t)+' recovered '+gain+' HP.',t,gain,'heal',{impact:true});return;
  }
  if(m.kind==='shield'){
    shield(t,u.stats.defense*m.power*1.7+u.stats.health*.07);
    if(m.buff?.status==='Taunted'){
      for(const enemy of unitsOn(battle,u.side==='you'?'enemy':'you'))effect(enemy,m.buff,u,roll);
    }else effect(t,m.buff,u,roll,true);
    if(m.redirect&&t!==u)t.redirect=u.id;
    event(battle,label(t)+' is protected.',t,t.shield,'shield',{impact:true});return;
  }
  if(t.redirect&&m.target==='enemy'){
    const guard=battle.units.find(x=>x.id===t.redirect&&alive(x));
    t.redirect=null;if(guard)t=guard;
  }
  if(roll()>(clamp(u.stats.accuracy-t.stats.evasion,55,100)/100)){
    event(battle,label(u)+' missed '+label(t)+'.',t,null,'miss',{impact:true});return;
  }
  const {amount,critical}=damage(u,t,m,roll), previousShield=t.shield;
  const actual=hurt(t,amount,battle,{source:u.id});
  if(critical)totals(battle,u.id).criticals++;
  event(battle,label(t)+' took '+actual+' damage'+(critical?' (critical hit).':'.'),t,actual,critical?'critical':'damage',{impact:true,absorbed:previousShield-t.shield});
  effect(t,m.effect,u,roll);effect(t,m.paired,u,roll);effect(u,m.self,u,roll,true);
  if(m.consume)delete t.status[m.consume];
  if(critical&&unique(u,'hemorrhage')&&!u.firstCrit)effect(t,{status:'Bleeding',turns:2,power:1,chance:1},u,roll);
  if(critical){u.firstCrit=true;if(trait(u,'echo'))u.energy+=10;}
  const steal=(m.steal??0)+u.stats.lifesteal/100+(trait(u,'drain')?.12:0)+(u.mutation==='hunger'?.10:0);
  if(steal>0&&actual)heal(u,actual*Math.min(.7,steal),battle);
  if(!alive(t)){if(trait(u,'surge'))u.energy+=12;if(unique(u,'renown'))u.energy+=15;event(battle,label(t)+' was defeated.',t);}
  if(actual&&alive(t)&&(exists(t,'Thorns')||t.stats.reflection))hurt(u,actual*clamp(t.stats.reflection/100+(exists(t,'Thorns')?.22:0),0,.4),battle,{source:t.id});
}
function bossAction(b,u,roll){
  if(!u.boss||u.turns%3!==1)return;
  const others=unitsOn(b,u.side==='you'?'enemy':'you');
  const lowest=[...others].sort((a,b)=>a.hp/a.stats.health-b.hp/b.stats.health)[0];
  const buffs={roots:'Slowed',curse:'Cursed',shock:'Shocked',freeze:'Frozen',mark:'Vulnerable',seal:'Silenced'};
  if(u.boss in buffs){const status=buffs[u.boss];for(const t of (u.boss==='mark'?[lowest]:others).filter(Boolean))effect(t,{status,power:1,turns:status==='Frozen'?1:2,chance:.87},u,roll);}
  if(u.boss==='shield'||u.boss==='mirror')shield(u,u.stats.health*.19);
  if(u.boss==='mirror'||u.boss==='retaliate')effect(u,{status:'Thorns',power:1,turns:2,chance:1},u,roll,true);
  if(u.boss==='renew')heal(u,u.stats.health*.15,b);
  if(u.boss==='charge')for(const t of others){const n=hurt(t,u.stats.magic*.54,b,{source:u.id});event(b,label(t)+' was scorched for '+n+' HP.',t,n,'damage');}
  if(u.boss==='summon'){
    const minion=b.units.find(x=>x.side===u.side&&!x.boss&&!alive(x)&&!x.summoned);
    if(minion){minion.hp=Math.round(minion.stats.health*.55);minion.tick=u.tick+1000/speed(minion);minion.summoned=true;}
  }
  event(b,label(u)+' unleashed '+bossHint(u.boss).name+'.',u);
}
const BOSS_HINT = {
  roots:['Grasping Roots','Slows your party every third action.'],mirror:['Mirror Tide','Gains a shield and reflects part of your damage.'],
  shield:['Copper Lock','Raises a shield every third action.'],curse:['Pallbearer’s Toll','Curses your party and reduces incoming healing.'],
  charge:['Furnace Belch','Scorches the entire party. Spread healing before the burst.'],shock:['Ringing Wire','Shocks your party.'],
  summon:['Groveguard Call','Can revive a fallen guard once.'],freeze:['Iceflow Choke','May freeze the party for one action.'],
  retaliate:['Amber Spikes','Reflects a portion of damage.'],mark:['Roc’s Mark','Exposes the most injured creature.'],
  renew:['Unquenchable Wick','Recovers health in bursts.'],seal:['Hour Without Voice','Silences the whole party briefly.']
};
export const bossHint=key=>({name:BOSS_HINT[key][0],description:BOSS_HINT[key][1]});
export function act(battle,slot,targetId){
  if(battle.winner)throw Error('This encounter has ended.');
  const u=battle.units.find(x=>x.id===battle.actor);
  if(!u||!available(u,slot))throw Error('That ability is unavailable.');
  const m=slot?moves(u)[slot]:basic(u);
  const legal=targets(battle,u,m), selected=legal.find(x=>x.id===targetId);
  const all=m.target==='allies'||m.target==='enemies';
  if(!all&&!selected)throw Error('Choose a valid target.');
  const recipients=all?legal:[selected];
  battle.lastCast={id:u.id,slot,targets:recipients.map(t=>t.id)};
  const roll=random(battle.seed+':'+battle.step);
  const aged=new Set(Object.keys(u.status));
  event(battle,label(u)+' used '+m.name+'.',u,null,'cast');
  u.energy-=m.cost;if(!slot)u.energy+=25+u.stats.energy+(trait(u,'rhythm')?5:0);
  u.cool[slot]=m.cooldown;
  for(const t of recipients)if(alive(u))resolve(battle,u,t,m,roll);
  if(m.kind==='attack')u.energy+=(m.energy??0);
  u.energy=clamp(u.energy,0,100);
  if(alive(u))bossAction(battle,u,roll);
  endTurn(battle,u,aged,slot);
  advance(battle);return battle;
}
export function auto(battle){
  const u=battle.units.find(x=>x.id===battle.actor);
  if(battle.winner||!u)return battle;
  const choices=[];
  for(let slot=0;slot<4;slot++){
    if(!available(u,slot))continue;
    const m=moves(u)[slot], legal=targets(battle,u,m), all=m.target==='allies'||m.target==='enemies';
    const evaluate=t=>{
      const missing=t.stats.health-t.hp;
      if(m.kind==='heal')return Math.min(missing,u.stats.magic*m.power*2.05)*(missing/t.stats.health+.48)+(m.cleanse&&Object.keys(t.status).some(k=>HARMFUL.has(k))?11:0)+(m.energy??0)*.33;
      if(m.kind==='shield')return Math.max(0,(t.seat<2?1:.64)*(missing/t.stats.health+.38)*u.stats.defense*m.power-t.shield*.68)+(m.buff?.status==='Taunted'&&t.hp/t.stats.health>.7?10:0);
      const {amount}=damage(u,t,m,null,true);
      const kill=amount-t.shield>=t.hp;
      return Math.min(t.hp,amount)+((battle.tier>=1||u.side==='you')&&kill?25:0)+(m.effect&&(!exists(t,m.effect.status)||m.effect.status==='Poisoned')?8:0);
    };
    for(const t of all?legal.slice(0,1):legal)choices.push({slot,id:t.id,score:(all?legal.reduce((sum,x)=>sum+evaluate(x),0):evaluate(t))+(slot?0:(100-u.energy)*.11)-m.cost*.13});
  }
  choices.sort((a,b)=>b.score-a.score||a.slot-b.slot);
  return act(battle,choices[0].slot,choices[0].id);
}
export function carry(battle) {
  return Object.fromEntries(battle.units.filter(u=>u.side==='you').map(u=>[u.id,{hp:u.hp,energy:Math.floor(u.energy),lastUsed:u.lastUsed}]));
}
