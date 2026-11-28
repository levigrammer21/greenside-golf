import assert from 'node:assert/strict';
import {test} from 'node:test';
import {STARTERS,BUILT_INS,blankCourse,competitiveCategory,publishLayout,holeProblem,distance,invalidate,surface,mix} from './courses.mjs?v=1.2.0';
import {BAG,PUTT_CUP_RADIUS,SHOT_CUP_RADIUS,puttSway,preview,solveShot,weatherFor,newRound,takeShot,nextHole,summarize,level,earnedXP,relief} from './golf.mjs?v=1.2.0';
import {NPCS,CALENDAR,npcRound,makeCompetition,startSeason,startEvent,pickCourse,addMember,ifReadyNpc,postResult,canPlay,
  competitionKey,advanceEvent,standings,stablePoints,matchup,scrambleKey,submitCandidate,scrambleState,continuationForCut} from './tour.mjs?v=1.2.0';
const start=STARTERS[0], field=BUILT_INS.find(c=>c.id==='sawgrass');
const u=id=>({id,name:id,npc:false,handicap:0}), golf=(type='solo',format='stroke',extras={})=>
  makeCompetition({id:'TEST'+type+format,owner:'a',user:u('a'),name:'Test Club',type,format,championship:false,...extras});
const profile={xp:{}}, fairWeather={x:0,y:0,angle:0,speed:0,condition:'Clear',wet:false,greenSpeed:1};
const tiny=(count,theme='magnolia')=>{
  const c=blankCourse('test','Test Golf',theme);
  for(let i=0;i<count;i++){
    const y=65+Math.floor(i/3)*200,x=65+i%3*400;
    const h={id:'h'+(i+1),tee:[x,y],cup:[x+170,y],par:3,name:'Hole '+(i+1),route:[[x,y],[x+170,y]]};
    c.holes.push(h);c.paint.push({type:'fair',pts:[h.tee,h.cup],r:18},{type:'green',pts:[h.cup],r:13});
  }
  c.version='1';c.category=competitiveCategory(c);return c;
};
test('Three connected starter layouts, archived courses and deterministic play',()=>{
  assert.deepEqual(STARTERS.map(c=>c.id),['lakeside','cypress-coast','aurora-links']);
  assert.equal(BUILT_INS.length,7);
  for(const c of STARTERS)assert.ok(c.holes.every((h,i)=>distance(h.cup,c.holes[(i+1)%18].tee)<160));
  assert.deepEqual([0,1,2].map(eventIndex=>pickCourse({...golf(),eventIndex}).id),STARTERS.map(c=>c.id));
  assert.ok(start.holes.some(h=>h.dist>530));
  for(const c of BUILT_INS){
    assert.equal(c.holes.length,18);
    assert.equal(c.holes.reduce((s,h)=>s+h.par,0),72);
    for(const h of c.holes){
      assert.equal(holeProblem(c,h),'',c.id+': '+h.name);
      assert.equal(surface(c,h.tee),'tee');
      assert.equal(surface(c,h.cup),'green');
      assert.ok(h.dist>=110&&h.dist<=600);
    }
    assert.deepEqual(weatherFor(c,'shared'),weatherFor(c,'shared'));
    const card=npcRound(c,c.holes.map(h=>h.id),NPCS[0],weatherFor(c,'test'),'test');
    assert.equal(card.length,18);
    assert.ok(card.every((n,i)=>n>=1&&n<c.holes[i].par+6));
    assert.deepEqual(card,npcRound(c,c.holes.map(h=>h.id),NPCS[0],weatherFor(c,'test'),'test'));
  }
});
test('Normal shots use the swept roll and pitches give wedges a real advantage',()=>{
  const c=blankCourse('pitch','Pitch test'), tee=[200,500], cup=[232,500];
  c.paint.push({type:'fair',pts:[tee,[500,500]],r:35},{type:'green',pts:[cup],r:12},
    {type:'green',pts:[[260,500],[480,500]],r:16});
  const long=solveShot(c,{tee,cup:[500,500]},tee,'D',0,1,fairWeather,profile,'swept');
  const crossed=mix(long.roll[2],long.roll[3],.5);
  assert.ok(long.roll.length>10&&distance(crossed,long.roll[2])>SHOT_CUP_RADIUS);
  const holed=solveShot(c,{tee,cup:crossed},tee,'D',0,1,fairWeather,profile,'swept');
  assert.equal(holed.holed,true);
  assert.deepEqual(holed.finish,crossed);
  const underFlight=long.flight[Math.floor(long.flight.length/2)].p;
  c.paint.push({type:'green',pts:[underFlight],r:2});invalidate(c);
  assert.equal(solveShot(c,{tee,cup:underFlight},tee,'D',0,1,fairWeather,profile,'swept').holed,false);
  for(const [a,b] of BAG.slice(0,-2).map((club,i)=>[club,BAG[i+1]])){
    assert.ok(preview(c,tee,a.id,0,1,fairWeather,profile).radius>preview(c,tee,b.id,0,1,fairWeather,profile).radius);
  }
  const h={tee,cup}, pitch=preview(c,tee,'LW',0,.609,fairWeather,profile,cup), bunt=preview(c,tee,'D',0,.145,fairWeather,profile,cup);
  assert.ok(pitch.radius<bunt.radius/4);
  const makes=Array.from({length:80},(_,i)=>solveShot(c,h,tee,'LW',0,.609,fairWeather,profile,'pitch'+i)).filter(s=>s.holed).length;
  assert.ok(makes>0&&makes<32,'a deliberate wedge line sometimes holes out');
});
test('Lakeside 18 driver can clear the trees and has an estimated risk for the tougher line',()=>{
  const h=start.holes[17], direct=Math.atan2(h.cup[1]-h.tee[1],h.cup[0]-h.tee[0]), aim=direct-.45;
  const guide=preview(start,h.tee,'D',aim,1,fairWeather,profile,h.cup,true);
  assert.ok(guide.treeRisk>0&&guide.treeRisk<100);
  const shots=Array.from({length:40},(_,i)=>solveShot(start,h,h.tee,'D',aim,1,fairWeather,profile,'L'+i));
  assert.ok(shots.some(s=>s.tree));
  assert.ok(shots.filter(s=>!s.tree&&s.distance>220).length>=20);
});
test('Course publication counts, selected order and immutable gameplay category',()=>{
  assert.throws(()=>publishLayout(tiny(8)));
  assert.equal(publishLayout(tiny(9)).length,9);
  const c=tiny(15), order=c.holes.slice(5,14).reverse().map(h=>h.id);
  assert.deepEqual(publishLayout(c,order).map(h=>h.id),order);
  assert.throws(()=>publishLayout(c,Array(9).fill('h1')));
  assert.equal(publishLayout(tiny(18)).length,18);
  const key=competitiveCategory(c);c.description='Revised';c.objects.push({kind:'flowers',p:[1,2],a:0,s:1});
  assert.equal(competitiveCategory(c),key);
  c.paint.push({type:'flower',pts:[c.holes[0].cup],r:3});invalidate(c);
  assert.equal(competitiveCategory(c),key);assert.equal(surface(c,c.holes[0].cup),'green');
  c.elev.push({pts:[[20,20]],r:25,delta:5});assert.notEqual(competitiveCategory(c),key);
});
test('Carry uncertainty, bag distinctions, lies, sand recovery and penalties',()=>{
  const c=tiny(9),h=c.holes[0];
  const a=preview(c,h.tee,'D',0,.31,fairWeather,profile),b=preview(c,h.tee,'D',0,.95,fairWeather,profile);
  assert.ok(BAG.length>=14&&b.radius>a.radius&&b.carry>a.carry);
  const full=preview(c,h.tee,'D',0,1,fairWeather,profile);
  assert.ok(full.radius>2*preview(c,h.tee,'D',0,.80,fairWeather,profile).radius);
  const err=Array.from({length:24},(_,i)=>{
    const shot=solveShot(c,h,h.tee,'D',0,1,fairWeather,profile,'full'+i);
    return distance(full.landing,shot.landing);
  });
  assert.ok(err.every(d=>d<=full.radius));
  assert.ok(err.some(d=>d>full.radius/1.8));
  const ball=[155,65], base=preview(c,ball,'7I',0,1,fairWeather,profile);
  c.paint.push({type:'rough',pts:[ball],r:7});invalidate(c);
  const rough=preview(c,ball,'7I',0,1,fairWeather,profile);
  assert.ok(rough.carry<base.carry&&rough.radius>base.radius);
  c.paint.push({type:'sand',pts:[ball],r:8});invalidate(c);
  assert.equal(preview(c,ball,'SW',0,.9,fairWeather,profile).lie,'sand');
  const spot=preview(c,h.tee,'7I',0,.55,fairWeather,profile).landing;
  c.paint.push({type:'water',pts:[spot],r:22});invalidate(c);
  const water=solveShot(c,h,h.tee,'7I',0,.55,fairWeather,profile,'water');
  assert.equal(water.penalty,1);assert.equal(water.hazard,'Water hazard · relief');assert.notEqual(surface(c,water.finish),'water');
  const out=solveShot(c,h,h.tee,'D',Math.PI,1,fairWeather,profile,'out');
  assert.equal(out.penalty,1);assert.deepEqual(out.finish,h.tee);
  c.objects.push({kind:'oak',p:[82,65],a:0,s:1.8});invalidate(c);
  assert.equal(solveShot(c,h,h.tee,'D',0,.92,fairWeather,profile,'tree').tree,true);
  for(let i=0;i<15;i++){
    const s=solveShot(start,start.holes[0],start.holes[0].tee,'D',0,.9,fairWeather,profile,'safe'+i);
    if(!s.tree)assert.ok(distance(s.landing,preview(start,start.holes[0].tee,'D',0,.9,fairWeather,profile).landing)<=s.radius);
  }
});
test('Putt power and tap-ins, deterministic replay, complete nine and eighteen-hole scorecards',()=>{
  const first=start.holes[0],near=[first.cup[0]-4.3/3,first.cup[1]];
  const guide=preview(start,near,'PT',0,.047,fairWeather,profile,first.cup);
  assert.equal(guide.holed,true);
  assert.deepEqual(guide.path.at(-1),first.cup);
  assert.equal(solveShot(start,first,near,'PT',0,.047,fairWeather,profile,'4.3 ft').holed,true);
  assert.equal(solveShot(start,first,near,'PT',-.8,.047,fairWeather,profile,'off line').holed,false);
  const flat=tiny(1),cup=flat.holes[0].cup;
  flat.paint.push({type:'green',pts:[[cup[0]-24,cup[1]],[cup[0]+24,cup[1]]],r:4});
  invalidate(flat);
  const long=[cup[0]-15,cup[1]],power=17/BAG.at(-1).yd;
  const centered=puttSway(15,400,profile),early=puttSway(15,0,profile),late=puttSway(15,800,profile);
  assert.ok(Math.abs(centered)<.00001&&early>0&&late<0);
  assert.ok(15*Math.sin(early)>PUTT_CUP_RADIUS);
  const made=preview(flat,long,'PT',centered,power,fairWeather,profile,cup);
  assert.equal(made.holed,true);
  for(const seed of ['first','second','third']){
    const shot=solveShot(flat,flat.holes[0],long,'PT',centered,power,fairWeather,profile,seed);
    assert.deepEqual(shot.roll,made.path,'the released putt follows the displayed guide');
    assert.deepEqual(shot.finish,cup);
  }
  assert.equal(preview(flat,long,'PT',early,power,fairWeather,profile,cup).holed,false);
  assert.equal(preview(flat,long,'PT',late,power,fairWeather,profile,cup).holed,false);
  assert.equal(preview(flat,long,'PT',centered,27/BAG.at(-1).yd,fairWeather,profile,cup).holed,false);
  for(const offset of [.29,.42]){
    const touch=[cup[0]-4.91,cup[1]+offset];
    assert.equal(preview(flat,touch,'PT',0,.2,fairWeather,profile,cup).holed,offset<PUTT_CUP_RADIUS);
  }
  assert.ok(5*Math.sin(puttSway(5,0,profile))<PUTT_CUP_RADIUS);
  const h=field.holes[16], p=[h.cup[0]-4,h.cup[1]];
  const low=solveShot(field,h,p,'PT',0,.03,fairWeather,profile,'short');
  const fast=solveShot(field,h,p,'PT',0,.8,fairWeather,profile,'fast');
  assert.equal(low.holed,false);assert.equal(fast.holed,false);
  assert.ok(distance(p,fast.roll.at(-1))>distance(p,low.roll.at(-1)));
  assert.deepEqual(low,solveShot(field,h,p,'PT',0,.03,fairWeather,profile,'short'));
  for(const n of [9,18]){
    const round=newRound(start,{id:'test'+n,order:start.holes.slice(0,n).map(x=>x.id),conditionKey:'fixed'});
    for(let i=0;i<n;i++){
      const h=start.holes[i];
      round.ball=[h.cup[0]-.22,h.cup[1]];
      assert.equal(takeShot(round,start,'PT',0,.014,profile).result.holed,true);
      assert.equal(round.pending,true);nextHole(round,start);
    }
    assert.equal(round.complete,true);assert.equal(summarize(round.cards).strokes,n);
    assert.equal(Object.keys(earnedXP(round.cards[0])).includes('Putting'),true);
  }
  assert.ok(level(500)-level(0)>level(10500)-level(10000));
  assert.ok(level(100000)<100);
});
test('Tour structure, two-player round gate, retried result and NPC stability',()=>{
  assert.equal(CALENDAR.length,32);assert.equal(CALENDAR.filter(x=>x.kind==='Major').length,4);
  const c=golf('multi');addMember(c,u('b'));startSeason(c);assert.equal(c.field.length,14);startEvent(c,start);
  const key=competitionKey(c), card=c.event.pars.map(n=>n+1), sims=ifReadyNpc(c,start);
  assert.deepEqual(sims,ifReadyNpc(structuredClone(c),start));
  assert.equal(postResult(c,'a',key,card,sims),true);assert.equal(c.round,0);
  assert.equal(canPlay(c,'a'),false);assert.equal(canPlay(c,'b'),true);
  assert.equal(postResult(c,'a',key,card,sims),false);assert.equal(postResult(c,'b',key,card,sims),true);
  assert.equal(c.round,1);assert.equal(canPlay(c,'a'),true);
  assert.equal(postResult(c,'b',key,card,sims),false);
  assert.equal(c.event.rows.a.rounds.length,1);assert.equal(c.event.rows.b.rounds.length,1);
});
test('Solo field, cuts and full season with history and continued progression',()=>{
  const c=golf();startSeason(c);assert.equal(c.field.length,15);let archive;
  for(let e=0;e<CALENDAR.length;e++){
    startEvent(c,start);
    for(let i=0;c.status==='playing'&&i<4;i++){
      const p=c.event.pars, npc=Object.fromEntries(Object.values(c.event.rows).filter(x=>x.npc&&!x.cut).map(x=>[x.id,p]));
      if(e===0&&i===1)c.event.future=continuationForCut(c,start);
      postResult(c,'a',competitionKey(c),p.map(n=>n+(e===0?2:-1)),npc);
    }
    assert.equal(c.status,'eventEnd');
    if(e===0)assert.equal(c.event.rows.a.cut,true);
    advanceEvent(c);
  }
  assert.equal(c.history.length,32);assert.equal(c.status,'seasonEnd');assert.ok(c.champion);archive=c.history;
  const roster=c.field.slice();
  startSeason(c);assert.equal(c.season,2);assert.equal(c.archives[0].events,32);
  assert.deepEqual(c.field,roster);assert.equal(archive.length,32);
});
test('Stableford, match play and asynchronous team shot selection',()=>{
  for(const format of ['stroke','stableford','match']){
    const c=golf('league',format,{holes:9,events:1,rounds:1});
    addMember(c,u('b'));startSeason(c);startEvent(c,start);
    const key=competitionKey(c),pars=c.event.pars;
    postResult(c,'a',key,pars.map(x=>x-1));postResult(c,'b',key,pars.map(x=>x+1));
    assert.equal(c.history[0].results[0].id,'a');assert.equal(c.history[0].results[0].rank,1);
    if(format==='stableford')assert.equal(stablePoints(c.event.rows.a,c.event,c),27);
    if(format==='match')assert.equal(matchup(c.event.rows.a,c.event.rows.b,c).lead,9);
  }
  const c=golf('league','scramble',{holes:9,events:1,rounds:1});
  for(const uid of ['b','c','d'])addMember(c,u(uid));
  startSeason(c);startEvent(c,start);
  for(let i=0;i<9;i++){
    const h=start.holes[i];
    const key=scrambleKey(c,'a'), near={finish:h.cup,holed:true,penalty:0},far={finish:h.tee,holed:false,penalty:1};
    submitCandidate(c,'a',key,far,start);
    assert.equal(scrambleState(c,'a').ball.hole,i);
    assert.equal(canPlay(c,'a'),false);assert.equal(submitCandidate(c,'a',key,near,start),false);
    submitCandidate(c,'c',key,near,start);
    submitCandidate(c,'b',scrambleKey(c,'b'),near,start);
    submitCandidate(c,'d',scrambleKey(c,'d'),far,start);
  }
  assert.equal(c.status,'eventEnd');assert.equal(c.event.rows['team-0'].rounds[0].scores.length,9);
  assert.equal(c.event.rows['team-0'].rounds[0].scores[0],1);
});
