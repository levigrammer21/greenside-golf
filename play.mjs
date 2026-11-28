import {BAG,clubById,preview,recommendation,activeHole,takeShot,relief,pickup,nextHole,relative,summarize} from './golf.mjs';
import {View,gameOverlay} from './render.mjs';
import {distance,clamp,mix,height,TYPES} from './courses.mjs';
import { $,btn,esc,modal,scoreCard,sound,toast,stats,yd,working } from './ui.mjs';

export function mountGame(container,{course,round,profile,outfit,audio,save,onComplete,onBack,onScramble}){
  const first=activeHole(round,course);
  container.innerHTML='<section class="immersive-frame">'+
    '<div class="in-play-header">'+btn('', 'exit-play',{icon:'left',style:'mini icon-button',label:'Leave round'})+
    '<div class="name"><b>'+esc(course.name)+'</b><small id="hole-head"></small></div>'+
    '<div class="navbox">'+btn('', 'score-play',{icon:'book',style:'mini icon-button',label:'Scorecard'})+
    btn('', 'options-play',{icon:'settings',style:'mini icon-button',label:'Round options'})+'</div></div>'+
    '<div class="stage"><canvas id="field" aria-label="Golf course. Tap to aim, pinch to zoom."></canvas><div class="chipbar" id="round-chips"></div>'+
    '<div class="trajectory-label" id="shot-result" role="status"></div><div class="zoom-tools">'+
    btn('＋','zoom-in',{label:'Zoom in'})+btn('−','zoom-out',{label:'Zoom out'})+btn('', 'refocus',{icon:'pin',label:'Frame ball and cup'})+
    '</div></div><div class="shotbar"><div class="club-choice">'+btn('−','club-down',{label:'Less club'})+btn('','club-select',{style:'club-current',label:'Select a club'})+
    btn('＋','club-up',{label:'More club'})+'</div><div class="power-pad" id="power" role="slider" tabindex="0" aria-label="Shot power. Pull backward to strike, or use arrow keys and Enter." aria-valuemin="0" aria-valuemax="100"><div class="fill" id="power-fill"></div><p id="power-text"></p></div>'+
    btn('','cancel-shot',{icon:'close',style:'icon-button',label:'Cancel pull'})+'</div></section>';
  let hole=first,rec=recommendation(course,hole,round.ball,round.conditions,profile,round.strokes);
  let club=rec.club,aim=rec.angle,power=rec.power,animation=null,dead=false,committing=false;
  let plan=null,pull=null,screenPoints=new Map(),focusBall=round.ball,skipGesture=false,dragStart=null;
  const field=$('#field'),pad=$('#power'), resultLabel=$('#shot-result');
  const view=new View(field,course,(ctx,z,t,v)=>{
    if(animation){
      const age=t-animation.t;
      const s=animation.result, flight=s.flight, roll=s.roll;
      let source, fraction;
      if(flight.length&&age<animation.flightMs){
        source=flight;fraction=clamp((age-85)/animation.flightMs,0,1);
        const step=fraction*(source.length-1),k=Math.floor(step),n=Math.min(k+1,source.length-1);
        animation.position=mix(source[k].p,source[n].p,step-k);
        animation.z=source[k].z+(source[n].z-source[k].z)*(step-k);
      }else{
        source=roll;fraction=clamp((age-animation.flightMs)/animation.rollMs,0,1);
        const step=(1-(1-fraction)**1.65)*(source.length-1),k=Math.floor(step),n=Math.min(k+1,source.length-1);
        animation.position=mix(source[k]||s.landing,source[n]||s.landing,step-k);
        animation.z=s.putt?0:Math.abs(Math.sin(fraction*16))*((1-fraction)**3)*2.4;
      }
      if(animation.trace.length<70&&age-animation.lastTrace>28){animation.trace.push(animation.position);animation.lastTrace=age;}
      if(distance(animation.position,focusBall)>30&&v.camera.z>.82&&age>170)
        v.set(animation.position[0],animation.position[1],v.goal.z);
      if(!animation.landed&&age>=animation.flightMs&&flight.length){
        animation.landed=true;sound(s.hazard.includes('Water')?'water':s.finalLie==='sand'?'sand':'land',audio);
      }
      if(age>animation.flightMs+animation.rollMs+70){
        finishAnimation(s);
      }
    }
    gameOverlay(ctx,z,t,v,{course,hole,ball:animation?.from||round.ball,aim,plan,outfit,animation,conditions:round.conditions});
  });
  function focus(instant=false){
    view.bearing=view.w<550&&view.h>view.w*1.12?-Math.PI/2-Math.atan2(hole.cup[1]-hole.tee[1],hole.cup[0]-hole.tee[0]):0;
    if(club==='PT')view.fit(round.ball,hole.cup,24,1.4,instant);
    else view.fit(round.ball,hole.cup,6,Math.min(.54,view.w/680),instant);
    focusBall=round.ball;
  }
  function update(recenter=false){
    const d=distance(round.ball,hole.cup),c=clubById(club),delta=height(course,hole.cup)-height(course,round.ball);
    plan=preview(course,round.ball,club,aim,power,round.conditions,profile);
    $('#hole-head').textContent='Hole '+(round.index+1)+' of '+round.order.length+' · Par '+hole.par+' · '+(hole.name||yd(distance(hole.tee,hole.cup)));
    const a=Math.round((round.conditions.angle+view.bearing)*180/Math.PI);
    $('#round-chips').innerHTML='<span class="chip"><b>'+(club==='PT'?(d*3).toFixed(1)+' ft':yd(d))+'</b> to pin</span>'+
      '<span class="chip"><b>'+round.strokes+'</b> '+(round.strokes===1?'stroke':'strokes')+'</span><span class="chip" title="'+esc(round.conditions.condition)+'"><span style="display:inline-block;transform:rotate('+a+'deg)">➜</span> '+round.conditions.speed+' mph</span>'+
      (Math.abs(delta)>.7&&club!=='PT'?'<span class="chip">'+(delta>0?'↑':'↓')+' '+Math.round(Math.abs(delta))+' yd elevation</span>':'');
    $('#club-select').innerHTML=esc(c.id)+'<small>'+esc(c.name)+'</small>';
    $('#club-down').disabled=BAG.indexOf(c)>=BAG.length-1||!!animation;
    $('#club-up').disabled=BAG.indexOf(c)===0||!!animation;
    const value=Math.round(power*100);
    $('#power-fill').style.width=value+'%';
    pad.setAttribute('aria-valuenow',value);
    const tap=club==='PT'&&d<=.38;
    $('#power-text').innerHTML=tap&&!pull?'<b>Tap to finish</b><span class="power-note">Inside tap-in range</span>':pull?'<b>'+value+'%</b><span class="power-note">'+(club==='PT'?(plan.carry*3).toFixed(1)+' ft roll':yd(plan.carry)+' carry')+'</span>':
      '<b>Pull back to '+(club==='PT'?'putt':'swing')+'</b><span class="power-note">'+(club==='PT'?'Tap the green to aim':'Tap the course to aim')+' · '+value+'% suggested</span>';
    if(recenter)focus();
  }
  function choose(id){
    if(animation||committing||round.pending)return;
    const switchView=(club==='PT')!==(id==='PT');
    club=id;const c=clubById(id),shoot=preview(course,round.ball,club,aim,1,round.conditions,profile);
    power=clamp(distance(round.ball,rec.target)/(shoot.carry||c.yd),.02,1);
    update(switchView);
  }
  $('#club-down').onclick=()=>choose(BAG[Math.min(BAG.length-1,BAG.findIndex(c=>c.id===club)+1)].id);
  $('#club-up').onclick=()=>choose(BAG[Math.max(0,BAG.findIndex(c=>c.id===club)-1)].id);
  $('#club-select').onclick=()=>{
    if(round.pending||animation)return;
    const d=modal('Golf bag','<div class="three-col">'+BAG.map(c=>'<button class="button mini" data-club="'+c.id+'">'+esc(c.id)+' · '+c.yd+' yd</button>').join('')+'</div>');
    d.querySelectorAll('[data-club]').forEach(b=>b.onclick=()=>{choose(b.dataset.club);d.close();});
  };
  $('#zoom-in').onclick=()=>view.zoom(1.27);
  $('#zoom-out').onclick=()=>view.zoom(.78);
  $('#refocus').onclick=()=>focus();
  $('#exit-play').onclick=()=>{if(!committing)onBack();};
  $('#score-play').onclick=()=>modal('Scorecard',round.cards.length?scoreCard(course.name,round.cards):'<p class="muted">Scores appear after each completed hole.</p>');
  $('#options-play').onclick=()=>{
    if(committing||animation||round.pending||onScramble)return;
    const d=modal('Round options','<p class="muted small">For an unplayable lie, return to the previous spot for one penalty stroke.</p><div class="actions">'+
      btn('Stroke and distance','relief',{style:'mini'})+btn('Pick up this hole','pickup',{style:'mini danger'})+'</div>');
    $('#relief').onclick=e=>working(e.currentTarget,async()=>{relief(round,course);await save(round);reset(true);d.close();});
    $('#pickup').onclick=e=>working(e.currentTarget,async()=>{
      pickup(round,course);await save(round);d.close();showHole();
    });
  };
  const pointer=(el,e)=>{const rect=el.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top];};
  field.addEventListener('pointerdown',e=>{
    if(animation||committing||round.pending)return;
    field.setPointerCapture(e.pointerId);screenPoints.set(e.pointerId,pointer(field,e));
    dragStart=screenPoints.size===1?pointer(field,e):null;
    if(screenPoints.size>1){cancel();skipGesture=true;}
    else skipGesture=false;
  });
  field.addEventListener('pointermove',e=>{
    if(!screenPoints.has(e.pointerId)||animation)return;
    const p=pointer(field,e),old=screenPoints.get(e.pointerId);
    if(screenPoints.size===2){
      const other=[...screenPoints].find(([k])=>k!==e.pointerId)[1];
      view.zoom(clamp(distance(p,other)/(distance(old,other)||1),.75,1.35),(p[0]+other[0])/2,(p[1]+other[1])/2);
      view.pan((p[0]-old[0])*.5,(p[1]-old[1])*.5);
    }else if(dragStart&&distance(p,dragStart)>7||skipGesture){
      skipGesture=true;view.pan(p[0]-old[0],p[1]-old[1]);
    }
    screenPoints.set(e.pointerId,p);
  });
  field.addEventListener('pointerup',e=>{
    if(!screenPoints.has(e.pointerId))return;
    screenPoints.delete(e.pointerId);
    if(skipGesture||screenPoints.size||animation||committing||round.pending)return;
    const target=view.world(...pointer(field,e)),d=distance(target,round.ball);
    if(d<.16)return;
    rec={...rec,target};aim=Math.atan2(target[1]-round.ball[1],target[0]-round.ball[0]);
    if(club==='PT')power=clamp(d/(preview(course,round.ball,club,aim,1,round.conditions,profile).carry||1),.01,1);
    update();
  });
  field.addEventListener('pointercancel',e=>screenPoints.delete(e.pointerId));
  field.addEventListener('wheel',e=>{e.preventDefault();view.zoom(e.deltaY>0?.90:1.11,...pointer(field,e));},{passive:false});
  const dragFactor=()=>((view.w<550?100:120)*(club==='PT'&&distance(round.ball,hole.cup)<4?4:1));
  pad.addEventListener('pointerdown',e=>{
    if(animation||committing||round.pending)return;
    if(pull){cancel();return;}
    pad.setPointerCapture(e.pointerId);pull={id:e.pointerId,x:e.clientX,y:e.clientY,prior:power};
    power=0;pad.classList.add('pulling');update();
  });
  pad.addEventListener('pointermove',e=>{
    if(pull?.id!==e.pointerId)return;
    const down=e.clientY-pull.y,up=-down;
    // Pull toward the player's screen edge. Upward pulls work when space below is limited.
    power=clamp(Math.max(down,up*.92)/dragFactor(),0,1);update();
  });
  pad.addEventListener('pointerup',e=>{
    if(pull?.id!==e.pointerId)return;
    if(club==='PT'&&distance(round.ball,hole.cup)<=.38){pull=null;pad.classList.remove('pulling');strike();return;}
    if(Math.abs(e.clientY-pull.y)<6&&club!=='PT'||Math.abs(e.clientY-pull.y)<2){cancel();return;}
    pull=null;pad.classList.remove('pulling');strike();
  });
  const cancel=()=>{
    if(pull)power=pull.prior;
    pull=null;pad.classList.remove('pulling');update();
  };
  pad.addEventListener('pointercancel',cancel);pad.addEventListener('lostpointercapture',()=>{if(pull)cancel();});
  pad.addEventListener('keydown',e=>{
    if(e.key==='Escape'){cancel();return;}
    const keys=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Enter',' '];
    if(!keys.includes(e.key))return;
    e.preventDefault();
    if(e.key==='Enter'||e.key===' ')strike();
    else if(!animation&&!round.pending){power=clamp(power+(e.key==='ArrowUp'||e.key==='ArrowRight'?.025:-.025),.01,1);update();}
  });
  $('#cancel-shot').onclick=()=>{cancel();toast('Pull canceled');};
  async function strike(){
    if(committing||animation||round.pending||dead)return;
    committing=true;
    const from=round.ball,previous=structuredClone(round);
    sound('swing',audio);
    try{
      const {result,shot}=takeShot(round,course,club,aim,power,profile);
      if(onScramble)await onScramble({finish:result.finish,holed:result.holed,penalty:result.penalty},shot);
      else await save(round);
      if(dead)return;
      const timing=result.putt?(distance(from,result.finish)<2?330:590):460;
      animation={from,t:performance.now(),position:from,z:0,trace:[from],lastTrace:0,
        result,flightMs:result.putt?0:Math.min(1450,530+result.carry*3.3),rollMs:timing,landed:false};
    }catch(e){Object.assign(round,previous);toast(e.message||'The shot could not be saved.');update();}
    finally{committing=false;}
  }
  function finishAnimation(result){
    animation=null;
    if(result.holed)sound('cup',audio);
    if(onScramble){onBack();return;}
    if(round.pending){showHole();return;}
    resultLabel.innerHTML='<span class="chip">'+esc(result.hazard||(result.tree?'Branches clipped · ':'')+yd(result.distance)+' · '+TYPES[result.finalLie])+'</span>';
    setTimeout(()=>{if(!dead&&resultLabel.isConnected)resultLabel.innerHTML='';},3300);
    reset(true);
  }
  function reset(animate){
    hole=activeHole(round,course);
    rec=recommendation(course,hole,round.ball,round.conditions,profile,round.strokes);
    club=rec.club;aim=rec.angle;power=rec.power;focus(!animate);update();
  }
  function showHole(){
    const h=round.cards.at(-1);
    if(!h)return;
    if(round.complete){
      const s=summarize(round.cards);
      const dialog=modal('Round complete',stats([['Strokes',s.strokes],['To par',relative(s.strokes-s.par)],['Putts',s.putts],['Holes',s.holes]])+
        (round.cards.some(x=>x.picked)?'<p class="alert">A hole was picked up. This scorecard is saved without an official course record.</p>':'')+
        scoreCard(round.courseName,round.cards)+btn('Finish round','finish-round',{style:'primary'}));
      const finish=()=>{dialog.close();onComplete(round);};
      $('#finish-round').onclick=finish;
      $('#close-dialog',dialog).onclick=finish;
      dialog.oncancel=e=>{e.preventDefault();finish();};
    }else{
      const dialog=modal('Hole '+(round.index+1)+' complete','<p>'+esc(h.name||'')+' · '+h.strokes+' strokes · '+relative(h.strokes-h.par)+'</p>'+
        btn('Next tee','next-hole',{style:'primary',icon:'right'}));
      $('#next-hole').onclick=e=>working(e.currentTarget,async()=>{
        nextHole(round,course);await save(round);dialog.close();reset(true);
      });
      dialog.addEventListener('cancel',e=>e.preventDefault());
      $('#close-dialog',dialog).style.display='none';
    }
  }
  view.onResize=()=>{if(!animation&&!committing){focus(true);update();}};
  focus(true);update();if(round.pending)showHole();
  return ()=>{dead=true;view.destroy();};
}
