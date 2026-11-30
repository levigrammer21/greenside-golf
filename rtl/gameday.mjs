import {combinedStats,identity} from './catalog.mjs';
import {roleRating,roles,roleLabels} from './engine.mjs';

export const roleName=role=>roleLabels[role]||role;
export const gameClock=clock=>Math.floor(clock/60)+':'+String(clock%60).padStart(2,'0');
export const gamePeriod=q=>q<=4?'Q'+q:q===5?'OT':'OT'+(q-4);
export const fieldPosition=(spot,offense,defense)=>spot===50?'Midfield':spot<50?offense+' '+spot:defense+' '+(100-spot);

export function replayPlays(events=[]){
  const score=[0,0];
  return events.map((play,i)=>{
    if(play.points)score[play.side]+=play.points;
    const side=play.possessing??play.side;
    const point=yard=>Math.min(100,Math.max(0,side===0?yard:100-yard));
    const next=events[i+1];
    let start=play.spot??50, end=start, via=null, flight=false;
    if(['run','scramble','sack','kneel','pass'].includes(play.kind)){
      end=start+(play.yards||0);
      flight=play.kind==='pass';
      if(play.interception||play.lost){via=end;end-=play.returnYards||0;}
    }else if(play.kind==='penalty'){
      end=start+(play.side===side?-play.yards:play.yards);
    }else if(play.kind==='punt'){
      via=start+play.distance;end=play.touchback?80:via-(play.yards||0);flight=true;
    }else if(play.kind==='kickoff'||play.kind==='onside'){
      start=35;flight=true;
      const same=next&&(next.possessing??next.side)===side;
      end=play.kind==='kickoff'?100-(play.touchback?25:play.yards):next&&next.drive!==play.drive?(same?next.spot:100-next.spot):50;
      if(play.kind==='kickoff'&&!play.touchback)via=100;
    }else if(play.kind==='field goal'||play.kind==='extra-point'){
      if(play.kind==='extra-point')start=85;
      end=100;flight=true;
    }else if(play.kind==='touchdown'||play.kind==='two-point'||play.kind==='overtime try'){
      start=play.kind==='touchdown'?100:98;end=play.kind==='touchdown'||play.made?100:98;
    }
    const firstDown=play.offense&&play.need?point(play.spot+play.need):null;
    const signal=play.kind==='touchdown'?'Touchdown':play.kind==='safety'?'Safety':play.points===3?'Field goal':
      play.interception?'Interception':play.lost?'Fumble lost':play.kind==='downs'?'Turnover on downs':
      play.kind==='penalty'?'Penalty':play.kind==='pass'&&!play.complete?'Incomplete':firstDown!==null&&play.yards>=play.need?'First down':'';
    return {play,side,start:point(start),end:point(end),via:via===null?null:point(via),firstDown,flight,signal,score:[...score]};
  });
}

export function matchupNotes(matches=[]){
  const totals={pass:0,run:0,blitz:0,defensivePlays:0};
  for(const game of matches)for(const key of Object.keys(totals))totals[key]+=game[key]||0;
  const {pass,run,blitz,defensivePlays}=totals, plays=pass+run, notes=[];
  if(plays&&pass/plays>=.62)notes.push({title:'They lean on the pass',evidence:`${pass} passes in ${plays} offensive plays`,tip:'Consider nickel personnel and check your coverage matchups.'});
  if(plays&&run/plays>=.62)notes.push({title:'They lean on the run',evidence:`${run} runs in ${plays} offensive plays`,tip:'Check your run-stopping front and linebacker depth.'});
  if(defensivePlays&&blitz/defensivePlays>=.35)notes.push({title:'Expect extra pressure',evidence:`${blitz} blitzes in ${defensivePlays} defensive plays`,tip:'Check pass protection and consider a quicker passing plan.'});
  if(plays&&!notes.length)notes.push({title:'Prepare for a mixed offense',evidence:`${pass} passes and ${run} runs`,tip:'Keep both your base and passing-down personnel ready.'});
  return {games:matches.length,notes:notes.slice(0,2)};
}

export function kickoffAbsences(team,kickoff){
  const positions=new Map();
  for(const [role,[id]] of Object.entries(team.depth||{})){
    if(!id)continue;
    if(!positions.has(id))positions.set(id,[]);
    positions.get(id).push(role);
  }
  return team.active.filter(copy=>positions.has(copy.id)&&copy.training?.end>kickoff)
    .map(copy=>({name:identity(copy.player).name,roles:positions.get(copy.id),end:copy.training.end}));
}

export function gameStakes(fixture,standing,cut){
  if(fixture.bracket==='survival')return 'Survival game · Winner stays in this division';
  if(fixture.bracket==='title'){
    if(fixture.round===6)return 'Championship · Winner takes the title';
    if(fixture.round===5)return 'Semifinal · Winner advances to the championship';
    return fixture.level<4?'Quarterfinal · Winner earns promotion and advances':'Quarterfinal · Winner advances to the semifinal';
  }
  const game='Regular season · Game '+(fixture.round+1)+' of 4';
  if(!standing||fixture.round===0)return game;
  if(standing.seed<=8)return game+' · Currently in the playoff field';
  if(cut&&cut.wins>standing.wins)return game+' · '+(cut.wins-standing.wins)+(cut.wins-standing.wins===1?' win':' wins')+' behind No. 8';
  return game+(cut?' · Tied on wins with No. 8':' · Currently outside the playoff field');
}

export function roleFits(copy,team,preferred=[]){
  const stats=combinedStats(copy), active=new Map(team.active.map(player=>[player.id,player]));
  const position=identity(copy.player).position;
  return Object.keys(roles).filter(role=>roles[role]===position||position==='UTIL'||preferred.includes(role)||
    roles[role]==='RETURN'&&['RB','WR','CB','FS','SS'].includes(position))
    .map(role=>{
      const starter=active.get(team.depth?.[role]?.[0]);
      const rating=roleRating(stats,role);
      const baseline=starter&&roleRating(combinedStats(starter),role);
      return {role,rating,starter,baseline,delta:starter?rating-baseline:null};
    }).sort((a,b)=>Number(preferred.includes(b.role))-Number(preferred.includes(a.role))||
      (b.delta??0)-(a.delta??0)||b.rating-a.rating);
}

function turningPoint(event,score,prior){
  const side=event.side, swing=event.points>0&&prior[side]<=prior[1-side]&&score[side]>score[1-side];
  if(swing&&event.q>=4)return {label:'Go-ahead score',weight:100+(event.q-4)*10+(900-event.clock)/900};
  if(event.touchdown&&event.yards>=20)return {label:'Explosive touchdown',weight:49+event.yards/4};
  if(event.interception||event.lost)return {label:event.interception?'Interception':'Fumble recovery',weight:43+(event.returnYards||0)/3+(event.q>=4&&Math.abs(score[0]-score[1])<=8?23:0)};
  if(event.kind==='downs'&&event.q>=4&&Math.abs(score[0]-score[1])<=8)return {label:'Fourth-down stop',weight:61};
  if(event.points>=3&&swing)return {label:'Lead change',weight:42};
  if(event.points>=3)return {label:'Scoring play',weight:24+event.points+event.q};
}

export function gameTimeline(events=[]){
  const frames=[],turns=[],score=[0,0];
  let frame;
  for(const event of events){
    if(!frame||frame.drive!==event.drive||frame.q!==event.q){
      frame={drive:event.drive,q:event.q,events:[],score:[...score]};
      frames.push(frame);
    }
    const prior=event.points?[...score]:score;
    if(event.points)score[event.side]+=event.points;
    const moment=turningPoint(event,score,prior);
    if(moment)turns.push({...moment,event,score:[...score],frame:frames.length-1});
    frame.events.push(event);
    frame.score=[...score];
  }
  const selected=[], usedPlays=new Set();
  for(const moment of turns.sort((a,b)=>b.weight-a.weight)){
    const {event}=moment, key=[event.drive,event.q,event.clock].join(':');
    if(usedPlays.has(key))continue;
    usedPlays.add(key);
    selected.push(moment);
    if(selected.length===3)break;
  }
  return {frames,turns:selected.sort((a,b)=>a.frame-b.frame||b.event.clock-a.event.clock),score};
}
