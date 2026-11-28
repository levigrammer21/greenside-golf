import {action, gardenSnapshot, newGarden, CROPS} from './garden-core.mjs?v=1.1.0';

const withTimeout = (job, ms=5000) => {
  let id;
  return Promise.race([job,new Promise((_,reject)=>{id=setTimeout(()=>reject(Error('Garden sync timed out.')),ms);})])
    .finally(()=>clearTimeout(id));
};
const opFor = (type,detail={}) => ({...detail,type,at:Date.now(),id:crypto.randomUUID()});

export class GardenStore {
  constructor(club) {
    this.club=club;
    this.uid=club.identity.uid;
    this.name=club.user.name;
    this.key='recclub:backyard:local:'+this.uid;
    this.cacheKey='recclub:backyard:cloud:'+this.uid;
    this.mode=club.offline?'practice':'connecting';
    this.garden=null;
    this.queue=Promise.resolve();
  }

  get f() { return this.club.f; }
  get db() { return this.club.db; }
  doc(path) { return this.club.doc(path); }
  saveRef() { return this.doc('backyardSaves/'+this.uid); }
  sceneRef(owner=this.uid) { return this.doc('backyardGardens/'+owner); }

  readLocal() {
    const json=localStorage.getItem(this.key);
    return json ? JSON.parse(json) : newGarden(Date.now(),this.uid);
  }
  persistLocal(garden) { localStorage.setItem(this.key,JSON.stringify(garden)); }
  rememberCloud(garden) {
    try { localStorage.setItem(this.cacheKey,JSON.stringify(garden)); } catch {}
  }

  async start() {
    if (this.mode==='practice') return this.garden=this.readLocal();
    try {
      const saved=await withTimeout(this.f.getDocFromServer(this.saveRef()));
      this.garden=saved.exists()?saved.data():this.readLocal();
      this.mode='cloud';
      if(saved.exists())this.rememberCloud(this.garden);
    } catch (error) {
      const cached=localStorage.getItem(this.cacheKey);
      this.mode=error.code==='permission-denied'&&!cached?'device':'disconnected';
      this.garden=cached?JSON.parse(cached):this.readLocal();
    }
    return this.garden;
  }
  assertSession() {
    if (this.uid!==this.club.identity?.uid) throw Error('Your Rec Club session has changed.');
  }
  assertCloud() {
    this.assertSession();
    if (this.mode!=='cloud') throw Error('This feature needs a synced Rec Club garden.');
  }
  write(tx,garden) {
    tx.set(this.saveRef(),garden);
    tx.set(this.sceneRef(),gardenSnapshot(garden,this.uid,this.name));
  }
  sequential(job) {
    const next=this.queue.catch(()=>{}).then(()=>{this.assertSession();return job();});
    this.queue=next;
    return next;
  }
  async mutate(type, detail) {
    const op=opFor(type,detail);
    return this.sequential(async()=>{
      if (this.mode==='disconnected') throw Error('Reconnect to edit your cloud garden.');
      if (this.mode==='cloud') {
        const result=await this.f.runTransaction(this.db,async tx=>{
          const saved=await tx.get(this.saveRef());
          const outcome=action(saved.exists()?saved.data():this.readLocal(),op);
          this.write(tx,outcome.garden);
          return outcome;
        });
        this.garden=result.garden;
        this.rememberCloud(this.garden);
        return result;
      }
      const commit=()=>{
        const result=action(this.readLocal(),op);
        this.persistLocal(result.garden);
        this.garden=result.garden;
        return result;
      };
      return navigator.locks ? navigator.locks.request(this.key,commit) : commit();
    });
  }

  watch(callback) {
    if (this.mode!=='cloud') return ()=>{};
    return this.f.onSnapshot(this.saveRef(),snap=>{
      const remote=snap.data();
      if (remote && remote.rev>(this.garden?.rev??-1)) {
        this.garden=remote;
        this.rememberCloud(remote);
        callback(remote);
      }
    },()=>{});
  }
  async friends() {
    this.assertCloud();
    return (await this.club.friends()).filter(f=>f.accepted).map(f=>{
      const uid=f.ids.find(id=>id!==this.uid);
      return {uid,name:f.names?.[uid]||'Friend'};
    });
  }
  async visit(uid) {
    this.assertCloud();
    return (await withTimeout(this.f.getDoc(this.sceneRef(uid)))).data() || null;
  }
  async exchanges() {
    this.assertCloud();
    const collection=this.club.collection('backyardExchanges');
    const result=await Promise.all(['from','to'].map(key=>withTimeout(this.f.getDocs(
      this.f.query(collection,this.f.where(key,'==',this.uid))
    ))));
    return result.flatMap(s=>s.docs.map(d=>({id:d.id,...d.data()})))
      .filter(x=>x.status==='open'||(x.from===this.uid&&['accepted','declined'].includes(x.status)))
      .sort((a,b)=>b.updated-a.updated);
  }
  async send(to, seed, want) {
    this.assertCloud();
    const op=opFor('sendSeed',{seed,want});
    return this.sequential(async()=>{
      const result=await this.f.runTransaction(this.db,async tx=>{
        const saved=await tx.get(this.saveRef());
        const outcome=action(saved.exists()?saved.data():this.readLocal(),op);
        this.write(tx,outcome.garden);
        tx.set(this.doc('backyardExchanges/'+op.id),{
          from:this.uid,to,fromName:this.name,seed:outcome.payload,want:want||null,
          status:'open',payment:null,updated:op.at
        });
        return outcome;
      });
      this.garden=result.garden;
      this.rememberCloud(this.garden);
      return result;
    });
  }
  async resolve(id, move, payId) {
    this.assertCloud();
    const op=opFor('receiveSeed');
    return this.sequential(async()=>{
      const result=await this.f.runTransaction(this.db,async tx=>{
        const ref=this.doc('backyardExchanges/'+id);
        const [transfer,saved]=await Promise.all([tx.get(ref),tx.get(this.saveRef())]);
        const exchange=transfer.data();
        if (!exchange) throw Error('That delivery is unavailable.');
        let g=saved.exists()?saved.data():this.readLocal();
        let status, payment=exchange.payment, message;
        if (move==='accept' && exchange.to===this.uid && exchange.status==='open') {
          if (exchange.want) {
            const seed=g.seeds.find(s=>s.id===payId);
            if (seed?.crop!==exchange.want) throw Error('Choose a '+CROPS[exchange.want].name+' seed.');
            const sent=action(g,{...op,type:'sendSeed',seed:seed.id});
            g=sent.garden;
            payment=sent.payload;
          }
          g=action(g,{...op,seed:exchange.seed}).garden;
          status=exchange.want?'accepted':'closed';
          message=exchange.want?'Trade accepted.':'Gift added to your seed tin.';
        } else if (move==='decline' && exchange.to===this.uid && exchange.status==='open') {
          status='declined';
          message='Seed returned to the sender.';
        } else if (move==='claim' && exchange.from===this.uid && ['open','accepted','declined'].includes(exchange.status)) {
          g=action(g,{...op,seed:exchange.status==='accepted'?exchange.payment:exchange.seed}).garden;
          status='closed';
          message='Seed added to your tin.';
        } else throw Error('This delivery has already been handled.');
        this.write(tx,g);
        tx.update(ref,{status,payment,updated:op.at});
        return {garden:g,message};
      });
      this.garden=result.garden;
      this.rememberCloud(this.garden);
      return result;
    });
  }
}
