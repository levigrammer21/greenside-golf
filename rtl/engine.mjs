import {clamp, combinedStats, identity, overall, pick, random, weights} from './catalog.mjs';

export const ENGINE_VERSION = 'rtl-engine-2';
export const DEFAULT_PLAN = {
  pass:50, outside:45, short:48, medium:34, deep:18, tempo:50, scramble:30, action:25, screen:12,
  spread:50, targets:64, workload:62, thirdPass:52, fourth:42, redRun:55, clock:60, lead:65, comeback:70,
  runDefense:50, man:46, blitz:24, aggression:48, deepDefense:50, subDefense:52, contain:40,
  interior:54, thirdBlitz:26, redDefense:46, protect:65, prevent:50,
  rbRotation:35, wrRotation:25, lineRotation:12, frontRotation:32, backRotation:20
};
export const passDepths=['short','medium','deep'];
export function passMix(plan, moved=null){
  const total=moved?100-plan[moved]:100;
  const keys=passDepths.filter(key=>key!==moved);
  const weights=keys.some(key=>plan[key]>0)?plan:DEFAULT_PLAN;
  const sum=keys.reduce((n,key)=>n+weights[key],0);
  const shares=keys.map(key=>({key,value:total*weights[key]/sum}));
  const result=Object.fromEntries(shares.map(({key,value})=>[key,Math.floor(value)]));
  const remaining=total-Object.values(result).reduce((a,b)=>a+b,0);
  for(const {key} of shares.sort((a,b)=>(b.value%1)-(a.value%1)).slice(0,remaining))result[key]++;
  if(moved)result[moved]=plan[moved];
  return result;
}
export const PLAN_GROUPS = {
  'Offensive identity': {pass:'Pass preference',outside:'Outside rushing',short:'Short routes',medium:'Medium routes',deep:'Deep routes',tempo:'Tempo',scramble:'QB scramble',action:'Play action',screen:'Screens',spread:'Spread personnel',targets:'Feature best receiver',workload:'Lead back workload'},
  'Offensive situations': {thirdPass:'Third-down passing',fourth:'Fourth-down aggression',redRun:'Red-zone rushing',clock:'Clock management',lead:'Protect a lead',comeback:'Comeback aggression'},
  'Defensive identity': {runDefense:'Run emphasis',man:'Man coverage',blitz:'Blitz frequency',aggression:'Aggression',deepDefense:'Deep coverage',subDefense:'Nickel and dime preference',contain:'QB contain',interior:'Defend interior gaps'},
  'Defensive situations': {thirdBlitz:'Third-down blitzing',redDefense:'Red-zone run emphasis',protect:'Protect a lead',prevent:'Prevent defense'},
  'Personnel rotations': {rbRotation:'Running backs',wrRotation:'Receivers and tight ends',lineRotation:'Offensive line',frontRotation:'Defensive front',backRotation:'Defensive backs'}
};
const baseOff=['QB','RB','WR1','WR2','TE','LT','LG','C','RG','RT'];
const line=['LT','LG','C','RG','RT'];
const front=['LE','DT1','DT2','RE'];
const baseDef=[...front,'LB1','LB2','CB1','CB2','FS','SS'];
const offensivePackages = {
  Standard:[...baseOff,'Slot'], Power:[...baseOff,'FB'], Spread:[...baseOff.filter(r=>r!=='TE'),'Slot','Deep'],
  'Two tight ends':[...baseOff,'BlockTE'], 'Goal line':[...baseOff.filter(r=>r!=='RB'),'GoalRB','FB'],
  Empty:[...baseOff.filter(r=>r!=='RB'),'Slot','Deep']
};
const defensivePackages = {
  Base:[...baseDef,'LB3'], Nickel:[...baseDef,'Nickel'],
  Dime:[...baseDef.filter(r=>r!=='LB2'),'Nickel','Dime'],
  Heavy:['LE','DT1','RunDL','RE','LB1','LB2','LB3','CB1','CB2','FS','SS'],
  Rush:['Edge','DT1','Interior','RE','LB1','LB2','CB1','CB2','Nickel','FS','SS']
};
export const packages = {...offensivePackages,...defensivePackages};
export const roles = {
  QB:'QB', RB:'RB', ThirdRB:'RB', PowerRB:'RB', GoalRB:'RB', FB:'FB', WR1:'WR', WR2:'WR', Slot:'WR', Deep:'WR',
  TE:'TE', BlockTE:'TE', LT:'OT', LG:'OG', C:'C', RG:'OG', RT:'OT', LE:'DE', DT1:'DT', DT2:'DT', RE:'DE',
  Edge:'DE', Interior:'DT', RunDL:'DT', LB1:'LB', LB2:'LB', LB3:'LB', CB1:'CB', CB2:'CB', Nickel:'CB', Dime:'CB',
  FS:'FS', SS:'SS', K:'K', P:'P', LS:'LS', KR:'RETURN', PR:'RETURN'
};
const backRoles=['RB','ThirdRB','PowerRB'];
const offenseWithBack=(formation,back)=>formation.map(role=>role==='RB'?back:role);
const placekickRoles=['K','LS'], puntRoles=['P','LS'];
const offense=Object.values(offensivePackages), defense=Object.values(defensivePackages);
export const depthUnits = {
  offense:[...new Set([...offense.flat(),...backRoles])],
  defense:[...new Set(defense.flat())],
  special:['K','P','LS','KR','PR']
};
const depthOrder=Object.values(depthUnits).flat();
const sharedSnapRoles=Object.fromEntries(depthOrder.map(role=>[role,new Set()]));
for(const lineup of [...offense.flatMap(formation=>backRoles.map(back=>offenseWithBack(formation,back))),...defense,placekickRoles,puntRoles]){
  for(const role of lineup)for(const other of lineup)if(other!==role)sharedSnapRoles[role].add(other);
}
export function starterConflict(starters,role,player){
  if(player)for(const other of sharedSnapRoles[role])if(starters[other]===player)return other;
}
export const roleLabels={ThirdRB:'Third-down back',PowerRB:'Power back',GoalRB:'Goal-line back',Slot:'Slot receiver',Deep:'Deep threat',BlockTE:'Blocking TE',Edge:'Edge rusher',Interior:'Interior rusher',RunDL:'Run-stopping lineman',Nickel:'Nickel corner',Dime:'Dime corner',KR:'Kick returner',PR:'Punt returner'};
const specialties = {
  ThirdRB:['catching','security','passBlock','vision'], PowerRB:['strength','trucking','breakTackle','balance'], GoalRB:['trucking','strength','security'],
  Slot:['agility','shortRoute','catching'], Deep:['speed','deepRoute','spectacular'], BlockTE:['runBlock','passBlock','strength'],
  Edge:['finesseRush','powerRush','acceleration'], Interior:['powerRush','strength','shed'], RunDL:['shed','tackle','recognition'],
  Nickel:['changeDirection','man','agility'], Dime:['speed','zone','tracking']
};
const mean = nums => nums.reduce((a,b)=>a+b,0) / Math.max(1,nums.length);
export function roleRating(stats,role) {
  const position=roles[role] || role;
  if (position==='RETURN') return Math.round(stats.returnSkill*.37+stats.speed*.23+stats.agility*.18+stats.vision*.13+stats.security*.09);
  return specialties[role] ? Math.round(overall(stats,position)*.65 + mean(specialties[role].map(k=>stats[k]))*.35) : overall(stats,position);
}
const benchStats=Object.fromEntries(Object.keys(identity(0).stats).map(k=>[k,25]));
export function available(copy, time) {
  return copy.active !== false && (!copy.training || copy.training.end<=time);
}
export function matchRoster(team, time) {
  return team.active.filter(copy=>available(copy,time)).map(copy=>({
    id:copy.id, player:copy.player, name:identity(copy.player).name, position:identity(copy.player).position,
    stats:combinedStats(copy),
    energy:copy.energy ? clamp(copy.energy.value + (time-copy.energy.at)/3600000*3.1,30,100) : 100
  }));
}
const withStats=roster=>roster.map(c=>({id:c.id,position:c.position??(Number.isInteger(c.player)?identity(c.player).position:null),stats:c.stats||combinedStats(c)}));
function rankRole(players,role,preferredPosition){
  return players.map(c=>({id:c.id,rating:roleRating(c.stats,role),natural:c.position===preferredPosition}))
    .sort((a,b)=>b.rating-a.rating||Number(b.natural)-Number(a.natural)||a.id.localeCompare(b.id)).map(c=>c.id);
}
const depthSlots=(starter,backups)=>starter||backups.length?[starter??null,...backups.slice(0,8)]:[];
const primaryRoles=depthOrder.filter(role=>!Object.hasOwn(roleLabels,role));
export function recommended(roster, scheme = false, at=Date.now()) {
  const players=withStats(roster), eligible=players.filter(({id},i)=>available(roster[i],at));
  const starters={};
  function pickStarter(role,candidates,rating){
    const next=rankRole(candidates,rating,roles[role]).find(id=>!starterConflict(starters,role,id));
    if(next)starters[role]=next;
  }
  // Protect every available natural-position starter before assigning any crossover roles.
  for(const role of primaryRoles)pickStarter(role,eligible.filter(c=>c.position===roles[role]),roles[role]);
  for(const role of primaryRoles)if(!starters[role])pickStarter(role,eligible,roles[role]);
  for(const role of depthOrder)if(!primaryRoles.includes(role))pickStarter(role,eligible,scheme?role:roles[role]);
  return Object.fromEntries(depthOrder.map(role=>{
    const starter=starters[role], ranked=rankRole(players,roles[role]);
    return [role,depthSlots(starter,ranked.filter(id=>id!==starter))];
  }));
}
export function repairDepth(depth,roster){
  const owned=new Set(roster.map(copy=>copy.id)),result={...depth},starters={},conflicts=[];
  let players;
  for(const role of depthOrder){
    if(!result[role]?.length)continue;
    const [saved,...backups]=result[role], starter=owned.has(saved)?saved:null;
    const eligible=backups.filter(id=>owned.has(id));
    if(starterConflict(starters,role,starter)){conflicts.push([role,starter,eligible]);continue;}
    if(starter)starters[role]=starter;
    if(starter!==saved||eligible.length!==backups.length)result[role]=depthSlots(starter,eligible);
  }
  // Keep valid assignments before drawing from the bench for overlapping roles.
  for(const [role,previous,backups] of conflicts){
    const fits=id=>!starterConflict(starters,role,id);
    const starter=backups.find(fits)||rankRole(players??=withStats(roster),role).find(fits);
    if(starter)starters[role]=starter;
    result[role]=depthSlots(starter,[...backups.filter(id=>id!==starter),previous]);
  }
  return result;
}
export function unitRatings(roster) {
  const data=roster.map(c=>({...c,stats:c.stats || combinedStats(c)}));
  const ratings=list=>{
    const used=new Set();
    return Math.round(mean(list.map(role=>{
      const best=data.filter(c=>!used.has(c.id)).map(c=>[c.id,roleRating(c.stats,role)]).sort((a,b)=>b[1]-a[1])[0];
      if(best) used.add(best[0]);
      return best?.[1]||0;
    })));
  };
  const offense=ratings(packages.Standard), defense=ratings(packages.Base), special=ratings(['K','P','LS','KR']);
  return {offense,defense,special,overall:Math.round(offense*.46+defense*.46+special*.08)};
}
export function gameInput(team,at,exhibition=false) {
  const roster=matchRoster(team,at);
  return {id:team.id,name:team.name,abbreviation:team.abbreviation,city:team.city,colors:team.colors,logo:team.logo,
    plan:exhibition?(team.exhibitionPlan || team.plan):team.plan,
    depth:repairDepth(exhibition?(team.exhibitionDepth||team.depth):team.depth,team.active),
    protectStarters:true,roster:exhibition?roster.map(c=>({...c,energy:100})):roster};
}
const keyed = (set,keys) => set.filter(p=>keys.includes(p.role));
const defCodes=role=>roles[role]==='CB'||roles[role]==='FS'||roles[role]==='SS';
function buildSide(team) {
  const roster=team.roster;
  const backups=Array.from({length:11},(_,i)=>({id:team.id+'-emergency-'+i,name:'Emergency squad player '+(i+1),stats:benchStats,energy:100}));
  const byId=new Map(roster.map(c=>[c.id,c]));
  const depth={};
  for (const role of Object.keys(roles)) {
    const ranked=roster.map(c=>({...c,fit:roleRating(c.stats,role)})).sort((a,b)=>b.fit-a.fit||a.id.localeCompare(b.id));
    const byRank=new Map(ranked.map(c=>[c.id,c]));
    const input=[...new Set(team.depth?.[role] || [])].filter(id=>byId.has(id));
    depth[role]=[
      ...input.map((id,index)=>({...byRank.get(id),priority:Math.max(0,12-index*4)})),
      ...ranked.filter(c=>!input.includes(c.id)).map(c=>({...c,priority:0})),
      ...backups.map(c=>({...c,fit:25,priority:0}))
    ].map(c=>({id:c.id,stats:c.stats,fit:c.fit,priority:c.priority,role}));
  }
  const starters=team.protectStarters?Object.fromEntries(Object.entries(team.depth||{}).filter(([,slots])=>byId.has(slots[0])).map(([role,slots])=>[role,slots[0]])):null;
  return {plan:{...DEFAULT_PLAN,...team.plan},roster,depth,starters,energy:new Map(roster.map(c=>[c.id,c.energy ?? 100])),snaps:new Map()};
}
const keyRole=role=>roles[role] || role;
function field(side, packageRoles, rng) {
  const taken=new Set();
  const unit=[];
  for (const role of packageRoles) {
    const p=keyRole(role);
    const rotate=['RB','FB'].includes(p)?side.plan.rbRotation*(1.25-side.plan.workload/140):
      ['WR','TE'].includes(p)?side.plan.wrRotation:line.includes(role)?side.plan.lineRotation:
        ['DE','DT','LB'].includes(p)?side.plan.frontRotation:defCodes(role)?side.plan.backRotation:5;
    let best=null,bestValue=-Infinity;
    const candidates=side.depth[role];
    for(let i=0;i<candidates.length;i++){
      const candidate=candidates[i];
      if(taken.has(candidate.id)||side.starters&&packageRoles.some(other=>other!==role&&side.starters[other]===candidate.id))continue;
      const energy=side.energy.get(candidate.id) ?? 100;
      const score=candidate.fit+candidate.priority*(energy>=72?1:energy/90) -(100-energy)*.52 + rng()*rotate*.34;
      if(score>bestValue){best=candidate;bestValue=score;}
      if(i>=10&&best) break;
    }
    taken.add(best.id);
    unit.push({id:best.id,stats:best.stats,role,penalty:(100-(side.energy.get(best.id)??100))*.30});
  }
  return unit;
}
const ability=(player,key)=>55+((player?.stats?.[key] ?? 25)-55)*.63-(player?.penalty ?? 0)*.76;
const blend=(players,...keys)=>mean(players.flatMap(p=>keys.map(k=>ability(p,k))));
function recordWork(side,unit,play,primary,tempo) {
  for (const player of unit) {
    if(!side.energy.has(player.id)) continue;
    const p=keyRole(player.role), isLine=line.includes(player.role)||['DE','DT'].includes(p);
    const intensity=player.id===primary?2.4:isLine?1.3:play==='pass'&&['WR','CB','FS','SS'].includes(p)?1.18:.83;
    const amount=intensity*(.8+tempo/175)*(1.46-ability(player,'stamina')/140);
    side.energy.set(player.id,clamp(side.energy.get(player.id)-amount,18,100));
    side.snaps.set(player.id,(side.snaps.get(player.id)||0)+1);
  }
}
function recover(side,unit,seconds) {
  const used=new Set(unit.map(p=>p.id));
  for(const player of side.roster) {
    const value=side.energy.get(player.id);
    const rate=used.has(player.id)?.014:.048;
    if(value<100) side.energy.set(player.id,clamp(value + seconds*rate*(.72+player.stats.stamina/220),18,100));
  }
}
const offenseName = (p,fieldPosition,distance,down,rng) => {
  if(fieldPosition>=96&&rng()<.64)return 'Goal line';
  if(distance<=3&&rng()<(100-p.spread)/135)return rng()<.65?'Power':'Two tight ends';
  if(rng()<p.spread/145)return down>=3&&distance>=7&&rng()<.3?'Empty':'Spread';
  return rng()<.15?'Two tight ends':'Standard';
};
const defenseName=(p,distance,down,rng)=>{
  const lean=clamp(p.runDefense+(distance<4?19:-8),0,100);
  if(rng()<lean/180&&distance<=7)return rng()<.65?'Heavy':'Base';
  if(rng()<p.subDefense/100||down>=3&&distance>=6)return distance>10&&rng()<.42?'Dime':rng()<.23?'Rush':'Nickel';
  return 'Base';
};

export function simulateGame(home,away,seed,{weather=0,compact=false}={}) {
  const rng=random(seed), teams=[home,away], sides=teams.map(buildSide);
  const log=[], score=[0,0], timeouts=[3,3];
  let q=1,clock=900,off=0,spot=25,down=1,need=10,drive=0,kicking=0,awaitKick=true;
  let possessionStart=0,otOpenedBy=null,otPossessions=0;
  const push=(e)=>{if(e.points)score[e.side ?? off]+=e.points;log.push({q,clock,drive,side:off,spot:clamp(spot,1,99),down:clamp(down,1,4),need,...e});};
  function moveBall(next,position) {
    off=next;spot=clamp(position,1,99);down=1;need=Math.min(10,100-spot);drive++;
    possessionStart=log.length;
  }
  function change(position){moveBall(1-off,position);}
  function kickOff() {
    off=kicking;awaitKick=false;
    const leg=field(sides[off],['K'],rng)[0], receiving=1-off;
    const returner=field(sides[receiving],['KR'],rng)[0];
    const margin=score[off]-score[receiving];
    if(q>=4&&clock<135&&margin<0&&margin>=-16) {
      const recoverOwn=rng()<.115+(ability(leg,'kickAccuracy')-50)*.001;
      push({kind:'onside',actor:leg.id,recovered:recoverOwn});
      moveBall(recoverOwn?off:receiving,recoverOwn?47:54);
    } else {
      const touchback=rng()<clamp(.42+(ability(leg,'kickPower')-55)*.012,.1,.85);
      const yards=touchback?0:Math.round(clamp(17+rng()*14+(ability(returner,'returnSkill')-50)*.41+(rng()<.018?30+rng()*65:0),3,100));
      push({kind:'kickoff',actor:leg.id,returner:returner.id,returnSide:receiving,yards,touchback});
      moveBall(receiving,touchback?25:yards);
      if(yards===100)touchdown(receiving,returner.id,'return');
    }
  }
  function touchdown(side,id,kind) {
    push({kind:'touchdown',side,actor:id,source:kind,points:6});
    const p=sides[side].plan;
    const two=q>=4&&[2,5,10,13].includes(score[1-side]-score[side])||rng()<p.fourth*.0007;
    if(two) {
      const runner=field(sides[side],['PowerRB'],rng)[0], stopper=field(sides[1-side],['LB1'],rng)[0];
      const good=rng()<clamp(.44+(ability(runner,'trucking')-ability(stopper,'tackle'))*.007,.15,.8);
      push({kind:'two-point',side,actor:runner.id,made:good,points:good?2:0});
    } else {
      const [k,ls]=field(sides[side],placekickRoles,rng);
      const good=rng()<clamp(.94+(ability(k,'kickAccuracy')-55)*.0016+(ability(ls,'snapping')-55)*.0006-weather*.025,.61,.995);
      push({kind:'extra-point',side,actor:k.id,snapper:ls.id,made:good,points:good?1:0});
    }
    kicking=side;awaitKick=true;
  }
  function freeKick(side){kicking=side;awaitKick=true;}
  function advanceQuarter() {
    if(clock>0)return false;
    if(q===2){timeouts[0]=3;timeouts[1]=3;kicking=1;awaitKick=true;}
    if(q<4){q++;clock=900;return false;}
    if(score[0]!==score[1]||q>=5)return true;
    q++;clock=600;timeouts[0]=2;timeouts[1]=2;kicking=rng()<.5?0:1;
    awaitKick=true;otOpenedBy=1-kicking;otPossessions=0;
    return false;
  }
  const exhaust=(secs,own=[],opp=[])=>{
    const used=Math.min(clock,Math.max(0,secs));
    clock-=used;
    recover(sides[off],own,used);
    recover(sides[1-off],opp,used);
    return used;
  };
  for(let step=0;step<550;step++) {
    if(advanceQuarter())break;
    if(awaitKick){kickOff();continue;}
    if(q>=5&&log.length>possessionStart&&score[0]!==score[1]&&otPossessions>=2)break;
    const def=1-off, side=sides[off], opp=sides[def], p=side.plan, d=opp.plan;
    const diff=score[off]-score[def], final=q>=4, late=final&&clock<=150, red=spot>=80;
    const hurry=(q===2&&clock<=115)||(late&&diff<0);
    const burning=late&&diff>0;
    const raw=35-p.tempo*.15+(burning?p.lead*.18:0)-(hurry?p.comeback*.13:0);
    const spent=()=>Math.round(clamp(raw+rng()*12,11,42));
    if(final&&q===4&&diff>0&&clock<=((4-down)*38+3)&&timeouts[def]===0) {
      const seconds=exhaust(41);
      push({kind:'kneel',seconds,yards:-1,actor:field(side,['QB'],rng)[0].id});
      spot=Math.max(1,spot-1);need=Math.min(100-spot,need+1);down++;
      if(down===5&&clock>0)change(100-spot);
      continue;
    }
    if(down===4) {
      const [k,ls]=field(side,placekickRoles,rng), distance=117-spot;
      const kickRating=ability(k,'kickPower'), max=38+kickRating*.30;
      const goodChance=distance<=max?clamp(.96-(Math.max(0,distance-30)*.014)+(ability(k,'kickAccuracy')-55)*.007 +(ability(ls,'snapping')-55)*.002-weather*.10,.04,.98):0;
      const needTD=late&&diff<-3&&diff>=-16;
      const go=needTD||rng()<clamp((p.fourth-35)*.008+(need<=2?.28:need<=5?.08:-.09)+(spot>44&&spot<68?.12:0)-(spot<36?.26:0)+(late&&diff<0?.2:0),.01,.94);
      if(goodChance>0&&(!go||late&&diff<=0&&diff>=-3&&clock<15)) {
        const seconds=exhaust(6), made=rng()<goodChance;
        push({kind:'field goal',actor:k.id,snapper:ls.id,distance,made,seconds,points:made?3:0});
        if(q>=5){
          otPossessions++;
          if(off!==otOpenedBy&&score[off]!==score[def])break;
        }
        if(made){kicking=off;awaitKick=true;}else change(Math.min(99,Math.max(20,108-spot)));
        continue;
      }
      if(!go) {
        const [punter,snapper]=field(side,puntRoles,rng);
        const receiver=field(opp,['PR'],rng)[0],roll=30+rng()*21+(ability(punter,'puntPower')-48)*.34;
        const desired=100-spot-(ability(punter,'puntAccuracy')>=55?6:1);
        const distance=Math.round(Math.max(9,Math.min(roll,spot>49?desired+rng()*13-6:roll)));
        const touchback=spot+distance>=100, fair=!touchback&&rng()<.30+(ability(punter,'puntAccuracy')-50)*.004;
        const resultSpot=100-spot-distance;
        const yards=touchback||fair?0:Math.round(clamp(3+rng()*11+(ability(receiver,'returnSkill')-52)*.32+(rng()<.018?28+rng()*58:0),0,100-resultSpot));
        const seconds=exhaust(8);
        push({kind:'punt',actor:punter.id,snapper:snapper.id,distance,returner:receiver.id,returnSide:def,yards,touchback,fair,seconds});
        change(touchback?20:resultSpot+yards);
        if(!touchback&&resultSpot+yards>=100){touchdown(off,receiver.id,'return');if(q>=5)break;}
        if(q>=5){otPossessions++;if(otPossessions>=2&&score[0]!==score[1])break;}
        continue;
      }
    }
    if(hurry&&clock<22&&timeouts[off]===0&&down<=2&&spot>=54&&rng()<p.clock*.005) {
      const seconds=exhaust(2);
      push({kind:'spike',actor:field(side,['QB'],rng)[0].id,seconds});
      down++;
      continue;
    }
    const oform=offenseName(p,spot,need,down,rng), dform=defenseName(d,need,down,rng);
    const passLean=clamp(p.pass+(down>=3?(need-4)*3+(p.thirdPass-50)*.42:0)+(hurry?p.comeback*.26:0)-
      (burning?p.lead*.25:0)-(red?(p.redRun-45)*.6:0),5,94);
    const passing=oform==='Empty'||rng()*100<passLean;
    const outer=rng()*100<p.outside, power=!passing&&(oform==='Power'||oform==='Goal line'||!outer&&need<=3);
    const option=!passing&&!power&&rng()<p.scramble*.0025;
    const draw=!passing&&!power&&!option&&rng()<.14;
    const shell=offenseWithBack(packages[oform],down===3&&passing?'ThirdRB':power?'PowerRB':'RB');
    const own=field(side,shell,rng), foe=field(opp,packages[dform],rng);
    const qb=own.find(c=>c.role==='QB'), blockers=keyed(own,line);
    const dl=foe.filter(c=>['DE','DT'].includes(keyRole(c.role))), backers=foe.filter(c=>keyRole(c.role)==='LB');
    const secondary=foe.filter(c=>defCodes(c.role));
    const blitzRate=(down>=3?(d.blitz+d.thirdBlitz)/2:d.blitz)+(red?d.redDefense*.10:0)+(d.aggression-50)*.20;
    const blitz=rng()*100<clamp(blitzRate,3,90);
    const man=rng()*100<d.man, coverage=man?'Man':'Zone';
    const stopper=pick(rng,[...backers,...dl,...secondary]);
    const leadProtect=final&&diff<0?d.protect:0;
    const prevent=leadProtect>0&&clock<=180&&rng()*100<(d.prevent+leadProtect)/2;
    const base={oform,dform,blitz,coverage,prevent,offense:own.map(c=>c.id),defense:foe.map(c=>c.id),defender:stopper.id,assist:pick(rng,backers).id};
    let event, turnover=false, who=qb.id, completeClock=true;
    const officials=blend(own,'discipline'), defenders=blend(foe,'discipline');
    if(rng()<clamp(.054+(55-(officials+defenders)/2)*.001,.03,.095)){
      const onOffense=rng()<.58, large=rng()<.22, yards=Math.min(onOffense?spot-1:99-spot,large?10:5);
      const seconds=exhaust(onOffense?0:3,own,foe);
      push({kind:'penalty',side:onOffense?off:def,possessing:off,actor:pick(rng,onOffense?own:foe).id,call:onOffense?(large?'Holding':'False start'):(large?'Illegal contact':'Offside'),yards,seconds});
      spot+=onOffense?-yards:yards;
      if(!onOffense&&yards>=need){down=1;need=Math.min(10,100-spot);}else need=clamp(need+(onOffense?yards:-yards),1,100-spot);
      continue;
    }
    if(passing) {
      const screen=rng()*100<p.screen;
      const depthRoll=rng()*Math.max(1,p.short+p.medium+p.deep);
      const depth=screen?'short':depthRoll<p.short?'short':depthRoll<p.short+p.medium?'medium':'deep';
      const fake=!screen&&rng()*100<p.action;
      const recognition=blend([...dl,...backers],'recognition','iq');
      const rushers=blitz?[...dl,...backers]:dl;
      const rusher=pick(rng,rushers), blockedBy=pick(rng,blockers);
      const rush=blend(rushers,'powerRush','finesseRush','acceleration')*.82+
        (ability(rusher,'powerRush')+ability(rusher,'finesseRush'))*.09;
      const protection=blend(blockers,'passBlock','technique')*.79+ability(blockedBy,'passBlock')*.21;
      const pressureChance=clamp(.27+(rush-protection)*.009+(blitz?.13:0)+(depth==='deep'?.092:0)-(screen?.10:0)-
        (fake?clamp((72-recognition)*.003,0,.115):0)-(ability(qb,'releaseSpeed')-55)*.004,.045,.78);
      const pressure=rng()<pressureChance, contact=rng()<.5;
      const passBase={...base,concept:screen?'Screen':fake?'Play action':depth,quarterback:qb.id,rusher:rusher.id,blockedBy:blockedBy.id,pressure,hit:pressure&&contact};
      const escape=pressure&&rng()<clamp(.08+(ability(qb,'onRun')-51)*.005+p.scramble*.0019-d.contain*.0014,.025,.45);
      if(escape) {
        const yards=Math.round(clamp((rng()+rng())*6-3+(ability(qb,'speed')-ability(stopper,'pursuit'))*.12,-2,30));
        event={...passBase,kind:'scramble',actor:qb.id,yards,afterContact:0,broken:0};
      } else if(pressure&&rng()<clamp(.27+(rush+ability(rusher,'acceleration')*.2-ability(qb,'pressure')-11)*.0045+(depth==='deep'?.06:0),.10,.57)) {
        const yards=-Math.round(2+rng()*8);
        const loose=rng()<clamp(.065+(ability(rusher,'hitPower')-ability(qb,'security'))*.0014,.02,.16);
        turnover=loose&&rng()<.49;
        event={...passBase,kind:'sack',actor:qb.id,defender:rusher.id,yards,fumble:loose,lost:turnover};
      } else {
        const receivers=own.filter(c=>!line.includes(c.role)&&c.role!=='QB');
        const routeKey=depth+'Route', accKey=depth+'Accuracy';
        const targets=screen?receivers.filter(r=>['RB','FB'].includes(keyRole(r.role))):receivers;
        const choices=(targets.length?targets:receivers).map((r,i)=>{
          const cover=secondary[i%secondary.length];
          const separation=(ability(r,routeKey)*.53+ability(r,depth==='deep'?'speed':'changeDirection')*.25+ability(r,'receiverRelease')*.22)-
            (ability(cover,man?'man':'zone')*.56+ability(cover,'speed')*.22+ability(cover,'recognition')*.22);
          const awareness=(ability(qb,'decision')+ability(qb,'iq'))*.0052;
          return {r,cover,separation,read:separation*awareness+ability(r,'catching')*p.targets*.004+rng()*43+(depth==='deep'&&r.role==='Deep'?9:0)};
        }).sort((a,b)=>b.read-a.read);
        const {r,cover,separation}=choices[0];
        const throwAway=pressure&&rng()<clamp(.10+(ability(qb,'decision')-55)*.004,.02,.28);
        const accurate=ability(qb,accKey)*.68+ability(qb,pressure?'pressure':'decision')*.23+ability(qb,'throwPower')*.09;
        const catchSkill=ability(r,separation<0?'traffic':'catching');
        const scheme=(d.runDefense-50)*.0025+(blitz?(pressure?-.025:.075):0)+(prevent?(depth==='deep'?-.13:.095):0)+(d.deepDefense-50)*(depth==='deep'?-.002:.0009)+(fake?clamp((65-recognition)*.0038,-.06,.16):0);
        const completion=clamp((screen?.68:depth==='short'?.60:depth==='medium'?.48:.29)+(accurate-55)*.0066+
          (catchSkill-55)*.0039+separation*.0041+scheme-(pressure?.15:0)-weather*.05,.04,.94);
        const interception=clamp(.014+(depth==='deep'?.021:0)+(pressure?.022:0)+(ability(cover,'interception')-48)*.0008-
          (ability(qb,'decision')-52)*.0006-separation*.0005+(d.aggression-50)*.0002,.002,.13);
        const roll=rng();
        who=r.id;turnover=!throwAway&&roll<interception;
        const caught=!throwAway&&!turnover&&roll<completion+interception;
        const yac=caught?Math.round(clamp(1+rng()*5+(ability(r,'elusiveness')+ability(r,'speed')-ability(cover,'tackle')-ability(cover,'pursuit'))*.08+(rng()<.038?8+rng()*12:0),0,65)):0;
        const air=screen?-2+rng()*4:depth==='short'?3+rng()*6:depth==='medium'?8+rng()*10:17+rng()*22;
        const yards=caught?Math.min(100-spot,Math.round(air+yac)):0;
        const loose=caught&&rng()<clamp(.011+(ability(cover,'hitPower')-ability(r,'security'))*.00045,.002,.06);
        const lost=loose&&rng()<.48;
        completeClock=caught;
        event={...passBase,kind:'pass',actor:qb.id,target:throwAway?null:r.id,defender:cover.id,yards,yac:Math.min(yac,Math.max(0,yards)),complete:caught,throwAway,interception:turnover,fumble:loose,lost,deflected:!caught&&!throwAway&&!turnover&&rng()<.32};
        turnover=turnover||lost;
      }
    } else {
      const rb=option?qb:own.find(c=>keyRole(c.role)==='RB')||qb;
      const edges=outer?keyed(own,['LT','RT','TE','BlockTE','FB']):keyed(own,['LG','C','RG','FB']);
      const block=blend(edges.length?edges:blockers,'runBlock','technique','strength')+blend(own.filter(c=>c.role==='FB'),'leadBlock')*.085;
      const defense=blend([...dl,...backers],'tackle','shed','strength','recognition');
      const read=blend([...backers,...dl],'recognition','iq');
      const runner=ability(rb,'vision')*.24+ability(rb,'acceleration')*.24+
        ability(rb,power?'trucking':'elusiveness')*.24+ability(rb,outer?'speed':'balance')*.16+
        ability(rb,outer?'changeDirection':'strength')*.12;
      const hit=ability(stopper,'tackle')*.64+ability(stopper,'hitPower')*.18+ability(stopper,'pursuit')*.18;
      const powerRating=blend([rb],'breakTackle',power?'trucking':'elusiveness','balance');
      const broken=rng()<clamp(.20+(powerRating-hit)*.008+(power?.045:0),.025,.72)?1:0;
      const afterContact=Math.round(clamp((broken?2.1:0)+rng()*1.6+(powerRating-hit)*.045,0,10));
      const alignment=(d.runDefense-50)*.028+(d.interior-50)*(outer?-.027:.033)+(dform==='Heavy'?1.04:dform==='Dime'?-1.05:0);
      const deception=draw?clamp((65-read)*.051+(blitz?1.9:0),-1.4,3.5):option?(57-read)*.035+(45-d.contain)*.045:0;
      const burst=rng()<clamp(.05+(runner-defense)*.002,.014,.20)?7+rng()*15:0;
      const yards=Math.min(100-spot,Math.round(clamp(1.8+(block-defense)*.073+(runner-hit)*.063+afterContact-
        alignment+deception+(rng()+rng()-1)*7.6+burst,-9,70)));
      const loose=rng()<clamp(.017+(ability(stopper,'hitPower')-ability(rb,'security'))*.00085+(d.aggression-50)*.00017,.002,.085);
      turnover=loose&&rng()<.47;
      who=rb.id;
      event={...base,kind:'run',concept:option?'QB keeper':draw?'Draw':power?'Power':outer?'Outside zone':'Inside zone',actor:rb.id,yards,broken,afterContact:Math.min(afterContact,Math.max(0,yards)),fumble:loose,lost:turnover};
    }
    const touchdownPlay=!turnover&&spot+event.yards>=100;
    if(touchdownPlay)event.touchdown=true;
    if(down===3)event.third=touchdownPlay||!turnover&&event.yards>=need;
    if(red)event.red=true;
    let seconds=completeClock?spent():Math.round(4+rng()*4);
    if(late&&completeClock&&!touchdownPlay&&clock>8){
      const caller=diff<0?off:diff>0?def:null;
      if(caller!==null&&timeouts[caller]>0&&(caller===def||rng()<p.clock*.012)) {
        timeouts[caller]--;seconds=Math.min(7,seconds);
        event.timeout=caller;
      }
    }
    seconds=exhaust(seconds,own,foe);
    recordWork(side,own,passing?'pass':'run',who,p.tempo);
    recordWork(opp,foe,passing?'pass':'run',event.defender,p.tempo);
    if(event.interception||event.lost){
      const returnYards=Math.round(clamp(rng()*18+(ability(stopper,'speed')-52)*.16+(rng()<.025?30+rng()*40:0),0,99));
      event.returnYards=returnYards;
      event.recovery=event.interception?event.defender:stopper.id;
    }
    push({...event,seconds});
    spot+=event.yards;
    if(touchdownPlay){
      touchdown(off,who,event.kind);
      if(q>=5)break;
      continue;
    }
    if(turnover){
      if(q>=5){otPossessions++;if(otPossessions>=2&&score[0]!==score[1])break;}
      const returned=100-spot+event.returnYards;
      if(returned>=100){touchdown(def,event.recovery,'defense');if(q>=5)break;}
      else change(returned);
    } else if(spot<=0){
      push({kind:'safety',side:def,actor:event.defender,points:2});
      if(q>=5)break;
      freeKick(off);
    } else if(event.yards>=need){
      down=1;need=Math.min(10,100-spot);
    } else if(++down===5){
      if(q>=5){otPossessions++;if(otPossessions>=2&&score[0]!==score[1])break;}
      push({kind:'downs'});
      change(100-spot);
    } else need=clamp(need-event.yards,1,100-spot);
  }
  if(score[0]===score[1]){
    // If timed overtime stays tied, each side alternates two-point tries until a pair separates.
    q=Math.max(q,5);clock=0;
    for(let round=0;round<5&&score[0]===score[1];round++){
      const attempts=teams.map((_,i)=>{
        const runner=field(sides[i],['PowerRB'],rng)[0], stopper=field(sides[1-i],['LB1'],rng)[0];
        return {runner,good:rng()<clamp(.5+(ability(runner,'trucking')-ability(stopper,'tackle'))*.012,.15,.85)};
      });
      attempts.forEach(({runner,good},i)=>push({kind:'overtime try',side:i,actor:runner.id,made:good,points:good?2:0}));
    }
    if(score[0]===score[1]){
      q++;clock=600;
      const winner=rng()<.5?0:1;
      const [k,ls]=field(sides[winner],placekickRoles,rng);
      push({kind:'field goal',side:winner,actor:k.id,snapper:ls.id,distance:20,made:true,points:3});
    }
  }
  const summary=summarize(log);
  const participation=sides.map(s=>Object.fromEntries([...s.energy].map(([id,energy])=>[id,{energy:Math.round(energy),snaps:s.snaps.get(id)||0}])));
  return {version:home.protectStarters||away.protectStarters?ENGINE_VERSION:'rtl-engine-1',seed,teams:teams.map(({id,name,abbreviation,city,colors,logo})=>({id,name,abbreviation,city,colors,logo})),score,
    winner:score[0]>score[1]?0:1,participation,...summary,...(compact?{}:{events:log})};
}
const counters = 'snaps passAttempts completions passYards passTD interceptionsThrown sacksTaken rushAttempts rushYards rushTD targets receptions receiveYards receiveTD yac contact broken fumbles lost blocks pressuresAllowed tackles assists tfl sacks pressures hits interceptions passesDefended coverageTargets completionsAllowed coverageYards forcedFumbles recoveries defenseTD fgAttempts fieldGoals longestFG extraPoints puntCount puntYards kickReturns puntReturns returnYards returnTD'.split(' ');
export function summarize(events) {
  const team=Array.from({length:2},()=>({points:0,pass:0,run:0,yards:0,passYards:0,rushYards:0,completion:0,turnovers:0,sacks:0,poss:0,penalties:0,penaltyYards:0,third:0,thirdMade:0,redTrips:0,redTD:0,blitz:0,defensivePlays:0,formations:{},shells:{},coverage:{}}));
  const players={}, quarters=[[],[]], drives=new Map(), scoring=[];
  const acc=(id,key,amount=1)=>{
    if(!id)return;
    const p=players[id] ||= {};
    p[key]=(p[key]||0)+amount;
  };
  for(const e of events){
    const s=team[e.side], other=team[1-e.side], possess=e.possessing??e.side;
    team[possess].poss+=e.seconds||0;
    if(e.points){
      quarters[e.side][e.q-1]=(quarters[e.side][e.q-1]||0)+e.points;
      s.points+=e.points;
      scoring.push(e);
    }
    if(!['kickoff','onside'].includes(e.kind)){
      const drive=drives.get(e.drive)||{id:e.drive,side:possess,start:e.spot,quarter:e.q,plays:0,yards:0,seconds:0,outcome:''};
      drive.seconds+=e.seconds||0;
      if(e.offense){drive.plays++;drive.yards+=e.yards||0;}
      if(e.red)drive.red=true;
      if(e.touchdown){drive.outcome='Touchdown';if(e.spot>=80)drive.red=true;}
      if(e.interception||e.lost)drive.outcome=e.interception?'Interception':'Fumble';
      if(e.kind==='downs'||e.kind==='punt'||e.kind==='field goal'||e.kind==='safety')drive.outcome=e.kind==='field goal'?(e.made?'Field goal':'Missed field goal'):e.kind[0].toUpperCase()+e.kind.slice(1);
      drives.set(e.drive,drive);
    }
    if(e.offense){
      [...e.offense,...e.defense].forEach(id=>acc(id,'snaps'));
      s.formations[e.oform]=(s.formations[e.oform]||0)+1;
      other.shells[e.dform]=(other.shells[e.dform]||0)+1;
      other.coverage[e.coverage]=(other.coverage[e.coverage]||0)+1;
      other.blitz+=Number(e.blitz);other.defensivePlays++;
      if(e.third!==undefined){s.third++;s.thirdMade+=Number(e.third);}
    }
    if(e.kind==='pass'||e.kind==='spike'){
      s.pass++;acc(e.actor,'passAttempts');
      if(e.target){acc(e.target,'targets');acc(e.defender,'coverageTargets');}
      if(e.complete){
        s.completion++;s.passYards+=e.yards;s.yards+=e.yards;
        acc(e.actor,'completions');acc(e.actor,'passYards',e.yards);acc(e.target,'receptions');acc(e.target,'receiveYards',e.yards);acc(e.target,'yac',e.yac);
        acc(e.defender,'completionsAllowed');acc(e.defender,'coverageYards',e.yards);acc(e.defender,'tackles');
        if(e.touchdown){acc(e.actor,'passTD');acc(e.target,'receiveTD');}
      }
      if(e.deflected)acc(e.defender,'passesDefended');
      if(e.interception){acc(e.actor,'interceptionsThrown');acc(e.defender,'interceptions');}
    }
    if(['run','scramble','kneel'].includes(e.kind)){
      s.run++;s.rushYards+=e.yards;s.yards+=e.yards;
      acc(e.actor,'rushAttempts');acc(e.actor,'rushYards',e.yards);acc(e.actor,'contact',e.afterContact||0);acc(e.actor,'broken',e.broken||0);
      if(e.kind!=='kneel'){acc(e.defender,'tackles');acc(e.assist,'assists');if(e.yards<0)acc(e.defender,'tfl');}
      if(e.touchdown)acc(e.actor,'rushTD');
    }
    if(e.kind==='sack'){
      s.yards+=e.yards;other.sacks++;acc(e.actor,'sacksTaken');acc(e.defender,'sacks');acc(e.defender,'tfl');acc(e.defender,'tackles');
    }
    if(e.pressure){acc(e.rusher,'pressures');acc(e.blockedBy,'pressuresAllowed');}
    else if(e.blockedBy)acc(e.blockedBy,'blocks');
    if(e.hit)acc(e.rusher,'hits');
    if(e.fumble){const carrier=e.complete?e.target:e.actor;acc(carrier,'fumbles');acc(e.defender,'forcedFumbles');if(e.lost){acc(carrier,'lost');acc(e.recovery,'recoveries');}}
    if(e.interception||e.lost)s.turnovers++;
    if(e.kind==='penalty'){s.penalties++;s.penaltyYards+=e.yards;}
    if(e.kind==='field goal'){
      acc(e.actor,'fgAttempts');
      if(e.made){acc(e.actor,'fieldGoals');const p=players[e.actor];p.longestFG=Math.max(p.longestFG||0,e.distance);}
    }
    if(e.kind==='extra-point'&&e.made)acc(e.actor,'extraPoints');
    if(e.kind==='punt'){acc(e.actor,'puntCount');acc(e.actor,'puntYards',e.distance);}
    if((e.kind==='kickoff'||e.kind==='punt')&&!e.touchback&&!e.fair){acc(e.returner,e.kind==='punt'?'puntReturns':'kickReturns');acc(e.returner,'returnYards',e.yards);}
    if(e.kind==='touchdown'&&e.source==='defense')acc(e.actor,'defenseTD');
    if(e.kind==='touchdown'&&e.source==='return')acc(e.actor,'returnTD');
  }
  const allDrives=[...drives.values()];
  for(const d of allDrives)if(d.red){team[d.side].redTrips++;if(d.outcome==='Touchdown')team[d.side].redTD++;}
  return {team,quarters:quarters.map(row=>Array.from({length:Math.max(4,...quarters.map(x=>x.length))},(_,i)=>row[i]||0)),players,drives:allDrives,scoring};
}
export {counters};
