import {ELEMENTS,SPECIES} from './content.mjs';
import {clamp,random} from './creatures.mjs';

export const BATTLE_SPEEDS=[
  {value:1,label:'1× · Standard',length:1840,gap:300},
  {value:2,label:'2× · Quick',length:1110,gap:205},
  {value:3,label:'3× · Fast',length:760,gap:140}
];
export const battlePace=speed=>BATTLE_SPEEDS.find(pace=>pace.value===speed)??BATTLE_SPEEDS[0];

export function battleTurn(before,after,events){
  const cast=after.lastCast;
  const actor=before.units.find(unit=>unit.id===cast?.id);
  const move=actor&&SPECIES[actor.species].moves[cast.slot];
  if(!move)return null;
  const direct=events.filter(entry=>entry.impact);
  const impacts=direct.map(event=>({...event}));
  for(const effect of events){
    if(!effect.impact&&['heal','damage'].includes(effect.kind)&&effect.amount>0)impacts.push({...effect,secondary:true});
  }
  return {
    actor,move,units:after.units,
    style:move.kind==='attack'?(move.magic?'spell':move.range?'shot':'strike'):move.kind,
    targets:[...new Set(direct.length?direct.map(entry=>entry.id):cast.targets)],
    impacts,critical:direct.some(entry=>entry.kind==='critical'),
    seed:after.seed+':'+before.step,winner:after.winner
  };
}

const wide=[[38,46],[33,80],[19,26],[11,54],[20,82]];
const narrow=[[34,61],[66,61],[16,84],[50,84],[84,84]];
export function battlePosition(unit,squadSize){
  const enemy=unit.side==='enemy';
  if(squadSize===1)return enemy?[74,45,65,27]:[26,65,34,72];
  const [x,y]=wide[unit.seat], [mx,my]=narrow[unit.seat];
  return enemy?[100-x,y-6,100-mx,100-my]:[x,y,mx,my];
}

const mix=(a,b,p)=>a+(b-a)*p;
const range=(p,start,end)=>clamp((p-start)/(end-start),0,1);
const ease=p=>1-(1-p)**3;
const back=p=>p*p;
const tau=2*Math.PI;
const pct=(v,m)=>clamp(v/m*100,0,100)+'%';
const color=(tone,alpha)=>tone+Math.round(clamp(alpha,0,1)*255).toString(16).padStart(2,'0');
const dot=(ctx,x,y,r,fill)=>{ctx.fillStyle=fill;ctx.fillRect(x-r/2,y-r/2,r,r);};

function ring(ctx,x,y,r,stroke,alpha,yScale=.42){
  ctx.beginPath();ctx.ellipse(x,y,Math.max(1,r),Math.max(1,r*yScale),0,0,tau);
  ctx.lineWidth=2;ctx.strokeStyle=color(stroke,alpha);ctx.stroke();
}
function line(ctx,points,stroke,width){
  ctx.beginPath();
  for(const [i,p] of points.entries())i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);
  ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
}
function bolt(ctx,from,to,light,dark,opacity){
  const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
  const points=[from];
  for(let i=1;i<9;i++){
    const p=i/9, offset=Math.sin(i*4.65)*Math.min(19,length*.16);
    points.push({x:mix(from.x,to.x,p)-dy/length*offset,y:mix(from.y,to.y,p)+dx/length*offset});
  }
  points.push(to);
  line(ctx,points,color(dark,opacity*.74),8);
  line(ctx,points,color(light,opacity),2.8);
}
function glyph(ctx,x,y,r,palette,progress,pointCount=6){
  ctx.save();ctx.translate(x,y);ctx.rotate(progress*.8);
  const points=Array.from({length:pointCount+1},(_,i)=>({x:Math.cos(tau*i/pointCount)*r,y:Math.sin(tau*i/pointCount)*r}));
  line(ctx,points,color(palette.light,.78*(1-progress*.5)),2);
  ring(ctx,0,0,r*.72,palette.color,.82,1);
  ctx.restore();
}

function travel(ctx,from,to,p,turn,palette){
  const progress=ease(p);
  const route=q=>({x:mix(from.x,to.x,q),y:mix(from.y,to.y,q)-Math.sin(q*Math.PI)*32});
  const center=route(progress);
  if(turn.move.element==='Lightning'&&turn.style==='spell'){
    bolt(ctx,from,center,palette.light,palette.dark,.93);
    return;
  }
  const trails=Array.from({length:10},(_,i)=>route(Math.max(0,progress-i*.032)));
  line(ctx,trails,color(palette.dark,.62),turn.style==='shot'?8:15);
  for(const [i,point] of trails.entries()){
    const core=1-i/trails.length;
    dot(ctx,point.x,point.y,(turn.style==='shot'?5:11)*core,color(palette.color,core));
    if(i%2===0)dot(ctx,point.x,point.y-6-i*.8,3,color(palette.light,core));
  }
  if(turn.style==='shot'){
    ctx.save();ctx.translate(center.x,center.y);ctx.rotate(Math.atan2(to.y-from.y,to.x-from.x));
    line(ctx,[{x:-16,y:0},{x:9,y:0},{x:3,y:-4}],palette.light,3);ctx.restore();
  }else{
    ring(ctx,center.x,center.y,14,palette.color,.8,1);
    dot(ctx,center.x,center.y,8,palette.light);
  }
}

function impactShape(ctx,at,from,p,turn,palette){
  const x=at.x,y=at.y,fade=1-p,scale=turn.critical?1.23:1;
  const radius=(22+42*ease(p))*scale;
  const spill=ctx.createRadialGradient(x,y,0,x,y,radius);
  spill.addColorStop(0,color(palette.light,.61*fade*fade));
  spill.addColorStop(.42,color(palette.color,.27*fade));
  spill.addColorStop(1,color(palette.dark,0));
  ctx.fillStyle=spill;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  if(turn.style==='heal'||turn.style==='shield'){
    const r=(19+ease(p)*32)*scale;
    ring(ctx,x,y+22,r,palette.color,fade*.92);
    glyph(ctx,x,y,r*.73,palette,p,turn.style==='shield'?6:8);
    if(turn.style==='heal'){
      line(ctx,[{x:x-12,y:y-9-p*23},{x:x+12,y:y-9-p*23}],color(palette.light,fade),4);
      line(ctx,[{x,y:y-21-p*23},{x,y:y+3-p*23}],color(palette.light,fade),4);
    }
    return;
  }
  if(turn.style==='strike'){
    const theta=Math.atan2(y-from.y,x-from.x);
    ctx.save();ctx.translate(x,y);ctx.rotate(theta-Math.PI/5);
    for(let i=0;i<3;i++){
      ctx.beginPath();ctx.ellipse(-11+i*12,0,(21+14*p)*scale,(30+15*p)*scale,0,-1.05,1.05);
      ctx.strokeStyle=color(i===1?palette.light:palette.color,fade);ctx.lineWidth=i===1?4:2;ctx.stroke();
    }
    ctx.restore();
  }
  if(turn.move.element==='Lightning'){
    bolt(ctx,{x:x+16,y:y-66},{x,y:y+10},palette.light,palette.dark,fade);
  }else if(turn.move.element==='Water'){
    ring(ctx,x,y+12,22+39*ease(p),palette.light,fade,.58);
    ring(ctx,x,y+18,17+32*ease(p),palette.color,fade,.42);
  }else if(turn.move.element==='Earth'){
    for(let i=0;i<5;i++){
      const d=(i-2)*13*ease(p);
      line(ctx,[{x,y:y+22},{x:x+d*.52,y:y+25-i*2},{x:x+d,y:y+35-i*3}],color(palette.light,fade),2);
    }
  }else if(turn.move.element==='Nature'){
    for(let i=0;i<3;i++){
      const d=(i-1)*19*ease(p);
      line(ctx,[{x:x+d*1.4,y:y+32},{x:x+d*.5,y:y+12},{x:x+d,y:y+3-36*p}],color(palette.light,fade),3);
    }
  }else if(turn.move.element==='Dark'){
    glyph(ctx,x,y,18+29*ease(p),palette,p,8);
    ring(ctx,x,y,18+35*p,palette.dark,fade*.9,1);
  }else{
    ring(ctx,x,y+9,16+46*ease(p),palette.color,fade*.88,.7);
    ring(ctx,x,y+9,8+29*ease(p),palette.light,fade*.66,.62);
  }
}
function sparks(ctx,at,p,palette,seeds,turn){
  const fade=1-p;
  for(const part of seeds){
    const travel=part.distance*ease(p), x=at.x+Math.cos(part.angle)*travel;
    const y=at.y+Math.sin(part.angle)*travel+(turn.style==='heal'?-37:18)*p*p;
    dot(ctx,x,y,part.size*fade+.8,color(part.bright?palette.light:palette.color,fade));
  }
}
function updateMeters(node,unit){
  for(const [key,value,max] of [['health',unit.hp,unit.stats.health],['energy',unit.energy,100]]){
    const bar=node.querySelector('.cf-progress.'+key);
    if(bar){bar.firstElementChild.style.width=pct(value,max);bar.setAttribute('aria-valuenow',Math.round(value));}
  }
  const hp=node.querySelector('.cf-unit-hp');
  if(hp)hp.textContent=Math.round(unit.hp)+' HP'+(unit.shield?' · '+unit.shield+' shield':'');
}
function floatText(stage,spot,event,spread){
  const labels={miss:'Miss',shield:'Shield '+event.amount,heal:'+'+event.amount+' HP'};
  const text=labels[event.kind]??(event.absorbed&&!event.amount?'Blocked':(event.kind==='critical'?'Crit ':'')+'−'+event.amount);
  if(event.secondary&&!event.amount)return;
  const float=document.createElement('span');float.className='cf-hit-number '+event.kind;
  float.textContent=text;
  float.style.left=clamp(spot.x,28,stage.clientWidth-28)+'px';
  float.style.top=clamp(spot.y-23-spread*18,31,stage.clientHeight-34)+'px';
  float.setAttribute('aria-hidden','true');stage.append(float);
}

export function playBattleScene(stage,turn,{speed,onWindup,onImpact,onFinish}){
  const pace=battlePace(speed);
  const nodes=new Map([...stage.querySelectorAll('[data-unit]')].map(node=>[node.dataset.unit,node]));
  const actor=nodes.get(turn.actor.id)?.querySelector('.cf-figure');
  const canvas=stage.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const style=turn.style, attack=style==='strike'||style==='shot'||style==='spell';
  const pal=style==='heal'?{light:'#dcffb4',color:'#76db9a',dark:'#3e857b'}:ELEMENTS[turn.move.element];
  const rand=random(turn.seed);
  const particles=Array.from({length:turn.critical?26:18},()=>({
    angle:rand()*tau,distance:22+rand()*48,size:2+rand()*6,bright:rand()>.59
  }));
  const targetNodes=turn.targets.map(id=>nodes.get(id)).filter(Boolean);
  const outcome=new Map(turn.units.map(unit=>[unit.id,unit]));
  let start=null,frame,done=false,landed=false,secondary=false,area,points;
  function position(){
    const rect=stage.getBoundingClientRect();
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));
    ctx.setTransform(dpr,0,0,dpr,0,0);
    area=rect;
    // Layout centers use the field coordinates so transforms on sprites do not shift effects.
    points=new Map([...nodes].map(([id,node])=>{
      const n=node.getBoundingClientRect(), visual=node.querySelector('.cf-figure');
      return [id,{x:n.left+n.width/2-rect.left,y:n.top+visual.offsetHeight*.52-rect.top}];
    }));
  }
  position();
  const resize=new ResizeObserver(position);resize.observe(stage);
  stage.classList.add('playing');
  stage.style.setProperty('--effect-life',Math.round(pace.length*.49)+'ms');
  const attackTarget=targetNodes[0]?.dataset.unit??turn.actor.id;
  const primary=turn.impacts.filter(event=>!event.secondary);
  const aftermath=turn.impacts.filter(event=>event.secondary);
  const type=style==='heal'||style==='shield'?style:primary.length&&primary.every(event=>event.kind==='miss')?'miss':turn.critical?'critical':'hit';
  const end=()=>{
    if(done)return;
    done=true;cancelAnimationFrame(frame);resize.disconnect();
    stage.classList.remove('playing');stage.removeAttribute('aria-busy');actor?.style.removeProperty('transform');
    stage.style.removeProperty('--effect-life');ctx.clearRect(0,0,area.width,area.height);
    stage.querySelectorAll('.cf-hit-number').forEach(node=>node.remove());
    stage.querySelectorAll('.cf-recoil,.cf-faint,.cf-support,.cf-miss').forEach(node=>node.classList.remove('cf-recoil','cf-faint','cf-support','cf-miss'));
  };
  const paint=t=>{
    if(start===null)start=t;
    const p=clamp((t-start)/pace.length,0,1), hit=.50;
    const from=points.get(turn.actor.id), to=points.get(attackTarget)??from;
    if(!from){end();onFinish();return;}
    ctx.clearRect(0,0,area.width,area.height);
    if(!reduced){
      const wind=range(p,0,.27), settle=range(p,.62,.93);
      if(actor){
        let x=0,y=0,shape=1;
        if(style==='strike'){
          const dash=range(p,.24,hit), dx=to.x-from.x,dy=to.y-from.y,dist=Math.hypot(dx,dy)||1;
          const go=Math.max(0,dist-28)/dist*ease(dash)*(1-ease(settle));
          x=dx*go-dx/dist*10*wind*(1-dash);
          y=dy*go-Math.sin(dash*Math.PI)*23*(1-settle);
          shape=1-.15*wind*(1-dash)+.10*Math.sin(dash*Math.PI);
        }else{
          y=-10*Math.sin(Math.PI*range(p,0,.84));shape=1+.1*Math.sin(Math.PI*range(p,0,.85));
        }
        actor.style.transform='translate('+x+'px,'+y+'px) scale('+shape+')';
      }
      if(p<hit){
        ring(ctx,from.x,from.y+28,14+wind*26,pal.color,.56*(1-range(p,.32,hit)));
        if(style==='spell'||style==='shield')glyph(ctx,from.x,from.y,12+wind*22,pal,wind);
        if(attack&&style!=='strike'&&p>.21)for(const id of turn.targets){
          const point=points.get(id);if(point)travel(ctx,from,point,range(p,.21,hit),turn,pal);
        }
      }else if(p<.91){
        const burst=range(p,hit,.91);
        for(const id of turn.targets){
          const point=points.get(id);
          if(!point||primary.some(event=>event.id===id&&event.kind==='miss'))continue;
          impactShape(ctx,point,from,burst,turn,pal);sparks(ctx,point,burst,pal,particles,turn);
        }
      }
    }
    if(p>=hit&&!landed){
      landed=true;
      const count=new Map();
      for(const impact of primary){
        const point=points.get(impact.id), node=nodes.get(impact.id);
        if(!point||!node)continue;
        floatText(stage,point,impact,count.get(impact.id)??0);count.set(impact.id,(count.get(impact.id)??0)+1);
        node.classList.add(attack?(impact.kind==='miss'?'cf-miss':'cf-recoil'):'cf-support');
      }
      for(const [id,node] of nodes){
        const unit=outcome.get(id);
        if(!unit)continue;
        updateMeters(node,unit);
        if(!unit.hp&&!node.classList.contains('fallen'))node.classList.add('cf-faint');
      }
      onImpact(type,turn.move.element);
    }
    if(p>.67&&!secondary){
      secondary=true;
      for(const event of aftermath){const point=points.get(event.id);if(point)floatText(stage,point,event,1);}
    }
    if(p>=1){end();onFinish();}
    else frame=requestAnimationFrame(paint);
  };
  onWindup(style,turn.move.element);
  frame=requestAnimationFrame(paint);
  return end;
}
