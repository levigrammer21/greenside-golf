import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BASE_SPECIES,DIFFICULTIES,DUNGEONS,ELEMENTS,PAIRINGS,STARTERS,SPECIES,SLOTS,STATS,VARIANTS,pairKey,passiveInfo} from './content.mjs';
import {attributes,breakthrough,breakthroughCost,creature,equipment,fuse,gearValues,giveXp,inheritedOdds,potential,random,xpNeeded} from './creatures.mjs';
import {act,auto,available,bossHint,elemental,startBattle,targets,unit} from './combat.mjs';
import {change,dungeonOpen,initialState,layout,migrate,OFFLINE_CAP,reservePreview} from './game.mjs';
import {join,split} from './save.mjs';
import {battlePace,battlePosition,battleTurn} from './battle-scene.mjs';

const apply=(s,type,op={},now=0)=>change(s,{type,seed:type+'-seed',...op},now);
const setup=id=>apply(initialState(0),'starter',{id,seed:id+'-seed'});
const newCreature=(species,id,level=1)=>creature(species,id,random(id),level);
const add=(s,c)=>{s.creatures[c.id]=c;return c;};
function battleToEnd(s){
  for(let n=0;n<405&&s.run?.battle;n++)apply(s,'battle',{auto:true});
  assert.equal(s.run.battle,null);
}
function firstClear(starter,index=0){
  const s=setup(starter);
  apply(s,'begin',{id:'briarsteps',tier:0,seed:'run-'+index});
  for(let i=0;i<25&&!s.run.closed;i++){
    if(s.run.tame)apply(s,'tame',{value:'free'});
    const r=s.run, choices=r.rooms.find(x=>x.id===r.room).next.map(id=>r.rooms.find(x=>x.id===id));
    if(s.potions&&Object.values(r.carry).some(x=>x.hp<55))apply(s,'potion');
    const choice=choices.find(x=>x.kind==='shrine')??choices.find(x=>x.kind==='treasure')??choices[0];
    apply(s,'room',{id:choice.id});
    battleToEnd(s);
  }
  return s;
}

test('the registry contains five base species per element, 435 hybrids and all 465 unordered recipes',()=>{
  assert.equal(BASE_SPECIES.length,30);
  assert.equal(Object.keys(SPECIES).length,465);
  assert.equal(new Set(Object.values(SPECIES).map(x=>x.name)).size,465);
  assert.equal(Object.keys(PAIRINGS).length,465);
  for(const element of Object.keys(ELEMENTS))assert.equal(BASE_SPECIES.filter(x=>x.elements.includes(element)).length,5);
  for(const a of BASE_SPECIES)for(const b of BASE_SPECIES){
    const id=PAIRINGS[pairKey(b.id,a.id)];
    const spec=SPECIES[id];
    assert.ok(spec);
    if(a===b)assert.equal(id,a.id);
    else assert.deepEqual([...spec.heritage].sort(),[a.id,b.id].sort());
    assert.ok(passiveInfo(spec.passive));
    assert.equal(spec.stats.length,STATS.length);
    assert.deepEqual(spec.moves.map(x=>x.unlock),[1,1,10,30]);
    assert.ok(spec.moves.every(x=>x.name&&x.kind&&x.power>0&&ELEMENTS[x.element]));
  }
});
test('every dungeon has a boss mechanic, a reachable boss and a base creature encounter pool',()=>{
  assert.equal(DUNGEONS.length,12);
  assert.equal(DIFFICULTIES.length,5);
  const obtainable=new Set();
  for(const d of DUNGEONS){
    assert.ok(bossHint(d.mechanic).name);
    for(const id of d.pool)obtainable.add(id);
    for(let tier=0;tier<5;tier++){
      const r=layout('validation-'+d.index,d.index,tier);
      const known=new Set([r[0].id]);
      for(const room of r)if(known.has(room.id))for(const to of room.next)known.add(to);
      assert.ok(known.has(r.at(-1).id));
      assert.equal(r.at(-1).kind,'boss');
    }
  }
  assert.equal(obtainable.size,30);
});
test('all starters can clear the introductory dungeon and unlock the next dungeon and Hard',()=>{
  for(const id of STARTERS){
    const trials=Array.from({length:20},(_,i)=>firstClear(id,i));
    const wins=trials.filter(s=>s.run.closed==='victory');
    assert.ok(wins.length>=17,id+' cleared '+wins.length+' of 20');
    for(const s of wins){
      assert.ok(s.stats.tames>=1);
      assert.ok(dungeonOpen(s,DUNGEONS[0],1));
      assert.ok(dungeonOpen(s,DUNGEONS[1],0));
    }
  }
});
test('ordinary taming keeps encounter identity, variants, natural rolls and does not pay twice',()=>{
  const s=setup('cinderkit');
  apply(s,'begin',{id:'briarsteps',tier:0,seed:'intro'});
  const opening=s.run.rooms.find(x=>x.kind==='fight');
  apply(s,'room',{id:opening.id});
  const original=structuredClone(s.run.enemies[0]);
  battleToEnd(s);
  assert.equal(s.run.tame.first,true);
  apply(s,'tame',{value:'free'});
  const recruited=s.creatures[original.id];
  assert.deepEqual(recruited.natural,original.natural);
  assert.deepEqual(recruited.variants,original.variants);
  assert.ok(s.run.team.includes(original.id));
  assert.throws(()=>apply(s,'tame',{value:'free'}),/no creature/);
  assert.equal(s.stats.tames,1);
});
test('a saved mid-battle dungeon resumes deterministically with the same loot and tame roll',()=>{
  const s=setup('cinderkit');
  apply(s,'begin',{id:'briarsteps',tier:0,seed:'resume'});
  apply(s,'room',{id:s.run.rooms.find(x=>x.kind==='fight').id});
  apply(s,'battle',{auto:true});
  const recovered=migrate(join(split(s)),0);
  assert.deepEqual(recovered,s);
  battleToEnd(s);battleToEnd(recovered);
  assert.deepEqual(recovered,s);
});
test('fusions consume the chosen parents once, return gear and always create a level 1 fused creature',()=>{
  const s=setup('flintlet'), a=add(s,newCreature('cinderkit','a',30)), b=add(s,newCreature('ribrook','b',30));
  a.variants=['Alpha'];b.variants=['Alpha','Shiny'];
  assert.equal(inheritedOdds(a,b,'Alpha'),.60);
  assert.equal(inheritedOdds(a,b,'Shiny'),.25);
  assert.equal(inheritedOdds(a,b,'Anomaly'),VARIANTS.Anomaly);
  const item=equipment('heirloom',1);s.gear[item.id]=item;a.gear[item.slot]=item.id;
  a.locked=true;
  assert.throws(()=>apply(s,'fuse',{id:'a',second:'b'}),/unlocked/);
  a.locked=false;
  s.party[2]=a.id;s.defense[0]=b.id;s.companion=a.id;
  apply(s,'fuse',{id:'a',second:'b',seed:'child'});
  const c=s.creatures.child;
  assert.equal(SPECIES[c.species].name,'Marrowfox');
  assert.equal(c.level,1);
  assert.equal(c.fused,true);
  assert.equal(s.creatures.a,undefined);
  assert.equal(s.creatures.b,undefined);
  assert.equal(s.party[2],null);
  assert.equal(s.defense[0],null);
  assert.equal(s.companion,null);
  assert.equal(s.gear.heirloom,item);
  assert.equal(s.fusions[pairKey(a.species,b.species)].count,1);
  assert.throws(()=>apply(s,'fuse',{id:'a',second:'b'}),/no longer/);
  c.level=30;
  const d=add(s,newCreature('cinderkit','d',30));
  assert.throws(()=>fuse(c,d,'repeat',random('repeat')),/unfused/);
  assert.equal(fuse(a,d,'same',random('same')).species,a.species);
  for(const k of Object.keys(VARIANTS))assert.ok(inheritedOdds(a,d,k)>0);
  assert.ok(STATS.every((_,i)=>Number.isFinite(c.natural[i])));
});
test('every registered hybrid and same-species recipe can actually produce its declared creature',()=>{
  for(const a of BASE_SPECIES)for(const b of BASE_SPECIES.slice(a.index)){
    const x=newCreature(a.id,'a-'+a.id,30), y=newCreature(b.id,'b-'+b.id,30), seed=pairKey(a.id,b.id);
    assert.equal(fuse(x,y,seed,random(seed)).species,PAIRINGS[seed]);
  }
});
test('all nine essence breakthroughs permit level 100 and dual element costs add up',()=>{
  const hybrid=PAIRINGS[pairKey('cinderkit','rillfin')];
  const c=newCreature(hybrid,'journey');
  const pool=Object.fromEntries(Object.keys(ELEMENTS).map(el=>[el,10000]));
  giveXp(c,1e8);
  let count=0;
  while(c.level<100){
    const expense=breakthroughCost(c);
    assert.equal(Object.keys(expense).length,2);
    breakthrough(c,pool);count++;
  }
  assert.equal(c.level,100);
  assert.equal(c.xp,0);
  assert.equal(count,9);
});
test('combat targeting, manual and automatic resolution, elemental defense and seeded turns',()=>{
  const a=newCreature('cinderkit','a',30), x=newCreature('mosskin','x',30), y=newCreature('rillfin','y',30);
  const b=startBattle([unit(a,'you',0)],[unit(x,'enemy',0),unit(y,'enemy',2)],'test',2);
  const u=b.units.find(x=>x.id==='a');
  assert.deepEqual(targets(b,u,SPECIES[a.species].moves[0]).map(x=>x.id),['x']);
  assert.deepEqual(targets(b,u,SPECIES[a.species].moves[1]).map(x=>x.id),['x','y']);
  assert.equal(elemental('Fire',['Nature','Water']),1.02);
  const active=b.units.find(u=>u.id===b.actor);
  const target=targets(b,active,SPECIES[active.species].moves[0])[0];
  assert.ok(available(active,0));
  act(b,0,target.id);
  const copy=structuredClone(b);
  for(let i=0;i<400&&!b.winner;i++)auto(b);
  for(let i=0;i<400&&!copy.winner;i++)auto(copy);
  assert.deepEqual(b,copy);
  assert.ok(b.winner);
});
test('reserve payout is capped at 12 hours and an immediate retry grants zero extra XP',()=>{
  const s=setup('cinderkit'), c=add(s,newCreature('rillfin','reserve'));
  apply(s,'reserveAssign',{id:'training',seat:0,value:c.id});
  const early=reservePreview(s,'training',OFFLINE_CAP), late=reservePreview(s,'training',OFFLINE_CAP*6);
  assert.deepEqual(early,late);
  apply(s,'reserveClaim',{id:'training'},OFFLINE_CAP*6);
  const before=structuredClone(c);
  apply(s,'reserveClaim',{id:'training'},OFFLINE_CAP*6);
  assert.deepEqual(c,before);
  assert.ok(c.level>1);
  assert.throws(()=>apply(s,'party',{seat:1,id:c.id}),/Reserve/);
});
test('all equipment slots equip, transfer safely and preserve their rolls on upgrade',()=>{
  const s=setup('cinderkit'), c=s.creatures['cinderkit-seed'];c.level=55;
  const d=add(s,newCreature('cinderkit','other',55));
  s.gold=100000;s.scrap=100000;
  const items={};
  for(let i=0;Object.keys(items).length<SLOTS.length&&i<100;i++){
    const item=equipment('gear-'+i,2,1);items[item.slot]=item;
  }
  assert.equal(Object.keys(items).length,6);
  for(const item of Object.values(items)){
    s.gear[item.id]=item;
    apply(s,'equip',{id:item.id,creature:c.id});
    const before=structuredClone(item);
    apply(s,'upgrade',{id:item.id});
    assert.deepEqual(item.main,before.main);
    assert.deepEqual(item.bonus,before.bonus);
  }
  assert.equal(Object.keys(c.gear).length,6);
  const transfer=items.Weapon;
  apply(s,'equip',{id:transfer.id,creature:d.id});
  assert.equal(d.gear.Weapon,transfer.id);
  assert.equal(c.gear.Weapon,undefined);
  assert.throws(()=>apply(s,'salvage',{ids:[transfer.id]}),/unequip/);
});
test('Arena and borrowed snapshots retain identity with distinct normalization limits',()=>{
  const c=newCreature('cinderkit','a',100), item=equipment('ava',80,4);
  item.upgrade=15;c.gear[item.slot]=item.id;
  const raw=attributes(c,{ava:item}), arena=attributes(c,{ava:item},50);
  assert.equal(arena.level,50);
  assert.ok(raw.stat.health>arena.stat.health);
  assert.ok(Object.values(gearValues(item,50))[0]<Object.values(gearValues(item))[0]);
  const s=setup('rillfin');
  apply(s,'begin',{id:'briarsteps',tier:0,seed:'borrowtest',borrow:{owner:'trainer',creature:c,gear:{ava:item}}});
  apply(s,'room',{id:s.run.rooms.find(x=>x.kind==='fight').id});
  const borrowed=s.run.battle.units.find(u=>u.id==='friend-trainer');
  assert.equal(borrowed.level,11);
  assert.equal(c.level,100);
  assert.equal(borrowed.species,c.species);
});
test('natural quality retains meaningful variation with stable rolls',()=>{
  const samples=Array.from({length:600},(_,i)=>potential(newCreature('mosskin','my-seed-'+i)));
  assert.ok(samples.some(x=>x<93));
  assert.ok(samples.some(x=>x>112));
  assert.equal(xpNeeded(40)>xpNeeded(10),true);
});

test('variant inheritance is independent and natural potential is blended element by element',()=>{
  const a=newCreature('cinderkit','inherit-a',30), b=newCreature('ribrook','inherit-b',30);
  a.variants=['Shiny','Alpha'];b.variants=['Alpha','Anomaly'];b.mutation='quick';
  const total={Shiny:0,Alpha:0,Anomaly:0};
  for(let n=0;n<4000;n++){
    const seed='inheritance-sample-'+n, fused=fuse(a,b,'fused',random(seed));
    const fresh=creature(fused.species,'fresh',random(seed));
    for(const [i,stat] of fused.natural.entries()){
      const expected=fresh.natural[i]*.65+(a.natural[i]+b.natural[i])*.175;
      assert.ok(Math.abs(stat-expected)<.00011);
    }
    for(const variant of fused.variants)total[variant]++;
    assert.equal(fused.mutation,fused.variants.includes('Anomaly')?'quick':null);
  }
  assert.ok(Math.abs(total.Shiny/4000-.25)<.031);
  assert.ok(Math.abs(total.Alpha/4000-.60)<.031);
  assert.ok(Math.abs(total.Anomaly/4000-.25)<.031);
});

test('all base and hybrid moves resolve on a valid target with finite combat state',()=>{
  const effects=new Set();
  for(const spec of Object.values(SPECIES)){
    const actor=newCreature(spec.id,'actor',100);
    const a=unit(actor,'you',0);
    const ally=unit(newCreature('rillfin','ally',100),'you',2);
    const enemy=unit(newCreature('mosskin','dummy',100),'enemy',0);
    ally.hp=Math.floor(ally.stats.health*.54);
    for(const [slot,move] of spec.moves.entries()){
      const b=startBattle([structuredClone(a),structuredClone(ally)],[structuredClone(enemy)],spec.id+'-'+slot,4);
      b.actor=a.id;
      const source=b.units.find(x=>x.id===a.id);
      source.energy=100;
      const valid=targets(b,source,move);
      assert.ok(valid.length,spec.name+' '+move.name+' needs a legal target');
      act(b,slot,valid.at(-1).id);
      for(const effect of [move.effect,move.buff,move.self,move.paired])if(effect)effects.add(effect.status);
      for(const u of b.units){
        assert.ok(Number.isFinite(u.hp)&&u.hp>=0&&u.hp<=u.stats.health);
        assert.ok(Number.isFinite(u.energy)&&u.energy>=0&&u.energy<=100);
      }
      assert.ok(b.log.some(x=>x.text.includes(move.name)));
    }
  }
  for(const status of ['Burning','Soaked','Poisoned','Bleeding','Frozen','Shocked','Weakened','Vulnerable','Silenced',
    'Taunted','Regeneration','Haste','Slowed','Thorns','Stunned','Cursed'])assert.ok(effects.has(status),status+' must exist in a moveset');
});

test('the old save migrates with battle wins, claimed credits, owned creatures and existing inventory',()=>{
  const s=setup('rillfin');
  s.schema=1;s.stats.battles=7;s.creditDay=10;s.creditsSeen=['borrower-a'];
  delete s.stats.battlesWon;delete s.lifetime;delete s.creditClaims;delete s.offense;delete s.wardrobe;
  const migrated=migrate(s,0);
  assert.equal(migrated.stats.battlesWon,7);
  assert.deepEqual(migrated.creatures,s.creatures);
  assert.deepEqual(migrated.creditClaims,{10:['borrower-a']});
  apply(migrated,'creditClaim',{receipts:[{id:'borrower-a',key:10},{id:'borrower-b',key:10}]},10*86400000);
  assert.equal(migrated.friendTokens,1);
});

test('a prepared party can defeat all sixty campaign and difficulty bosses',()=>{
  const party=['flarejaw','velvetide','arborant','orebeak','voltmidge'];
  for(const dungeon of DUNGEONS)for(let tier=0;tier<5;tier++){
    const s=initialState(0), level=Math.min(100,dungeon.level+tier*10+(tier>=3?6:3));
    for(const [i,id] of party.entries()){
      const c=add(s,creature(id,id,random(id),level));
      s.party[i]=id;
      for(let j=0;j<100&&Object.keys(c.gear).length<6;j++){
        const item=equipment(id+'-item-'+j,Math.max(1,level-3),tier+1);
        if(item.rarity<tier||c.gear[item.slot])continue;
        item.upgrade=tier*2+3;s.gear[item.id]=item;c.gear[item.slot]=item.id;
      }
    }
    for(const d of DUNGEONS)for(let i=0;i<5;i++)s.cleared[d.id+':'+i]=1;
    s.potions=3;
    apply(s,'begin',{id:dungeon.id,tier,seed:dungeon.id+'-'+tier});
    for(let i=0;i<10&&!s.run.closed;i++){
      if(s.run.tame)apply(s,'tame',{value:'skip'});
      if(s.potions&&Object.values(s.run.carry).reduce((n,x)=>n+x.hp,0)/5<level*4.8)apply(s,'potion');
      const room=s.run.rooms.find(room=>room.id===s.run.room), path=room.next.map(id=>s.run.rooms.find(x=>x.id===id));
      const next=path.find(x=>x.kind==='shrine')??path.find(x=>['treasure','merchant','event','secret'].includes(x.kind))??path[0];
      apply(s,'room',{id:next.id});battleToEnd(s);
    }
    assert.equal(s.run.closed,'victory',dungeon.name+' '+DIFFICULTIES[tier]);
  }
});

test('battle playback uses the real move and damage for a final knockout',()=>{
  const caster=unit(newCreature('cinderkit','flame',30),'you',0);
  const enemy=unit(newCreature('mosskin','moss',1),'enemy',0);
  caster.energy=100;caster.stats.accuracy=1000;caster.stats.crit=100;enemy.hp=1;
  const battle=startBattle([caster],[enemy],'knockout');
  battle.actor=caster.id;
  const before=structuredClone(battle);
  act(battle,1,enemy.id);
  const turn=battleTurn(before,battle,battle.log);
  assert.equal(turn.move.name,'Hearth Pounce');
  assert.equal(turn.style,'spell');
  assert.equal(turn.actor.id,caster.id);
  assert.equal(turn.winner,'you');
  assert.deepEqual(turn.targets,[enemy.id]);
  assert.ok(turn.impacts.some(hit=>hit.id===enemy.id&&hit.amount===1));
  assert.equal(turn.units.find(x=>x.id===enemy.id).hp,0);
});

test('standard playback is slower than quick and fast, with room for the impact at each speed',()=>{
  const durations=[1,2,3].map(speed=>{const p=battlePace(speed);return p.length+p.gap;});
  assert.ok(durations[0]>2000&&durations[0]>durations[1]&&durations[1]>durations[2]&&durations[2]>800);
  assert.equal(battlePace(undefined).value,1);
  for(const side of ['you','enemy'])for(let seat=0;seat<5;seat++){
    assert.ok(battlePosition({side,seat},5).every(pos=>pos>=10&&pos<=90));
  }
});
