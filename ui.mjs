import {relative,summarize} from './golf.mjs?v=1.2.0';
const glyph={
 flag:'<path d="M5 21V3m0 1h13l-3 4 3 4H5m-3 9h8"/>',
 home:'<path d="M3 11 12 3l9 8v9h-6v-6H9v6H3z"/>',
 map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16"/>',
 cup:'<path d="M8 21h8m-4 0v-5m-5-5H6a3 3 0 0 1-3-3V6h4m10 5h1a3 3 0 0 0 3-3V6h-4M7 3h10v8a5 5 0 0 1-10 0z"/>',
 book:'<path d="M5 3h13a2 2 0 0 1 2 2v16H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3m-3 15a3 3 0 0 1 3-3h14M8 7h7m-7 4h5"/>',
 person:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
 people:'<circle cx="9" cy="7" r="3"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m1-16a3 3 0 0 1 0 6m2 4a4 4 0 0 1 3 4v2"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10m-8 13a2 2 0 0 0 4 0"/>',
 brush:'<path d="m10 16 9-9a2 2 0 0 0-3-3l-9 9m3 3a4 4 0 0 1-4 4H3l1-3a4 4 0 0 1 4-4z"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3m10-10h-3M5 12H2m17-7-2 2M7 17l-2 2m14 0-2-2M7 7 5 5"/><circle cx="12" cy="12" r="7"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="M4 12h15m-5-5 5 5-5 5"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',minus:'<path d="M4 12h16"/>',close:'<path d="m5 5 14 14m0-14L5 19"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',wind:'<path d="M3 8h12a3 3 0 1 0-3-3M2 12h18m-16 4h9a3 3 0 1 1-3 3"/>',
 pin:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
 undo:'<path d="m9 5-6 5 6 5m-6-5h12a5 5 0 1 1 0 10"/>',redo:'<path d="m15 5 6 5-6 5m6-5H9a5 5 0 1 0 0 10"/>',
 check:'<path d="m4 12 5 5L20 6"/>',edit:'<path d="m4 16 12-12 4 4-12 12H4zm9-9 4 4"/>',star:'<path d="m12 3 2.8 5.8 6.3.9-4.5 4.5 1 6.3-5.6-3-5.6 3 1-6.3L3 9.7l6.3-.9z"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>'
};
export function icon(name,large=false){return '<svg class="icon'+(large?' lg':'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(glyph[name]||glyph.flag)+'</svg>';}
export const esc=(v='')=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const $=(q,root=document)=>root.querySelector(q);
export const $$=(q,root=document)=>[...root.querySelectorAll(q)];
export const btn=(text,id,opts={})=>'<button type="button" class="button '+(opts.style||'')+'" '+(id?'id="'+id+'" ':'')+(opts.disabled?'disabled ':'')+(opts.label?'aria-label="'+esc(opts.label)+'" title="'+esc(opts.label)+'" ':'')+'>'+(opts.icon?icon(opts.icon):'')+(text?esc(text):'')+'</button>';
export const routeButton=(name,route,graphic)=>'<button type="button" data-go="'+route+'">'+icon(graphic)+esc(name)+'</button>';
export const heading=(title,body='',tag='')=>'<header class="heading">'+(tag?'<span class="eyebrow">'+esc(tag)+'</span>':'')+'<h1>'+esc(title)+'</h1>'+(body?'<p class="muted">'+esc(body)+'</p>':'')+'</header>';
export function htmlTable(headers,rows){
  if(!rows.length)return '<p class="muted small">No results yet.</p>';
  return '<div class="data-wrap"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
export const stat=(label,value)=>'<div class="stat"><b>'+esc(value)+'</b><span>'+esc(label)+'</span></div>';
export const stats=xs=>'<div class="stat-grid">'+xs.map(x=>stat(...x)).join('')+'</div>';
export const formatDate=n=>new Date(n).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
export const yd=n=>Math.round(n)+' yd';
export const pct=(a,b)=>b?Math.round(100*a/b)+'%':'—';
export const avg=(a,b,unit='',n=1)=>b?(a/b).toFixed(n)+unit:'—';
export function scoreCard(name,cards){
  const s=summarize(cards);
  return '<p><b>'+esc(name)+'</b> · '+s.strokes+' strokes · '+relative(s.strokes-s.par)+'</p>'+htmlTable(['Hole','Par','Strokes','Score'],cards.map((c,i)=>[
    esc((c.number||i+1)+' · '+(c.name||'')),c.par,c.strokes,'<span class="'+(c.strokes<c.par?'score-good':c.strokes>c.par?'score-bad':'')+'">'+relative(c.strokes-c.par)+'</span>'
  ]));
}
export function modal(title,body){
  const dialog=$('#dialog');
  if(dialog.open)dialog.close();
  dialog.oncancel=null;
  dialog.innerHTML='<div class="sheet"><div class="spread"><h2>'+esc(title)+'</h2><button class="dialog-close" id="close-dialog" aria-label="Close">'+icon('close')+'</button></div>'+body+'</div>';
  $('#close-dialog',dialog).onclick=()=>dialog.close();
  dialog.showModal();return dialog;
}
let toastTimer;
export function toast(message){
  const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.classList.remove('show'),3400);
}
export async function working(el,fn,onError=toast){
  if(el)el.disabled=true;
  try{return await fn();}catch(e){onError(e.message||String(e));}finally{if(el?.isConnected)el.disabled=false;}
}
export function listen(sel,event,cb,root=document){const el=$(sel,root);if(el)el.addEventListener(event,cb);return el;}
const effects={
  drive:{noise:[[850,.09,.22,0],[3350,.036,.30,.045]],tones:[[226,112,.10,.14,.045],[1370,980,.065,.050,.048]]},
  iron:{noise:[[1220,.067,.16,0],[2850,.028,.26,.030]],tones:[[640,320,.074,.10,.030]]},
  wedge:{noise:[[770,.102,.18,0],[1940,.029,.18,.033]],tones:[[390,180,.070,.10,.034]]},
  putt:{noise:[[2400,.018,.09,0]],tones:[[1150,720,.044,.094,0]]},
  land:{noise:[[440,.067,.10,0]],tones:[[115,64,.10,.12,0]]},
  green:{noise:[[1200,.031,.072,0]],tones:[[297,148,.055,.077,0]]},
  sand:{noise:[[680,.19,.19,0],[1950,.095,.05,.014]]},
  tree:{noise:[[1470,.17,.18,0],[2900,.23,.072,.027]],tones:[[285,115,.058,.085,0]]},
  rock:{noise:[[2700,.069,.16,0]],tones:[[750,360,.09,.10,0]]},
  water:{noise:[[1060,.23,.21,0],[410,.27,.10,.032]],tones:[[282,130,.18,.055,.028],[449,205,.13,.04,.095]]},
  cup:{noise:[[2450,.043,.09,0]],tones:[[817,610,.072,.13,0],[525,317,.12,.12,.040],[1020,690,.09,.055,.116]]}
};
let audio,noiseBuffer;
export function sound(key,on){
  const effect=effects[key];
  if(!on||!effect)return;
  try{
    const AudioContext=window.AudioContext||window.webkitAudioContext;
    if(!AudioContext)return;
    audio||=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const now=audio.currentTime+.006;
    function play(source,output,at,length,volume){
      const gain=audio.createGain(),end=at+length;
      gain.gain.setValueAtTime(.0001,at);
      gain.gain.exponentialRampToValueAtTime(volume,at+Math.min(.007,length*.22));
      gain.gain.exponentialRampToValueAtTime(.0001,end);
      output.connect(gain);gain.connect(audio.destination);
      source.start(at);source.stop(end);
    }
    if(effect.noise&&!noiseBuffer){
      noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.35),audio.sampleRate);
      const samples=noiseBuffer.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    for(const [frequency,length,volume,delay] of effect.noise||[]){
      const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),at=now+delay;
      source.buffer=noiseBuffer;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.65;
      source.connect(filter);play(source,filter,at,length,volume);
    }
    for(const [frequency,end,length,volume,delay] of effect.tones||[]){
      const source=audio.createOscillator(),at=now+delay;
      source.frequency.setValueAtTime(frequency,at);
      source.frequency.exponentialRampToValueAtTime(end,at+length);
      play(source,source,at,length,volume);
    }
  }catch{}
}
