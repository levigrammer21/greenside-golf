import {clamp,distance,mix,hash,rng,height,slope,surface,obstruction,segmentDistance,STYLES} from './courses.mjs?v=1.2.0';

export const BAG=[
 {id:'D',name:'Driver',yd:250,loft:11,roll:24,spread:14,skill:'Driving'},
 {id:'3W',name:'3 Wood',yd:223,loft:16,roll:19,spread:12.5,skill:'Woods'},
 {id:'5W',name:'5 Wood',yd:207,loft:21,roll:15,spread:11.6,skill:'Woods'},
 {id:'4H',name:'4 Hybrid',yd:190,loft:25,roll:12,spread:10.3,skill:'Woods'},
 {id:'4I',name:'4 Iron',yd:181,loft:25,roll:12,spread:9.7,skill:'Irons'},
 {id:'5I',name:'5 Iron',yd:171,loft:28,roll:10,spread:9,skill:'Irons'},
 {id:'6I',name:'6 Iron',yd:160,loft:31,roll:9,spread:8.3,skill:'Irons'},
 {id:'7I',name:'7 Iron',yd:150,loft:35,roll:8,spread:7.5,skill:'Irons'},
 {id:'8I',name:'8 Iron',yd:138,loft:39,roll:6,spread:6.8,skill:'Irons'},
 {id:'9I',name:'9 Iron',yd:124,loft:43,roll:5,spread:6.2,skill:'Irons'},
 {id:'PW',name:'Pitching Wedge',yd:109,loft:47,roll:4,spread:5.35,skill:'Wedges'},
 {id:'GW',name:'Gap Wedge',yd:91,loft:51,roll:3,spread:4.55,skill:'Wedges'},
 {id:'SW',name:'Sand Wedge',yd:72,loft:56,roll:2,spread:3.85,skill:'Wedges'},
 {id:'LW',name:'Lob Wedge',yd:54,loft:60,roll:1.8,spread:3.1,skill:'Wedges'},
 {id:'PT',name:'Putter',yd:34,loft:0,roll:0,spread:.37,skill:'Putting'}
];
export const SKILLS=['Strength','Driving','Woods','Irons','Wedges','Recovery','Putting'];
export const clubById=id=>BAG.find(c=>c.id===id)||BAG[7];
export const level=(xp=0)=>Math.min(96,25+71*(1-Math.exp(-Math.sqrt(xp/520))));
const LIES={
 tee:[1.02,.86,.92],fair:[1,1,.92],green:[1,.9,1.25],light:[.93,1.18,.55],
 rough:[.77,1.55,.25],forest:[.71,1.66,.22],sand:[.61,1.62,.13],dirt:[.89,1.25,.63],
 path:[.95,1.27,1.4],flower:[.85,1.37,.32],water:[0,1,0],ob:[0,1,0]
};
export const unplayable=lie=>lie==='ob'||lie==='water';
export function weatherFor(course,seed){
  const random=rng(hash(seed)), w=random(), a=random()*Math.PI*2;
  const speed=Math.round((1+11*w)*STYLES[course.theme].wind);
  const wet=random()<.17, gray=random()<.27;
  return {x:Math.cos(a)*speed,y:Math.sin(a)*speed,speed,angle:a,wet,condition:wet?'Light rain':speed>12?'Strong wind':gray?'Overcast':speed>5?'Breezy':'Clear',greenSpeed:wet?.85:.94+random()*.22};
}
const at=(p,a,d)=>[p[0]+Math.cos(a)*d,p[1]+Math.sin(a)*d];
const angleTo=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const skill=(profile,key)=>profile?.levels?.[key]??level(profile?.xp?.[key]);
const playable=p=>!unplayable(p);
const shortPutt=.38;
export const PUTT_CUP_RADIUS=.34;
export const SHOT_CUP_RADIUS=.29;
const PUTT_SWAY_PERIOD=1600;
const MAX_PUTT_ROLL_PAST=7;

export function puttSway(yards,elapsed,profile){
  const skillFactor=1-.0025*(skill(profile,'Putting')-25);
  const sideToSide=Math.min(.82,.04+yards*.037)*skillFactor;
  const amplitude=Math.atan2(sideToSide,Math.max(2,yards));
  return amplitude*Math.cos(2*Math.PI*Math.max(0,elapsed)/PUTT_SWAY_PERIOD);
}

export function recommendation(course,hole,ball,weather,profile,strokeCount=0){
  const d=distance(ball,hole.cup), lie=surface(course,ball);
  let target=hole.cup;
  if(lie!=='green'&&d>210&&hole.route?.length&&strokeCount<9){
    const forward=hole.route.filter(p=>distance(p,hole.cup)<d-52&&distance(ball,p)<247&&playable(surface(course,p)));
    if(forward.length) target=forward.sort((a,b)=>distance(a,hole.cup)-distance(b,hole.cup))[0];
  }
  const carry=distance(ball,target);
  let club=lie==='green'?'PT':lie==='sand'&&d<95?'SW':carry>227?'D':'LW';
  if(lie!=='green'&&lie!=='sand'&&carry<=227){
    const choices=BAG.slice(0,-1).filter(c=>c.id!=='D'||d>210);
    const efficiency=LIES[lie]?.[0]||1;
    club=(choices.filter(c=>c.yd*efficiency>=carry*.98).at(-1)||choices[0]).id;
  }
  if(lie==='sand'&&d>=95)club='8I';
  if(lie==='rough'&&club==='D')club='4H';
  const angle=angleTo(ball,target);
  const max=preview(course,ball,club,angle,1,weather,profile).carry||1;
  const green=weather.greenSpeed||1;
  return {club,angle,power:club==='PT'?clamp(d/(BAG.at(-1).yd*green),.02,1):clamp((carry-(d<200?clubById(club).roll*.48:0))/max,.07,1),target};
}

export function preview(course,ball,id,angle,power,weather,profile,cup=null,showTreeRisk=false){
  const c=clubById(id), lie=surface(course,ball), p=clamp(power,0,1), putt=id==='PT';
  if(putt){
    const carry=c.yd*p*(weather.greenSpeed||1)*(lie==='green'?1:lie==='fair'?.64:.33);
    const trace=puttTrace(course,ball,angle,carry,cup,lie);
    const landing=trace.points.at(-1);
    return {club:c,lie,carry,radius:0,landing,rollEnd:landing,path:trace.points,z:0,putt:true,holed:trace.holed};
  }
  const [eff,variance]=LIES[lie];
  const control=skill(profile,c.skill), recovery=skill(profile,'Recovery');
  const [sx,sy]=slope(course,ball);
  const launchGrade=sx*Math.cos(angle)+sy*Math.sin(angle);
  const strength=.91+skill(profile,'Strength')*.0025;
  const recoveryFactor=variance>1.1?.9+recovery*.0017:1;
  const loftPenalty=lie==='sand'?(c.loft>=43?1.22:.70):lie==='rough'&&c.loft<20?.83:1;
  const flat=c.yd*Math.pow(p,1.06)*eff*strength*recoveryFactor*loftPenalty;
  const nominal=at(ball,angle,flat);
  const deltaH=height(course,nominal)-height(course,ball);
  const carry=Math.max(0,flat-clamp(deltaH*1.18,-flat*.14,flat*.19)-launchGrade*flat*.22);
  const z=Math.max(.4,Math.min(33,carry*(.10+c.loft*.0045)));
  const air=Math.sqrt(z/30)*(.65+c.loft*.019);
  const landing=at(ball,angle,carry);
  landing[0]+=weather.x*air*.92; landing[1]+=weather.y*air*.92;
  const tempo=.05*Math.pow(c.yd/54,1.9)*(1-p)*Math.min(1,p/.12);
  const baseline=(.20+c.spread*(tempo+.21*p+.92*p*p))*variance*(1.18-control*.0072)*(1+Math.abs(launchGrade)*1.9+weather.speed*.012)/(variance>1.1?.80+recovery*.005:1);
  const radius=p?baseline*(1+.88*p**10):0;
  const runout=c.roll*p*p*LIES[surface(course,landing)][2]*(weather.wet?.65:1);
  const ground=cup?rollShot(course,ball,landing,runout,cup):null;
  const plan={club:c,lie,carry,radius,landing,rollEnd:ground?.finish??at(landing,angle,runout),runout,rollPath:ground?.points,holed:ground?.holed,putt:false,z};
  if(showTreeRisk){
    const nominal=traceFlight(course,ball,landing,z,true);
    plan.flight=nominal.points;
    plan.treeRisk=Math.max(nominal.impact?5:0,estimateTreeRisk(course,ball,plan));
    if(nominal.impact){plan.rollPath=[];plan.holed=false;}
  }
  return plan;
}

// The preview and the shot share the same terrain-relative height and obstruction checks.
function traceFlight(course,start,landing,apex,record=false){
  const d=distance(start,landing), steps=Math.max(1,Math.ceil(d/2.15));
  const fromHeight=height(course,start), toHeight=height(course,landing);
  const points=record?[{p:start,z:0}]:null;
  const origin=d>2?obstruction(course,start,0):null;
  for(let j=1;j<=steps;j++){
    const t=j/steps, p=mix(start,landing,t);
    const z=Math.max(0,4*apex*t*(1-t)+fromHeight+(toHeight-fromHeight)*t-height(course,p));
    points?.push({p,z});
    const impact=d>2&&obstruction(course,p,z,true);
    // Give a golfer playing from under a branch room to swing away from its trunk.
    if(impact&&!(origin?.p===impact.p&&j*2.15<4&&distance(p,impact.p)>distance(start,impact.p)))return {impact,p,points};
  }
  return {impact:null,p:landing,points};
}

function estimateTreeRisk(course,ball,plan){
  if(!course.objects.length||plan.carry<2)return 0;
  const random=rng(5421), count=16;
  let hits=0;
  for(let i=0;i<count;i++){
    const target=dispersedLanding(plan,random);
    if(traceFlight(course,ball,target,plan.z*(.85+random()*.30)).impact)hits++;
  }
  return hits===count?100:Math.round(hits/count*20)*5;
}

function dispersedLanding(plan,random){
  const offset=(random()+random()+random())/3;
  return at(plan.landing,random()*Math.PI*2,plan.radius*offset);
}

function rollShot(course,from,landing,runout,cup,hitObstacle=false){
  const points=[landing];
  let finish=landing;
  const drop=()=>({finish:cup,points:[...points,cup],holed:true});
  if(distance(landing,cup)<=SHOT_CUP_RADIUS&&surface(course,landing)==='green')return drop();
  const dir=angleTo(from,landing), n=Math.ceil(runout);
  let vx=Math.cos(dir),vy=Math.sin(dir);
  for(let j=0;j<n&&!unplayable(surface(course,finish));j++){
    const [gx,gy]=slope(course,finish);
    vx-=gx*.12;vy-=gy*.12;
    const m=Math.hypot(vx,vy)||1, step=Math.min(1,runout-j)*Math.min(1.6,LIES[surface(course,finish)][2]+.34);
    const next=[finish[0]+vx/m*step,finish[1]+vy/m*step];
    if(obstruction(course,next,.35)&&!hitObstacle)break;
    if(segmentDistance(cup[0],cup[1],finish,next)<=SHOT_CUP_RADIUS)return drop();
    finish=next;points.push(finish);
  }
  return {finish,points,holed:false};
}

function puttTrace(course,start,angle,length,cup,lie){
  const points=[start],vx=Math.cos(angle),vy=Math.sin(angle);
  let p=start,left=length,passedCup=false;
  if(cup&&distance(start,cup)<=shortPutt){points.push(cup);return {points,holed:true};}
  for(let i=0;i<165&&left>0.025;i++){
    const friction=lie==='green'?1:1.55;
    const step=Math.min(.42,left/friction);
    const next=[p[0]+vx*step,p[1]+vy*step];
    if(cup&&!passedCup&&segmentDistance(cup[0],cup[1],p,next)<=PUTT_CUP_RADIUS){
      passedCup=true;
      // Check pace as the ball reaches the opening, even when it crosses between sample points.
      const toCup=(cup[0]-p[0])*vx+(cup[1]-p[1])*vy;
      const rollPast=left-clamp(toCup,0,step)*friction;
      if(rollPast<=MAX_PUTT_ROLL_PAST){points.push(cup);return {points,holed:true};}
    }
    points.push(next);p=next;lie=surface(course,next);
    if(unplayable(lie))break;
    left-=step*friction;
  }
  return {points,holed:false};
}

function playableRelief(course,origin,from,tee){
  const a=angleTo(origin,from);
  for(let d=2;d<=32;d+=2){
    for(const turn of [0,.44,-.44,.9,-.9,1.57,-1.57,3.14]){
      const p=at(origin,a+turn,d);
      if(playable(surface(course,p))&&!obstruction(course,p,1))return p;
    }
  }
  return playable(surface(course,from))?from:tee;
}
export function solveShot(course,hole,ball,id,angle,power,weather,profile,seed){
  const p=preview(course,ball,id,angle,power,weather,profile,id==='PT'?hole.cup:null);
  let landing=p.landing,finish,points=[],flight=[],roll=[],holed=p.holed??false,impact='',penalty=0,hazard='';
  if(p.putt){
    points=p.path;roll=p.path;finish=p.landing;
  }else{
    const random=rng(hash(seed));
    const target=dispersedLanding(p,random);
    const trace=traceFlight(course,ball,target,p.z*(.85+random()*.30),true);
    landing=trace.p;impact=trace.impact?.kind||'';flight=trace.points;
    const runout=impact?1.8:p.club.roll*clamp(power,0,1)**2*LIES[surface(course,landing)][2]*(weather.wet?.65:1);
    const ground=rollShot(course,ball,landing,runout,hole.cup,!!impact);
    finish=ground.finish;roll=ground.points;holed=ground.holed;
  }
  const rest=surface(course,finish);
  if(!holed&&unplayable(rest)){
    penalty=1;hazard=rest==='ob'?'Out of bounds · stroke and distance':'Water hazard · relief';
    finish=rest==='ob'?ball:playableRelief(course,finish,ball,hole.tee);
  }
  const tree=['oak','pine','palm','bloom','cypress'].includes(impact);
  return {...p,landing,finish,flight,roll,points,holed,impact,tree,penalty,hazard,landingLie:surface(course,landing),finalLie:surface(course,finish),distance:distance(ball,finish)};
}

export const activeHole=(round,course)=>course.holes.find(h=>h.id===round.order[round.index]);
export function newRound(course,{order,mode='exhibition',id,competition=null,conditionKey}={}){
  id ||= crypto.randomUUID();
  order ||= course.holes.map(h=>h.id);
  if(!order.length)throw Error('This layout has no playable holes.');
  const first=course.holes.find(h=>h.id===order[0]);
  return {id,courseId:course.id,courseName:course.name,version:course.version||'draft',category:course.category||'practice',
    order,mode,competition,conditions:weatherFor(course,conditionKey||id),index:0,ball:first.tee,strokes:0,
    holeShots:[],cards:[],seed:hash(id),seq:0,created:Date.now(),updated:Date.now(),complete:false,pending:false};
}
export function takeShot(round,course,id,angle,power,profile){
  if(round.complete||round.pending)throw Error('Advance the scorecard before playing another stroke.');
  const hole=activeHole(round,course);
  const result=solveShot(course,hole,round.ball,id,angle,power,round.conditions,profile,round.seed+':'+round.seq);
  const shot={club:id,from:round.ball,landing:result.landing,to:result.finish,lie:result.lie,endLie:result.finalLie,
    penalty:result.penalty,dist:result.distance,toPin:distance(result.finish,hole.cup),fromPin:distance(round.ball,hole.cup),power,holed:result.holed};
  round.ball=result.finish;round.strokes+=1+result.penalty;round.seq++;round.holeShots.push(shot);round.updated=Math.max(Date.now(),round.updated+1);
  if(result.holed) finishHole(round,hole);
  else if(round.strokes>=hole.par+16)finishHole(round,hole,true);
  return {result,shot};
}
function finishHole(round,hole,picked=false){
  round.cards.push({id:hole.id,name:hole.name,number:round.index+1,par:hole.par,strokes:round.strokes,picked,shots:round.holeShots});
  round.pending=true;
  if(round.index===round.order.length-1){round.complete=true;round.completed=round.updated;}
}
export function relief(round,course){
  if(round.pending||round.complete)return;
  const hole=activeHole(round,course);
  const to=round.holeShots.at(-1)?.from||hole.tee;
  round.holeShots.push({club:'relief',from:round.ball,to,lie:surface(course,round.ball),endLie:surface(course,to),penalty:1,dist:0,toPin:distance(to,hole.cup),power:0,holed:false});
  round.ball=to;round.strokes++;round.seq++;round.updated=Math.max(Date.now(),round.updated+1);
}
export function pickup(round,course){
  if(round.pending||round.complete)return;
  const hole=activeHole(round,course);
  round.strokes=Math.max(round.strokes+1,hole.par+5);round.updated=Math.max(Date.now(),round.updated+1);
  finishHole(round,hole,true);
}
export function nextHole(round,course){
  if(!round.pending||round.complete)return;
  round.index++;round.ball=activeHole(round,course).tee;round.holeShots=[];round.strokes=0;round.pending=false;round.updated=Math.max(Date.now(),round.updated+1);
}
export function earnedXP(card){
  const gains={};
  if(card.picked)return gains;
  const weight=card.strokes<=card.par+2?1:.63;
  const add=(key,n)=>gains[key]=(gains[key]||0)+n*weight;
  for(const shot of card.shots.slice(0,card.par+3)){
    const c=BAG.find(x=>x.id===shot.club);
    if(!c)continue;
    add(c.skill,shot.penalty?1:2.45);
    if(shot.power>=.62&&c.loft<44)add('Strength',1.25);
    if(['light','rough','sand','forest'].includes(shot.lie))add('Recovery',shot.penalty?1:2.2);
  }
  return gains;
}
export function summarize(card){
  const sum={strokes:0,par:0,holes:card.length,putts:0,ones:0,threes:0,longPutt:0,drives:0,driveYds:0,longDrive:0,fairways:0,fairwaysAtt:0,gir:0,approaches:0,proximity:0,sand:0,sandSave:0,scramble:0,scrambleSave:0,penalties:0,eagles:0,birdies:0,pars:0,bogeys:0,doubles:0,albatross:0,aces:0,clubs:{},puttBands:{}};
  for(const h of card){
    sum.strokes+=h.strokes;sum.par+=h.par;
    const delta=h.strokes-h.par,st=h.shots||[];
    if(h.strokes===1)sum.aces++;
    if(delta<=-3)sum.albatross++;else if(delta===-2)sum.eagles++;else if(delta===-1)sum.birdies++;else if(delta===0)sum.pars++;else if(delta===1)sum.bogeys++;else sum.doubles++;
    const putts=st.filter(s=>s.club==='PT');sum.putts+=putts.length;sum.ones+=+(putts.length===1);sum.threes+=+(putts.length>=3);
    for(const s of putts){
      const yd=s.fromPin??distance(s.from,s.to)+(s.holed?0:s.toPin);
      const band=yd<2?'Inside 6 ft':yd<5?'6–15 ft':yd<10?'15–30 ft':'30+ ft';
      const p=sum.puttBands[band]||={attempts:0,made:0};
      p.attempts++;p.made+=+s.holed;
      if(s.holed)sum.longPutt=Math.max(sum.longPutt,distance(s.from,s.to));
    }
    if(h.par>3&&st.length){sum.fairwaysAtt++;if(st[0].endLie==='fair')sum.fairways++;}
    if(h.par>3&&st[0]&&st[0].club!=='relief'&&!st[0].penalty){
      sum.drives++;sum.driveYds+=st[0].dist;sum.longDrive=Math.max(sum.longDrive,st[0].dist);
    }
    const green=st.findIndex(s=>s.endLie==='green'||s.holed);
    const onTime=green>=0&&green+1+st.slice(0,green+1).reduce((a,s)=>a+s.penalty,0)<=h.par-2;
    if(onTime)sum.gir++;
    else{sum.scramble++;sum.scrambleSave+=+(delta<=0);}
    const bunker=st.findIndex(s=>s.lie==='sand');
    if(bunker>=0){sum.sand++;sum.sandSave+=+(st.length-bunker+st.slice(bunker).reduce((a,s)=>a+s.penalty,0)<=2&&!h.picked);}
    const approach=st.find((s,i)=>s.club!=='PT'&&(i>0||h.par===3)&&s.toPin<=65);
    if(approach){sum.approaches++;sum.proximity+=approach.toPin;}
    sum.penalties+=st.reduce((a,s)=>a+s.penalty,0);
    for(const s of st.filter(s=>s.club!=='relief')){
      const c=sum.clubs[s.club]||={shots:0,yd:0,green:0,penalties:0};
      c.shots++;c.yd+=s.dist;c.green+=+(s.endLie==='green');c.penalties+=s.penalty;
    }
  }
  return sum;
}
export const relative=n=>n===0?'E':n>0?'+'+n:String(n).replace('-','−');
