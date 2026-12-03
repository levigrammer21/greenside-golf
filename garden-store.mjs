import {fairRound,fairSeason,seasonRounds,fairEndgame,fairStandings,emptyMill,MILL_TRACKS} from './garden-endgame.mjs?v=4.6.1';
import {pendingCrew} from './garden-crew.mjs?v=4.6.1';
import {action, gardenSnapshot, newGarden, CROPS, SEASON, pendingWeather, fairWeek, clubProject, blankClubTotals, clubTotal, clubComplete} from './garden-core.mjs?v=4.6.1';

import {FISH,homestead} from './garden-homestead.mjs?v=4.6.1';

const withTimeout = (job, ms=5000) => {
  let id;
  return Promise.race([job,new Promise((_,reject)=>{id=setTimeout(()=>reject(Error('Garden sync timed out.')),ms);})])
    .finally(()=>clearTimeout(id));
};
const opFor = (type,detail={}) => ({...detail,type,at:Date.now(),id:crypto.randomUUID()});
const savedGarden = saved => saved.exists()?saved.data():null;
function sceneContent({updated,...content}) { return content; }

export class GardenStore {
  constructor(club) {
    this.club=club;
    this.uid=club.identity.uid;
    this.name=club.user.name;
    this.key='recclub:backyard:'+SEASON+':local:'+this.uid;
    this.cacheKey='recclub:backyard:'+SEASON+':cloud:'+this.uid;
    this.mode=club.offline?'practice':'connecting';
    this.garden=null;
    this.hadCloudSave=false;
    this.queue=Promise.resolve();
  }

  get f() { return this.club.f; }
  get db() { return this.club.db; }
  doc(path) { return this.club.doc(path); }
  seasonDoc(path) {return this.doc('gardenSeasons/'+SEASON+'/'+path);}
  seasonCollection(path) {return this.club.collection('gardenSeasons/'+SEASON+'/'+path);}
  saveRef() {return this.seasonDoc('saves/'+this.uid);}
  sceneRef(owner=this.uid) {return this.seasonDoc('gardens/'+owner);}
  exchangeRef(id) {return this.seasonDoc('exchanges/'+id);}
  listingRef(id) {return this.seasonDoc('market/'+id);}
  clubRef(week) {return this.seasonDoc('clubOrders/'+week);}
  memberRef(week) {return this.seasonDoc('clubOrders/'+week+'/members/'+this.uid);}
  fairRef(round) {return this.seasonDoc('fairRounds/'+round+'/entries/'+this.uid);}
  millRef() {return this.seasonDoc('townProjects/creek-mill');}
  operation(type,detail={}) {return opFor(type,{...detail,owner:this.uid});}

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
      this.hadCloudSave=saved.exists();
      if(!this.hadCloudSave){
        const cached=localStorage.getItem(this.cacheKey);
        if(cached&&JSON.parse(cached).sceneName)throw Error('The server garden could not be found.');
      }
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
  cloudGarden(previous) {
    if(previous)return previous;
    if(this.hadCloudSave||this.garden?.sceneName)
      throw Error('The server garden could not be found. Reopen Backyard Bounty to check the connection.');
    return this.readLocal();
  }
  write(tx,garden,previous) {
    garden.sceneName=this.name;
    tx.set(this.saveRef(),garden);
    const scene=gardenSnapshot(garden,this.uid,this.name);
    // A visitor's snapshot only needs a new timestamp when its visible content changes.
    if(previous?.sceneName!==this.name||
      JSON.stringify(sceneContent(scene))!==JSON.stringify(sceneContent(gardenSnapshot(previous,this.uid,this.name)))){
      tx.set(this.sceneRef(),scene);
    }
  }
  records(tx,previous,garden) {
    for(const [crop,entry] of Object.entries(garden.journal)){
      if(!entry.record||entry.best<=(previous.journal[crop]?.best??0))continue;
      tx.set(this.seasonDoc('boards/'+crop+'/entries/'+this.uid),{...entry.record,owner:this.uid,name:this.name,crop});
    }
  }
  fishRecord(tx,previous,garden,species) {
    const prior=homestead(previous).records[species];
    const {big,small}=homestead(garden).records[species];
    if(prior&&prior.big.weight===big.weight&&prior.small.weight===small.weight)return;
    tx.set(this.seasonDoc('fishBoards/'+species+'/entries/'+this.uid),{owner:this.uid,name:this.name,species,big,small});
  }
  synced(result) {
    if(result.garden&&result.garden.rev>=(this.garden?.rev??-1)){
      this.garden=result.garden;
      this.rememberCloud(this.garden);
    }
    return result;
  }
  online() {
    return this.mode!=='disconnected' && typeof document!=='undefined' &&
      document.visibilityState==='visible' && navigator.onLine;
  }
  sequential(job) {
    const next=this.queue.catch(()=>{}).then(()=>{this.assertSession();return job();});
    this.queue=next;
    return next;
  }
  async mutate(type, detail) {
    const op=this.operation(type,{...detail,online:this.online()});
    return this.sequential(async()=>{
      if (this.mode==='disconnected') throw Error('Reconnect to edit your cloud garden.');
      if (this.mode==='cloud') {
        const result=await this.f.runTransaction(this.db,async tx=>{
          const saved=await tx.get(this.saveRef());
          const previous=savedGarden(saved), current=this.cloudGarden(previous);
          if(type==='weatherPulse'&&!pendingWeather(current,op.at))return {garden:current,payload:[],message:''};
          if(type==='crewPulse'&&!pendingCrew(current,op.at))return {garden:current,payload:null,message:''};
          const outcome=action(current,op);
          this.write(tx,outcome.garden,previous);
          if(type==='harvest'||type==='harvestReady')this.records(tx,current,outcome.garden);
          if(type==='catchFish')this.fishRecord(tx,current,outcome.garden,outcome.payload.species);
          if(type==='fairSubmit'){
            const {round}=op, entries=fairEndgame(outcome.garden).fair[round];
            tx.set(this.fairRef(round),{owner:this.uid,name:this.name,round,entries});
          }
          return outcome;
        });
        return this.synced(result);
      }
      const commit=()=>{
        const current=this.readLocal();
        if(type==='weatherPulse'&&!pendingWeather(current,op.at))return {garden:current,payload:[],message:''};
        if(type==='crewPulse'&&!pendingCrew(current,op.at))return {garden:current,payload:null,message:''};
        const result=action(current,op);
        this.persistLocal(result.garden);
        this.garden=result.garden;
        return result;
      };
      return globalThis.navigator?.locks ? navigator.locks.request(this.key,commit) : commit();
    });
  }

  watch(callback) {
    if (this.mode!=='cloud') return ()=>{};
    return this.f.onSnapshot(this.saveRef(),snap=>{
      const remote=snap.data();
      if (remote && remote.rev>(this.garden?.rev??-1)) {
        this.hadCloudSave=true;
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
  async connections() {this.assertCloud();return withTimeout(this.club.friends());}
  async players() {
    this.assertCloud();
    const q=this.f.query(this.club.collection('people'),this.f.orderBy('lower'));
    return (await withTimeout(this.f.getDocs(q))).docs.map(doc=>({uid:doc.id,name:doc.data().name}));
  }
  requestFriend(name) { this.assertCloud();return this.club.friendRequest(name); }
  answerFriend(key,accept) { this.assertCloud();return this.club.changeFriend(key,accept); }
  async board(crop) {
    this.assertCloud();
    if(!CROPS[crop])throw Error('Choose a crop.');
    const query=this.f.query(this.seasonCollection('boards/'+crop+'/entries'),
      this.f.orderBy('value','desc'),this.f.limit(25));
    return (await withTimeout(this.f.getDocs(query))).docs.map(doc=>doc.data());
  }
  async fishBoard(species) {
    this.assertCloud();
    if(!FISH[species])throw Error('Choose a fish.');
    const collection=this.seasonCollection('fishBoards/'+species+'/entries');
    const [big,small]=await Promise.all([['big.weight','desc'],['small.weight','asc']].map(async ([field,direction])=>{
      const query=this.f.query(collection,this.f.orderBy(field,direction),this.f.limit(12));
      return (await withTimeout(this.f.getDocs(query))).docs.map(doc=>doc.data());
    }));
    return {big,small};
  }
  async fairBoards(season,final=false) {
    const current=fairRound(Date.now());
    return Promise.all(seasonRounds(season).map(async round=>{
      if(round>current)return [];
      if(this.mode!=='cloud'){
        const entries=fairEndgame(this.garden).fair[round];
        return entries?[{owner:this.uid,name:this.name,round,entries}]:[];
      }
      const ref=this.seasonCollection('fairRounds/'+round+'/entries');
      const result=await withTimeout(final?this.f.getDocsFromServer(ref):this.f.getDocs(ref));
      return result.docs.map(doc=>doc.data());
    }));
  }
  async claimFair(season) {
    if(!Number.isInteger(season)||season<0||season>=fairSeason(fairRound(Date.now())))throw Error('The season is still in progress.');
    const rows=await this.fairBoards(season,true);
    const entry=fairStandings(rows).find(r=>r.owner===this.uid);
    if(!entry)throw Error('There’s no eligible entry to claim.');
    return this.mutate('fairClaim',{season,rank:this.mode==='cloud'?entry.rank:0});
  }
  async mill() {
    this.assertCloud();
    return (await withTimeout(this.f.getDoc(this.millRef()))).data()??emptyMill();
  }
  async donateMill(track,amount,item) {
    this.assertCloud();
    if(!Object.hasOwn(MILL_TRACKS,track)||!Number.isInteger(amount)||amount<1)throw Error('Choose a contribution.');
    const op=this.operation('millDonate',{track,amount,item});
    return this.sequential(async()=>{
      const output=await this.f.runTransaction(this.db,async tx=>{
        const [project,save]=await Promise.all([tx.get(this.millRef()),tx.get(this.saveRef())]);
        const totals=project.data()??emptyMill();
        const remaining=MILL_TRACKS[track].target-totals[track];
        if(remaining<=0)throw Error('This part of the restoration is already complete.');
        const accepted=Math.min(amount,remaining);
        const previous=savedGarden(save);
        const result=action(this.cloudGarden(previous),{...op,amount:accepted});
        this.write(tx,result.garden,previous);
        tx.set(this.millRef(),{...totals,[track]:totals[track]+accepted});
        return result;
      });
      return this.synced(output);
    });
  }
  async clubOrders() {
    this.assertCloud();
    const week=fairWeek(Date.now());
    return Promise.all([week,week-1].map(async w=>{
      const [totals,member]=await Promise.all([this.clubRef(w),this.memberRef(w)].map(ref=>withTimeout(this.f.getDoc(ref))));
      return {week:w,totals:totals.data()??blankClubTotals(),member:member.data()??null};
    }));
  }
  async contribute(track,crop,expectedWeek) {
    this.assertCloud();
    const op=this.operation('clubDonate',{track,crop});
    const week=fairWeek(op.at);
    if(week!==expectedWeek)throw Error('A new club order has started. Refresh the order.');
    const goal=clubProject(week).tracks.find(t=>t.id===track);
    if(!goal)throw Error('Choose a kind of crop to donate.');
    return this.sequential(async()=>{
      const totalsRef=this.clubRef(week), memberRef=this.memberRef(week);
      const increments=Object.fromEntries(Object.keys(blankClubTotals()).map(key=>[key,this.f.increment(key===track?1:0)]));
      let observed=-1;
      for(let attempt=0;attempt<4;attempt++){
        try{
          const result=await this.f.runTransaction(this.db,async tx=>{
            const [totalsDoc,,saved]=await Promise.all([totalsRef,memberRef,this.saveRef()].map(ref=>tx.get(ref)));
            const totals=totalsDoc.data()??blankClubTotals();
            observed=clubTotal(totals);
            if(totals[track]>=goal.target)throw Error('The club already filled this part of the order.');
            const previous=savedGarden(saved);
            const outcome=action(this.cloudGarden(previous),op);
            this.write(tx,outcome.garden,previous);
            tx.set(totalsRef,increments,{merge:true});
            tx.set(memberRef,{donated:increments,claimed:false},{merge:true});
            return outcome;
          });
          return this.synced(result);
        }catch(error){
          if(error.code!=='permission-denied'||attempt===3)throw error;
          const latest=(await withTimeout(this.f.getDocFromServer(totalsRef))).data();
          if((latest?.[track]??0)>=goal.target)throw Error('The club already filled this part of the order.');
          // A concurrent donation can reach the club count before the transaction rules run.
          if(clubTotal(latest)<=observed)throw error;
        }
      }
    });
  }
  async claimClub(week) {
    this.assertCloud();
    const op=this.operation('clubPrize');
    const current=fairWeek(op.at);
    if(![current,current-1].includes(week))throw Error('That club reward has expired.');
    return this.sequential(async()=>{
      const result=await this.f.runTransaction(this.db,async tx=>{
        const memberRef=this.memberRef(week);
        const [totalsDoc,memberDoc,saved]=await Promise.all([this.clubRef(week),memberRef,this.saveRef()].map(ref=>tx.get(ref)));
        const member=memberDoc.data();
        if(!member||!clubTotal(member.donated)||member.claimed||!clubComplete(totalsDoc.data()))
          throw Error('No reward is ready to claim for that order.');
        const previous=saved.data(), outcome=action(previous,op);
        this.write(tx,outcome.garden,previous);tx.update(memberRef,{claimed:true});
        return outcome;
      });
      return this.synced(result);
    });
  }
  async listings() {
    this.assertCloud();
    const collection=this.seasonCollection('market');
    const [open,own]=await Promise.all([
      this.f.getDocs(this.f.query(collection,this.f.where('status','==','open'))),
      this.f.getDocs(this.f.query(collection,this.f.where('seller','==',this.uid)))
    ].map(job=>withTimeout(job)));
    const rows=new Map();
    for(const doc of [...open.docs,...own.docs])rows.set(doc.id,{id:doc.id,...doc.data()});
    return [...rows.values()].sort((a,b)=>b.at-a.at);
  }
  async listItem(kind,item,price) {
    this.assertCloud();
    const op=this.operation('marketList',{kind,item,price});
    return this.sequential(async()=>{
      const result=await this.f.runTransaction(this.db,async tx=>{
        const save=await tx.get(this.saveRef());
        const previous=savedGarden(save);
        const outcome=action(this.cloudGarden(previous),op);
        this.write(tx,outcome.garden,previous);
        tx.set(this.listingRef(op.id),{seller:this.uid,name:this.name,kind,price,
          asset:outcome.payload,status:'open',buyer:null,at:op.at});
        return outcome;
      });
      return this.synced(result);
    });
  }
  async settleListing(id,move) {
    this.assertCloud();
    const op=this.operation(move);
    return this.sequential(async()=>{
      const result=await this.f.runTransaction(this.db,async tx=>{
        const ref=this.listingRef(id);
        const [saved,snapshot]=await Promise.all([tx.get(this.saveRef()),tx.get(ref)]);
        const row=snapshot.data();
        if(!row)throw Error('This listing has already closed.');
        const mine=row.seller===this.uid;
        const valid=move==='marketBuy'?!mine&&row.status==='open':
          mine&&((move==='marketReturn'&&row.status==='open')||(move==='marketClaim'&&row.status==='sold'));
        if(!valid)throw Error('This listing is no longer available for that action.');
        const previous=savedGarden(saved);
        const outcome=action(this.cloudGarden(previous),{...op,
          kind:row.kind,price:row.price,asset:row.asset});
        this.write(tx,outcome.garden,previous);
        if(move==='marketBuy')tx.update(ref,{status:'sold',buyer:this.uid});
        else tx.delete(ref);
        return outcome;
      });
      return this.synced(result);
    });
  }
  async visit(uid) {
    this.assertCloud();
    return (await withTimeout(this.f.getDoc(this.sceneRef(uid)))).data() || null;
  }
  async exchanges() {
    this.assertCloud();
    const collection=this.seasonCollection('exchanges');
    const result=await Promise.all(['from','to'].map(key=>withTimeout(this.f.getDocs(
      this.f.query(collection,this.f.where(key,'==',this.uid))
    ))));
    return result.flatMap(s=>s.docs.map(d=>({id:d.id,...d.data()})))
      .filter(x=>x.status==='open'||(x.from===this.uid&&['accepted','declined'].includes(x.status)))
      .sort((a,b)=>b.updated-a.updated);
  }
  async send(to, seed, want) {
    this.assertCloud();
    const op=this.operation('sendSeed',{seed,want});
    return this.sequential(async()=>{
      const result=await this.f.runTransaction(this.db,async tx=>{
        const saved=await tx.get(this.saveRef());
        const previous=savedGarden(saved);
        const outcome=action(this.cloudGarden(previous),op);
        this.write(tx,outcome.garden,previous);
        tx.set(this.exchangeRef(op.id),{
          from:this.uid,to,fromName:this.name,seed:outcome.payload,want:want||null,
          status:'open',payment:null,updated:op.at
        });
        return outcome;
      });
      return this.synced(result);
    });
  }
  async resolve(id, move, payId) {
    this.assertCloud();
    const op=this.operation('receiveSeed');
    return this.sequential(async()=>{
      const result=await this.f.runTransaction(this.db,async tx=>{
        const ref=this.exchangeRef(id);
        const [transfer,saved]=await Promise.all([tx.get(ref),tx.get(this.saveRef())]);
        const exchange=transfer.data();
        if (!exchange) throw Error('That delivery is unavailable.');
        const previous=savedGarden(saved), current=this.cloudGarden(previous);
        let g=current;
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
        if(g!==current)this.write(tx,g,previous);
        tx.update(ref,{status,payment,updated:op.at});
        return {garden:g,message};
      });
      return this.synced(result);
    });
  }
}
