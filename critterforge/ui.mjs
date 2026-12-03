import {TITLE,VERSION} from './version.mjs?v=1.0.1';
import {BASE_SPECIES,DIFFICULTIES,DUNGEONS,EFFECTS,ELEMENTS,FACILITIES,ITEM_SETS,RARITIES,SECONDARY,SLOTS,SPECIES,STARTERS,STATS,VARIANTS,describe,pairKey,passiveInfo} from './content.mjs';
import {attributes,breakthroughCost,extractionValue,gearValues,inheritedOdds,potential,scrapValue,UNIQUE,upgradeCost,xpNeeded} from './creatures.mjs';
import {available,bossHint,initiative,targets,unitsOn} from './combat.mjs?v=1.0.1';
import {COSMETICS,QUESTS,ROOM_TYPES,TAME_COST,TAME_ODDS,aggregate,canClaimCredit,command,dungeon,dungeonLevel,dungeonOpen,protection,registered,reservePreview} from './game.mjs?v=1.0.1';
import {ForgeSave} from './save.mjs?v=1.0.1';
import {sprite} from './art.mjs';
import {ForgeAudio} from './audio.mjs?v=1.0.1';
import {BATTLE_SPEEDS,battlePace,battlePosition,battleTurn,playBattleScene} from './battle-scene.mjs';
import {bossFor,drawRoute,hallScene,routeMap,townPositions} from './world.mjs';
import {esc as e} from '../ui.mjs?v=1.2.0';

const css=new URL('./style.css?v=1.0.1',import.meta.url).href;
const town=new URL('./hearthcross.webp',import.meta.url).href;
const pc=n=>Math.round(n*100)+'%';
const fmt=n=>new Intl.NumberFormat().format(Math.round(n*10)/10);
const words=tag=>({crit:'Critical chance',critDamage:'Critical damage',accuracy:'Accuracy',evasion:'Evasion',tenacity:'Tenacity',lifesteal:'Lifesteal',reflection:'Reflection',healing:'Healing',shielding:'Shielding',energy:'Energy'}[tag]??tag[0].toUpperCase()+tag.slice(1));
const pages={
  town:['Hearthcross','Town','⌂'],hall:['Adventure Hall','Explore','✦'],sanctuary:['Creature Sanctuary','Creatures','♙'],
  fusion:['Fusion Shrine','Fusion','✧'],smith:['Blacksmith','Blacksmith','⚒'],reserve:['Creature Reserve','Reserve','◴'],
  library:['The Library','Library','▤'],club:['Club Hall','Club Hall','◈'],arena:['The Arena','Arena','⚑'],
  shop:['General Store','Store','◉'],essence:['Essence Altar','Essence','⌘'],settings:['Game Settings','Settings','⚙'],
  quests:['Quest Ledger','Quests','▧'],expedition:['Expedition','Expedition','✦'],battle:['Arena Match','Arena Match','⚑']
};
const townSpots=[
  ['hall','Mara','There’s an old trail through the ruins. Start there.'],
  ['sanctuary','Bram','Give your creatures a seat on the expedition team.'],
  ['fusion','Edda','Bring me two mature creatures and I’ll see what they can become.'],
  ['smith','Jory','Keep your best gear. I can turn the rest into scrap.'],
  ['essence','Iona','Every ten levels, a creature needs a little essence to go further.'],
  ['reserve','Bex','A creature can train or gather while its companions explore.'],
  ['arena','Sable','Your defense can hold the ring while you’re away.'],
  ['library','Fen','I’ll keep a record of every creature you meet.'],
  ['club','Calla','A friend’s companion makes a good trail partner.'],
  ['shop','Sol','Salve is cheaper than a second trip.']
];
const runRoom=s=>s.run.rooms.find(x=>x.id===s.run.room);
const tags=c=>[...c.variants,c.fused?'Fused':null,c.level>=30?'Mature':null].filter(Boolean);
const chips=items=>items.map(x=>'<span class="cf-chip">'+e(x)+'</span>').join('');
const badge=element=>'<span class="cf-badge" style="--tone:'+ELEMENTS[element].color+'">'+e(element)+'</span>';
const art=(c,extra='')=>'<img class="cf-sprite '+(c.variants.includes('Alpha')?'alpha ':'')+extra+'" alt="" src="'+sprite(c)+'">';
function btn(text,action,id='',options={}){
  return '<button type="button" class="cf-button '+(options.hot?'cf-hot ':'')+(options.small?'cf-small ':'')+(options.danger?'cf-danger':'')+'" data-cf="'+e(action)+'"'+
    (id!==''?' data-id="'+e(String(id))+'"':'')+(options.disabled?' disabled':'')+(options.title?' title="'+e(options.title)+'"':'')+'>'+e(text)+'</button>';
}
const option=(value,label,picked)=>'<option value="'+e(String(value))+'"'+(String(value)===String(picked)?' selected':'')+'>'+e(String(label))+'</option>';
const field=(label,key,options)=>'<label class="cf-field">'+e(label)+'<select data-cf-select="'+e(key)+'">'+options+'</select></label>';
const textField=(label,key,value,placeholder=label)=>'<label class="cf-field">'+e(label)+'<input type="search" data-cf-search="'+e(key)+'" value="'+e(value)+'" placeholder="'+e(placeholder)+'"></label>';
const single=(a,label)=>'<option value="">'+e(label)+'</option>'+a;
const panel=(head,body,klass='')=>'<section class="cf-panel '+klass+'"><h3>'+e(head)+'</h3>'+body+'</section>';
const empty=text=>'<p class="cf-empty">'+e(text)+'</p>';
const progress=(value,max,type='')=>'<span class="cf-progress '+type+'" role="progressbar" aria-valuemin="0" aria-valuemax="'+Math.round(max)+'" aria-valuenow="'+Math.round(Math.max(0,Math.min(max,value)))+'"><i style="width:'+Math.max(0,Math.min(100,value/max*100))+'%"></i></span>';
const cost=values=>Object.entries(values??{}).map(([k,v])=>fmt(v)+' '+k).join(' · ');
const elem=c=>SPECIES[c.species].elements.map(badge).join('');
const rarity=c=>RARITIES[SPECIES[c.species].rarity];
function creatureCard(c,action,caption=''){
  const spec=SPECIES[c.species];
  return '<button type="button" class="cf-creature" data-cf="'+action+'" data-id="'+e(c.id)+'" style="--tone:'+ELEMENTS[spec.elements[0]].color+'">'+
    '<span class="cf-creature-top"><span>'+e(rarity(c))+'</span><span>Lv. '+c.level+'</span></span>'+art(c)+
    '<span class="cf-creature-name">'+e(spec.name)+(c.favorite?' ★':'')+'</span><span class="cf-creature-info">'+e(spec.role)+(c.locked?' · Locked':'')+'</span>'+
    '<span class="cf-chipline">'+elem(c)+chips(tags(c))+'</span>'+(caption?'<small>'+e(caption)+'</small>':'')+'</button>';
}
const creatureOption=c=>SPECIES[c.species].name+' · Lv. '+c.level+(c.variants.length?' · '+c.variants.join(' '):'');
const equipmentList=s=>Object.values(s.gear);
const gearIcons={Weapon:'⚔',Armor:'▰',Accessory:'◈',Relic:'◇',Charm:'✥',Artifact:'✷'};
function slotRows(s,list,prefix){
  const all=Object.values(s.creatures);
  return list.map((id,seat)=>field(seat<2?'Front '+(seat+1):'Rear '+(seat-1),prefix+':'+seat,single(all.map(c=>option(c.id,creatureOption(c),id)).join(''),'Empty'))).join('');
}
function boardStats(s){
  return Object.fromEntries(Object.entries(aggregate(s)).map(([key,val])=>[key,key==='difficulty'?(DIFFICULTIES[val-1]??'Uncleared'):fmt(val)]));
}
export async function mountCritterforge(host,{store,active}){
  const skin=document.createElement('link');skin.rel='stylesheet';skin.href=css;document.head.append(skin);
  const surface=document.createElement('div');surface.className='cf-root';host.replaceChildren(surface);
  let page='town',notice='',busy=false,dead=false,timer=null,kind=0,choose='',selectedMove=0,lastActor='';
  let activeSince=performance.now();
  let target='',filter={},fuseA='',fuseB='',filterPage=0,gearPage=0,boardKey='rating',borrow='',social=[],socialError='',socialLoaded=false;
  let inspect='',gearId='',tab='Creatures',book='Base',selectedD=DUNGEONS[0].id,socialAt=0;
  let pending=null,playback=null,mapObserver=null,searchTimer,cloudStatus='connecting',defenses=[];
  const audio=new ForgeAudio(key=>save.state?.settings[key]??0);
  const save=new ForgeSave(store,status=>{cloudStatus=status;if(save.state&&active())render();});
  const setNotice=text=>{notice=text;};
  const alive=()=>!dead&&active();
  const state=()=>save.state;
  const room=()=>runRoom(state());
  function navigate(next){
    if(!pages[next])return;
    stopPlayback();
    page=next;kind=next==='hall'?kind:0;selectedMove=0;target='';setNotice('');
    render();window.scrollTo({top:0,behavior:'instant'});
    if(next==='club'||next==='arena'||next==='hall'&&cloudStatus==='cloud')loadSocial();
  }
  const bar=()=>'<div class="cf-brandbar"><div class="cf-lockup"><span class="cf-forge-mark" aria-hidden="true">✦</span><div><strong>'+TITLE+'</strong><small>THE REC CLUB</small></div></div>'+
    '<div class="cf-wallet"><span>◆ <b>'+fmt(state().gold)+'</b> gold</span><span>✥ <b>'+fmt(state().scrap)+'</b> scrap</span><span>▣ <b>'+fmt(state().potions)+'</b> salves</span></div></div>';
  const nav=()=>'<nav class="cf-nav" aria-label="Critterforge"><div>'+['town','hall','sanctuary','library','quests','settings'].map(k=>
    '<button type="button" class="'+(page===k?'on':'')+'" data-cf="page" data-id="'+k+'"'+(page===k?' aria-current="page"':'')+'><span aria-hidden="true">'+pages[k][2]+'</span>'+pages[k][1]+'</button>').join('')+'</div></nav>';
  const heading=(title,copy='')=>'<header class="cf-heading"><h1>'+e(title)+'</h1>'+(copy?'<p>'+e(copy)+'</p>':'')+'</header>';
  function hero(starter){
    return '<section class="cf-hero" style="--town:url('+town+')"><div class="cf-hero-content"><h1>'+ (starter?TITLE:'Hearthcross')+'</h1>'+
      '<p>'+ (starter?'Choose the creature that will take the old trail with you.':'Plan an expedition, tend your creatures, or see what the forge can make.')+'</p>'+
      (!starter?btn(state().run?'Resume expedition':'Visit Adventure Hall','page',state().run?'expedition':'hall',{hot:true}):'')+'</div></section>';
  }
  function townMap(s){
    const c=s.creatures[s.party.find(Boolean)];
    return '<section class="cf-hero cf-town-map" style="--town:url('+town+')"><div class="cf-hero-content">'+
      '<h1>Hearthcross</h1><p>The trail begins at Adventure Hall.</p>'+
      btn(s.run?'Resume expedition':'Visit Adventure Hall','page',s.run?'expedition':'hall',{hot:true})+'</div>'+
      '<div class="cf-town-pins" aria-label="Hearthcross town map">'+
      townSpots.map(([key])=>'<button class="cf-pin" type="button" title="'+e(pages[key][0])+'" aria-label="'+e(pages[key][0])+
        '" data-cf="pin" data-id="'+key+'" style="--x:'+townPositions[key][0]+'%;--y:'+townPositions[key][1]+'%">'+pages[key][2]+'</button>').join('')+
      (c?'<span class="cf-town-companion">'+art(c)+'</span>':'')+
      '<i class="cf-ember e1" aria-hidden="true"></i><i class="cf-ember e2" aria-hidden="true"></i><i class="cf-ember e3" aria-hidden="true"></i></div></section>';
  }
  function townView(s){
    if(!Object.keys(s.creatures).length)return hero(true)+
      '<section class="cf-start"><div class="cf-section-head"><h2>Choose a companion</h2></div><div class="cf-grid cf-starters">'+STARTERS.map(id=>
      creatureCard({id,species:id,level:1,variants:[]},'starter',SPECIES[id].story)).join('')+'</div></section>';
    return townMap(s)+(s.arena?'<div class="cf-callout">'+btn('Resume Arena match','page','battle',{hot:true})+'</div>':'')+
      '<section class="cf-start"><div class="cf-section-head"><h2>Around town</h2></div><div class="cf-town-grid">'+townSpots.map(([key,npc,dialog])=>
      '<button class="cf-town-door" type="button" data-cf="page" data-id="'+key+'"><span class="cf-door-mark" aria-hidden="true">'+pages[key][2]+'</span><span><strong>'+pages[key][0]+'</strong><small>'+e(npc)+' · '+e(dialog)+'</small></span></button>').join('')+'</div></section>';
  }
  function hall(s){
    const d=DUNGEONS.find(d=>d.id===selectedD);
    return heading('Adventure Hall','Mara charts a new path each time you cross a dungeon threshold.')+
      (s.run?'<div class="cf-callout"><strong>'+e(dungeon(s).name)+' is in progress</strong>'+btn('Resume expedition','page','expedition',{hot:true})+'</div>':'')+
      '<div class="cf-split"><section class="cf-route-list" aria-label="Campaign">'+DUNGEONS.map(x=>'<button class="cf-dungeon '+(x.id===d.id?'on':'')+
        '" data-cf="dungeon" data-id="'+x.id+'" style="--tone:'+ELEMENTS[x.element].color+'"><span>'+e(x.region)+'</span><strong>'+e(x.name)+'</strong><small>'+
        (dungeonOpen(s,x,0)?'Lv. '+x.level:'Locked')+'</small></button>').join('')+'</section>'+
      '<section class="cf-panel cf-expedition-card" style="--tone:'+ELEMENTS[d.element].color+';'+hallScene(d.id)+'">'+
      '<div class="cf-expedition-landscape" aria-hidden="true"></div>'+badge(d.element)+'<h2>'+e(d.name)+'</h2><p>'+e(d.story)+'</p>'+
      '<div class="cf-boss-preview"><img src="'+bossFor(d.id)+'" alt="" loading="lazy"><div><strong>'+e(d.boss)+'</strong><br><small>'+
      e(bossHint(d.mechanic).description)+'</small></div></div>'+
      field('Difficulty','difficulty',DIFFICULTIES.map((tier,i)=>option(i,tier+(dungeonOpen(s,d,i)?'':' · Locked'),kind)).join(''))+
      '<div class="cf-chipline">'+chips(['Recommended Lv. '+dungeonLevel(d,kind),s.cleared[d.id+':'+kind]?s.cleared[d.id+':'+kind]+' clears':'First clear'])+'</div>'+
      (social.some(x=>x.friend&&x.companion)?field('Borrow a friend companion','borrow',single(social.filter(x=>x.friend&&x.companion).map(x=>option(x.owner,x.name+' · '+creatureOption(x.companion.creature),borrow)).join(''),'No companion')):'')+
      btn('Enter dungeon','begin',d.id,{hot:true,disabled:!!s.run||!!s.arena||!dungeonOpen(s,d,kind)||!Object.keys(s.creatures).length})+'</section></div>';
  }
  function formation(s,key='party'){
    return '<div class="cf-formation">'+slotRows(s,s[key],key)+'</div>';
  }
  function creatureDetails(s,c){
    if(!c)return '';
    const spec=SPECIES[c.species],stat=attributes(c,s.gear).stat,passive=passiveInfo(spec.passive);
    return '<section class="cf-panel cf-detail"><div class="cf-detail-head">'+art(c)+'<div><h2>'+e(spec.name)+'</h2><p>'+e(spec.story)+'</p><div class="cf-chipline">'+elem(c)+chips(tags(c))+'</div></div></div>'+
      '<div class="cf-creature-toolbar">'+btn(c.favorite?'Remove favorite':'Favorite','favorite',c.id)+btn(c.locked?'Unlock':'Lock','lock',c.id)+'</div>'+
      '<p><b>Lv. '+c.level+'</b> · '+potential(c)+'% natural potential · '+e(spec.role)+'</p>'+progress(c.xp,xpNeeded(c.level))+
      '<small>'+fmt(c.xp)+' / '+fmt(xpNeeded(c.level))+' XP'+(c.level%10===0&&c.level<100?' · Essence breakthrough required':'')+'</small>'+
      '<div class="cf-metrics">'+STATS.map((k,i)=>'<span><small>'+e(words(k))+'</small><b>'+fmt(stat[k])+'</b><small>'+pc(c.natural[i])+' natural</small></span>').join('')+'</div>'+
      '<details><summary>Secondary attributes</summary><p>'+cost(Object.fromEntries(Object.entries(stat).filter(([k])=>!STATS.includes(k)).map(([k,v])=>[words(k).toLowerCase(),v])))+'</p></details>'+
      '<div class="cf-abilities">'+spec.moves.map(m=>'<div><strong>'+e(m.name)+'</strong><small>'+e(describe(m))+'</small><small>Lv. '+m.unlock+' · '+m.cost+' energy'+(m.cooldown?' · '+m.cooldown+' turns to recharge':'')+'</small></div>').join('')+
      '<div><strong>'+e(passive[0])+'</strong><small>'+e(passive[1])+' · Lv. 20</small></div>'+
      (c.mutation?'<div><strong>'+e(passiveInfo(c.mutation)[0])+'</strong><small>'+e(passiveInfo(c.mutation)[1])+'</small></div>':'')+'</div>'+
      (s.lifetime[c.id]?'<details><summary>Lifetime record</summary><p>'+e(cost(s.lifetime[c.id]))+'</p></details>':'')+
      '<h3>Equipment</h3><div class="cf-formation">'+SLOTS.map(slot=>field(slot,'gear:'+slot,single(equipmentList(s).filter(i=>i.slot===slot&&i.level<=c.level&&(!i.element||spec.elements.includes(i.element)))
        .map(i=>option(i.id,i.name+(i.upgrade?' +'+i.upgrade:''),c.gear[slot])).join(''),'Empty'))).join('')+'</div></section>';
  }
  function creatureFilter(s){
    const all=Object.values(s.creatures).filter(c=>{
      const f=filter, spec=SPECIES[c.species], hay=[spec.name,spec.role,...spec.elements,...c.variants,rarity(c)].join(' ').toLowerCase();
      return (!f.find||hay.includes(f.find.toLowerCase().trim()))&&(!f.element||spec.elements.includes(f.element))&&(!f.role||f.role===spec.role)&&
        (!f.rarity||f.rarity===rarity(c))&&(!f.variant||(f.variant==='Normal'?!c.variants.length:c.variants.includes(f.variant)))&&
        (!f.level||c.level>=Number(f.level))&&(!f.quality||potential(c)>=Number(f.quality))&&
        (!f.state||({Fused:c.fused,Mature:c.level>=30,Locked:c.locked,Equipped:Object.keys(c.gear).length,
          Reserve:Object.values(s.reserve).some(x=>x.slots.includes(c.id)),Favorites:c.favorite}[f.state]));
    });
    return all.sort((a,b)=>filter.sort==='potential'?potential(b)-potential(a):filter.sort==='name'?creatureOption(a).localeCompare(creatureOption(b)):
      (Number(b.favorite)-Number(a.favorite))||b.level-a.level||creatureOption(a).localeCompare(creatureOption(b)));
  }
  const filterMenu=(label,key,list)=>field(label,'filter:'+key,single(list.map(v=>option(v,v,filter[key])).join(''),'Any'));
  function sanctuary(s){
    const all=creatureFilter(s), display=all.slice(filterPage*15,filterPage*15+15);
    const pick=s.creatures[inspect];
    return heading('Creature Sanctuary','Build your expedition party and make room for new recruits.')+
      '<div class="cf-tabs">'+['Creatures','Party'].map(t=>btn(t,'tab',t,{hot:tab===t})).join('')+'</div>'+
      (tab==='Party'?panel('Expedition formation',formation(s)+'<h4>Saved teams</h4><div class="cf-tabs">'+[1,2,3].map(i=>btn('Save '+i,'save-preset',i)+btn('Load '+i,'load-preset',i,{disabled:!s.presets[i]})).join('')+'</div>'):
      '<div class="cf-filters">'+textField('Search creatures','find',filter.find??'','Name, element, role…')+
      filterMenu('Element','element',Object.keys(ELEMENTS))+
      field('Sort','filter:sort',[['level','Favorites and level'],['potential','Natural potential'],['name','Species name']].map(([k,v])=>option(k,v,filter.sort)).join(''))+
      '<details><summary>More filters</summary><div class="cf-filters">'+filterMenu('Role','role',[...new Set(BASE_SPECIES.map(x=>x.role))])+filterMenu('Rarity','rarity',RARITIES)+
      filterMenu('Variant','variant',['Normal',...Object.keys(VARIANTS)])+filterMenu('Minimum level','level',[10,30,50,100])+
      filterMenu('Natural potential at least','quality',[95,100,105,110,115])+filterMenu('Status','state',['Fused','Mature','Locked','Equipped','Reserve','Favorites'])+'</div></details></div>'+
      (display.length?'<div class="cf-grid">'+display.map(c=>creatureCard(c,'inspect')).join('')+'</div>':empty('No creatures match these filters.'))+
      pager(all.length,15,filterPage,'creature-page')+(pick?creatureDetails(s,pick):''));
  }
  function pager(count,per,current,action){
    return count>per?'<div class="cf-pager">'+btn('Previous',action,current-1,{disabled:current<=0})+
      '<span>Page '+(current+1)+' of '+Math.ceil(count/per)+'</span>'+btn('Next',action,current+1,{disabled:(current+1)*per>=count})+'</div>':'';
  }
  function fusion(s){
    const parent=c=>c.level>=30&&!c.fused&&!c.locked, eligible=Object.values(s.creatures).filter(parent);
    const a=s.creatures[fuseA],b=s.creatures[fuseB],locked=!a||!b||a===b||!parent(a)||!parent(b);
    const key=!locked?pairKey(a.species,b.species):null, result=key&&s.fusions[key]?.species;
    return heading('Fusion Shrine','Edda needs two unfused creatures at level 30. Parents are consumed, and the resulting creature cannot fuse again.')+
      '<div class="cf-split">'+panel('Select the parents',field('First parent','parent-a',single(eligible.map(c=>option(c.id,creatureOption(c),fuseA)).join(''),'Choose a creature'))+
        field('Second parent','parent-b',single(eligible.filter(c=>c.id!==fuseA).map(c=>option(c.id,creatureOption(c),fuseB)).join(''),'Choose a creature'))+
        (eligible.length<2?empty('Raise two unfused base creatures to level 30 to unlock a pairing.'):'')+
        (locked?'':btn('Review and fuse','fuse','',{hot:true})))+
      panel('Pairing forecast',locked?empty('Choose two parents to see their inheritance odds.'):'<div class="cf-parent-grid">'+[a,b].map(c=>creatureCard(c,'inspect-fusion',potential(c)+'% natural potential')).join('')+
        '</div><p>Result <b>'+e(result?SPECIES[result].name:'Undiscovered')+'</b> · Level 1 · Fused</p><p>Variant inheritance '+cost(Object.fromEntries(Object.keys(VARIANTS).map(k=>[k,Math.round(inheritedOdds(a,b,k)*10000)/100])))+' percent</p>'+
        '<p>Equipment returned · '+([a,b].flatMap(c=>Object.values(c.gear)).map(id=>s.gear[id]?.name).filter(Boolean).map(e).join(', ')||'None')+'</p>')+'</div>';
  }
  function essence(s){
    const creatures=creatureFilter(s);
    const chosen=Array.isArray(filter.extract)?filter.extract.filter(id=>s.creatures[id]):[];
    return heading('Essence Altar','Iona can open a level breakthrough or turn a spare creature into elemental essence.')+
      '<div class="cf-chipline cf-essence">'+Object.entries(s.essence).map(([el,n])=>badge(el)+' <b>'+fmt(n)+'</b>').join('')+'</div>'+
      panel('Breakthroughs',Object.values(s.creatures).filter(c=>breakthroughCost(c)).map(c=>{
        const price=breakthroughCost(c);return '<div class="cf-line"><span><strong>'+e(creatureOption(c))+'</strong><small>'+e(cost(price))+'</small></span>'+
        btn('Break through','breakthrough',c.id,{hot:true,disabled:Object.entries(price).some(([el,n])=>s.essence[el]<n)})+'</div>';
      }).join('')||empty('A creature needs enough XP at a 10-level milestone.'))+
      panel('Extract creatures',textField('Find creatures','find',filter.find??'')+'<div class="cf-filters">'+filterMenu('Element','element',Object.keys(ELEMENTS))+filterMenu('Variant','variant',['Normal',...Object.keys(VARIANTS)])+'</div>'+
        '<div class="cf-list">'+creatures.slice(filterPage*12,filterPage*12+12).map(c=>'<label class="cf-line"><span><strong>'+e(creatureOption(c))+'</strong><small>'+
        e(protection(s,c)??cost(extractionValue(c)))+'</small></span><input type="checkbox" data-cf-check="extract" value="'+e(c.id)+'" '+(chosen.includes(c.id)?'checked ':'')+(protection(s,c)?'disabled':'')+'></label>').join('')+
        '</div>'+pager(creatures.length,12,filterPage,'creature-page')+btn('Review extraction ('+chosen.length+')','extract','',{danger:true,disabled:!chosen.length}));
  }
  const gearOwner=(s,id)=>Object.values(s.creatures).find(c=>Object.values(c.gear).includes(id));
  function smith(s){
    const current=s.gear[gearId], all=equipmentList(s).filter(item=>{
      const f=filter,stats=gearValues(item);
      return (!f.item||item.name.toLowerCase().includes(f.item.toLowerCase()))&&(!f.slot||item.slot===f.slot)&&
        (!f.grade||RARITIES[item.rarity]===f.grade)&&(!f.set||item.set===f.set)&&(!f.attribute||Object.keys(stats).map(words).includes(f.attribute))&&
        (!f.require||item.level>=Number(f.require))&&(!f.upgrade||item.upgrade>=Number(f.upgrade))&&
        (!f.itemState||(f.itemState==='Locked'?item.locked:!!gearOwner(s,item.id)));
    }).sort((a,b)=>b.rarity-a.rarity||b.level-a.level||a.name.localeCompare(b.name));
    const selected=Array.isArray(filter.salvage)?filter.salvage.filter(id=>s.gear[id]):[];
    const filters='<div class="cf-filters">'+textField('Search equipment','item',filter.item??'')+filterMenu('Slot','slot',SLOTS)+filterMenu('Rarity','grade',RARITIES)+
      '<details><summary>More filters</summary><div class="cf-filters">'+filterMenu('Set','set',Object.keys(ITEM_SETS))+filterMenu('Attribute','attribute',[...STATS,...SECONDARY].map(words))+
        filterMenu('Minimum level','require',[10,30,50,75])+filterMenu('Minimum upgrade','upgrade',[1,5,10,15])+filterMenu('Status','itemState',['Locked','Equipped'])+'</div></details></div>';
    const cards=all.slice(gearPage*12,gearPage*12+12).map(item=>'<div class="cf-item"><button data-cf="item" data-id="'+e(item.id)+'" type="button" class="cf-item-select" data-grade="'+item.rarity+'">'+
      '<small><span aria-hidden="true">'+gearIcons[item.slot]+'</span> '+RARITIES[item.rarity]+' '+e(item.slot)+'</small><b>'+e(item.name)+(item.upgrade?' +'+item.upgrade:'')+'</b><small>Lv. '+item.level+(item.set?' · '+e(item.set):'')+'</small></button>'+
      '<label class="cf-compact-label"><input type="checkbox" data-cf-check="salvage" value="'+e(item.id)+'" '+(selected.includes(item.id)?'checked ':'')+
        (item.locked||gearOwner(s,item.id)?'disabled':'')+'> Salvage</label></div>').join('');
    let detail='';
    if(current){
      const c=s.creatures[choose], is=gearOwner(s,current.id), old=c&&s.gear[c.gear[current.slot]], costOf=upgradeCost(current);
      const itemStats=item=>Object.fromEntries(Object.entries(gearValues(item)).map(([k,v])=>[words(k).toLowerCase(),v]));
      detail=panel(current.name+(current.upgrade?' +'+current.upgrade:''),'<p>'+RARITIES[current.rarity]+' · '+current.slot+' · Required Lv. '+current.level+
        (current.element?' · '+current.element:'')+(is?' · Worn by '+e(SPECIES[is.species].name):'')+'</p><p>'+e(cost(itemStats(current)))+'</p>'+
        (current.set?'<p>'+e(current.set)+' set · '+e(Object.entries(ITEM_SETS[current.set].stats).map(([n,stats])=>n+' pieces '+cost(stats)).join(' · '))+'</p>':'')+
        (current.unique?'<p>'+e(UNIQUE[current.unique])+'</p>':'')+
        field('Compare and equip','gear-wearer',single(Object.values(s.creatures).map(c=>option(c.id,creatureOption(c),choose)).join(''),'Choose a creature'))+
        (c?'<p>'+e(old?'Currently equipped · '+old.name+' · '+cost(itemStats(old)):'This slot is empty.')+'</p>':'')+
        '<div class="cf-tabs">'+btn('Equip','equip',current.id,{hot:true,disabled:!c||c.level<current.level||current.element&&!SPECIES[c.species].elements.includes(current.element)})+
        btn(current.locked?'Unlock':'Lock','item-lock',current.id)+
        btn(current.upgrade>=15?'Max upgrade':'Upgrade · '+cost(costOf),'upgrade',current.id,{disabled:current.upgrade>=15||s.gold<costOf.gold||s.scrap<costOf.scrap})+
        btn('Salvage · '+scrapValue(current)+' scrap','salvage-one',current.id,{danger:true,disabled:current.locked||!!is})+'</div>');
    }
    return heading('Blacksmith','Jory can improve a piece of gear without changing its rolls.')+filters+
      (cards?'<div class="cf-grid cf-equipment-grid">'+cards+'</div>':empty('No items match these filters.'))+
      pager(all.length,12,gearPage,'gear-page')+btn('Review salvage ('+selected.length+')','salvage','',{danger:true,disabled:!selected.length})+detail;
  }
  function reserveView(s){
    return heading('Creature Reserve','Unassigned creatures earn continuously for up to 12 hours. Claim the rewards when you return.')+
      '<div class="cf-grid">'+Object.entries(FACILITIES).map(([key,f])=>{
        const preview=reservePreview(s,key,save.clock()),facility=s.reserve[key], all=Object.values(s.creatures);
        return panel(f.name,preview.map(({id,earned},i)=>field('Slot '+(i+1)+' · '+fmt(earned)+' '+f.unit,'reserve:'+key+':'+i,
          single(all.filter(c=>c.id===id||!registered(s,c)).map(c=>option(c.id,creatureOption(c),id)).join(''),'Empty'))).join('')+
          '<div class="cf-stack">'+btn('Claim production','reserve-claim',key,{hot:true,disabled:!preview.some(x=>x.earned>0)})+
          (facility.slots.length<3?btn('Add a slot · '+fmt(400*facility.slots.length**2)+' gold','reserve-expand',key,{disabled:s.gold<400*facility.slots.length**2}):'')+'</div>');
      }).join('')+'</div>';
  }
  function library(s){
    const owned=Object.values(s.creatures), all=Object.values(SPECIES), discovered=all.filter(x=>s.records[x.id]?.ever);
    const numbers=[['Base',discovered.filter(x=>!x.heritage).length,30],['Hybrids',discovered.filter(x=>x.heritage).length,435],['Fusion journal',Object.keys(s.fusions).length,465],
      ['Shiny',discovered.filter(x=>s.records[x.id].variants.includes('Shiny')).length,465],['Alpha',discovered.filter(x=>s.records[x.id].variants.includes('Alpha')).length,465],
      ['Anomaly',discovered.filter(x=>s.records[x.id].variants.includes('Anomaly')).length,465]];
    const list=book==='Stats'?[]:book==='Fusion journal'?Object.entries(s.fusions).map(([key,row])=>({name:SPECIES[row.species].name,text:key.split('~').map(id=>SPECIES[id].name).join(' + '),extra:row.count+' fusions · '+row.variants.join(', ')})):
      (book==='Base'?BASE_SPECIES:discovered.filter(x=>book==='Hybrids'?x.heritage:s.records[x.id].variants.includes(book))).map(spec=>{
        const r=s.records[spec.id];const current=owned.filter(c=>c.species===spec.id);
        return {name:r?spec.name:'Undiscovered '+spec.elements[0]+' creature',text:r?spec.story:'Explore dungeons to fill this entry.',
          extra:r?'Encountered '+r.encounter+' · Tamed '+r.tamed+' · Escaped '+r.failed+' · Owned '+current.length+' · Best Lv. '+r.level+
            ' · Best natural '+pc(Math.max(...r.best))+(r.places.length?' · '+r.places.join(', '):'')+(r.variants.length?' · '+r.variants.join(', '):''):'',
          known:r?spec:null};
      });
    const labels={seconds:'Minutes played',attempts:'Dungeon runs',arenaMatches:'Arena matches',battles:'Battles',battlesWon:'Battles won',
      battlesLost:'Battles lost',clears:'Dungeon clears',bosses:'Boss victories',tames:'Successful tames',failed:'Failed tames',
      fusions:'Fusions',extracts:'Extractions',upgrades:'Gear upgrades',breakthroughs:'Breakthroughs',flawless:'Flawless clears',
      ranked:'Ranked wins',friendRuns:'Runs with friends',damage:'Damage dealt',received:'Damage received',healing:'Healing',
      criticals:'Critical hits',encounters:'Creatures encountered',items:'Equipment found',salvaged:'Equipment salvaged',
      goldEarned:'Gold earned',goldSpent:'Gold spent',essenceEarned:'Essence earned',essenceSpent:'Essence spent',
      reserveXP:'Reserve XP',reserveEssence:'Reserve essence',reserveScrap:'Reserve scrap'};
    return heading('The Library',discovered.length+' / 465 species cataloged · '+pc(discovered.length/465)+' collected')+
      '<div class="cf-tabs">'+numbers.map(([key,n,max])=>btn(key+' '+n+'/'+max,'book',key,{small:true,hot:book===key})).join('')+
      btn('Statistics','book','Stats',{small:true,hot:book==='Stats'})+'</div>'+
      (book==='Stats'?'<div class="cf-metrics">'+Object.entries(labels).map(([key,label])=>
        '<span><small>'+e(label)+'</small><b>'+fmt(key==='seconds'?s.stats.seconds/60:s.stats[key])+'</b></span>').join('')+'</div>':list.length?'<div class="cf-list">'+list.slice(filterPage*12,filterPage*12+12).map(row=>
        '<details class="cf-line cf-record"><summary>'+e(row.name)+'</summary><p>'+e(row.text)+'</p><small>'+e(row.extra)+'</small>'+
        (row.known?'<p>'+row.known.moves.map(x=>e(x.name)).join(' · ')+'</p>':'')+'</details>').join('')+'</div>':empty('Nothing recorded in this section yet.'))+
        pager(list.length,12,filterPage,'creature-page');
  }
  function quests(s){
    return heading('Quest Ledger','Follow the first trail, then pick the milestones you want to chase.')+
      '<div class="cf-list">'+QUESTS.map(q=>'<div class="cf-line"><span><strong>'+e(q.label)+'</strong><small>'+e(q.hint)+'</small><small>'+
        e(Object.entries(q.reward).map(([k,v])=>typeof v==='object'?cost(v)+' essence':v+' '+k).join(' · '))+'</small></span>'+
        (s.claim[q.id]?'<span class="cf-chip">Claimed</span>':btn('Claim','claim',q.id,{hot:q.test(s),disabled:!q.test(s)}))+'</div>').join('')+'</div>';
  }
  const socialHint=()=>socialError?empty(socialError):cloudStatus!=='cloud'?empty('Social play is available with a synchronized Rec Club account.'):
    !socialLoaded?empty('Loading club records…'):'';
  function club(s){
    const labels={rating:'Arena rating',clears:'Dungeon clears',difficulty:'Difficulty cleared',species:'Species discovered',fusions:'Fusion discoveries',
      variants:'Variants collected',level:'Highest level',achievements:'Achievements',bosses:'Boss milestones'};
    const ranked=[...social,{name:store.user.name,owner:save.uid,stats:aggregate(s),crest:s.wardrobe.equipped}].sort((a,b)=>b.stats[boardKey]-a.stats[boardKey]);
    return heading('Club Hall','Borrow a companion from an accepted Rec Club friend and compare accomplishments.')+
      '<div class="cf-split">'+panel('Your shared companion',field('Designate a creature','companion',single(Object.values(s.creatures).map(c=>option(c.id,creatureOption(c),s.companion)).join(''),'No companion'))+
        (s.companion&&s.creatures[s.companion]?'<div class="cf-grid cf-single">'+creatureCard(s.creatures[s.companion],'inspect')+'</div>':'')+
        '<h3>Friends’ companions</h3>'+socialHint()+social.filter(x=>x.friend&&x.companion).map(x=>'<div class="cf-line"><span><strong>'+e(x.name)+'</strong><small>'+e(creatureOption(x.companion.creature))+'</small></span>'+
          btn('Borrow on an expedition','borrow',x.owner)+'</div>').join(''))+
        panel('Club leaderboards',field('Rank by','board',Object.entries(labels).map(([k,v])=>option(k,v,boardKey)).join(''))+
        '<ol class="cf-ranking">'+ranked.map(r=>'<li><span>'+e((COSMETICS[r.crest]?.symbol??'✦')+' '+r.name)+'</span><b>'+e(r.owner===save.uid?boardStats(s)[boardKey]:boardKey==='difficulty'?(DIFFICULTIES[r.stats[boardKey]-1]??'Uncleared'):fmt(r.stats[boardKey]))+'</b></li>').join('')+'</ol>')+'</div>';
  }
  function arena(s){
    return heading('The Arena','Challenge a saved defense. The Arena caps levels at 50 and gear upgrades at +10.')+
      (s.arena?btn('Resume match','page','battle',{hot:true}):'')+
      panel('Arena offense',formation(s,'offense')+
        (!s.offense.some(Boolean)?'<p>Your expedition party fights until you set an Arena offense.</p>':'')+
        '<p>Rating '+fmt(s.rating)+' · '+fmt(s.arenaTokens)+' Arena Tokens</p>')+
      panel('Your defensive formation',formation(s,'defense')+'<p>Offense '+s.matches.filter(m=>m.won).length+' W / '+
        s.matches.filter(m=>!m.won).length+' L · Defense '+defenses.filter(m=>m.victory).length+' W / '+defenses.filter(m=>!m.victory).length+' L</p>')+
      panel('Challengers',socialHint()+(socialLoaded&&!social.some(x=>x.defense.some(Boolean))?empty('No other club members have published a defense yet.'):'')+
        social.filter(x=>x.defense.some(Boolean)).map(x=>'<details class="cf-line cf-record"><summary>'+e(x.name)+' · '+fmt(x.stats.rating)+'</summary><div class="cf-grid">'+
          x.defense.filter(Boolean).map(({creature:c})=>'<div class="cf-line">'+art(c)+'<span>'+e(creatureOption(c))+'</span></div>').join('')+'</div><div class="cf-tabs">'+
          btn('Ranked challenge','ranked',x.owner,{hot:true,disabled:!!s.arena})+btn('Friendly challenge','friendly',x.owner,{disabled:!!s.arena})+'</div></details>').join(''))+
      panel('Match history',s.matches.length?s.matches.map(m=>'<div class="cf-line"><span><b>'+e(m.name)+'</b><small>'+e((m.won?'Won':'Lost')+' · '+(m.ranked?'Ranked':'Friendly'))+'</small></span><b>'+
      (m.change>0?'+':'')+m.change+'</b></div>').join(''):empty('No matches played.'));
  }
  function shop(s){
    return heading('General Store','Sol packs salves for use between encounters.')+
      panel('Recovery salves','<p>Each salve restores 64% of each party member’s maximum HP.</p><div class="cf-stack">'+
        btn('Buy 1 · 28 gold','shop','potions',{hot:true,disabled:s.gold<28})+
        btn('Buy 2 · 3 Arena Tokens','shop','arena',{disabled:s.arenaTokens<3})+
        btn('Buy 2 · 3 Friendship Tokens','shop','friend',{disabled:s.friendTokens<3})+'</div>')+
      panel('Profile crests',Object.entries(COSMETICS).map(([key,item])=>{
        const owned=s.wardrobe.owned.includes(key), on=s.wardrobe.equipped===key;
        const currency={gold:'gold',arenaTokens:'Arena Tokens',friendTokens:'Friendship Tokens'}[item.currency];
        return '<div class="cf-line"><span><strong>'+e(item.symbol+' '+key)+'</strong>'+
          (owned?'':'<small>'+item.price+' '+currency+'</small>')+'</span>'+
          btn(on?'Equipped':owned?'Equip':'Unlock and equip','cosmetic',key,{disabled:on||!owned&&s[item.currency]<item.price})+'</div>';
      }).join(''));
  }
  function settings(s){
    const toggles=[['battle','Auto combat','Choose moves and targets automatically.'],['path','Auto exploration','Move to another room automatically.'],['repeat','Repeat completed runs','Start another run while the game is open.'],['autoGold','Pay for auto taming','Spend the displayed gold fee when automatic taming can afford it.']];
    return heading('Game Settings','Change the pace of combat and set your expedition preferences.')+
      panel('Automation','<div class="cf-list">'+toggles.map(([key,label,copy])=>'<label class="cf-line"><span><strong>'+e(label)+'</strong><small>'+e(copy)+'</small></span>'+
        '<input type="checkbox" data-cf-check="setting:'+key+'" '+(s.settings[key]?'checked':'')+'></label>').join('')+'</div>'+
        '<div class="cf-formation">'+field('Combat speed','setting:speed',BATTLE_SPEEDS.map(pace=>option(pace.value,pace.label,s.settings.speed)).join(''))+
        field('Pause for taming','setting:tame',[['all','Every opportunity'],['rare','Rare or better'],['variant','Variants only'],['skip','Never pause']].map(([x,l])=>option(x,l,s.settings.tame)).join(''))+
        field('Stop repeating below salves','setting:stopPotion',[0,1,2,3,4,5].map(n=>option(n,n===0?'No threshold':n,s.settings.stopPotion)).join(''))+'</div>')+
      panel('Sound','<div class="cf-formation">'+['music','sfx'].map(key=>'<label class="cf-field">'+(key==='music'?'Music':'Sound effects')+
        '<input type="range" min="0" max="100" value="'+s.settings[key]+'" data-cf-select="setting:'+key+'"></label>').join('')+'</div>')+
      panel('Save status','<p>'+e(syncText())+'</p>'+(!store.offline?btn('Reconnect','connect'):'')+
        (cloudStatus==='conflict'?btn('Replace device save with cloud progress','restore','',{danger:true}):''));
  }
  function syncText(){
    return {practice:'Saved on this device in Practice mode.',cloud:'Connected to Rec Club cloud saves.',connecting:'Connecting to the club…',
      offline:'Progress is saved on this device. Cloud sync resumes when you reconnect.',device:'Cloud saves are unavailable. Progress is stored on this device.',
      conflict:'Another device saved first. Your device progress is still available here.'}[cloudStatus];
  }
  const activeBattle=()=>page==='expedition'?state().run?.battle:page==='battle'?state().arena?.battle:null;
  function battleControls(s){
    return '<div class="cf-battle-controls"><div class="cf-mode-pick" role="group" aria-label="Combat mode">'+
      ['manual','auto'].map(mode=>'<button type="button" data-cf="battle-mode" data-id="'+mode+'" aria-pressed="'+
        ((mode==='auto')===s.settings.battle)+'">'+(mode==='auto'?'Auto':'Manual')+'</button>').join('')+'</div>'+
      field('Speed','setting:speed',BATTLE_SPEEDS.map(pace=>option(pace.value,pace.label,s.settings.speed)).join(''))+'</div>';
  }
  function refreshBattleControls(){
    const s=state();
    for(const button of surface.querySelectorAll('[data-cf="battle-mode"]'))
      button.setAttribute('aria-pressed',String((button.dataset.id==='auto')===s.settings.battle));
    const speed=surface.querySelector('.cf-battle select[data-cf-select="setting:speed"]');
    if(speed)speed.value=s.settings.speed;
    const hint=surface.querySelector('.cf-battle-hint');
    if(hint)hint.textContent=s.settings.battle?'Auto chooses moves for your team. Select Manual to take over.':
      'Finishing this move. Your team waits for your input on its turn.';
  }
  function battleView(b,d=null){
    const u=b.units.find(x=>x.id===b.actor), manual=u?.side==='you'&&!state().settings.battle;
    const abilities=u?SPECIES[u.species].moves:[];
    if(u?.id!==lastActor){selectedMove=0;target='';lastActor=u?.id??'';}
    const move=abilities[selectedMove], legal=manual&&move?targets(b,u,move):[];
    if(!legal.some(x=>x.id===target))target=legal[0]?.id??'';
    const targetable=manual&&legal.length>1&&!['allies','enemies'].includes(move?.target);
    const team=side=>{
      const allies=b.units.filter(x=>x.side===side);
      return '<div class="cf-team '+side+'" role="group" aria-label="'+(side==='you'?'Your formation':'Enemy formation')+'">'+allies.map(x=>{
        const spec=SPECIES[x.species], display=x.title??spec.name;
        const [xx,yy,mx,my]=battlePosition(x,allies.length);
        const status=(x.id===b.actor?' acting':'')+(x.title?' cf-boss':'')+(x.hp<=0?' fallen':'')+(x.id===target?' target':'');
        const choose=targetable&&legal.some(n=>n.id===x.id);
        const effects=Object.keys(x.status), position=x.seat<2?'Front':'Rear';
        const label=(choose?'Target ':'Inspect ')+display+' · Lv. '+x.level+' · '+position;
        return '<button type="button" class="cf-unit'+status+'" data-unit="'+e(x.id)+'" data-cf="'+(choose?'target':'inspect-unit')+
          '" data-id="'+e(x.id)+'" aria-label="'+e(label)+'" title="'+e(label+(effects.length?' · '+effects.join(', '):''))+'" style="--x:'+xx+'%;--y:'+yy+
          '%;--mx:'+mx+'%;--my:'+my+'%;--tone:'+ELEMENTS[spec.elements[0]].color+'"><span class="cf-unit-platform"></span>'+
          '<span class="cf-figure">'+(x.boss&&d?'<img class="cf-sprite cf-boss-sprite" src="'+bossFor(d.id)+'" alt="">':art(x,'combat'))+'</span>'+
          '<span class="cf-unit-hud"><span class="cf-unit-name">'+e(display)+'</span>'+
          progress(x.hp,x.stats.health,'health')+progress(x.energy,100,'energy')+
          '<small class="cf-unit-hp">'+fmt(x.hp)+' HP'+(x.shield?' · '+fmt(x.shield)+' shield':'')+'</small>'+
          (effects.length?'<small class="cf-unit-status">'+e(effects[0]+(effects.length>1?' +'+(effects.length-1):''))+'</small>':'')+'</span></button>';
      }).join('')+'</div>';
    };
    const turnLabel=b.winner?(b.winner==='you'?'Victory':'Defeat'):u?.side==='you'?'Your turn':'Enemy turn';
    const onDeck=initiative(b).slice(0,4);
    return '<section class="cf-battle" style="'+hallScene(d?.id??'amberfault')+'">'+battleControls(state())+
      '<div class="cf-battle-top"><strong data-cf-turn role="status">'+turnLabel+'</strong>'+
      (onDeck.length?'<div class="cf-turn-order" aria-label="Turn order">'+onDeck.map((x,i)=>'<span class="'+x.side+
      (i===0?' current':'')+'">'+e(x.title??SPECIES[x.species].name)+'</span>').join('')+'</div>':'')+'</div>'+
      '<div class="cf-battlefield" aria-label="Battlefield">'+team('enemy')+team('you')+
      '<canvas class="cf-battle-fx" aria-hidden="true"></canvas></div>'+
      (b.units.some(x=>x.boss&&x.hp>0)?'<div class="cf-boss-hint">'+b.units.filter(x=>x.boss&&x.hp>0).map(x=>{
        const warning=bossHint(x.boss), turns=(4-x.turns%3)%3+1;
        return '<strong>'+e(warning.name)+'</strong><span>'+e(warning.description)+(turns===1?' Next boss action.':'')+'</span>';
      }).join('')+'</div>':'')+
      '<div class="cf-battle-actions">'+(manual?'<div class="cf-moves">'+abilities.map((a,i)=>'<button type="button" class="cf-move '+
        (selectedMove===i?'on':'')+'" data-cf="move" data-id="'+i+'" aria-pressed="'+(selectedMove===i)+'" '+
        (available(u,i)?'':'disabled')+'><b>'+e(a.name)+'</b><small>'+(!i?'+25 energy':a.cost+' energy')+
        (u.level<a.unlock?' · Lv. '+a.unlock:u.cool[i]?' · '+u.cool[i]+' turns':'')+'</small></button>').join('')+
        '</div><p>'+e(describe(move??abilities[0]))+'</p><div class="cf-tabs">'+btn('Use '+(move?.name??'ability'),'attack',target,
          {hot:true,disabled:!target||!available(u,selectedMove)})+(targetable?btn('Inspect target','inspect-unit',target):'')+'</div>':
        b.winner?'':'<p class="cf-battle-hint">'+(state().settings.battle?'Auto chooses moves for your team. Select Manual to take over.':'Your team waits for your input on its turn.')+'</p>')+
      '<details class="cf-battle-log"><summary>Combat log</summary><ol>'+b.log.slice(-16).map(v=>'<li>'+e(v.text)+'</li>').join('')+'</ol></details></div></section>';
  }
  function expedition(s){
    const r=s.run;
    if(!r)return hall(s);
    const d=dungeon(s),current=runRoom(s);
    const {points,symbols}=routeMap(r.rooms);
    const map='<div class="cf-map cf-adventure-map" style="'+hallScene(d.id)+'" aria-label="Map of '+e(d.name)+'"><canvas aria-hidden="true"></canvas>'+
      [...points.values()].map(({x,y,room:n})=>{
        const isCurrent=n.id===r.room, visited=r.visited.includes(n.id);
        const reachable=!r.tame&&!r.closed&&current.next.includes(n.id);
        const title=ROOM_TYPES[n.kind]??'Entrance', pos='--x:'+x+'%;--y:'+y+'%';
        return reachable?
          '<button class="cf-map-node available" type="button" data-cf="room" data-id="'+e(n.id)+'" title="'+e(title)+'" aria-label="Enter '+e(title)+'" style="'+pos+'">'+symbols[n.kind]+'</button>':
          '<span class="cf-map-node '+(isCurrent?'current ':visited?'visited ':'')+'" style="'+pos+'" title="'+e(title)+'" aria-label="'+e(isCurrent?'Current room, '+title:title)+'">'+
            (isCurrent&&s.creatures[r.team.find(Boolean)]?art(s.creatures[r.team.find(Boolean)]):symbols[n.kind])+'</span>';
      }).join('')+'</div>';
    const report=r.report?'<p class="cf-callout" role="status">'+e(r.report)+'</p>':'';
    if(r.battle)return heading(d.name,DIFFICULTIES[r.tier]+' · '+ROOM_TYPES[current.kind])+battleView(r.battle,d);
    let open;
    if(r.tame){
      const c=r.tame.c,spec=SPECIES[c.species],odds=TAME_ODDS[spec.rarity];
      open=panel('A creature is willing to stay','<div class="cf-split">'+creatureCard(c,'tame-inspect',potential(c)+'% natural potential')+
        '<div class="cf-stack"><p>Recruit the creature you just fought. Its natural potential and variants come with it.</p>'+
        btn('Attempt taming · '+pc(r.tame.first?1:odds[1]),'tame','free',{hot:true})+
        (!r.tame.first?btn('Offer '+TAME_COST[spec.rarity]+' gold · '+pc(odds[2]),'tame','paid',{disabled:s.gold<TAME_COST[spec.rarity]}):'')+
        btn('Let it go','tame','skip')+'</div></div>');
    }else if(r.closed){
      open=panel(r.closed==='victory'?'Expedition cleared':'Expedition ended',
        (r.lastLog?'<details><summary>Last encounter</summary><p>'+r.lastLog.map(x=>e(x.text)).join('<br>')+'</p></details>':'')+
        '<div class="cf-tabs">'+btn('Return to Hearthcross','exit-run','',{hot:true})+
        (r.closed==='victory'?btn('Run it again','repeat-run'):'')+'</div>');
    }else{
      open=panel('Choose a path','<div class="cf-room-choices">'+current.next.map(id=>{
        const next=r.rooms.find(x=>x.id===id);
        return btn(ROOM_TYPES[next.kind],'room',id,{hot:next.kind==='boss'});
      }).join('')+'</div><div class="cf-tabs">'+btn('Use recovery salve','potion','',{disabled:!s.potions})+
      (current.kind==='merchant'?btn('Buy salve · 28 gold','shop','potions',{disabled:s.gold<28}):'')+
      btn('Pause expedition','page','town')+btn('Abandon expedition','abandon-run','',{danger:true})+'</div>');
    }
    return heading(d.name,DIFFICULTIES[r.tier]+' · '+(ROOM_TYPES[current.kind]??'Entrance'))+map+report+open;
  }
  function render(){
    if(!alive()||!state())return;
    if(playback){refreshBattleControls();return;}
    const s=state(), view={town:townView,hall,sanctuary,fusion,smith,reserve:reserveView,library,quests,club,arena,shop,essence,settings,expedition,
      battle:s=>heading('Arena · '+(s.arena?.name??'Challenger'))+(s.arena?battleView(s.arena.battle)+(s.arena.battle.winner?btn('Return to the Arena','arena-exit','',{hot:true}):''):empty('No match is in progress.'))}[page];
    audio.scene=page==='expedition'?(s.run?.battle?(room().kind==='boss'?'boss':'battle'):'dungeon'):page==='battle'?'battle':'town';
    surface.dataset.page=page;
    const filtersOpen=!!surface.querySelector('.cf-filters details[open]');
    const logOpen=!!surface.querySelector('.cf-battle-log[open]');
    surface.innerHTML=bar()+nav()+'<div class="cf-content">'+(notice?'<div class="cf-callout" role="status">'+e(notice)+'</div>':'')+
      view(s)+'</div><footer class="cf-footer"><span>'+TITLE+' '+VERSION+'</span><span>'+e(syncText())+'</span></footer>'+
      (pending?'<div class="cf-modal-bg"><section class="cf-modal" role="alertdialog" aria-modal="true" aria-labelledby="cf-modal-title"><h2 id="cf-modal-title">'+e(pending.title)+'</h2><p>'+e(pending.body)+'</p>'+
        '<div class="cf-tabs">'+btn('Cancel','cancel')+btn(pending.label??'Confirm','confirm','',{danger:pending.danger,hot:!pending.danger})+'</div></section></div>':'');
    mapObserver?.disconnect();
    const map=surface.querySelector('.cf-adventure-map');
    if(map&&s.run){
      const redraw=()=>drawRoute(map,s.run.rooms,s.run.room,s.run.visited);
      redraw();mapObserver=new ResizeObserver(redraw);mapObserver.observe(map);
    }
    if(filtersOpen){const details=surface.querySelector('.cf-filters details');if(details)details.open=true;}
    if(logOpen){const log=surface.querySelector('.cf-battle-log');if(log)log.open=true;}
    drive();
  }
  async function apply(type,data={},sound='click',draw=true){
    if(busy||!alive())return false;
    clearTimeout(timer);busy=true;
    try{
      await save.apply(command(type,data));
      if(!alive())return false;
      audio.play(sound);setNotice('');return true;
    }catch(err){setNotice(err.message);return false;}
    finally{busy=false;if(draw&&alive())render();}
  }
  function stopPlayback(){
    const current=playback;
    playback=null;current?.stop?.();
  }
  async function playTurn(data){
    const before=activeBattle();
    const actor=before?.units.find(unit=>unit.id===before.actor);
    if(!actor||busy||playback||!alive()||document.hidden||pending)return;
    if(data.auto&&actor.side==='you'&&!state().settings.battle)return;
    if(!data.auto&&(actor.side!=='you'||state().settings.battle))return;
    clearTimeout(timer);
    const field=surface.querySelector('.cf-battlefield');
    if(!field)return;
    const action={stop:null};
    playback=action;busy=true;
    for(const control of surface.querySelectorAll('.cf-move,[data-cf="attack"]'))control.disabled=true;
    field.setAttribute('aria-busy','true');
    let after,events;
    try{
      await save.apply(command('battle',data),(result,log)=>{after=result;events=log;});
      if(!alive()||playback!==action)return;
      const turn=after&&battleTurn(before,after,events);
      setNotice('');
      if(!turn||document.hidden){stopPlayback();return;}
      const label=surface.querySelector('[data-cf-turn]');
      if(label)label.textContent=(turn.actor.title??SPECIES[turn.actor.species].name)+' · '+turn.move.name;
      action.stop=playBattleScene(field,turn,{
        speed:state().settings.speed,
        onWindup:(kind,element)=>audio.windup(kind,element),
        onImpact:(kind,element)=>audio.impact(kind,element),
        onFinish:()=>{
          if(playback!==action)return;
          playback=null;
          if(turn.winner==='you')audio.play('loot');
          render();
        }
      });
    }catch(err){
      stopPlayback();
      setNotice(err.message);
    }finally{
      busy=false;
      if(!playback&&alive())render();
    }
  }
  function autoRoom(r){
    const next=runRoom(state()).next.map(id=>r.rooms.find(x=>x.id===id));
    const hp=Object.values(r.carry);
    const weight={treasure:4,secret:6,shrine:hp.some(x=>x.hp<45)?8:3,elite:2,event:3,rare:5,fight:2,merchant:1,boss:7};
    return next.sort((a,b)=>weight[b.kind]-weight[a.kind])[0]?.id;
  }
  function drive(){
    clearTimeout(timer);if(!alive()||busy||playback||document.hidden||pending||notice)return;
    const s=state(), b=activeBattle();
    const a=b?.units.find(x=>x.id===b.actor);
    if(a&&(a.side==='enemy'||s.settings.battle))timer=setTimeout(()=>playTurn({auto:true}),battlePace(s.settings.speed).gap);
    else if(page==='expedition'&&s.settings.path&&s.run){
      const r=s.run;
      if(r.tame){
        const c=r.tame.c, spec=SPECIES[c.species], setting=s.settings.tame;
        if(setting==='all'||setting==='variant'&&c.variants.length||setting==='rare'&&spec.rarity>=2||r.tame.first)return;
        const paid=s.settings.autoGold&&s.gold>=TAME_COST[spec.rarity];
        timer=setTimeout(()=>apply('tame',{value:paid?'paid':'skip'},'tame'),650);
      }else if(r.closed==='victory'&&s.settings.repeat&&s.potions>=s.settings.stopPotion)timer=setTimeout(()=>repeatRun(),2100);
      else if(!r.closed){const id=autoRoom(r);if(id)timer=setTimeout(()=>apply('room',{id}),900);}
    }
  }
  async function loadSocial(){
    if(cloudStatus!=='cloud'||Date.now()-socialAt<15000)return;
    socialAt=Date.now();
    socialLoaded=true;
    try{
      const [players,incoming]=await Promise.all([save.social(),save.incoming()]);
      social=players;defenses=incoming.defenses;socialError='';
      if(incoming.credits.some(row=>canClaimCredit(state(),row,save.clock())))
        await save.apply(command('creditClaim',{receipts:incoming.credits}));
    }
    catch(err){socialError=err.message;socialLoaded=false;}
    if(alive())render();
  }
  const confirmation=(title,body,label,action,danger=true)=>{pending={title,body,label,action,danger};render();surface.querySelector('[data-cf="cancel"]')?.focus();};
  async function start(id,tier,companion){
    if(await apply('begin',{id,tier,borrow:companion},'click',false))navigate('expedition');
    else render();
  }
  async function repeatRun(){
    const r=state().run;
    if(!r?.rewarded)return;
    if(await apply('exitRun',{},'click',false))await start(r.dungeon,r.tier,r.borrow);
    else render();
  }
  async function click(event){
    const button=event.target.closest('button[data-cf]');
    if(!button||busy)return;
    audio.unlock();
    const {cf,id}=button.dataset,s=state();
    if(playback&&['target','inspect-unit','move','attack'].includes(cf))return;
    switch(cf){
      case 'pin':{
        const companion=surface.querySelector('.cf-town-companion');
        if(companion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
          const [x,y]=townPositions[id];
          companion.style.left=x+'%';companion.style.top=y+'%';
          await new Promise(resolve=>setTimeout(resolve,280));
        }
        if(alive())navigate(id);
        return;
      }
      case 'page':filter={};filterPage=0;gearPage=0;navigate(id);return;
      case 'tab':tab=id;break;
      case 'book':book=id;filterPage=0;break;
      case 'creature-page':filterPage=Number(id);break;
      case 'gear-page':gearPage=Number(id);break;
      case 'dungeon':selectedD=id;break;
      case 'starter':if(await apply('starter',{id},'tame',false))navigate('hall');else render();return;
      case 'cosmetic':await apply('cosmetic',{id},'loot');return;
      case 'begin':{
        const x=social.find(x=>x.owner===borrow);
        await start(id,kind,x?{...x.companion,owner:x.owner,name:x.name}:null);return;
      }
      case 'borrow':navigate('hall');borrow=id;render();return;
      case 'inspect':inspect=id;tab='Creatures';if(page!=='sanctuary')navigate('sanctuary');else render();
        surface.querySelector('.cf-detail')?.scrollIntoView({behavior:'smooth',block:'start'});return;
      case 'inspect-fusion':{
        const c=s.creatures[id];confirmation(SPECIES[c.species].name,creatureOption(c)+' · '+potential(c)+'% natural potential','Done',()=>{},false);return;
      }
      case 'tame-inspect':{
        const c=s.run.tame.c;confirmation(SPECIES[c.species].name,creatureOption(c)+' · '+potential(c)+'% natural potential','Done',()=>{},false);return;
      }
      case 'inspect-unit':{
        const b=s.run?.battle??s.arena?.battle,u=b?.units.find(x=>x.id===id);if(!u)return;
        confirmation(u.title??SPECIES[u.species].name,'Lv. '+u.level+' · '+(u.seat<2?'Front':'Rear')+' · '+u.hp+' / '+u.stats.health+' HP · '+fmt(u.energy)+' energy. '+
          Object.keys(u.status).map(k=>k+' — '+EFFECTS[k]).join(' ') +(u.boss?' '+bossHint(u.boss).description:''),'Done',()=>{},false);return;
      }
      case 'target':target=id;break;
      case 'move':selectedMove=Number(id);target='';break;
      case 'attack':await playTurn({id,slot:selectedMove});return;
      case 'battle-mode':
        if((id==='auto')!==s.settings.battle)await apply('settings',{id:'battle',value:id==='auto'});
        return;
      case 'save-preset':await apply('preset',{id});return;
      case 'load-preset':await apply('loadPreset',{id});return;
      case 'claim':await apply('quest',{id},'loot');return;
      case 'lock':case 'favorite':await apply(cf,{id,value:!s.creatures[id][cf==='lock'?'locked':'favorite']});return;
      case 'breakthrough':await apply('breakthrough',{id},'loot');return;
      case 'item':gearId=id;break;
      case 'item-lock':await apply('itemLock',{id,value:!s.gear[id].locked});return;
      case 'equip':await apply('equip',{id,creature:choose});return;
      case 'upgrade':await apply('upgrade',{id},'loot');return;
      case 'salvage-one':case 'salvage':{
        const ids=cf==='salvage-one'?[id]:filter.salvage??[];
        confirmation('Salvage equipment?',ids.length+' pieces will be permanently dismantled for '+ids.reduce((n,key)=>n+scrapValue(s.gear[key]),0)+' scrap.','Salvage',async()=>{
          if(await apply('salvage',{ids},'loot',false)){filter.salvage=[];gearPage=0;if(ids.includes(gearId))gearId='';}render();
        });return;
      }
      case 'fuse':{
        const a=s.creatures[fuseA],b=s.creatures[fuseB];
        confirmation('Forge these creatures?',creatureOption(a)+' and '+creatureOption(b)+' will be permanently consumed. Their gear returns to the inventory. The offspring starts at level 1 and can never fuse again.','Fuse both parents',async()=>{
          if(await apply('fuse',{id:fuseA,second:fuseB},'fusion',false)){fuseA='';fuseB='';book='Fusion journal';filterPage=0;navigate('library');}
          else render();
        });return;
      }
      case 'extract':{
        const ids=filter.extract??[],cs=ids.map(id=>s.creatures[id]);
        const names=cs.map(creatureOption).join(', ');
        const variants=cs.some(c=>c.variants.length);
        confirmation(variants?'Extract variant creatures?':'Extract creatures?',names+' will be permanently removed. Equipment returns to the inventory.',
          variants?'Extract including variants':'Extract',async()=>{if(await apply('extract',{ids,variants},'loot',false)){filter.extract=[];filterPage=0;}render();});return;
      }
      case 'reserve-claim':await apply('reserveClaim',{id},'loot');return;
      case 'reserve-expand':await apply('reserveExpand',{id});return;
      case 'room':await apply('room',{id});return;
      case 'potion':await apply('potion',{},'heal');return;
      case 'shop':await apply('shop',{value:id},'loot');return;
      case 'tame':await apply('tame',{value:id},'tame');return;
      case 'exit-run':if(await apply('exitRun',{},'click',false))navigate('town');else render();return;
      case 'abandon-run':confirmation('Abandon this expedition?','You keep the rewards already earned and leave the remaining rooms behind.','Abandon',async()=>{
        if(await apply('exitRun',{},'click',false))navigate('town');else render();
      });return;
      case 'repeat-run':await repeatRun();return;
      case 'ranked':case 'friendly':{
        const opponent=social.find(x=>x.owner===id);
        if(opponent&&await apply('arenaStart',{opponent,ranked:cf==='ranked'},'click',false))navigate('battle');
        else render();return;
      }
      case 'arena-exit':if(await apply('arenaExit',{},'click',false))navigate('arena');else render();return;
      case 'connect':await save.reconnect().catch(err=>setNotice(err.message));socialAt=0;socialLoaded=false;render();return;
      case 'restore':confirmation('Restore the cloud save?','Your unsynchronized device progress will be replaced by the cloud version.','Restore',async()=>{
        try{await save.restore();setNotice('Cloud progress restored.');}catch(err){setNotice(err.message);}render();
      });return;
      case 'confirm':{const fn=pending?.action;pending=null;await fn?.();break;}
      case 'cancel':pending=null;break;
      default:return;
    }
    render();
  }
  async function inputChange(event){
    const node=event.target,k=node.dataset.cfSelect, check=node.dataset.cfCheck;
    if(!k&&!check||busy)return;
    audio.unlock();
    const v=node.value;
    if(check==='extract'||check==='salvage'){
      const list=filter[check]??[];filter[check]=node.checked?[...new Set([...list,v])]:list.filter(id=>id!==v);
    }else if(check?.startsWith('setting:')){await apply('settings',{id:check.split(':')[1],value:node.checked});return;}
    else {
      const [type,arg,seat]=k.split(':');
      if(type==='filter'){filter[arg]=v;filterPage=0;gearPage=0;}
      else if(type==='party'||type==='offense'||type==='defense'){await apply(type,{seat:Number(arg),id:v});return;}
      else if(type==='gear'){if(v)await apply('equip',{id:v,creature:inspect});else await apply('unequip',{id:inspect,value:arg});return;}
      else if(type==='reserve'){await apply('reserveAssign',{id:arg,seat:Number(seat),value:v});return;}
      else if(type==='companion'){await apply('companion',{id:v});return;}
      else if(type==='setting'){await apply('settings',{id:arg,value:arg==='tame'?v:Number(v)});return;}
      else if(type==='difficulty')kind=Number(v);
      else if(type==='parent-a'){fuseA=v;if(fuseB===v)fuseB='';}
      else if(type==='parent-b')fuseB=v;
      else if(type==='gear-wearer')choose=v;
      else if(type==='borrow')borrow=v;
      else if(type==='board')boardKey=v;
    }
    render();
  }
  function search(event){
    const el=event.target,k=el.dataset.cfSearch;if(!k)return;
    filter[k]=el.value;filterPage=0;gearPage=0;
    clearTimeout(searchTimer);
    searchTimer=setTimeout(()=>{
      const pos=el.selectionStart;render();
      const fresh=surface.querySelector('[data-cf-search="'+k+'"]');
      if(fresh){fresh.focus({preventScroll:true});fresh.setSelectionRange(pos,pos);}
    },210);
  }
  function trackTime(){
    if(activeSince===null)return Promise.resolve();
    const seconds=Math.min(900,Math.floor((performance.now()-activeSince)/1000));
    activeSince=document.hidden?null:performance.now();
    return seconds>0?save.apply(command('clock',{value:seconds})).catch(()=>{}):Promise.resolve();
  }
  function visibility(){
    if(document.hidden){
      clearTimeout(timer);stopPlayback();render();trackTime().then(()=>save.flush()).catch(()=>{});
    }else{activeSince=performance.now();save.reconnect().catch(()=>{});render();}
  }
  const connected=()=>save.reconnect().catch(()=>{});
  const escape=event=>{if(event.key==='Escape'&&pending){pending=null;render();}};
  await save.start();
  const playTimer=setInterval(()=>{if(alive()&&!document.hidden)trackTime();},60000);
  if(!alive()){clearInterval(playTimer);skin.remove();return ()=>{};}
  if(state().run)page='expedition';else if(state().arena)page='battle';
  surface.addEventListener('click',click);
  surface.addEventListener('change',inputChange);
  surface.addEventListener('input',search);
  surface.addEventListener('keydown',escape);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('online',connected);
  render();
  return ()=>{
    dead=true;stopPlayback();mapObserver?.disconnect();clearInterval(playTimer);clearTimeout(timer);clearTimeout(searchTimer);audio.stop();skin.remove();
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('online',connected);
    trackTime().then(()=>save.flush()).catch(()=>{});
  };
}
