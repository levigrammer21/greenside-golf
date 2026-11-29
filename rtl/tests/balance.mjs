import assert from 'node:assert/strict';
import {available, DEFAULT_PLAN, gameInput, simulateGame, summarize, unitRatings} from '../engine.mjs';
import {initialRoster,identity} from '../catalog.mjs';
const count=Number(process.argv[2]||10000);
const roster=(name,rating=55,plan={},patch={})=>{
  const active=initialRoster(name,name,rating,false).map(c=>{
    const positional=patch[identity(c.player).position];
    return {...c,skills:positional||{}};
  });
  return {...gameInput({id:name,name,active,plan:{...DEFAULT_PLAN,...plan}},0),teamRating:unitRatings(active).overall};
};
const run={pass:17,redRun:85,spread:19,outside:21};
const pass={pass:82,tempo:69,spread:85,short:35,medium:38,deep:27};
const man={runDefense:20,subDefense:92,deepDefense:76,man:66,blitz:13};
const stop={runDefense:88,interior:77,subDefense:19,blitz:25};
const weakLine=Object.fromEntries(['OT','OG','C'].map(p=>[p,{passBlock:28,technique:32}]));
const strongLine=Object.fromEntries(['OT','OG','C'].map(p=>[p,{passBlock:82,technique:80}]));
const scenarios=[
  ['Balanced 55',roster('Equal home'),roster('Equal away')],
  ['55 vs 70',roster('Under',53,{...stop,pass:74,spread:77,short:52,screen:37,action:45}),roster('Favored',67,{...run,runDefense:82,deepDefense:5,blitz:83,thirdBlitz:85})],
  ['Run game',roster('Rush',55,run),roster('Ground defense',55,stop)],
  ['Pass game',roster('Throw',55,pass),roster('Cover',55,man)],
  ['Blitz battle',roster('Heat',65,{blitz:88,thirdBlitz:92,aggression:88}),roster('Quick release',65,{short:83,action:34})],
  ['Pro matchup',roster('Pro home',84),roster('Pro away',84)],
  ['Strong vs weak pass protection',roster('Strong line',55,pass,strongLine),roster('Weak line',55,pass,weakLine)],
  ['Tactical extremes',roster('High variance',70,{pass:100,tempo:100,deep:100,medium:0,short:0,blitz:100}),roster('Ball control',70,{pass:0,tempo:0,redRun:100,runDefense:100})],
  ['Specialists',roster('Dual Threats',62,pass,{QB:{shortAccuracy:95,mediumAccuracy:95,onRun:97,decision:96},WR:{catching:94,deepRoute:94,speed:94}}),
    roster('Power Backs',62,run,{RB:{breakTackle:95,trucking:95,security:92,strength:95}})],
  ['Fatigue and two-way use',roster('Limited depth',55),roster('Fresh depth',55)]
];
const thin=scenarios.at(-1)[1];
thin.roster=thin.roster.filter((_,i)=>i%3!==2).map((p,i)=>({...p,energy:i===0?100:53,stats:{...p.stats,recognition:32,iq:32}}));
thin.depth={QB:[thin.roster[0].id],CB1:[thin.roster[0].id],KR:[thin.roster[0].id]};
const keys=['games','homeWins','points','homePoints','awayPoints','passYards','rushYards','totalYards','completion','turnovers','sacks','penalties','plays','overtime','blowouts','possession','returnTD','forcedFumbles'];
const metrics=()=>Object.fromEntries(keys.map(k=>[k,0]));
const summarizers=scenarios.map(metrics),overall=metrics();
const add=(a,g)=>{
  const s=g.team,[h,v]=g.score, players=Object.values(g.players);
  const fields={games:1,homeWins:Number(g.winner===0),points:(h+v)/2,homePoints:h,awayPoints:v,
    passYards:(s[0].passYards+s[1].passYards)/2,rushYards:(s[0].rushYards+s[1].rushYards)/2,
    totalYards:(s[0].yards+s[1].yards)/2,
    completion:(s[0].completion+s[1].completion)/Math.max(1,s[0].pass+s[1].pass),turnovers:s[0].turnovers+s[1].turnovers,
    sacks:s[0].sacks+s[1].sacks,penalties:s[0].penalties+s[1].penalties,
    plays:s[0].run+s[1].run+s[0].pass+s[1].pass+s[0].sacks+s[1].sacks,
    overtime:Number(g.events.some(e=>e.q>=5)),blowouts:Number(Math.abs(h-v)>=28),possession:s[0].poss+s[1].poss,
    returnTD:players.reduce((n,p)=>n+(p.returnTD||0),0),forcedFumbles:players.reduce((n,p)=>n+(p.forcedFumbles||0),0)};
  for(const key of keys)a[key]+=fields[key];
};
for(let i=0;i<count;i++){
  const j=i%scenarios.length,[,home,away]=scenarios[j];
  const g=simulateGame(home,away,'balance-v1:'+i,{weather:(i%7)/9});
  assert(g.score.every(Number.isSafeInteger)&&g.score[0]!==g.score[1]);
  for(let s=0;s<2;s++){
    assert.equal(g.score[s],g.quarters[s].reduce((a,b)=>a+b,0));
    assert.equal(g.score[s],g.team[s].points);
  }
  assert(g.team[0].poss+g.team[1].poss>=3600);
  for(const e of g.events){
    assert(e.clock>=0&&e.clock<=900&&e.spot>=1&&e.spot<=99&&e.down>=1&&e.down<=4);
    if(e.offense){
      assert.equal(new Set(e.offense).size,11);
      assert.equal(new Set(e.defense).size,11);
    }
  }
  add(summarizers[j],g);add(overall,g);
}
const average=values=>Object.fromEntries(keys.map(k=>[k,k==='games'?values.games:Number((values[k]/values.games).toFixed(3))]));
function paired(name,a,bA,bB,metric,samples=200){
  let baseline=0,test=0,better=0;
  for(let i=0;i<samples;i++){
    const seed='paired-'+i;
    const x=metric(simulateGame(a,bA,seed,{compact:true}));
    const y=metric(simulateGame(a,bB,seed,{compact:true}));
    baseline+=x;test+=y;better+=Number(y>x);
  }
  return {name,baseline:+(baseline/samples).toFixed(3),test:+(test/samples).toFixed(3),better,samples};
}
const withPlan=(team,patch)=>({...team,plan:{...team.plan,...patch}});
const withStats=(team,position,patch)=>({...team,roster:team.roster.map(c=>c.position===position?{...c,stats:{...c.stats,...patch}}:c)});
const withPatch=(team,positions,patch)=>positions.reduce((t,p)=>withStats(t,p,patch),team);
const attacker=roster('pairedOffense'), defender=roster('pairedDefense');
const stat=(side,k)=>g=>g.team[side][k];
const fan=(team,kind)=>g=>Object.entries(g.players).filter(([id])=>id.startsWith(team.id+'-')).reduce((n,[,p])=>n+(p[kind]||0),0);
const offensePair=(name,offense,variant,metric)=>paired(name,defender,offense,variant,metric);
const pairedResults=[
  paired('Run emphasis against rushing',withPlan(attacker,run),withPlan(defender,{runDefense:22,interior:30,subDefense:84}),withPlan(defender,stop),stat(0,'rushYards')),
  paired('Coverage against pass-heavy offense',withPlan(attacker,pass),withPlan(defender,{runDefense:77,deepDefense:22,subDefense:20}),withPlan(defender,man),stat(0,'passYards')),
  paired('Blitz creates sacks',withPlan(attacker,pass),withPlan(defender,{blitz:9,thirdBlitz:8}),withPlan(defender,{blitz:82,thirdBlitz:90}),stat(1,'sacks')),
  paired('Blitz exposes completions when pressure does not reach QB',withPlan(attacker,pass),withPlan(defender,{blitz:9,thirdBlitz:8}),withPlan(defender,{blitz:82,thirdBlitz:90}),g=>g.team[0].completion/Math.max(1,g.team[0].pass)),
  offensePair('Pass protection reduces sacks',withPlan(withPatch(attacker,['OT','OG','C'],{passBlock:30,technique:33}),pass),withPlan(withPatch(attacker,['OT','OG','C'],{passBlock:83,technique:82}),pass),stat(0,'sacks')),
  offensePair('Power backs break more tackles',withPlan(attacker,run),withPlan(withStats(attacker,'RB',{breakTackle:97,trucking:97,balance:97}),run),fan(attacker,'broken')),
  offensePair('Elite receivers raise production',withPlan(attacker,pass),withPlan(withStats(attacker,'WR',{speed:95,catching:97,shortRoute:95,mediumRoute:95,deepRoute:95,receiverRelease:97}),pass),stat(1,'passYards')),
  paired('Poor recognition increases play-action exposure',withPlan(attacker,{...pass,action:100}),withPatch(defender,['DE','DT','LB'],{iq:91,recognition:91}),withPatch(defender,['DE','DT','LB'],{iq:31,recognition:31}),stat(0,'passYards')),
  offensePair('Depth and fresh starters raise scoring',{...attacker,roster:attacker.roster.slice(0,18).map(p=>({...p,energy:52}))},attacker,stat(1,'points'))
];
const equal=summarizers[0];
const output={games:count,seed:'balance-v1',summary:average(overall),scenarios:scenarios.map(([name,h,a],i)=>({name,ratings:[h.teamRating,a.teamRating],...average(summarizers[i])})),paired:pairedResults};
console.log(JSON.stringify(output,null,2));
assert(equal.points/equal.games>=12&&equal.points/equal.games<=30);
assert(pairedResults[0].test<pairedResults[0].baseline);
assert(pairedResults[1].test<pairedResults[1].baseline);
assert(pairedResults[2].test>pairedResults[2].baseline);
assert(pairedResults[4].test<pairedResults[4].baseline);
assert(pairedResults[5].test>pairedResults[5].baseline);
assert(pairedResults[6].test>pairedResults[6].baseline);
assert(pairedResults[7].test>pairedResults[7].baseline);
assert(pairedResults[8].test>pairedResults[8].baseline);
assert(summarizers[1].homeWins>0);
