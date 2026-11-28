import {STYLES,hash,rng,distance,clamp,mix,height,slope,surface} from './courses.mjs?v=1.1.1';
const TWO=Math.PI*2;
const colors={sand:'#e6c894',dirt:'#aa8561',path:'#c5b99a',flower:'#6a864c',tee:'#92b666',ob:'#313b30'};
const worldCache=new WeakMap();
export const OBJECTS={oak:'Oak',pine:'Pine',palm:'Palm',cypress:'Cypress',bloom:'Flowering tree',bush:'Shrub',flowers:'Azaleas',rock:'Boulder',bridge:'Bridge',fence:'Fence',bench:'Bench',clubhouse:'Clubhouse',shelter:'Shelter',markers:'Tee markers',flag:'Flag'};
function disc(ctx,x,y,r,fill){
  ctx.beginPath();ctx.arc(x,y,Math.max(.05,r),0,TWO);ctx.fillStyle=fill;ctx.fill();
}
function ellipse(ctx,x,y,rx,ry,angle,fill){
  ctx.beginPath();ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),angle,0,TWO);ctx.fillStyle=fill;ctx.fill();
}
function line(ctx,a,b,stroke,width){
  ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
}
function shape(ctx,item,paint,expand=0,shift=0){
  if(item.outline){
    ctx.beginPath();
    for(const [i,[x,y]] of item.outline.entries()){
      if(i===0)ctx.moveTo(x,y+shift);else ctx.lineTo(x,y+shift);
    }
    ctx.closePath();
    if(expand){ctx.strokeStyle=paint;ctx.lineWidth=2*expand;ctx.lineJoin='round';ctx.stroke();}
    ctx.fillStyle=paint;ctx.fill();
    return;
  }
  const pts=item.pts;
  if(pts){
    if(item.widths){
      const left=[],right=[];
      for(let i=0;i<pts.length;i++){
        const p=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
        const dx=b[0]-a[0],dy=b[1]-a[1],w=(item.widths[i]+expand)/(Math.hypot(dx,dy)||1);
        left.push([p[0]-dy*w,p[1]+dx*w+shift]);right.push([p[0]+dy*w,p[1]-dx*w+shift]);
      }
      ctx.beginPath();ctx.moveTo(...left[0]);
      for(const p of left.slice(1))ctx.lineTo(...p);
      for(const p of right.reverse())ctx.lineTo(...p);
      ctx.closePath();ctx.fillStyle=paint;ctx.fill();
      for(const i of [0,pts.length-1])disc(ctx,pts[i][0],pts[i][1]+shift,item.widths[i]+expand,paint);
      return;
    }
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]+shift);
    for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]+shift);
    if(pts.length===1)disc(ctx,pts[0][0],pts[0][1]+shift,item.r+expand,paint);
    else{ctx.strokeStyle=paint;ctx.lineWidth=Math.max(.1,(item.r+expand)*2);ctx.stroke();}
  }else ellipse(ctx,item.p[0],item.p[1]+shift,item.rx+expand,item.ry+expand,item.angle||0,paint);
}
function makePattern(ctx,base,kind,seed){
  const sheet=document.createElement('canvas');sheet.width=132;sheet.height=132;
  const c=sheet.getContext('2d'), random=rng(seed);
  c.fillStyle=base;c.fillRect(0,0,132,132);
  if(['fair','green','tee'].includes(kind)){
    for(let j=0;j<264;j+=33){
      c.strokeStyle=kind==='green'?'#f8f1b614':'#f9efac18';
      c.lineWidth=12;
      c.beginPath();c.moveTo(j,0);c.lineTo(j-132,132);c.stroke();
    }
  }
  for(let i=0;i<(kind==='water'?380:1150);i++){
    const x=random()*132,y=random()*132,light=random(),r=random();
    if(kind==='water'){
      c.fillStyle=light>.56?'#a5dbd530':'#173e5229';
      c.fillRect(x,y,1+r*13,.3+r*.6);
    }else{
      c.fillStyle=light>.5?'#faf9c933':'#17271935';
      c.fillRect(x,y,.23+r*1.5,.25+r*1.35);
      if(kind==='flower'&&i%7===0)disc(c,x,y,.7+r*1.3,['#d89ba3','#f0d0b6','#cb82a6','#e4deb1'][i%4]);
    }
  }
  return ctx.createPattern(sheet,'repeat');
}
function properties(ctx,theme,seed){
  const style=STYLES[theme], map={...colors,fair:style.fair,green:style.green,light:style.light,rough:style.base,forest:style.dark,water:style.water};
  return Object.fromEntries(Object.entries(map).map(([name,col],i)=>[name,makePattern(ctx,col,name,seed+i*311)]));
}
function decor(ctx,o,theme){
  const r=rng(hash(o.kind+o.p)),style=STYLES[theme];
  ctx.save();ctx.translate(...o.p);ctx.rotate(o.a||0);ctx.scale(o.s||1,o.s||1);
  const e=(x,y,rx,ry,a,col)=>ellipse(ctx,x,y,rx,ry,a,col);
  const d=(x,y,r,col)=>disc(ctx,x,y,r,col);
  const bushes=['oak','bloom','pine','palm','bush','cypress'];
  if(bushes.includes(o.kind)){
    const pine=o.kind==='pine'||o.kind==='cypress', shrub=o.kind==='bush',pal=o.kind==='palm', bloom=o.kind==='bloom';
    const s=shrub?.55:pine?.9:1.1;
    ctx.save();ctx.rotate(-(o.a||0));e(7*s,5*s,18*s,10*s,.42,'#1126192b');e(4*s,2*s,13*s,9*s,.4,'#17291749');ctx.restore();
    if(pal){
      d(0,0,3,'#5f5835');
      for(let k=0;k<8;k++){
        const a=k*TWO/8;
        e(Math.cos(a)*7,Math.sin(a)*7,9,2.1,a,k%2?'#799e4e':'#3a7044');
      }
      d(-1,-1,3,'#a9b45d');
    }else{
      const palette=bloom?['#79384b','#bd7685','#dda3a6','#edc0b2']:pine?['#173f31','#235a41','#3c7550','#628754']:['#214536','#316040','#4b7a46','#789455'];
      d(0,1,9*s,palette[0]);
      for(let i=0;i<19;i++){
        const a=r()*TWO,t=(i<10?4+r()*5:r()*6)*s;
        d(Math.cos(a)*t-1,Math.sin(a)*t-1,(2.3+r()*4.5)*s,palette[i<9?1:i<16?2:3]);
      }
      for(let i=0;i<18;i++)d((r()-.55)*15*s,(r()-.6)*11*s,(.2+r()*.8)*s,bloom?'#ffd0c5a0':'#cad88651');
    }
  }else if(o.kind==='clubhouse'||o.kind==='shelter'){
    const w=o.kind==='clubhouse'?29:15,h=o.kind==='clubhouse'?18:12;
    ctx.fillStyle='#16282062';ctx.fillRect(-w/2+6,-h/2+6,w+5,h+5);
    ctx.fillStyle='#e6ceac';ctx.fillRect(-w/2,-h/2,w,h);
    ctx.fillStyle='#a36555';ctx.fillRect(-w/2-2,-h/2-3,w+4,h*.60);
    ctx.fillStyle='#73483f';ctx.fillRect(-w/2-2,-1,w+4,h*.60);
    line(ctx,[-w/2-2,-1],[w/2+2,-1],'#d9926a',1.2);
    if(o.kind==='clubhouse'){ctx.fillStyle='#8d5647';ctx.fillRect(-5,-h/2-5,10,h+10);line(ctx,[0,-h/2-5],[0,h/2+5],'#d89976',1);}
    for(let i=-w/2+3;i<w/2;i+=6){ctx.fillStyle='#f3e2b4';ctx.fillRect(i,h/2-2,2,2);}
  }else if(o.kind==='rock'){
    e(3,3,9,5,0,'#38403663');e(0,0,8,5,-.3,'#969884');e(-1,-2,6,3,-.3,'#bbbca3');line(ctx,[-5,-1],[4,2],'#828777',.8);
  }else if(o.kind==='bridge'||o.kind==='bench'||o.kind==='fence'){
    const l=o.kind==='bench'?10:24,w=o.kind==='bridge'?9:3;
    ctx.fillStyle='#0f211e68';ctx.fillRect(-l/2+2,-w/2+2,l,w);
    ctx.fillStyle=o.kind==='bridge'?'#b7a686':'#aa8259';ctx.fillRect(-l/2,-w/2,l,w);
    for(let i=-l/2;i<=l/2;i+=3)line(ctx,[i,-w/2],[i,w/2],'#514c4388',.7);
    line(ctx,[-l/2,-w/2],[l/2,-w/2],'#ddd3b4',1);
    if(o.kind==='bridge')line(ctx,[-l/2,w/2],[l/2,w/2],'#ddd3b4',1);
  }else if(o.kind==='flowers'){
    for(let i=0;i<40;i++)d((r()-.5)*17,(r()-.5)*13,1+r(),i%3===0?'#f4d4a9':style.accent);
  }else if(o.kind==='markers'){d(0,-4,1.5,'#eae2d1');d(0,4,1.5,'#eae2d1');}
  else if(o.kind==='flag')flag(ctx,[0,0],1,'#eac16e');
  ctx.restore();
}
function terrainBitmap(course){
  if(worldCache.has(course))return worldCache.get(course);
  const canvas=document.createElement('canvas');canvas.width=course.w;canvas.height=course.h;
  const ctx=canvas.getContext('2d',{alpha:false}),pattern=properties(ctx,course.theme,course.seed), style=STYLES[course.theme];
  ctx.fillStyle=pattern[course.theme==='andrew'?'light':'rough'];ctx.fillRect(0,0,course.w,course.h);
  const random=rng(course.seed);
  for(let i=0;i<310;i++){
    const x=random()*course.w,y=random()*course.h,r=11+random()*69;
    const g=ctx.createRadialGradient(x,y,1,x,y,r);
    g.addColorStop(0,i%2?'#122c2530':'#d0bd783b');g.addColorStop(1,'#00000000');
    disc(ctx,x,y,r,g);
  }
  const all=[...(course.base||[]),...course.paint];
  all.forEach(item=>{
    const type=item.type;
    if(type==='water'){
      shape(ctx,item,'#dae0b870',4);
      shape(ctx,item,'#31584b',1.5);
    }
    if(type==='sand'){
      shape(ctx,item,'#4a5d31',2.3,1);
      shape(ctx,item,'#a59162',.9);
    }
    if(type==='fair'||type==='green'){
      ctx.globalAlpha=.36;
      shape(ctx,item,pattern[type],2);
      ctx.globalAlpha=1;
    }
    shape(ctx,item,pattern[type]||style.base);
    if(type==='water'&&item.outline){
      const ys=item.outline.map(p=>p[1]),xs=item.outline.map(p=>p[0]);
      const g=ctx.createLinearGradient(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys));
      g.addColorStop(0,'#9ac6a553');g.addColorStop(.32,'#76bcc76a');g.addColorStop(.6,'#25577620');g.addColorStop(1,'#102d4e64');
      shape(ctx,item,g);
    }
  });
  const shade=document.createElement('canvas'),step=13;
  shade.width=Math.ceil(course.w/step);shade.height=Math.ceil(course.h/step);
  const light=shade.getContext('2d'),pixels=light.createImageData(shade.width,shade.height),rgba=pixels.data;
  for(let y=0;y<shade.height;y++){
    for(let x=0;x<shade.width;x++){
      const p=[x*step,y*step],h=height(course,p),[gx,gy]=slope(course,p,6);
      const term=h*.0028+gx*.38+gy*.48, offset=(y*shade.width+x)*4;
      rgba[offset]=term>0?249:19;rgba[offset+1]=term>0?225:43;rgba[offset+2]=term>0?161:32;
      rgba[offset+3]=Math.round(255*clamp(Math.abs(term),0,.21));
    }
  }
  light.putImageData(pixels,0,0);
  ctx.drawImage(shade,0,0,course.w,course.h);
  if(course.theme==='pebble'){
    for(let i=0;i<1050;i++){
      const x=1460+random()*155,y=random()*course.h;
      if(surface(course,[x,y])==='water'||surface(course,[x+6,y])!=='water')continue;
      const stone=random()*2+1;
      ellipse(ctx,x,y,stone,stone*.62,random()*TWO,i%2?'#a28861a8':'#d0b387a0');
    }
  }
  const props=course.objects.filter(o=>surface(course,o.p)!=='water'||['bridge','flag'].includes(o.kind)).sort((a,b)=>a.p[1]-b.p[1]);
  for(const o of props)decor(ctx,o,course.theme);
  worldCache.set(course,canvas);return canvas;
}
export function invalidateArt(course){worldCache.delete(course);}
function flag(ctx,p,z=1,color='#f6bd69'){
  const a=[p[0],p[1]-12*z];
  ellipse(ctx,p[0]+1*z,p[1]+1*z,3*z,1.5*z,0,'#24352675');
  line(ctx,p,a,'#fff5d3',.75*z);
  ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(a[0]+8*z,a[1]+2*z);ctx.lineTo(a[0],a[1]+5*z);ctx.fillStyle=color;ctx.fill();
}
function golfer(ctx,p,angle,outfit,step=0,swing=0,size=1){
  const skin=outfit?.skin||'#d9a17c',shirt=outfit?.shirt||'#edbd69',bottom=outfit?.bottom||'#263f36';
  ctx.save();ctx.translate(...p);ctx.rotate(angle);ctx.scale(size,size);
  ellipse(ctx,1.8,1,5.5,3.4,.3,'#17231c57');
  line(ctx,[-1.5,1],[1.8+step,2.7],outfit?.bottomStyle==='shorts'?skin:bottom,1.7);
  line(ctx,[-1.5,-1],[1.8-step,-2.7],outfit?.bottomStyle==='shorts'?skin:bottom,1.7);
  disc(ctx,2.1+step,2.7,.9,outfit?.shoes||'#eaddc0');disc(ctx,2.1-step,-2.7,.9,outfit?.shoes||'#eaddc0');
  ellipse(ctx,-1,0,2.7,3.2,0,shirt);
  const club=[3.6+Math.cos(swing)*2.8,3.9+Math.sin(swing)*4.2];
  line(ctx,[-.9,2.1],[club[0]-2,club[1]-1],skin,1.2);
  line(ctx,[club[0]-2,club[1]-1],club,'#eddfc8',.63);
  line(ctx,[club[0],club[1]-.72],[club[0],club[1]+1.0],'#efeee2',.85);
  disc(ctx,-.8,-1.1,1.7,skin);
  if(outfit?.hatStyle!=='none')disc(ctx,-1.2,-1.4,outfit?.hatStyle==='visor'?.75:1.23,outfit?.hat||'#f2ebcc');
  ctx.restore();
}
function drawPath(ctx,points,color,w,dash=[]){
  if(!points?.length)return;
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const p of points.slice(1))ctx.lineTo(...p);
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
}
export function courseMapOverlay(ctx,course,z,current,bearing=0){
  if(current){
    drawPath(ctx,current.route||[current.tee,current.cup],'#ffe498ee',2/z,[4/z,4/z]);
    disc(ctx,...current.tee,4/z,'#ffe498');
  }
  for(const [i,hole] of course.holes.entries()){
    if(!hole.cup)continue;
    const selected=current?.id===hole.id,r=(selected?10:8.5)/z;
    disc(ctx,...hole.cup,r+1.15/z,selected?'#fbf1bf':'#e7edc777');
    disc(ctx,...hole.cup,r,selected?'#f3cf83':'#17382aed');
    ctx.save();ctx.translate(...hole.cup);ctx.rotate(-bearing);
    ctx.fillStyle=selected?'#1b392a':'#fff5cd';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+(9/z)+'px system-ui';
    ctx.fillText(i+1,0,0);ctx.restore();
  }
}
export const golferPosition=(ball,aim,z)=>[ball[0]-Math.sin(aim)*13/z,ball[1]+Math.cos(aim)*13/z];
export function airbornePoint(view,point,altitude){
  const [x,y]=view.rotate(.77*altitude,-.99*altitude,-view.bearing);
  return [point[0]+x,point[1]+y];
}
export function overview(canvas,course,hole,labels=true){
  const dpr=2, w=canvas.clientWidth||300,h=canvas.clientHeight||160;
  canvas.width=w*dpr;canvas.height=h*dpr;
  const ctx=canvas.getContext('2d');
  ctx.scale(dpr,dpr);ctx.fillStyle='#254533';ctx.fillRect(0,0,w,h);
  const rx=hole?Math.max(200,Math.abs(hole.tee[0]-hole.cup[0])+115):course.w;
  const ry=hole?Math.max(226,Math.abs(hole.tee[1]-hole.cup[1])+125):course.h;
  const cx=hole?(hole.tee[0]+hole.cup[0])/2:course.w/2,cy=hole?(hole.tee[1]+hole.cup[1])/2:course.h/2;
  const zoom=hole?Math.max(w/rx,h/ry):Math.min(w/rx,h/ry);
  ctx.translate(w/2-cx*zoom,h/2-cy*zoom);ctx.scale(zoom,zoom);
  ctx.drawImage(terrainBitmap(course),0,0);
  if(hole&&labels){
    drawPath(ctx,hole.route||[hole.tee,hole.cup],'#fff0bdad',1.3/zoom,[5/zoom,6/zoom]);
    disc(ctx,...hole.tee,4/zoom,'#fff5d1');flag(ctx,hole.cup,1.3/zoom);
  }else if(labels)courseMapOverlay(ctx,course,zoom);
}
export class View{
  constructor(canvas,course,draw){
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.course=course;this.draw=draw;
    this.bearing=0;this.camera={x:course.w/2,y:course.h/2,z:.35};this.goal={...this.camera};this.dead=false;
    this.resize=new ResizeObserver(()=>{this.size();this.onResize?.();this.once(performance.now());});this.resize.observe(canvas);
    this.size();
    this.loop=t=>{if(this.dead)return;this.once(t);this.frame=requestAnimationFrame(this.loop);};
    this.frame=requestAnimationFrame(this.loop);
  }
  size(){
    this.w=this.canvas.clientWidth||350;this.h=this.canvas.clientHeight||420;
    this.dpr=Math.min(2,devicePixelRatio||1);this.canvas.width=Math.round(this.w*this.dpr);this.canvas.height=Math.round(this.h*this.dpr);
  }
  rotate(x,y,angle){const a=Math.cos(angle),b=Math.sin(angle);return [x*a-y*b,x*b+y*a];}
  world(x,y){
    const [dx,dy]=this.rotate(x-this.w/2,y-this.h/2,-this.bearing);
    return [dx/this.camera.z+this.camera.x,dy/this.camera.z+this.camera.y];
  }
  screen(p){
    const [dx,dy]=this.rotate(p[0]-this.camera.x,p[1]-this.camera.y,this.bearing);
    return [dx*this.camera.z+this.w/2,dy*this.camera.z+this.h/2];
  }
  set(x,y,z,instant=false){
    const fit=Math.min(this.w/this.course.w,this.h/this.course.h);
    this.goal={x:clamp(x,-30,this.course.w+30),y:clamp(y,-30,this.course.h+30),z:clamp(z,fit*.85,28)};
    if(instant)this.camera={...this.goal};
  }
  map(instant=false){
    const c=Math.abs(Math.cos(this.bearing)),s=Math.abs(Math.sin(this.bearing));
    const w=this.course.w*c+this.course.h*s,h=this.course.w*s+this.course.h*c;
    this.set(this.course.w/2,this.course.h/2,Math.min(this.w/w,this.h/h)*.97,instant);
  }
  fit(a,b,max=5,min=.55,instant=false){
    const pad=this.w<520?88:140;
    const [dx,dy]=this.rotate(a[0]-b[0],a[1]-b[1],this.bearing);
    const z=clamp(Math.min((this.w-pad)/(Math.abs(dx)+36),(this.h-80)/(Math.abs(dy)+31)),min,max);
    this.set((a[0]+b[0])/2,(a[1]+b[1])/2,z,instant);
  }
  pan(dx,dy){
    const [x,y]=this.rotate(dx,dy,-this.bearing);
    this.set(this.camera.x-x/this.camera.z,this.camera.y-y/this.camera.z,this.camera.z,true);
  }
  zoom(factor,x=this.w/2,y=this.h/2){
    const old=this.world(x,y),z=clamp(this.camera.z*factor,Math.min(this.w/this.course.w,this.h/this.course.h)*.85,28);
    const [dx,dy]=this.rotate(x-this.w/2,y-this.h/2,-this.bearing);
    this.set(old[0]-dx/z,old[1]-dy/z,z,true);
  }
  once(t){
    const ctx=this.ctx,c=this.camera;
    c.x+=(this.goal.x-c.x)*.15;c.y+=(this.goal.y-c.y)*.15;c.z+=(this.goal.z-c.z)*.15;
    ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
    const stone=STYLES[this.course.theme].dark;
    ctx.fillStyle=stone;ctx.fillRect(0,0,this.w,this.h);
    ctx.translate(this.w/2,this.h/2);ctx.scale(c.z,c.z);ctx.rotate(this.bearing);ctx.translate(-c.x,-c.y);
    ctx.drawImage(terrainBitmap(this.course),0,0);
    this.draw?.(ctx,c.z,t,this);
  }
  destroy(){this.dead=true;cancelAnimationFrame(this.frame);this.resize.disconnect();}
}
export function editorOverlay(ctx,course,z,{live,cursor,selected,hole}){
  if(live?.pts?.length){
    if(live.type==='raise'||live.type==='lower'||live.type==='smooth'||live.type==='flatten')shape(ctx,live,'#eace826c');
    else {
      const style=STYLES[course.theme], color=colors[live.type]||style[live.type]||style.base;
      shape(ctx,live,color);
    }
  }
  if(cursor)ellipse(ctx,...cursor.p,cursor.r,cursor.r,0,'#fff5c740');
  course.holes.forEach((h,i)=>{
    if(h.tee&&h.cup)drawPath(ctx,[h.tee,h.cup],h.id===hole?'#fae3a5dd':'#fff1be55',1.2/z,[6/z,6/z]);
    if(h.tee){
      disc(ctx,...h.tee,6/z,h.id===hole?'#e8bb69':'#f2e9c9');
      ctx.font='bold '+9/z+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#243628';
      ctx.fillText(i+1,...h.tee);
    }
    if(h.cup)flag(ctx,h.cup,Math.max(.55,1/z));
  });
  if(selected){
    const p=selected.p,r=12/z;ctx.beginPath();ctx.arc(...p,r,0,TWO);ctx.lineWidth=1.6/z;ctx.strokeStyle='#ffda87';ctx.stroke();
  }
}
export function gameOverlay(ctx,z,t,view,g){
  const {course,hole,ball,aim,plan,outfit,animation,conditions,putting,greenView,pulling,holed}=g;
  if(!putting&&z<7){
    const size=36,a=Math.abs(Math.cos(view.bearing)),b=Math.abs(Math.sin(view.bearing));
    const spanX=(view.w*a+view.h*b)/z,spanY=(view.w*b+view.h*a)/z;
    const left=Math.floor((view.camera.x-spanX/2)/size),top=Math.floor((view.camera.y-spanY/2)/size);
    const right=left+Math.ceil(spanX/size)+1,bottom=top+Math.ceil(spanY/size)+1;
    const stride=Math.max(1,Math.ceil((right-left)*(bottom-top)/230));
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      if((x+y*23)%stride)continue;
      const wx=x*size+((x*59+y*37)%19),wy=y*size+((x*29+y*47)%19);
      if(surface(course,[wx,wy])!=='water'||surface(course,[wx+5,wy])!=='water')continue;
      const a=.12+.1*Math.sin(t/1100+x*2.3+y),length=2+5*(1+Math.sin(y*59+x*47+t/1600));
      line(ctx,[wx,wy],[wx+length,wy+.25],'rgba(215,241,224,'+a+')',.7/z);
    }
  }
  const ui=Math.max(.49,1/z);
  if(greenView){
    const radius=29,step=3;
    for(let gx=Math.floor((hole.cup[0]-radius)/step)*step;gx<hole.cup[0]+radius;gx+=step){
      for(let gy=Math.floor((hole.cup[1]-radius)/step)*step;gy<hole.cup[1]+radius;gy+=step){
        if(surface(course,[gx,gy])!=='green')continue;
        if(surface(course,[gx+step,gy])==='green')line(ctx,[gx,gy],[gx+step,gy],'#fcf8ce41',.5/z);
        if(surface(course,[gx,gy+step])==='green')line(ctx,[gx,gy],[gx,gy+step],'#fcf8ce41',.5/z);
        const [a,b]=slope(course,[gx,gy]),s=Math.hypot(a,b);
        if(s>.016&&(Math.round(gx/step)+Math.round(gy/step))%2===0){
          const xm=gx+.5*step,ym=gy+.5*step,dx=-a/s,dy=-b/s;
          const u=(t/1400+(gx+gy)*.02)%1,l=step*.25;
          const x=xm+dx*step*(u-.5)*.48,y=ym+dy*step*(u-.5)*.48;
          line(ctx,[x-dx*l,y-dy*l],[x+dx*l,y+dy*l],'#ffffdf9a',.75/z);
          line(ctx,[x+dx*l,y+dy*l],[x+dy*l*.65,y-dx*l*.65],'#ffffdf9a',.75/z);
        }
      }
    }
  }
  const npcRoute=hole.route||[hole.tee,hole.cup];
  if(z<7&&!putting&&npcRoute.length>1){
    for(let i=0;i<2;i++){
      const phase=(t/37000+i*.40+hash(hole.id)%77/100)%1;
      const k=Math.min(npcRoute.length-2,Math.floor(phase*(npcRoute.length-1)));
      const a=npcRoute[k],b=npcRoute[k+1],seg=phase*(npcRoute.length-1)-k;
      const rest=seg<.25,p=mix(a,b,rest?0:(seg-.25)/.75);p[1]+=(i?1:-1)*11;
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      golfer(ctx,p,angle,{shirt:i?'#efe2c4':'#b5a2c9',hat:'#f4efde',bottom:'#3b5146'},rest?0:Math.sin(t/130),rest?Math.sin(seg*21):0,.7);
      if(rest&&seg>.14)disc(ctx,p[0]+(seg-.14)*114*Math.cos(angle),p[1]+(seg-.14)*114*Math.sin(angle)-3,ui*.8,'#fff6d3b8');
    }
  }
  const teeAngle=hole.cup?Math.atan2(hole.cup[1]-hole.tee[1],hole.cup[0]-hole.tee[0]):0;
  for(const k of [-1,1])disc(ctx,hole.tee[0]+Math.sin(teeAngle)*k*4,hole.tee[1]-Math.cos(teeAngle)*k*4,ui*1.35,'#fff1c2');
  if(!greenView&&!putting){
    ctx.save();ctx.translate(...hole.cup);ctx.rotate(-view.bearing);
    flag(ctx,[0,0],1.6/z,'#ffcf76');ctx.restore();
  }
  if(!animation&&plan){
    if(putting){
      drawPath(ctx,plan.path,'#172e2bbb',4/z);
      drawPath(ctx,plan.path,'#fff3bd',2.1/z);
      if(!plan.holed)disc(ctx,...plan.landing,2.6/z,'#fff3bd');
    }else{
      const curve=[];
      for(let i=0;i<=30;i++){
        const t=i/30,pos=mix(ball,plan.landing,t);
        curve.push(airbornePoint(view,pos,4*plan.z*t*(1-t)));
      }
      drawPath(ctx,curve,'#122e2a9e',5/z);
      drawPath(ctx,curve,'#fff1b5',2.7/z);
      drawPath(ctx,[plan.landing,plan.rollEnd],'#ffdf8ddd',1.65/z,[3/z,4/z]);
      const r=Math.max(3.2/z,plan.radius);
      ctx.beginPath();ctx.arc(...plan.landing,r,0,TWO);ctx.fillStyle='#eec26728';ctx.fill();ctx.strokeStyle='#ffdb85e0';ctx.lineWidth=1.2/z;ctx.stroke();
      line(ctx,[plan.landing[0]-3/z,plan.landing[1]],[plan.landing[0]+3/z,plan.landing[1]],'#fff9d7',1.1/z);
      line(ctx,[plan.landing[0],plan.landing[1]-3/z],[plan.landing[0],plan.landing[1]+3/z],'#fff9d7',1.1/z);
    }
  }
  const playerBall=animation?.from||ball;
  const p=golferPosition(playerBall,aim,z);
  const swing=animation?Math.sin(Math.min(1,(t-animation.t)/420)*Math.PI)*5:pulling?-(pulling.power||0)*2.5:0;
  golfer(ctx,p,aim,outfit,0,swing,2.1/z);
  const bp=animation?.position||ball, bz=animation?.z||0;
  if(animation&&animation.trace?.length)drawPath(ctx,animation.trace,'#fff3c8b4',1.5/z);
  if(greenView||putting){
    disc(ctx,...hole.cup,7/z,'#f1f0c9');
    disc(ctx,...hole.cup,5.2/z,'#163227');
    disc(ctx,...hole.cup,3.9/z,'#0e231e');
  }
  if(!holed&&!(animation?.result.holed&&distance(bp,hole.cup)<=.05)){
    ellipse(ctx,bp[0]+1/z,bp[1]+1/z,4/z,2.1/z,.2,'#13291e88');
    disc(ctx,...airbornePoint(view,bp,bz),3.2/z,'#fffbea');
  }
  if(conditions?.wet){
    ctx.save();ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
    for(let i=0;i<45;i++){
      const x=((i*97+t*.035)%view.w),y=((i*57+t*.19)%view.h);
      line(ctx,[x,y],[x+3,y+12],'#d6e8df38',.65);
    }
    ctx.restore();
  }
}
