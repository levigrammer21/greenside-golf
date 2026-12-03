import {hybridNames} from './hybrids.mjs';
export {TITLE,VERSION} from './version.mjs';
export const ELEMENTS = {
  Fire: {color:'#f57750', dark:'#923649', light:'#ffcc82', beats:'Nature'},
  Water: {color:'#60c9f3', dark:'#3760a6', light:'#c2f6ff', beats:'Fire'},
  Nature: {color:'#8fcb79', dark:'#357569', light:'#d8ef98', beats:'Earth'},
  Earth: {color:'#d6a571', dark:'#84556b', light:'#ffe3a0', beats:'Lightning'},
  Lightning: {color:'#f0d867', dark:'#8563a3', light:'#fff5ba', beats:'Water'},
  Dark: {color:'#b58ae8', dark:'#5e438c', light:'#efd2ff', beats:null}
};
export const RARITIES = ['Common','Uncommon','Rare','Epic','Legendary','Mythical'];
export const STATS = ['health','attack','magic','defense','resistance','speed'];
export const SECONDARY = ['crit','critDamage','accuracy','evasion','tenacity','lifesteal','reflection','healing','shielding','energy'];
export const ROLES = {
  Tank:[132,16,14,25,22,10], Fighter:[108,23,15,19,16,15],
  Assassin:[80,29,17,12,13,24], Mage:[86,14,29,13,20,16],
  Marksman:[87,26,17,15,14,19], Support:[101,13,23,16,24,15]
};
export const EFFECTS = {
  Burning:'Takes Fire damage each turn.', Soaked:'Conducts extra Lightning damage.',
  Poisoned:'Takes stacking Nature damage each turn.', Bleeding:'Takes physical damage each turn.',
  Frozen:'Loses one action.', Shocked:'Acts less frequently and conducts Lightning.',
  Weakened:'Deals less damage.', Vulnerable:'Takes more damage.', Silenced:'Can only use basic abilities.',
  Taunted:'Must target the taunter with ordinary attacks.', Shielded:'Absorbs incoming damage.',
  Regeneration:'Restores health each turn.', Haste:'Acts more frequently.',
  Slowed:'Acts less frequently.', Thorns:'Reflects a portion of attack damage.',
  Stunned:'Loses one action.', Cursed:'Receives less healing and takes extra Dark damage.'
};
const hit = (power, extra={}) => ({kind:'attack',target:'enemy',power,...extra});
const help = (kind,power,extra={}) => ({kind,target:'ally',power,...extra});
const dot = (status,power=1,turns=2,chance=1) => ({status,power,turns,chance});
const hold = (status,power=1,turns=2) => ({buff:dot(status,power,turns)});
const ARC = {
  scorch:hit(1.38,{effect:dot('Burning'),magic:true,range:true}),
  cinderwall:help('shield',.85,{target:'self',...hold('Thorns')}),
  flare:hit(1.11,{target:'enemies',effect:dot('Burning'),magic:true}),
  pounce:hit(1.6,{range:true,execute:true}),
  burst:hit(1.6,{bonus:'Burning',crit:12}),
  heat:help('heal',.95,{overheal:true,...hold('Haste')}),
  boil:hit(1.35,{effect:dot('Weakened'),bonus:'Soaked',magic:true}),
  rally:help('shield',.65,{target:'allies',...hold('Haste',1,1)}),
  spring:help('heal',1.35,{overheal:true,cleanse:true}),
  tide:hit(1.15,{target:'enemies',effect:dot('Soaked'),magic:true}),
  undertow:hit(1.5,{effect:dot('Slowed'),magic:true,range:true}),
  freeze:hit(1.25,{magic:true,effect:dot('Frozen',1,1,.78),bonus:'Soaked'}),
  current:help('heal',.81,{target:'allies',...hold('Regeneration',1,2)}),
  bubble:help('shield',1.05,{...hold('Regeneration')}),
  arrow:hit(1.53,{range:true,effect:dot('Bleeding')}),
  fang:hit(1.38,{effect:dot('Poisoned',1,3),bonus:'Bleeding'}),
  spore:hit(.86,{target:'enemies',effect:dot('Poisoned',1,3),magic:true}),
  briar:help('shield',1.02,{target:'self',...hold('Taunted')}),
  roots:hit(1.17,{target:'enemies',effect:dot('Slowed'),magic:true}),
  sap:hit(1.52,{bonus:'Poisoned',steal:.32,magic:true}),
  bloom:help('heal',1.1,{target:'allies',cleanse:true}),
  carapace:help('shield',1.2,{target:'self',...hold('Thorns',1,3)}),
  tremor:hit(1.07,{target:'enemies',effect:dot('Vulnerable',1,2,.8)}),
  grit:help('shield',1.35,{redirect:true}),
  ram:hit(1.63,{effect:dot('Stunned',1,1,.53)}),
  fault:hit(1.84,{bonus:'Vulnerable',effect:dot('Weakened'),range:true}),
  quake:hit(1.28,{target:'enemies',effect:dot('Stunned',1,1,.35)}),
  graft:help('heal',1,{overheal:true,...hold('Thorns')}),
  spark:hit(1.45,{magic:true,range:true,bonus:'Soaked',effect:dot('Shocked')}),
  chain:hit(1.06,{target:'enemies',magic:true,bonus:'Soaked',effect:dot('Shocked',1,2,.75)}),
  tempo:help('heal',.7,{energy:22,...hold('Haste',1,3)}),
  blitz:hit(1.58,{range:true,crit:19,bonus:'Shocked'}),
  rush:hit(1.15,{range:true,self:dot('Haste'),energy:14}),
  overload:hit(2.08,{magic:true,range:true,bonus:'Shocked',consume:'Shocked'}),
  bolt:hit(1.15,{target:'enemies',magic:true,bonus:'Soaked',crit:10}),
  curse:hit(1.32,{magic:true,range:true,effect:dot('Cursed',1,3)}),
  haunt:hit(1.05,{target:'enemies',magic:true,effect:dot('Silenced',1,1,.5)}),
  leech:hit(1.56,{steal:.5,bonus:'Cursed',magic:true}),
  hunt:hit(1.72,{range:true,execute:true,bonus:'Cursed',energy:14}),
  rattle:hit(1.44,{effect:dot('Bleeding',1,3),bonus:'Cursed'}),
  dusk:help('shield',.7,{target:'allies',...hold('Thorns')}),
  shroud:help('heal',1.25,{cleanse:true,...hold('Regeneration')}),
  maw:hit(1.2,{target:'enemies',magic:true,steal:.25,bonus:'Cursed'})
};
const PASSIVES = {
  kindle:['Cinder Heart','Deal 15% more damage to Burning enemies.'],
  ward:['Stand Firm','Start each encounter with a shield worth 12% max health.'],
  surge:['Closing Speed','Gain 12 energy whenever this creature defeats an enemy.'],
  restore:['Afterglow','Healing allies grants a small shield.'],
  venom:['Slow Venom','Poison this creature applies lasts one extra turn.'],
  focus:['Still Sight','Gain 9 percentage points of critical chance.'],
  shell:['Impact Shell','Reduce damage taken in a frontline position by 12%.'],
  flow:['Second Wind','Start each encounter with 18 additional energy.'],
  drain:['Night Appetite','Recover 12% of attack damage as health.'],
  rhythm:['Shared Rhythm','Basic attacks generate 5 additional energy.'],
  balm:['Overflow','Restore 3% max health at the end of each action.'],
  echo:['Static Echo','Gain 10 energy on critical hits.']
};
export const MUTATIONS = {
  mender:['Glimmering Blood','Restore 4% max health at the end of each action.'],
  quick:['Fleet Veins','Take turns 12% faster.'],
  guardian:['Glass Carapace','Start each encounter with an extra shield.'],
  hunger:['Hollow Hunger','Recover 10% of attack damage as health.']
};
// A base creature has a body plan, a paired visual trait and four named moves.
const BASE = [
  ['cinderkit','Cinderkit','Fire','Fighter',0,'fox','ember','Cinder','kit','Carries a coal in its tail to light a path back to the den.','Coal Nip','scorch','Hearth Pounce','pounce','Ninefold Ember','flare','kindle'],
  ['kilnback','Kilnback','Fire','Tank',1,'tortoise','vent','Kiln','back','Lets travelers rest beside the chimney in its clay shell.','Brick Bash','cinderwall','Kiln Guard','boil','Red Clay Steam','rally','ward'],
  ['saffermoth','Saffermoth','Fire','Support',2,'moth','drape','Saffron','moth','Sifts golden wing dust over the burns of other creatures.','Soot Flick','heat','Warmwing','rally','Lantern Flight','spring','restore'],
  ['flarejaw','Flarejaw','Fire','Assassin',3,'drake','crest','Flare','jaw','Opens its radiant jaw only when it has picked a target.','Snapflame','pounce','Cavern Lunge','burst','Searing Rend','hunt','Jaw of the Furnace','surge'],
  ['pyrepillar','Pyrepillar','Fire','Mage',5,'wisp','ring','Pyre','pillar','A ceramic shrine that learned to walk after the last great fire.','Coal Shard','flare','Many Hearths','scorch','Pyre Needle','boil','kindle'],
  ['rillfin','Rillfin','Water','Support',0,'otter','fin','Rill','fin','Weaves river weeds around wounded companions until they mend.','Paddle Slap','spring','Rill Remedy','tide','River Welcome','current','restore'],
  ['velvetide','Velvetide','Water','Tank',1,'ray','drape','Velvet','tide','Its velvet fins fold into a buoyant shelter when the floods rise.','Fin Buffet','bubble','Folded Harbor','tide','Shelter Tide','current','ward'],
  ['poolstilt','Poolstilt','Water','Marksman',2,'heron','plume','Pool','stilt','Can pin a raindrop to a reed with one flick of its beak.','Reed Dart','arrow','Needle Plunge','undertow','Stillwater Aim','freeze','focus'],
  ['icewhorl','Icewhorl','Water','Mage',3,'snail','spiral','Ice','whorl','Keeps an unmelting snowflake tucked in the center of its shell.','Rime Shot','freeze','Cold Spiral','tide','Glacial Annulus','undertow','flow'],
  ['brinegar','Brinegar','Water','Fighter',4,'eel','fin','Brine','gar','Follows water underground by listening to echoes in its teeth.','Brine Bite','undertow','Eddy Grapple','arrow','Slipstream Hook','tide','Riptide Teeth','flow'],
  ['mosskin','Mosskin','Nature','Tank',0,'boar','briar','Moss','kin','Starts quarrels by eating the best part of a hedge first.','Moss Tusk','briar','Hedgebulk','roots','Root Snare','ram','Bramble Trench','shell'],
  ['cloverjack','Cloverjack','Nature','Fighter',1,'hare','clover','Clover','jack','Leaves a four-leaf clover where it lands after a great leap.','Spur Kick','fang','Knee-high Ambush','bloom','Greensward','pounce','balm'],
  ['morelume','Morelume','Nature','Mage',2,'mushroom','cap','Morel','lume','Glows at dusk to coax small insects out from under leaves.','Spore Tap','spore','Murk Spores','sap','Undergrowth Feast','roots','venom'],
  ['sicklewing','Sicklewing','Nature','Assassin',3,'mantis','sickle','Sickle','wing','Sharpens the inner edge of its arms against pines.','Reaping Clip','fang','Needle Sickle','rush','Canopy Drop','hunt','surge'],
  ['arborant','Arborant','Nature','Support',4,'stag','briar','Arbor','ant','Cultivates a tiny orchard on the branches of its antlers.','Branch Sweep','bloom','Wild Orchard','graft','Bark Graft','roots','balm'],
  ['flintlet','Flintlet','Earth','Fighter',0,'armadillo','plate','Flint','let','Polishes its stone scales by rolling down familiar paths.','Flint Roll','ram','Cliff Charge','grit','Stone Brace','fault','shell'],
  ['shalesnap','Shalesnap','Earth','Tank',1,'crab','pincer','Shale','snap','Can crack a river rock and find the seam without looking.','Slate Clack','carapace','Quarry Shell','tremor','Clawquake','quake','ward'],
  ['orebeak','Orebeak','Earth','Marksman',2,'owl','plate','Ore','beak','Drops carefully selected pebbles just ahead of fleeing prey.','Stone Quill','fault','Faultline Shot','arrow','Split Pinion','tremor','focus'],
  ['geodeye','Geodeye','Earth','Mage',3,'golem','crystal','Geode','eye','Sees light reflected in crystals even with its eye shut.','Facet Chip','tremor','Rift Lens','grit','Prism Ward','quake','flow'],
  ['basalisk','Basalisk','Earth','Tank',5,'lizard','obelisk','Basalt','lisk','The first foothills grew around a sleeping one.','Obsidian Bite','grit','Monolith Guard','ram','Continental Slam','quake','shell'],
  ['joltvane','Joltvane','Lightning','Marksman',0,'cat','bolt','Jolt','vane','Bathes in static and objects to being petted backward.','Whisker Ping','spark','Live Whisker','rush','Race the Spark','blitz','echo'],
  ['voltmidge','Voltmidge','Lightning','Mage',1,'dragonfly','ring','Volt','midge','Its wings leave tiny loops of light hanging in humid air.','Wing Static','chain','Copper Arc','spark','Storm Thread','overload','echo'],
  ['thunderib','Thunderib','Lightning','Fighter',2,'ram','bolt','Thunder','rib','Rams storm clouds reflected in puddles and somehow wins.','Rack Clout','rush','Thunder Run','ram','Ridge Collision','bolt','rhythm'],
  ['ionling','Ionling','Lightning','Support',3,'jelly','fin','Ion','ling','Bobs in the air and catches spent bolts in its tentacles.','Static Touch','tempo','Ion Gift','bubble','Conductive Veil','chain','flow'],
  ['skyrivet','Skyrivet','Lightning','Assassin',4,'falcon','sickle','Sky','rivet','Dives straight through the fork of a falling bolt.','Feather Nick','blitz','Rivet Strike','pounce','Eye of the Squall','overload','surge'],
  ['umbuckle','Umbuckle','Dark','Tank',0,'pangolin','plate','Umber','buckle','Hides beneath the shadow of its own folded tail.','Buckle Rake','dusk','Fold the Dark','rattle','Rivet Rake','maw','ward'],
  ['wickerwight','Wickerwight','Dark','Support',1,'effigy','drape','Wicker','wight','Ties a ribbon around the wrist of each friend it remembers.','Wick Jab','shroud','Ribbon Rite','curse','Tallow Seal','dusk','restore'],
  ['ribrook','Ribrook','Dark','Fighter',2,'skeleton','obelisk','Rib','rook','Collects loose ribs and turns them into sensible armor.','Knucklebone','rattle','Carve the Ribs','curse','Grave Mark','hunt','drain'],
  ['gloamstalker','Gloamstalker','Dark','Assassin',3,'hound','crest','Gloam','stalker','Shadows across the ground lengthen as it closes in.','Shadetooth','hunt','Shadow Quarry','leech','Borrowed Breath','haunt','surge'],
  ['nullantern','Nullantern','Dark','Mage',5,'lantern','ring','Null','lantern','Its glass holds the gap between one heartbeat and the next.','Blacklight','curse','Unlight Seal','haunt','Silent Procession','maw','drain']
];
// The entries below use an optional fourth move name to give the stronger signature its own name.
function move(name,template,element,slot) {
  return {name,element,unlock:[1,1,10,30][slot],cost:[0,25,40,75][slot],cooldown:[0,1,2,3][slot],...template};
}
function base(row,index) {
  const [id,name,element,role,rarity,body,trait,stem,tail,story,basic,one,n1,two,n2,three,last,passive] = row;
  const hasSignatureName = passive !== undefined;
  const moves = [
    move(basic,hit(1,{magic:role==='Mage'||role==='Support',range:['Mage','Marksman','Support'].includes(role)}),element,0),
    move(n1,ARC[one],element,1),move(n2,ARC[two],element,2),
    move(hasSignatureName?last:n2+' Unbound',ARC[three],element,3)
  ];
  return {id,name,elements:[element],role,rarity,body,trait,stem,tail,story,moves,passive:hasSignatureName?passive:last,index,
    stats:ROLES[role].map((x,i)=>x+((index*11+i*3)%7)-3+(i===0?(index%5)*2:0))};
}
export const BASE_SPECIES = BASE.map(base);
export const STARTERS = ['cinderkit','rillfin','flintlet'];
export const pairKey = (a,b) => [a,b].sort().join('~');
const COMBINATIONS = hybridNames(BASE_SPECIES);
const authored = {
  'cinderkit~ribrook': {
    story:'A fox skeleton carrying a coal beneath its ribs. Once its bite opens a wound it can follow the warmth through solid stone.',
    name:'Bone Hunt', pattern:'hunt', element:'Dark', bonus:'Bleeding', effect:dot('Bleeding',1,3)
  },
  'brinegar~pyrepillar': {
    story:'Kiln pipes line this river serpent’s back. It forces cold water through them until its whole coil whistles.',
    name:'Boiling Lock',pattern:'boil',element:'Fire',bonus:'Soaked',effect:dot('Burning',1,3)
  },
  'arborant~saffermoth': {
    story:'Moth wings hang from this stag’s antlers like paper lanterns. Their dust gathers where the forest floor has been scorched.',
    name:'Lantern Canopy',pattern:'current',element:'Nature',buff:dot('Regeneration',1,3),overheal:true
  },
  'flintlet~rillfin': {
    story:'A wide river otter with a flintstone shell. It wedges itself against the current to keep wounded companions afloat.',
    name:'Riverstone Rampart',pattern:'grit',element:'Earth',buff:dot('Regeneration',1,3)
  },
  'gloamstalker~thunderib': {
    story:'A ram with the long jaw and silent feet of a night hound. A distant clap is usually the only warning of its charge.',
    name:'Black Ram Charge',pattern:'ram',element:'Lightning',bonus:'Cursed',execute:true
  },
  'geodeye~nullantern': {
    story:'A shuttered lantern took the place of the golem’s head. When it opens, the facets of the golem’s body catch a dark reflection.',
    name:'Lightless Facet',pattern:'haunt',element:'Dark',paired:dot('Vulnerable',1,2,.8)
  },
  'joltvane~mosskin': {
    story:'This short-legged cat carries a thorn hedge under its whiskers. Static runs the length of the hedge during a pounce.',
    name:'Lightning Brambles',pattern:'blitz',element:'Lightning',bonus:'Poisoned',effect:dot('Shocked')
  },
  'icewhorl~saffermoth': {
    story:'A moth drags a luminous shell on silk threads. When it opens its wings, hot dust melts a path for the shell’s cold mist.',
    name:'Cold Wick',pattern:'freeze',element:'Water',bonus:'Burning',paired:dot('Soaked',1,2,.86)
  },
  'kilnback~velvetide': {
    story:'A floating kiln whose sides unfold into fins when the tide rises. It can carry injured creatures on its warm roof.',
    name:'Kiln Harbor',pattern:'bubble',element:'Water',target:'allies',power:.68
  },
  'shalesnap~sicklewing': {
    story:'A quarry crab with sickles that hook through cracks in the stone. It pulls rock slabs down behind a retreating foe.',
    name:'Sickle Fault',pattern:'arrow',element:'Earth',bonus:'Vulnerable',paired:dot('Slowed',1,2,.75)
  },
  'basalisk~voltmidge': {
    story:'The glass in its basalt ridges was melted by a storm. Its wings keep striking the same ground until the glass glows.',
    name:'Glassquake',pattern:'quake',element:'Earth',bonus:'Shocked',paired:dot('Vulnerable',1,2,.75)
  },
  'morelume~wickerwight': {
    story:'Spore lamps glow at the ends of its wicker arms. It hangs them near the graves of creatures it once knew.',
    name:'Ashcap Wake',pattern:'spore',element:'Nature',bonus:'Cursed',paired:dot('Cursed',1,2,.75)
  }
};
const bond = {
  Fire:'Burning',Water:'Soaked',Nature:'Poisoned',Earth:'Vulnerable',Lightning:'Shocked',Dark:'Cursed'
};
const actions = {
  Fire:'brands its prey with embers',Water:'soaks unwary creatures',Nature:'seeds creeping poison',
  Earth:'cracks even well-armored hides',Lightning:'leaves a current running through its foe',Dark:'places a lingering curse'
};
export const SPECIES = Object.fromEntries(BASE_SPECIES.map(x=>[x.id,x]));
export const PAIRINGS = {};
for (const a of BASE_SPECIES) for (const b of BASE_SPECIES.slice(a.index)) {
  const key=pairKey(a.id,b.id);
  if(a===b){PAIRINGS[key]=a.id;continue;}
  const same=a.elements[0]===b.elements[0];
  const dominant={
    'cinderkit~ribrook':'cinderkit','brinegar~pyrepillar':'brinegar','arborant~saffermoth':'arborant',
    'flintlet~rillfin':'rillfin','gloamstalker~thunderib':'thunderib','geodeye~nullantern':'geodeye',
    'joltvane~mosskin':'joltvane','icewhorl~saffermoth':'saffermoth','kilnback~velvetide':'kilnback',
    'shalesnap~sicklewing':'shalesnap','basalisk~voltmidge':'basalisk','morelume~wickerwight':'morelume'
  }[key];
  const [head,partner]=dominant?(dominant===a.id?[a,b]:[b,a]):
    (a.index%2===b.index%2?[b,a]:[a,b]);
  const x=head.elements[0], y=partner.elements[0];
  const name=COMBINATIONS[key];
  const shared = head.role===partner.role;
  const role=shared?head.role:(head.index+partner.index)%2===0?partner.role:head.role;
  const special1={...head.moves[1]};
  const special2={...partner.moves[2]};
  const synergy=partner.moves.find(move=>move.effect)?.effect?.status??bond[y];
  let signature=head.moves[3].kind==='attack'
    ? {...head.moves[3],name:head.stem+' '+partner.stem+' Hunt',bonus:synergy,paired:dot(bond[x],1,2,.55),energy:7}
    : {...head.moves[3],name:head.stem+' '+partner.stem+' Ward',buff:dot(partner.moves[1].buff?.status??'Regeneration',1,2),energy:12};
  const tailored=authored[key];
  if(tailored){
    const {name,element,pattern,story:_story,...effects}=tailored;
    signature=move(name,{...ARC[pattern],...effects},element,3);
  }
  const id='hybrid-'+key.replace('~','-');
  SPECIES[id]={id,name,elements:same?[x]:[x,y],role,rarity:Math.min(5,Math.round((a.rarity+b.rarity)/2)),
    index:a.index*30+b.index,body:head.body,trait:partner.trait,heritage:[head.id,partner.id],stats:head.stats.map((v,i)=>Math.round((v*2+partner.stats[i])/3)),
    moves:[{...head.moves[0],name:head.stem+' Strike'},special1,special2,signature],passive:head.passive,
    story:tailored?.story??'The '+head.name+' posture and '+partner.name+' '+partner.trait+' let it hunt in both habitats. It '+actions[y]+' before following through with '+head.moves[0].name+'.'};
  PAIRINGS[key]=id;
}
export const passiveInfo = id => PASSIVES[id]??MUTATIONS[id];
export const describe = move => {
  const tags = [move.target==='enemies'?'All enemies':move.target==='allies'?'All allies':move.target==='self'?'Self':move.target==='ally'?'One ally':'One enemy'];
  tags.push(move.kind==='attack'?(move.magic?'Magic damage':'Physical damage'):move.kind==='heal'?'Restores health':'Absorbs damage');
  if(move.range&&move.target==='enemy')tags.push('reaches the back line');
  if(move.effect)tags.push((move.effect.chance<1?Math.round(move.effect.chance*100)+'% chance for ':'')+move.effect.status+' for '+move.effect.turns+' turn'+(move.effect.turns===1?'':'s'));
  if(move.buff)tags.push(move.buff.status+' for '+move.buff.turns+' turns');
  if(move.self)tags.push('grants the user '+move.self.status);
  if(move.paired)tags.push('may also apply '+move.paired.status);
  if(move.bonus)tags.push('extra damage against '+move.bonus+' targets');
  if(move.consume)tags.push('consumes '+move.consume);
  if(move.overheal)tags.push('excess healing becomes a shield');
  if(move.redirect)tags.push('redirects the next hit to the caster');
  if(move.cleanse)tags.push('cleanses one hindrance');
  if(move.steal)tags.push('heals for '+Math.round(move.steal*100)+'% of damage');
  if(move.energy)tags.push('restores '+move.energy+' energy');
  if(move.execute)tags.push('stronger against low-health targets');
  if(move.crit)tags.push('+'+move.crit+' percentage points of critical chance');
  return tags.join(' · ');
};
export const DIFFICULTIES = ['Normal','Hard','Heroic','Nightmare','Ascendant'];
const DUNGEON_ROWS = [
  ['briarsteps','Briarstep Ruins','The Old Trail','Sylva, the Root Warden','roots',1,'Nature',['cinderkit','rillfin','mosskin','cloverjack','flintlet','morelume'],'A ring of worn stones breathes beneath the moss.'],
  ['mirrorpool','Mirrorpool Caverns','Flooded Coast','Lady of the Drowned Mirror','mirror',7,'Water',['rillfin','velvetide','poolstilt','brinegar','icewhorl'],'A wet stair leads below the tide line.'],
  ['copperwork','Copperwork Mine','Copper Range','Master of the Fault','shield',12,'Earth',['flintlet','shalesnap','orebeak','geodeye','basalisk'],'Someone has been moving the mine carts at night.'],
  ['tallowcrypt','Tallow Crypt','Moonfen','The Last Pallbearer','curse',18,'Dark',['umbuckle','wickerwight','ribrook','gloamstalker','nullantern'],'Cold candles burn on both sides of every door.'],
  ['saffronkiln','Saffron Kilns','Copper Range','The Furnace Keeper','charge',24,'Fire',['cinderkit','kilnback','saffermoth','flarejaw','pyrepillar'],'All the chimneys breathe at once.'],
  ['weatherpost','Weatherpost Spire','High Ridges','Captain Skywire','shock',31,'Lightning',['joltvane','voltmidge','thunderib','ionling','skyrivet'],'The bell tower rings before each strike.'],
  ['rootvault','Rootvault Glade','Old Wilds','The Thousand-Antler Crown','summon',38,'Nature',['mosskin','cloverjack','morelume','sicklewing','arborant'],'Roots have split an entire hill into staircases.'],
  ['rimesluice','Rimesluice','Flooded Coast','Gullet of the Iceflow','freeze',45,'Water',['icewhorl','brinegar','velvetide','ionling','poolstilt'],'Between the gates the current flows upward.'],
  ['amberfault','Amberfault Keep','Copper Range','The Buried General','retaliate',52,'Earth',['basalisk','geodeye','shalesnap','orebeak','kilnback'],'Amber silhouettes patrol the walls.'],
  ['stormbarrow','Stormbarrow','High Ridges','Six-Flash Roc','mark',60,'Lightning',['skyrivet','joltvane','thunderib','sicklewing','orebeak'],'Weather has worn the graves as smooth as coins.'],
  ['slagchapel','Slag Chapel','Old Wilds','The Wick That Won’t Die','renew',68,'Fire',['pyrepillar','flarejaw','saffermoth','gloamstalker','kilnback'],'Every flame bends toward the far altar.'],
  ['nightweir','Nightweir Temple','Moonfen','The Keeper Between','seal',76,'Dark',['nullantern','ribrook','wickerwight','arborant','brinegar'],'Each bridge leads to a different hour of the same night.']
];
export const DUNGEONS = DUNGEON_ROWS.map(([id,name,region,boss,mechanic,level,element,pool,story],index)=>({id,name,region,boss,mechanic,level,element,pool,story,index}));
export const SLOTS = ['Weapon','Armor','Accessory','Relic','Charm','Artifact'];
export const ITEM_SETS = {
  Campfire:{color:'Fire',stats:{2:{attack:4},3:{crit:5},4:{magic:10}},effect:'kindle'},
  Raincaller:{color:'Water',stats:{2:{resistance:5},3:{healing:10},4:{magic:10}},effect:'restore'},
  Briarpatch:{color:'Nature',stats:{2:{defense:5},3:{health:16},4:{reflection:9}},effect:'venom'},
  Bedrock:{color:'Earth',stats:{2:{health:12},3:{shielding:13},4:{defense:12}},effect:'shell'},
  Livewire:{color:'Lightning',stats:{2:{speed:3},3:{crit:7},4:{energy:6}},effect:'echo'},
  Wakekeeper:{color:'Dark',stats:{2:{resistance:5},3:{lifesteal:7},4:{attack:10}},effect:'drain'}
};
export const VARIANTS = {Shiny:1/500,Alpha:1/250,Anomaly:1/1000};
export const FACILITIES = {
  training:{name:'Training Grounds',stat:'speed',unit:'XP'},
  well:{name:'Essence Well',stat:'magic',unit:'essence'},
  workshop:{name:'Salvage Workshop',stat:'defense',unit:'scrap'}
};
