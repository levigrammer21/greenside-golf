import {specimens} from './garden-landscape.mjs?v=4.4.0';
import {CROPS,MUTATIONS} from './garden-catalog.mjs?v=4.4.0';
import {FISH,LIVESTOCK,homestead,adult} from './garden-homestead.mjs?v=4.4.0';

const WEEK=604_800_000;
export const FAIR_BEGINS=Date.UTC(2026,10,28);
export const fairRound=now=>Math.max(0,Math.floor((now-FAIR_BEGINS)/WEEK));
export const roundEnds=round=>FAIR_BEGINS+(round+1)*WEEK;
export const fairSeason=round=>Math.floor(round/4);
export const seasonRounds=season=>Array.from({length:4},(_,i)=>season*4+i);

const contest=(name,kind,species,stat,target)=>({name,kind,species,stat,target});
const schedule=[
  [contest('Sunflower Spectacle','crop','sunflower','mutations',2),
    contest('Prize Fleece','animal','sheep','quality',75),contest('Tiny Bluegill','fish','bluegill','small',125)],
  [contest('Honey Carrot Weigh-In','crop','carrot','weight',235),
    contest('Top Laying Line','animal','chicken','yield',72),contest('Bass Classic','fish','bass','weight',2400)],
  [contest('Marigold Medley','crop','marigold','mutations',2),
    contest('Hog Breeders’ Cup','animal','pig','fertility',73),contest('Shrinking Shiners','fish','shiner','small',17)],
  [contest('Cider Pumpkin Giant','crop','pumpkin','weight',5600),
    contest('Cream of the Herd','animal','goat','quality',75),contest('Catfish Finale','fish','catfish','weight',6000)]
];
export const fairEvents=round=>schedule[(round+fairSeason(round))%4];
export const fairEndgame=g=>g.endgame??{fair:{},awards:{},shelf:[],mill:{}};
const ensure=g=>g.endgame??={fair:{},awards:{},shelf:[],mill:{}};
const mutations=item=>item.mutations??(item.mutation?[item.mutation]:[]);
const kinds=['crop','animal','fish'];
const maximumWeight=250000;
export const awardColors={gold:'#f8cb71',silver:'#b3cadd',bronze:'#d7a183',ribbon:'#bb93bd'};

export function fairScore(event,subject){
  if(event.stat==='mutations')return mutations(subject).length;
  if(event.kind==='animal')return subject.genes[event.stat];
  return event.stat==='small'?maximumWeight-subject.weight:subject.weight;
}
export const fairTarget=event=>event.stat==='small'?maximumWeight-event.target:event.target;
export const entryValue=(event,score)=>event.stat==='small'?maximumWeight-score:score;
export function fairCandidates(g,event,now){
  const h=homestead(g);
  const items=event.kind==='crop'?[...g.produce,...g.display,...Object.values(specimens(g))].filter(p=>p.crop===event.species):
    event.kind==='animal'?h.animals.filter(a=>a.species===event.species&&a.parents.length&&a.generation>=2&&adult(a,now)):
      h.fish.filter(f=>f.species===event.species);
  return items.filter(item=>fairScore(event,item)>0).sort((a,b)=>fairScore(event,b)-fairScore(event,a));
}
export function fairDescription(event){
  if(event.kind==='animal')return 'Highest '+event.stat+' in an adult homebred '+LIVESTOCK[event.species].name.toLowerCase();
  if(event.kind==='fish')return (event.stat==='small'?'Lightest ':'Heaviest ')+FISH[event.species].name+' from your creel';
  return event.stat==='mutations'?'Most mutations on a '+CROPS[event.species].name:'Heaviest '+CROPS[event.species].name;
}
const displayName=(kind,item)=>kind==='animal'?item.name||LIVESTOCK[item.species].name:
  kind==='crop'?item.label||CROPS[item.crop].name:FISH[item.species].name;
export function fairChoiceDetail(event,item){
  if(event.kind==='animal')return 'Gen '+item.generation+' · '+Math.round(item.genes[event.stat])+' '+event.stat+(item.shiny?' · ✦ Shiny':'');
  if(event.stat==='mutations')return mutations(item).map(id=>MUTATIONS[id]?.name).filter(Boolean).join(', ');
  return entryMeasure(event,fairScore(event,item));
}
export function entryMeasure(event,score){
  const value=entryValue(event,score);
  if(event.stat==='mutations')return value+' '+(value===1?'mutation':'mutations');
  if(event.kind==='animal')return value+' '+event.stat;
  return value>=1000?(value/1000).toFixed(3)+' kg':value+' g';
}
export const fairSubjectName=(event,item)=>displayName(event.kind,item);

export function ranksFor(rows,kind){
  const entries=rows.filter(r=>r.entries[kind]).slice().sort((a,b)=>b.entries[kind].score-a.entries[kind].score||a.name.localeCompare(b.name)||a.owner.localeCompare(b.owner));
  let last=Infinity,place=0;
  return entries.map((r,i)=>{
    const score=r.entries[kind].score;
    if(score!==last){last=score;place=i+1;}
    return {...r,place,points:[10,7,5,3][place-1]??1,entry:r.entries[kind]};
  });
}

export function fairStandings(weeks){
  const players=new Map();
  weeks.forEach((rows,n)=>{
    for(const kind of kinds)for(const r of ranksFor(rows,kind)){
      if(!players.has(r.owner))players.set(r.owner,{owner:r.owner,name:r.name,weeks:[0,0,0,0]});
      const p=players.get(r.owner);
      p.name=r.name;p.weeks[n]+=r.points;
    }
  });
  const rows=[...players.values()].map(p=>({...p,total:p.weeks.slice().sort((a,b)=>b-a).slice(0,3).reduce((a,b)=>a+b,0)}));
  rows.sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name)||a.owner.localeCompare(b.owner));
  let last=Infinity,rank=0;
  return rows.map((p,i)=>{if(p.total!==last){last=p.total;rank=i+1;}return {...p,rank};});
}

const seasonAwardId=s=>'season-'+s;
export function claimableFair(g,now){
  const e=fairEndgame(g), current=fairSeason(fairRound(now));
  return [...new Set(Object.keys(e.fair).map(r=>fairSeason(Number(r))))]
    .filter(s=>s<current&&!e.awards[seasonAwardId(s)]).sort((a,b)=>b-a);
}
export function trophyScene(g){
  const e=fairEndgame(g);
  return e.shelf.map(id=>e.awards[id]).filter(Boolean).map(({tone,title})=>({tone,title}));
}
export function applyEndgame(g,op){
  const e=ensure(g);
  if(op.type==='fairSubmit'){
    const round=fairRound(op.at);
    if(op.at<FAIR_BEGINS||op.round!==round)throw Error('The fair week changed. Open the new events.');
    const event=fairEvents(round).find(item=>item.kind===op.kind);
    if(!event)throw Error('Choose a fair event.');
    const candidate=fairCandidates(g,event,op.at).find(a=>a.id===op.item);
    if(!candidate)throw Error('That entry is no longer eligible.');
    const entries=e.fair[round]??={};
    const score=fairScore(event,candidate);
    if(entries[event.kind]?.score>=score)throw Error('Your current entry already scores at least as high.');
    entries[event.kind]={score,title:displayName(event.kind,candidate),at:op.at};
    let ribbon=false;
    const ribbonId='ribbon-'+round+'-'+event.kind;
    if(score>=fairTarget(event)&&!e.awards[ribbonId]){
      const name={crop:'Crop',animal:'Livestock',fish:'Fishing'}[event.kind];
      e.awards[ribbonId]={title:name+' Ribbon · S'+(fairSeason(round)+1)+' W'+(round%4+1),tone:'ribbon',at:op.at};
      ribbon=true;
    }
    return {payload:{ribbon},message:ribbon?'Personal target reached. You earned a ribbon!':'Your fair entry is on the board.'};
  }
  if(op.type==='fairClaim'){
    if(!claimableFair(g,op.at).includes(op.season))throw Error('There’s no finished award to claim.');
    const tone=op.rank===1?'gold':op.rank===2?'silver':op.rank===3?'bronze':'ribbon';
    const title='Season '+(op.season+1)+' '+({gold:'Champion',silver:'Silver',bronze:'Bronze',ribbon:'Finisher'}[tone]);
    e.awards[seasonAwardId(op.season)]={title,tone,at:op.at};
    return {message:'Award collected. Display it from the Trophy Shelf.'};
  }
  if(op.type==='fairDisplay'){
    if(!Object.hasOwn(e.awards,op.award))throw Error('Choose an award you earned.');
    if(e.shelf.includes(op.award))e.shelf=e.shelf.filter(id=>id!==op.award);
    else {
      if(e.shelf.length>=3)throw Error('Move an award off the shelf to make space.');
      e.shelf.push(op.award);
    }
    return {message:'Trophy shelf updated.'};
  }
  if(op.type!=='millDonate')throw Error('Unknown endgame action.');
  const track=MILL_TRACKS[op.track];
  if(!Object.hasOwn(MILL_TRACKS,op.track)||!Number.isInteger(op.amount)||op.amount<1||op.amount>track.target)throw Error('Choose a contribution.');
  const h=homestead(g);
  if(op.track==='coins'){
    if(g.coins<op.amount)throw Error('You don’t have enough coins.');
    g.coins-=op.amount;g.stats.spent+=op.amount;
  }else if(op.track==='fleece'){
    if(millAvailable(g,op.track)<op.amount)throw Error('Collect more fleece first.');
    let left=op.amount;
    for(const grade of [0,1,2]){
      const key='sheep:'+grade, take=Math.min(h.stock[key]??0,left);
      if(!take)continue;
      h.stock[key]-=take;left-=take;
      if(!h.stock[key])delete h.stock[key];
    }
  }else if(op.track==='fish'){
    if(h.fish.length<op.amount)throw Error('Catch more fish first.');
    const donated=new Set(h.fish.slice().sort((a,b)=>a.value-b.value).slice(0,op.amount).map(f=>f.id));
    h.fish=h.fish.filter(f=>!donated.has(f.id));
  }else{
    const crop=g.produce.find(p=>p.id===op.item);
    if(!crop||crop.locked||!mutations(crop).length||op.amount!==1)throw Error('Choose an unlocked mutated crop from your basket.');
    if(crop.count>1){crop.count--;crop.value-=crop.unit;}
    else g.produce=g.produce.filter(p=>p!==crop);
  }
  e.mill[op.track]=(e.mill[op.track]??0)+op.amount;
  return {message:'Contribution delivered to the Creek Mill.'};
}

export const MILL_TRACKS={
  coins:{title:'Building fund',icon:'◉',target:12000,batch:1000},
  fleece:{title:'Sheep fleece',icon:'🧶',target:24,batch:4},
  fish:{title:'Creek fish',icon:'🐟',target:30,batch:5},
  crops:{title:'Mutated crops',icon:'🌱',target:12,batch:1}
};
export const emptyMill=()=>Object.fromEntries(Object.keys(MILL_TRACKS).map(id=>[id,0]));
export const millDone=totals=>!!totals&&Object.entries(MILL_TRACKS).every(([key,t])=>totals[key]>=t.target);
export function millAvailable(g,key){
  if(key==='coins')return g.coins;
  if(key==='fish')return homestead(g).fish.length;
  if(key==='fleece')return [0,1,2].reduce((n,grade)=>n+(homestead(g).stock['sheep:'+grade]??0),0);
  return g.produce.filter(p=>!p.locked&&mutations(p).length).reduce((n,p)=>n+p.count,0);
}
