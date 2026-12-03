import assert from 'node:assert/strict';
import {test} from 'node:test';
import {initializeApp,deleteApp} from 'firebase/app';
import {connectAuthEmulator,createUserWithEmailAndPassword,getAuth} from 'firebase/auth';
import * as f from 'firebase/firestore';
import {IDBFactory} from 'fake-indexeddb';
import {ForgeSave} from '../save.mjs';
import {command} from '../game.mjs';

const project=process.env.GCLOUD_PROJECT;
const firestore=process.env.FIRESTORE_EMULATOR_HOST;
const authServer=process.env.FIREBASE_AUTH_EMULATOR_HOST;
if(!project?.startsWith('demo-')||!firestore||!authServer)throw Error('Run this test with the local Firebase emulators and a demo project.');
const [host,port]=firestore.split(':');
const root='greenside/platform';
const demoSeed='10000000-0000-4000-8000-00000000000';
function context(){
  const save=globalThis.indexedDB;
  globalThis.indexedDB=new IDBFactory();
  return ()=>{globalThis.indexedDB=save;};
}
function clientFor(club,onStatus){
  const restore=context();
  try{return new ForgeSave(club,onStatus);}
  finally{restore();}
}
async function signup(name,n){
  const app=initializeApp({apiKey:'demo-critterforge',projectId:project,appId:'1:123456789:web:'+n},name);
  const auth=getAuth(app);
  connectAuthEmulator(auth,'http://'+authServer,{disableWarnings:true});
  const db=f.getFirestore(app);
  f.connectFirestoreEmulator(db,host,Number(port));
  const {user}=await createUserWithEmailAndPassword(auth,name.toLowerCase()+'@example.test','demo-password-123');
  const doc=path=>f.doc(db,root+'/'+path), collection=path=>f.collection(db,root+'/'+path);
  const lower=name.toLowerCase(),profile={id:user.uid,name,lower,outfit:{},sound:true,favorites:[],seen:{},featured:'',updated:0};
  const b=f.writeBatch(db);
  b.set(doc('handles/'+lower),{id:user.uid,name});
  b.set(doc('accounts/'+user.uid),profile);
  b.set(doc('people/'+user.uid),{id:user.uid,name,lower,featured:''});
  await b.commit();
  return {app,db,f,doc,collection,identity:{uid:user.uid},user:profile,offline:false,
    async friends(){
      const friends=await f.getDocsFromServer(f.query(collection('friends'),f.where('ids','array-contains',user.uid)));
      return friends.docs.map(row=>row.data());
    }};
}
function operation(save,type,detail){return save.apply(command(type,detail));}
async function finish(save){
  for(let turn=0;save.state.run?.battle||save.state.arena?.battle&&!save.state.arena.battle.winner;turn++){
    assert.ok(turn<401,'battle did not resolve');
    await operation(save,'battle',{auto:true});
  }
}
async function clear(save){
  for(let step=0;!save.state.run.closed;step++){
    assert.ok(step<12,'dungeon did not resolve');
    const run=save.state.run;
    if(run.tame)await operation(save,'tame',{value:run.tame.first?'free':'skip'});
    const next=run.rooms.find(room=>room.id===run.room).next.map(id=>run.rooms.find(room=>room.id===id));
    const choice=next.find(room=>room.kind==='shrine')??next[0];
    await operation(save,'room',{id:choice.id});
    await finish(save);
  }
}

test('two signed-in members sync saves, borrow an offline companion and exchange Arena and leaderboard results',async()=>{
  const [alice,bob]=await Promise.all([signup('EmberScout','a'),signup('RillKeeper','b')]);
  const clients=[];
  const open=async club=>{
    const c=clientFor(club);clients.push(c);await c.start();assert.equal(c.mode,'cloud');
    await c.anchor();return c;
  };
  try{
    const [a,b]=await Promise.all([open(alice),open(bob)]);
    const uidA=alice.identity.uid,uidB=bob.identity.uid;
    const friendship=[uidA,uidB].sort().join('_');
    await f.setDoc(alice.doc('friends/'+friendship),{ids:[uidA,uidB],from:uidA,to:uidB,names:{[uidA]:alice.user.name,[uidB]:bob.user.name},accepted:false,updated:0});
    await f.updateDoc(bob.doc('friends/'+friendship),{accepted:true,updated:1});

    await operation(a,'starter',{id:'cinderkit'});
    await operation(b,'starter',{id:'rillfin'});
    await operation(b,'companion',{id:b.state.party[0]});
    await operation(b,'defense',{seat:0,id:b.state.party[0]});
    await Promise.all([a.flush(),b.flush()]);

    const published=(await a.social()).find(x=>x.owner===uidB);
    assert.equal(published.friend,true);
    assert.equal(published.companion.creature.species,'rillfin');
    assert.equal(published.defense[0].creature.species,'rillfin');
    await f.disableNetwork(bob.db);

    const third=await open(alice);
    assert.equal(third.state.party[0],a.state.party[0]);
    await operation(a,'begin',{id:'briarsteps',tier:0,seed:demoSeed+'1',borrow:{...published.companion,owner:uidB,name:published.name}});
    await clear(a);
    assert.equal(a.state.run.closed,'victory');
    await operation(a,'exitRun');
    await a.flush();
    await operation(third,'settings',{id:'speed',value:3});
    await assert.rejects(third.flush(),/Another device saved first/);
    assert.equal(third.mode,'conflict');
    await third.restore();
    assert.equal(third.state.stats.clears,1);
    assert.equal(third.state.settings.speed,1);

    await operation(a,'arenaStart',{opponent:published,ranked:true,seed:demoSeed+'2'});
    await finish(a);
    assert.equal(a.state.matches.length,1);
    assert.equal(a.state.matches[0].ranked,true);
    await operation(a,'arenaExit');
    await a.flush();

    await f.enableNetwork(bob.db);
    const incoming=await b.incoming();
    assert.equal(incoming.credits.length,1);
    assert.equal(incoming.defenses.length,1);
    assert.equal(incoming.defenses[0].challenger,uidA);
    await operation(b,'creditClaim',{receipts:incoming.credits});
    await operation(b,'creditClaim',{receipts:incoming.credits});
    assert.equal(b.state.friendTokens,1);
    await b.flush();

    const ladder=(await b.social()).find(x=>x.owner===uidA);
    assert.equal(ladder.stats.clears,1);
    assert.equal(ladder.stats.rating,a.state.rating);
    assert.equal(ladder.stats.difficulty,1);

    await assert.rejects(f.getDocFromServer(alice.doc('cfSaves/'+uidB)),{code:'permission-denied'});
    await assert.rejects(f.setDoc(alice.doc('cfSaves/'+uidB+'/parts/main'),{payload:'{}'}),{code:'permission-denied'});
    await assert.rejects(f.updateDoc(alice.doc('cfPlayers/'+uidB),{name:'Other'}),{code:'permission-denied'});
  }finally{
    for(const save of clients){clearTimeout(save.background);await save.syncing?.catch(()=>{});save.db?.close();}
    await Promise.all([deleteApp(alice.app),deleteApp(bob.app)]);
  }
});

test('a local expedition from the original schema can finish and report its final animation',async()=>{
  const {command,change,initialState}=await import('../game.mjs');
  const state=initialState(0);
  change(state,command('starter',{id:'cinderkit',seed:'migration-starter'}));
  change(state,command('begin',{id:'briarsteps',tier:0,seed:'migration-run'}));
  const firstRoom=state.run.rooms.find(room=>room.kind==='fight');
  change(state,command('room',{id:firstRoom.id}));
  const actor=state.run.battle.units.find(unit=>unit.side==='you');
  actor.stats.accuracy=1000;
  state.run.battle.actor=actor.id;
  const enemy=state.run.battle.units.find(unit=>unit.side==='enemy');
  enemy.hp=1;
  state.schema=1;delete state.lifetime;
  const uid='migration-player';
  const club={identity:{uid},user:{name:'Practice'},offline:true};
  const store=clientFor(club);
  const db=await store.browserReady;
  const seed=db.transaction('players','readwrite');
  seed.objectStore('players').put({state,base:0,dirty:false},uid);
  await new Promise((resolve,reject)=>{seed.oncomplete=resolve;seed.onabort=reject;});
  await store.start();
  let report;
  await store.apply(command('settings',{id:'battle',value:true}));
  await store.apply(command('battle',{auto:true}),(battle,events)=>{report={battle,events};});
  assert.equal(store.state.run.battle,null);
  assert.equal(store.state.lifetime[actor.id].battles,1);
  assert.equal(report.battle.winner,'you');
  assert.ok(report.events.some(event=>event.id===enemy.id&&event.impact&&event.amount===1));
  db.close();
});
