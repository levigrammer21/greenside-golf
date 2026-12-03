import {CHRISTMAS_END,christmasOpen,christmasReset,winterState,WINTER_ERRANDS,WINTER_MARKET,WINTER_SKIES} from './garden-holiday.mjs?v=4.6.1';
import {GARDEN_PATCH_NOTES} from './garden-patch-notes.mjs?v=4.6.1';
import {STALKS,STALK_FEE,stalkTick,stalkClose,stalkHolding,stalkPrice,tradeQuote} from './garden-stalks.mjs?v=4.6.1';
import {INCUBATOR_PRICES,incubatorCount,incubatorNests,firstFreeIncubator} from './garden-incubators.mjs?v=4.6.1';
import {advancedTasks,progressText} from './garden-quest-progress.mjs?v=4.6.1';
import {BED_SITES,EXHIBITS,PATH_SPOTS,PATH_STYLES,siteOccupant,bedSite,unplacedBeds,freeBedSquares,specimens,gardenPaths,BUILD_GRID,gridPieces,pieceAt,storedDecor,stashKey,placementConflict} from './garden-landscape.mjs?v=4.6.1';
import {tackle,encounter,specialFish,fishPortrait} from './garden-tackle.mjs?v=4.6.1';
import {endgameUI} from './garden-endgame-ui.mjs?v=4.6.1';
import {fairRound,fairSeason,millDone,MILL_TRACKS,awardColors} from './garden-endgame.mjs?v=4.6.1';
import {
  CROPS, MUTATIONS, EGGS, PETS, EXPANSIONS, DECOR, FAIR_CLASSES, GARDEN_VERSION, WEATHER, MILESTONES, FERTILIZERS, seedBuyback, ordinarySeed, spareSeedIds, uniqueSeedReason,
  BREEDING_LESSONS, BREEDING_CONTRACTS, CLUB_PRIZE, SHINY_CHANCE,
  weather, winterWeather, market, orders, ordersEnd, fairWeek, fairEnd, weightLabel, saleLabel, duration,
  level, levelTarget, plotCount, petOf, phenotype, compatible, canFair, seedGroups, previewSeed, seedInheritance, yardIds, YARD_LIMIT, mutationKeys, inheritedKeys, pendingWeather, random, standoutCrop, compostCost, crossCost, marketPayout, milestoneProgress,
  breedingLesson, breedingMatch, seedBonusChance, clubProject, clubTotal, clubComplete, clubMatch, awayReport, isShiny
} from './garden-core.mjs?v=4.6.1';
import {gardenAudio} from './garden-audio.mjs?v=4.6.1';
import {gardenMusic} from './garden-music.mjs?v=4.6.1';
import {STORAGE_LIMIT,stockItems} from './garden-inventory.mjs?v=4.6.1';
import {GardenStore} from './garden-store.mjs?v=4.6.1';
import {CROP_SPRITES,PET_SPRITES,preloadSprites,spriteStyle,petTint,cropTint} from './garden-sprites.mjs?v=4.6.1';
import {mountMap, cropPortrait, petPortrait, PET_COATS} from './garden-map.mjs?v=4.6.1';
import {FISH,LIVESTOCK,homestead,adult,animalPrice,animalTitle,animalWorth,animalSaleBlock,sexLabel,canFoundLine,penCapacity,penPrice,penOccupancy,productReady,productWorth,townEnds,pasture,recentSales} from './garden-homestead.mjs?v=4.6.1';
import {HANDS,handState,handActive,crewPen,crewDose,pendingCrew} from './garden-crew.mjs?v=4.6.1';
import {homesteadUI,playFishing} from './garden-homestead-ui.mjs?v=4.6.1';
import {esc, icon, toast, modal} from './ui.mjs?v=1.2.0';

const TABS=[
  ['garden','Garden','map'],['shop','Seed Shed','bag'],['market','Farm Stand','coins'],
  ['pets','Pets','paw'],['catalog','Player Shop','stall'],['friends','Friends','people']
];
const glyphs={bag:'✿',coins:'◉',paw:'♡',stall:'↔'};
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
const mutationTag=p=>mutationKeys(p).filter(id=>MUTATIONS[id]).map(id=>tags(MUTATIONS[id].name,'mutation')).join(' ');
const reserve=p=>p.heritable?tags('Heritable','heritable'):'';
const tally=(g,order)=>g.produce.filter(p=>!p.locked&&p.crop===order.crop&&Boolean(p.mutation)===order.mutation).reduce((n,p)=>n+p.count,0);
const lockTag=item=>item.locked?tags('Locked','bb-stock-locked'):'';
const starTag=seed=>seed.starred?tags('★ Starred','bb-seed-star-tag'):'';
const starButton=seed=>btn(seed.starred?'★':'☆','starSeed',seed.id,'quiet bb-seed-star',
  'aria-label="'+(seed.starred?'Unstar seed':'Star seed')+'" aria-pressed="'+Boolean(seed.starred)+'" data-starred="'+!seed.starred+'"');
const shinyTag=pet=>isShiny(pet)?tags('✦ Shiny','shiny'):'';
const shape=(name)=>glyphs[name]??icon(name);
const coinDelta=value=>(value<0?'−':value>0?'+':'')+saleLabel(Math.abs(value));
const patchDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});

function patchNotes(){
  return '<div class="bb-patch-list">'+GARDEN_PATCH_NOTES.map(({version,date,title,notes},i)=>
    '<details class="bb-patch" '+(i===0?'open':'')+'><summary><span class="bb-patch-version">'+esc(version)+'</span>'+
    '<span class="bb-patch-title"><strong>'+esc(title)+'</strong><time datetime="'+esc(date)+'">'+patchDate.format(new Date(date))+'</time></span></summary>'+
    '<ul>'+notes.map(note=>'<li>'+esc(note)+'</li>').join('')+'</ul></details>').join('')+'</div>';
}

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
function spriteArt(sprite,tint){
  return '<i class="bb-sprite" aria-hidden="true" style="'+spriteStyle(sprite,tint)+'"></i>';
}
function artCrop(p) {
  const species=CROPS[p.crop], sprite=CROP_SPRITES[p.crop];
  const color=MUTATIONS[mutationKeys(p)[0]]?.color??species.color;
  return '<span class="bb-item-icon bb-sprite-icon" style="--swatch:'+color+'">'+
    spriteArt(sprite,cropTint(p.genes,mutationKeys(p)))+'</span>';
}
function artPet(p) {
  const species=PETS[p.species], shiny=isShiny(p);
  return '<span class="bb-item-icon bb-sprite-icon '+(shiny?'is-shiny':'')+'" style="--swatch:'+species.color+'">'+
    spriteArt(PET_SPRITES[p.species],petTint(p,shiny))+'</span>';
}
function petShowpiece(pet){
  return '<div class="bb-pet-showpiece" style="--pet-accent:'+PETS[pet.species].color+'">'+
    '<canvas class="bb-pet-portrait" width="252" height="210" role="img" aria-label="'+esc(petTitle(pet))+'"></canvas></div>';
}
const farmUI=homesteadUI({btn,empty,esc,genes,hint,row,saleLabel,section,tags,timer,token,weightLabel});
const endUI=endgameUI({btn,empty,esc,hint,row,saleLabel,section,tags,timer,token});

function petTitle(p) { return p.name||((isShiny(p)?'Shiny ':'')+PETS[p.species].name); }
function chipText(p) {return p.name?p.name+' · '+(isShiny(p)?'Shiny ':'')+PETS[p.species].name:petTitle(p);}
function getPetLook(p) {return ['Cream','Copper','Umber','Lilac','Ochre','Mint'][p.coat]+' coat · '+['plain','patches','freckles','spotted'][p.mark];}

const actionSound={
  plant:'plant',water:'water',fertilize:'water',plotLock:'lock',compost:'plant',clear:'plant',
  buy:'buy',buyEgg:'buy',buyAnimal:'buy',expand:'buy',expandPen:'buy',hireHand:'buy',marketBuy:'buy',
  sell:'coins',sellAll:'coins',sellCrops:'coins',sellSeeds:'coins',quickSeedSell:'coins',lockStock:'lock',marketClaim:'coins',sellAnimal:'coins',sellAnimals:'coins',keepAnimal:'lock',
  sellStock:'coins',sellFish:'coins',sellCreel:'coins',fillTown:'coins',order:'coins',
  breedAnimal:'breed',collectAnimal:'goods',collectBarn:'goods',incubate:'goods',
  saveSeed:'seed',cross:'seed',birthAnimal:'hatch',pastureAnimal:'lock',returnAnimal:'goods',buyBackAnimal:'buy',hatch:'hatch',fairClaim:'rare',foundLine:'hatch',millDonate:'goods'
};

export async function mountGarden(host,{store,active,go}) {
  const service=new GardenStore(store);
  await service.start();
  if(!active())return ()=>{};
  preloadSprites();
  const soundEnabled=()=>store.user?.sound!==false;
  const audio=gardenAudio(soundEnabled);
  const music=gardenMusic();
  let tab='garden',selection=null,seedId=service.garden.seeds[0]?.id??null,view=null,decorating=false,decorSlot=null;
  let garden=service.garden,busy=false,sheet=null,alive=true,people=null,mail=null,fairRows=null,friendError='',shelf='basket';
  let layoutMode='', editorSource=null, progressTimer;
  let storageKind='seed', dialogRoute=null, drawingDialog=null, dialogTrail=[], replayingDialog=false;
  let compareSeeds=[];
  const paneTrail=[];
  let lastTick='', toolsOpen=false, touchStart=null, toolTrigger=null;
  let weatherBusy=false, nextPulse=0, crewBusy=false, nextCrew=0, players=[], links=[], listings=null, listingError='', marketFilter='all';
  const herdPicked=new Set();
  let herdSpecies='',herdSex='',herdSort='genetics';
  let animalSpecies=null,fishSpecies='shiner',fishBoard=null,fishRequest=0;
  let boardCrop='radish', boardRows=[], boardError='', boardRequest=0;
  let clubRows=null, clubError='', clubRequest=0, nextClubRefresh=0;
  let judgingRound=fairRound(Date.now()), viewSeason=fairSeason(judgingRound), seasonBoard=null, seasonLoad=0, nextSeasonRefresh=0;
  let millTotals=null,millError='',millLoad=0,nextMillRefresh=0;
  const seenKey=service.key+':last-visit';
  let lastSeen;
  try{lastSeen=Number(localStorage.getItem(seenKey));}catch{}
  let recap=awayReport(garden,lastSeen,Date.now());
  const phone=matchMedia('(max-width: 600px) and (orientation: portrait)');
  const navName=id=>TABS.find(t=>t[0]===id)?.[1]??({bench:'Greenhouse',breeding:'Breeding Board',club:'Club Order',catalog:'Player Shop',boards:'Crop Records',barnyard:'Barnyard',herd:'Herd Manager',pasture:'Show Pasture',animalSales:'Recent animal sales',fairSeason:'County Fair',trophies:'Trophy Shelf',mill:'Creek Mill',lines:'Breeding Book',layout:'Garden Designer',christmas:'Christmas in the Creek',showcase:'Showcase Beds',tackle:'Tackle Shop',fishing:'Creek Fishing',fishRecords:'Fishing Records',town:'Town Orders',crew:'Farmhands',fertilizerBeds:'Fertilizer Assignments',stalks:'Stalk Market',storage:'Storage',journal:'Journal'}[id]??'Garden');
  const clock=()=>Date.now();
  const actor=()=>garden.seeds.find(s=>s.id===seedId&&!s.locked)||null;
  function loadPane(id){
    if(id==='friends')loadFriends();
    if(id==='catalog')loadListings();
    if(id==='boards')loadBoard();
    if(id==='club')loadClub();
    if(id==='fairSeason')loadSeason();
    if(id==='mill'&&service.mode==='cloud')loadMill();
    if(id==='fishRecords')loadFishBoard();
  }
  const openNav=(id,scroll=false,trigger=null,withDialog=false)=>{
    if(view&&id!=='garden')leaveVisit();
    if(phone.matches&&toolsOpen&&tab===id&&trigger?.closest('.bb-nav'))return closeTools();
    if(tab!==id||withDialog||phone.matches&&!toolsOpen)rememberPane(withDialog);
    if(withDialog&&sheet?.open)sheet.close();
    tab=id;decorating=false;layoutMode='';editorSource=null;toolsOpen=phone.matches;toolTrigger=trigger;
    render();
    pane.scrollTop=0;
    loadPane(id);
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
    '<button type="button" class="bb-weather" data-bb="sheet" data-item="weather" id="bb-weather" aria-label="Weather Guide"></button><div class="bb-map-tools">'+
    btn('−','zoom','out','map','aria-label="Zoom out"')+btn('+','zoom','in','map','aria-label="Zoom in"')+
    btn('◎','zoom','reset','map','aria-label="Center garden"')+'</div>'+
    btn(icon('sound'),'sound','','map bb-sound','id="bb-sound" aria-label="Sound effects"')+
    btn('<span aria-hidden="true">♫</span>','music','','map bb-music','id="bb-music" aria-label="Background music"')+
    '<div id="bb-winter-badge"></div><div class="bb-quest-alert" aria-live="polite" id="bb-quest-alert"></div><div class="bb-map-note" id="bb-map-note"></div></div><div class="bb-quick" id="bb-quick"></div><div class="bb-game-foot" id="bb-game-foot"></div></section>'+
    '<button type="button" class="bb-dimmer" data-bb="closeTools" tabindex="-1" aria-label="Close garden tools"></button>'+
    '<div class="bb-controls"><nav class="bb-nav" aria-label="Backyard Bounty">'+TABS.map(([key,title,img])=>
      '<button type="button" data-bb="tab" data-item="'+key+'"><span aria-hidden="true">'+shape(img)+'</span>'+title+'</button>').join('')+'</nav>'+
    '<div class="bb-tool-sheet" id="bb-tool-sheet"><div class="bb-tool-head"><div class="bb-menu-heading">'+
    btn('‹ Back','paneBack','','quiet bb-pane-back','id="bb-pane-back" aria-label="Back"')+'<strong id="bb-tool-title"></strong></div>'+
    btn('×','closeTools','','bb-tool-close','aria-label="Close garden tools"')+'</div>'+
    '<aside class="bb-pane" id="bb-pane" aria-label="Garden tools"></aside></div></div></div></div>';
  const shell=host.querySelector('.bb-shell'), pane=shell.querySelector('#bb-pane');
  const element=id=>shell.querySelector('#bb-'+id);
  const rememberPane=(withDialog=false)=>{
    paneTrail.push({tab,selection,shelf,storageKind,animalSpecies,herdSpecies,herdSex,herdSort,toolsOpen,
      decorating,layoutMode,editorSource,scroll:pane.scrollTop,
      dialog:withDialog&&sheet?.open?captureDialog():null,history:withDialog?dialogTrail.slice():null});
    if(paneTrail.length>36)paneTrail.shift();
  };
  function paneBack(){
    const previous=paneTrail.pop();
    if(!previous)return closeTools();
    ({tab,selection,shelf,storageKind,animalSpecies,herdSpecies,herdSex,herdSort,toolsOpen,decorating,layoutMode,editorSource}=previous);
    render();pane.scrollTop=previous.scroll;loadPane(tab);
    if(previous.dialog){dialogTrail=previous.history;if(!reopenDialog(previous.dialog))dialogBack();}
    else if(phone.matches&&toolsOpen)element('pane-back').focus({preventScroll:true});
  }
  const map=mountMap(shell.querySelector('canvas'),()=>({garden,selection,view,decorating,layoutMode,editorSource,millRestored:millDone(millTotals),overlay:toolsOpen||!!sheet?.open}),selectPlot,(name,species)=>{
    if(['showcaseSite','gridTile','gridBed','gridLegacy','gridPath'].includes(name))return show(name,species);
    openNav(name,true);
    if(name==='barnyard'){animalSpecies=species??null;render();}
  },index=>{decorSlot=index;show('decor');});
  const stop=service.watch(remote=>{garden=remote;refresh();});
  const onStorage=e=>{if(['practice','device'].includes(service.mode)&&e.key===service.key){garden=service.readLocal();refresh();}};
  window.addEventListener('storage',onStorage);
  function refresh() {
    if(!alive)return;
    if(seedId&&!actor())seedId=null;
    if(!seedId)seedId=garden.seeds.find(seed=>!seed.locked)?.id??null;
    render();
  }
  function groupCount(group) {
    return group.seeds.length+' seed'+(group.seeds.length===1?'':'s')+(group.bred?' · '+group.bred+' bred':'');
  }
  const playerSeedGroups=(g=garden)=>seedGroups(g.seeds,handActive(g,'sorter',clock()));
  function seedStrip() {
    const groups=playerSeedGroups();
    if(!groups.length)return empty('Your seed tin is empty. The Seed Shed always has radishes.');
    const selected=actor();
    return '<div class="bb-seeds">'+groups.map(group=>{
      const crop=CROPS[group.crop], on=selected?.crop===group.crop;
      return btn(artCrop(group)+'<span><b>'+esc(crop.name)+'</b><small>'+esc(groupCount(group))+'</small></span>',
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
      '</dl>'+(mutationKeys(seed).length?'<p class="bb-inherited">'+mutationTag(seed)+' · '+stat.returnChance+'% chance per trait from this seed, plus any weather rolls.</p>':'');
  }
  function updateSeedTin(root,openCrop=false){
    const filter=root.querySelector('[name="seedCropFilter"]');
    if(!filter)return;
    const crop=filter.value, onlyStarred=root.querySelector('[name="seedStarFilter"]').checked;
    let shown=0;
    for(const group of root.querySelectorAll('[data-seed-crop]')){
      const matches=!crop||group.dataset.seedCrop===crop;
      let count=0;
      for(const row of group.querySelectorAll('[data-tin-seed]')){
        row.hidden=onlyStarred&&row.dataset.starred!=='true';
        if(!row.hidden)count++;
      }
      group.hidden=!matches||!count;
      if(!group.hidden){
        shown+=count;
        if(openCrop&&(crop||onlyStarred))group.open=true;
      }
      const label=group.querySelector('[data-seed-shown]');
      label.textContent=onlyStarred?count+' starred':label.dataset.seedShown;
    }
    root.querySelector('[data-no-seed-matches]').hidden=shown>0;
    const owned=new Set(garden.seeds.map(seed=>seed.id));
    compareSeeds=compareSeeds.filter(id=>owned.has(id));
    for(const button of root.querySelectorAll('[data-bb="queueSeedCompare"]')){
      const picked=compareSeeds.includes(button.dataset.item);
      button.setAttribute('aria-pressed',String(picked));
      button.classList.toggle('is-selected',picked);
      button.textContent=picked?'Selected':'Compare';
      button.disabled=!picked&&compareSeeds.length===2;
    }
    const compare=root.querySelector('[data-bb="openSeedCompare"]');
    compare.textContent='Compare '+compareSeeds.length+'/2';
    compare.disabled=compareSeeds.length!==2;
    root.querySelector('[data-bb="clearSeedCompare"]').disabled=!compareSeeds.length;
  }
  function compareSeedSheet(ids){
    const [a,b]=ids.map(id=>garden.seeds.find(seed=>seed.id===id));
    if(!a||!b)return;
    const left=previewSeed(a,garden), right=previewSeed(b,garden);
    const cell=(value,highlight=false)=>'<td'+(highlight?' class="bb-trait-higher"':'')+'>'+value+'</td>';
    const compare=(label,x,y,preferHigh=false)=>'<tr><th scope="row">'+label+'</th>'+cell(x,preferHigh&&x>y)+cell(y,preferHigh&&y>x)+'</tr>';
    const name=seed=>'<b>'+esc(cropName(seed))+'</b>'+(seed.label?'<small>'+esc(CROPS[seed.crop].name)+'</small>':'')+
      '<div>'+starTag(seed)+' '+lockTag(seed)+'</div>';
    const actions=seed=>'<div class="bb-seed-compare-actions">'+btn(seed.locked?'Locked':'Sell · '+saleLabel(seedBuyback(seed))+' coins','quickSeedSell',seed.id,'quiet',seed.locked?'disabled':'')+
      btn('Traits','seedTraits',seed.id,'quiet')+'</div>';
    return newSheet('Compare Seeds','<table class="bb-seed-compare"><thead><tr><th scope="col">Trait</th><th scope="col">'+name(a)+
      '</th><th scope="col">'+name(b)+'</th></tr></thead><tbody>'+
      compare('Size',a.genes.size,b.genes.size,true)+compare('Yield',a.genes.yield,b.genes.yield,true)+
      compare('Color',a.genes.color,b.genes.color)+compare('Vigor',a.genes.vigor,b.genes.vigor,true)+
      compare('Generation',a.generation,b.generation)+compare('First harvest',duration(left.growth),duration(right.growth))+
      compare('Extra yield',left.extraChance+'%',right.extraChance+'%')+
      compare('Weight range',weightLabel(left.lowWeight)+'–'+weightLabel(left.highWeight),weightLabel(right.lowWeight)+'–'+weightLabel(right.highWeight))+
      compare('Mutations',mutationTag(a)||'None',mutationTag(b)||'None')+
      '<tr><th scope="row">Actions</th>'+cell(actions(a))+cell(actions(b))+'</tr></tbody></table>'+hint('Color changes the tint. Highlighted genes have the higher Size, Yield, or Vigor.'));
  }
  function quickTools() {
    if(view)return btn('Show Shelf','tab','garden','quick-seed');
    const seed=actor(), plot=selection===null?null:garden.slots[selection];
    const count=seed?garden.seeds.filter(s=>s.crop===seed.crop).length:0;
    let bed='';
    if(plot){
      const ready=clock()>=plot.ready;
      bed='<div class="bb-quick-bed"><div><b>'+esc(cropName(plot.seed))+'</b><small>'+
        (ready?'Ready to pick':timer(plot.ready))+'</small></div>'+btn('Details','bed',selection,ready?'primary':'')+'</div>';
    } else if(selection!==null)bed=btn('Choose seed','bed',selection,'primary');
    else if(garden.stats.harvests<2)bed='<span class="bb-quick-hint">Tap an empty bed to plant</span>';
    return btn((seed?artCrop(seed):token('✿'))+'<span><b>'+esc(seed?cropName(seed):'Seed Tin')+
      '</b><small>'+(seed?count+' '+CROPS[seed.crop].name+(count===1?' seed':' seeds'):'Choose a seed')+'</small></span>','sheet','seeds','quick-seed')+bed;
  }
  function plotCard() {
    const g=view||garden;
    if(selection===null)return '';
    const p=g.slots[selection],number='Bed '+(selection+1);
    if(p)return section(number,row({art:artCrop(p.seed),title:esc(cropName(p.seed)),
      sub:(clock()>=p.ready?'Ready to harvest':'Ready in '+timer(p.ready))+' '+mutationTag({mutations:p.weatherHits}),
      actions:btn('Details','bed',selection,'primary')}));
    if(view)return section(number,empty('Empty bed.'));
    return section(number,hint('Empty bed')+btn('Choose seed','bed',selection,'primary'));
  }
  const cropKey=p=>p.id+'#'+p.n;
  function cropStockText(crop,now){
    const planted=garden.slots.filter(p=>p?.seed.crop===crop);
    const ripe=planted.filter(p=>p.ready<=now).length;
    const seeds=garden.seeds.filter(seed=>seed.crop===crop).length;
    const stored=stockItems(garden,'seed',true).filter(seed=>seed.crop===crop).length;
    return (planted.length-ripe)+' growing · '+ripe+' ripe · '+seeds+' '+(seeds===1?'seed':'seeds')+' in tin'+(stored?' · '+stored+' stored':'');
  }
  function cropStock(crop,now=clock()){
    return view?'':'<p class="bb-crop-stock" data-crop-stock="'+esc(crop)+'">'+cropStockText(crop,now)+'</p>';
  }
  function plantChoices(plot){
    const seeds=garden.seeds.filter(seed=>!seed.locked);
    const groups=seedGroups(seeds,handActive(garden,'sorter',clock())), count=seeds.length;
    const content=groups.map(group=>{
      const spec=CROPS[group.crop];
      const options=group.seeds.map((seed,i)=>{
        const metric=previewSeed(seed,garden), traitId='bb-seed-mutations-'+group.crop+'-'+i;
        return row({art:artCrop(seed),title:esc(seed.label||'Seed '+(i+1)),
          sub:'Gen '+seed.generation+' · '+weightLabel(metric.lowWeight)+'–'+weightLabel(metric.highWeight)+
            ' · '+duration(metric.growth)+'<div class="bb-plant-mutations" id="'+traitId+'">'+
            (mutationTag(seed)||'<span class="bb-hint">No mutations</span>')+'</div>',
          actions:btn('Plant','plantSeed',seed.id,'primary','data-bed="'+plot+'" aria-label="Plant '+esc(cropName(seed))+'" aria-describedby="'+traitId+'"')});
      }).join('');
      return '<div class="bb-plant-group" data-plant-crop="'+group.crop+'">'+
        section(spec.name,options,tags(group.seeds.length+' available'))+'</div>';
    }).join('');
    const filter=groups.length>5?'<label class="bb-crop-filter">Crop <select name="plantCrop"><option value="">All crops</option>'+
      groups.map(({crop})=>'<option value="'+crop+'">'+esc(CROPS[crop].name)+'</option>').join('')+'</select></label>':'';
    const upgrade=garden.compost[plot]?hint('Enriched soil · 15% faster growth.'):
      btn('Enrich soil · '+saleLabel(compostCost(plot))+' coins','compost',plot,'quiet');
    const body=content||(garden.seeds.length?empty('Unlock a seed in your Seed Tin to plant it.')+btn('Seed Tin','sheet','seeds','primary'):
      empty('Your seed tin is empty.')+btn('Open Seed Shed','modalTab','shop','primary'));
    return newSheet('What do you want to plant?',
      '<div class="bb-plot-summary"><b>Bed '+(plot+1)+'</b><span>'+count+' seeds in your tin</span></div>'+filter+body+upgrade,
      {dismissOutside:true});
  }
  function plotDetails(i){
    const g=view||garden, p=g.slots[i], now=clock();
    if(!p)return;
    const ready=now>=p.ready, result=phenotype(p,view?{pets:[],pet:null}:g);
    const traits=ready?result:{mutations:p.weatherHits};
    const progress=Math.min(1,Math.max(0,(now-p.started)/Math.max(1,p.ready-p.started)));
    const key='data-plant="'+esc(cropKey(p))+'"';
    const boost=p.fertilizer?FERTILIZERS[p.fertilizer]:null;
    const showResults='<div class="bb-record-pair"><div><span>'+(ready?'Weight':'Estimated current size')+'</span><b>'+
      weightLabel(ready?result.weight:Math.max(1,Math.round(result.weight*progress)))+'</b></div>'+
      '<div><span>'+(ready?'Farm Stand value':'Projected value')+'</span><b>'+saleLabel(result.value)+' coins</b></div></div>';
    const controls=view?'':ready?
      '<div class="bb-small-actions">'+btn('Harvest','plotHarvest',i,'primary',key)+
        btn(p.hold?'Unlock':'Lock','plotLock',i,p.hold?'is-selected':'',key+' data-enable="'+!p.hold+'" aria-pressed="'+Boolean(p.hold)+'"')+'</div>'+
        hint(p.hold?'Locked. Harvest Ready skips this crop. You can still harvest it here.':'Lock this crop to save it from Harvest Ready and give new weather a chance.') :
      '<div class="bb-small-actions">'+(!p.watered?btn('Water','plotWater',i,'primary',key):tags('Watered'))+
        (!boost?btn('Apply fertilizer','fertilizer',i):'')+btn('Clear bed','clear',i,'quiet',key)+'</div>';
    return newSheet(cropName(p.seed),'<div class="bb-plot-summary" data-plot-sheet="'+i+'" data-ripe="'+ready+'"><b>Bed '+(i+1)+'</b><span>'+
      (ready?'Ready to harvest':'Ready in '+timer(p.ready))+'</span></div>'+showResults+cropStock(p.seed.crop,now)+
      '<div class="bb-small-actions">'+(mutationTag(traits)||tags('No mutations yet'))+
      (result.count>1&&ready?tags(result.count+' to harvest'):'')+(boost?tags(boost.name,'heritable'):'')+'</div>'+controls,{dismissOutside:true});
  }
  function seedBuybackSheet(only=null){
    const groups=playerSeedGroups().filter(group=>!only||group.seeds.some(s=>s.id===only));
    const seeds=only?garden.seeds.filter(s=>s.id===only):garden.seeds;
    if(!seeds.length)return newSheet('Sell seeds',empty('Your seed tin is empty.'));
    if(only&&seeds[0].locked)return;
    const spares=spareSeedIds(seeds), common=seeds.filter(seed=>!seed.locked&&!seed.starred&&ordinarySeed(seed)).length;
    const line=s=>{
      const unique=uniqueSeedReason(s);
      return '<label class="bb-seed-sale"><input type="checkbox" name="seed" value="'+
        esc(s.id)+'" data-price="'+seedBuyback(s)+'" data-unique="'+Boolean(unique)+'" data-common="'+(!s.starred&&ordinarySeed(s))+'" data-spare="'+spares.has(s.id)+'" '+(s.locked?'disabled':only?'checked':'')+
        '>'+artCrop(s)+'<span><b>'+esc(cropName(s))+'</b><small>Gen '+s.generation+' '+mutationTag(s)+'</small>'+
        (unique?tags('Unique · '+unique,'bb-unique-seed'):CROPS[s.crop].rare?tags('Seed Shed rotation'):'')+' '+lockTag(s)+' '+starTag(s)+'</span>'+
        '<strong>'+saleLabel(seedBuyback(s))+'</strong></label>';
    };
    const bulk=only?'':'<div class="bb-small-actions">'+
      btn('Spare common ('+spares.size+')','seedSaleSelect','spares','',spares.size?'':'disabled')+
      btn('All plain common ('+common+')','seedSaleSelect','common','',common?'':'disabled')+
      btn('Clear selection','seedSaleSelect','clear','quiet','disabled')+'</div>'+
      hint('Spare common keeps your best plain seed of each crop. Shortcuts skip rare, bred, named, mutated, and starred seeds.');
    const rows=only?line(seeds[0]):groups.map(group=>{
      const spec=CROPS[group.crop], n=group.seeds.length, unique=group.seeds.filter(uniqueSeedReason).length;
      return '<details class="bb-seed-group bb-sale-group" data-sale-group data-history-key="'+esc(group.crop)+'" '+(groups.length<=3?'open':'')+'><summary>'+
        artCrop(group)+'<span><b>'+esc(spec.name)+'</b><small data-sale-count>0 of '+n+' selected</small></span>'+
        (unique?tags(unique+' unique','bb-unique-seed'):'')+'</summary>'+
        '<div class="bb-sale-crop-actions">'+btn('Select this crop','seedSaleSelect','crop','quiet','aria-label="Select '+esc(spec.name)+' seeds" '+(group.seeds.every(s=>s.locked)?'disabled':''))+
        '</div>'+group.seeds.map(line).join('')+'</details>';
    }).join('');
    const footer='<div class="bb-sale-footer"><span aria-live="polite" data-sale-total>'+
      (only?'1 selected'+(uniqueSeedReason(seeds[0])?' · 1 unique':''):'0 selected')+'</span>'+
      '<button class="bb-button primary bb-seed-submit" type="submit" '+(only?'':'disabled')+'>'+
      (only?'Sell 1 seed · '+saleLabel(seedBuyback(seeds[0]))+' coins':'Sell selected')+'</button>'+
      (only?'':'<button class="bb-button quiet" type="submit" data-stock-store disabled>Store selected</button>')+'</div>';
    return newSheet('Sell to the Seed Shed',hint('Get 35% of the regular seed price, rounded down. Unique seeds have no equivalent at the Seed Shed.')+
      '<form class="bb-form" data-form="seedBuyback">'+bulk+rows+footer+'</form>');
  }
  function updateSeedSale(form){
    const picked=[...form.querySelectorAll('input:checked:enabled')];
    const count=picked.length,total=picked.reduce((sum,seed)=>sum+Number(seed.dataset.price),0);
    const unique=picked.filter(seed=>seed.dataset.unique==='true').length;
    const submit=form.querySelector('button[type=submit]');
    submit.disabled=!count;
    submit.textContent=count?'Sell '+count+(count===1?' seed':' seeds')+' · '+saleLabel(total)+' coins':'Sell selected';
    const storage=form.querySelector('[data-stock-store]');
    if(storage)storage.disabled=!count;
    form.querySelector('[data-sale-total]').textContent=count+' selected'+(unique?' · '+unique+' unique':'');
    const clear=form.querySelector('[data-item="clear"]');
    if(clear)clear.disabled=!count;
    for(const group of form.querySelectorAll('[data-sale-group]')){
      const seeds=group.querySelectorAll('input[name="seed"]:enabled'), selected=group.querySelectorAll('input:checked:enabled').length;
      group.querySelector('[data-sale-count]').textContent=selected+' of '+group.querySelectorAll('input[name="seed"]').length+' selected';
      const select=group.querySelector('[data-item="crop"]');
      const all=seeds.length>0&&selected===seeds.length,name=group.querySelector('summary b').textContent;
      select.textContent=all?'Clear this crop':'Select this crop';
      select.setAttribute('aria-label',all?'Clear '+name+' selection':'Select '+name+' seeds');
    }
  }
  function stockActions(item,kind,stored){
    const attrs='data-kind="'+kind+'" data-stored="'+stored+'"';
    const name=kind==='seed'?'seed':'harvest';
    return btn(stored?'Return to '+(kind==='seed'?'Seed Tin':'Basket'):'Move to Storage','inventoryMove',item.id,'',attrs)+
      btn((item.locked?'Unlock ':'Lock ')+name,'inventoryLock',item.id,'quiet',attrs+' data-locked="'+!item.locked+'"');
  }
  function cropBulkSheet(stored){
    const items=stockItems(garden,'crop',stored);
    if(!items.length)return newSheet('Manage Harvests',empty(stored?'No harvests in Storage.':'Your Basket is empty.'));
    return newSheet(stored?'Manage Stored Harvests':'Manage Basket',hint('Select harvest stacks to sell or move. Locked stacks stay protected.')+
      '<form class="bb-form" data-form="cropBulk" data-stored="'+stored+'"><div class="bb-small-actions">'+
      btn('Select all unlocked','cropSelect','all','',items.some(p=>!p.locked)?'':'disabled')+
      btn('Select mutated','cropSelect','mutated','',items.some(p=>!p.locked&&mutationKeys(p).length)?'':'disabled')+
      btn('Clear selection','cropSelect','clear','quiet')+'</div>'+items.map(p=>
        '<label class="bb-seed-sale"><input type="checkbox" name="crop" value="'+esc(p.id)+'" data-price="'+p.value+
        '" data-count="'+p.count+'" data-mutated="'+Boolean(mutationKeys(p).length)+'" '+(p.locked?'disabled':'')+'>'+artCrop(p)+
        '<span><b>'+esc(cropName(p))+'</b><small>'+p.count+' picked · '+weightLabel(p.weight)+'</small>'+mutationTag(p)+' '+lockTag(p)+'</span>'+
        '<strong>'+saleLabel(p.value)+'</strong></label>').join('')+
      '<div class="bb-sale-footer"><span data-crop-total aria-live="polite">0 selected</span><button class="bb-button primary" type="submit" data-crop-sell disabled>Sell selected</button>'+
      '<button class="bb-button quiet" type="submit" data-stock-store disabled>'+(stored?'Return selected':'Store selected')+'</button></div></form>');
  }
  function updateCropSale(form){
    const selected=[...form.querySelectorAll('input:checked:enabled')];
    const total=selected.reduce((sum,input)=>sum+Number(input.dataset.price),0);
    const count=selected.reduce((sum,input)=>sum+Number(input.dataset.count),0);
    const mutated=selected.filter(input=>input.dataset.mutated==='true').length;
    form.querySelector('[data-crop-total]').textContent=count+' selected'+(mutated?' · '+mutated+' mutated '+(mutated===1?'stack':'stacks'):'');
    const sell=form.querySelector('[data-crop-sell]');
    sell.disabled=!selected.length;
    sell.textContent=count?'Sell '+count+' · '+saleLabel(total)+' coins':'Sell selected';
    form.querySelector('[data-stock-store]').disabled=!selected.length;
  }
  function storagePane(){
    const seeds=stockItems(garden,'seed',true), crops=stockItems(garden,'crop',true);
    return '<div class="bb-panel-head"><h2>Storage</h2><p>Set seeds and harvests aside for later. Return them to your Seed Tin or Basket when you’re ready to use them.</p></div>'+
      '<div class="bb-segment">'+btn('Seeds · '+seeds.length+'/'+STORAGE_LIMIT.seed,'storageKind','seed',storageKind==='seed'?'is-selected':'')+
      btn('Harvests · '+crops.length+'/'+STORAGE_LIMIT.crop,'storageKind','crop',storageKind==='crop'?'is-selected':'')+'</div>'+
      (storageKind==='seed'?section('Stored Seeds',seeds.map(s=>row({art:artCrop(s),title:esc(cropName(s)),
        sub:'Gen '+s.generation+' '+mutationTag(s)+' '+lockTag(s),actions:btn('Traits','storedSeed',s.id)})).join('')||empty('Move seeds here from your Seed Tin.')):
      section('Stored Harvests',crops.map(p=>row({art:artCrop(p),title:esc(cropName(p)),sub:p.count+' picked · '+saleLabel(p.value)+' coins '+mutationTag(p)+' '+lockTag(p),
        actions:btn('Inspect','storedCrop',p.id)})).join('')||empty('Move harvests here from your Basket.'),crops.length?btn('Manage harvests','cropBulk','storage','quiet'):''));
  }
  function crewPane() {
    const now=clock();
    return '<div class="bb-panel-head"><h2>Farmhands</h2>'+hint('The hiring price includes the first hour. Wages renew while your garden is open. Pause anytime.')+'</div>'+
      Object.entries(HANDS).map(([id,spec])=>{
        const hand=handState(garden,id);
        const starting=spec.hire+spec.wage;
        const resume=hand?.paidUntil<=now?spec.wage:0;
        const status=hand?hand.enabled?(hand.paidUntil>now?'Wages due in '+timer(hand.paidUntil):'Renewing shift'):'Paused':'Hire fee '+saleLabel(spec.hire);
        return section(spec.name,row({art:token(spec.icon),title:status,sub:esc(spec.work)+' '+tags(spec.wage+' coins / hour'),
          actions:hand?btn(hand.enabled?'Pause':resume?'Resume · '+saleLabel(resume):'Resume','toggleHand',id,'','data-enable="'+!hand.enabled+'" '+(!hand.enabled&&garden.coins<resume?'disabled':'')):
          btn('Hire · '+saleLabel(starting),'hireHand',id,'primary',garden.coins<starting?'disabled':'')}),
          hand&&id==='breeder'?btn('Set up pens','farmNav','barnyard','quiet'):
          hand&&id==='fertilizer'?btn('Assign beds','tab','fertilizerBeds','quiet'):'');
      }).join('');
  }
  function fertilizerBedsPane(){
    const now=clock(), active=handActive(garden,'fertilizer',now);
    return '<div class="bb-panel-head"><h2>Fertilizer Assignments</h2><p>Choose a dose for each bed. Assignments stay with that bed when you move it or plant again.</p></div>'+
      '<div class="bb-small-actions">'+btn('Farmhands','tab','crew','quiet')+'</div>'+
      section('Garden Beds',garden.slots.slice(0,plotCount(garden)).map((plant,i)=>{
        if(bedSite(garden,i)===null)return '';
        const spec=FERTILIZERS[crewDose(garden,i)];
        const status=!spec?'Off':!active?'Hand paused':!plant?'Waiting for planting':plant.fertilizer?'Fertilized this cycle':
          now>=plant.ready?'Waiting for next harvest cycle':garden.coins<spec.price?'Waiting for coins':'Dose queued';
        return row({art:plant?artCrop(plant.seed):token('✿'),title:'Bed '+(i+1)+(plant?' · '+esc(cropName(plant.seed)):''),
          sub:spec?esc(spec.name)+' · '+saleLabel(spec.price)+' coins per dose · '+status:status,
          actions:btn('Set dose','crewDosePicker',i,'quiet','aria-label="Set dose for Bed '+(i+1)+'"')});
      }).join(''));
  }
  function showcasePane(){
    const items=specimens(view||garden);
    return '<div class="bb-panel-head"><h2>Showcase Beds</h2><p>Preserve a favorite harvest at its original size, color, and mutations.</p></div>'+
      EXHIBITS.map(spot=>{
        const p=items[spot.i];
        return row({art:p?artCrop(p):token('✿'),title:p?esc(cropName(p)):'Showcase Bed '+(spot.i+1),
          sub:p?weightLabel(p.weight)+' '+mutationTag(p):'Empty',
          actions:btn(p?'Inspect':'Choose crop','showcaseSite',spot.i,p?'quiet':'primary')});
      }).join('');
  }
  function bedsToPlace(){
    const beds=unplacedBeds(garden,plotCount(garden));
    return beds.length?section('Beds to Place',hint('Pick where each new bed goes before you plant.')+
      '<div class="bb-small-actions">'+beds.map(i=>btn('Place Bed '+(i+1),'startBedPlacement',i,'primary')).join('')+'</div>'):'';
  }
  function startBedPlacement(plot){
    if(view||plot>=plotCount(garden)||bedSite(garden,plot)!==null)return;
    if(sheet?.open)sheet.close();
    tab='layout';decorating=false;layoutMode='grid';toolsOpen=false;
    editorSource={kind:'newBed',plot};render();
  }
  function layoutPane(){
    const open=BED_SITES.filter(p=>siteOccupant(garden,p.i,plotCount(garden))===undefined);
    const form='<form class="bb-form" data-form="layoutMove"><label>Bed<select name="plot" required>'+
      garden.slots.slice(0,plotCount(garden)).map((p,i)=>bedSite(garden,i)===null?'':'<option value="'+i+'">Bed '+(i+1)+(p?' · '+esc(cropName(p.seed)):'')+'</option>').join('')+
      '</select></label><label>Open site<select name="site" required>'+open.map(p=>'<option value="'+p.i+'">'+(p.label??'Site '+(p.i+1))+'</option>').join('')+
      '</select></label><button class="bb-button" type="submit">Move bed</button></form>';
    const coordinates='<form class="bb-form" data-form="gridOpen"><label>Grid square<select name="site">'+
      BUILD_GRID.map(p=>'<option value="'+p.i+'">'+p.label+'</option>').join('')+
      '</select></label><button class="bb-button" type="submit">Open square</button></form>';
    const placed=Object.entries(gridPieces(garden));
    const saved=Object.entries(storedDecor(garden)).filter(([,qty])=>qty>0);
    return '<div class="bb-designer-hero"><h2>Garden Designer</h2><p>Tap a bed or feature, then tap a new square to move it. Empty squares open the decoration and path catalog.</p></div>'+
      '<div class="bb-small-actions">'+btn(layoutMode==='grid'?'Return to grid':'Open design grid','layoutMap','grid','primary')+
      btn('Showcase Beds','tab','showcase')+'</div>'+bedsToPlace()+
      (saved.length?section('Stored pieces',saved.map(([id,qty])=>{
        const spec=id.startsWith('p:')?PATH_STYLES[id.slice(2)]:DECOR[id];
        return row({art:token(spec.icon??'▧',spec.color),title:esc(spec.name),sub:qty+' in storage'});
      }).join('')):'')+
      (placed.length?section('Placed features',placed.map(([site,piece])=>{
        const spec=pieceSpec(piece);
        return row({art:token(spec.icon??'▧',spec.color),title:esc(spec.name),sub:BED_SITES[site].label,
          actions:btn('Manage','gridTile',site,'quiet')});
      }).join('')):'')+
      '<details class="bb-seed-group"><summary>Place or move by square</summary>'+coordinates+form+'</details>'+
      '<details class="bb-seed-group"><summary>Original path sites</summary>'+PATH_SPOTS.map(p=>{
        const style=PATH_STYLES[gardenPaths(garden)[p.i]];
        return row({art:token('▧',style?.color),title:'Path '+(p.i+1),sub:style?.name??'Empty',
          actions:btn('Change','pathSite',p.i,'quiet')});
      }).join('')+'</details>';
  }
  function pieceSpec(piece){
    const [kind,id]=piece.split(':');
    return kind==='d'?DECOR[id]:PATH_STYLES[id];
  }
  function featureSheet(from){
    const piece=pieceAt(garden,from);
    if(!piece)return;
    const spec=pieceSpec(piece);
    const attrs='data-kind="'+from.kind+'" data-site="'+from.site+'" data-piece="'+esc(piece)+'"';
    return newSheet(spec.name,hint('Move this piece to another square, or store it for later.')+
      '<div class="bb-small-actions">'+btn('Move on grid','pickFeature','','primary',attrs)+btn('Store','storeFeature','','quiet',attrs)+'</div>');
  }
  function winterPane(){
    const now=clock(), open=christmasOpen(now), state=winterState(garden,now), sky=winterWeather(now);
    const market=Object.entries(WINTER_MARKET).map(([id,offer])=>{
      const spec=({seed:CROPS,egg:EGGS,decor:DECOR})[offer.kind][offer.asset];
      return row({art:offer.kind==='seed'?artCrop({crop:offer.asset}):token(spec.icon,spec.color),title:esc(spec.name),sub:
        (offer.kind==='seed'?offer.count+' seed'+(offer.count===1?'':'s'):offer.kind==='egg'?'Four festival companions':'Place through Garden Designer')+
          ' · '+offer.price+' Bells',
        actions:'<div class="bb-small-actions">'+(offer.kind==='egg'?btn('Odds','eggOdds',offer.asset,'quiet'):'')+
          btn('Redeem','winterBuy',id,'',open&&state.bells>=offer.price?'':'disabled')+'</div>'});
    }).join('');
    return '<div class="bb-winter-hero"><span aria-hidden="true">✦</span><h2>Christmas in the Creek</h2><p>'+
      (open?'Through December 30 · Central time':'The Christmas market has closed')+'</p></div>'+
      '<div class="bb-winter-wallet"><b>'+saleLabel(state.bells)+' Jingle Bells</b>'+
      (open?timer(CHRISTMAS_END,'Event ended'):'')+'</div>'+
      (open?section('Holiday Weather',hint(sky?sky.name+' is happening now.':'Holiday weather can appear while you’re in the garden.')+
        Object.values(WINTER_SKIES).map(event=>row({art:token(event.icon,MUTATIONS[event.mutation].color),title:esc(event.name),
          sub:esc(event.note)+' '+tags(MUTATIONS[event.mutation].name,'mutation')})).join(''),sky?timer(sky.end,'Ended'):''):'')+
      (open?section('Daily Winter Errands',Object.entries(WINTER_ERRANDS).map(([id,task])=>{
        const count=state.progress[id]??0;
        return row({art:token('✦','#dac79e'),title:esc(task.name),sub:count+'/'+task.total+' · '+esc(task.verb)+' · '+task.reward+' Bells',
          actions:state.claimed[id]?tags('Claimed','heritable'):btn('Claim','winterClaim',id,'primary',
            'data-day="'+state.day+'" '+(count<task.total?'disabled':''))});
      }).join(''),timer(christmasReset(now),'New errands')):'')+
      section('Christmas Market',hint('Seasonal seeds, hatched pets, and decorations stay on your farm after the event.')+market);
  }
  const progressMarkup=list=>list.length?'<div class="bb-progress-list">'+list.map(p=>
    '<div><b>'+esc(p.title)+'</b><span>'+esc(progressText(p))+'</span></div>').join('')+'</div>':'';
  function notifyProgress(previous,current){
    const updates=advancedTasks(previous,current,clock());
    if(!updates.length)return [];
    element('quest-alert').innerHTML=progressMarkup(updates);
    clearTimeout(progressTimer);
    progressTimer=setTimeout(()=>{element('quest-alert').innerHTML='';},6100);
    return updates;
  }
  function specimenSheet(p,buttons='',banner=''){
    const dial=newSheet(banner||cropName(p),'<div class="bb-big-reveal bb-crop-reveal" style="--reveal-color:'+
      (MUTATIONS[p.mutation]?.color??CROPS[p.crop].color)+'"><canvas width="240" height="155" aria-hidden="true" data-crop-art></canvas>'+
      '<strong>'+esc(cropName(p))+'</strong><div class="bb-small-actions">'+mutationTag(p)+'</div>'+
      '<span>'+weightLabel(p.weight)+' · '+saleLabel(p.unit)+' coins each</span></div>'+cropStock(p.crop)+buttons);
    cropPortrait(dial.querySelector('[data-crop-art]'),p);
    return dial;
  }
  function gardenPane() {
    if(view)return plotCard()+(Object.keys(specimens(view)).length?showcasePane():'')+section('Show Shelf',view.display.length?view.display.map(p=>row({
      art:artCrop(p),title:esc(cropName(p)),sub:esc(weightLabel(p.weight))+' '+mutationTag(p)
    })).join(''):empty('This gardener hasn’t put a crop on display yet.'))+
      (view.trophies?.length?section('Trophy Shelf',view.trophies.map(a=>row({art:token(a.tone==='ribbon'?'🎗':'🏆',awardColors[a.tone]),title:esc(a.title)})).join('')):'')+
      (view.featuredLine?endUI.tree(view.featuredLine):'')+
      (view.pet?section('Companion',row({art:artPet(view.pet),
        title:esc(petTitle(view.pet)),sub:esc(getPetLook(view.pet))})):'' );
    const ready=garden.slots.filter(p=>p&&!p.hold&&clock()>=p.ready).length;
    const expansion=EXPANSIONS[garden.expansion+1];
    const starter=garden.stats.harvests<2;
    return (starter?'<div class="bb-tip"><b>Start with one bed</b><p>Tap an empty bed and choose a seed. Open a ripe crop to harvest it, then sell it at the Farm Stand.</p></div>':'')+
      (recap?section('While You Were Away',hint(recap.ripe.length?
        recap.ripe.length+' '+(recap.ripe.length===1?'crop became':'crops became')+' ready.':recap.egg?(recap.eggs.length===1?'An egg is ready to hatch.':recap.eggs.length+' eggs are ready to hatch.'):'The weather changed.'),
        btn('See updates','sheet','recap')):'')+
      bedsToPlace()+section('Farm & Creek','<div class="bb-small-actions">'+btn('Barnyard','farmNav','barnyard')+btn('Fishing Dock','farmNav','fishing')+
        btn('Town Orders','tab','town')+btn('Farmhands','tab','crew')+btn('County Fair','tab','fairSeason','primary')+'</div>')+
      (christmasOpen(clock())?btn('❄ Christmas in the Creek','tab','christmas','bb-festival-link'):'')+
      '<div class="bb-small-actions">'+btn('Garden Designer','tab','layout')+btn('Showcase Beds','tab','showcase')+btn('Storage','openStorage','seed')+btn('Patch Notes','sheet','patchNotes','quiet')+'</div>'+
      plotCard()+section('Seed Tin',seedStrip(),'<div class="bb-small-actions">'+btn('View all · '+garden.seeds.length,'sheet','seeds','quiet')+
        (garden.seeds.length?btn('Sell seeds','seedBuyback','','quiet'):'')+'</div>')+
      section('Garden Beds','<div class="bb-bed-key" aria-label="Select a garden bed">'+garden.slots.slice(0,plotCount(garden)).map((p,i)=>{
        if(bedSite(garden,i)===null)return '';
        const done=p&&clock()>=p.ready;
        return btn((p?CROPS[p.seed.crop].icon:'·')+' <span>'+ (i+1)+'</span>','bed',i,
          'bed '+(selection===i?'is-selected ':'')+(done?'ripe':''),'aria-label="Bed '+(i+1)+', '+(p?(done?'ready to harvest':'growing'):'empty')+'" aria-pressed="'+(selection===i)+'"');
      }).join('')+'</div>'+ (ready>1?'<div class="bb-multi">'+btn('Harvest '+ready+' ready beds','harvestReady','','primary')+'</div>':''))+
      (expansion?section('Next Bed',row({art:token('↗','#dbc79c'),title:'Bed '+expansion.count+' · '+esc(expansion.name),
        sub:'Unlock one bed · Level '+expansion.level,actions:btn(saleLabel(expansion.cost)+' coins','expand',expansion.count-1,'',
          level(garden)<expansion.level?'disabled':'')})):'')+
      section('Garden Goals','<div class="bb-small-actions">'+btn('Breeding Board','tab','breeding')+btn('Milestones','sheet','milestones')+btn('Journal','tab','journal')+'</div>')+
      section('Make it yours',hint(decorating?'Tap a marked spot to place a decoration.':'Add flowers, path lights, a bench, or a rose arch.'),
        '<div class="bb-small-actions">'+
        btn(decorating?'Done':'Decorate','decorate','','quiet')+'</div>')+
      (decorating?'<div class="bb-bed-key" aria-label="Decoration spots">'+Array.from({length:8},(_,i)=>
        btn((garden.decor[i]?DECOR[garden.decor[i]].icon:'＋')+' '+(i+1),'decorSpot',i,'bed','aria-label="Decoration spot '+(i+1)+'"')).join('')+'</div>':'');
  }
  function shopPane() {
    const offers=market(garden,clock()), rare=offers.filter(o=>o.rare);
    const line=o=>row({art:artCrop({crop:o.id}),title:esc(o.name),sub:esc(o.locked?'Garden Level '+o.tier:
      duration(o.time*1000)+' to grow · '+(o.harvests>1?o.harvests+' harvests':'one harvest'))+
      (o.rare?' '+tags(o.rarity,'mutation')+' '+(!o.locked?tags(o.left+' in stock'):''):''),
      actions:btn(saleLabel(o.price)+' coins','buy',o.id,'',o.locked||o.left===0?'disabled':'')});
    return '<div class="bb-panel-head bb-shop-art"><h2>The Seed Shed</h2><p>Buy seeds or sell back extras.</p></div>'+
      '<div class="bb-small-actions">'+btn('Sell seeds','seedBuyback','','primary',garden.seeds.length?'':'disabled')+
      btn('Player Shop','tab','catalog')+'</div>'+
      section('Rotating Rare Seeds',rare.map(line).join(''),timer(weather(clock()).end,'Restocked'))+
      section('Seeds',offers.filter(o=>!o.rare&&!o.locked).map(line).join('')+
        '<details class="bb-seed-group"><summary><b>Seeds to unlock</b></summary>'+
        offers.filter(o=>!o.rare&&o.locked).map(line).join('')+'</details>');
  }
  function marketPane() {
    const g=garden, normal=g.produce.filter(p=>!p.locked&&!p.mutation&&!CROPS[p.crop].rare&&!standoutCrop(p));
    const all=normal.reduce((n,p)=>n+p.value,0);
    const mode=shelf==='basket'?g.produce:g.display;
    return '<div class="bb-panel-head"><h2>Farm Stand</h2><p>Sell produce or fill orders for extra coins.</p></div>'+
      '<div class="bb-small-actions">'+btn('Player Shop','tab','catalog','primary')+btn('Stalk Market','tab','stalks')+btn('Garden Goals','sheet','milestones')+btn('Club Order','tab','club')+btn('County Fair','tab','fairSeason')+'</div>'+
      section('Stand Orders',orders(g,clock()).map(o=>{
        const c=CROPS[o.crop],have=tally(g,o);
        return row({art:artCrop({crop:o.crop}),title:o.qty+' × '+(o.mutation?'Mutated ':'')+esc(c.name),sub:o.done?'Filled':
          o.lock?'Garden Level '+Math.max(c.tier,o.mutation?3:1):Math.min(have,o.qty)+' / '+o.qty+' ready · '+saleLabel(o.payout)+' coins',
          actions:o.done?tags('✓ Filled'):btn('Fill','fill',o.id,'',o.lock||have<o.qty?'disabled':'')});
      }).join(''),timer(ordersEnd(clock()),'New orders'))+
      section('Harvests','<div class="bb-segment">'+btn('Basket · '+g.produce.length,'shelf','basket',shelf==='basket'?'is-selected':'')+
        btn('Show Shelf · '+g.display.length,'shelf','display',shelf==='display'?'is-selected':'')+'</div>'+
        (shelf==='basket'?'<div class="bb-small-actions">'+(g.produce.length?btn('Manage harvests','cropBulk','basket','primary'):'')+
          btn('Storage','openStorage','crop','quiet')+(normal.length?btn('Sell ordinary produce · '+saleLabel(all),'sellAll','','quiet'):'')+'</div>':'')+
        (mode.length?mode.map(p=>row({art:artCrop(p),title:esc(cropName(p)),sub:esc(weightLabel(p.weight))+
          ' · '+saleLabel(p.value)+' coins '+mutationTag(p)+' '+lockTag(p),actions:'<div class="bb-small-actions">'+btn('Inspect',shelf==='basket'?'produce':'displayProduce',p.id)+
            (shelf==='basket'&&!p.locked?btn('Make Seed','breed',p.id):'')+'</div>'})).join(''):
          empty(shelf==='basket'?'Your basket is empty. Harvest a ripe bed.':'Put a favorite harvest on display for visitors.')));
  }
  function stalkPane(){
    const tick=stalkTick(clock()), history=garden.stalks?.history??[];
    return '<div class="bb-stalk-hero"><h2>Stalk Market</h2><p>Prices move every 15 minutes. Each trade costs a '+STALK_FEE+'% fee. You can lose coins.</p>'+
      '<div class="bb-stalk-close"><span>Next price update</span>'+timer(stalkClose(tick),'Updating')+'</div></div>'+
      Object.entries(STALKS).map(([id,spec])=>{
        const price=stalkPrice(id,tick), previous=stalkPrice(id,tick-1);
        const change=((price-previous)/previous*100).toFixed(1), holding=stalkHolding(garden,id);
        const resale=holding.shares?tradeQuote(price,holding.shares,'sell')?.total:null;
        return '<article class="bb-stalk-card"><div class="bb-stalk-heading">'+token(spec.icon,spec.color)+
          '<div><h3>'+spec.name+'</h3><small>'+spec.tier+'</small></div><div class="bb-stalk-price"><b>'+saleLabel(price)+'</b><small>coins per share</small></div></div>'+
          '<div class="bb-stalk-trend"><small>Last 6 hours</small><b class="'+(price<previous?'bb-stalk-down':'bb-stalk-up')+'">'+
          (price>previous?'+':'')+change+'% this update</b></div><canvas class="bb-stalk-chart" data-stalk-chart="'+id+'" width="560" height="78" aria-hidden="true"></canvas>'+
          '<div class="bb-stalk-hold"><b>'+holding.shares.toLocaleString()+' owned</b>'+
          (resale!==null&&resale!==undefined?'<span>'+saleLabel(resale)+' coins after fee <strong class="'+(resale<holding.cost?'bb-stalk-down':'bb-stalk-up')+'">'+
            coinDelta(resale-holding.cost)+'</strong></span>':'')+'</div><div class="bb-small-actions">'+
          btn('Buy shares','stalkOrder',id,'primary','data-side="buy" aria-label="Buy '+spec.name+' shares" '+
            (tradeQuote(price,1,'buy').total<=garden.coins?'':'disabled'))+
          btn('Sell shares','stalkOrder',id,'quiet','data-side="sell" aria-label="Sell '+spec.name+' shares" '+(holding.shares?'':'disabled'))+'</div></article>';
      }).join('')+
      (history.length?section('Recent Trades',history.map(r=>{
        const spec=STALKS[r.stock];
        return row({art:token(spec.icon,spec.color),title:(r.side==='buy'?'Bought ':'Sold ')+r.shares.toLocaleString()+' · '+spec.name,
          sub:saleLabel(r.total)+' coins · '+saleLabel(r.fee)+' fee'+(r.side==='sell'?' · '+coinDelta(r.profit)+' net gain/loss':'')});
      }).join('')):'');
  }
  function paintStalkCharts(now){
    const tick=stalkTick(now);
    for(const chart of pane.querySelectorAll('[data-stalk-chart]')){
      const stock=chart.dataset.stalkChart, ctx=chart.getContext('2d');
      const prices=Array.from({length:25},(_,i)=>stalkPrice(stock,tick-24+i));
      const floor=Math.min(...prices), span=Math.max(1,Math.max(...prices)-floor), w=chart.width,h=chart.height;
      const color=prices.at(-1)>=prices[0]?'#397652':'#a7515a';
      const points=prices.map((price,i)=>[3+(w-6)*i/24,h-6-(h-12)*(price-floor)/span]);
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.strokeStyle=color;ctx.lineWidth=3;ctx.lineJoin='round';ctx.stroke();
      ctx.lineTo(w-3,h);ctx.lineTo(3,h);ctx.closePath();ctx.fillStyle=color+'21';ctx.fill();
    }
  }
  function stalkOrderSheet(stock,side,shares=1){
    const spec=STALKS[stock], tick=stalkTick(clock());
    if(!spec||!['buy','sell'].includes(side))return;
    const price=stalkPrice(stock,tick), order=newSheet((side==='buy'?'Buy ':'Sell ')+spec.name,
      hint(saleLabel(price)+' coins per share · '+STALK_FEE+'% fee')+
      '<form class="bb-form" data-form="stalkTrade" data-item="'+stock+'" data-side="'+side+'" data-tick="'+tick+'">'+
      '<label>Shares<input name="shares" type="number" inputmode="numeric" min="1" step="1" value="'+shares+'" required></label>'+
      '<div class="bb-small-actions">'+btn('Max shares','stalkMax','','quiet')+'</div>'+
      '<p class="bb-stalk-quote" data-stalk-quote aria-live="polite"></p><div class="bb-small-actions">'+
      btn('Refresh price','stalkRefresh','','quiet','hidden')+'<button class="bb-button primary" type="submit">'+(side==='buy'?'Buy shares':'Sell shares')+'</button></div></form>');
    updateStalkQuote(order.querySelector('form'));
    return order;
  }
  function updateStalkQuote(form,now=clock()){
    const {item,side,tick}=form.dataset, price=stalkPrice(item,Number(tick));
    const shares=form.elements.shares.valueAsNumber, quote=tradeQuote(price,shares,side);
    const expired=stalkTick(now)!==Number(tick);
    const affordable=quote&&(side==='buy'?quote.total<=garden.coins:shares<=stalkHolding(garden,item).shares);
    const text=expired?'Price updated. Refresh for a new quote.':!quote?'Enter a whole number of shares.':
      (side==='buy'?'Total cost ':'You receive ')+saleLabel(quote.total)+' coins · '+saleLabel(quote.fee)+' fee'+
      (!affordable?(side==='buy'?' · Not enough coins':' · Not enough shares'):'');
    const summary=form.querySelector('[data-stalk-quote]');
    if(summary.textContent!==text)summary.textContent=text;
    form.querySelector('[data-bb="stalkRefresh"]').hidden=!expired;
    form.querySelector('button[type="submit"]').disabled=expired||!affordable;
  }
  function benchPane() {
    const g=garden;
    const products=g.produce.filter(p=>!p.locked);
    return '<div class="bb-panel-head"><h2>Greenhouse</h2><p>Pick a crop, make 2 or 3 seeds from it, then plant one of those seeds in an empty bed.</p></div>'+
      '<div class="bb-small-actions">'+btn('Breeding Board','tab','breeding','primary')+'</div>'+
      section('Seed Bench',products.length?products.map(p=>row({art:artCrop(p),title:esc(cropName(p)),
        sub:'Gen '+p.generation+' · '+esc(CROPS[p.crop].family)+' '+mutationTag(p)+' '+reserve(p),
        actions:btn('Make Seed','breed',p.id)})).join(''):empty('Harvest a crop to bring it to the seed bench.'))+
      (level(g)<2?hint('Crossbreeding opens at Garden Level 2. You can already save seeds from one harvest.'):'');
  }
  function petsPane() {
    const g=garden, current=petOf(g);
    const nests=incubatorNests(g), free=firstFreeIncubator(g), outside=yardIds(g);
    const display=p=>{
      const type=PETS[p.species],following=p.id===g.pet,roaming=outside.includes(p.id);
      return row({art:artPet(p),title:esc(petTitle(p)),
        sub:(following?'Following · Bond '+current.bond:roaming?'Roaming the garden':'In storage')+' '+tags(type.rarity,type.rarity==='Mythic'||type.rarity==='Legendary'?'mutation':'')+' '+shinyTag(p),
        actions:btn('Manage','pet',p.id,following?'is-selected':'')});
    };
    return '<div class="bb-panel-head"><h2>Pet Lodge</h2><p>Your follower gives its perk. Other pets out in the garden roam freely.</p></div>'+
      '<div class="bb-small-actions">'+btn('Pet Collection','sheet','petsGuide')+btn('Player Shop','tab','catalog')+'</div>'+
      section('Incubators',nests.map((nest,i)=>nest?row({art:token(EGGS[nest.type].icon,EGGS[nest.type].color),
        title:'Incubator '+(i+1)+' · '+esc(EGGS[nest.type].name),
        sub:clock()<nest.ready?'Hatches in '+timer(nest.ready):'Ready to hatch',
        actions:clock()>=nest.ready?btn('Hatch','hatch',i,'primary','data-egg="'+esc(nest.id)+'"'):tags('Warming')}):
        row({art:token('♧','#dbc9ab'),title:'Incubator '+(i+1),sub:'Open',
          actions:btn('Choose egg','incubatorPick',i,'quiet',g.eggs.length?'':'disabled')})).join(''),
        tags(nests.length+' / 3'))+
      (nests.length<INCUBATOR_PRICES.length?btn('Upgrade · '+saleLabel(INCUBATOR_PRICES[nests.length])+' coins',
        'incubatorAsk','','quiet'):'')+
      (g.eggs.length?section('Egg Basket',g.eggs.map(e=>{
        const type=EGGS[e.type];
        return row({art:token(type.icon,type.color),title:esc(type.name),sub:duration(type.time*1000)+' to hatch',
          actions:btn('Incubate','incubate',e.id,'',free<0?'disabled':'')});
      }).join('')):'')+
      section('Out in the Garden',outside.length?outside.map(id=>display(g.pets.find(p=>p.id===id))).join(''):
        empty('Let a pet out to roam or choose one to follow you.'),tags(outside.length+' / '+YARD_LIMIT))+
      section('Storage',g.pets.length>outside.length?g.pets.filter(p=>!outside.includes(p.id)).map(display).join(''):
        empty('Pets go here when the garden is full.'),tags(String(g.pets.length-outside.length)))+
      section('Egg Shop',Object.entries(EGGS).filter(([,egg])=>!egg.seasonal).map(([id,e])=>row({art:token(e.icon,e.color),title:esc(e.name),
        sub:'Level '+e.level+' · '+duration(e.time*1000),
        actions:'<div class="bb-small-actions">'+btn('Odds','eggOdds',id)+
          btn(saleLabel(e.price)+' coins','buyEgg',id,'',level(g)<e.level?'disabled':'')+'</div>'})).join(''));
  }
  function journalPane() {
    const g=garden;
    return '<div class="bb-panel-head"><h2>Garden Journal</h2><p>'+Object.keys(g.journal).length+' of '+Object.keys(CROPS).length+' crops discovered</p></div>'+
      '<div class="bb-small-actions">'+btn('Crop Records','tab','boards','primary')+btn('Weather Guide','sheet','weather')+
        btn('Garden Goals','sheet','milestones')+'</div><div class="bb-stat-grid">'+[['Harvests',g.stats.harvests],['Mutations',g.stats.mutations],['Seeds bred',g.stats.bred]].map(([k,v])=>
        '<div><b>'+saleLabel(v)+'</b><span>'+k+'</span></div>').join('')+'</div>'+
      section('Field Notes',Object.entries(CROPS).map(([id,c])=>{
        const log=g.journal[id];
        return row({art:log||!c.rare?artCrop({crop:id,mutations:log?.mutations}):token('✧','#ddd9b9'),
          title:esc(c.name),sub:log?saleLabel(log.best)+' coins · Gen '+log.generation+
            ' '+log.mutations.map(m=>tags(MUTATIONS[m].name,'mutation')).join(' '):esc(c.rarity)+' · No harvest recorded',
          actions:btn('Rankings','cropBoard',id)});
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
    return heading+'<div class="bb-small-actions">'+btn('Club Order','tab','club','primary')+'</div>'+section('Players',players.length?players.map(person=>{
      const relation=links.find(f=>f.ids.includes(person.uid));
      const status=relation?.accepted?'Friends':relation?.from===service.uid?'Request sent':'';
      return row({art:token('♧','#c4d6a8'),title:esc(person.name),sub:status?esc(status):'',
        actions:status?'':relation?
          '<div class="bb-small-actions">'+btn('Accept','friendAccept',relation.key,'primary')+btn('Decline','friendDecline',relation.key)+'</div>':
          btn('Add Friend','friendAdd',person.name)});
    }).join(''):empty('Other Rec Club players will appear here.'),btn('Refresh','reloadFriends','','quiet'))+section('Garden Visits',people.length?people.map(p=>row({art:token('♧','#c4d6a8'),title:esc(p.name),
      sub:'Rec Club friend',actions:'<div class="bb-small-actions">'+btn('Visit','visit',p.uid)+btn('Send','send',p.uid)+'</div>'})).join(''):
      empty('Add a player from the list above.'))+
      section('Seed Deliveries',(incoming.length||outgoing.length)?[...incoming,...outgoing].map(delivery).join(''):empty('There are no open deliveries.'),
        btn('Refresh','reloadFriends','','quiet'))+
      fairPane();
  }
  function fairPane() {
    const week=fairWeek(clock()), harvests=[...garden.produce,...garden.display,...Object.values(specimens(garden))];
    return section('Classic County Fair',btn('Fair Season','tab','fairSeason','primary')+hint('New judging week in ')+timer(fairEnd(clock()),'New week')+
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
  function playerShopPane() {
    const intro='<div class="bb-panel-head"><h2>Player Shop</h2><p>Buy and sell seeds and pets with other Rec Club players.</p></div>';
    if(service.mode!=='cloud')return intro+hint('Sign in to trade with other players.');
    const filters='<div class="bb-segment">'+[['all','All'],['seed','Seeds'],['pet','Pets'],['mine','My Listings']]
      .map(([id,name])=>btn(name,'marketFilter',id,marketFilter===id?'is-selected':'')).join('')+'</div>';
    const tools='<div class="bb-small-actions">'+btn('List an Item','sheet','listing','primary')+
      btn('Refresh','refreshListings','','quiet')+'</div>'+filters;
    if(listingError)return intro+tools+empty(listingError);
    if(!listings)return intro+tools+hint('Loading listings…');
    const visible=listings.filter(l=>marketFilter==='mine'?l.seller===service.uid:
      l.status==='open'&&(marketFilter==='all'||marketFilter===l.kind));
    return intro+tools+section(marketFilter==='mine'?'Your Listings':'For Sale',visible.length?visible.map(l=>{
      const pet=l.kind==='pet', item=l.asset, own=l.seller===service.uid;
      return row({art:pet?artPet(item):artCrop(item),
        title:esc(pet?chipText(item):cropName(item)+' seed'),
        sub:esc(l.status==='sold'?'Sold · Collect '+saleLabel(marketPayout(l.price))+' coins':
          saleLabel(l.price)+' coins · '+(own?'Your listing':l.name))+' '+
          (pet?tags(PETS[item.species].rarity,'mutation')+' '+shinyTag(item):tags(CROPS[item.crop].rarity)+' '+mutationTag(item)),
        actions:btn(l.status==='sold'?'Collect':own?'Manage':'Buy','marketInspect',l.id,own?'':'primary')});
    }).join(''):empty('There are no listings here yet.'))+
      hint('Sellers receive 90% of the price. A purchased pet goes to your storage.');
  }
  function boardPane() {
    const g=garden, best=g.journal[boardCrop]?.record;
    const picker='<label class="bb-board-select">Crop <select id="bb-board-crop">'+Object.entries(CROPS)
      .sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([id,c])=>
        '<option value="'+id+'" '+(id===boardCrop?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></label>';
    return '<div class="bb-panel-head"><h2>Crop Records</h2><p>Ranked by the coin value of one picked crop.</p></div>'+
      picker+(best?hint('Your best · '+saleLabel(best.value)+' coins · '+weightLabel(best.weight)):hint('Pick this crop to set your first record.'))+
      section(CROPS[boardCrop].name,service.mode!=='cloud'?empty('Sign in to see the leaderboard.'):
        boardError?empty(boardError)+btn('Retry','reloadBoard'):boardRows===null?hint('Loading records…'):
        boardRows.length?boardRows.map((entry,i)=>row({art:token(String(i+1)),title:esc(entry.name),
          sub:esc(weightLabel(entry.weight))+' '+mutationTag(entry),actions:tags(saleLabel(entry.value)+' coins','mutation')})).join(''):
          empty('Nobody has picked this crop this season.'),btn('Refresh','reloadBoard','','quiet'));
  }
  const rewardText=reward=>[saleLabel(reward.coins)+' coins',
    reward.seed?CROPS[reward.seed].name+' seed':'',reward.egg?EGGS[reward.egg].name:''].filter(Boolean).join(' + ');
  function breedingPane() {
    const g=garden, book=g.breeding, week=fairWeek(clock()), learned=book?.lessons??{};
    return '<div class="bb-panel-head"><h2>Breeding Board</h2><p>Learn to make seeds and grow special crops for prizes.</p></div>'+
      section('First Lessons',BREEDING_LESSONS.map((task,i)=>row({art:token(String(i+1)),title:esc(task.name),
        sub:esc(task.steps)+' · '+esc(rewardText(task)),
        actions:learned[task.id]?tags('Claimed'):btn('Claim','breedingLesson',task.id,'primary',
          breedingLesson(g,task.id)?'':'disabled')})).join(''))+
      section('Weekly Orders',BREEDING_CONTRACTS.map(task=>{
        const done=book?.week===week&&book.contracts[task.id];
        const can=g.produce.some(p=>breedingMatch(p,task.id));
        return row({art:token('✦'),title:esc(task.name),sub:esc(task.steps)+' · '+esc(rewardText(task)),
          actions:done?tags('Filled'):btn('Turn In','breedingPick',task.id,'primary',can?'':'disabled')});
      }).join(''),timer(fairEnd(clock()),'New orders'));
  }
  function clubPane() {
    const week=fairWeek(clock()),project=clubProject(week);
    const intro='<div class="bb-panel-head"><h2>Club Order</h2><p>'+esc(project.name)+' <span class="bb-tag">Weekly</span></p></div>';
    if(service.mode!=='cloud')return intro+hint('Sign in to grow and donate crops with the club.');
    const refreshButton=btn('Refresh','reloadClub','','quiet');
    if(clubError)return intro+empty(clubError)+refreshButton;
    if(!clubRows||clubRows[0].week!==week)return intro+hint('Loading the club order…');
    const current=clubRows[0],prizes=clubRows.filter(r=>clubComplete(r.totals)&&clubTotal(r.member?.donated)>0&&!r.member.claimed);
    const donated=clubTotal(current.member?.donated);
    return intro+hint('Everyone can pitch in. Each contributor earns '+rewardText(CLUB_PRIZE)+' when the club fills the order.')+
      section('This Week',project.tracks.map(track=>{
        const count=current.totals[track.id],personal=current.member?.donated[track.id]??0;
        const available=garden.produce.some(p=>clubMatch(p,track.id));
        return row({art:token(track.icon),title:esc(track.name)+' · '+count+' / '+track.target,
          sub:esc(track.note)+' · You gave '+personal,
          actions:count===track.target?tags('Filled'):btn('Donate','clubPick',track.id,'primary',available?'':'disabled')});
      }).join(''),timer(fairEnd(clock()),'New order'))+
      (prizes.length?section('Ready to Collect',prizes.map(r=>row({art:token('✦'),title:esc(clubProject(r.week).name),
        sub:esc(rewardText(CLUB_PRIZE)),actions:btn('Claim Prize','claimClub',r.week,'primary')})).join('')):
        current.member?.claimed?hint('You collected this week’s prize.'):hint(donated?'Your contributions are in. The prize unlocks when all three goals are filled.':
          'Donate a crop to qualify for the prize.'))+refreshButton;
  }
  const views={garden:gardenPane,shop:shopPane,market:marketPane,pets:petsPane,journal:journalPane,friends:friendsPane,bench:benchPane,breeding:breedingPane,club:clubPane,catalog:playerShopPane,boards:boardPane,
    stalks:stalkPane,fertilizerBeds:fertilizerBedsPane,storage:storagePane,
    barnyard:()=>farmUI.farm(homestead(garden),animalSpecies,clock(),{
      breeder:handState(garden,'breeder'),auto:crewPen(garden,animalSpecies)}),crew:crewPane,
    herd:()=>farmUI.herd(homestead(garden),clock(),{species:herdSpecies,sex:herdSex,sort:herdSort,picked:herdPicked}),
    pasture:()=>farmUI.showPasture(homestead(garden),clock()),
    animalSales:()=>farmUI.sales(homestead(garden),clock(),garden.coins),
    fishing:()=>farmUI.fishing(homestead(garden)),tackle:()=>farmUI.gearShop(homestead(garden),garden.coins),
    showcase:showcasePane,layout:layoutPane,christmas:winterPane,
    fishRecords:()=>farmUI.records(homestead(garden),fishSpecies,fishBoard,service.mode),
    town:()=>farmUI.town(homestead(garden),clock())+btn('Creek Mill restoration','tab','mill'),
    fairSeason:()=>endUI.fair(garden,clock(),{board:seasonBoard,viewSeason,uid:service.uid,shared:service.mode==='cloud'}),
    trophies:()=>endUI.trophies(garden),lines:()=>endUI.lines(garden,clock()),
    mill:()=>endUI.mill(garden,millTotals,service.mode==='cloud',millError)};

  function render() {
    const g=garden, now=clock(), w=weather(now), y=level(g);
    const visit=view?esc(view.name)+'’s garden':esc(EXPANSIONS[g.expansion].name);
    element('location').innerHTML=visit;
    element('wallet').innerHTML=view?btn('Return home','leaveVisit','','primary'):
      '<div aria-label="Garden level '+y+'"><b>Level '+y+'</b><i style="--xp:'+Math.max(3,(g.xp-21*(y-1)**2)/(levelTarget(g)-21*(y-1)**2)*100)+'%"></i></div>'+
      '<div class="bb-coins"><span aria-hidden="true">◉</span><b>'+saleLabel(g.coins)+'</b><small>coins</small></div>';
    element('weather').innerHTML='<b><span aria-hidden="true">'+w.icon+'</span> '+esc(w.name)+'</b><small>'+timer(w.end,'Changing')+
      ' · '+esc(w.next)+' next</small><small class="bb-weather-guide">Weather Guide ›</small>';
    const soundButton=element('sound');
    soundButton.setAttribute('aria-pressed',String(soundEnabled()));
    soundButton.title=soundEnabled()?'Mute sound effects':'Turn on sound effects';
    const musicButton=element('music');
    musicButton.setAttribute('aria-pressed',String(music.enabled()));
    musicButton.title=music.enabled()?'Mute background music':'Turn on background music';
    shell.classList.toggle('bb-tools-open',toolsOpen&&phone.matches);
    shell.querySelector('.bb-play').inert=toolsOpen&&phone.matches;
    element('tool-title').textContent=navName(tab);
    element('pane-back').hidden=!paneTrail.length&&!phone.matches;
    shell.classList.toggle('bb-pane-has-back',Boolean(paneTrail.length));
    element('quick').innerHTML=phone.matches&&!layoutMode?quickTools():'';
    const badge=element('winter-badge'), sky=winterWeather(now);
    badge.innerHTML=christmasOpen(now)&&!view&&!layoutMode?btn(sky?esc(sky.icon+' '+sky.name):'❄ Christmas','tab','christmas',
      'bb-winter-badge'+(sky?' bb-winter-active bb-winter-'+sky.id:'')):'';
    const placingBed=editorSource?.kind==='newBed';
    element('map-note').textContent=placingBed?'Place Bed '+(editorSource.plot+1)+' · Tap a highlighted square':layoutMode==='grid'?(editorSource?'Tap a clear square · move '+(editorSource.kind==='bed'?'Bed '+(editorSource.plot+1):pieceSpec(editorSource.piece).name):
      'Design grid · Tap any square'):decorating?'Choose a decoration spot':view?'Visiting '+view.name:
      petOf(g)?petTitle(petOf(g))+' is with you':'Tap a bed or path';
    element('game-foot').innerHTML='<span>v'+GARDEN_VERSION+' · '+gameStatus()+'</span>'+
      '<div>'+(service.mode==='disconnected'?btn('Reconnect','reconnect','','quiet'):'')+
      (!view&&!layoutMode?btn('Barnyard','farmNav','barnyard','quiet')+btn('Fish','farmNav','fishing','quiet')+
        btn('Greenhouse','tab','bench','quiet bb-foot-greenhouse'):'')+(recap&&!view&&!layoutMode?btn('Updates','sheet','recap','quiet'):'')+
      (placingBed?btn('Place later','stopLayout','','quiet')+btn('Choose square','bedSquare',editorSource.plot,'primary'):
        layoutMode?(editorSource?btn('Cancel move','cancelGridMove','','quiet'):'')+btn('Done','stopLayout','','primary'):btn('Controls','sheet','help','quiet'))+'</div>';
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
    if(tab==='herd')updateHerdSale(now);
    if(tab==='stalks')paintStalkCharts(now);
    pane.scrollTop=scroll;
    pane.toggleAttribute('aria-busy',busy);
    lastTick=tickKey();
  }
  function tickKey() {
    const now=clock();
    const farm=tab==='pasture'?pasture(homestead(garden)).map(({animal})=>adult(animal,now)):
      tab==='herd'?homestead(garden).animals.map(a=>adult(a,now)):
      tab==='barnyard'?homestead(garden).animals.map(a=>[a.id,adult(a,now),productReady(a,now),a.breedAfter<=now,a.pregnancy?.ready<=now].join(':')):[];
    return [weather(now).end,townEnds(now),tab==='stalks'?stalkTick(now):'',...farm,Object.values(garden.crew?.jobs??{}).map(hand=>hand.paidUntil<=now).join(','),ordersEnd(now),fairWeek(now),christmasOpen(now),christmasReset(now),...incubatorNests(garden).map(egg=>egg&&now>=egg.ready),
      ...garden.slots.map(p=>p&&now>=p.ready)].join('/');
  }
  function stepTick() {
    const now=clock();
    const round=fairRound(now);
    if(round!==judgingRound){
      if(viewSeason===fairSeason(judgingRound))viewSeason=fairSeason(round);
      judgingRound=round;
      if(tab==='fairSeason')loadSeason();
    }
    if(tickKey()!==lastTick){
      render();
      if(tab==='club'&&clubRows?.[0].week!==fairWeek(now))loadClub();
    }
    if(document.visibilityState==='visible'){
      if(now-lastSeen>25_000)recordVisit(now);
      if(!busy&&(!phone.matches||toolsOpen)){
        if(tab==='club'&&now>=nextClubRefresh)loadClub();
        if(tab==='fairSeason'&&now>=nextSeasonRefresh)loadSeason();
        if(tab==='mill'&&service.mode==='cloud'&&now>=nextMillRefresh)loadMill();
      }
    }
    updateCrew(now);
    if(!crewBusy)updateWeather(now);
    const stalkForm=sheet?.open&&sheet.querySelector('[data-form="stalkTrade"]');
    if(stalkForm)updateStalkQuote(stalkForm,now);
    const inspection=sheet?.open?sheet.querySelector('[data-plot-sheet][data-ripe=false]'):null;
    if(inspection){
      const i=Number(inspection.dataset.plotSheet), plant=(view||garden).slots[i];
      if(plant&&now>=plant.ready)reopenDialog(captureDialog());
    }
    const stock=sheet?.open&&sheet.querySelector('[data-crop-stock]');
    if(stock){
      const counts=cropStockText(stock.dataset.cropStock,now);
      if(stock.textContent!==counts)stock.textContent=counts;
    }
    const welcome=sheet?.open?sheet.querySelector('[data-baby-ready]:disabled'):null;
    if(welcome&&now>=Number(welcome.dataset.babyReady)){
      welcome.disabled=false;
      welcome.textContent='Welcome baby';
    }
    [shell,sheet].filter(x=>x?.isConnected).forEach(root=>root.querySelectorAll('[data-until]').forEach(el=>{
      el.textContent=+el.dataset.until>now?duration(+el.dataset.until-now):el.dataset.ready;
    }));
  }
  function showWeatherChanges(hits){
    if(!hits.length)return;
    const gift=hits.find(hit=>hit.mutation==='santagift');
    if(!view){
      for(const {plot,mutation} of hits)map.effect(plot,MUTATIONS[mutation].name+'!');
      audio.play(gift?'wonder':'rare');
    }
    toast(gift?'Santa left his gift in Bed '+(gift.plot+1)+'!':MUTATIONS[hits[0].mutation].name+' appeared in your garden.');
  }
  async function updateWeather(now=clock()) {
    if(typeof now!=='number')now=clock();
    if(!alive||busy||weatherBusy||now<nextPulse||!service.online()||!pendingWeather(garden,now))return;
    weatherBusy=true;
    nextPulse=now+4000;
    try{
      const result=await service.mutate('weatherPulse');
      if(!alive)return;
      garden=service.garden;
      refresh();
      showWeatherChanges(result.payload);
    }catch{
      nextPulse=clock()+18000;
    }finally{weatherBusy=false;}
  }
  async function updateCrew(now=clock()){
    if(!alive||busy||crewBusy||now<nextCrew||document.visibilityState!=='visible'||
      (service.mode!=='practice'&&!service.online())||!pendingCrew(garden,now))return;
    const previous=garden;
    crewBusy=true;
    nextCrew=now+4000;
    try {
      const {payload}=await service.mutate('crewPulse');
      if(!alive||!payload)return;
      garden=service.garden;
      refresh();
      showWeatherChanges(payload.weather??[]);
      const progress=notifyProgress(previous,garden);
      if(progress.length)toast(progress.map(progressText).join(' · '));
      if(payload.born.length&&!progress.length)toast(payload.born.some(a=>a.shiny)?'The Animal Breeder welcomed a shiny baby!':
        'The Animal Breeder welcomed '+payload.born.length+(payload.born.length===1?' baby.':' babies.'));
      if(payload.paused.length)toast(payload.paused.join(', ')+' paused. Add coins and resume at Farmhands.');
    }catch{nextCrew=clock()+18000;}
    finally{crewBusy=false;}
  }
  function selectPlot(i,fromMap=false) {
    const g=view||garden;
    if(i>=plotCount(g)||bedSite(g,i)===null)return;
    if(!view&&tab!=='garden'){rememberPane();tab='garden';}
    if(fromMap&&phone.matches)toolsOpen=false;
    selection=i;
    if(!fromMap)map.focusPlot(i);
    render();
    if(busy||decorating)return;
    if(g.slots[i])return show('plotDetails',i);
    if(!view)return show('plantChoices',i);
  }
  function grow(type,plot,detail={}) {
    if(view||!Number.isInteger(plot)||busy)return;
    map.focusPlot(plot);
    return run(()=>service.mutate(type,{plot,...detail}),type,plot);
  }
  function outcome(r,type,plot,progress=[]) {
    toast(progress.length&&type!=='catchFish'?r.message+' · '+progress.map(p=>p.title+' '+progressText(p)).join(' · '):r.message);
    if(actionSound[type])audio.play(actionSound[type]);
    if(type==='stalkTrade')audio.play(r.payload.side==='buy'?'buy':'coins');
    if(type==='sellAnimals')herdPicked.clear();
    if(type==='fairSubmit'&&r.payload.ribbon)audio.play('rare');
    if(type==='plotLock')return show('plotDetails',plot);
    if(type==='harvest'||type==='harvestReady'){
      const list=type==='harvest'?[{plot,...r.payload}]:r.payload;
      const interesting=list.filter(x=>x.result.mutation).sort((a,b)=>b.result.value-a.result.value);
      for(const item of list)map.effect(item.plot,item.result.mutation?MUTATIONS[item.result.mutation].name:'+'+saleLabel(item.result.value)+' value');
      const extras=list.flatMap(x=>x.extras);
      if(interesting.length&&!progress.length){
        const rare=interesting[0].result;
        toast(MUTATIONS[rare.mutation].name+' '+cropName(rare)+' · '+weightLabel(rare.weight)+(rare.heritable?' · Heritable':'')+
          (extras.length?' · Found '+extras[0]:''));
      } else if(extras.length&&!progress.length)toast('Found '+extras.join(', ')+'.');
      const feature=list.map(x=>x.result).filter(standoutCrop).sort((a,b)=>b.unit-a.unit)[0];
      audio.play(feature?'wonder':interesting.length?'rare':'harvest');
      if(feature)return specimenSheet(feature,progressMarkup(progress)+
        btn('Showcase this crop','showcasePick',feature.id,'primary'),'A standout harvest!');
    }
    if(type==='saveSeed'||type==='cross'){
      show('seedResult',r.payload.map(seed=>seed.id));
    }
    if(type==='catchFish'){
      audio.play(specialFish(r.payload)?'wonder':'landed');
      show('caughtFish',{fish:r.payload,progress});
    }
    if(type==='birthAnimal'){
      const a=r.payload,spec=LIVESTOCK[a.species];
      newSheet(a.shiny?'A shiny baby!':'Meet your new baby',
        '<div class="bb-fish-result '+(a.shiny?'is-trophy':'')+'">'+token(spec.icon,a.shiny?'#f8dd8a':spec.color)+
        '<strong>'+esc(animalTitle(a,clock()))+'</strong><span>Generation '+a.generation+' · Grows up in '+timer(a.matureAt)+'</span></div>'+
        genes(a)+btn('View animal','animalCare',a.id,'primary'));
    }
    if(type==='expand')startBedPlacement(r.payload);
    if(['placeBed','moveBed','gridMove','gridStore'].includes(type)){editorSource=null;render();}
    if(type==='hatch'){
      show('hatch',r.payload.id);
    }
  }
  async function run(job,type,plot) {
    if(busy||!alive)return;
    audio.prepare();
    const previous=garden, dialog=sheet?.open?captureDialog():null, history=dialog?dialogTrail.slice():null;
    busy=true;
    pane.setAttribute('aria-busy','true');
    try{
      const r=await job();
      if(!alive)return;
      garden=service.garden||r.garden;
      const sameDialog=dialog&&sheet?.open&&dialog.draw===dialogRoute;
      if(sameDialog)sheet.close();
      refresh();
      outcome(r,type,plot,notifyProgress(previous,garden));
      if(r.weatherChanges?.some(hit=>MUTATIONS[hit.mutation].seasonal))showWeatherChanges(r.weatherChanges);
      if(sameDialog){
        dialogTrail=type==='cross'||type==='saveSeed'?[...history,dialog]:history;
        if(type==='lockStock'||type==='starSeed'||type==='quickSeedSell'){
          if(!reopenDialog(dialog))dialogBack();
        }
        else if(!sheet?.open&&['moveStock','sellCrops','sellSeeds','sell','display','undisplay'].includes(type))dialogBack();
      }
      if(tab==='friends')loadFriends();
      if(tab==='catalog')loadListings();
      if(tab==='club')loadClub();
      if(tab==='fairSeason')loadSeason();
      if(type==='millDonate')loadMill();
    }catch(e){
      if(type==='catchFish'&&sheet?.open)sheet.close();
      if(alive)toast(e?.code==='permission-denied'?'Garden access was denied. Check your Rec Club connection.':e.message);
    }finally{
      busy=false;
      if(alive)pane.removeAttribute('aria-busy');
    }
  }
  function recordVisit(now=clock()) {
    lastSeen=now;
    try{localStorage.setItem(seenKey,String(now));}catch{}
  }
  function onVisibility() {
    music.visibilityChanged();
    const now=clock();
    if(document.visibilityState!=='visible'){
      recordVisit(now);
      return;
    }
    const update=awayReport(garden,lastSeen,now);
    recordVisit(now);
    if(update){
      recap=update;render();
      if(!sheet?.open&&!busy&&!view&&(recap.ripe.length||recap.egg))show('recap');
    }
    updateCrew(now);
    if(!crewBusy)updateWeather(now);
  }
  async function loadSeason(){
    const request=++seasonLoad, season=viewSeason;
    nextSeasonRefresh=clock()+60_000;
    if(seasonBoard?.season!==season)seasonBoard=null;
    if(tab==='fairSeason'&&!seasonBoard)render();
    try {
      const weeks=await service.fairBoards(season);
      if(request===seasonLoad)seasonBoard={season,weeks};
    }catch(e){
      if(request===seasonLoad)seasonBoard={season,error:e.message||'Couldn’t read fair results.'};
    }
    if(alive&&tab==='fairSeason'&&request===seasonLoad)render();
  }
  async function loadMill(){
    const request=++millLoad;
    nextMillRefresh=clock()+60_000;
    try{
      const totals=await service.mill();
      if(request===millLoad){millTotals=totals;millError='';}
    }catch(e){
      if(request===millLoad)millError=e.message||'Couldn’t load mill progress.';
    }
    if(alive&&tab==='mill'&&request===millLoad)render();
  }
  async function loadClub() {
    nextClubRefresh=clock()+60_000;
    if(service.mode!=='cloud')return;
    const request=++clubRequest;
    try{
      const rows=await service.clubOrders();
      if(!alive||request!==clubRequest)return;
      clubRows=rows;clubError='';
    }catch(error){if(request!==clubRequest)return;clubError=error.message||'Couldn’t load the club order.';}
    if(alive&&tab==='club')render();
  }

  async function loadListings() {
    if(service.mode!=='cloud')return;
    try{const rows=await service.listings();if(!alive)return;listings=rows;listingError='';}
    catch(error){listingError=error.message||'Couldn’t load listings.';}
    if(alive&&tab==='catalog')render();
  }
  async function loadFishBoard() {
    const request=++fishRequest;
    fishBoard=null;
    if(service.mode!=='cloud')return;
    render();
    try {
      const result=await service.fishBoard(fishSpecies);
      if(request===fishRequest)fishBoard=result;
    } catch(e) {
      if(request===fishRequest)fishBoard={error:e.message};
    }
    if(alive&&tab==='fishRecords'&&request===fishRequest)render();
  }
  async function loadBoard() {
    if(service.mode!=='cloud')return;
    const crop=boardCrop, request=++boardRequest;
    boardRows=null;boardError='';
    if(tab==='boards')render();
    try{const rows=await service.board(crop);if(!alive||request!==boardRequest)return;boardRows=rows;}
    catch(error){if(request!==boardRequest)return;boardError=error.message||'Couldn’t load records.';}
    if(alive&&tab==='boards')render();
  }
  async function friendAction(job) {
    if(busy)return;
    busy=true;
    try{await job();if(alive)await loadFriends();}
    catch(error){if(alive)toast(error.message);}
    finally{busy=false;}
  }
  async function loadFriends() {
    if(service.mode!=='cloud')return;
    try{
      const [connections,directory,nextMail]=await Promise.all([service.connections(),service.players(),service.exchanges()]);
      const nextPeople=connections.filter(f=>f.accepted).map(f=>{
        const uid=f.ids.find(x=>x!==service.uid);
        return {uid,name:directory.find(p=>p.uid===uid)?.name??f.names?.[uid]??'Friend'};
      });
      const rows=await Promise.all(nextPeople.map(p=>service.visit(p.uid).then(scene=>({...p,scene})).catch(()=>p)));
      if(!alive)return;
      people=nextPeople;players=directory.filter(p=>p.uid!==service.uid);links=connections;
      mail=nextMail;fairRows=rows;friendError='';
    }catch(error){friendError=error.message||'Couldn’t load your friends.';}
    if(alive&&tab==='friends'&&!view)render();
  }
  async function visit(uid) {
    try{
      const scene=await service.visit(uid);
      if(!alive)return;
      if(!scene){toast('This friend is still getting their garden started.');return;}
      view=scene;selection=null;decorating=false;layoutMode='';editorSource=null;tab='garden';toolsOpen=false;map.reset();render();
    }catch(e){toast(e.message);}
  }
  function leaveVisit(){view=null;selection=null;map.reset();}

  function selectedAnimals(){
    const animals=homestead(garden).animals;
    for(const id of herdPicked){
      const animal=animals.find(a=>a.id===id);
      if(!animal||animalSaleBlock(animal))herdPicked.delete(id);
    }
    return animals.filter(a=>herdPicked.has(a.id));
  }
  function updateHerdSale(now=clock()){
    const picked=selectedAnimals(), count=picked.length;
    const total=picked.reduce((sum,animal)=>sum+animalWorth(animal,now),0);
    const review=pane.querySelector('[data-bb="herdReview"]');
    review.disabled=!count;
    review.textContent=count?'Review sale · '+saleLabel(total)+' coins':'Review sale';
    pane.querySelector('[data-herd-total]').textContent=count+' selected';
  }
  function reviewHerdSale(){
    const chosen=selectedAnimals(), now=clock();
    if(!chosen.length)return;
    const ids=new Set(chosen.map(animal=>animal.id));
    const staying=homestead(garden).animals.filter(animal=>!ids.has(animal.id));
    const losses=new Set(chosen.filter(a=>adult(a,now)&&!staying.some(other=>
      other.species===a.species&&other.sex===a.sex&&adult(other,now))).map(a=>
      LIVESTOCK[a.species].name+' · '+(a.sex==='male'?'adult males':'adult females')));
    const total=chosen.reduce((sum,a)=>sum+animalWorth(a,now),0);
    return newSheet('Review animal sale',
      (losses.size?'<div class="bb-tip"><b>This sale leaves these groups without an adult</b><p>'+
        [...losses].map(esc).join('<br>')+'</p></div>':'')+
      chosen.map(a=>row({art:token(LIVESTOCK[a.species].icon,LIVESTOCK[a.species].color),
        title:esc(animalTitle(a,now,sexLabel(a))),sub:LIVESTOCK[a.species].name+' · Gen '+a.generation+
          (a.shiny?' '+tags('✦ Shiny','shiny'):'')+' · '+saleLabel(animalWorth(a,now))+' coins'})).join('')+
      '<form class="bb-form" data-form="herdSale">'+chosen.map(a=>'<input type="hidden" name="animal" value="'+esc(a.id)+'">').join('')+
      '<button class="bb-button primary" type="submit">Sell '+chosen.length+
      (chosen.length===1?' animal':' animals')+' · '+saleLabel(total)+' coins</button></form>');
  }
  const detailKey=(detail,i)=>detail.dataset.historyKey??String(i);
  const controlKey=(input,i)=>input.type==='checkbox'||input.type==='radio'?input.name+':'+input.value:input.name+':'+i;
  function captureDialog(){
    return {draw:dialogRoute,scroll:sheet.scrollTop,
      details:new Map(Array.from(sheet.querySelectorAll('details'),(detail,i)=>[detailKey(detail,i),detail.open])),
      fields:new Map(Array.from(sheet.querySelectorAll('input, select, textarea'),(input,i)=>
        [controlKey(input,i),{value:input.value,checked:input.checked}]))};
  }
  function reopenDialog(frame){
    replayingDialog=true;
    try{
      if(!frame.draw?.())return false;
      sheet.querySelectorAll('details').forEach((detail,i)=>{
        const key=detailKey(detail,i);
        if(frame.details.has(key))detail.open=frame.details.get(key);
      });
      sheet.querySelectorAll('input, select, textarea').forEach((input,i)=>{
        const old=frame.fields.get(controlKey(input,i));
        if(!old||input.disabled||input.type==='hidden')return;
        if(input.type==='checkbox'||input.type==='radio'){input.checked=old.checked;return;}
        if(input.value===old.value||input.tagName==='SELECT'&&![...input.options].some(option=>option.value===old.value))return;
        input.value=old.value;
        input.dispatchEvent(new Event('change',{bubbles:true}));
      });
      const seedForm=sheet.querySelector('[data-form="seedBuyback"]');
      const cropForm=sheet.querySelector('[data-form="cropBulk"]');
      if(seedForm)updateSeedSale(seedForm);
      if(cropForm)updateCropSale(cropForm);
      updateSeedTin(sheet);
      sheet.scrollTop=frame.scroll;
      sheet.querySelector('[data-bb="dialogBack"]').focus({preventScroll:true});
      return true;
    }finally{replayingDialog=false;}
  }
  function dialogBack(){
    while(dialogTrail.length)if(reopenDialog(dialogTrail.pop()))return;
    if(sheet?.open)sheet.close();
  }
  function newSheet(title,body,{dismissOutside=false}={}) {
    if(!replayingDialog){
      if(sheet?.open)dialogTrail.push(captureDialog());
      else dialogTrail=[];
    }
    dialogRoute=drawingDialog??(()=>newSheet(title,body,{dismissOutside}));
    sheet=modal(title,'<div class="bb-sheet">'+body+'</div>');
    sheet.classList.add('bb-dialog');
    const dialog=sheet;
    const heading=dialog.querySelector('.sheet > .spread');
    heading.insertAdjacentHTML('afterbegin',btn('‹ Back','dialogBack','','quiet bb-dialog-back','aria-label="Back"'));
    heading.querySelector('[data-bb="dialogBack"]').onclick=dialogBack;
    let startedOutside=false;
    const outside=event=>{
      if(event.target!==dialog)return false;
      const {left,right,top,bottom}=dialog.getBoundingClientRect(), {clientX:x,clientY:y}=event;
      return x<left||x>right||y<top||y>bottom;
    };
    dialog.onpointerdown=dismissOutside?e=>{startedOutside=outside(e);}:null;
    dialog.onclick=dismissOutside?e=>{if(startedOutside&&outside(e))dialog.close();}:null;
    const content=sheet.querySelector('.bb-sheet');
    content.onclick=handle;
    content.onsubmit=formSubmit;
    content.oninput=e=>{
      const form=e.target.closest('form[data-form="stalkTrade"]');
      if(form)updateStalkQuote(form);
    };
    content.onchange=e=>{
      const form=e.target.closest('form[data-form=seedBuyback]');
      if(form)return updateSeedSale(form);
      const crops=e.target.closest('form[data-form=cropBulk]');
      if(crops)return updateCropSale(crops);
      if(e.target.name==='seedCropFilter'||e.target.name==='seedStarFilter')return updateSeedTin(content,true);
      if(e.target.name==='plantCrop'){
        for(const group of content.querySelectorAll('[data-plant-crop]'))
          group.hidden=Boolean(e.target.value&&group.dataset.plantCrop!==e.target.value);
      }
    };
    return sheet;
  }
  function show(kind,id) {
    const previous=drawingDialog;
    drawingDialog=()=>show(kind,id);
    try{return drawSheet(kind,id);}finally{drawingDialog=previous;}
  }
  function drawSheet(kind,id){
    if(kind==='plotDetails')return plotDetails(id);
    if(kind==='plantChoices')return plantChoices(id);
    if(kind==='seedBuyback')return seedBuybackSheet(id);
    if(kind==='compareSeeds')return compareSeedSheet(id);
    if(kind==='cropBulk')return cropBulkSheet(id==='storage');
    if(kind==='patchNotes')return newSheet('Patch Notes',patchNotes());
    const g=garden;
    const h=homestead(g),now=clock();
    if(kind==='crewDosePicker'){
      if(id>=plotCount(g)||bedSite(g,id)===null||!handState(g,'fertilizer'))return;
      const current=crewDose(g,id);
      const dose=(key,label)=>btn(label,'crewBed',id,current===key?'is-selected':'',
        'data-dose="'+(key??'')+'" aria-pressed="'+(current===key)+'"');
      return newSheet('Auto-fertilize Bed '+(id+1),hint('The hand buys one dose for each growing cycle when you have enough coins.')+
        '<div class="bb-crew-dose-options">'+dose(null,'Off')+Object.entries(FERTILIZERS).map(([key,spec])=>
          dose(key,spec.name+' · '+saleLabel(spec.price)+' coins')).join('')+'</div>');
    }
    if(kind==='animalCare'){
      const a=h.animals.find(animal=>animal.id===id);
      if(a)return newSheet(animalTitle(a,now),farmUI.care(h,a,now)+
        (canFoundLine(a)?btn('Name breeding line','lineName',id,'primary'):'')+
        (a.line?btn('Open Breeding Book','modalTab','lines'):''));
      return;
    }
    if(kind==='seasonPick'){
      const candidate=endUI.entryPicker(g,id,now);
      if(candidate)return newSheet(candidate.title,candidate.body);
      return;
    }
    if(kind==='lineName'){
      const a=h.animals.find(animal=>animal.id===id);
      if(a&&canFoundLine(a))return newSheet('Name breeding line',endUI.lineName(h,a));
      return;
    }
    if(kind==='caughtFish'){
      const {fish,progress}=id;
      const result=newSheet(fish.variant?'A '+fish.variant+' catch!':fish.trophy?'Trophy catch!':specialFish(fish)?'Rare catch!':'Fish landed!',
        farmUI.caught(fish,progressMarkup(progress)));
      const art=result.querySelector('[data-fish-art]');
      if(art)fishPortrait(art,fish);
      return result;
    }
    if(kind==='gridLegacy'||kind==='gridPath')return featureSheet({kind:kind==='gridLegacy'?'decor':'path',site:id});
    if(kind==='gridBed'){
      if(view)return;
      editorSource={kind:'bed',plot:id,site:bedSite(g,id)};render();return;
    }
    if(kind==='bedSquare'){
      if(view||bedSite(g,id)!==null)return;
      const available=freeBedSquares(g,plotCount(g));
      return newSheet('Place Bed '+(id+1),available.length?
        '<form class="bb-form" data-form="placeBed" data-item="'+id+'"><label>Open square<select name="site" required>'+
        available.map(p=>'<option value="'+p.i+'">'+p.label+'</option>').join('')+
        '</select></label><button class="bb-button primary" type="submit">Place bed</button></form>':
        hint('Make room by moving or storing a feature in Garden Designer.'));
    }
    if(kind==='gridTile'){
      if(view||!BED_SITES[id]?.label)return;
      if(editorSource){
        const source=editorSource;
        if(source.kind==='newBed')return run(()=>service.mutate('placeBed',{plot:source.plot,site:id}),'placeBed',source.plot);
        if(source.kind==='bed')return run(()=>service.mutate('moveBed',{plot:source.plot,site:id,from:source.site}),'moveBed',source.plot);
        return run(()=>service.mutate('gridMove',{from:source,piece:source.piece,site:id}),'gridMove');
      }
      if(gridPieces(g)[id])return featureSheet({kind:'grid',site:id});
      const occupant=siteOccupant(g,id,plotCount(g));
      if(occupant!==undefined)return show('gridBed',occupant);
      if(placementConflict(g,plotCount(g),id,'d'))return toast('This square is too close to an existing bed or feature.');
      const line=(piece,spec)=>{
        const qty=storedDecor(g)[stashKey(piece)]??0;
        if(!qty&&!spec.price)return '';
        return row({art:token(spec.icon??'▧',spec.color),title:esc(spec.name),
          sub:qty?qty+' in storage':saleLabel(spec.price)+' coins',
          actions:btn(qty?'Place':'Buy & place','gridPlace',id,'primary','data-piece="'+piece+'" '+(!qty&&g.coins<spec.price?'disabled':''))});
      };
      return newSheet('Square '+BED_SITES[id].label,section('Decorations',
        Object.entries(DECOR).map(([key,thing])=>line('d:'+key,thing)).join(''))+
        section('Paths',Object.entries(PATH_STYLES).map(([key,thing])=>line('p:'+key,thing)).join('')));
    }
    if(kind==='incubatorPick'){
      const eggs=g.eggs.map(egg=>row({art:token(EGGS[egg.type].icon,EGGS[egg.type].color),
        title:esc(EGGS[egg.type].name),sub:duration(EGGS[egg.type].time*1000),
        actions:btn('Incubate','incubate',egg.id,'primary','data-slot="'+id+'"')}));
      return newSheet('Fill incubator '+(id+1),eggs.join('')||empty('Your egg basket is empty.'));
    }
    if(kind==='pathSite'){
      if(view)return;
      return newSheet('Path '+(id+1),Object.entries(PATH_STYLES).map(([key,material])=>row({
        art:token('▧',material.color),title:material.name,sub:saleLabel(material.price)+' coins',
        actions:btn('Place','gardenPath',id,'','data-style="'+key+'" '+(gardenPaths(g)[id]===key||g.coins<material.price?'disabled':''))
      })).join('')+(gardenPaths(g)[id]?btn('Remove path','gardenPath',id,'quiet','data-style=""'):''));
    }
    if(kind==='showcaseSite'){
      const p=specimens(view||g)[id];
      if(p)return specimenSheet(p,view?'':btn('Return to basket','unshowCrop',id,'quiet'));
      if(view)return;
      return newSheet('Choose a showcase crop',g.produce.slice().sort((a,b)=>b.unit-a.unit).map(item=>
        row({art:artCrop(item),title:esc(cropName(item)),sub:weightLabel(item.weight)+' '+mutationTag(item),
          actions:btn('Showcase','showCrop',item.id,'primary','data-site="'+id+'"')})).join('')||empty('Harvest a crop first.'));
    }
    if(kind==='castFish'){
      if(busy)return;
      if(h.fish.length>=80)return toast('Your creel is full.');
      const gear=tackle(h), id=crypto.randomUUID();
      const cast={id,rod:gear.rod,bait:gear.bait}, target=encounter(gear,random(id));
      const dialog=newSheet('Cast into the creek',
        '<div class="bb-reel-water"><div class="bb-fishing-rings"></div></div>'+
        '<p class="bb-fishing-note" role="status" data-fishing-note>Wait for a bite…</p><small class="bb-reel-round" data-reel-round></small>'+
        '<div class="bb-reel-meter" aria-label="Reel timing"><i></i></div>'+
        '<button type="button" class="bb-button primary bb-reel-action" data-reel>Reel in</button>');
      audio.play('cast');
      return playFishing(dialog,target,hits=>run(()=>service.mutate('catchFish',{cast,hits}),'catchFish'),
        ()=>{if(cast.bait==='none')return;
          const retry=dialog.querySelector('[data-reel]');
          retry.disabled=true;
          service.mutate('missFish',{cast}).then(()=>{if(alive){garden=service.garden;refresh();}})
            .catch(e=>{if(alive)toast(e.message);}).finally(()=>{retry.disabled=false;});
        },audio.play);
    }
    if(kind==='help'){
      return newSheet('Garden Controls',
        '<div class="bb-control-list"><p><b>Touch or mouse</b><br>Tap a path to walk. Tap a bed to choose a seed or see crop details, then harvest or lock it. Drag the map to pan. Pinch or use + and − to zoom.</p>'+
        '<p><b>Keyboard</b><br>Focus the map and use the arrow keys or W A S D to walk. Tab to the bed and seed buttons to plant, water, or harvest.</p>'+
        '<p><b>While you’re away</b><br>Planted crops grow and incubated eggs warm up until they’re ready to collect.</p></div>');
    }
    if(kind==='recap'){
      if(!recap)return;
      const head=recap.ripe[0];
      const body=(head?'<div class="bb-tip"><b>'+esc(cropName(head))+' is ready in bed '+(head.plot+1)+'</b>'+
        '<p>'+saleLabel(head.unit)+' coins per crop '+mutationTag(head)+'</p></div>':'')+
        (recap.ripe.length>1?hint(recap.ripe.length+' beds have crops that ripened while you were away.'):'')+
        (recap.egg?hint(recap.eggs.map(e=>EGGS[e.type].name).join(', ')+' ready to hatch.')+btn('Open Pet Lodge','modalTab','pets'):'')+
        (recap.weather?hint('It’s '+recap.weather.name+' now. '+recap.weather.next+' is next.'):'');
      return newSheet('While You Were Away',body+btn('Back to the Garden','dismissRecap','','primary'));
    }
    if(kind==='breedingPick'||kind==='clubPick'){
      const shared=kind==='clubPick', week=fairWeek(clock());
      const entry=shared?clubProject(week).tracks.find(t=>t.id===id):BREEDING_CONTRACTS.find(t=>t.id===id);
      if(!entry)return;
      const produce=g.produce.filter(p=>!p.locked&&(shared?clubMatch(p,id):breedingMatch(p,id))).sort((a,b)=>a.unit-b.unit);
      return newSheet(shared?'Donate One Crop':entry.name,
        hint(shared?'Choose one crop to give to the club. You can pick which one.':entry.steps+' Reward: '+rewardText(entry))+(
        produce.length?produce.map(p=>row({art:artCrop(p),title:esc(cropName(p)),
          sub:esc(saleLabel(p.unit)+' coins · '+weightLabel(p.weight))+' '+mutationTag(p),
          actions:btn(shared?'Donate 1':'Turn In 1',shared?'clubDonate':'breedingContract',p.id,'primary',
            'data-task="'+keyOf(id)+'" data-week="'+week+'"')})).join(''):empty('You have no crops for this order in your Basket.')));
    }
    if(kind==='weather'){
      const now=clock(), current=weather(now);
      return newSheet('Weather Guide','<div class="bb-breed-preview"><b>'+esc(current.icon+' '+current.name)+'</b>'+
        timer(current.end,'Changing')+'</div>'+
        '<div class="bb-forecast">'+current.upcoming.map((event,index)=>'<div><small>'+ (index===0?'Next':'After that')+
          '</small><b>'+esc(event.icon+' '+event.name)+'</b>'+timer(event.starts,'Starting')+'</div>').join('')+'</div>'+
        hint('Play during a weather event for one extra roll per planted crop, even if it is ready to pick. Different mutations can stack. Crops also get a weather roll while they grow offline.')+
        WEATHER.map(w=>row({art:token(w.icon,MUTATIONS[w.mutation]?.color),title:esc(w.name),
          sub:esc(w.note)+' '+(w.mutation?tags(MUTATIONS[w.mutation].name,'mutation')+' '+Math.round(w.online*100)+'% while playing':'' )})).join('')+
        hint('Open the Garden tab, choose a ripe bed, and tap Leave for the Storm. The next bulk pick skips that bed. You can pick it by hand anytime. The listed odds are before pet bonuses.'));
    }
    if(kind==='milestones'){
      return newSheet('Garden Goals',MILESTONES.map(task=>{
        const progress=Math.min(milestoneProgress(g,task),task.target);
        return row({art:token('✦'),title:esc(task.name),sub:esc(task.goal)+' · '+progress+' / '+task.target+' · '+saleLabel(task.coins)+' coins',
          actions:g.milestones[task.id]?tags('Claimed'):btn('Claim','milestone',task.id,'primary',progress<task.target?'disabled':'')});
      }).join(''));
    }
    if(kind==='petsGuide'){
      const owned=new Set(g.pets.map(p=>p.species));
      const shinies=new Set(g.pets.filter(isShiny).map(p=>p.species));
      return newSheet('Pet Collection · '+owned.size+' / '+Object.keys(PETS).length,
        hint(shinies.size+' shiny species collected · '+(SHINY_CHANCE*100)+'% chance for every hatch')+
        '<div class="bb-pet-gallery">'+Object.entries(PETS).map(([id,p])=>
          btn(spriteArt(PET_SPRITES[id],petTint({species:id},shinies.has(id)))+
            '<strong>'+esc(p.name)+'</strong><small>'+esc(p.rarity)+(shinies.has(id)?' · ✦ Shiny':owned.has(id)?' · Owned':'')+'</small>',
            'petSpecies',id,'bb-pet-gallery-card','data-rarity="'+p.rarity+'" style="--pet-accent:'+p.color+'"')).join('')+'</div>');
    }
    if(kind==='petSpecies'){
      const spec=PETS[id];
      if(!spec)return;
      const owned=g.pets.filter(p=>p.species===id);
      const eggs=Object.entries(EGGS).filter(([,egg])=>egg.species.includes(id));
      const portrait={species:id};
      const detail=newSheet(spec.name,petShowpiece(portrait)+
        '<div class="bb-small-actions">'+tags(spec.rarity,'mutation')+(owned.length?tags(owned.length+' owned'):'')+'</div>'+
        hint(spec.perk)+section('Eggs',eggs.map(([key,egg])=>row({art:token(egg.icon,egg.color),title:esc(egg.name),
          actions:btn('View odds','eggOdds',key,'quiet')})).join(''))+
        (owned.length?section('Your Pets',owned.map(p=>row({art:artPet(p),title:esc(petTitle(p)),sub:shinyTag(p),
          actions:btn('Manage','pet',p.id,'quiet')})).join('')):''));
      petPortrait(detail.querySelector('.bb-pet-portrait'),portrait);
      return detail;
    }
    if(kind==='eggOdds'){
      const egg=EGGS[id];
      if(!egg)return;
      return newSheet(egg.name+' Odds',hint('Any pet from this egg has a '+(SHINY_CHANCE*100)+'% chance to be shiny.')+
        egg.species.map((species,i)=>{
        const p=PETS[species];
        return row({art:artPet({species}),title:esc(p.name),sub:tags(p.rarity,'mutation')+' '+esc(p.perk),
          actions:tags(String(egg.odds[i])+'%')});
      }).join(''));
    }
    if(kind==='listing'){
      const selected=id?.kind&&id?.item?id:{};
      const choices=[...g.seeds.filter(s=>!s.locked).map(s=>({key:'seed:'+s.id,type:'seed',item:s})),
        ...g.pets.map(p=>({key:'pet:'+p.id,type:'pet',item:p}))];
      return newSheet('List in Player Shop',choices.length?'<form class="bb-form" data-form="listItem"><label>Seed or pet<select name="asset" required>'+
        '<option value="">Choose what to sell</option>'+choices.map(({key,type,item})=>
          '<option value="'+keyOf(key)+'" '+(type===selected.kind&&item.id===selected.item?'selected':'')+'>'+
          esc(type==='pet'?chipText(item)+' · '+PETS[item.species].rarity:
            cropName(item)+' seed · Gen '+item.generation+(mutationKeys(item).length?' · '+mutationKeys(item).map(m=>MUTATIONS[m].name).join(', '):''))+
          '</option>').join('')+'</select></label><label>Price in coins<input name="price" type="number" inputmode="numeric" min="10" max="1000000000" required></label>'+
        hint('Your item stays in the shop until it sells or you cancel. You receive 90% of the sale.')+
        '<button class="bb-button primary" type="submit">List Item</button></form>':empty('You need a seed or pet to list.'));
    }
    if(kind==='marketInspect'){
      const listing=listings?.find(row=>row.id===id);
      if(!listing)return;
      const own=listing.seller===service.uid,item=listing.asset,pet=listing.kind==='pet';
      const price=saleLabel(listing.price)+' coins';
      return newSheet(pet?chipText(item):cropName(item)+' seed',
        row({art:pet?artPet(item):artCrop(item),
          title:esc(price),sub:esc(own?'Your listing':listing.name)})+
        (pet?shinyTag(item)+hint(PETS[item.species].rarity+' · '+PETS[item.species].perk):mutationTag(item)+seedMetrics(item))+
        (own?listing.status==='open'?btn('Cancel and Return Item','marketReturn',id,'primary'):
          btn('Collect '+saleLabel(marketPayout(listing.price))+' coins','marketClaim',id,'primary'):
          btn('Buy for '+price,'marketBuy',id,'primary',g.coins<listing.price?'disabled':'')));
    }
    if(kind==='seeds'){
      const groups=playerSeedGroups(g);
      const filter=groups.length?'<div class="bb-tin-tools bb-form"><label>Find a crop<select name="seedCropFilter">'+
        '<option value="">All crops</option>'+groups.slice().sort((a,b)=>CROPS[a.crop].name.localeCompare(CROPS[b.crop].name)).map(group=>
          '<option value="'+esc(group.crop)+'" '+(group.crop===id?'selected':'')+'>'+esc(CROPS[group.crop].name)+'</option>').join('')+'</select></label>'+
        '<label class="bb-tin-star-filter"><input type="checkbox" name="seedStarFilter"> Starred only</label></div>':'';
      const tools='<div class="bb-small-actions">'+(groups.length?btn('Sell or store seeds','seedBuyback','','primary'):'')+
        btn('Storage','openStorage','seed','quiet')+'</div>';
      const compare=groups.length?'<div class="bb-small-actions bb-tin-compare-bar">'+
        btn('Compare 0/2','openSeedCompare','','','disabled')+btn('Clear picks','clearSeedCompare','','quiet','disabled')+'</div>':'';
      const tin=newSheet('Seed Tin · '+g.seeds.length,filter+compare+tools+(groups.length?
        '<div data-no-seed-matches hidden>'+empty('No seeds match this filter.')+'</div>'+groups.map(group=>{
        const open=(id??g.seeds.find(seed=>seed.id===seedId)?.crop)===group.crop||groups.length===1;
        const crop=CROPS[group.crop];
        const entries=handActive(g,'sorter',clock())?group.seeds:
          group.seeds.slice().sort((a,b)=>b.generation-a.generation||Number(!!b.mutation)-Number(!!a.mutation));
        return '<details class="bb-seed-group" data-seed-crop="'+esc(group.crop)+'" data-history-key="'+esc(group.crop)+'" '+(open?'open':'')+'><summary>'+artCrop(group)+
          '<span><b>'+esc(crop.name)+'</b><small data-seed-shown="'+esc(groupCount(group))+'">'+esc(groupCount(group))+'</small></span></summary>'+
          entries.map((seed,i)=>{
            const stat=previewSeed(seed,g);
            return '<div data-tin-seed data-starred="'+Boolean(seed.starred)+'">'+row({art:artCrop(seed),title:esc(seed.label||('Seed '+(i+1))),sub:
              'Gen '+seed.generation+' · '+duration(stat.growth)+' · '+weightLabel(stat.lowWeight)+'–'+weightLabel(stat.highWeight)+' '+mutationTag(seed)+' '+lockTag(seed)+' '+starTag(seed),
              actions:'<div class="bb-small-actions bb-tin-row-actions">'+starButton(seed)+
                btn('Compare','queueSeedCompare',seed.id,'quiet','aria-label="Compare seed" aria-pressed="false"')+
                btn('Traits','seedTraits',seed.id)+(seed.locked?'':btn(seed.id===seedId?'Selected':'Use','seed',seed.id,seed.id===seedId?'is-selected':''))+'</div>'})+'</div>';
          }).join('')+'</details>';
      }).join(''):empty('Buy more seeds from the Seed Shed or retrieve them from Storage.')));
      updateSeedTin(tin);
      return tin;
    }
    if(kind==='seedTraits'||kind==='storedSeed'){
      const stored=kind==='storedSeed', p=stockItems(g,'seed',stored).find(s=>s.id===id);
      if(!p)return;
      return newSheet(cropName(p),row({art:artCrop(p),title:esc(CROPS[p.crop].name),sub:'Gen '+p.generation+' '+mutationTag(p)+' '+lockTag(p)+' '+starTag(p)})+
        seedMetrics(p)+genes(p)+hint(p.parents.length?'Bred from '+p.parents.length+' parent harvest'+(p.parents.length===1?'':'s')+'.':'First-generation seed.')+
        (p.locked?hint('Unlock this seed before planting, selling, or trading it.'):'')+
        '<div class="bb-small-actions">'+stockActions(p,'seed',stored)+(!stored&&!p.locked?btn('Use this seed','seed',p.id,'primary')+
        (service.mode==='cloud'?btn('List for Sale','listSeed',p.id):'')+btn('Sell back · '+saleLabel(seedBuyback(p))+' coins','seedBuyback',p.id,'quiet'):'')+'</div>');
    }
    if(kind==='seedResult'){
      const batch=id.flatMap((seed,i)=>{
        const item=g.seeds.find(x=>x.id===seed);
        return item?[{item,number:i+1}]:[];
      });
      if(!batch.length)return;
      return newSheet(batch.length+' '+(batch.length===1?'new seed':'new seeds'),
        '<div class="bb-tip"><b>Seeds went into your Seed Tin</b><p>Keep your favorites and sell any seed you don’t want.</p></div>'+batch.map(({item:seed,number})=>
        '<section class="bb-new-seed">'+row({art:artCrop(seed),title:esc(cropName(seed)),sub:'Seed '+number+' · Gen '+seed.generation+' '+mutationTag(seed)+' '+lockTag(seed),
          actions:seed.locked?'':btn('Use Seed','seed',seed.id,'primary')})+genes(seed)+seedMetrics(seed)+
          (seed.locked?'':btn('Sell seed · '+saleLabel(seedBuyback(seed))+' coins','quickSeedSell',seed.id,'quiet'))+'</section>').join(''));
    }
    if(kind==='buy'){
      const o=market(g,clock()).find(p=>p.id===id);
      if(!o)return;
      const options=[1,2,5].filter(n=>o.left===null||n<=o.left);
      return newSheet(o.name,row({art:artCrop({crop:o.id}),title:'Seed packet',sub:duration(o.time*1000)+' to grow'})+
        '<div class="bb-small-actions">'+options.map(n=>btn(n+' · '+saleLabel(o.price*n)+' coins','confirmBuy',id,n===1?'primary':'',
          'data-qty="'+n+'" '+(g.coins<o.price*n?'disabled':''))).join('')+'</div>');
    }
    if(['produce','displayProduce','storedCrop'].includes(kind)){
      const stored=kind==='storedCrop', displayed=kind==='displayProduce';
      const p=(displayed?g.display:stockItems(g,'crop',stored)).find(c=>c.id===id);
      if(!p)return;
      return newSheet(cropName(p),row({art:artCrop(p),title:esc(weightLabel(p.weight))+' · '+p.count+' picked',
        sub:saleLabel(p.value)+' coins · Gen '+p.generation+' '+mutationTag(p)+' '+reserve(p)+' '+lockTag(p)})+cropStock(p.crop,now)+genes(p)+
        (p.locked?hint('Unlock this harvest before selling, splicing, or filling orders with it.'):'')+
        '<div class="bb-small-actions">'+(displayed?btn('Move to basket','undisplay',id):
          stockActions(p,'crop',stored)+(!p.locked?btn('Sell · '+saleLabel(p.value),stored?'storedCropSell':'sell',id,'primary'):'')+
          (!stored?btn('Display','display',id)+btn('Showcase','showcasePick',id)+(!p.locked?btn('Make a Seed','breed',id):''):''))+'</div>');
    }
    if(kind==='breed'){
      const p=g.produce.find(c=>c.id===id);
      if(!p||p.locked)return;
      const pairs=level(g)>=2?g.produce.filter(c=>!c.locked&&compatible(p,c)):[];
      const traits=['size','yield','color','vigor'];
      const parent=(crop,name)=>'<div class="bb-parent-card"><small>'+name+'</small><b>'+esc(cropName(crop))+'</b><span>Generation '+crop.generation+
        '</span>'+genes({genes:Object.fromEntries(traits.map(key=>[key,crop.genes[key]]))})+
        '<div class="bb-small-actions">'+(mutationTag(crop)||tags('No mutations'))+' '+reserve(crop)+'</div></div>';
      const bench=newSheet('Make Seeds','<form class="bb-form" data-form="breed" data-item="'+keyOf(p.id)+'">'+
        (pairs.length?'<label>Second parent<select name="partner"><option value="">Use only the first parent</option>'+
          pairs.map((c,i)=>'<option value="'+keyOf(c.id)+'">'+esc((i+1)+'. '+cropName(c)+' · Gen '+c.generation)+'</option>').join('')+'</select></label>':'')+
        '<div class="bb-parent-compare" data-parent-compare>'+parent(p,'First parent')+'</div>'+
        (pairs.length?'<details class="bb-seed-group" data-history-key="parent-candidates"><summary>See all '+pairs.length+' compatible parent'+(pairs.length===1?'':'s')+'</summary>'+
          pairs.map((c,i)=>row({art:artCrop(c),title:esc((i+1)+'. '+cropName(c)),sub:'Gen '+c.generation+' · '+
            traits.map(key=>key[0].toUpperCase()+key.slice(1)+' '+c.genes[key]).join(' · ')+' '+mutationTag(c)+' '+reserve(c),
            actions:btn('Choose','breedPartner',c.id,'quiet')})).join('')+'</details>':
          hint(level(g)<2?'Crossbreeding opens at Garden Level 2.':'Pick an unlocked crop from the same family, grown from a different seed, to cross them.'))+
        '<label>Line name (optional)'+field('label',p.label?esc(p.label):'Copper Creek')+'</label>'+
        '<div class="bb-breed-preview" aria-live="polite"></div><button class="bb-button primary" type="submit">Make Seeds</button></form>');
      const form=bench.querySelector('form[data-form="breed"]');
      const update=()=>{
        const partner=pairs.find(c=>c.id===form.elements.partner?.value);
        form.querySelector('[data-parent-compare]').innerHTML=parent(p,'First parent')+(partner?parent(partner,'Second parent'):'');
        form.querySelector('[type="submit"]').textContent=partner?'Cross and Make Seeds':'Make Seeds';
        const {mutations,chance}=seedInheritance(p,partner,g);
        const mutationNote=mutations.length?'<p class="bb-inherited">'+Math.round(chance*100)+'% chance per seed for each of these traits: '+
          mutations.map(m=>esc(MUTATIONS[m].name)).join(', ')+'</p>':'';
        const bonus=Math.round(seedBonusChance(g)*100);
        const bonusNote=hint(bonus+'% chance to get an extra seed per crop.'+(bonus>25?' Your following pet boosts the chance.':''));
        form.querySelector('.bb-breed-preview').innerHTML=bonusNote+mutationNote+(partner?
          '<b>Use 2 picked crops and '+saleLabel(crossCost(p,partner))+' coins to make 4–6 seeds</b>'+
          (p.crop===partner.crop?hint('Both seeds will be '+CROPS[p.crop].name+'.'):
            hint('Each seed can be either '+CROPS[p.crop].name+' or '+CROPS[partner.crop].name+'.')):
          '<b>Use 1 picked crop to make 2–3 seeds</b>'+hint('Any other picked crops stay in your Basket.'));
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
      const banner=hatched?'<div class="bb-hatch '+(isShiny(p)?'bb-shiny-hatch':'')+'" style="--coat:'+PET_COATS[p.coat]+'"><span aria-hidden="true">✦</span>'+
        '<div class="bb-egg-crack">🥚</div><canvas class="bb-hatch-pet" width="192" height="154" aria-label="'+
        esc(petTitle(p))+'"></canvas><span aria-hidden="true">✧</span></div>':
        petShowpiece(p);
      const reveal=newSheet(hatched?(isShiny(p)?'A shiny pet hatched!':'Look who hatched!'):petTitle(p),banner+
        row({art:artPet(p),title:esc(chipText(p)),sub:esc(getPetLook(p))+' '+tags(species.rarity,'mutation')+' '+shinyTag(p)+' '+tags(petState)})+
        hint(species.perk+' This perk applies when the pet follows you.')+
        (!roaming&&full?hint('The garden is full. Move a pet to storage to make room.'):'')+
        '<form class="bb-form" data-form="petName" data-item="'+keyOf(id)+'"><label>Nickname<input name="name" maxlength="20" value="'+esc(p.name)+'" placeholder="'+esc(species.name)+'"></label>'+
        '<div class="bb-small-actions"><button type="submit" class="bb-button primary">Save name</button>'+
        btn(following?'Let roam':'Follow me','equip',id,'',!roaming&&full?'disabled':'')+
        btn(roaming?'Move to storage':'Let out',roaming?'storePet':'letPetOut',id,'',!roaming&&full?'disabled':'')+
        (service.mode==='cloud'?btn('List for Sale','listPet',id):'')+btn('Release…','releaseAsk',id,'quiet')+'</div></form>');
      petPortrait(reveal.querySelector(hatched?'.bb-hatch-pet':'.bb-pet-portrait'),p);
      return reveal;
    }
    if(kind==='decor'){
      const current=g.decor[decorSlot];
      return newSheet('Decorate spot '+(decorSlot+1),Object.entries(DECOR).filter(([,d])=>d.price).map(([key,d])=>row({art:token(d.icon),title:esc(d.name),
        sub:key===current?'Placed here':saleLabel(d.price)+' coins',actions:key===current?tags('Placed'):btn('Place','placeDecor',key)})).join('')+
        (current?btn('Remove decoration','placeDecor','clear','quiet'):''));
    }
    if(kind==='send'){
      const friend=people?.find(p=>p.uid===id);
      if(!friend)return;
      const available=g.seeds.filter(p=>!p.locked);
      return newSheet('Send to '+friend.name,available.length?'<form class="bb-form" data-form="send" data-item="'+keyOf(id)+'">'+
        '<label>Your seed'+listOptions(available,'seed',p=>cropName(p)+' · Gen '+p.generation+(p.mutation?' · '+MUTATIONS[p.mutation].name:''))+'</label>'+
        '<label>Ask for a seed in return<select name="want"><option value="">Send as a gift</option>'+Object.entries(CROPS).map(([k,c])=>
          '<option value="'+k+'">'+esc(c.name)+'</option>').join('')+'</select></label>'+
        '<button class="bb-button primary" type="submit">Send seed</button></form>':empty('No unlocked seeds in your Seed Tin.'));
    }
    if(kind==='delivery'){
      const e=mail?.find(x=>x.id===id);
      if(!e)return;
      const outgoing=e.from===service.uid,received=e.status==='accepted'?e.payment:e.seed;
      const matching=g.seeds.filter(p=>!p.locked&&p.crop===e.want);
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
      return newSheet(c.name,[...g.produce,...g.display,...Object.values(specimens(g))].filter(p=>canFair(p,c.kind)).sort((a,b)=>b[c.field]-a[c.field]).map(p=>row({
        art:artCrop(p),title:esc(cropName(p)),sub:esc(c.field==='weight'?weightLabel(p.weight):saleLabel(p.value)+' coins')+' '+mutationTag(p),
        actions:btn('Submit','enterFair',p.id,'','data-contest="'+n+'"')})).join('')||empty('Harvest an eligible crop first.'));
    }
  }
  function formSubmit(e) {
    const form=e.target.closest('form[data-form]');
    if(!form)return;
    e.preventDefault();
    const f=new FormData(form),id=form.dataset.item;
    if(form.dataset.form==='gridOpen')return show('gridTile',Number(f.get('site')));
    if(form.dataset.form==='placeBed'){
      const plot=Number(id),site=Number(f.get('site'));
      return run(()=>service.mutate('placeBed',{plot,site}),'placeBed',plot);
    }
    if(form.dataset.form==='layoutMove'){
      const plot=Number(f.get('plot')), site=Number(f.get('site'));
      return run(()=>service.mutate('moveBed',{plot,site,from:bedSite(garden,plot)}),'moveBed',plot);
    }
    if(form.dataset.form==='lineName'){
      return run(()=>service.mutate('foundLine',{animal:id,name:String(f.get('line')||'')}),'foundLine');
    }
    if(form.dataset.form==='herdSale'){
      return run(()=>service.mutate('sellAnimals',{animals:f.getAll('animal')}),'sellAnimals');
    }
    if(form.dataset.form==='seedBuyback'){
      const seeds=f.getAll('seed');
      if(e.submitter?.hasAttribute('data-stock-store'))return run(()=>service.mutate('moveStock',{kind:'seed',stored:false,items:seeds}),'moveStock');
      return run(()=>service.mutate('sellSeeds',{seeds}),'sellSeeds');
    }
    if(form.dataset.form==='cropBulk'){
      const detail={kind:'crop',items:f.getAll('crop'),stored:form.dataset.stored==='true'};
      const type=e.submitter?.hasAttribute('data-stock-store')?'moveStock':'sellCrops';
      return run(()=>service.mutate(type,detail),type);
    }
    if(form.dataset.form==='stalkTrade'){
      const order={stock:id,side:form.dataset.side,tick:Number(form.dataset.tick),shares:form.elements.shares.valueAsNumber};
      return run(()=>service.mutate('stalkTrade',order),'stalkTrade');
    }
    if(form.dataset.form==='breed'){
      const b=String(f.get('partner')||'');
      const type=b?'cross':'saveSeed';
      run(()=>service.mutate(type,{a:id,b,label:String(f.get('label')||'')}),type);
    } else if(form.dataset.form==='farmBreed'){
      return run(()=>service.mutate('breedAnimal',{animal:id,father:String(f.get('father'))}),'breedAnimal');
    } else if(form.dataset.form==='farmName'){
      return run(()=>service.mutate('nameAnimal',{animal:id,name:String(f.get('name')||'')}),'nameAnimal');
    } else if(form.dataset.form==='listItem'){
      const raw=String(f.get('asset')), split=raw.indexOf(':');
      if(split<0)return;
      return run(()=>service.listItem(raw.slice(0,split),raw.slice(split+1),Number(f.get('price'))),'marketList');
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
    if(event==='modalTab')return openNav(id,true,null,true);
    if(event==='paneBack')return paneBack();
    if(event==='queueSeedCompare'){
      if(compareSeeds.includes(id))compareSeeds=compareSeeds.filter(seed=>seed!==id);
      else if(compareSeeds.length<2)compareSeeds.push(id);
      return updateSeedTin(sheet);
    }
    if(event==='clearSeedCompare'){compareSeeds=[];return updateSeedTin(sheet);}
    if(event==='openSeedCompare')return show('compareSeeds',compareSeeds.slice());
    if(event==='starSeed')return run(()=>service.mutate('starSeed',{seed:id,starred:b.dataset.starred==='true'}),'starSeed');
    if(event==='quickSeedSell')return run(()=>service.mutate('sellSeeds',{seeds:[id]}),'quickSeedSell');
    if(event==='openStorage'){
      openNav('storage',true,b,Boolean(sheet?.open));
      storageKind=id==='crop'?'crop':'seed';render();return;
    }
    if(event==='storageKind'){
      if(storageKind!==id){rememberPane();storageKind=id;render();pane.scrollTop=0;}return;
    }
    if(event==='inventoryMove'||event==='inventoryLock'||event==='storedCropSell'){
      const type=event==='inventoryMove'?'moveStock':event==='inventoryLock'?'lockStock':'sellCrops';
      const detail={kind:b.dataset.kind,stored:b.dataset.stored==='true'||event==='storedCropSell',
        items:[id],item:id,locked:b.dataset.locked==='true'};
      return run(()=>service.mutate(type,detail),type);
    }
    if(event==='cropSelect'){
      const form=b.closest('form');
      for(const input of form.querySelectorAll('[name="crop"]:enabled'))input.checked=id==='all'||id==='mutated'&&input.dataset.mutated==='true';
      return updateCropSale(form);
    }
    if(event==='breedPartner'){
      const form=b.closest('form');
      form.elements.partner.value=id;
      form.elements.partner.dispatchEvent(new Event('change',{bubbles:true}));
      form.querySelector('[data-parent-compare]').scrollIntoView({block:'nearest'});return;
    }
    if(event==='layoutMap'){
      layoutMode='grid';editorSource=null;toolsOpen=false;render();return;
    }
    if(event==='stopLayout'){layoutMode='';editorSource=null;render();return;}
    if(event==='cancelGridMove'){editorSource=null;render();return;}
    if(event==='pickFeature'){
      editorSource={kind:b.dataset.kind,site:Number(b.dataset.site),piece:b.dataset.piece};
      if(sheet?.open)sheet.close();
      layoutMode='grid';toolsOpen=false;render();return;
    }
    if(event==='startBedPlacement')return startBedPlacement(Number(id));
    if(event==='gridTile'||event==='incubatorPick'||event==='bedSquare')return show(event,Number(id));
    if(event==='incubatorAsk'){
      const count=incubatorCount(garden), price=INCUBATOR_PRICES[count];
      if(price===undefined)return;
      return newSheet('Buy incubator '+(count+1)+'?',hint('Warm a separate egg while your other incubators are running.')+
        btn('Buy · '+saleLabel(price)+' coins','buyIncubator',count,'primary',garden.coins<price?'disabled':''));
    }
    if(event==='pathSite'||event==='showcaseSite')return show(event,Number(id));
    if(event==='showcasePick'){
      const p=garden.produce.find(item=>item.id===id);
      if(!p)return;
      return newSheet('Choose a showcase bed',EXHIBITS.map(spot=>btn('Bed '+(spot.i+1)+(specimens(garden)[spot.i]?' · Occupied':''),
        'showCrop',id,'','data-site="'+spot.i+'" '+(specimens(garden)[spot.i]?'disabled':''))).join(''));
    }
    if(event==='seedBuyback')return show('seedBuyback',id);
    if(event==='stalkOrder')return stalkOrderSheet(id,b.dataset.side);
    if(event==='stalkMax'||event==='stalkRefresh'){
      const form=b.closest('form'), {item,side,tick}=form.dataset, amount=form.elements.shares;
      if(event==='stalkRefresh')return stalkOrderSheet(item,side,amount.valueAsNumber||1);
      const price=stalkPrice(item,Number(tick));
      amount.value=side==='buy'?Math.floor(garden.coins/(price*(1+STALK_FEE/100))):stalkHolding(garden,item).shares;
      updateStalkQuote(form);amount.focus();return;
    }
    if(event==='crewDosePicker')return show(event,Number(id));
    if(event==='seasonRefresh')return loadSeason();
    if(event==='millRefresh')return loadMill();
    if(event==='seasonPick'||event==='lineName')return show(event,id);
    if(event==='seasonEnter')return run(()=>service.mutate('fairSubmit',{kind:b.dataset.kind,item:id,round:Number(b.dataset.round)}),'fairSubmit');
    if(event==='seasonClaim')return run(()=>service.claimFair(Number(id)),'fairClaim');
    if(event==='millAsk'){
      const amount=Number(b.dataset.amount), item=MILL_TRACKS[id];
      const choices=id==='crops'?garden.produce.filter(p=>!p.locked&&mutationKeys(p).length).map(p=>row({
        art:artCrop(p),title:esc(cropName(p)),sub:mutationTag(p),
        actions:btn('Donate one','millGive',p.id,'primary','data-track="crops" data-amount="1"')
      })).join(''):hint('Contribute '+saleLabel(amount)+' toward '+item.title.toLowerCase()+'.'+
        (id==='fleece'||id==='fish'?' The least valuable pieces go first.':''))+
        btn('Donate '+saleLabel(amount),'millGive','','primary','data-track="'+id+'" data-amount="'+amount+'"');
      return newSheet('Contribute to Creek Mill',choices||empty('There are no eligible crops in your Basket.'));
    }
    if(event==='millGive')return run(()=>service.donateMill(b.dataset.track,Number(b.dataset.amount),id),'millDonate');
    if(event==='seedSaleSelect'){
      const form=b.closest('form'),scope=id==='crop'?b.closest('[data-sale-group]'):form;
      const inputs=[...scope.querySelectorAll('input[name="seed"]:enabled')];
      const cropSelect=id==='crop'&&inputs.some(seed=>!seed.checked);
      for(const seed of inputs){
        seed.checked=cropSelect||(id==='spares'&&seed.dataset.spare==='true')||(id==='common'&&seed.dataset.common==='true');
      }
      return updateSeedSale(form);
    }
    if(event==='music'){
      music.toggle();render();return;
    }
    if(event==='sound'){
      const enabled=!soundEnabled();
      const change=store.changeProfile({sound:enabled});
      audio.mute(!enabled);
      if(enabled)audio.play('buy');
      render();
      change.catch(error=>toast(error.message));
      return;
    }
    if(event==='plantSeed')return grow('plant',Number(b.dataset.bed),{seed:id,expectedPlant:null});
    if(event==='plotHarvest'||event==='plotWater')return grow(event==='plotHarvest'?'harvest':'water',Number(id),{expectedPlant:b.dataset.plant});
    if(event==='plotLock'){
      const plot=Number(id);
      return run(()=>service.mutate('holdCrop',{plot,expectedPlant:b.dataset.plant,hold:b.dataset.enable==='true'}),'plotLock',plot);
    }
    if(event==='fertilizer'){
      const p=garden.slots[Number(id)];
      if(!p)return;
      return newSheet('Choose fertilizer',hint('One dose lasts through this harvest. It boosts natural and weather mutation rolls. You can apply it while the plant is growing.')+
        Object.entries(FERTILIZERS).map(([key,spec])=>row({art:token(spec.icon),title:spec.name,
          sub:'+'+Math.round((spec.mult-1)*100)+'% mutation chance',
          actions:btn(saleLabel(spec.price)+' coins','fertilize',id,'primary','data-fertilizer="'+key+'" data-plant="'+esc(cropKey(p))+'" '+(garden.coins<spec.price?'disabled':''))})).join(''),{dismissOutside:true});
    }
    if(event==='farmNav'){map.focusPlace(id);openNav(id,true,b);if(id==='barnyard'){animalSpecies=null;render();}return;}
    if(event==='animalSpecies'){rememberPane();animalSpecies=id??null;render();pane.scrollTop=0;return;}
    if(event==='herdOpen'){
      openNav('herd',true,b);
      herdPicked.clear();herdSpecies=id??'';herdSex='';render();return;
    }
    if(event==='herdBack'){openNav('barnyard',true);animalSpecies=null;render();return;}
    if(event==='herdReview')return reviewHerdSale();
    if(event==='fishSpecies'){fishSpecies=id;return loadFishBoard().then(()=>{if(alive&&tab==='fishRecords'&&service.mode!=='cloud')render();});}
    if(event==='reloadFishBoard')return loadFishBoard();
    if(event==='animalCare'||event==='castFish'||event==='petSpecies')return show(event,id);
    if(event==='animalPenBuy'){
      const h=homestead(garden),spec=LIVESTOCK[id],price=animalPrice(h,id);
      if(penOccupancy(h,id)>=penCapacity(h,id))return;
      return newSheet('Buy a '+spec.name.toLowerCase(),
        hint(farmUI.coins(price)+' each. The price rises after each purchase.')+
        '<div class="bb-small-actions">'+['female','male'].map(sex=>btn('Buy '+spec[sex]+' · '+saleLabel(price),
          'buyAnimal',id,'primary','data-sex="'+sex+'" '+(garden.coins<price?'disabled':''))).join('')+'</div>');
    }
    if(event==='penAsk')return newSheet('Expand the '+LIVESTOCK[id].name.toLowerCase()+' pen?',
      hint('Add two spaces, for '+(penCapacity(homestead(garden),id)+2)+' total.')+
      btn('Expand · '+farmUI.coins(penPrice(homestead(garden),id)),'expandPen',id,'primary'));
    if(event==='animalBuybackAsk'){
      const sale=recentSales(homestead(garden)).find(({animal})=>animal.id===id);
      if(!sale)return;
      return newSheet('Buy back '+animalTitle(sale.animal,clock())+'?',
        btn('Buy back · '+farmUI.coins(sale.price),'buyBackAnimal',id,'primary'));
    }
    if(event==='animalSaleAsk'){
      const a=homestead(garden).animals.find(x=>x.id===id);
      const now=clock();
      if(a&&!animalSaleBlock(a))return newSheet('Sell '+animalTitle(a,now)+'?',btn('Sell · '+farmUI.coins(animalWorth(a,now)),'sellAnimal',id,'primary'));
      return;
    }
    if(event==='stockSaleAsk'){
      const [species,grade]=id.split(':'), n=homestead(garden).stock[id], price=productWorth(species,Number(grade));
      return newSheet('Sell '+LIVESTOCK[species].product.toLowerCase()+'?',
        '<div class="bb-small-actions">'+btn('Sell one · '+farmUI.coins(price),'sellStock',id,'primary')+
        (n>1?btn('Sell all '+n+' · '+farmUI.coins(n*price),'sellStock',id,'','data-all="true"'):'')+'</div>');
    }
    if(event==='creelAsk'||event==='fishSaleAsk'){
      const fish=homestead(garden).fish.filter(f=>event==='creelAsk'||f.id===id);
      if(!fish.length)return;
      const value=fish.reduce((total,f)=>total+f.value,0);
      return newSheet(event==='creelAsk'?'Sell the whole creel?':'Sell this special fish?',
        hint('Your catch records stay on the board after you sell.')+
        btn('Sell · '+farmUI.coins(value),event==='creelAsk'?'sellCreel':'sellFish',id??'','primary'));
    }
    if(event==='closeTools')return closeTools();
    if(event==='dismissRecap'){recap=null;if(sheet?.open)sheet.close();render();return;}
    if(event==='reloadClub')return loadClub();
    if(event==='clubDonate')return run(()=>service.contribute(b.dataset.task,id,Number(b.dataset.week)),'clubDonate');
    if(event==='claimClub')return run(()=>service.claimClub(Number(id)),'clubPrize');
    if(event==='breedingContract')return run(()=>service.mutate('breedingContract',{task:b.dataset.task,crop:id}),'breedingContract');
    if(event==='zoom'){
      if(id==='reset')map.reset();else map.zoomBy(id==='in'?1.16:1/1.16);
      return;
    }
    if(event==='sheet')return show(id);
    if(event==='bed')return selectPlot(Number(id));
    if(event==='seedGroup')return show('seeds',id);
    if(event==='listSeed'||event==='listPet')return show('listing',{kind:event==='listSeed'?'seed':'pet',item:id});
    if(event==='marketFilter'){marketFilter=id;render();return;}
    if(event==='refreshListings')return loadListings();
    if(event==='reloadBoard')return loadBoard();
    if(event==='cropBoard'){boardCrop=id;openNav('boards',true,b);return;}
    if(event==='friendAdd')return friendAction(()=>service.requestFriend(id));
    if(event==='friendAccept'||event==='friendDecline')return friendAction(()=>service.answerFriend(id,event==='friendAccept'));
    if(['marketBuy','marketReturn','marketClaim'].includes(event))return run(()=>service.settleListing(id,event),event);
    if(event==='seed'){
      seedId=id;if(sheet?.open)sheet.close();
      if(phone.matches){toolsOpen=false;tab='garden';}
      refresh();return;
    }
    if(event==='shelf'){if(shelf!==id){rememberPane();shelf=id;render();}return;}
    if(event==='decorate'){decorating=!decorating;if(phone.matches&&decorating)toolsOpen=false;render();return;}
    if(event==='decorSpot'){decorSlot=Number(id);show('decor');return;}
    if(event==='leaveVisit'){leaveVisit();openNav('friends');return;}
    if(event==='reconnect')return go('garden');
    if(event==='visit')return visit(id);
    if(event==='reloadFriends'){friendError='';people=null;mail=null;render();loadFriends();return;}
    if(event==='clear')return newSheet('Clear this bed?',hint('Young seeds go back into the tin when there’s space.')+
      btn('Clear bed','confirmClear',id,'primary','data-plant="'+esc(b.dataset.plant??'')+'"'),{dismissOutside:true});
    if(event==='releaseAsk')return newSheet('Release this pet?',hint('This companion will leave your lodge.')+
      btn('Release pet','releasePet',id,'primary'));
    if(['seedTraits','storedSeed','buy','produce','displayProduce','storedCrop','cropBulk','breed','pet','send','delivery','fairEntry','eggOdds','marketInspect','breedingPick','clubPick'].includes(event))return show(event,id);
    if(event==='claim'||event==='accept'||event==='decline')return run(()=>service.resolve(id,event));
    const actions={
      gridPlace:['gridPlace',{site:Number(id),piece:b.dataset.piece}],
      storeFeature:['gridStore',{from:{kind:b.dataset.kind,site:Number(b.dataset.site)},piece:b.dataset.piece}],
      buyIncubator:['buyIncubator',{count:Number(id)}],winterClaim:['winterClaim',{task:id,day:Number(b.dataset.day)}],
      winterBuy:['winterBuy',{item:id}],
      showCrop:['showCrop',{crop:id,site:Number(b.dataset.site)}],unshowCrop:['unshowCrop',{site:Number(id)}],
      gardenPath:['gardenPath',{site:Number(id),style:b.dataset.style||null}],
      buyRod:['buyRod',{gear:id}],useRod:['useRod',{gear:id}],buyBait:['buyBait',{gear:id}],useBait:['useBait',{gear:id}],
      fairDisplay:['fairDisplay',{award:id}],displayLine:['displayLine',{line:id}],
      hireHand:['hireHand',{hand:id}],toggleHand:['toggleHand',{hand:id,enabled:b.dataset.enable==='true'}],crewPen:['crewPen',{species:id,enabled:b.dataset.enable==='true'}],
      crewBed:['crewBed',{plot:Number(id),dose:b.dataset.dose||null}],
      collectBarn:['collectBarn'],quickBreed:['breedAnimal',{animal:id,father:b.dataset.father}],
      fertilize:['fertilize',{plot:Number(id),fertilizer:b.dataset.fertilizer,expectedPlant:b.dataset.plant}],
      buyAnimal:['buyAnimal',{species:id,sex:b.dataset.sex}],expandPen:['expandPen',{species:id}],
      birthAnimal:['birthAnimal',{animal:id}],sellAnimal:['sellAnimal',{animal:id}],
      pastureAnimal:['pastureAnimal',{animal:id}],returnAnimal:['returnAnimal',{animal:id}],
      buyBackAnimal:['buyBackAnimal',{animal:id}],
      keepAnimal:['keepAnimal',{animal:id,kept:b.dataset.enable==='true'}],
      collectAnimal:['collectAnimal',{animal:id}],collectPen:['collectAnimal',{animal:id,pen:true}],
      sellStock:['sellStock',{stock:id,all:b.dataset.all==='true'}],
      sellFish:['sellFish',{fish:id}],sellCreel:['sellCreel'],fillTown:['fillTown',{order:id}],
      confirmBuy:['buy',{crop:id,qty:Number(b.dataset.qty)}],confirmClear:['clear',{plot:Number(id),expectedPlant:b.dataset.plant}],
      placeDecor:['decorate',{slot:decorSlot,decor:id==='clear'?null:id}],fill:['order',{order:id}],
      enterFair:['fair',{contest:Number(b.dataset.contest),crop:id}],
      breedingLesson:['breedingLesson',{task:id}],holdCrop:['holdCrop',{plot:Number(id)}],milestone:['milestone',{task:id}],compost:['compost',{plot:Number(id)}],expand:['expand',{expectedPlot:Number(id)}],harvestReady:['harvestReady'],sellAll:['sellAll'],
      sell:['sell',{crop:id}],display:['display',{crop:id}],undisplay:['undisplay',{crop:id}],
      incubate:['incubate',{egg:id,slot:b.dataset.slot===undefined?undefined:Number(b.dataset.slot)}],buyEgg:['buyEgg',{egg:id}],hatch:['hatch',{slot:Number(id),expectedEgg:b.dataset.egg}],equip:['equip',{pet:id}],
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
  shell.addEventListener('submit',formSubmit);
  document.addEventListener('keydown',keyTools);
  phone.addEventListener('change',screenChanged);
  const onPaneChange=e=>{
    const {name,value,checked,id}=e.target;
    if(id==='bb-fair-history'){viewSeason=Number(value);loadSeason();return;}
    if(id==='bb-board-crop'){boardCrop=value;loadBoard();return;}
    if(tab!=='herd')return;
    if(name==='herdAnimal'){
      if(checked)herdPicked.add(value);else herdPicked.delete(value);
      return updateHerdSale();
    }
    if(name==='herdSort')herdSort=value;
    else if(name==='herdSpecies'||name==='herdSex'){
      if(name==='herdSpecies')herdSpecies=value;
      else herdSex=value;
      herdPicked.clear();
    }else return;
    render();
    pane.querySelector('[name="'+name+'"]').focus({preventScroll:true});
  };
  shell.addEventListener('change',onPaneChange);
  const startMusic=event=>{
    if(event.isTrusted&&!event.target.closest?.('[data-bb="music"]'))music.play();
  };
  document.addEventListener('click',startMusic,true);
  document.addEventListener('keydown',startMusic,true);
  document.addEventListener('visibilitychange',onVisibility);
  const saveLeave=()=>recordVisit();
  window.addEventListener('pagehide',saveLeave);
  window.addEventListener('online',updateWeather);
  const ticker=setInterval(stepTick,1000);
  render();recordVisit();
  if(service.mode==='cloud')loadMill();
  if(recap&&(recap.ripe.length||recap.egg))show('recap');
  return ()=>{
    recordVisit();
    alive=false;
    stop();map.destroy();audio.dispose();music.dispose();clearTimeout(progressTimer);clearInterval(ticker);
    shell.removeEventListener('click',handle);
    shell.removeEventListener('submit',formSubmit);
    shell.removeEventListener('change',onPaneChange);
    document.removeEventListener('click',startMusic,true);
    document.removeEventListener('keydown',startMusic,true);
    document.removeEventListener('visibilitychange',onVisibility);
    window.removeEventListener('pagehide',saveLeave);
    window.removeEventListener('online',updateWeather);
    document.removeEventListener('keydown',keyTools);
    phone.removeEventListener('change',screenChanged);
    window.removeEventListener('storage',onStorage);
    if(sheet){
      sheet.onpointerdown=null;sheet.onclick=null;
      if(sheet.open)sheet.close();
      sheet.classList.remove('bb-dialog');
    }
  };
}
