import {STARTERS,distance,hash,rng,clamp,surface} from './courses.mjs?v=1.2.0';
import {recommendation,solveShot,preview,weatherFor,SKILLS,clubById} from './golf.mjs?v=1.2.0';

const names = [
'Tiger Shrubs','Scottie Shuffler','Rory McBogey','Bryson DeShambles','Brooks Cupcake','Phil Mickelsand','Jon Wrong','Jordan Speithball',
'Justin Shankas','Dustin Longson','Xander Shufflefeet','Collin More-Cowbell','Rickie Flowerpot','Bubba Waterhazard','Patrick Cantlayup','Viktor Hoveland',
'Tommy Fleetweed','Max Homeless','Tony Finau-way','Hideki Mashpotato','Adam Squat','Sergio Garbage','Jack Nickelfish','Arnold Putter','John Daily Double',
'Payne Drain','Greg Sharkbait','Ernie Elswhere','Vijay Swing','Fred Couplesputts','Seve Ball-in-the-trees','Gary Player Two','Cameron Chip-Smith',
'Ludvig Å-Berg-and-Roll','Keegan Sand Bradley','Sam Burnt Toast','Will Zala-torus','Shane Low-and-Left','Corey Cones','Billy Horschew','Denny McCartwheel'
];
const styles=['All-around','Big hitter','Pin seeker','Steady hand','Short game','Putting ace','High variance'];
const strengthMap=['','Strength','Irons','Driving','Wedges','Putting','Woods'];
export const NPCS=names.map((name,i)=>{
  const random=rng(hash(name)), type=i%styles.length, base=i<5?70:50+random()*17;
  const levels=Object.fromEntries(SKILLS.map(s=>[s,Math.round(base+(random()-.5)*26+(s===strengthMap[type]?13:0))]));
  return {id:'npc-'+i,name,npc:true,style:styles[type],levels,risk:.14+((type*13)%49)/100,
    outfit:{shirt:['#304c6a','#e49860','#f6ecdb','#862e47','#7d986e'][i%5],bottom:'#33423c',skin:['#c58764','#ebbd91','#795139','#e4a775'][i%4],hat:i%3?'#f3e9c5':'#222f2a',shoes:'#f4f0df',bag:'#40535c'}};
});
const regular=[
 'Dogwood Invitational','Pacific Coast Classic','The Links Trophy','Palmetto Open','Southern Pines Classic','The Bay Invitational',
 'Highland Open','Suncoast Championship','Blue Ridge Open','Northern Bluff Classic','Firth Invitational','Marshland Classic',
 'Carolina Pines Trophy','The Breakwater Open','The Dunes Invitational','Cypress Classic','River Valley Open','Cliffside Championship',
 'Old Stone Trophy','Lowcountry Invitational','The Azalea Open','Headlands Classic','North Sea Championship','Reedbank Invitational'
];
const majors=['The Magnolias','The American Open','The Royal Open','The Professional Championship'];
export const CALENDAR=[];
for(let i=0;i<regular.length;i++){
  CALENDAR.push({name:regular[i],kind:'Regular',rounds:i%3===0?4:2,course:i%4,points:500,purse:600000+(i%6)*70000,cut:i%3===0?10:0});
  if([4,10,16,21].includes(i)){const j=[4,10,16,21].indexOf(i);CALENDAR.push({name:majors[j],kind:'Major',rounds:4,course:j,points:950,purse:1900000,cut:10});}
}
['Playoff I · The Gateway','Playoff II · The Crest','Playoff III · The Final Approach','Tour Championship'].forEach((name,j)=>CALENDAR.push({name,kind:j===3?'Championship':'Playoff',rounds:j===3?4:2,course:[1,2,3,0][j],points:j===3?2300:1250,purse:1400000+j*280000,cut:0}));

function scoreForNpc(course,hole,npc,conditions,seed){
  const random=rng(hash(seed)), start=hole.tee;let pos=start, score=0;
  for(let j=0;j<10;j++){
    const d=distance(pos,hole.cup);
    const rec=recommendation(course,hole,pos,conditions,npc,j);
    if(rec.club==='PT'){
      // Use the same roll trace to read the break, then add the golfer's own execution.
      let best=Infinity, angle=rec.angle, power=rec.power;
      for(const turn of [0,-.17,.17,-.35,.35,-.60,.60,-.90,.90]){
        for(const m of [1.03,1.07,1.13]){
          const p=preview(course,pos,'PT',rec.angle+turn,Math.min(1,rec.power*m),conditions,npc);
          const err=distance(p.rollEnd,hole.cup);
          if(err<best){best=err;angle=rec.angle+turn;power=Math.min(1,rec.power*m);}
        }
      }
      rec.angle=angle;rec.power=power;
    }else{
      let p=preview(course,pos,rec.club,rec.angle,rec.power,conditions,npc);
      const tx=rec.target[0]-p.rollEnd[0],ty=rec.target[1]-p.rollEnd[1];
      rec.angle=Math.atan2(Math.sin(rec.angle)*p.carry+ty,Math.cos(rec.angle)*p.carry+tx);
      rec.power=clamp(rec.power+(tx*Math.cos(rec.angle)+ty*Math.sin(rec.angle))/clubById(rec.club).yd,.045,1);
      if(d<7&&surface(course,pos)!=='sand')rec.power=Math.max(.035,rec.power);
      rec.angle+=(random()-.5)*.075*(.6+npc.risk);
    }
    const control=npc.levels[clubById(rec.club).skill];
    const execution=(random()+random()-1)*(1-control/115);
    const clubFactor=rec.club==='PT'?.31:.22+npc.risk*.13;
    const aimError=(random()+random()-1)*(rec.club==='PT'?.53:.22)*(1-control/118);
    const shot=solveShot(course,hole,pos,rec.club,rec.angle+aimError,clamp(rec.power*(1+execution*clubFactor),.018,1),conditions,npc,seed+'-'+j);
    score+=1+shot.penalty;
    if(shot.holed)return score;
    pos=shot.finish;
    if(score>=hole.par+6)break;
  }
  return Math.max(score,hole.par+6);
}
export function npcRound(course,order,npc,conditions,seed){
  return order.map((id,i)=>scoreForNpc(course,course.holes.find(h=>h.id===id),npc,conditions,seed+':'+npc.id+':'+i));
}
const compactCourse=c=>({id:c.id,name:c.name,version:c.version,category:c.category});
const orderFor=(course,count)=>course.holes.slice(0,count).map(h=>h.id);
export const competitionKey=(comp)=>[comp.id,comp.season,comp.eventIndex,comp.round].join('-');
export const roundIdFor=(comp,uid)=>competitionKey(comp)+'-'+uid;
const pointsFactor=[1,.61,.46,.36,.29,.24,.20,.17,.14,.12,.10,.085,.075,.065,.055,.045];
const sum=xs=>xs.reduce((a,v)=>a+v,0);
const total=(row)=>sum(row.rounds.map(r=>sum(r.scores)));
export const stableford=(score,par)=>Math.max(0,2+par-score);
const allowance=(hcp,i,n)=>{const allotted=Math.round(hcp*n/18);return Math.floor(allotted/n)+(i<allotted%n?1:0);};
function hcpScore(scores,handicap){
  return scores.map((v,i)=>v-allowance(handicap,i,scores.length));
}
function compareRows(a,b,format,event,comp){
  if(format==='match')return (b.matchPoints||0)-(a.matchPoints||0);
  if(format==='stableford'){
    return stablePoints(b,event,comp)-stablePoints(a,event,comp);
  }
  return totalRows(a,comp)-totalRows(b,comp);
}
export function totalRows(row,comp){
  const hcp=comp.handicap?(row.handicap||0):0;
  return sum(row.rounds.map(r=>sum(hcpScore(r.scores,hcp))));
}
export function stablePoints(row,event,comp){
  return sum(row.rounds.map(r=>sum(hcpScore(r.scores,comp.handicap?(row.handicap||0):0).map((x,i)=>stableford(x,event.pars[i])))));
}
export function matchup(a,b,comp){
  let lead=0, decided=0;const rounds=Math.min(a.rounds.length,b.rounds.length);
  for(let i=0;i<rounds;i++){
    const aa=hcpScore(a.rounds[i].scores,comp.handicap?(a.handicap||0):0),bb=hcpScore(b.rounds[i].scores,comp.handicap?(b.handicap||0):0);
    aa.forEach((s,j)=>{lead+=Math.sign(bb[j]-s);decided++;});
  }
  return {lead,holes:decided,points:lead>0?1:lead<0?0:.5};
}
export function standings(comp){
  if(!comp.event)return [];
  const rows=Object.values(comp.event.rows),format=comp.format;
  if(format==='match'){
    for(const row of rows)row.matchPoints=rows.filter(r=>r.id!==row.id&&r.rounds.length).reduce((s,r)=>s+matchup(row,r,comp).points,0);
    return rows.sort((a,b)=>a.cut-b.cut||b.matchPoints-a.matchPoints||totalRows(a,comp)-totalRows(b,comp)||a.name.localeCompare(b.name));
  }
  return rows.sort((a,b)=>a.cut-b.cut||b.rounds.length-a.rounds.length||compareRows(a,b,format,comp.event,comp)||a.name.localeCompare(b.name));
}
const makeRow=(p)=>({id:p.id,name:p.name,npc:!!p.npc,rounds:[],cut:false,handicap:p.handicap||0});
const makeCareerStat=(p)=>({id:p.id,name:p.name,npc:!!p.npc,starts:0,wins:0,majors:0,top5:0,top10:0,cuts:0,earnings:0,champions:0,allPoints:0,rounds:0,strokes:0,rankingHistory:[]});
export function makeCompetition({id,name,type,owner,user,format='stroke',courses=[],events=4,rounds=1,holes=18,handicap=false,npcs=0,championship=true,seasonScoring='points'}){
  return {id,name,type,owner,format,courses,events,rounds,holes,handicap,npcs,championship,seasonScoring,
    members:{[owner]:user},status:'lobby',season:1,eventIndex:0,round:0,points:{},career:{},history:[],archives:[],removed:[],event:null,updated:Date.now()};
}
const humans=c=>Object.values(c.members).filter(p=>!p.removed);
export function addMember(comp,p){
  if(comp.status!=='lobby')throw Error('This roster is already locked.');
  if(comp.type==='solo'||(humans(comp).length>=16&&!comp.members[p.id]))throw Error('This roster is full.');
  comp.members[p.id]=p;return comp;
}
export function startSeason(comp){
  const players=humans(comp);
  if(comp.type==='multi'&&players.length<2)throw Error('Invite at least one friend before starting.');
  if(comp.type==='league'&&players.length<2)throw Error('Invite at least one friend before starting.');
  if(comp.format==='scramble'&&players.length<4)throw Error('Scramble requires at least four golfers across two teams.');
  if(comp.status==='seasonEnd'){
    comp.archives.push({season:comp.season,champion:comp.champion,events:comp.history.length});
    comp.season++;comp.history=[];comp.event=null;comp.eventIndex=0;comp.round=0;comp.points={};comp.champion=null;
  }else if(comp.status!=='lobby'){throw Error('The season already started.');}
  if(!comp.field){
    const npcCount=comp.type==='league'?(comp.format==='scramble'?0:Math.min(16-players.length,comp.npcs)):16-players.length;
    const start=hash(comp.id)%NPCS.length;
    comp.field=Array.from({length:npcCount},(_,i)=>NPCS[(start+i)%NPCS.length].id);
  }
  comp.status='eventReady';comp.updated=Date.now();return comp;
}
export function eventPlan(comp){
  if(comp.type!=='league')return CALENDAR[comp.eventIndex]||null;
  const isFinal=comp.championship&&comp.eventIndex===comp.events;
  if(comp.eventIndex>=comp.events+Number(comp.championship))return null;
  return {name:isFinal?'League Championship':'League Open '+(comp.eventIndex+1),kind:isFinal?'Championship':'Regular',
    course:comp.eventIndex,rounds:comp.rounds,points:isFinal?180:100,purse:0,cut:0};
}
export function pickCourse(comp,pool=STARTERS){
  const plan=eventPlan(comp);
  if(!plan)return null;
  if(comp.type==='league'&&comp.courses.length){
    const ref=comp.courses[comp.eventIndex%comp.courses.length];
    return pool.find(c=>c.id===ref.id&&c.version===ref.version);
  }
  const starter=STARTERS[plan.course%STARTERS.length];
  if(plan.kind==='Major')return starter;
  const extras=pool.filter(c=>!c.starter&&c.holes.length===18);
  return extras.length&&comp.eventIndex%5===2?extras[Math.floor(comp.eventIndex/5)%extras.length]:starter;
}
export function startEvent(comp,course){
  if(comp.status!=='eventReady')throw Error('This event already started.');
  const plan=eventPlan(comp), holes=comp.type==='league'?comp.holes:18;
  if(!plan||course.holes.length<holes)throw Error('This tournament needs a '+holes+'-hole course.');
  const active=humans(comp), npcs=comp.field.map(id=>NPCS.find(n=>n.id===id));
  const cutSize=comp.type==='league'?16:plan.kind==='Championship'?8:plan.kind==='Playoff'?[14,12,10][comp.eventIndex-28]||12:16;
  const roster=active.concat(npcs).sort((a,b)=>(comp.points[b.id]||0)-(comp.points[a.id]||0));
  const eligible=roster.filter((p,i)=>i<cutSize||!p.npc);
  const rows={},teams={};
  if(comp.format==='scramble'){
    active.forEach((p,i)=>(teams['team-'+(i%2)]||=[]).push(p.id));
    for(const [id,list] of Object.entries(teams))rows[id]=makeRow({id,name:id==='team-0'?'Pines':'Links',handicap:Math.ceil(list.reduce((s,uid)=>s+(comp.members[uid].handicap||0),0)/list.length*.35)});
  }else for(const p of eligible)rows[p.id]=makeRow(p);
  const order=orderFor(course,holes);
  comp.event={plan,course:compactCourse(course),rows,teams,order,pars:course.holes.slice(0,holes).map(h=>h.par),started:Date.now(),tiebreak:null};
  comp.status='playing';comp.round=0;comp.updated=Date.now();
  if(comp.format==='scramble') initializeScramble(comp,course);
  return comp;
}
export const roundConditions=(comp,course)=>weatherFor(course,competitionKey(comp));
export function ifReadyNpc(comp,course){
  const event=comp.event;
  if(!event||comp.format==='scramble')return {};
  const weather=roundConditions(comp,course), result={};
  for(const row of Object.values(event.rows)){
    if(!row.npc||row.cut||row.rounds.length>comp.round)continue;
    result[row.id]=npcRound(course,event.order,NPCS.find(n=>n.id===row.id),weather,competitionKey(comp));
  }
  return result;
}
export const requiredPlayers=comp=>humans(comp).filter(p=>comp.event?.rows[p.id]&&!comp.event.rows[p.id].cut).map(p=>p.id);
export function canPlay(comp,uid){
  if(comp.status!=='playing'||!comp.members[uid]||comp.members[uid].removed)return false;
  if(comp.format==='scramble'){
    const team=Object.keys(comp.event.teams).find(key=>comp.event.teams[key].includes(uid));
    const ball=comp.event.scramble?.[team];
    return !!ball&&!ball.done&&!ball.choices[uid];
  }
  const row=comp.event.rows[uid];
  return !!row&&!row.cut&&row.rounds.length===comp.round;
}
export function postResult(comp,uid,key,scores,npcResults={}){
  if(comp.event?.rows[uid]?.rounds.length>comp.round&&competitionKey(comp)===key)return false;
  if(comp.status!=='playing'||competitionKey(comp)!==key||!canPlay(comp,uid))return false;
  if(scores.length!==comp.event.order.length||scores.some(x=>!Number.isInteger(x)||x<1||x>250))throw Error('This scorecard does not match the event.');
  comp.event.rows[uid].rounds.push({scores});
  for(const [id,card] of Object.entries(npcResults)){
    const row=comp.event.rows[id];
    if(row?.npc&&!row.cut&&row.rounds.length===comp.round)row.rounds.push({scores:card});
  }
  advanceIfReady(comp);comp.updated=Date.now();return true;
}
function advanceIfReady(comp){
  if(requiredPlayers(comp).some(id=>comp.event.rows[id].rounds.length<=comp.round))return;
  if(comp.round===1&&comp.event.plan.cut){
    const rows=standings(comp), line=rows[Math.min(rows.length,comp.event.plan.cut)-1];
    for(const row of rows){
      const protectedPlayer=comp.type==='multi'&&!row.npc;
      if(!protectedPlayer&&total(row)>total(line))row.cut=true;
    }
  }
  if(comp.round+1>=comp.event.plan.rounds||!requiredPlayers(comp).length){
    for(const row of Object.values(comp.event.rows).filter(r=>r.npc&&!r.cut)){
      // If the solo player's missed cut ends the event, remaining cards are supplied by the caller.
      if(row.rounds.length<comp.event.plan.rounds&&comp.event.future?.[row.id]){
        row.rounds.push(...comp.event.future[row.id].slice(row.rounds.length-2));
      }
    }
    delete comp.event.future;
    finishEvent(comp);
  }else{
    comp.round++;delete comp.event.future;
  }
}
export function continuationForCut(comp,course){
  if(comp.type!=='solo'||comp.round!==1||!comp.event.plan.cut)return null;
  const future={};
  for(const row of Object.values(comp.event.rows).filter(r=>r.npc)){
    future[row.id]=[];
    for(let r=2;r<comp.event.plan.rounds;r++){
      const copy={...comp,round:r},weather=roundConditions(copy,course);
      future[row.id].push({scores:npcRound(course,comp.event.order,NPCS.find(n=>n.id===row.id),weather,competitionKey(copy))});
    }
  }
  return future;
}
export function removeMember(comp,uid,npcResults={},course){
  if(!comp.members[uid]||uid===comp.owner)throw Error('The commissioner cannot be removed.');
  comp.members[uid].removed=true;
  comp.removed.push({id:uid,name:comp.members[uid].name,season:comp.season,event:comp.eventIndex,at:Date.now()});
  if(comp.status==='playing'){
    if(comp.format==='scramble') resolveScramble(comp,course);
    else{
      const row=comp.event.rows[uid];
      if(row)row.cut=true;
      for(const [id,card] of Object.entries(npcResults)){
        const candidate=comp.event.rows[id];if(candidate?.npc&&!candidate.cut&&candidate.rounds.length===comp.round)candidate.rounds.push({scores:card});
      }
      advanceIfReady(comp);
    }
  }
  return comp;
}
function finishEvent(comp){
  const sorted=standings(comp), format=comp.format;
  let rank=0,prev=null;
  const results=sorted.map((row,i)=>{
    const different=!prev||row.cut!==prev.cut||compareRows(row,prev,format,comp.event,comp)!==0;
    if(different)rank=i+1;
    prev=row;
    let points=row.cut?0:Math.round((pointsFactor[rank-1]||.03)*comp.event.plan.points);
    if(comp.type==='league'&&comp.seasonScoring==='wins')points=rank===1&&!row.cut?(comp.event.plan.kind==='Championship'?2:1):0;
    const earnings=row.cut?0:Math.round(comp.event.plan.purse*(pointsFactor[rank-1]||.03)*.24);
    return {id:row.id,name:row.name,npc:row.npc,rank,cut:row.cut,points,earnings,strokes:total(row),score:format==='stableford'?stablePoints(row,comp.event,comp):format==='match'?row.matchPoints:totalRows(row,comp),rounds:row.rounds.length};
  });
  if(format==='stroke'&&results[0]&&results[1]&&results[0].rank===results[1].rank){
    const tied=sorted.filter((_,i)=>results[i].rank===1);
    const compareBack=(a,b)=>{
      const aa=a.rounds.flatMap(row=>hcpScore(row.scores,comp.handicap?(a.handicap||0):0)),bb=b.rounds.flatMap(row=>hcpScore(row.scores,comp.handicap?(b.handicap||0):0));
      for(const n of [9,6,3,1]){const diff=sum(aa.slice(-n))-sum(bb.slice(-n));if(diff)return diff;}
      return 0;
    };
    tied.sort(compareBack);
    if(compareBack(tied[0],tied[1])!==0){
      comp.event.tiebreak={winner:tied[0].id,method:'Scorecard countback'};
      for(const row of results)if(row.rank===1&&row.id!==tied[0].id){row.rank=2;row.points=Math.round(.61*row.points);row.earnings=Math.round(.61*row.earnings);}
      results.sort((a,b)=>a.rank-b.rank);
    }
  }
  for(const line of results){
    comp.points[line.id]=(comp.points[line.id]||0)+line.points;
    const s=comp.career[line.id]||=makeCareerStat(line);
    s.starts++;s.wins+=+(line.rank===1&&!line.cut);s.majors+=+(line.rank===1&&comp.event.plan.kind==='Major');s.top5+=+(line.rank<=5&&!line.cut);
    s.top10+=+(line.rank<=10&&!line.cut);s.cuts+=+!line.cut;s.earnings+=line.earnings;s.allPoints+=line.points;s.rounds+=line.rounds;s.strokes+=line.strokes;
  }
  const standing=worldRank(comp);
  standing.forEach((row,i)=>{row.rankingHistory.push({season:comp.season,event:comp.eventIndex,rank:i+1});if(row.rankingHistory.length>128)row.rankingHistory.shift();});
  comp.history.push({name:comp.event.plan.name,kind:comp.event.plan.kind,course:comp.event.course,results,tiebreak:comp.event.tiebreak});
  comp.status='eventEnd';
}
export function advanceEvent(comp){
  if(comp.status!=='eventEnd')throw Error('Finish the current event first.');
  comp.eventIndex++;
  if(eventPlan(comp)) {comp.status='eventReady';comp.event=null;comp.round=0;}
  else{
    const champion=Object.keys(comp.points).sort((a,b)=>comp.points[b]-comp.points[a]||(comp.career[b]?.wins||0)-(comp.career[a]?.wins||0))[0];
    if(champion&&comp.career[champion])comp.career[champion].champions++;
    comp.champion=champion||null;comp.status='seasonEnd';
  }
  return comp;
}
export function worldRank(comp){return Object.values(comp.career).sort((a,b)=>b.allPoints-a.allPoints||b.majors-a.majors||b.earnings-a.earnings);}
function initializeScramble(comp,course){
  const hole=course.holes.find(h=>h.id===comp.event.order[0]);
  comp.event.scramble=Object.fromEntries(Object.keys(comp.event.teams).map(id=>[id,{hole:0,shot:0,ball:hole.tee,strokes:0,cards:[],choices:{},done:false}]));
}
export function scrambleState(comp,uid){
  const team=Object.keys(comp.event.teams).find(key=>comp.event.teams[key].includes(uid));
  return {team,ball:comp.event.scramble[team],players:comp.event.teams[team]};
}
export function scrambleKey(comp,uid){const {team,ball}=scrambleState(comp,uid);return [competitionKey(comp),team,ball.hole,ball.shot].join('-');}
export function submitCandidate(comp,uid,key,result,course){
  if(comp.format!=='scramble'||!canPlay(comp,uid)||scrambleKey(comp,uid)!==key)return false;
  const {ball}=scrambleState(comp,uid);
  ball.choices[uid]=result;
  resolveScramble(comp,course);
  return true;
}
function resolveScramble(comp,course){
  for(const [key,state] of Object.entries(comp.event.scramble)){
    const required=comp.event.teams[key].filter(id=>!comp.members[id].removed);
    if(state.done||required.some(id=>!state.choices[id]))continue;
    const hole=course.holes.find(h=>h.id===comp.event.order[state.hole]);
    if(!required.length){state.done=true;comp.event.rows[key].cut=true;continue;}
    const options=Object.values(state.choices);
    options.sort((a,b)=>Number(b.holed)-Number(a.holed)||a.penalty-b.penalty||distance(a.finish,hole.cup)-distance(b.finish,hole.cup));
    const choice=options[0];
    state.ball=choice.finish;state.strokes+=1+choice.penalty;state.shot++;state.choices={};
    if(choice.holed||state.strokes>=hole.par+6){
      state.cards.push(state.strokes);
      state.hole++;state.shot=0;state.strokes=0;
      if(state.hole>=comp.event.order.length){
        state.done=true;comp.event.rows[key].rounds.push({scores:state.cards});
      }else state.ball=course.holes.find(h=>h.id===comp.event.order[state.hole]).tee;
    }
  }
  if(Object.values(comp.event.scramble).every(s=>s.done)){
    if(comp.round+1>=comp.event.plan.rounds)finishEvent(comp);
    else {comp.round++;initializeScramble(comp,course);}
  }
}
