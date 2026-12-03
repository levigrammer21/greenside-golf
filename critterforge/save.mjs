import {change,initialState,migrate,playerBoard} from './game.mjs?v=1.0.1';
import {hash} from './creatures.mjs';
const MAX_PART=175000;
const requestResult=request=>new Promise((resolve,reject)=>{
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error??Error('Critterforge could not read the device save.'));
});
function localDatabase(){
  const request=indexedDB.open('RecClub.Critterforge',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('players');
  return requestResult(request);
}
async function atomic(db,key,update){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('players','readwrite'), table=tx.objectStore('players'), request=table.get(key);
    let result,error;
    request.onsuccess=()=>{
      try{result=update(request.result);table.put(result,key);}
      catch(e){error=e;tx.abort();}
    };
    tx.oncomplete=()=>resolve(result);
    tx.onabort=()=>reject(error??tx.error??Error('This device could not save Critterforge.'));
  });
}
function block(values,k){
  const out={};
  let slice=[],bytes=0;
  const size=value=>new TextEncoder().encode(value).length;
  for(const entry of Object.entries(values)){
    const n=size(JSON.stringify(entry))+2;
    if(n>=MAX_PART)throw Error('This saved record is too large to synchronize.');
    if(bytes+n>MAX_PART){out[k+'-'+Object.keys(out).length]=JSON.stringify(Object.fromEntries(slice));slice=[];bytes=0;}
    slice.push(entry);bytes+=n;
  }
  if(slice.length)out[k+'-'+Object.keys(out).length]=JSON.stringify(Object.fromEntries(slice));
  return out;
}
export function split(data){
  const {creatures,gear,records,fusions,lifetime,...head}=data;
  const main=JSON.stringify(head);
  if(new TextEncoder().encode(main).length>MAX_PART)throw Error('Finish the current expedition before synchronizing.');
  return {main,...block(creatures,'creatures'),...block(gear,'gear'),...block(records,'records'),...block(fusions,'fusions'),...block(lifetime,'lifetime')};
}
export function join(parts){
  const merged={...JSON.parse(parts.main),creatures:{},gear:{},records:{},fusions:{},lifetime:{}};
  for(const [id,body] of Object.entries(parts))if(id!=='main')Object.assign(merged[id.split('-')[0]],JSON.parse(body));
  return merged;
}
function timeout(p,ms=6500){
  let timer;
  return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Cloud sync timed out.')),ms);})]).finally(()=>clearTimeout(timer));
}
export class ForgeSave{
  constructor(club,onStatus){
    this.club=club;this.uid=club.identity.uid;this.name=club.user.name;
    this.mode=club.offline?'practice':'connecting';
    this.onStatus=onStatus;this.cloud=null;this.local=null;this.anchorAt=null;this.queue=Promise.resolve();this.syncing=null;
    this.dirty=false;this.background=null;this.browserReady=localDatabase();
  }
  get f(){return this.club.f;}
  get state(){return this.local?.state;}
  doc(relative=''){return this.club.doc('cfSaves/'+this.uid+relative);}
  boardRef(uid=this.uid){return this.club.doc('cfPlayers/'+uid);}
  clock(){return this.anchorAt?this.anchorAt.now+Math.max(0,performance.now()-this.anchorAt.monotonic):Date.now();}
  status(value){this.mode=value;this.onStatus?.(value);}
  assertOwner(){if(this.uid!==this.club.identity?.uid)throw Error('Your Rec Club session changed.');}
  async start(){
    this.db=await this.browserReady;
    this.local=await requestResult(this.db.transaction('players').objectStore('players').get(this.uid));
    const hadLocal=!!this.local;
    this.local??={state:initialState(this.clock()),base:0,dirty:false};
    this.local.state=migrate(this.local.state,this.clock());
    if(this.mode==='practice'){this.status('practice');return this.state;}
    try{
      await this.loadCloud(hadLocal);
      if(this.mode==='cloud'&&this.local.dirty)this.schedule(50);
    }catch(e){this.status(e.code==='permission-denied'?'device':'offline');}
    return this.state;
  }
  async loadCloud(hadLocal=true){
    this.assertOwner();
    const top=await timeout(this.f.getDocFromServer(this.doc()));
    const manifest=top.exists()?top.data():null;
    this.cloud=manifest??{rev:0,parts:{},board:''};
    if(manifest){
      if(this.local.base!==manifest.rev||!hadLocal){
        if(this.local.dirty&&hadLocal){this.status('conflict');return;}
        await this.useCloud(manifest);
      }
    }else if(this.local.base>0&&hadLocal){this.status('conflict');return;}
    this.status('cloud');
    this.anchor().catch(()=>{});
    this.publishReceipts(this.state).catch(()=>{});
  }
  async anchor(){
    const ref=this.doc('/clock/now'), started=performance.now();
    await this.f.setDoc(ref,{now:this.f.serverTimestamp()});
    const snap=await timeout(this.f.getDocFromServer(ref));
    const now=snap.data()?.now?.toMillis();
    if(Number.isFinite(now))this.anchorAt={now,monotonic:(started+performance.now())/2};
  }
  async useCloud(manifest=this.cloud){
    if(!manifest?.rev)throw Error('No cloud Critterforge save is available.');
    if(Object.keys(manifest.parts).length>150)throw Error('The cloud save contains too many parts.');
    const rows=await timeout(Promise.all(Object.keys(manifest.parts).map(async key=>{
      const row=await this.f.getDocFromServer(this.doc('/parts/'+key));
      const data=row.data()?.payload;
      if(typeof data!=='string'||String(hash(data))!==manifest.parts[key])throw Error('The cloud save changed while it was loading.');
      return [key,data];
    })));
    const state=migrate(join(Object.fromEntries(rows)),this.clock());
    this.local=await atomic(this.db,this.uid,()=>({state,base:manifest.rev,dirty:false}));
  }
  async restore(){
    await this.queue.catch(()=>{});
    const top=await timeout(this.f.getDocFromServer(this.doc()));
    if(!top.exists())throw Error('No cloud save was found.');
    this.cloud=top.data();
    await this.useCloud();
    this.status('cloud');
  }
  async apply(op, observeBattle){
    const next=this.queue.catch(()=>{}).then(async()=>{
      this.assertOwner();
      const captured=this.local;
      let battle, priorLog;
      this.local=await atomic(this.db,this.uid,stored=>{
        const current=stored??captured;
        if(current.state.rev!==captured.state.rev||current.base!==captured.base)throw Error('A newer save is open on this device. Reopen Critterforge.');
        const now=this.clock();
        const state=migrate(structuredClone(current.state),now);
        // Keep the encounter available for playback when the reducer clears it after a knockout.
        if(observeBattle&&op.type==='battle'){
          battle=state.run?.battle??state.arena?.battle;
          priorLog=new Set(battle?.log);
        }
        change(state,op,now);
        state.rev++;
        return {state,base:current.base,dirty:true};
      });
      const now=this.state;
      if(op.type==='battle'&&!(now.run?.battle??(now.arena?.battle.winner?null:now.arena?.battle)))this.schedule(250);
      else if(!['battle','clock'].includes(op.type))this.schedule();
      if(battle)observeBattle(battle,battle.log.filter(entry=>!priorLog.has(entry)));
      return now;
    });
    this.queue=next;return next;
  }
  schedule(ms=900){
    if(this.mode!=='cloud')return;
    clearTimeout(this.background);
    this.background=setTimeout(()=>this.flush().catch(()=>{}),ms);
  }
  async flush(){
    if(this.mode!=='cloud'||!this.local.dirty)return;
    if(this.syncing)return this.syncing;
    const job=async()=>{
      await this.queue.catch(()=>{});
      this.assertOwner();
      const taken=this.local, snapshot=taken.state;
      const parts=split(snapshot), hashes=Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,String(hash(v))]));
      const board=JSON.stringify(playerBoard(snapshot,this.uid,this.name));
      const boardHash=String(hash(board));
      const next={rev:taken.base+1,parts:hashes,board:boardHash,savedAt:this.f.serverTimestamp()};
      const prior=this.cloud;
      await this.f.runTransaction(this.club.db,async tx=>{
        const remote=(await tx.get(this.doc())).data();
        if((remote?.rev??0)!==taken.base)throw Object.assign(Error('Another device saved first.'),{code:'forge-conflict'});
        for(const [key,payload] of Object.entries(parts))if(hashes[key]!==remote?.parts[key])tx.set(this.doc('/parts/'+key),{payload});
        for(const key of Object.keys(remote?.parts??{}))if(!(key in parts))tx.delete(this.doc('/parts/'+key));
        if(boardHash!==remote?.board){
          const current=JSON.parse(board);
          tx.set(this.boardRef(),{owner:this.uid,name:this.name,stats:current.stats,crest:current.crest,builds:JSON.stringify({companion:current.companion,defense:current.defense})});
        }
        tx.set(this.doc(),next);
      });
      this.cloud={...prior,...next};
      this.local=await atomic(this.db,this.uid,current=>{
        const active=current??taken;
        if(active.base>taken.base)return active;
        return {...active,base:next.rev,dirty:active.state.rev!==snapshot.rev};
      });
      if(this.local.dirty)this.schedule();
      await this.publishReceipts(snapshot).catch(()=>{});
    };
    this.syncing=job().catch(e=>{
      if(e.code==='forge-conflict')this.status('conflict');
      else this.status(e.code==='permission-denied'?'device':'offline');
      throw e;
    }).finally(()=>{this.syncing=null;});
    return this.syncing;
  }
  async reconnect(){
    if(this.mode==='offline'||this.mode==='device'){
      try{await this.loadCloud();}
      catch(e){this.status(e.code==='permission-denied'?'device':'offline');}
    }
    return this.flush();
  }
  async publishReceipts(s){
    const today=Math.floor(this.clock()/86400000);
    const sent=this.sent??=new Set();
    const jobs=[];
    for(const [key,row] of Object.entries(s.outgoingCredits)){
      if(row.day<today-7||row.day>today||sent.has('friend:'+key))continue;
      const ref=this.club.doc('cfCredits/'+row.owner+'/incoming/'+this.uid+'_'+row.day);
      const friend=[this.uid,row.owner].sort().join('_');
      jobs.push(this.f.runTransaction(this.club.db,async t=>{
        const existing=await t.get(ref);
        if(!existing.exists())t.set(ref,{borrower:this.uid,day:row.day,friend});
      }).then(()=>sent.add('friend:'+key)));
    }
    for(const row of s.matches.slice(0,8)){
      if(!row.ranked||row.day!==today||sent.has(row.id))continue;
      const ref=this.club.doc('cfDefenses/'+row.owner+'/results/'+this.uid+'_'+row.id);
      jobs.push(this.f.runTransaction(this.club.db,async t=>{
        if(!(await t.get(ref)).exists())t.set(ref,{challenger:this.uid,name:this.name,victory:!row.won,at:this.f.serverTimestamp()});
      }).then(()=>sent.add(row.id)));
    }
    await Promise.allSettled(jobs);
  }
  async incoming(){
    if(this.mode!=='cloud')return {defenses:[],credits:[]};
    const today=Math.floor(this.clock()/86400000);
    const credits=this.club.collection('cfCredits/'+this.uid+'/incoming');
    const defenses=this.club.collection('cfDefenses/'+this.uid+'/results');
    const [c,d]=await Promise.all([
      this.f.getDocsFromServer(this.f.query(credits,this.f.where('day','>=',today-7),this.f.orderBy('day','desc'),this.f.limit(80))),
      this.f.getDocsFromServer(this.f.query(defenses,this.f.orderBy('at','desc'),this.f.limit(20)))
    ]);
    return {defenses:d.docs.map(x=>x.data()),credits:c.docs.map(x=>({id:x.id,key:x.data().day}))};
  }
  async social(){
    if(this.mode!=='cloud')return [];
    this.assertOwner();
    const coll=this.club.collection('cfPlayers');
    const query=this.f.query(coll,this.f.limit(40));
    const list=await timeout(this.f.getDocsFromServer(query));
    const friends=await this.club.friends().catch(()=>[]);
    const ids=new Set(friends.filter(x=>x.accepted).flatMap(x=>x.ids).filter(id=>id!==this.uid));
    return list.docs.flatMap(row=>{
      try{
        const b=row.data(), content=JSON.parse(b.builds);
        if(row.id===this.uid||!Array.isArray(content.defense)||content.defense.length!==5)return [];
        if(!b.stats||typeof b.name!=='string')return [];
        return [{owner:row.id,name:b.name,stats:b.stats,crest:b.crest??'Hearthcross',friend:ids.has(row.id),...content}];
      }catch{return [];}
    });
  }
}
