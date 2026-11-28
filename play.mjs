import {BAG,clubById,preview,puttSway,recommendation,activeHole,takeShot,relief,pickup,nextHole,relative,summarize} from './golf.mjs?v=1.2.0';
import {View,gameOverlay,courseMapOverlay,golferPosition,airbornePoint} from './render.mjs?v=1.2.0';
import {distance,clamp,mix,height,surface,TYPES} from './courses.mjs?v=1.2.0';
import { $,btn,esc,modal,scoreCard,sound,toast,stats,yd,working } from './ui.mjs?v=1.2.0';

export function mountGame(container,{course,round,profile,outfit,audio,save,onComplete,onBack,onScramble}){
  const first=activeHole(round,course);
  container.innerHTML='<section class="immersive-frame">'+
    '<div class="in-play-header">'+btn('', 'exit-play',{icon:'left',style:'mini icon-button',label:'Leave round'})+
    '<div class="name"><b>'+esc(course.name)+'</b><small id="hole-head"></small></div>'+
    '<div class="navbox">'+btn('', 'score-play',{icon:'book',style:'mini icon-button',label:'Scorecard'})+
    btn('', 'options-play',{icon:'settings',style:'mini icon-button',label:'Round options'})+'</div></div>'+
    '<div class="stage" id="golf-stage"><canvas id="field" tabindex="0" aria-label="Golf course. Pull back from your golfer to swing. Keyboard arrows aim and set power, Enter hits the ball."></canvas>'+
    '<span class="golfer-spot" id="golfer-spot" aria-hidden="true" hidden></span><div class="chipbar" id="round-chips"></div>'+
    '<div class="trajectory-label" id="shot-result" role="status"></div><div class="zoom-tools">'+
    btn('', 'course-view',{icon:'map',label:'View the whole course'})+btn('＋','zoom-in',{label:'Zoom in'})+btn('−','zoom-out',{label:'Zoom out'})+btn('', 'refocus',{icon:'pin',label:'Frame ball and cup'})+
    '</div></div><div class="shotbar"><div class="club-choice">'+btn('−','club-down',{label:'Less club'})+btn('','club-select',{style:'club-current',label:'Select a club'})+
    btn('＋','club-up',{label:'More club'})+'</div><p class="swing-info" id="swing-info"></p></div></section>';
  let hole=first,rec=recommendation(course,hole,round.ball,round.conditions,profile,round.strokes);
  let club=rec.club,aim=rec.angle,power=rec.power,animation=null,dead=false,committing=false;
  let plan=null,pull=null,dragStart=null,moved=false,pinching=false,keyboardSince=null,viewingMap=false;
  let shownPutt=null;
  let greenView=surface(course,round.ball)==='green',playCamera=null;
  const screenPoints=new Map();
  const field=$('#field'),stage=$('#golf-stage'),spot=$('#golfer-spot'),resultLabel=$('#shot-result');
  const view=new View(field,course,(ctx,z,t,v)=>{
    if(animation){
      const age=t-animation.t;
      const s=animation.result, flight=s.flight, roll=s.roll;
      let source, fraction;
      if(flight.length&&age<animation.flightMs){
        source=flight;fraction=clamp((age-65)/(animation.flightMs-65),0,1);
        const step=fraction*(source.length-1),k=Math.floor(step),n=Math.min(k+1,source.length-1);
        animation.position=mix(source[k].p,source[n].p,step-k);
        animation.z=source[k].z+(source[n].z-source[k].z)*(step-k);
      }else{
        source=roll;fraction=clamp((age-animation.flightMs)/animation.rollMs,0,1);
        const step=(1-(1-fraction)**1.65)*(source.length-1),k=Math.floor(step),n=Math.min(k+1,source.length-1);
        animation.position=mix(source[k]||s.landing,source[n]||s.landing,step-k);
        animation.z=s.putt?0:s.impact?(flight.at(-1)?.z||0)*(1-fraction)**3:
          Math.abs(Math.sin(fraction*16))*((1-fraction)**3)*(s.landingLie==='green'?.8:1.8);
      }
      if(animation.trace.length<70&&age-animation.lastTrace>28){
        animation.trace.push(airbornePoint(v,animation.position,animation.z));animation.lastTrace=age;
      }
      const [x,y]=v.screen(animation.position);
      if(age>170&&(x<36||x>v.w-42||y<52||y>v.h-35)){
        v.set(animation.position[0],animation.position[1],v.goal.z);
      }
      if(!animation.landed&&age>=animation.flightMs&&flight.length){
        animation.landed=true;
        sound(s.tree?'tree':s.impact?'rock':s.landingLie==='water'?'water':s.landingLie==='sand'?'sand':s.landingLie==='green'?'green':'land',audio);
      }
      if(age>animation.flightMs+animation.rollMs+70){
        finishAnimation(s);
      }
    }
    spot.hidden=!!animation||viewingMap||committing||round.pending;
    if(viewingMap){courseMapOverlay(ctx,course,z,hole,v.bearing);return;}
    if(!spot.hidden){
      const [x,y]=v.screen(golferPosition(round.ball,aim,z));
      spot.style.left=x+'px';spot.style.top=y+'px';
    }
    if(plan?.putt){
      shownPutt=puttRelease(t);
      plan=aimPreview(shownPutt.angle,shownPutt.power);
    }
    gameOverlay(ctx,z,t,v,{course,hole,ball:animation?.from||round.ball,aim,plan,outfit,animation,
      putting:club==='PT',greenView,holed:round.pending&&!animation,
      pulling:plan?{power}:null,conditions:round.conditions});
  });
  function focus({instant=false,newScale=false}={}){
    if(viewingMap){view.bearing=view.h>view.w*1.22?-Math.PI/2:0;view.map(instant);return;}
    const firstTarget=hole.route?.find(p=>distance(hole.tee,p)>130)||hole.cup;
    view.bearing=view.w<550&&view.h>view.w*1.12?-Math.PI/2-Math.atan2(firstTarget[1]-hole.tee[1],firstTarget[0]-hole.tee[0]):0;
    const ball=round.ball,goal=greenView?hole.cup:rec.target;
    const [dx,dy]=view.rotate(goal[0]-ball[0],goal[1]-ball[1],view.bearing);
    const room=clamp(view.h*.25,94,158);
    let z=view.goal.z;
    if(newScale){
      z=greenView?clamp(Math.min((view.w-68)/37,(view.h-104)/37),2,18):
        clamp(Math.min((view.w-67)/(Math.abs(dx)+34),(view.h-room-43)/(Math.abs(dy)+24)),.38,5.5);
    }
    // Move the camera between lies while keeping the current scale.
    const x=clamp(view.w/2-dx*z/2,45,view.w-45);
    const y=clamp(greenView||dy>0?view.h/2-dy*z/2:view.h-room,72,view.h-room);
    const [ox,oy]=view.rotate((x-view.w/2)/z,(y-view.h/2)/z,-view.bearing);
    view.set(ball[0]-ox,ball[1]-oy,z,instant);
  }
  function aimPreview(angle,power){
    return preview(course,round.ball,club,angle,power,round.conditions,profile,hole.cup,true);
  }
  function puttRelease(now){
    const since=pull?.since??keyboardSince??now;
    const sway=puttSway(distance(round.ball,hole.cup),now-since,profile);
    return {angle:aim+sway,power};
  }
  function update(){
    const d=distance(round.ball,hole.cup),c=clubById(club),delta=height(course,hole.cup)-height(course,round.ball);
    const previewing=!viewingMap&&(pull?.active||keyboardSince!==null)&&power>0;
    if(previewing){
      const angle=club==='PT'?puttRelease(performance.now()).angle:aim;
      plan=aimPreview(angle,power);
    }else{
      plan=null;shownPutt=null;
    }
    stage.dataset.swingState=plan?'pulling':'idle';
    $('#hole-head').textContent='Hole '+(round.index+1)+' of '+round.order.length+' · Par '+hole.par+' · '+(hole.name||yd(distance(hole.tee,hole.cup)));
    const a=Math.round((round.conditions.angle+view.bearing)*180/Math.PI);
    $('#round-chips').innerHTML='<span class="chip"><b>'+(club==='PT'?(d*3).toFixed(1)+' ft':yd(d))+'</b> to '+(club==='PT'?'cup':'pin')+'</span>'+
      '<span class="chip"><b>'+round.strokes+'</b> '+(round.strokes===1?'stroke':'strokes')+'</span><span class="chip" title="'+esc(round.conditions.condition)+'"><span style="display:inline-block;transform:rotate('+a+'deg)">➜</span> '+round.conditions.speed+' mph</span>'+
      (Math.abs(delta)>.7&&club!=='PT'?'<span class="chip">'+(delta>0?'↑':'↓')+' '+Math.round(Math.abs(delta))+' yd elevation</span>':'');
    $('#club-select').innerHTML=esc(c.id)+'<small>'+esc(c.name)+'</small>';
    $('#club-down').disabled=BAG.indexOf(c)>=BAG.length-1||!!animation;
    $('#club-up').disabled=BAG.indexOf(c)===0||!!animation;
    const tap=club==='PT'&&d<=.38;
    const msg=$('#swing-info');
    if(viewingMap)msg.textContent='Course map · Drag to pan';
    else if(plan)msg.innerHTML='<b>'+Math.round(power*100)+'%</b> · '+(plan.putt?(plan.carry*3).toFixed(1)+' ft roll':yd(plan.carry)+' carry')+
      (plan.treeRisk?' · <b class="tree-risk">'+plan.treeRisk+'% '+(course.theme==='arctic'?'obstacle':'tree')+' risk</b>':!plan.putt&&plan.holed?' · On cup line':'');
    else if(tap)msg.textContent='Tap your golfer to putt';
    else msg.textContent=club==='PT'?'Pull back and time the release':'Pull back from your golfer';
  }
  function choose(id){
    if(animation||committing||round.pending)return;
    cancelPull();
    club=id;const c=clubById(id),shoot=preview(course,round.ball,club,aim,1,round.conditions,profile);
    power=clamp(distance(round.ball,rec.target)/(shoot.carry||c.yd),.02,1);
    update();
  }
  $('#club-down').onclick=()=>choose(BAG[Math.min(BAG.length-1,BAG.findIndex(c=>c.id===club)+1)].id);
  $('#club-up').onclick=()=>choose(BAG[Math.max(0,BAG.findIndex(c=>c.id===club)-1)].id);
  $('#club-select').onclick=()=>{
    if(round.pending||animation)return;
    const d=modal('Golf bag','<div class="three-col">'+BAG.map(c=>'<button class="button mini" data-club="'+c.id+'">'+esc(c.id)+' · '+c.yd+' yd</button>').join('')+'</div>');
    d.querySelectorAll('[data-club]').forEach(b=>b.onclick=()=>{choose(b.dataset.club);d.close();});
  };
  $('#zoom-in').onclick=()=>{cancelPull();view.zoom(1.27);};
  $('#zoom-out').onclick=()=>{cancelPull();view.zoom(.78);};
  function setMap(enabled){
    cancelPull();
    if(enabled)playCamera={...view.goal,bearing:view.bearing};
    viewingMap=enabled;
    const button=$('#course-view'),label=enabled?'Return to the current hole':'View the whole course';
    button.setAttribute('aria-label',label);button.title=label;button.setAttribute('aria-pressed',String(enabled));
    if(!enabled&&playCamera){
      view.bearing=playCamera.bearing;
      view.set(playCamera.x,playCamera.y,playCamera.z,true);
      playCamera=null;
    }else focus({instant:true,newScale:true});
    update();
  }
  $('#course-view').onclick=()=>{if(!animation&&!committing)setMap(!viewingMap);};
  $('#refocus').onclick=()=>{
    if(animation||committing)return;
    if(viewingMap)setMap(false);
    else{cancelPull();focus({newScale:true});}
  };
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
  const pointer=e=>{const rect=field.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top];};
  const pullThreshold=7;
  const shortTap=()=>club==='PT'&&distance(round.ball,hole.cup)<=.38;
  function cancelPull(){
    if(pull){aim=pull.aim;power=pull.power;}
    pull=null;keyboardSince=null;update();
  }
  function pullAt(p){
    const dx=p[0]-pull.from[0],dy=p[1]-pull.from[1],length=Math.hypot(dx,dy);
    pull.active=length>=pullThreshold;
    if(pull.active){
      pull.dragged=true;
      pull.since??=performance.now();
      const [a,b]=view.rotate(-dx,-dy,-view.bearing);
      aim=Math.atan2(b,a);
      const cap=club==='PT'?clamp((distance(round.ball,hole.cup)+4)/22,.22,1):1;
      const room=Math.max(pull.from[1],view.h-pull.from[1],pull.from[0],view.w-pull.from[0]);
      const full=clamp(room*.43,99,139);
      power=clamp((length-4)/full,.012,1)*cap;
    }else pull.since=null;
    update();
  }
  function aimAt(point){
    const target=view.world(...point);
    if(distance(target,round.ball)<.1)return;
    aim=Math.atan2(target[1]-round.ball[1],target[0]-round.ball[0]);
    update();
  }
  field.addEventListener('pointerdown',e=>{
    if(animation||committing||round.pending||e.pointerType==='mouse'&&e.button!==0)return;
    const p=pointer(e);
    field.setPointerCapture(e.pointerId);screenPoints.set(e.pointerId,p);
    if(screenPoints.size>1){
      cancelPull();pinching=true;dragStart=null;return;
    }
    dragStart=p;moved=false;pinching=false;keyboardSince=null;
    const golfer=view.screen(golferPosition(round.ball,aim,view.camera.z)),ball=view.screen(round.ball);
    if(!viewingMap&&Math.min(distance(p,golfer),distance(p,ball))<=30){
      view.goal={...view.camera};
      pull={id:e.pointerId,from:p,aim,power,active:false};
    }
    update();
  });
  field.addEventListener('pointermove',e=>{
    if(!screenPoints.has(e.pointerId)||animation)return;
    const p=pointer(e),old=screenPoints.get(e.pointerId);
    if(screenPoints.size===2){
      const other=[...screenPoints].find(([id])=>id!==e.pointerId)[1];
      view.zoom(clamp(distance(p,other)/(distance(old,other)||1),.75,1.35),(p[0]+other[0])/2,(p[1]+other[1])/2);
      view.pan((p[0]-old[0])*.5,(p[1]-old[1])*.5);
    }else if(pull?.id===e.pointerId){
      pullAt(p);
    }else if(pinching||moved||dragStart&&distance(p,dragStart)>7){
      moved=true;view.pan(p[0]-old[0],p[1]-old[1]);
    }
    screenPoints.set(e.pointerId,p);
  });
  field.addEventListener('pointerup',e=>{
    if(!screenPoints.has(e.pointerId))return;
    screenPoints.delete(e.pointerId);
    if(pull?.id===e.pointerId){
      const point=pointer(e);
      pullAt(point);
      if(pull.active||(!pull.dragged&&shortTap())){
        // Lock in the guide the player saw, including the pace of that frame.
        const timing=club==='PT'&&pull.active?(shownPutt??puttRelease(performance.now())):null;
        pull=null;update();strike(timing);
      }else{
        const tappedCup=club==='PT'&&!pull.dragged&&distance(point,view.screen(hole.cup))<=10;
        cancelPull();
        if(tappedCup)aimAt(view.screen(hole.cup));
      }
      return;
    }
    if(viewingMap||pinching||moved||screenPoints.size||animation||committing||round.pending)return;
    const point=pointer(e),cupPoint=view.screen(hole.cup);
    aimAt(club==='PT'&&distance(point,cupPoint)<=10?cupPoint:point);
  });
  const interrupt=e=>{
    screenPoints.delete(e.pointerId);
    if(pull?.id===e.pointerId)cancelPull();
  };
  field.addEventListener('pointercancel',interrupt);
  field.addEventListener('lostpointercapture',interrupt);
  field.addEventListener('wheel',e=>{
    e.preventDefault();cancelPull();view.zoom(e.deltaY>0?.90:1.11,...pointer(e));
  },{passive:false});
  field.addEventListener('keydown',e=>{
    if(e.key==='Escape'){cancelPull();return;}
    if(viewingMap||committing||animation||round.pending||pull)return;
    if(['Enter',' '].includes(e.key)){
      e.preventDefault();
      const timing=club==='PT'&&keyboardSince!==null?(shownPutt??puttRelease(performance.now())):null;
      keyboardSince=null;update();strike(timing);return;
    }
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();keyboardSince??=performance.now();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')aim+=e.key==='ArrowRight'?.045:-.045;
    else power=clamp(power+(e.key==='ArrowUp'?.025:-.025),.01,1);
    update();
  });
  async function strike(timing){
    if(committing||animation||round.pending||dead)return;
    committing=true;
    const from=round.ball,previous=structuredClone(round);
    const group=clubById(club).skill;
    sound(club==='PT'?'putt':group==='Driving'||group==='Woods'?'drive':group==='Wedges'?'wedge':'iron',audio);
    try{
      const {result,shot}=takeShot(round,course,club,timing?.angle??aim,timing?.power??power,profile);
      if(onScramble)await onScramble({finish:result.finish,holed:result.holed,penalty:result.penalty},shot);
      else await save(round);
      if(dead)return;
      const rollMs=result.putt?(distance(from,result.finish)<2?330:590):460;
      animation={from,t:performance.now(),position:from,z:0,trace:[from],lastTrace:0,
        result,flightMs:result.putt?0:Math.min(1450,425+distance(from,result.landing)*3.7),rollMs,landed:false};
    }catch(e){Object.assign(round,previous);toast(e.message||'The shot could not be saved.');update();}
    finally{committing=false;}
  }
  function finishAnimation(result){
    animation=null;
    if(result.holed)sound('cup',audio);
    else if(result.hazard.startsWith('Water')&&result.landingLie!=='water')sound('water',audio);
    if(onScramble){onBack();return;}
    if(round.pending){showHole();return;}
    const hit=result.tree?'Branches clipped · ':result.impact?'Obstacle hit · ':'';
    resultLabel.innerHTML='<span class="chip">'+esc(result.hazard||hit+yd(result.distance)+' · '+TYPES[result.finalLie])+'</span>';
    setTimeout(()=>{if(!dead&&resultLabel.isConnected)resultLabel.innerHTML='';},3300);
    reset(true);
  }
  function reset(animate){
    const previousHole=hole,wasGreen=greenView;
    hole=activeHole(round,course);
    greenView=surface(course,round.ball)==='green';
    rec=recommendation(course,hole,round.ball,round.conditions,profile,round.strokes);
    club=rec.club;aim=rec.angle;power=rec.power;pull=null;keyboardSince=null;
    focus({instant:!animate,newScale:hole!==previousHole||greenView!==wasGreen});update();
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
  let viewport=[view.w,view.h];
  view.onResize=()=>{
    if(view.w===viewport[0]&&view.h===viewport[1])return;
    const newScale=view.w!==viewport[0];
    viewport=[view.w,view.h];playCamera=null;
    if(!animation&&!committing){cancelPull();focus({instant:true,newScale});update();}
  };
  focus({instant:true,newScale:true});update();if(round.pending)showHole();
  return ()=>{dead=true;view.destroy();};
}
