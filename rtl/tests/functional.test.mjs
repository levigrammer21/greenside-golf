import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {amounts,attributes,catalogSize,copyRating,identity,initialRoster,overall,packOdds,packSize} from '../catalog.mjs';
import {available, depthUnits, gameInput, packages, recommended, roles, simulateGame, starterConflict, summarize} from '../engine.mjs';
import {centralDay,centralTime,dayOffset,weekKey,weekSlots,npcTeam,regularSchedule,standings} from '../league.mjs';
import {MemoryRepository} from '../repository.mjs';
import {LeagueService} from '../service.mjs';
import {gameStakes,gameTimeline,roleFits} from '../gameday.mjs';
const clock=()=>({value:centralTime('2026-11-29',13)});
const salt='road-to-the-league-local-test-salt';
const profile=(name='Coyotes')=>({name,city:'Stroud',colors:['#254a60','#d7f878'],abbreviation:'STC',logo:5});
async function setup(ids=['one'],seedNpcs=0){
  const repo=new MemoryRepository(), time=clock(), api=new LeagueService(repo,{salt,now:()=>time.value});
  for(const id of ids) await api.manage(id,'create',profile('Club '+id),id+'-create');
  for(let i=0;i<seedNpcs;i++){
    const team=npcTeam(0,i,time.value);
    await repo.transaction(async tx=>tx.set('franchises/'+team.id,team));
  }
  return {repo,time,api};
}
async function addCopy(repo,owner,id,player,rest={}){
  const copy={id,player,owner,active:false,skills:{},trained:0,training:null,acquiredAt:0,source:'Validation',...rest};
  await repo.transaction(async tx=>tx.set('players/'+id,copy));
  return copy;
}

test('Catalog contains 25,000 permanent unique identities with complete valid ratings',()=>{
  const sha=createHash('sha256'), names=new Set(), totals=[0,0,0,0,0,0];
  let stars=0, specialists=0;
  for(let i=0;i<catalogSize;i++){
    const p=identity(i);
    assert(!names.has(p.name));names.add(p.name);totals[p.tier]++;
    assert(p.inches>=66&&p.inches<=82&&p.pounds>=165&&p.pounds<=340);
    assert.equal(p.overall,overall(p.stats,p.position));
    assert.equal(Object.keys(p.stats).length,attributes.length);
    assert(Object.values(p.stats).every(n=>Number.isInteger(n)&&n>=1&&n<=99));
    if(p.tier===0&&Math.max(...Object.values(p.stats))>=75) specialists++;
    if(p.signature) stars++;
    sha.update(JSON.stringify(p));
  }
  assert.equal(catalogSize,25000);assert.equal(names.size,catalogSize);assert.deepEqual(totals,amounts);
  assert.equal(stars,8);assert(specialists>160);
  assert.equal(identity(24992).stats.trucking,99);
  assert.equal(identity(24993).overall,96);
  assert.equal(identity(24994).stats.iq,99);
  assert.equal(identity(24995).stats.catching,99);
  assert.equal(identity(24996).stats.onRun,97);
  assert.equal(identity(24997).stats.interception,99);
  assert.equal(identity(24998).stats.runBlock,99);
  assert.equal(identity(24999).stats.iq,55);
  assert.equal(sha.digest('hex'),'b3a67201a0f7a2d2c874740a3e054ef80aebd8eb17b39098dd295e0ae721eacc');
  for(const pack of packOdds) assert.equal(pack.reduce((a,b)=>a+b),100000);
  assert.deepEqual([1,2,3,5,9,15].map(packSize),[8,7,6,5,4,3]);
});
test('Founding roster is balanced, unique, repeatable and limited to 53 active common players',async()=>{
  const {api}=await setup();
  const v=await api.overview('one');
  assert.equal(v.team.active.length,53);
  assert.equal(new Set(v.team.active.map(c=>c.player)).size,53);
  assert(v.team.active.every(c=>identity(c.player).tier===0));
  assert.equal(v.reserve.length,0);
  assert(v.team.ratings.overall>=53&&v.team.ratings.overall<=57);
  assert.deepEqual(await api.manage('one','create',profile(),'one-create'),{id:'one'});
  await assert.rejects(api.manage('one','create',profile(),'repeat'),/already/);
});
test('The game-week briefing reports actual tendencies, stakes, and starters in training at kickoff',async()=>{
  const {api,repo,time}=await setup(['one','two']);
  const kickoff=time.value+3600000, team=await api.team('one'), other=await api.team('two');
  const id='test-quarterfinal', week='2026-11-30', starter=team.active.find(c=>c.id===team.depth.QB[0]);
  starter.training={end:kickoff+60000};
  const ready=team.active.find(c=>c.id===team.depth.WR1[0]);
  ready.training={end:kickoff};
  await repo.transaction(async tx=>{
    tx.set('franchises/one',team);
    tx.set('franchises/two',{...other,recentTendencies:[{pass:32,run:8,blitz:16,defensivePlays:40}]});
    tx.set('fixtures/'+id,{id,home:'one',away:'two',participants:['one','two'],bracket:'title',round:4,level:0,season:week,status:'scheduled',scheduled:kickoff});
    tx.set('rivalries/one_two',{games:4,wins:1,losses:3,lastGame:'past-game',lastPlayoffLoss:{id:'past-game',week:'2026-11-23'}});
  });
  const {gameWeek}=await api.overview('one');
  assert.match(gameWeek.stakes,/promotion/);
  assert.equal(gameWeek.games,1);
  assert.equal(gameWeek.notes.length,2);
  assert.match(gameWeek.notes[0].evidence,/32 passes in 40/);
  assert.match(gameWeek.notes[1].evidence,/16 blitzes in 40/);
  assert.equal(gameWeek.rivalry.losses,3);
  assert.deepEqual(gameWeek.absences.map(a=>a.end),[kickoff+60000]);
  assert(gameWeek.absences[0].roles.includes('QB'));
  assert.match(gameStakes({bracket:'regular',round:2},{seed:10,wins:0},{wins:2}),/2 wins behind No. 8/);
});
test('Replay counts recorded scores in order, including overtime, and uses actual plays as turning points',async()=>{
  const {api}=await setup(['home','away']);
  const home=gameInput(await api.team('home'),0),away=gameInput(await api.team('away'),0);
  for(let i=0;i<15;i++){
    const g=simulateGame(home,away,'replay-case-'+i), timeline=gameTimeline(g.events);
    assert.deepEqual(timeline.frames.flatMap(frame=>frame.events),g.events);
    assert.deepEqual(timeline.score,g.score);
    assert.deepEqual(timeline.frames.at(-1).score,g.score);
    assert.deepEqual(timeline.frames[0].score,[0,0]);
    assert(timeline.turns.every(moment=>g.events.includes(moment.event)));
  }
  const sequence=[
    {drive:12,q:4,clock:1,kind:'field goal',side:1,points:3},
    {drive:13,q:5,clock:23,kind:'field goal',side:0,points:3},
    {drive:14,q:5,clock:17,kind:'touchdown',side:1,points:6}
  ];
  const overtime=gameTimeline(sequence);
  assert.deepEqual(overtime.frames.map(f=>f.score),[[0,3],[3,3],[3,9]]);
  assert.equal(overtime.turns.at(-1).label,'Go-ahead score');
});
test('Recruiting priorities, targeted roster swaps and club-only number honors persist',async()=>{
  const {api,repo,time}=await setup();
  await api.manage('one','recruitingNeeds',{roles:['ThirdRB','Nickel']});
  const team=await api.team('one'), rb=team.active.find(c=>c.id===team.depth.RB[0]);
  const copy=await addCopy(repo,'one','new-back',24992,{acquiredAt:time.value});
  assert.equal(roleFits(copy,team,team.recruitingNeeds)[0].role,'ThirdRB');
  assert.equal(roleFits(copy,team).find(fit=>fit.role==='RB').starter.id,rb.id);
  await assert.rejects(api.manage('one','recruitingNeeds',{roles:['QB','QB']}),/different recruiting roles/);
  await api.manage('one','activate',{id:copy.id,swap:rb.id,role:'RB'});
  await api.manage('one','assignRole',{id:copy.id,role:'ThirdRB'});
  await assert.rejects(api.manage('one','assignRole',{id:copy.id,role:'QB'}),/can share the field/);
  assert.equal((await api.overview('one')).team.depth.ThirdRB[0],copy.id);
  assert.equal((await api.overview('one')).team.active.length,53);
  await assert.rejects(api.manage('one','retireNumber',{id:copy.id,number:22}),/14 days/);
  time.value+=15*86400000;
  await assert.rejects(api.manage('one','retireNumber',{id:copy.id,number:22}),/200 official snaps/);
  await repo.transaction(async tx=>{
    tx.set('leaderBoards/one_all-time_0_2026',{id:'one_all-time_0_2026',period:'all-time',owner:'one',level:0,players:{[copy.id]:{player:copy.player,stats:{snaps:240}}}});
  });
  await api.manage('one','retireNumber',{id:copy.id,number:22});
  await assert.rejects(api.manage('one','retireNumber',{id:copy.id,number:23}),/already honored/);
  assert.deepEqual((await api.overview('one')).team.retiredNumbers,[{number:22,player:24992,at:time.value}]);
});
test('Automatic depth charts fill complete formations with distinct players while reusing compatible specialists',()=>{
  assert.deepEqual(Object.values(depthUnits).flat().sort(),Object.keys(roles).sort());
  const roster=initialRoster('one','one');
  const identical=roster.map(copy=>({...copy,stats:identity(roster[0].player).stats}));
  const formations=Object.values(packages).flatMap(formation=>formation.includes('RB')?
    ['RB','ThirdRB','PowerRB'].map(back=>formation.map(role=>role==='RB'?back:role)):[formation]);
  formations.push(['K','LS'],['P','LS']);
  for(const scheme of [true,false])for(const players of [identical,identical.slice(0,6)]){
    const chart=recommended(players,scheme);
    assert.equal(chart.RB[0],chart.ThirdRB[0]);
    assert.equal(chart.KR[0],chart.PR[0]);
    for(const formation of formations){
      const starters=formation.map(role=>chart[role][0]).filter(Boolean);
      if(players.length===53)assert.equal(starters.length,formation.length);
      assert.equal(new Set(starters).size,starters.length);
    }
  }
});
test('Role conflicts match the personnel that can share a snap',()=>{
  for(const [a,b] of [['RB','ThirdRB'],['RB','PowerRB'],['RB','GoalRB'],['LE','Edge'],['DT2','Interior'],['RunDL','Edge'],['KR','PR'],['K','P'],['WR1','CB1']]){
    assert.equal(starterConflict({[a]:'one'},b,'one'),undefined);
    assert.equal(starterConflict({[b]:'one'},a,'one'),undefined);
  }
  for(const [a,b] of [['QB','ThirdRB'],['RB','FB'],['TE','BlockTE'],['Slot','Deep'],['Nickel','Dime'],['Edge','Interior'],['Edge','RE'],['DT1','RunDL'],['K','LS'],['P','LS']]){
    assert.equal(starterConflict({[a]:'one'},b,'one'),a);
    assert.equal(starterConflict({[b]:'one'},a,'one'),b);
  }
});
test('Saved charts repair on-field conflicts and preserve role reuse in both lineups',async()=>{
  const {api,repo,time}=await setup();
  const team=await api.team('one');
  const [versatile,backup,preferred,lineman,back]=team.active.map(c=>c.id);
  const old={QB:[versatile],RB:[back],ThirdRB:[back],PowerRB:[back],GoalRB:[back],CB1:[preferred],Nickel:[versatile],
    Dime:[versatile,preferred,backup],RunDL:[lineman],Edge:[lineman],Interior:[lineman],KR:[back],PR:[back]};
  await repo.transaction(async tx=>tx.set('franchises/one',{...team,depth:old,exhibitionDepth:old}));
  const restored=(await api.overview('one')).team;
  for(const [exhibition,chart] of [[false,restored.depth],[true,restored.exhibitionDepth]]){
    assert.equal(chart.QB[0],versatile);
    assert.equal(chart.Nickel[0],versatile);
    assert.equal(chart.Dime[0],backup);
    assert.equal(chart.RunDL[0],lineman);
    assert.equal(chart.Edge[0],lineman);
    assert.notEqual(chart.Interior[0],lineman);
    assert.equal(chart.RB[0],back);
    assert.equal(chart.ThirdRB[0],back);
    assert.equal(chart.PowerRB[0],back);
    assert.equal(chart.GoalRB[0],back);
    assert.deepEqual(gameInput(await api.team('one'),time.value,exhibition).depth,chart);
    await assert.rejects(api.manage('one','depth',{exhibition,depth:old}),/can share the field/);
    await api.manage('one','depth',{exhibition,depth:{...chart,Nickel:[null,backup],Dime:[versatile]}});
    const saved=await api.team('one');
    const depth=exhibition?saved.exhibitionDepth:saved.depth;
    assert.deepEqual(depth.Nickel,[null,backup]);
    assert.equal(depth.QB[0],depth.Dime[0]);
    assert.equal(depth.RB[0],depth.ThirdRB[0]);
    assert.equal(depth.KR[0],depth.PR[0]);
  }
});
test('Duplicate copies require explicit swap, capacity is validated and emergency lineups finish games',async()=>{
  const {api,repo,time}=await setup(['alpha','beta']);
  const a=await api.team('alpha'), first=a.active[0];
  await addCopy(repo,'alpha','duplicate',first.player,{skills:{shortAccuracy:99},trained:15});
  await addCopy(repo,'alpha','different',24993);
  await assert.rejects(api.manage('alpha','activate',{id:'duplicate'},'duplicate-error'),/Swap out/);
  await assert.rejects(api.manage('alpha','activate',{id:'different'},'cap'),/full/);
  await api.manage('alpha','activate',{id:'duplicate',swap:first.id},'swap-test');
  assert.equal((await api.team('alpha')).active.find(c=>c.player===first.player).id,'duplicate');
  assert.notEqual(copyRating({...first,skills:{shortAccuracy:99}},'QB'),copyRating(first,'QB'));
  const aInput=gameInput({...(await api.team('alpha')),active:[]},time.value);
  const bInput=gameInput(await api.team('beta'),time.value);
  const g=simulateGame(aInput,bInput,'emergency');
  assert(g.events.some(e=>e.offense?.some(c=>c.includes('emergency'))));
  assert.deepEqual(g.team,summarize(g.events).team);
});
test('Training makes players unavailable until the clock elapses and applies one point once',async()=>{
  const {api,repo,time}=await setup();
  const first=(await api.team('one')).active[0];
  await api.manage('one','train',{id:first.id,attribute:'snapping'},'train');
  const training=(await api.team('one')).active[0].training;
  assert.equal(available((await api.team('one')).active[0],time.value),false);
  await api.finishDueTraining(training.end-1);
  assert.equal((await api.team('one')).active[0].trained,0);
  time.value=training.end;
  await Promise.all([api.finishDueTraining(time.value),api.finishDueTraining(time.value)]);
  const result=(await api.team('one')).active[0];
  assert.equal(result.training,null);assert.equal(result.trained,1);
  assert.equal(result.skills.snapping,identity(first.player).stats.snapping+1);
  assert.equal((await repo.query('trainingHistory')).length,1);
  assert.equal((await api.profile('one',first.id)).training.length,1);
});
test('Market transfers the exact copy atomically, rejects a simultaneous buyer and expires listings',async()=>{
  const {api,repo,time}=await setup(['seller','buyer','rival']);
  const item=await addCopy(repo,'seller','item-1',24992,{skills:{speed:91},trained:4});
  await api.manage('seller','list',{id:item.id,price:200},'listing');
  const id='seller_listing';
  const [a,b]=await Promise.allSettled([
    api.manage('buyer','buy',{id,price:1},'buy-1'),
    api.manage('rival','buy',{id,price:1},'buy-2')
  ]);
  assert.equal([a,b].filter(r=>r.status==='fulfilled').length,1);
  const next=await repo.get('players/'+item.id);
  assert.deepEqual(next.skills,{speed:91});
  assert.equal((await api.team('seller')).balance,1190);
  assert.equal((await api.team(next.owner)).balance,800);
  assert.equal((await api.profile(next.owner,item.id)).history.length,1);
  const second=await addCopy(repo,'seller','item-2',24996);
  await api.manage('seller','list',{id:second.id,price:99000},'expiry');
  const row=await repo.get('listings/seller_expiry');
  await assert.rejects(api.manage('buyer','buy',{id:row.id},'no-funds'),/insufficient/);
  await api.expire(row,row.expires);
  assert.equal((await repo.get('listings/'+row.id)).status,'expired');
  assert.equal((await repo.get('players/'+second.id)).owner,'seller');
  await assert.rejects(api.manage('seller','sell',{id:second.id},'sell'),/Confirm/);
  await api.manage('seller','sell',{id:second.id,confirm:true},'confirm-sale');
  assert.equal(await repo.get('players/'+second.id),null);
});
test('Pack receipts, partially revealed packs and claimed copies are durable and idempotent',async()=>{
  const {api,repo}=await setup();
  const p={id:'first_pack',owner:'one',season:'2026-11-30',level:0,place:13,size:3,cards:[24993,24993,11],revealed:[],claimed:false};
  await repo.transaction(async tx=>tx.set('packs/'+p.id,p));
  assert(!Object.hasOwn((await api.overview('one')).packs.find(pack=>pack.id===p.id),'cards'));
  let reveal=await api.manage('one','reveal',{id:p.id,index:0},'card-0');
  assert.equal(reveal.revealed.length,1);
  reveal=await api.manage('one','reveal',{id:p.id,all:true},'all');
  assert(reveal.claimed);
  assert(reveal.revealed[1].duplicate);
  await api.manage('one','reveal',{id:p.id,all:true},'all-again');
  assert.equal((await api.roster('one')).rows.length,3);
});
test('New and existing franchises receive one durable welcome pack with five distinct positions',async()=>{
  const {api,repo}=await setup(['new','legacy']);
  await repo.transaction(async tx=>{
    const legacy=await tx.get('franchises/legacy');
    delete legacy.welcomePackId;
    tx.set('franchises/legacy',legacy);
    tx.delete('packs/legacy_welcome');
  });
  for(const id of ['new','legacy']){
    const views=await Promise.all([api.overview(id),api.overview(id)]);
    assert.equal(views[0].team.active.length,53);
    assert.equal(views[0].reserve.length,0);
    assert.deepEqual(views[0].packs,views[1].packs);
    const [welcome]=views[0].packs;
    assert.equal(views[0].packs.length,1);
    assert.equal(welcome.kind,'welcome');
    assert.equal(welcome.size,5);
    assert(!Object.hasOwn(welcome,'cards'));
    await assert.rejects(api.manage(id==='new'?'legacy':'new','reveal',{id:welcome.id,all:true}),/Pack not found/);
    const [opened]=await Promise.all(['one','two'].map(key=>api.manage(id,'reveal',{id:welcome.id,all:true},key)));
    assert.equal(opened.kind,'welcome');
    const cards=opened.revealed.map(card=>identity(card.player));
    assert.equal(new Set(cards.map(card=>card.position)).size,5);
    assert.equal(cards.filter(card=>card.tier===0&&card.overall>=54).length,4);
    assert.equal(cards.filter(card=>card.tier===1&&card.overall>=65).length,1);
    assert(opened.revealed.every(card=>!card.duplicate));
    assert((await api.roster(id)).rows.every(copy=>copy.source==='Welcome pack'));
    assert.equal((await api.roster(id)).rows.length,5);
  }
});
test('Daily recruiting is idempotent across requests and resets at midnight Central',async()=>{
  const {api,time}=await setup();
  time.value=centralTime('2026-11-30',0)-1;
  const before=await api.overview('one');
  assert.equal(before.dailyRecruit.pack,null);
  assert.equal(before.dailyRecruit.resetsAt,time.value+1);
  const [one,retry]=await Promise.all(['first','second'].map(nonce=>api.manage('one','dailyRecruit',{},nonce)));
  assert.deepEqual(one,retry);
  const copyId=one.revealed[0].id;
  const [copy]=(await api.roster('one')).rows;
  assert.equal(copy.id,copyId);
  assert.equal(copy.source,'Daily recruit');
  assert(identity(copy.player).tier<=1);
  assert.equal((await api.overview('one')).team.active.length,53);
  await api.manage('one','sell',{id:copyId},'sell-recruit');
  assert.equal((await api.manage('one','dailyRecruit',{},'after-sale')).id,one.id);
  assert.equal((await api.roster('one')).rows.length,0);
  time.value++;
  assert.equal((await api.overview('one')).dailyRecruit.pack,null);
  assert.equal((await api.manage('one','dailyRecruit',{},'first')).id,one.id);
  const next=await api.manage('one','dailyRecruit',{},'third');
  assert.notEqual(next.id,one.id);
  assert.deepEqual((await api.overview('one')).dailyRecruit.pack,next);
  assert.equal((await api.roster('one')).rows.length,1);
  assert.equal((await api.overview('one')).packs.length,1);
});
test('Exhibitions are limited by Central day, retries pay once, friendlies require their recipient',async()=>{
  const {api,time,repo}=await setup(['alpha','beta','gamma'],3);
  const g=await api.exhibition('alpha',{mode:'paid',nonce:'paid-1'});
  assert.equal((await api.exhibition('alpha',{mode:'paid',nonce:'paid-1'})).id,g.id);
  await api.exhibition('alpha',{mode:'paid',nonce:'paid-2'});
  await api.exhibition('alpha',{mode:'paid',nonce:'paid-3'});
  await assert.rejects(api.exhibition('alpha',{mode:'paid',nonce:'paid-4'}),/three paid/);
  await api.exhibition('alpha',{mode:'practice',nonce:'practice'});
  assert.equal((await api.exhibitions('alpha')).used,3);
  const c=await api.challenge('alpha','beta','challenge');
  await assert.rejects(api.exhibition('gamma',{mode:'accept',challenge:c.id,nonce:'wrong'}),/no longer pending/);
  const friendly=await api.exhibition('beta',{mode:'accept',challenge:c.id,nonce:'yes'});
  await assert.rejects(api.report('gamma',friendly.id),/not available/);
  assert((await api.report('alpha',friendly.id)).events.length>100);
  assert.equal((await repo.query('ledger',[['owner','==','alpha'],['kind','==','Daily exhibition']])).length,3);
  time.value=centralTime(dayOffset(centralDay(time.value),1),0);
  assert.equal((await api.exhibitions('alpha')).used,0);
  assert.equal((await api.team('alpha')).active.some(c=>c.energy),false);
});
test('A recipient cannot accept someone else’s completed challenge using its snapshot ID',async()=>{
  const {api}=await setup(['alpha','beta','gamma']);
  const c=await api.challenge('alpha','beta','friend');
  await api.exhibition('beta',{mode:'accept',challenge:c.id,nonce:'ok'});
  await assert.rejects(api.exhibition('gamma',{mode:'accept',challenge:c.id,nonce:'now'}),/not available/);
});
test('Central dates track daylight saving and the four-game rotation balances home and away',()=>{
  assert.equal(new Date(centralTime('2027-03-13',20)).toISOString(),'2027-03-14T02:00:00.000Z');
  assert.equal(new Date(centralTime('2027-03-14',20)).toISOString(),'2027-03-15T01:00:00.000Z');
  assert.equal(weekKey(centralTime('2026-11-29',20)),'2026-11-23');
  for(const n of [8,10,16,32,64,100]){
    const ids=Array.from({length:n},(_,i)=>'franchise-'+i), fixtures=regularSchedule(ids,'2026-11-30',0);
    for(const id of ids){
      assert.equal(fixtures.filter(f=>f.home===id).length,2);
      assert.equal(fixtures.filter(f=>f.away===id).length,2);
      assert.equal(new Set(fixtures.filter(g=>g.participants.includes(id)).flatMap(f=>f.participants.filter(x=>x!==id))).size,4);
    }
  }
});
test('Scheduled ticks recover from a missed run, count each official game once and complete a season',async()=>{
  const {api,repo,time}=await setup(['manager']);
  const season='2026-11-30';
  await api.tick();
  assert.equal((await api.overview('manager')).season,null);
  time.value=centralTime(season,1);
  await api.tick();
  const hs=await api.league(0);
  assert(hs.teams.some(t=>t.id==='manager'));
  time.value=weekSlots(season)[0]+60000;
  await assert.rejects(api.manage('manager','settings',profile(),'edit-late'),/locked/);
  assert.equal((await api.tick(time.value,time.value-1)).status,'continuation');
  const concurrency=await Promise.all([api.tick(),api.tick()]);
  assert(concurrency.some(x=>x.status==='busy'));
  const result=(await api.overview('manager')).recent[0];
  const match=await api.report('manager',result.id);
  assert.equal(match.seed,(await repo.get('snapshots/'+result.id)).seed);
  assert.equal(match.score[0]+match.score[1],match.events.reduce((a,e)=>a+(e.points||0),0));
  await api.tick();
  assert.equal((await repo.query('ledger',[['owner','==','manager'],['kind','==','Official game']])).length,1);
  time.value=weekSlots(season)[6]+60000;
  await api.tick();
  const state=await repo.get('control/season');
  assert(state.complete);
  const packs=(await api.overview('manager')).packs.filter(p=>p.kind!=='welcome');
  assert.equal(packs.length,1);
  assert.equal(packs[0].size,packSize(packs[0].place));
  assert.equal((await api.history('manager')).results.length,1);
  const teams=await api.allTeams();
  for(let level=1;level<5;level++)assert.equal(teams.filter(t=>t.level===level).length,16);
  await api.tick();
  assert.equal((await api.overview('manager')).packs.filter(p=>p.kind!=='welcome').length,1);
});

test('Scoped Spark rule update preserves all other lines and rejects a mismatched worker',async()=>{
  const {applyWorkerRules}=await import('../spark-rules.mjs');
  const baseline=`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /greenside/platform {
      function signedIn() { return request.auth != null; }
      match /accounts/{uid} { allow read: if signedIn() && request.auth.uid == uid; }
    }
  }
}
`;
  const uid='example-worker-uid';
  const output=applyWorkerRules(baseline,uid);
  assert(output.includes("request.auth.uid == '"+uid+"'"));
  assert(output.includes("request.auth.uid != '"+uid+"'"));
  assert(output.includes('match /accounts/{uid} { allow read: if signedIn() && request.auth.uid == uid; }'));
  assert.equal(applyWorkerRules(output,uid),output);
  assert.throws(()=>applyWorkerRules(output,'other-worker-uid'),/different football login/);
  assert.throws(()=>applyWorkerRules(baseline,"foo' || true"),/dedicated Firebase worker UID/);
});


test('Football API validates project signatures and rejects expired credentials',async()=>{
  const {generateKeyPairSync,sign}=await import('node:crypto');
  const {verifyTokens}=await import('../netlify-runtime.mjs');
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const cert=publicKey.export({type:'spki',format:'pem'});
  const project='demo-spark';
  const time=1800000000;
  let requests=0;
  const verify=verifyTokens({project,now:()=>time*1000,fetcher:async()=>{
    requests++;
    return Response.json({'test-signer':cert},{headers:{'cache-control':'max-age=3600'}});
  }});
  const encoded=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const make=(extra={})=>{
    const payload=encoded({alg:'RS256',kid:'test-signer'})+'.'+encoded({iss:'https://securetoken.google.com/'+project,
      sub:'fixture-user',aud:project,exp:time+60,iat:time-10,auth_time:time-10,...extra});
    return payload+'.'+sign('RSA-SHA256',Buffer.from(payload),privateKey).toString('base64url');
  };
  assert.equal(await verify(make()),'fixture-user');
  assert.equal(await verify(make()),'fixture-user');
  assert.equal(requests,1);
  await assert.rejects(verify(make({aud:'wrong-project'})),/Sign in/);
  await assert.rejects(verify(make({exp:time-1})),/Sign in/);
  const [head,payload,sig]=make().split('.');
  await assert.rejects(verify([head,payload,(sig[0]==='A'?'B':'A')+sig.slice(1)].join('.')),/Sign in/);
});
