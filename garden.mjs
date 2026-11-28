import {
  CROPS, MUTATIONS, EGGS, PETS, EXPANSIONS, DECOR, FAIR_CLASSES, GARDEN_VERSION,
  weather, market, orders, fairWeek, fairEnd, weightLabel, saleLabel, duration,
  level, levelTarget, plotCount, petOf, phenotype, compatible, canFair, seedGroups, previewSeed, seedInheritance, yardIds, YARD_LIMIT
} from './garden-core.mjs?v=1.1.0';
import {GardenStore} from './garden-store.mjs?v=1.1.0';
import {mountMap, petPortrait, PET_COATS} from './garden-map.mjs?v=1.1.0';
import {esc, icon, toast, modal} from './ui.mjs?v=1.1.2';

const TABS=[
  ['garden','Garden','map'],['shop','Seed Shed','bag'],['market','Farm Stand','coins'],
  ['pets','Pets','paw'],['journal','Journal','book'],['friends','Friends','people']
];
const glyphs={bag:'✿',coins:'◉',paw:'♡'};
const tags=(value,style='')=>'<span class="bb-tag '+style+'">'+esc(value)+'</span>';
const btn=(label,evt,arg='',style='',attrs='')=>'<button type="button" class="bb-button '+style+'" data-bb="'+evt+'"'+
  (arg!==''?' data-item="'+esc(String(arg))+'"':'')+' '+attrs+'>'+label+'</button>';
const keyOf=x=>esc(String(x));
const cropName=(p)=>p.label||CROPS[p.crop].name;
const field=(name,placeholder='')=>'<input name="'+name+'" placeholder="'+placeholder+'" maxlength="24" autocomplete="off">';
const empty=text=>'<div class="bb-empty">'+esc(text)+'</div>';
const section=(title,body,aside='')=>'<section class="bb-section"><div class="bb-section-head"><h3>'+esc(title)+'</h3>'+aside+'</div>'+body+'</section>';
const timer=(future,ready='Ready')=>'<span class="bb-timer" data-until="'+future+'" data-ready="'+esc(ready)+'">'+
  (future>Date.now()?duration(future-Date.now()):esc(ready))+'</span>';
const token=(text,color='#eadcb3')=>'<span class="bb-item-icon" style="--swatch:'+color+'" aria-hidden="true">'+text+'</span>';
const hint=text=>'<p class="bb-hint">'+esc(text)+'</p>';
const mutationTag=p=>p.mutation?tags(MUTATIONS[p.mutation].name,'mutation'):'';
const reserve=p=>p.heritable?tags('Heritable','heritable'):'';
const tally=(g,id)=>g.produce.filter(p=>p.crop===id&&!p.mutation).reduce((n,p)=>n+p.count,0);
const shape=(name)=>glyphs[name]??icon(name);

function row({art,title,sub='',actions='',cls=''}) {
  return '<div class="bb-row '+cls+'">'+art+'<div class="bb-row-main"><b>'+title+'</b>'+
    (sub?'<div class="bb-row-sub">'+sub+'</div>':'')+'</div>'+actions+'</div>';
}
function genes(p) {
  return '<div class="bb-genes">'+Object.entries(p.genes).map(([k,v])=>
    '<span><b>'+v+'</b><span>'+esc(k)+'</span><i style="--gene:'+v+'%"></i></span>').join('')+'</div>';
}
function listOptions(items, name, format) {
  return '<select name="'+name+'" required><option value="" disabled selected>Choose '+(name==='friend'?'a friend':'a seed')+'</option>'+
    items.map(x=>'<option value="'+keyOf(x.id??x.uid)+'">'+esc(format(x))+'</option>').join('')+'</select>';
}
function artCrop(p) {
  const species=CROPS[p.crop];
  return token(species.icon,MUTATIONS[p.mutation]?.color??species.color);
}
function petTitle(p) { return p.name||PETS[p.species].name; }
function chipText(p) {return p.name?p.name+' · '+PETS[p.species].name:PETS[p.species].name;}
function getPetLook(p) {return ['Cream','Copper','Umber','Lilac','Ochre','Mint'][p.coat]+' coat · '+['plain','patches','freckles','spotted'][p.mark];}

let audio;
function prepareSound(allowed) {
  if(!allowed)return;
  try { audio??=new AudioContext(); if(audio.state==='suspended')audio.resume().catch(()=>{}); } catch {}
}
function sound(kind) {
  if(audio?.state!=='running')return;
  const melody=kind==='hatch'?[392,523,659,784,1047]:kind==='rare'?[494,659,988]:[440,587,740];
  for(const [i,hz] of melody.entries()){
    const at=audio.currentTime+i*.065,o=audio.createOscillator(),gain=audio.createGain();
    o.type='sine';o.frequency.value=hz;gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(i===0?.07:.043,at+.018);
    gain.gain.exponentialRampToValueAtTime(.0001,at+.38);
    o.connect(gain).connect(audio.destination);o.start(at);o.stop(at+.4);
  }
}

export async function mountGarden(host,{store,active,go}) {
  const service=new GardenStore(store);
  await service.start();
  if(!active())return ()=>{};
  let tab='garden',selection=null,seedId=service.garden.seeds[0]?.id??null,view=null,decorating=false,decorSlot=null;
  let garden=service.garden,busy=false,sheet=null,alive=true,people=null,mail=null,fairRows=null,friendError='',shelf='basket';
  let lastTick='', toolsOpen=false, touchStart=null, toolTrigger=null;
  const phone=matchMedia('(max-width: 600px) and (orientation: portrait)');
  const navName=id=>TABS.find(t=>t[0]===id)?.[1]??'Greenhouse';
  const clock=()=>Date.now();
  const actor=()=>garden.seeds.find(s=>s.id===seedId)||null;
  const openNav=(id,scroll=false,trigger=null)=>{
    if(view&&id!=='garden')leaveVisit();
    if(phone.matches&&toolsOpen&&tab===id&&trigger?.closest('.bb-nav'))return closeTools();
    tab=id;decorating=false;toolsOpen=phone.matches;toolTrigger=trigger;
    render();
    pane.scrollTop=0;
    if(id==='friends')loadFriends();
    if(toolsOpen)shell.querySelector('.bb-tool-close').focus({preventScroll:true});
    else if(scroll&&matchMedia('(max-width: 795px)').matches)
      pane.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  function closeTools(restore=true){
    toolsOpen=false;
    render();
    if(restore&&toolTrigger?.isConnected)toolTrigger.focus({preventScroll:true});
  }
  const gameStatus=()=>({
    cloud:'Cloud save',practice:'On this device',device:'On this device',disconnected:'Cloud disconnected'
  })[service.mode]||'Connecting';
  host.innerHTML='<div class="bb-shell"><div class="bb-heading"><div>'+
    '<div class="bb-overline" id="bb-location"></div><h1>Backyard <em>Bounty</em></h1></div>'+
    '<div class="bb-wallet" id="bb-wallet"></div></div>'+
    '<div class="bb-layout"><section class="bb-play" aria-label="Walkable garden"><div class="bb-stage">'+
    '<canvas tabindex="0" aria-label="Garden map. Tap a bed or path. Arrow keys and W A S D move your gardener. Use the Garden tab to reach beds without the map."></canvas>'+
    '<div class="bb-weather" id="bb-weather"></div><div class="bb-map-tools">'+
    btn('−','zoom','out','map','aria-label="Zoom out"')+btn('+','zoom','in','map','aria-label="Zoom in"')+
    btn('◎','zoom','reset','map','aria-label="Center garden"')+'</div>'+
    '<div class="bb-map-note" id="bb-map-note"></div></div><div class="bb-quick" id="bb-quick"></div><div class="bb-game-foot" id="bb-game-foot"></div></section>'+
    '<button type="button" class="bb-dimmer" data-bb="closeTools" tabindex="-1" aria-label="Close garden tools"></button>'+
    '<div class="bb-controls"><nav class="bb-nav" aria-label="Backyard Bounty">'+TABS.map(([key,title,img])=>
      '<button type="button" data-bb="tab" data-item="'+key+'"><span aria-hidden="true">'+shape(img)+'</span>'+title+'</button>').join('')+'</nav>'+
    '<div class="bb-tool-sheet" id="bb-tool-sheet"><div class="bb-tool-head"><strong id="bb-tool-title"></strong>'+
    btn('×','closeTools','','bb-tool-close','aria-label="Close garden tools"')+'</div>'+
    '<aside class="bb-pane" id="bb-pane" aria-label="Garden tools"></aside></div></div></div></div>';
  const shell=host.querySelector('.bb-shell'), pane=shell.querySelector('#bb-pane');
  const element=id=>shell.querySelector('#bb-'+id);
  const map=mountMap(shell.querySelector('canvas'),()=>({garden,selection,view,decorating,overlay:toolsOpen||!!sheet?.open}),selectPlot,name=>openNav(name,true),index=>{decorSlot=index;show('decor');});
  const stop=service.watch(remote=>{garden=remote;refresh();});
  const onStorage=e=>{if(['practice','device'].includes(service.mode)&&e.key===service.key){garden=service.readLocal();refresh();}};
  window.addEventListener('storage',onStorage);
  function refresh() {
    if(!alive)return;
    if(seedId&&!actor())seedId=null;
    if(!seedId)seedId=garden.seeds[0]?.id??null;
    render();
  }
  function groupCount(group) {
    return group.seeds.length+' seed'+(group.seeds.length===1?'':'s')+(group.bred?' · '+group.bred+' bred':'');
  }
  function seedStrip() {
    const groups=seedGroups(garden.seeds);
    if(!groups.length)return empty('Your seed tin is empty. The Seed Shed always has radishes.');
    const selected=actor();
    return '<div class="bb-seeds">'+groups.map(group=>{
      const crop=CROPS[group.crop], on=selected?.crop===group.crop;
      return btn(token(crop.icon,crop.color)+'<span><b>'+esc(crop.name)+'</b><small>'+esc(groupCount(group))+'</small></span>',
        'seedGroup',group.crop,'seed '+(on?'is-selected':''),'aria-pressed="'+on+'"');
    }).join('')+'</div>';
  }
  function seedMetrics(seed) {
    const stat=previewSeed(seed,garden), crop=CROPS[seed.crop];
    const relative=stat.sizeChange===0?'Typical size':
      Math.abs(stat.sizeChange)+'% '+(stat.sizeChange>0?'heavier':'lighter')+' than size 50';
    const faster=Math.round((1-stat.growth/stat.baseGrowth)*100);
    const pace=faster===0?'Typical growing time':Math.abs(faster)+'% '+(faster>0?'faster':'slower')+' than vigor 50';
    return '<dl class="bb-seed-metrics">'+[
      ['First harvest',duration(stat.growth),pace],
      ['Estimated weight',weightLabel(stat.lowWeight)+'–'+weightLabel(stat.highWeight),relative+(stat.colossal?' · Can grow Colossal':'')],
      ['Yield',stat.extraChance?stat.extraChance+'% chance of 2':'1 per harvest',
        crop.harvests+' harvest'+(crop.harvests===1?'':'s')+' per plant'],
      ['Color',seed.genes.color<44?'Cooler tones':seed.genes.color>56?'Warmer tones':'Typical color','Inherited tint']
    ].map(([label,value,note])=>'<div><dt>'+esc(label)+'</dt><dd><b>'+esc(value)+'</b><small>'+esc(note)+'</small></dd></div>').join('')+
      '</dl>'+(seed.mutation?'<p class="bb-inherited">'+esc(MUTATIONS[seed.mutation].name)+' · '+stat.returnChance+'% chance it appears at harvest</p>':'');
  }
  function quickTools() {
    if(view)return btn('Show Shelf','tab','garden','quick-seed');
    const seed=actor(), plot=selection===null?null:garden.slots[selection];
    const count=seed?garden.seeds.filter(s=>s.crop===seed.crop).length:0;
    let bed='';
    if(plot){
      const ready=clock()>=plot.ready;
      bed='<div class="bb-quick-bed"><div><b>'+esc(cropName(plot.seed))+'</b><small>'+
        (ready?'Ready to pick':timer(plot.ready))+'</small></div>'+
        (ready?btn('Harvest','grow','harvest','primary'):plot.watered?tags('Watered'):btn('Water','grow','water'))+'</div>';
    } else if(selection!==null&&selection>=plotCount(garden))bed='<span class="bb-quick-hint">Bed locked</span>';
    else if(garden.stats.harvests<2)bed='<span class="bb-quick-hint">Tap a bed to plant or pick</span>';
    return btn((seed?artCrop(seed):token('✿'))+'<span><b>'+esc(seed?cropName(seed):'Seed Tin')+
      '</b><small>'+(seed?count+' '+CROPS[seed.crop].name+(count===1?' seed':' seeds'):'Choose a seed')+'</small></span>','sheet','seeds','quick-seed')+bed;
  }
  function plotCard() {
    const g=view||garden;
    if(selection===null)return '';
    const plot=g.slots[selection];
    const number='Bed '+(selection+1);
    if(!plot){
      if(view)return section(number,empty('Empty bed.'));
      if(selection>=plotCount(garden))return section(number,hint('This bed opens with a garden expansion.')+btn('See expansions','tab','garden'));
      const seed=actor();
      return section(number,
        seed?row({art:artCrop(seed),title:esc(cropName(seed)),sub:'Selected seed',
          actions:btn('Plant','grow','plant','primary')}):hint('Choose a seed before planting.'));
    }
    const crop=CROPS[plot.seed.crop],ready=clock()>=plot.ready;
    const p=ready?phenotype(plot,view?{pet:null,pets:[]}:garden):null;
    let controls='';
    if(!view)controls=ready?btn('Harvest','grow','harvest','primary'):
      btn('Water','grow','water','',''+(plot.watered?'disabled':''));
    return section(number,row({art:artCrop(p||plot.seed),title:esc(cropName(plot.seed)),
      sub:(ready?esc(weightLabel(p.weight))+' · '+esc(saleLabel(p.value))+' coins':'Ready in '+timer(plot.ready))+
        (p?' '+mutationTag(p)+' '+reserve(p):''),
      actions:controls})+
      (!view&&!ready?'<div class="bb-mini-line">'+
        (plot.watered?'Watered · ':'')+(plot.n+1)+' of '+crop.harvests+
        ' harvests '+btn('Clear bed','clear','','quiet')+'</div>':''));
  }
  function gardenPane() {
    if(view)return plotCard()+section('Show Shelf',view.display.length?view.display.map(p=>row({
      art:artCrop(p),title:esc(cropName(p)),sub:esc(weightLabel(p.weight))+' '+mutationTag(p)
    })).join(''):empty('This gardener hasn’t put a crop on display yet.'))+
      (view.pet?section('Companion',row({art:token(PETS[view.pet.species].icon,PET_COATS[view.pet.coat]),
        title:esc(petTitle(view.pet)),sub:esc(getPetLook(view.pet))})):'' );
    const ready=garden.slots.filter(p=>p&&clock()>=p.ready).length;
    const expansion=EXPANSIONS[garden.expansion+1];
    const starter=garden.stats.harvests<2;
    return (starter?'<div class="bb-tip"><b>Start with a seed</b><p>Tap an empty bed to plant. Tap a ripe crop to harvest it. Try watering while it grows.</p></div>':'')+
      plotCard()+section('Seed Tin',seedStrip(),btn('View all · '+garden.seeds.length,'sheet','seeds','quiet'))+
      section('Garden Beds','<div class="bb-bed-key" aria-label="Select a garden bed">'+garden.slots.slice(0,plotCount(garden)).map((p,i)=>{
        const done=p&&clock()>=p.ready;
        return btn((p?CROPS[p.seed.crop].icon:'·')+' <span>'+ (i+1)+'</span>','bed',i,
          'bed '+(selection===i?'is-selected ':'')+(done?'ripe':''),'aria-label="Bed '+(i+1)+', '+(p?(done?'ready to harvest':'growing'):'empty')+'" aria-pressed="'+(selection===i)+'"');
      }).join('')+'</div>'+ (ready>1?'<div class="bb-multi">'+btn('Harvest '+ready+' ready beds','harvestReady','','primary')+'</div>':''))+
      (expansion?section('Expand',row({art:token('↗','#dbc79c'),title:esc(expansion.name),sub:expansion.count+' beds · Level '+expansion.level,
        actions:btn(saleLabel(expansion.cost)+' coins','expand','','',level(garden)<expansion.level?'disabled':'')})):'')+
      section('Make it yours',hint(decorating?'Tap a marked spot to place a decoration.':'Add flowers, path lights, a bench, or a rose arch.'),
        btn(decorating?'Done':'Decorate','decorate','','quiet'))+
      (decorating?'<div class="bb-bed-key" aria-label="Decoration spots">'+Array.from({length:8},(_,i)=>
        btn((garden.decor[i]?DECOR[garden.decor[i]].icon:'＋')+' '+(i+1),'decorSpot',i,'bed','aria-label="Decoration spot '+(i+1)+'"')).join('')+'</div>':'');
  }
  function shopPane() {
    const offers=market(garden,clock()), rare=offers.find(o=>o.rare);
    const line=o=>row({art:token(o.icon,o.color),title:esc(o.name),sub:esc(o.locked?'Garden Level '+o.tier:
      duration(o.time*1000)+' to grow · '+(o.harvests>1?o.harvests+' harvests':'one harvest'))+
      (o.rare?' '+tags(o.left+' in stock','mutation'):''),
      actions:btn(saleLabel(o.price)+' coins','buy',o.id,'',o.locked||o.left===0?'disabled':'')});
    return '<div class="bb-panel-head bb-shop-art"><h2>The Seed Shed</h2><p>Choose a crop to buy seeds.</p></div>'+
      section('Rare Seed',line(rare),timer(weather(clock()).end,'Restocked'))+
      section('Seeds',offers.filter(o=>!o.rare).map(line).join(''));
  }
  function marketPane() {
    const g=garden, normal=g.produce.filter(p=>!p.mutation);
    const all=normal.reduce((n,p)=>n+p.value,0);
    const mode=shelf==='basket'?g.produce:g.display;
    return '<div class="bb-panel-head"><h2>Farm Stand</h2><p>Sell produce or fill orders for extra coins.</p></div>'+
      section('Today’s Orders',orders(g,clock()).map(o=>{
        const c=CROPS[o.crop],have=tally(g,o.crop);
        return row({art:token(c.icon,c.color),title:o.qty+' × '+esc(c.name),sub:o.done?'Filled today':
          o.lock?'Garden Level 3':Math.min(have,o.qty)+' / '+o.qty+' ready · '+o.payout+' coins',
          actions:o.done?tags('✓ Filled'):btn('Fill','fill',o.id,'',o.lock||have<o.qty?'disabled':'')});
      }).join(''))+
      section('Harvests','<div class="bb-segment">'+btn('Basket · '+g.produce.length,'shelf','basket',shelf==='basket'?'is-selected':'')+
        btn('Show Shelf · '+g.display.length,'shelf','display',shelf==='display'?'is-selected':'')+'</div>'+
        (shelf==='basket'&&normal.length?'<div class="bb-multi">'+btn('Sell ordinary produce · '+saleLabel(all),'sellAll','','primary')+'</div>':'')+
        (mode.length?mode.map(p=>row({art:artCrop(p),title:esc(cropName(p)),sub:esc(weightLabel(p.weight))+
          ' · '+saleLabel(p.value)+' coins '+mutationTag(p),actions:btn('Inspect','produce',p.id)})).join(''):
          empty(shelf==='basket'?'Your basket is empty. Harvest a ripe bed.':'Put a favorite harvest on display for visitors.')));
  }
  function benchPane() {
    const g=garden;
    const products=g.produce;
    return '<div class="bb-panel-head"><h2>Greenhouse</h2><p>Save seeds from a harvest or cross two plants from the same family.</p></div>'+
      section('Seed Bench',products.length?products.map(p=>row({art:artCrop(p),title:esc(cropName(p)),
        sub:'Gen '+p.generation+' · '+esc(CROPS[p.crop].family)+' '+mutationTag(p)+' '+reserve(p),
        actions:btn('Breed','breed',p.id)})).join(''):empty('Harvest a crop to bring it to the seed bench.'))+
      (level(g)<2?hint('Crossbreeding opens at Garden Level 2. You can already save seeds from one harvest.'):'');
  }
  function petsPane() {
    const g=garden, current=petOf(g);
    const nest=g.nest, outside=yardIds(g);
    const display=p=>{
      const type=PETS[p.species],following=p.id===g.pet,roaming=outside.includes(p.id);
      return row({art:token(type.icon,PET_COATS[p.coat]),title:esc(petTitle(p)),
        sub:following?'Following · Bond '+current.bond:roaming?'Roaming the garden':'In storage',
        actions:btn('Manage','pet',p.id,following?'is-selected':'')});
    };
    return '<div class="bb-panel-head"><h2>Pet Lodge</h2><p>Your follower gives its perk. Other pets out in the garden roam freely.</p></div>'+
      section('Incubator',nest?row({art:token(EGGS[nest.type].icon,EGGS[nest.type].color),title:esc(EGGS[nest.type].name),
        sub:clock()<nest.ready?'Hatches in '+timer(nest.ready):'Ready to hatch',
        actions:clock()>=nest.ready?btn('Hatch','hatch','','primary'):tags('Warming')}):
        empty(g.eggs.length?'Choose an egg from your basket.':'Find eggs while harvesting, filling orders, or at the lodge.'))+
      (g.eggs.length?section('Egg Basket',g.eggs.map(e=>{
        const type=EGGS[e.type];
        return row({art:token(type.icon,type.color),title:esc(type.name),sub:duration(type.time*1000)+' to hatch',
          actions:btn('Incubate','incubate',e.id,'',nest?'disabled':'')});
      }).join('')):'')+
      section('Out in the Garden',outside.length?outside.map(id=>display(g.pets.find(p=>p.id===id))).join(''):
        empty('Let a pet out to roam or choose one to follow you.'),tags(outside.length+' / '+YARD_LIMIT))+
      section('Storage',g.pets.length>outside.length?g.pets.filter(p=>!outside.includes(p.id)).map(display).join(''):
        empty('Pets go here when the garden is full.'),tags(String(g.pets.length-outside.length)))+
      section('Egg Shop',Object.entries(EGGS).map(([id,e],i)=>row({art:token(e.icon,e.color),title:esc(e.name),
        sub:'Garden Level '+(2+i*2)+' · '+duration(e.time*1000),
        actions:btn(saleLabel(e.price)+' coins','buyEgg',id,'',level(g)<2+i*2?'disabled':'')})).join(''));
  }
  function journalPane() {
    const g=garden;
    return '<div class="bb-panel-head"><h2>Garden Journal</h2><p>'+Object.keys(g.journal).length+' of '+Object.keys(CROPS).length+' crops discovered</p></div>'+
      '<div class="bb-stat-grid">'+[['Harvests',g.stats.harvests],['Mutations',g.stats.mutations],['Seeds bred',g.stats.bred]].map(([k,v])=>
        '<div><b>'+saleLabel(v)+'</b><span>'+k+'</span></div>').join('')+'</div>'+
      section('Field Notes',Object.entries(CROPS).map(([id,c])=>{
        const log=g.journal[id];
        return row({art:token(log||!c.rare?c.icon:'✧',log?c.color:'#ddd9b9'),
          title:log||!c.rare?esc(c.name):'Undiscovered crop',sub:log?esc(weightLabel(log.weight))+' record · Gen '+log.generation+
            ' '+log.mutations.map(m=>tags(MUTATIONS[m].name,'mutation')).join(' '):'No harvest recorded'});
      }).join(''));
  }
  function friendsPane() {
    if(service.mode!=='cloud')return '<div class="bb-panel-head"><h2>Friends</h2><p>Garden visits, seed deliveries, and fairs use a synced Rec Club garden.</p></div>'+
      (store.offline?hint('Sign in through The Rec Club to share a garden.'):
        hint(service.mode==='disconnected'?'Reconnect to open your cloud garden.':'Your current garden is on this device.')+
        btn('Reconnect','reconnect','','primary'));
    const heading='<div class="bb-panel-head"><h2>Friends</h2><p>Visit gardens and send seeds to your Rec Club friends.</p></div>';
    if(friendError)return heading+empty(friendError)+btn('Try again','reloadFriends');
    if(!people)return heading+hint('Finding your friends…');
    const outgoing=mail.filter(e=>e.from===service.uid);
    const incoming=mail.filter(e=>e.to===service.uid);
    const delivery=e=>{
      const outgoing=e.from===service.uid,other=people.find(p=>p.uid===(outgoing?e.to:e.from));
      const p=e.status==='accepted'?e.payment:e.seed;
      return row({art:artCrop(p),title:esc(cropName(p)),sub:esc(outgoing?(e.status==='accepted'?'Trade seed from ':e.status==='declined'?'Returned by ':'To '):'From ')+
        esc(other?.name||(!outgoing?e.fromName:'a friend'))+
        (e.want&&e.status==='open'?' · Wants '+esc(CROPS[e.want].name):'')+' '+mutationTag(p),
        actions:btn(outgoing?(e.status==='open'?'Manage':'Claim'):'Open','delivery',e.id)});
    };
    return heading+section('Garden Visits',people.length?people.map(p=>row({art:token('♧','#c4d6a8'),title:esc(p.name),
      sub:'Rec Club friend',actions:'<div class="bb-small-actions">'+btn('Visit','visit',p.uid)+btn('Send','send',p.uid)+'</div>'})).join(''):
      empty('Add a friend using their Rec Club username.'),btn('Manage friends','friendHub','','quiet'))+
      section('Seed Deliveries',(incoming.length||outgoing.length)?[...incoming,...outgoing].map(delivery).join(''):empty('There are no open deliveries.'),
        btn('Refresh','reloadFriends','','quiet'))+
      fairPane();
  }
  function fairPane() {
    const week=fairWeek(clock()), harvests=[...garden.produce,...garden.display];
    return section('County Fair',hint('New judging week in ')+timer(fairEnd(clock()),'New week')+
      FAIR_CLASSES.map((c,i)=>{
        const scores=(fairRows||[]).flatMap(person=>{
          const entry=person.scene?.fair?.[i];
          return entry?.week===week?[{...entry,name:person.name}]:[];
        });
        const my=garden.fair[i];
        if(my?.week===week)scores.push({...my,name:service.name});
        scores.sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
        const has=harvests.some(p=>canFair(p,c.kind));
        return '<div class="bb-fair"><div class="bb-section-head"><b>'+esc(c.name)+'</b>'+
          btn('Enter','fairEntry',i,'',has?'':'disabled')+'</div>'+hint(c.description)+
          (scores.length?scores.slice(0,10).map((s,rank)=>'<div class="bb-fair-row"><span>'+ (rank+1)+'. '+esc(s.name)+
            '</span><b>'+esc(c.field==='weight'?weightLabel(s.score):saleLabel(s.score)+' coins')+'</b></div>').join(''):'')+'</div>';
      }).join(''));
  }
  const views={garden:gardenPane,shop:shopPane,market:marketPane,pets:petsPane,journal:journalPane,friends:friendsPane,bench:benchPane};

  function render() {
    const g=garden, now=clock(), w=weather(now), y=level(g);
    const visit=view?esc(view.name)+'’s garden':esc(EXPANSIONS[g.expansion].name);
    element('location').innerHTML=visit;
    element('wallet').innerHTML=view?btn('Return home','leaveVisit','','primary'):
      '<div aria-label="Garden level '+y+'"><b>Level '+y+'</b><i style="--xp:'+Math.max(3,(g.xp-21*(y-1)**2)/(levelTarget(g)-21*(y-1)**2)*100)+'%"></i></div>'+
      '<div class="bb-coins"><span aria-hidden="true">◉</span><b>'+saleLabel(g.coins)+'</b><small>coins</small></div>';
    element('weather').innerHTML='<b><span aria-hidden="true">'+w.icon+'</span> '+esc(w.name)+'</b><small>'+timer(w.end,'Changing')+
      ' · '+esc(w.next)+' next</small>';
    shell.classList.toggle('bb-tools-open',toolsOpen&&phone.matches);
    shell.querySelector('.bb-play').inert=toolsOpen&&phone.matches;
    element('tool-title').textContent=navName(tab);
    element('quick').innerHTML=phone.matches?quickTools():'';
    element('map-note').textContent=decorating?'Choose a decoration spot':view?'Visiting '+view.name:
      petOf(g)?petTitle(petOf(g))+' is with you':'Tap a bed or path';
    element('game-foot').innerHTML='<span>v'+GARDEN_VERSION+' · '+gameStatus()+'</span>'+
      '<div>'+(service.mode==='disconnected'?btn('Reconnect','reconnect','','quiet'):'')+(!view?btn('Greenhouse','tab','bench','quiet'):'')+btn('Controls','sheet','help','quiet')+'</div>';
    shell.querySelectorAll('.bb-nav button').forEach(b=>{
      const selected=b.dataset.item===tab;
      if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
      if(phone.matches){
        b.setAttribute('aria-controls','bb-tool-sheet');
        b.setAttribute('aria-expanded',String(toolsOpen&&selected));
      } else {
        b.removeAttribute('aria-expanded');b.removeAttribute('aria-controls');
      }
      b.disabled=!!view&&b.dataset.item!=='garden';
    });
    const scroll=pane.scrollTop;
    pane.innerHTML=views[tab]();
    pane.scrollTop=scroll;
    pane.toggleAttribute('aria-busy',busy);
    lastTick=tickKey();
  }
  function tickKey() {
    const now=clock();
    return [weather(now).end,Math.floor(now/86_400_000),garden.nest&&now>=garden.nest.ready,
      ...garden.slots.map(p=>p&&now>=p.ready)].join('/');
  }
  function stepTick() {
    const now=clock();
    if(tickKey()!==lastTick)render();
    [shell,sheet].filter(x=>x?.isConnected).forEach(root=>root.querySelectorAll('[data-until]').forEach(el=>{
      el.textContent=+el.dataset.until>now?duration(+el.dataset.until-now):el.dataset.ready;
    }));
  }
  function selectPlot(i,unlocked,fromMap=false) {
    if(!view)tab='garden';
    if(fromMap&&phone.matches)toolsOpen=false;
    selection=i;
    if(!fromMap)map.focusPlot(i);
    if(fromMap&&unlocked&&!view&&!busy&&!decorating){
      const plant=garden.slots[i];
      if(plant&&clock()>=plant.ready)return grow('harvest',i);
      if(!plant&&actor())return grow('plant',i);
    }
    render();
  }
  function grow(type,plot=selection) {
    if(view||plot===null||busy)return;
    const seed=type==='plant'?actor()?.id:null;
    if(type==='plant'&&!seed)return show('seeds');
    const work=()=>run(()=>service.mutate(type,{plot,...(seed?{seed}:{})}),type,plot);
    render();
    map.focusPlot(plot,work);
  }
  function outcome(r,type,plot) {
    toast(r.message);
    if(type==='harvest'||type==='harvestReady'){
      const list=type==='harvest'?[{plot,...r.payload}]:r.payload;
      const interesting=list.filter(x=>x.result.mutation).sort((a,b)=>b.result.value-a.result.value);
      for(const item of list)map.effect(item.plot,item.result.mutation?MUTATIONS[item.result.mutation].name:'+'+saleLabel(item.result.value)+' value');
      const extras=list.flatMap(x=>x.extras);
      if(interesting.length){
        const rare=interesting[0].result;
        toast(MUTATIONS[rare.mutation].name+' '+cropName(rare)+' · '+weightLabel(rare.weight)+(rare.heritable?' · Heritable':'')+
          (extras.length?' · Found '+extras[0]:''));
      } else if(extras.length)toast('Found '+extras.join(', ')+'.');
      if(store.user?.sound)sound(interesting.length?'rare':'harvest');
    }
    if(type==='saveSeed'||type==='cross'){
      show('seedResult',r.payload.map(seed=>seed.id));
    }
    if(type==='hatch'){
      if(store.user?.sound)sound('hatch');
      show('hatch',r.payload.id);
    }
  }
  async function run(job,type,plot) {
    if(busy||!alive)return;
    prepareSound(store.user?.sound);
    busy=true;
    pane.setAttribute('aria-busy','true');
    try{
      const r=await job();
      if(!alive)return;
      garden=service.garden||r.garden;
      if(sheet?.open)sheet.close();
      refresh();
      outcome(r,type,plot);
      if(tab==='friends')loadFriends();
    }catch(e){
      if(alive)toast(e?.code==='permission-denied'?'Garden access was denied. Check your Rec Club connection.':e.message);
    }finally{
      busy=false;
      if(alive)pane.removeAttribute('aria-busy');
    }
  }
  async function loadFriends() {
    if(service.mode!=='cloud')return;
    try{
      const [nextPeople,nextMail]=await Promise.all([service.friends(),service.exchanges()]);
      const rows=await Promise.all(nextPeople.map(p=>service.visit(p.uid).then(scene=>({...p,scene})).catch(()=>p)));
      if(!alive)return;
      people=nextPeople;mail=nextMail;fairRows=rows;friendError='';
    }catch(error){friendError=error.message||'Couldn’t load your friends.';}
    if(alive&&tab==='friends'&&!view)render();
  }
  async function visit(uid) {
    try{
      const scene=await service.visit(uid);
      if(!alive)return;
      if(!scene){toast('This friend is still getting their garden started.');return;}
      view=scene;selection=null;decorating=false;tab='garden';toolsOpen=false;map.reset();render();
    }catch(e){toast(e.message);}
  }
  function leaveVisit(){view=null;selection=null;map.reset();}
  function newSheet(title,body) {
    sheet=modal(title,'<div class="bb-sheet">'+body+'</div>');
    sheet.classList.add('bb-dialog');
    const content=sheet.querySelector('.bb-sheet');
    content.onclick=handle;
    content.onsubmit=formSubmit;
    return sheet;
  }
  function show(kind,id) {
    const g=garden;
    if(kind==='help'){
      return newSheet('Garden Controls',
        '<div class="bb-control-list"><p><b>Touch or mouse</b><br>Tap a path to walk, an empty bed to plant your selected seed, or a ripe plant to harvest. Drag the map to pan. Pinch or use + and − to zoom.</p>'+
        '<p><b>Keyboard</b><br>Focus the map and use the arrow keys or W A S D to walk. Tab to the bed and seed buttons to plant, water, or harvest.</p>'+
        '<p><b>While you’re away</b><br>Planted crops grow and incubated eggs warm up until they’re ready to collect.</p></div>');
    }
    if(kind==='seeds'){
      const groups=seedGroups(g.seeds);
      return newSheet('Seed Tin · '+g.seeds.length,groups.length?groups.map(group=>{
        const open=(id??g.seeds.find(seed=>seed.id===seedId)?.crop)===group.crop||groups.length===1;
        const crop=CROPS[group.crop];
        const entries=group.seeds.slice().sort((a,b)=>b.generation-a.generation||Number(!!b.mutation)-Number(!!a.mutation));
        return '<details class="bb-seed-group" '+(open?'open':'')+'><summary>'+token(crop.icon,crop.color)+
          '<span><b>'+esc(crop.name)+'</b><small>'+esc(groupCount(group))+'</small></span></summary>'+
          entries.map((seed,i)=>{
            const stat=previewSeed(seed,g);
            return row({art:artCrop(seed),title:esc(seed.label||('Seed '+(i+1))),sub:
              'Gen '+seed.generation+' · '+duration(stat.growth)+' · '+weightLabel(stat.lowWeight)+'–'+weightLabel(stat.highWeight)+' '+mutationTag(seed),
              actions:'<div class="bb-small-actions">'+btn(seed.id===seedId?'Selected':'Use','seed',seed.id,seed.id===seedId?'is-selected':'')+
                btn('Traits','seedTraits',seed.id)+'</div>'});
          }).join('')+'</details>';
      }).join(''):empty('Buy more seeds from the Seed Shed.'));
    }
    if(kind==='seedTraits'){
      const p=g.seeds.find(s=>s.id===id);
      if(!p)return;
      return newSheet(cropName(p),row({art:artCrop(p),title:esc(CROPS[p.crop].name),sub:'Gen '+p.generation+' '+mutationTag(p)})+
        seedMetrics(p)+genes(p)+hint(p.parents.length?'Bred from '+p.parents.length+' parent harvest'+(p.parents.length===1?'':'s')+'.':'First-generation seed.')+
        '<div class="bb-small-actions">'+btn('Use this seed','seed',p.id,'primary')+btn('Back to Seed Tin','seedGroup',p.crop)+btn('Discard…','discardAsk',p.id,'quiet')+'</div>');
    }
    if(kind==='seedResult'){
      const batch=id.map(seed=>g.seeds.find(x=>x.id===seed)).filter(Boolean);
      if(!batch.length)return;
      return newSheet(batch.length+' '+(batch.length===1?'new seed':'new seeds'),batch.map((seed,i)=>
        '<section class="bb-new-seed">'+row({art:artCrop(seed),title:esc(cropName(seed)),sub:'Seed '+(i+1)+' · Gen '+seed.generation+' '+mutationTag(seed),
          actions:btn('Use','seed',seed.id,'primary')})+seedMetrics(seed)+'</section>').join(''));
    }
    if(kind==='buy'){
      const o=market(g,clock()).find(p=>p.id===id);
      if(!o)return;
      const options=[1,2,5].filter(n=>o.left===null||n<=o.left);
      return newSheet(o.name,row({art:token(o.icon,o.color),title:'Seed packet',sub:duration(o.time*1000)+' to grow'})+
        '<div class="bb-small-actions">'+options.map(n=>btn(n+' · '+saleLabel(o.price*n)+' coins','confirmBuy',id,n===1?'primary':'',
          'data-qty="'+n+'" '+(g.coins<o.price*n?'disabled':''))).join('')+'</div>');
    }
    if(kind==='produce'){
      const p=[...g.produce,...g.display].find(c=>c.id===id);
      if(!p)return;
      const displayed=g.display.some(c=>c.id===id);
      return newSheet(cropName(p),row({art:artCrop(p),title:esc(weightLabel(p.weight))+' · '+p.count+' picked',
        sub:saleLabel(p.value)+' coins · Gen '+p.generation+' '+mutationTag(p)+' '+reserve(p)})+genes(p)+
        '<div class="bb-small-actions">'+(displayed?btn('Move to basket','undisplay',id):
          btn('Sell · '+saleLabel(p.value),'sell',id,'primary')+btn('Display','display',id)+btn('Seed Bench','breed',id))+'</div>');
    }
    if(kind==='breed'){
      const p=g.produce.find(c=>c.id===id);
      if(!p)return;
      const pairs=g.produce.filter(c=>compatible(p,c));
      const bench=newSheet('Seed Bench',row({art:artCrop(p),title:esc(cropName(p)),sub:'Gen '+p.generation+' '+mutationTag(p)+' '+reserve(p)})+
        seedMetrics({...p,mutation:null})+
        hint('Breeding carries traits like size and growing speed into the next generation. Use a harvest marked Heritable for a chance to pass its mutation down.')+
        '<form class="bb-form" data-form="breed" data-item="'+keyOf(p.id)+'"><label>Line name (optional)'+field('label',p.label?esc(p.label):'Copper Creek')+'</label>'+
        (pairs.length&&level(g)>=2?'<label>Second parent<select name="partner"><option value="">Save seeds from one harvest</option>'+
          pairs.map(c=>'<option value="'+keyOf(c.id)+'">'+esc(cropName(c)+' · Size '+c.genes.size+' · Vigor '+c.genes.vigor+
            (c.heritable?' · Heritable '+MUTATIONS[c.mutation].name:''))+'</option>').join('')+'</select></label>':
          hint(level(g)<2?'Crossbreeding opens at Garden Level 2.':'Harvest another plant from the same crop family to cross them.'))+
        '<div class="bb-breed-preview" aria-live="polite"></div><button class="bb-button primary" type="submit">Save 1 seed</button></form>');
      const form=bench.querySelector('form[data-form="breed"]');
      const update=()=>{
        const partner=pairs.find(c=>c.id===form.elements.partner?.value);
        form.querySelector('[type="submit"]').textContent=partner?'Make 2 seeds':'Save 1 seed';
        const {mutations,chance}=seedInheritance(p,partner,g);
        const mutationNote=mutations.length?'<p class="bb-inherited">'+Math.round(chance*100)+'% chance per seed to inherit '+
          mutations.map(m=>esc(MUTATIONS[m].name)).join(' or ')+'</p>':'';
        form.querySelector('.bb-breed-preview').innerHTML=mutationNote+(partner?
          '<b>2 harvests → 2 crossed seeds</b>'+
          (p.crop===partner.crop?hint('Both seeds will be '+CROPS[p.crop].name+'.'):
            hint('Each seed can be either '+CROPS[p.crop].name+' or '+CROPS[partner.crop].name+'.'))+
          row({art:artCrop(partner),title:esc(cropName(partner)),sub:reserve(partner)})+
          seedMetrics({...partner,mutation:null}):
          '<b>1 harvest → 1 seed</b>'+hint('The harvest is used up when you save its seed.'));
      };
      form.addEventListener('change',update);update();
      return bench;
    }
    if(kind==='hatch'||kind==='pet'){
      const p=g.pets.find(x=>x.id===id);
      if(!p)return;
      const species=PETS[p.species],hatched=kind==='hatch',outside=yardIds(g);
      const following=g.pet===id, roaming=outside.includes(id), full=outside.length>=YARD_LIMIT;
      const petState=following?'Following you':roaming?'Roaming the garden':'In storage';
      const banner=hatched?'<div class="bb-hatch" style="--coat:'+PET_COATS[p.coat]+'"><span aria-hidden="true">✦</span>'+
        '<div class="bb-egg-crack">🥚</div><canvas class="bb-hatch-pet" width="192" height="154" aria-label="'+
        esc(getPetLook(p))+'"></canvas><span aria-hidden="true">✧</span></div>':'';
      const reveal=newSheet(hatched?'Look who hatched!':petTitle(p),banner+
        row({art:token(species.icon,PET_COATS[p.coat]),title:esc(chipText(p)),sub:esc(getPetLook(p))+' '+tags(petState)})+
        hint(species.perk+' This perk applies when the pet follows you.')+
        (!roaming&&full?hint('The garden is full. Move a pet to storage to make room.'):'')+
        '<form class="bb-form" data-form="petName" data-item="'+keyOf(id)+'"><label>Nickname<input name="name" maxlength="20" value="'+esc(p.name)+'" placeholder="'+esc(species.name)+'"></label>'+
        '<div class="bb-small-actions"><button type="submit" class="bb-button primary">Save name</button>'+
        btn(following?'Let roam':'Follow me','equip',id,'',!roaming&&full?'disabled':'')+
        btn(roaming?'Move to storage':'Let out',roaming?'storePet':'letPetOut',id,'',!roaming&&full?'disabled':'')+
        btn('Release…','releaseAsk',id,'quiet')+'</div></form>');
      if(hatched)petPortrait(reveal.querySelector('canvas.bb-hatch-pet'),p);
      return reveal;
    }
    if(kind==='decor'){
      const current=g.decor[decorSlot];
      return newSheet('Decorate spot '+(decorSlot+1),Object.entries(DECOR).map(([key,d])=>row({art:token(d.icon),title:esc(d.name),
        sub:key===current?'Placed here':saleLabel(d.price)+' coins',actions:key===current?tags('Placed'):btn('Place','placeDecor',key)})).join('')+
        (current?btn('Remove decoration','placeDecor','clear','quiet'):''));
    }
    if(kind==='send'){
      const friend=people?.find(p=>p.uid===id);
      if(!friend)return;
      return newSheet('Send to '+friend.name,g.seeds.length?'<form class="bb-form" data-form="send" data-item="'+keyOf(id)+'">'+
        '<label>Your seed'+listOptions(g.seeds,'seed',p=>cropName(p)+' · Gen '+p.generation+(p.mutation?' · '+MUTATIONS[p.mutation].name:''))+'</label>'+
        '<label>Ask for a seed in return<select name="want"><option value="">Send as a gift</option>'+Object.entries(CROPS).map(([k,c])=>
          '<option value="'+k+'">'+esc(c.name)+'</option>').join('')+'</select></label>'+
        '<button class="bb-button primary" type="submit">Send seed</button></form>':empty('Your seed tin is empty.'));
    }
    if(kind==='delivery'){
      const e=mail?.find(x=>x.id===id);
      if(!e)return;
      const outgoing=e.from===service.uid,received=e.status==='accepted'?e.payment:e.seed;
      const matching=g.seeds.filter(p=>p.crop===e.want);
      return newSheet(outgoing?'Seed Delivery':'A Seed from '+e.fromName,
        row({art:artCrop(received),title:esc(cropName(received)),sub:'Gen '+received.generation+' '+mutationTag(received)})+
        (outgoing?btn(e.status==='open'?'Cancel and take seed back':'Claim your seed','claim',e.id,'primary'):
          (e.want?'<form class="bb-form" data-form="trade" data-item="'+keyOf(e.id)+'"><label>Offer a '+esc(CROPS[e.want].name)+
            ' seed'+listOptions(matching,'seed',s=>cropName(s)+' · Gen '+s.generation)+'</label>'+
            '<button class="bb-button primary" type="submit" '+(matching.length?'':'disabled')+'>Accept trade</button></form>':
            btn('Accept gift','accept',e.id,'primary'))+btn('Decline','decline',e.id,'quiet')));
    }
    if(kind==='fairEntry'){
      const n=Number(id),c=FAIR_CLASSES[n];
      if(!c)return;
      return newSheet(c.name,[...g.produce,...g.display].filter(p=>canFair(p,c.kind)).sort((a,b)=>b[c.field]-a[c.field]).map(p=>row({
        art:artCrop(p),title:esc(cropName(p)),sub:esc(c.field==='weight'?weightLabel(p.weight):saleLabel(p.value)+' coins')+' '+mutationTag(p),
        actions:btn('Submit','enterFair',p.id,'','data-contest="'+n+'"')})).join('')||empty('Harvest an eligible crop first.'));
    }
  }
  function formSubmit(e) {
    const form=e.target.closest('form[data-form]');
    if(!form)return;
    e.preventDefault();
    const f=new FormData(form),id=form.dataset.item;
    if(form.dataset.form==='breed'){
      const b=String(f.get('partner')||'');
      const type=b?'cross':'saveSeed';
      run(()=>service.mutate(type,{a:id,b,label:String(f.get('label')||'')}),type);
    } else if(form.dataset.form==='petName')run(()=>service.mutate('renamePet',{pet:id,name:String(f.get('name')||'')}));
    else if(form.dataset.form==='send')run(()=>service.send(id,String(f.get('seed')),String(f.get('want')||'')));
    else if(form.dataset.form==='trade')run(()=>service.resolve(id,'accept',String(f.get('seed'))));
  }
  function handle(e) {
    const b=e.target.closest('[data-bb]');
    if(!b||b.disabled)return;
    const id=b.dataset.item;
    const event=b.dataset.bb;
    if(event==='tab')return openNav(id,true,b);
    if(event==='closeTools')return closeTools();
    if(event==='zoom'){
      if(id==='reset')map.reset();else map.zoomBy(id==='in'?1.16:1/1.16);
      return;
    }
    if(event==='sheet')return show(id);
    if(event==='bed')return selectPlot(Number(id),Number(id)<plotCount(garden));
    if(event==='seedGroup')return show('seeds',id);
    if(event==='seed'){
      seedId=id;if(sheet?.open)sheet.close();
      if(phone.matches){toolsOpen=false;tab='garden';}
      refresh();return;
    }
    if(event==='shelf'){shelf=id;render();return;}
    if(event==='decorate'){decorating=!decorating;if(phone.matches&&decorating)toolsOpen=false;render();return;}
    if(event==='decorSpot'){decorSlot=Number(id);show('decor');return;}
    if(event==='grow')return grow(id);
    if(event==='leaveVisit'){leaveVisit();openNav('friends');return;}
    if(event==='friendHub')return go('friends');
    if(event==='reconnect')return go('garden');
    if(event==='visit')return visit(id);
    if(event==='reloadFriends'){friendError='';people=null;mail=null;render();loadFriends();return;}
    if(event==='clear')return newSheet('Clear this bed?',hint('Young seeds go back into the tin when there’s space.')+
      btn('Clear bed','confirmClear',selection,'primary'));
    if(event==='discardAsk')return newSheet('Discard this seed?',btn('Discard','discardSeed',id,'primary'));
    if(event==='releaseAsk')return newSheet('Release this pet?',hint('This companion will leave your lodge.')+
      btn('Release pet','releasePet',id,'primary'));
    if(['seedTraits','buy','produce','breed','pet','send','delivery','fairEntry'].includes(event))return show(event,id);
    if(event==='claim'||event==='accept'||event==='decline')return run(()=>service.resolve(id,event));
    const actions={
      confirmBuy:['buy',{crop:id,qty:Number(b.dataset.qty)}],confirmClear:['clear',{plot:Number(id)}],
      placeDecor:['decorate',{slot:decorSlot,decor:id==='clear'?null:id}],fill:['order',{order:id}],
      enterFair:['fair',{contest:Number(b.dataset.contest),crop:id}],discardSeed:['discardSeed',{seed:id}],
      expand:['expand'],harvestReady:['harvestReady'],sellAll:['sellAll'],
      sell:['sell',{crop:id}],display:['display',{crop:id}],undisplay:['undisplay',{crop:id}],
      incubate:['incubate',{egg:id}],buyEgg:['buyEgg',{egg:id}],hatch:['hatch'],equip:['equip',{pet:id}],
      letPetOut:['movePet',{pet:id,out:true}],storePet:['movePet',{pet:id,out:false}],releasePet:['releasePet',{pet:id}]
    };
    if(actions[event]){
      const [type,detail]=actions[event];
      run(()=>service.mutate(type,detail),type);
    }
  }
  const toolHeader=shell.querySelector('.bb-tool-head');
  toolHeader.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'&&!e.target.closest('button')){touchStart=e.clientY;toolHeader.setPointerCapture(e.pointerId);}
  });
  toolHeader.addEventListener('pointerup',e=>{
    if(touchStart!==null&&e.clientY-touchStart>42)closeTools();
    touchStart=null;
  });
  toolHeader.addEventListener('pointercancel',()=>{touchStart=null;});
  const keyTools=e=>{if(e.key==='Escape'&&toolsOpen&&!sheet?.open)closeTools();};
  const screenChanged=()=>{toolsOpen=false;render();};
  shell.addEventListener('click',handle);
  document.addEventListener('keydown',keyTools);
  phone.addEventListener('change',screenChanged);
  const ticker=setInterval(stepTick,1000);
  render();
  return ()=>{
    alive=false;
    stop();map.destroy();clearInterval(ticker);
    shell.removeEventListener('click',handle);
    document.removeEventListener('keydown',keyTools);
    phone.removeEventListener('change',screenChanged);
    window.removeEventListener('storage',onStorage);
    if(sheet?.open)sheet.close();
    sheet?.classList.remove('bb-dialog');
  };
}
