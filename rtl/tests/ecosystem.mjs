import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {identity,packCards,packSize,random,values,copyRating} from '../catalog.mjs';
import {unitRatings} from '../engine.mjs';
import {centralTime,dayOffset,leagues,weekSlots} from '../league.mjs';
import {MemoryRepository} from '../repository.mjs';
import {LeagueService} from '../service.mjs';
const weeks=Number(process.argv[2]||52);
const marketModel=process.argv.includes('--market');
const repo=new MemoryRepository(),clock={now:centralTime('2026-11-29',13)};
const api=new LeagueService(repo,{salt:'accelerated-ecosystem-eval-v1-immutable',now:()=>clock.now});
const profile={name:'Test Franchise',city:'Stroud',abbreviation:'STF',logo:3,colors:['#254a60','#d7f878']};
const humans=['builder','optimizer','collector','newcomer'];
const size=humans.length;
for(let i=0;i<size;i++)await api.manage(humans[i],'create',{...profile,name:profile.name+' '+i},'found');
const samples=[], moves={promotions:0,relegations:0}, cards=[0,0,0,0,0,0];
const packSamples=Array.from({length:5},()=>[0,0,0,0,0,0]);
for(let i=0;i<100000;i++)for(let tier=0;tier<5;tier++)for(const p of packCards('synthetic:'+i+':'+tier,tier,(i%16)+1))packSamples[tier][identity(p).tier]++;
const started=performance.now();
let week='2026-11-30',officialGames=0,marketSales=0,price=0,npcTraining=0,npcRecruits=0;
const originalTransact=repo.transaction.bind(repo);
repo.transaction=fn=>originalTransact(tx=>fn({
  ...tx,set:(path,value)=>{
    tx.set(path,value);
  }
}));
async function improve(id,index,week){
  const team=await api.team(id),pack=await repo.get('packs/'+week+'_'+id);
  const board=await api.draft(id);
  for(const pick of board?.picks.filter(p=>p.club===id)||[])cards[identity(pick.player).tier]++;
  if(pack){
    for(const p of pack.cards)cards[identity(p).tier]++;
    await api.manage(id,'reveal',{id:pack.id,all:true},week+'-reveal-'+id);
  }
  if(marketModel&&index===1){
    for(let paid=0;paid<2;paid++)await api.exhibition(id,{mode:'paid',nonce:week+'-paid-'+paid});
    for(let round=0;round<2;round++){
      const live=await api.team(id);
      const all=(await api.markets({sort:'rating'})).rows;
      const ranked=all.map(l=>{
        const same=live.active.filter(p=>identity(p.player).position===l.position&&!p.training);
        const weakest=same.sort((a,b)=>copyRating(a)-copyRating(b))[0];
        const gain=weakest?l.rating-copyRating(weakest):0;
        return {l,weakest,gain,value:gain/Math.max(300,l.price)};
      }).filter(({l,gain})=>gain>=6&&l.seller!==id&&l.price<Math.max(0,live.balance-250)&&!live.active.some(p=>p.player===l.player));
      ranked.sort((a,b)=>b.value-a.value);
      const next=ranked[0];
      if(!next)break;
      await api.manage(id,'buy',{id:next.l.id},week+'-humanbuy-'+round);
      await api.manage(id,'activate',{id:next.l.copy,swap:next.weakest.id},week+'-humanactivate-'+round);
    }
  }
  const visitors=(await api.roster(id)).rows;
  const available=visitors.filter(c=>!c.listing&&!c.training);
  for(const player of available.sort((a,b)=>copyRating(b)-copyRating(a)).slice(0,15)){
    const t=await api.team(id);
    const natural=identity(player.player).position,played=t.active.some(c=>c.player===player.player);
    const worst=t.active.filter(c=>identity(c.player).position===natural&&!c.training).sort((a,b)=>copyRating(a)-copyRating(b))[0];
    if(worst&&!played&&copyRating(worst)+1<copyRating(player)){
      await api.manage(id,'activate',{id:player.id,swap:worst.id},week+'-swap-'+player.id);
    }else if(index<2&&!player.founding&&identity(player.player).tier<2){
      await api.manage(id,'sell',{id:player.id,confirm:true},week+'-sale-'+player.id);
    }
  }
  const t=await api.team(id);
  const randomPicker=random(id+week);
  for(let n=0;n<(index===2?0:2);n++){
    const copy=t.active[Math.floor(randomPicker()*t.active.length)];
    if(copy.training)continue;
    try{await api.manage(id,'train',{id:copy.id,attribute:'stamina'},week+'-train-'+n);}catch{}
  }
  await api.manage(id,'depth',{auto:'scheme'},week+'-depth-'+id);
}
for(let w=0;w<weeks;w++){
  clock.now=centralTime(week,1);
  await api.tick();
  clock.now=weekSlots(week)[6]+60000;
  await api.tick();
  const season=await repo.get('control/season');
  assert(season.complete);
  const teams=await api.allTeams();
  for(let level=1;level<5;level++)assert.equal(teams.filter(t=>t.level===level).length,16);
  const out=await repo.query('outcomes',[['week','==',week]],[],10000);
  for(const row of out){if(row.next>row.level)moves.promotions++;if(row.next<row.level)moves.relegations++;}
  const finals=await repo.query('fixtures',[['season','==',week],['status','==','final']],[],10000);
  assert(finals.length>=211);
  officialGames+=finals.length;
  const transfers=await repo.query('transfers',[['at','>=',weekSlots(week)[0]],['at','<=',clock.now]],[],10000);
  for(const row of transfers){marketSales++;price+=row.price;}
  npcTraining+=(await repo.query('ledger',[['at','==',weekSlots(week)[6]],['kind','==','NPC training']],[],10000)).length;
  npcRecruits+=(await repo.query('ledger',[['at','==',weekSlots(week)[6]],['kind','==','NPC recruiting']],[],10000)).length;
  clock.now=weekSlots(week)[6]+5*3600000;
  await api.advanceDrafts(clock.now);
  for(let i=0;i<size;i++)await improve(humans[i],i,week);
  const npc=teams.filter(t=>t.npc),hs=npc.filter(t=>t.level===0);
  const beginner=hs.filter(t=>t.ratings.overall<=58).length;
  const rosterRatings=npc.map(t=>t.ratings.overall).sort((a,b)=>a-b);
  const mean=l=>+(l.reduce((n,x)=>n+x,0)/Math.max(1,l.length)).toFixed(2);
  const seasonStats={week:w+1,npc:npc.length,beginner,hsAverage:mean(hs.map(t=>t.ratings.overall)),npcAverage:mean(rosterRatings),
    npcP10:rosterRatings[Math.floor(rosterRatings.length*.1)],npcP90:rosterRatings[Math.floor(rosterRatings.length*.9)],
    levels:leagues.map((_,i)=>mean(npc.filter(t=>t.level===i).map(t=>t.ratings.overall))),currency:npc.reduce((n,t)=>n+t.balance,0),
    available:npc.reduce((n,t)=>n+t.active.filter(p=>!p.training).length,0)/(npc.length*53),
    humans:await Promise.all(humans.map(async id=>{const t=await api.team(id);return {id,overall:t.ratings.overall,level:t.level,balance:t.balance,wins:t.record?.wins||0,losses:t.record?.losses||0};}))};
  samples.push(seasonStats);
  assert(beginner>=1);
  assert(npc.every(t=>t.balance>=0&&t.active.length===53&&new Set(t.active.map(c=>c.player)).size===53));
  // Expire reports and player-event history after verification to keep the in-memory stress run bounded.
  for(const [key,doc] of repo.values){
    if(key.startsWith('reports/')||key.startsWith('eventChunks/')||key.startsWith('snapshots/'))repo.values.delete(key);
    if(key.startsWith('fixtures/')&&doc.season!==week)repo.values.delete(key);
    if(key.startsWith('ledger/')&&doc.at<weekSlots(week)[0])repo.values.delete(key);
    if(key.startsWith('transfers/')&&doc.at<weekSlots(week)[0])repo.values.delete(key);
    if(key.startsWith('listings/')&&doc.status!=='open'&&doc.closed<weekSlots(week)[0])repo.values.delete(key);
    if(key.startsWith('teamStats/')&&doc.period!==week)repo.values.delete(key);
    if(key.startsWith('stats/')&&doc.period!=='career'&&doc.period!==week)repo.values.delete(key);
  }
  if(w%4===3||w===0)process.stderr.write('Season '+(w+1)+' complete\n');
  week=dayOffset(week,7);
}
assert.equal(moves.promotions,moves.relegations);
assert(marketSales>0);
assert(npcTraining>0);
assert(samples.at(-1).hsAverage<=62);
console.log(JSON.stringify({weeks,officialGames,marketSales,averageMarketPrice:+(price/Math.max(1,marketSales)).toFixed(2),npcTraining,npcRecruits,packSamples,humanPackCards:cards,moves,durationSeconds:Math.round((performance.now()-started)/1000),samples},null,2));
