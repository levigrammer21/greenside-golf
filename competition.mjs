import {STARTERS,BUILT_INS,distance,STYLES} from './courses.mjs?v=1.1.1';
import {relative,newRound,summarize} from './golf.mjs?v=1.1.1';
import {CALENDAR,makeCompetition,addMember,startSeason,startEvent,pickCourse,eventPlan,advanceEvent,canPlay,
  competitionKey,requiredPlayers,roundIdFor,standings,stablePoints,totalRows,worldRank,matchup,scrambleState,scrambleKey,
  postResult,ifReadyNpc,continuationForCut,removeMember,submitCandidate} from './tour.mjs?v=1.1.1';
import {code,handicapFor,humanError} from './store.mjs?v=1.1.1';
import {$,$$,btn,esc,heading,htmlTable,modal,working,toast,listen,formatDate,stats} from './ui.mjs?v=1.1.1';

const formatNames={stroke:'Stroke play',match:'Match play',stableford:'Stableford',scramble:'Team scramble'};
const typeNames={solo:'Solo professional career',multi:'Multiplayer career',league:'League'};
const href=id=>'competition/'+id;
const compButton=(label,id)=>'<button class="button mini" data-go="'+href(id)+'">'+esc(label)+'</button>';
const isMember=(c,uid)=>!!c.members[uid]&&!c.members[uid].removed;
const cash=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
const stateNames={lobby:'Lobby',eventReady:'Ready for event',playing:'In progress',eventEnd:'Event finished',seasonEnd:'Season finished'};
export const roundPayload=(round)=>({id:round.id,comp:round.competition.id,key:round.competition.key,courseId:round.courseId,version:round.version,scores:round.cards.map(c=>c.strokes),updated:Date.now()});
function standingsTable(c){
  if(!c.event)return '';
  const fmt=c.format,compared=standings(c);
  const live=compared.map((r,i)=>{
    const par=r.rounds.length*c.event.pars.reduce((s,v)=>s+v,0);
    const tally=fmt==='stableford'?stablePoints(r,c.event,c):fmt==='match'?r.matchPoints.toFixed(1):totalRows(r,c);
    return [r.cut?'CUT':i+1,esc(r.name)+(r.npc?' <span class="pill">Pro</span>':''),r.rounds.length,
      !r.rounds.length?'—':tally,fmt==='match'||fmt==='stableford'?'—':r.rounds.length?relative(tally-par):'—'];
  });
  return htmlTable(['Pos','Golfer','Rounds',fmt==='match'||fmt==='stableford'?'Points':'Strokes','To par'],live);
}
function resultsTable(c,entry){
  return htmlTable(['Pos','Golfer','Result','Pts',...(c.type!=='league'?['Earnings']:[])],entry.results.map(x=>[
    x.cut?'CUT':x.rank,esc(x.name),x.cut?'—':x.score,x.points,...(c.type!=='league'?[cash(x.earnings)]:[])
  ]));
}
export function setupCompetition(ctx){
  const {store,openGame,go,host}=ctx;
  const uid=()=>store.identity.uid;
  const member=async()=>({id:uid(),name:store.user.name,npc:false,handicap:handicapFor(await store.rounds(false))});
  let stop=()=>{},onEvent=null;
  function clear(){stop();stop=()=>{};onEvent=null;}
  async function poolFor(c){
    if(c.type==='league'){
      return STARTERS.concat(await Promise.all(c.courses.filter(r=>!STARTERS.some(s=>s.id===r.id)).map(r=>store.club(r.id,r.version))));
    }
    const metas=await store.featured().catch(()=>[]);
    const extra=await Promise.allSettled(metas.map(r=>store.club(r.id,r.version)));
    return STARTERS.concat(extra.filter(r=>r.status==='fulfilled').map(r=>r.value));
  }
  async function process(item){
    const c=await store.competition(item.comp);
    if(!c)return;
    if(c.status!=='playing'||competitionKey(c)!==item.key&&!item.candidate){
      await store.doneSubmission(item.keyLocal);return;
    }
    if(item.candidate&&(!canPlay(c,uid())||scrambleKey(c,uid())!==item.key)){
      await store.doneSubmission(item.keyLocal);return;
    }
    const course=await store.club(item.courseId,item.version);
    if(item.candidate){
      await store.alterCompetition(c.id,current=>submitCandidate(current,uid(),item.key,item.candidate,course));
    }else{
      const npc=ifReadyNpc(c,course),future=continuationForCut(c,course);
      await store.alterCompetition(c.id,current=>{
        if(current.status!=='playing'||competitionKey(current)!==item.key||!canPlay(current,uid()))return false;
        if(future)current.event.future=future;
        return postResult(current,uid(),item.key,item.scores,npc);
      });
    }
    await store.doneSubmission(item.keyLocal);
  }
  async function retry(){
    const items=await store.pendingSubmissions();
    for(const {key,...item} of items){
      await process({...item,keyLocal:key});
    }
  }
  store.retryCompetition=()=>retry().catch(()=>{});
  addEventListener('online',()=>store.retryCompetition());
  async function submit(round){
    const data=roundPayload(round);
    await store.saveSubmission(round.id,data);
    await retry();
  }
  async function listing(route){
    const type=route==='career'?'solo':route==='leagues'?'league':'multi';
    const all=(await store.competitions()).filter(c=>c.type===type&&isMember(c,uid()));
    const labels={
      solo:['Professional Career','A 32-event tour with majors, playoffs and fifteen persistent rivals.'],
      multi:['Multiplayer Careers','Each golfer plays on their own schedule. The whole field advances together.'],
      league:['Leagues','Build a season for friends using stroke play, head-to-head matches, Stableford or team scramble.']
    };
    if(!ctx.is(route))return;
    host.innerHTML=heading(...labels[type])+'<div class="flow"><div class="group">'+
      btn(type==='solo'?'Start a career':type==='multi'?'Create a tour':'Create a league','create-comp',{style:'primary',icon:'plus'})+
      (type!=='solo'?btn('Join by code','join-comp',{icon:'people'}):'')+'</div>'+
      (store.offline&&type!=='solo'?'<p class="alert">Sign in to share a competition with friends.</p>':'')+
      '<div class="list panel">'+(all.length?all.map(c=>'<div class="list-row"><div><b>'+esc(c.name)+'</b><p class="tiny muted">'+esc(stateNames[c.status])+' · Season '+c.season+'</p></div>'+compButton('Open',c.id)+'</div>').join(''):'<p class="muted small">No '+(type==='league'?'leagues':'careers')+' yet.</p>')+'</div>'+
      (type==='solo'?'<section class="panel stack"><h3>Tour calendar</h3>'+calendarTable()+'</section>':'')+'</div>';
    $('#create-comp').onclick=()=>{if(store.offline&&type!=='solo')return toast('Sign in to create a shared competition.');create(type);};
    if($('#join-comp'))$('#join-comp').onclick=()=>{if(store.offline)return toast('Sign in to join a shared competition.');join(type);};
  }
  function calendarTable(){
    return htmlTable(['Event','Tournament','Type','Rounds','Cut'],CALENDAR.map((e,i)=>[i+1,esc(e.name),e.kind,e.rounds,e.cut?'Top '+e.cut+' and ties':'—']));
  }
  function create(type){
    const league=type==='league';
    const d=modal('Create '+(league?'a league':'a career'),'<form id="comp-form" class="stack">'+
      '<label>Name<input name="name" required maxlength="38" value="'+(type==='solo'?'My Tour Career':'')+'"></label>'+
      (league?'<div class="two-col"><label>Event format<select name="format">'+Object.entries(formatNames).map(([key,n])=>'<option value="'+key+'">'+n+'</option>').join('')+'</select></label>'+
      '<label>Layout<select name="holes"><option value="18">18 holes</option><option value="9">9 holes</option></select></label>'+
      '<label>Regular events<input name="events" type="number" min="1" max="12" value="4" required></label>'+
      '<label>Rounds per event<input name="rounds" type="number" min="1" max="4" value="1" required></label>'+
      '<label>NPC entrants<input name="npcs" type="number" min="0" max="12" value="0" required></label>'+
      '<label>Season scoring<select name="scoring"><option value="points">Finishing points</option><option value="wins">Event wins</option></select></label></div>'+
      '<label>Courses, in event order<input name="courses" placeholder="e.g. LAKESIDE"></label><p class="tiny muted">Leave blank to play Lakeside Country Club. Separate course names or course codes with commas.</p>'+
      '<div class="group"><label class="row"><input type="checkbox" name="handicap"> Use handicaps</label><label class="row"><input type="checkbox" name="championship" checked> League championship</label></div>':'')+
      '<button class="button primary">Create '+(league?'league':'career')+'</button></form>');
    $('#comp-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget,b=form.querySelector('button[type=submit],button');
      working(b,async()=>{
        const f=new FormData(form),id=code(8),all=String(f.get('courses')||'').split(',').map(x=>x.trim()).filter(Boolean);
        const courseRefs=await Promise.all(all.map(async val=>{
          const starter=BUILT_INS.find(c=>c.id.toLowerCase()===val.toLowerCase()||c.name.toLowerCase()===val.toLowerCase());
          const course=starter||await store.club(val.toUpperCase());
          if(course.holes.length<Number(f.get('holes')))throw Error(course.name+' has fewer holes than the selected layout.');
          return {id:course.id,version:course.version,name:course.name};
        }));
        const golfer=await member();
        const c=makeCompetition({id,name:String(f.get('name')).trim(),type,owner:uid(),user:golfer,format:f.get('format')||'stroke',
          courses:courseRefs,events:Number(f.get('events')||4),rounds:Number(f.get('rounds')||1),holes:Number(f.get('holes')||18),
          handicap:f.has('handicap'),npcs:Number(f.get('npcs')||0),championship:league&&f.has('championship'),seasonScoring:f.get('scoring')||'points'});
        c.memberIds=[uid()];if(type==='solo')startSeason(c);
        await store.createCompetition(c);d.close();go(href(c.id));
      });
    };
  }
  function join(type){
    const d=modal('Join by code','<form id="join-form" class="stack"><label>Invite code<input name="code" maxlength="8" minlength="8" required autocapitalize="characters"></label><button class="button primary">Join</button></form>');
    $('#join-form').onsubmit=e=>{
      e.preventDefault();const form=e.currentTarget,id=String(new FormData(form).get('code')).trim().toUpperCase();
      working(form.querySelector('button'),async()=>{
        const golfer=await member();
        await store.alterCompetition(id,current=>{
          if(current.type!==type)throw Error('This code belongs to another competition type.');
          if(isMember(current,uid()))return false;
          addMember(current,golfer);
        });d.close();go(href(id));
      });
    };
  }
  async function captureRound(c){
    const course=await store.club(c.event.course.id,c.event.course.version);
    if(c.format==='scramble'){
      const st=scrambleState(c,uid()), h=c.event.order[st.ball.hole];
      const key=scrambleKey(c,uid()), id=key+'-'+uid();
      const round=newRound(course,{id,order:[h],mode:'scramble',conditionKey:competitionKey(c)});
      round.ball=st.ball.ball;round.strokes=st.ball.strokes;
      openGame(course,round,{back:href(c.id),onScramble:async(result)=>{
        await store.saveSubmission(id,{id,comp:c.id,key,courseId:course.id,version:course.version,candidate:result,updated:Date.now()});
        try{await retry();}catch(e){toast('Shot saved on this device. It will sync when connectivity returns.');}
      }});
      return;
    }
    const id=roundIdFor(c,uid()), rounds=await store.rounds(), existing=rounds.find(r=>r.id===id);
    if(existing?.complete){await submit(existing);go(href(c.id));return;}
    const round=existing||newRound(course,{id,order:c.event.order,mode:c.type==='league'?'league':'career',conditionKey:competitionKey(c),competition:{id:c.id,key:competitionKey(c)}});
    await store.saveRound(round);
    openGame(course,round,{back:href(c.id)});
  }
  async function detail(id){
    const initial=await store.competition(id);
    if(!ctx.is(href(id)))return;
    if(!initial||!isMember(initial,uid()))throw Error('This competition is unavailable to your account.');
    const draw=c=>{
      if(!ctx.is(href(id)))return;
      onEvent=c;
      const owner=c.owner===uid(), active=Object.values(c.members).filter(x=>!x.removed), plan=eventPlan(c);
      const completed=c.status==='eventEnd', event=c.event;
      host.innerHTML=heading(c.name,typeNames[c.type]+' · Season '+c.season+' · '+formatNames[c.format],stateNames[c.status])+
        '<div class="flow">'+
        (c.status==='lobby'?'<section class="panel stack"><div class="spread"><h3>Starting field</h3><span class="pill">Code '+c.id+'</span></div>'+
          '<p class="muted small">Share the code with friends. '+(c.type==='multi'?'Tour pros fill the field to sixteen when you start.':'Your commissioner starts the season when the roster is ready.')+'</p>'+
          htmlTable(['Golfer','Handicap'],active.map(p=>[esc(p.name),p.handicap]))+
          (owner?btn('Start season','start-season',{style:'primary',disabled:active.length<(c.format==='scramble'?4:2)}):'')+'</section>':'')+
        (c.status==='eventReady'?'<section class="panel dark stack"><div class="eyebrow">'+esc(plan.kind)+'</div><h2>'+esc(plan.name)+'</h2>'+
          '<p>'+plan.rounds+' '+(plan.rounds===1?'round':'rounds')+' · '+(c.type==='league'?c.holes:18)+' holes'+(plan.cut?' · Cut after round 2':'')+'</p>'+
          (owner?btn('Open event','start-event',{style:'gold'}):'<p class="muted">The commissioner will open this event.</p>')+'</section>':'')+
        (event?'<section class="panel stack"><div class="spread"><div><p class="eyebrow">'+esc(event.plan.kind)+'</p><h3>'+esc(event.plan.name)+'</h3></div>'+
          '<span class="pill">Round '+(c.round+1)+' / '+event.plan.rounds+'</span></div><p class="muted small">'+esc(event.course.name)+' · '+event.order.length+' holes</p>'+
          (c.type==='multi'&&event.plan.cut?'<p class="alert">Friends keep playing through the cut. The cut applies to NPC pros.</p>':'')+
          (c.status==='playing'?pendingCopy(c,uid()):'')+standingsTable(c)+
          (canPlay(c,uid())?btn(c.format==='scramble'?'Make your team shot':'Play or resume round','enter-event',{style:'primary',icon:'flag'}):'')+
          (completed&&owner?btn('Advance event','advance-comp',{style:'primary',icon:'right'}):'')+
          (completed&&c.history.at(-1)?'<h3>Official results</h3>'+resultsTable(c,c.history.at(-1))+(event.tiebreak?'<p class="tiny muted">Winner decided by scorecard countback.</p>':''):'')+'</section>':'')+
        (c.status==='seasonEnd'?'<section class="panel dark stack"><span class="eyebrow">Season champion</span><h2>'+esc(c.career[c.champion]?.name||'Season complete')+'</h2>'+
          (owner?btn('Start next season','start-season',{style:'gold'}):'')+'</section>':'')+
        '<div class="two-col"><section class="panel stack"><h3>Season standings</h3>'+htmlTable(['Golfer','Points'],Object.entries(c.points).sort((a,b)=>b[1]-a[1]).map(([id,points])=>[esc(c.career[id]?.name||id),points]))+'</section>'+
          '<section class="panel stack"><h3>'+ (c.type==='league'?'Career standings':'World rankings')+'</h3>'+htmlTable(['Rank','Golfer','Wins','Majors','Top 5','Top 10','Cuts','Season titles','Earnings','Scoring avg'],worldRank(c).map((s,i)=>[
            i+1,esc(s.name),s.wins,s.majors,s.top5,s.top10,s.cuts,s.champions,cash(s.earnings),s.rounds?(s.strokes/s.rounds).toFixed(1):'—'
          ]))+'</section></div>'+
        (c.format==='match'&&event?'<section class="panel stack"><h3>Head-to-head</h3>'+matchTable(c)+'</section>':'')+
        '<section class="panel stack"><h3>History</h3>'+historyHtml(c)+'</section>'+
        (owner&&c.type!=='solo'&&c.status!=='seasonEnd'?'<section class="panel stack"><h3>Commissioner</h3><p class="muted small">Remove a permanently inactive member to release the round gate. Their completed history remains visible.</p>'+
          active.filter(p=>p.id!==uid()).map(p=>'<div class="list-row"><b>'+esc(p.name)+'</b><button class="button mini danger" data-remove="'+esc(p.id)+'">Remove</button></div>').join('')+
          (c.removed.length?'<p class="muted tiny">Former members · '+esc(c.removed.map(p=>p.name).join(', '))+'</p>':'')+'</section>':'')+'</div>';
      listen('#start-season','click',e=>working(e.currentTarget,async()=>{draw(await store.alterCompetition(c.id,startSeason));},m=>toast(m)));
      listen('#start-event','click',e=>working(e.currentTarget,async()=>{
        const chosen=pickCourse(c,await poolFor(c));
        if(!chosen)throw Error('The scheduled course is unavailable.');
        draw(await store.alterCompetition(c.id,current=>startEvent(current,chosen)));
      }));
      listen('#enter-event','click',e=>working(e.currentTarget,()=>captureRound(c)));
      listen('#advance-comp','click',e=>working(e.currentTarget,async()=>{draw(await store.alterCompetition(c.id,advanceEvent));}));
      $$('[data-event]').forEach(b=>b.onclick=()=>{
        const x=c.history[Number(b.dataset.event)];
        modal(x.name,'<p class="muted">'+esc(x.course.name)+'</p>'+resultsTable(c,x));
      });
      $$('[data-remove]').forEach(b=>b.onclick=()=>{
        const p=c.members[b.dataset.remove],d=modal('Remove '+p.name+'?', '<p>They will lose access to future rounds in this competition. Their recorded results are preserved.</p>'+btn('Confirm removal','remove-confirm',{style:'danger'}));
        $('#remove-confirm').onclick=e=>working(e.currentTarget,async()=>{
          const course=event?await store.club(event.course.id,event.course.version):null;
          const results=c.status==='playing'&&course?ifReadyNpc(c,course):{};
          draw(await store.alterCompetition(c.id,current=>removeMember(current,p.id,results,course)));d.close();
        });
      });
      $$('[data-season]').forEach(b=>b.onclick=()=>working(b,async()=>{
        const season=await store.pastSeason(c.id,Number(b.dataset.season));
        if(!season)throw Error('This season archive is unavailable.');
        const d=modal('Season '+season.season,'<h3>Final standings</h3>'+
          htmlTable(['Golfer','Points'],Object.entries(season.points).sort((a,b)=>b[1]-a[1]).map(([id,n])=>[esc(c.career[id]?.name||id),n]))+
          '<h3>Events</h3>'+season.history.map(x=>'<details><summary>'+esc(x.name)+'</summary>'+resultsTable(c,x)+'</details>').join(''));
      }));
      $$('[data-rank]').forEach(b=>b.onclick=()=>{const s=c.career[b.dataset.rank];modal(s.name,htmlTable(['Season','Event','Rank'],s.rankingHistory.toReversed().map(h=>[h.season,h.event+1,h.rank])));});
    };
    draw(initial);
    stop=store.watchCompetition(id,current=>{
      if(!onEvent||current.updated!==onEvent.updated||current.status!==onEvent.status||current.round!==onEvent.round)draw(current);
    });
    retry().catch(()=>{});
  }
  return {clear,listing,detail,submit,retry};
}
function pendingCopy(c,uid){
  if(c.format==='scramble'){
    const st=scrambleState(c,uid);
    return '<p class="alert">'+(st.ball.done?'Your team finished this round.':('Team '+(st.team==='team-0'?'Pines':'Links')+' · Hole '+(st.ball.hole+1)+' · Team shot '+(st.ball.shot+1)))+'</p>'+
      '<p class="tiny muted">Every teammate plays from the same lie. After all submit, a holed shot wins, then the closest no-penalty shot.</p>'+
      '<p class="tiny muted">'+esc(st.players.filter(id=>!c.members[id].removed).map(id=>c.members[id].name+(st.ball.choices[id]?' ✓':' · waiting')).join(' / '))+'</p>';
  }
  const waiting=requiredPlayers(c).map(id=>({name:c.members[id].name,done:c.event.rows[id].rounds.length>c.round}));
  return '<div class="group">'+waiting.map(p=>'<span class="pill">'+esc(p.name)+' · '+(p.done?'Finished':'Waiting')+'</span>').join('')+'</div>'+
    (!canPlay(c,uid)?'<p class="alert">'+(c.event.rows[uid]?.cut?'Missed cut.':'Your score is in. The next round opens when all required players finish.')+'</p>':'');
}
function matchTable(c){
  const rows=Object.values(c.event.rows).filter(r=>r.rounds.length), pairs=[];
  rows.forEach((a,i)=>rows.slice(i+1).forEach(b=>{
    const match=matchup(a,b,c);
    pairs.push([esc(a.name),esc(b.name),match.holes,match.lead===0?'Tied':esc((match.lead>0?a.name:b.name)+' +'+Math.abs(match.lead))]);
  }));
  return htmlTable(['Golfer','Opponent','Holes','Result'],pairs);
}
function historyHtml(c){
  return (c.history.length?c.history.map((h,i)=>'<div class="list-row"><div><b>'+esc(h.name)+'</b><p class="tiny muted">'+esc(h.results.find(x=>x.rank===1)?.name||'')+'</p></div><button class="button mini" data-event="'+i+'">Results</button></div>').join(''):'<p class="muted small">Completed events appear here.</p>')+
    (c.archives.length?'<h3>Past seasons</h3>'+htmlTable(['Season','Champion','Events','Results'],c.archives.map(x=>[x.season,esc(c.career[x.champion]?.name||''),x.events,'<button class="button mini" data-season="'+x.season+'">Open</button>'])):'')+
    (worldRank(c).length?'<h3>Rank history</h3><div class="group">'+worldRank(c).slice(0,16).map(p=>'<button class="button mini" data-rank="'+esc(p.id)+'">'+esc(p.name)+'</button>').join('')+'</div>':'');
}
