import {TYPES,STYLES,clamp,distance,height,invalidate,holeProblem,suggestPar,publishLayout} from './courses.mjs?v=1.1.0';
import {OBJECTS,View,editorOverlay,invalidateArt,overview} from './render.mjs?v=1.1.0';
import { $,btn,esc,modal,listen,working,toast,htmlTable,yd } from './ui.mjs?v=1.1.0';
const palette={fair:'#84a95d',green:'#adca7b',light:'#6e944f',rough:'#496c40',sand:'#e5ca99',water:'#4d8993',dirt:'#b59169',path:'#c3b18c',flower:'#de9eb6',forest:'#355941',tee:'#99b66c',ob:'#42443f'};
const TOOLS={
  paint:'Terrain',elevation:'Elevation',objects:'Scenery',hole:'Holes',navigate:'Map'
};
const ELEV={raise:'Raise',lower:'Lower',smooth:'Smooth',flatten:'Flatten'};
const options=(obj)=>Object.entries(obj).map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('');
const round=(n)=>Math.round(n*10)/10;
export function mountEditor(container,{course,store,onBack,onPractice,onPublished}){
  container.innerHTML='<section class="immersive-frame">'+
    '<div class="in-play-header">'+btn('', 'exit-editor',{icon:'left',style:'mini icon-button',label:'Back to My Courses'})+
    '<div class="name"><b id="editor-title">'+esc(course.name)+'</b><small id="edit-status">Course workshop</small></div>'+
    '<div class="navbox">'+btn('', 'editor-info',{icon:'edit',style:'mini icon-button',label:'Course details'})+
    btn('', 'save-editor',{icon:'check',style:'mini icon-button',label:'Save draft'})+btn('Publish','publish-editor',{style:'primary mini',label:'Publishing preview'})+'</div></div>'+
    '<div class="stage"><canvas id="editor-field" aria-label="Course property. Paint with one finger, pinch with two fingers to zoom."></canvas>'+
    '<div class="chipbar" id="editor-chips"></div><div class="zoom-tools">'+btn('＋','edit-plus',{label:'Zoom in'})+
    btn('−','edit-minus',{label:'Zoom out'})+btn('', 'edit-map',{icon:'map',label:'View entire property'})+'</div></div>'+
    '<div class="editbar"><div class="tool-row">'+Object.entries(TOOLS).map(([key,value])=>'<button class="button mini" data-tool="'+key+'">'+esc(value)+'</button>').join('')+
    btn('', 'undo',{icon:'undo',style:'mini icon-button',label:'Undo'})+btn('', 'redo',{icon:'redo',style:'mini icon-button',label:'Redo'})+'</div>'+
    '<div class="tool-row" id="editor-tools"></div></div></section>';
  let mode='paint',brush='fair',brushSize=24,elevTool='raise',obj='oak',objMode='place',holeMode='tee';
  let selected=null,hole=course.holes[0]?.id||null,cursor=null,live=null,pinch=false,dragState=null,dead=false,timer,lastWrite=Promise.resolve();
  let measure=[],lastObject,undo=[],redo=[],isDirty=false;
  const field=$('#editor-field'),pointers=new Map(),status=$('#edit-status'),chips=$('#editor-chips');
  const view=new View(field,course,(ctx,z)=>editorOverlay(ctx,course,z,{live,cursor,selected:Number.isInteger(selected)?course.objects[selected]:null,hole}));
  view.map(true);
  function changeArt(){invalidate(course);invalidateArt(course);}
  function schedule(){
    isDirty=true;status.textContent='Saving draft…';
    clearTimeout(timer);timer=setTimeout(()=>flush().catch(e=>toast(e.message)),40);
  }
  async function flush(){
    clearTimeout(timer);
    if(!isDirty)return lastWrite;
    const write=()=>store.saveDraft(course);
    isDirty=false;
    lastWrite=lastWrite.catch(()=>{}).then(write);
    try{await lastWrite;if(!dead&&!isDirty)status.textContent='Draft saved on this device';}
    catch(e){isDirty=true;if(!dead)status.textContent='Save failed';throw e;}
  }
  function history(prev){
    undo.push(prev);if(undo.length>42)undo.shift();redo=[];
  }
  function snapshot(){return structuredClone({paint:course.paint,elev:course.elev,objects:course.objects,holes:course.holes,name:course.name,theme:course.theme,description:course.description});}
  function apply(prev){
    Object.assign(course,prev);if(!course.holes.some(h=>h.id===hole))hole=course.holes[0]?.id||null;
    selected=null;cursor=null;measure=[];changeArt();schedule();controls();
  }
  function mutate(fn){
    history(snapshot());fn();changeArt();schedule();controls();
  }
  function controls(){
    container.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===mode));
    $('#editor-title').textContent=course.name;
    $('#undo').disabled=!undo.length;
    $('#redo').disabled=!redo.length;
    const list={paint:()=>'<select id="terrain" aria-label="Terrain surface">'+options({...TYPES,erase:'Erase to natural rough'})+'</select>'+
      '<span class="terrain-dot" id="terrain-dot"></span>'+slider(),
    elevation:()=>'<select id="elev-tool" aria-label="Elevation tool">'+options(ELEV)+'</select>'+slider()+'<span class="muted tiny">Paint across terrain</span>',
    objects:()=>'<select id="obj-tool" aria-label="Scenery action">'+options({place:'Place',cluster:'Paint clusters',select:'Select / move'})+'</select>'+
      '<select id="obj-kind" aria-label="Scenery type">'+options(OBJECTS)+'</select>'+
      (selected===null?'':btn('Turn','turn-obj',{style:'mini'})+btn('Grow','grow-obj',{style:'mini'})+btn('Shrink','shrink-obj',{style:'mini'})+btn('Delete','delete-obj',{style:'mini danger'})),
    hole:()=>'<select id="hole-select" aria-label="Current hole"><option value="">Choose hole</option>'+course.holes.map((h,i)=>'<option value="'+h.id+'">Hole '+(i+1)+'</option>').join('')+'</select>'+
      btn('Add hole','add-hole',{style:'mini',disabled:course.holes.length>=18})+
      '<select id="hole-tool" aria-label="Hole editing point">'+options({tee:'Place tee',cup:'Place cup',route:'Add routing point',measure:'Measure'})+'</select>'+
      btn('Details','hole-info',{style:'mini',disabled:!hole})+btn('Playtest','test-hole',{style:'mini primary',disabled:!hole}),
    navigate:()=>btn('Property','full-map',{style:'mini',icon:'map'})+btn('Focus hole','focus-hole',{style:'mini',disabled:!hole})+
      '<span class="muted tiny">Drag to pan · pinch to zoom</span>'};
    $('#editor-tools').innerHTML=list[mode]();
    const current=course.holes.find(h=>h.id===hole);
    const summary=current?.tee&&current?.cup?yd(distance(current.tee,current.cup))+' · Par '+current.par:'';
    const complete=course.holes.filter(h=>!holeProblem(course,h)).length;
    chips.innerHTML='<span class="chip">'+complete+' valid '+(complete===1?'hole':'holes')+'</span>'+
      (summary?'<span class="chip">'+esc(summary)+'</span>':'')+(measure.length===2?'<span class="chip">Measure · '+yd(distance(...measure))+'</span>':'');
    const field=(id,value,act)=>{const el=$('#'+id);if(!el)return;el.value=value;el.onchange=()=>act(el.value);};
    field('terrain',brush,v=>{brush=v;$('#terrain-dot').style.background=palette[v]||palette.rough;});
    if($('#terrain-dot'))$('#terrain-dot').style.background=palette[brush]||palette.rough;
    field('size',brushSize,v=>{brushSize=Number(v);});
    field('elev-tool',elevTool,v=>elevTool=v);field('obj-tool',objMode,v=>{objMode=v;selected=null;controls();});field('obj-kind',obj,v=>obj=v);
    field('hole-select',hole||'',v=>{hole=v;measure=[];focusHole();controls();});field('hole-tool',holeMode,v=>{holeMode=v;measure=[];controls();});
    listen('#add-hole','click',()=>mutate(()=>{
      const id=crypto.randomUUID().slice(0,12);course.holes.push({id,name:'',tee:null,cup:null,par:4,lane:[],route:[]});
      hole=id;holeMode='tee';
    }));
    listen('#hole-info','click',()=>holeDetails(current));
    listen('#test-hole','click',e=>working(e.currentTarget,async()=>{
      if(!current?.tee||!current?.cup)throw Error('Place a tee and cup to playtest this hole.');
      if(distance(current.tee,current.cup)<1)throw Error('Separate the tee and cup to playtest this hole.');
      await flush();await onPractice(course,current);
    }));
    listen('#turn-obj','click',()=>mutate(()=>{course.objects[selected].a=(course.objects[selected].a+.42)%(Math.PI*2);}));
    listen('#grow-obj','click',()=>mutate(()=>{course.objects[selected].s=Math.min(3,course.objects[selected].s*1.18);}));
    listen('#shrink-obj','click',()=>mutate(()=>{course.objects[selected].s=Math.max(.25,course.objects[selected].s*.85);}));
    listen('#delete-obj','click',()=>mutate(()=>{course.objects.splice(selected,1);selected=null;}));
    listen('#full-map','click',()=>view.map());listen('#focus-hole','click',focusHole);
  }
  function slider(){return '<label class="edit-slider">Size <input id="size" type="range" min="3" max="89" value="'+brushSize+'" aria-label="Brush size"></label>';}
  function focusHole(){
    const h=course.holes.find(x=>x.id===hole);if(h?.tee&&h.cup)view.fit(h.tee,h.cup,5,.5);
    else if(h?.tee||h?.cup)view.set(...(h.tee||h.cup),1.25);else view.map();
  }
  const oldPicture=()=>view.once(performance.now());
  const pos=e=>{const rect=field.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top];};
  const world=q=>view.world(...q).map(round);
  const inside=q=>q[0]>=0&&q[1]>=0&&q[0]<=course.w&&q[1]<=course.h;
  function gestureStart(q){
    if(mode==='navigate')return;
    const p=world(q);if(!inside(p))return;
    if(mode==='paint'||mode==='elevation'){
      live={type:mode==='paint'?(brush==='erase'?(course.theme==='andrew'?'light':'rough'):brush):elevTool,pts:[p],r:brushSize};
      if(mode==='elevation')live.target=height(course,p);
      cursor={p,r:brushSize};
    }else if(mode==='objects'&&objMode==='cluster'){
      lastObject=p;dragState={prev:snapshot(),dots:[p]};
    }else if(mode==='objects'&&objMode==='select'){
      let nearest=null,best=Math.max(7,15/view.camera.z);
      course.objects.forEach((o,i)=>{const d=distance(o.p,p);if(d<best){nearest=i;best=d;}});
      selected=nearest;if(selected!==null)dragState={prev:snapshot(),p,origin:course.objects[selected].p,moved:false};
      controls();
    }
  }
  function gestureMove(q,previous){
    if(mode==='navigate'){view.pan(q[0]-previous[0],q[1]-previous[1]);return;}
    const p=world(q);if(!inside(p))return;
    if(live&&distance(live.pts.at(-1),p)>Math.max(1,brushSize*.12)){
      live.pts.push(p);cursor={p,r:brushSize};
    }
    if(mode==='objects'&&dragState?.dots&&distance(lastObject,p)>11){
      dragState.dots.push(p);lastObject=p;cursor={p,r:8};
    }
    if(mode==='objects'&&dragState?.origin&&distance(dragState.p,p)>2){
      const o=course.objects[selected];o.p=[round(dragState.origin[0]+p[0]-dragState.p[0]),round(dragState.origin[1]+p[1]-dragState.p[1])];
      dragState.moved=true;invalidateArt(course);
    }
  }
  function gestureEnd(q,tap){
    const p=world(q);
    if(live){
      const path=live;live=null;cursor=null;
      if(mode==='elevation'){
        const item={pts:path.pts,r:path.r};
        if(elevTool==='raise'||elevTool==='lower')item.delta=elevTool==='raise'?6:-6;
        else if(elevTool==='flatten')item.target=path.target;
        else {
          const rr=path.r*.6;
          item.target=([height(course,p),height(course,[p[0]+rr,p[1]]),height(course,[p[0]-rr,p[1]]),height(course,[p[0],p[1]+rr]),height(course,[p[0],p[1]-rr])].reduce((a,b)=>a+b,0))/5;
        }
        mutate(()=>course.elev.push(item));
      }else mutate(()=>course.paint.push({type:path.type,pts:path.pts,r:path.r}));
    }else if(mode==='objects'&&dragState?.dots){
      const {dots}=dragState;
      mutate(()=>dots.forEach((spot,i)=>{if(course.objects.length<3500)course.objects.push({kind:obj,p:[spot[0]+Math.sin(i*12)*4,spot[1]+Math.cos(i*18)*5],a:i*2.39%6.28,s:.66+(i%4)*.13});}));
    }else if(mode==='objects'&&dragState?.moved){
      history(dragState.prev);changeArt();schedule();controls();
    }else if(tap&&inside(p)&&mode==='objects'&&objMode==='place'){
      if(course.objects.length>=3500){toast('This property has reached its scenery limit.');return;}
      mutate(()=>course.objects.push({kind:obj,p,a:0,s:1}));
    }else if(tap&&inside(p)&&mode==='hole')placeHole(p);
    dragState=null;cursor=null;
  }
  function cancel(){
    if(dragState?.origin&&selected!==null){course.objects[selected].p=dragState.origin;invalidateArt(course);}
    dragState=null;live=null;cursor=null;
  }
  field.addEventListener('pointerdown',e=>{
    const p=pos(e);field.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{p,first:p});
    if(pointers.size>1){pinch=true;cancel();}else{pinch=false;gestureStart(p);}
  });
  field.addEventListener('pointermove',e=>{
    const prev=pointers.get(e.pointerId);if(!prev)return;
    const p=pos(e);
    if(pointers.size===2){
      const other=[...pointers].find(([k])=>k!==e.pointerId)[1].p;
      view.zoom(clamp(distance(p,other)/(distance(prev.p,other)||1),.75,1.33),(p[0]+other[0])/2,(p[1]+other[1])/2);
      view.pan((p[0]-prev.p[0])*.5,(p[1]-prev.p[1])*.5);
    }else if(pinch)view.pan(p[0]-prev.p[0],p[1]-prev.p[1]);
    else gestureMove(p,prev.p);
    prev.p=p;
  });
  field.addEventListener('pointerup',e=>{
    const prev=pointers.get(e.pointerId);if(!prev)return;
    const p=pos(e);pointers.delete(e.pointerId);
    if(!pointers.size&&!pinch)gestureEnd(p,distance(p,prev.first)<10);
  });
  field.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);cancel();});
  field.addEventListener('wheel',e=>{e.preventDefault();view.zoom(e.deltaY>0?.9:1.11,...pos(e));},{passive:false});
  function placeHole(p){
    if(holeMode==='measure'){measure=measure.length>=2?[p]:[...measure,p];controls();return;}
    const h=course.holes.find(x=>x.id===hole);if(!h){toast('Add or choose a hole first.');return;}
    mutate(()=>{
      if(holeMode==='route')h.lane.push(p);
      else {
        h[holeMode]=p;
        if(holeMode==='tee')holeMode='cup';
        if(h.tee&&h.cup&&!h.manualPar)h.par=suggestPar(distance(h.tee,h.cup));
      }
      h.route=h.tee&&h.cup?[h.tee,...h.lane,h.cup]:[];
    });
  }
  function holeDetails(h){
    if(!h)return;
    const index=course.holes.indexOf(h),issue=holeProblem(course,h);
    const dialog=modal('Hole '+(index+1),'<form id="hole-form" class="stack">'+
      '<label>Hole name<input name="title" maxlength="36" value="'+esc(h.name||'')+'"></label>'+
      '<div class="two-col"><label>Par<select name="par">'+[3,4,5].map(n=>'<option '+(h.par===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
      '<label>Hole number<select name="number">'+course.holes.map((_,i)=>'<option '+(index===i?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label></div>'+
      '<p class="'+(issue?'alert':'muted small')+'">'+esc(issue||yd(distance(h.tee,h.cup))+' · Valid for publishing')+'</p>'+
      '<div class="group"><button class="button primary">Apply</button>'+btn('Clear routing','clear-lane',{style:'mini'})+btn('Remove hole','delete-hole',{style:'mini danger'})+'</div></form>');
    $('#hole-form').onsubmit=e=>{
      e.preventDefault();const data=new FormData(e.currentTarget);
      mutate(()=>{
        h.name=String(data.get('title')).trim();h.par=Number(data.get('par'));h.manualPar=true;
        course.holes.splice(index,1);course.holes.splice(Number(data.get('number'))-1,0,h);
      });dialog.close();
    };
    $('#clear-lane').onclick=()=>{mutate(()=>{h.lane=[];h.route=h.tee&&h.cup?[h.tee,h.cup]:[];});dialog.close();};
    $('#delete-hole').onclick=()=>{mutate(()=>{course.holes.splice(index,1);hole=course.holes[Math.max(0,index-1)]?.id||null;});dialog.close();};
  }
  $('#editor-info').onclick=()=>{
    const dialog=modal('Course details','<form id="details-form" class="stack">'+
      '<label>Course name<input name="name" required maxlength="56" value="'+esc(course.name)+'"></label>'+
      '<label>Description<input name="description" maxlength="60" value="'+esc(course.description||'')+'"></label>'+
      '<label>Landscape<select name="theme">'+Object.entries(STYLES).map(([id,s])=>'<option value="'+id+'" '+(id===course.theme?'selected':'')+'>'+s.label+'</option>').join('')+'</select></label>'+
      '<button class="button primary">Apply</button></form>');
    $('#details-form').onsubmit=e=>{e.preventDefault();const data=new FormData(e.currentTarget);mutate(()=>{course.name=String(data.get('name')).trim()||course.name;course.description=String(data.get('description')).trim();course.theme=data.get('theme');});dialog.close();};
  };
  $('#publish-editor').onclick=e=>working(e.currentTarget,async()=>{
    await flush();
    const valid=course.holes.filter(h=>!holeProblem(course,h)),n=valid.length===18?18:9;
    const dialog=modal('Publishing preview','<canvas id="preview-map" class="course-map" style="height:155px"></canvas>'+
      '<p class="muted small">'+valid.length+' of 18 valid · '+(valid.length<9?'The course stays closed until nine holes are valid.':n+' holes will open under code '+esc(course.id)+'.')+'</p>'+
      htmlTable(['Hole','Status'],course.holes.map((h,i)=>[(i+1)+' · '+esc(h.name||''),esc(holeProblem(course,h)||'Ready')]))+
      (valid.length>=9&&valid.length<18?'<div class="three-col" id="order-publish">'+Array.from({length:9},(_,i)=>'<label>Slot '+(i+1)+'<select aria-label="Published hole '+(i+1)+'">'+valid.map(h=>'<option value="'+h.id+'" '+(valid[i]===h?'selected':'')+'>Hole '+(course.holes.indexOf(h)+1)+'</option>').join('')+'</select></label>').join('')+'</div>':'')+
      (store.offline?'<p class="alert">Sign in to open your property to friends.</p>':'')+
      btn('Publish '+n+' holes','confirm-publish',{style:'primary',disabled:valid.length<9||store.offline}));
    overview($('#preview-map'),course);
    $('#confirm-publish').onclick=ev=>working(ev.currentTarget,async()=>{
      const order=[...dialog.querySelectorAll('#order-publish select')].map(s=>s.value);
      publishLayout(course,order);
      const result=await store.publish(course,order);dialog.close();
      toast('Course published · '+result.id);onPublished?.(result);
    });
  });
  $('#undo').onclick=()=>{if(undo.length){redo.push(snapshot());apply(undo.pop());}};
  $('#redo').onclick=()=>{if(redo.length){undo.push(snapshot());apply(redo.pop());}};
  $('#exit-editor').onclick=e=>working(e.currentTarget,async()=>{await flush();onBack();});
  $('#save-editor').onclick=e=>working(e.currentTarget,async()=>{await flush();toast('Draft saved on this device.');});
  $('#edit-plus').onclick=()=>view.zoom(1.29);
  $('#edit-minus').onclick=()=>view.zoom(.77);
  $('#edit-map').onclick=()=>view.map();
  container.querySelectorAll('[data-tool]').forEach(el=>el.onclick=()=>{cancel();mode=el.dataset.tool;controls();});
  const onHidden=()=>{if(document.visibilityState==='hidden'&&isDirty)flush().catch(()=>{});};
  document.addEventListener('visibilitychange',onHidden);
  controls();oldPicture();
  return ()=>{if(isDirty)flush().catch(()=>{});dead=true;view.destroy();document.removeEventListener('visibilitychange',onHidden);};
}
