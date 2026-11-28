import {BUILT_INS,blankCourse,competitiveCategory,publishLayout} from './courses.mjs?v=1.1.2';
import {earnedXP,summarize} from './golf.mjs?v=1.1.2';
export const VERSION='1.1.2';
export const ROOT='greenside/platform';
const config={
  apiKey:'AIzaSyA4-X-N-wAFnmPwZcJ-SnWJKMI-mNa2kQs',authDomain:'micrommo-77c6e.firebaseapp.com',
  projectId:'micrommo-77c6e',storageBucket:'micrommo-77c6e.firebasestorage.app',messagingSenderId:'639233695341',
  appId:'1:639233695341:web:d0df1515a79c9df6afa964'
};
const root='https://www.gstatic.com/firebasejs/11.10.0/';
const strings='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function code(n=8){return [...crypto.getRandomValues(new Uint8Array(n))].map(i=>strings[i%strings.length]).join('');}
export function validName(s){return /^[a-zA-Z0-9_]{3,20}$/.test(s);}
export const defaultOutfit={shirt:'#efc268',bottom:'#30483e',skin:'#d9a17c',hat:'#eee5d2',shoes:'#eee5d2',bag:'#9e4d4d'};
const copy=data=>JSON.parse(JSON.stringify(data));
const clean=s=>s.trim().slice(0,60);
const limitTime=(promise,ms,msg)=>Promise.race([promise,new Promise((_,reject)=>setTimeout(()=>reject(Error(msg)),ms))]);
const errorText=e=>{
  const errors={
    'auth/email-already-in-use':'That email already has an account.',
    'auth/invalid-credential':'The email or password is incorrect.',
    'auth/weak-password':'Use at least six characters for your password.',
    'auth/operation-not-allowed':'Enable this sign-in provider in Firebase Authentication.',
    'auth/unauthorized-domain':'Add this site’s hostname to Firebase Authentication → Authorized domains.',
    'auth/popup-blocked':'Allow the Google sign-in popup and try again.',
    'permission-denied':'Firebase rejected the operation. Check the site’s Firestore rules and your account permissions.',
    'unavailable':'Cloud access is temporarily unavailable.'
  };
  return errors[e.code]||e.message||'Something went wrong.';
};
export const humanError=errorText;

const localReady=new Promise((resolve,reject)=>{
  const request=indexedDB.open('Greenside.Sports.v1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('state');
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(Error('Local saves are unavailable. Check browser storage.'));
});
async function loc(mode,fn){
  const db=await localReady;
  return new Promise((resolve,reject)=>{
    const txn=db.transaction('state',mode), request=fn(txn.objectStore('state'));
    txn.oncomplete=()=>resolve(request?.result);
    txn.onabort=()=>reject(txn.error||Error('The local save was interrupted.'));
    txn.onerror=()=>reject(txn.error||Error('The local save could not be written.'));
  });
}
const readLocal=key=>loc('readonly',s=>s.get(key));
const writeLocal=(key,value)=>loc('readwrite',s=>s.put(value,key));
const removeLocal=key=>loc('readwrite',s=>s.delete(key));
const dropIfCurrent=(key,updated)=>loc('readwrite',s=>{
  const read=s.get(key);
  read.onsuccess=()=>{if(read.result?.data.updated===updated)s.delete(key);};
});
export const layoutId=(course,order)=>order.length===9&&course.holes.length===18&&order[0]===course.holes[9].id?'back':'';
export const boardId=(courseId,category,n,layout='')=>courseId+'_'+category+'_'+n+(layout?'_'+layout:'');
async function listLocal(prefix){
  const db=await localReady;
  return new Promise((resolve,reject)=>{
    const vals=[], txn=db.transaction('state','readonly');
    const request=txn.objectStore('state').openCursor(IDBKeyRange.bound(prefix,prefix+'\uffff'));
    request.onsuccess=()=>{const cursor=request.result;if(cursor){vals.push({key:cursor.key,...cursor.value});cursor.continue();}else resolve(vals);};
    request.onerror=()=>reject(request.error);
  });
}
async function serialize(data){
  const bytes=new TextEncoder().encode(JSON.stringify(data));
  let encoded, format='utf8';
  if('CompressionStream' in globalThis){
    encoded=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());format='gzip';
  }else encoded=bytes;
  const chunks=[];
  for(let i=0;i<encoded.length;i+=190000){
    const part=encoded.subarray(i,i+190000);
    let ascii='';for(let j=0;j<part.length;j+=8000)ascii+=String.fromCharCode(...part.subarray(j,j+8000));
    chunks.push(btoa(ascii));
  }
  if(chunks.length>48)throw Error('The course is too large to sync. Simplify some objects or brushwork.');
  return {chunks,format};
}
async function deserialize(chunks,format){
  const parts=chunks.map(c=>Uint8Array.from(atob(c),v=>v.charCodeAt(0)));
  let blob=new Blob(parts);
  if(format==='gzip')blob=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
  return JSON.parse(await blob.text());
}
function optionDoc(course,owner,published,format){
  return {id:course.id,name:course.name,owner,description:course.description||'',theme:course.theme,holes:course.holes.length,
    version:course.version,category:course.category,slot:course.slot,visible:published,format,updated:Date.now(),par:course.holes.reduce((s,h)=>s+h.par,0)};
}

export class Store{
  constructor(onStatus=()=>{}){
    this.onStatus=onStatus;this.identity=null;this.user=null;this.offline=false;this.queue=Promise.resolve();this.revision=0;
    const retry=()=>{if(this.identity&&!this.offline){this.sync().catch(()=>{});this.retryCompetition?.();}};
    addEventListener('online',retry);
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&navigator.onLine)retry();});
    setInterval(()=>{if(document.visibilityState==='visible'&&navigator.onLine)retry();},35000);
  }
  privateKey(part){return 'player/'+(this.identity?.uid||'guest')+'/'+part;}
  doc(path){return this.f.doc(this.db,ROOT+'/'+path);}
  collection(path){return this.f.collection(this.db,ROOT+'/'+path);}
  async connect(onAuth,onError){
    try{
      const [app,a,f]=await limitTime(Promise.all([import(root+'firebase-app.js'),import(root+'firebase-auth.js'),import(root+'firebase-firestore.js')]),7500,'Firebase could not load. Practice is available locally.');
      this.a=a;this.f=f;const firebase=app.initializeApp(config);
      this.auth=a.getAuth(firebase);this.db=f.getFirestore(firebase);
      a.onAuthStateChanged(this.auth,async user=>{
        if(this.offline)return;
        this.identity=user;
        try{
          const profile=user?await this.profileFor(user.uid):null;
          if(this.identity?.uid!==user?.uid)return;
          this.user=profile;onAuth(user,this.user);
          if(this.user){this.sync().catch(()=>{});this.retryCompetition?.();}
        }catch(e){if(this.identity?.uid===user?.uid)onError(errorText(e),user);}
      });
    }catch(e){onError(errorText(e),null);}
  }
  async refreshProfile(){if(!this.identity||this.offline)return this.user;this.user=await this.profileFor(this.identity.uid);return this.user;}
  async sign(mode,email,password){
    if(!this.a)throw Error('Firebase is still connecting.');
    if(mode==='google')return this.a.signInWithPopup(this.auth,new this.a.GoogleAuthProvider());
    if(mode==='reset')return this.a.sendPasswordResetEmail(this.auth,email);
    return (mode==='signup'?this.a.createUserWithEmailAndPassword:this.a.signInWithEmailAndPassword)(this.auth,email,password);
  }
  async practice(){
    this.offline=true;this.identity={uid:'guest'};
    this.user=await readLocal(this.privateKey('profile'))||{id:'guest',name:'Guest',outfit:defaultOutfit,sound:true,favorites:[],seen:{},featured:'',updated:0};
    return this.user;
  }
  async logout(){
    await this.queue.catch(()=>{});
    if(this.offline){this.offline=false;this.identity=null;this.user=null;if(this.auth?.currentUser)await this.a.signOut(this.auth);return;}
    if(this.auth)await this.a.signOut(this.auth);
    this.user=null;this.identity=null;
  }
  async profileFor(uid){
    const cached=await readLocal('player/'+uid+'/profile');
    try{
      const doc=await limitTime(this.f.getDoc(this.doc('accounts/'+uid)),7000,'Account cloud sync timed out.');
      if(!doc.exists())return cached||null;
      const remote=doc.data(),chosen=cached?.updated>remote.updated?cached:remote;
      await writeLocal('player/'+uid+'/profile',chosen);return chosen;
    }catch(e){if(cached)return cached;throw e;}
  }
  async createProfile(name){
    name=clean(name);
    if(!validName(name))throw Error('Choose a 3–20 character username with letters, numbers or underscores.');
    const id=this.identity.uid, key=name.toLowerCase();
    const p={id,name,lower:key,outfit:defaultOutfit,sound:true,favorites:[],seen:{},featured:'',updated:Date.now()};
    await this.f.runTransaction(this.db,async t=>{
      const h=this.doc('handles/'+key), u=this.doc('accounts/'+id), people=this.doc('people/'+id);
      const [existing,profile]=await Promise.all([t.get(h),t.get(u)]);
      if(profile.exists())throw Error('Your golfer profile already exists. Reload to return to it.');
      if(existing.exists()&&existing.data().id!==id)throw Error('That username is taken.');
      t.set(h,{id,name});t.set(u,p);t.set(people,{id,name,lower:key,featured:''});
    });
    this.user=p;await writeLocal(this.privateKey('profile'),p);return p;
  }
  async changeProfile(patch){
    const p={...this.user,...patch,updated:Math.max(Date.now(),this.user.updated+1)};
    this.user=p;await writeLocal(this.privateKey('profile'),p);
    if(!this.offline)this.enqueue('profile','profile',p).catch(()=>{});
    return p;
  }
  async enqueue(type,id,data){
    await writeLocal(this.privateKey('outbox/'+type+'/'+id),{type,id,data});
    await this.sync();
  }
  sync(){
    if(this.offline||!this.identity||!this.f)return Promise.resolve();
    const uid=this.identity.uid;
    this.queue=this.queue.catch(()=>{}).then(async()=>{
      if(this.identity?.uid!==uid)return;
      const pending=await listLocal('player/'+uid+'/outbox/');
      if(!pending.length)return;
      this.onStatus('Syncing');
      try{
        let failure=null;
        for(const item of pending){
          if(this.identity?.uid!==uid)break;
          try{
            await limitTime(this.push(uid,item),11000,'Cloud sync will retry when the connection returns.');
            await dropIfCurrent(item.key,item.data.updated);
          }catch(error){
            failure=error;
            if(error.code==='unavailable'||!navigator.onLine)break;
          }
        }
        if(failure)throw failure;
        this.onStatus('Synced');
      }catch(e){this.onStatus('Saved on device · retry');throw e;}
    });
    this.queue.catch(()=>{});
    return this.queue;
  }
  async push(uid,{type,id,data}){
    if(type==='profile'){
      await this.f.runTransaction(this.db,async t=>{
        const ref=this.doc('accounts/'+uid),directory=this.doc('people/'+uid), current=await t.get(ref);
        if(!current.exists()||current.data().updated>data.updated)return;
        t.set(ref,data);t.set(directory,{id:uid,name:data.name,lower:data.lower,featured:data.featured||''});
      });return;
    }
    if(type==='draft'){
      await this.pushDraft(uid,data);return;
    }
    const ref=this.doc('accounts/'+uid+'/rounds/'+id);
    const eligible=data.complete&&data.mode!=='practice'&&data.mode!=='scramble'&&!data.cards.some(h=>h.picked);
    await this.f.runTransaction(this.db,async t=>{
      const current=await t.get(ref);
      if(current.exists()&&(current.data().updated>data.updated||current.data().complete&&!data.complete))return;
      if(eligible&&!current.data()?.recorded){
        const courseKey=boardId(data.courseId,data.category,data.order.length,data.layout);
        const publicRound=this.doc('boards/'+courseKey+'/rounds/'+uid+'_'+id);
        const summary=summarize(data.cards), score=data.cards.map(c=>({id:c.id,number:c.number,par:c.par,strokes:c.strokes,name:c.name||''}));
        const player=this.doc('boards/'+courseKey+'/players/'+uid);
        const best=await t.get(player), previous=best.data();
        const row={owner:uid,name:this.user.name,courseId:data.courseId,category:data.category,version:data.version,courseName:data.courseName,
          score,strokes:summary.strokes,par:summary.par,aces:summary.aces,longDrive:summary.longDrive,completed:data.completed,roundId:id};
        const top=this.doc('boards/'+courseKey+'/best/current'), leader=await t.get(top);
        const venue=summary.aces&&!BUILT_INS.some(c=>c.id===data.courseId)?(await t.get(this.doc('clubs/'+data.courseId))).data():null;
        const holeBests={...previous?.holeBests};
        for(const h of score)if(!holeBests[h.id]||h.strokes<holeBests[h.id].strokes)holeBests[h.id]=h;
        t.set(publicRound,row);
        t.set(player,{owner:uid,name:row.name,latestRound:id,rounds:(previous?.rounds||0)+1,strokes:(previous?.strokes||0)+row.strokes,
          holeBests,longDrive:Math.max(previous?.longDrive||0,row.longDrive),personal:previous&&previous.personal.strokes<=row.strokes?previous.personal:row});
        const signal=(recipient,kind)=>t.set(this.doc('inbox/'+recipient+'/items/'+uid+'_'+id+'_'+kind),{
          kind,recipient,owner:uid,name:row.name,board:courseKey,courseId:row.courseId,courseName:row.courseName,roundId:id,holes:score.length,at:row.completed
        });
        if(!leader.exists()||row.strokes<leader.data().strokes){
          t.set(top,{...row,previousOwner:leader.data()?.owner||'',previousName:leader.data()?.name||''});
          if(leader.exists()&&leader.data().owner!==uid)signal(leader.data().owner,'record');
        }
        if(venue&&venue.owner!==uid)signal(venue.owner,'ace');
        t.set(ref,{...data,recorded:true});
      }else t.set(ref,{...data,recorded:!!current.data()?.recorded});
    });
  }
  async saveRound(round,{localOnly=false}={}){
    const data=copy(round);
    const cloud=!this.offline&&!localOnly&&data.mode!=='practice'&&data.mode!=='scramble';
    await loc('readwrite',s=>{
      s.put(data,this.privateKey('rounds/'+data.id));
      if(cloud)s.put({type:'round',id:data.id,data},this.privateKey('outbox/round/'+data.id));
      if(data.complete&&data.competition){
        const payload={id:data.id,comp:data.competition.id,key:data.competition.key,courseId:data.courseId,version:data.version,scores:data.cards.map(c=>c.strokes),updated:Date.now()};
        s.put(payload,this.privateKey('submissions/'+data.id));
      }
    });
    if(cloud)this.sync().catch(()=>{});
  }
  async rounds(remote=true){
    const local=await listLocal(this.privateKey('rounds/')), map=new Map(local.map(({key,...item})=>[item.id,item]));
    if(remote&&!this.offline){
      const path='accounts/'+this.identity.uid+'/rounds';
      try{
        const docs=await limitTime(this.f.getDocs(this.collection(path)),5000,'Could not refresh rounds.');
        for(const snap of docs.docs){
          const data=snap.data(),current=map.get(data.id);
          if(!current||current.updated<data.updated){
            await writeLocal(this.privateKey('rounds/'+data.id),data);
            map.set(data.id,data);
          }
        }
      }catch{this.onStatus('Cloud unavailable · showing device saves');}
    }
    return [...map.values()].sort((a,b)=>b.updated-a.updated);
  }
  async dismissRound(id){
    const r=await readLocal(this.privateKey('rounds/'+id));
    if(r){r.dismissed=true;r.updated=Math.max(Date.now(),r.updated+1);await this.saveRound(r);}
  }
  async setPracticeCourse(course){await writeLocal(this.privateKey('practiceCourse/'+course.id),copy(course));}
  practiceCourse(id){return readLocal(this.privateKey('practiceCourse/'+id));}
  async progression(){return progressionFor(await this.rounds(false));}
  async makeDraft(name,theme){
    const drafts=await this.drafts();
    if(drafts.length>=3)throw Error('You already own three course properties.');
    const used=new Set(drafts.map(d=>d.slot));
    const slot=['1','2','3'].find(s=>!used.has(s));
    const course=blankCourse(code(10),clean(name)||'Untitled Golf Club',theme);
    course.slot=slot;await this.saveDraft(course);
    return course;
  }
  async saveDraft(course){
    const data={...copy(course),updated:Math.max(Date.now(),(course.updated||0)+1)};
    course.updated=data.updated;
    await loc('readwrite',s=>{
      s.put(data,this.privateKey('drafts/'+course.slot));
      if(!this.offline)s.put({type:'draft',id:data.slot,data},this.privateKey('outbox/draft/'+data.slot));
    });
    if(!this.offline)this.sync().catch(()=>{});
    return data;
  }
  async drafts(){
    const local=await listLocal(this.privateKey('drafts/'));
    const found=new Map(local.map(({key,...data})=>[data.slot,data]));
    if(this.offline)return [...found.values()];
    try{
      const path='accounts/'+this.identity.uid+'/drafts';
      const docs=await limitTime(this.f.getDocs(this.collection(path)),5000,'Could not refresh your course drafts.');
      for(const d of docs.docs){
        const meta=d.data();
        if(found.get(d.id)?.updated>=meta.updated)continue;
        const data=await this.readBlob(path+'/'+d.id+'/revisions/'+meta.revision,meta);
        found.set(d.id,data);await writeLocal(this.privateKey('drafts/'+d.id),data);
      }
    }catch{this.onStatus('Cloud unavailable · showing device drafts');}
    return [...found.values()].sort((a,b)=>a.slot.localeCompare(b.slot));
  }
  async pushDraft(uid,data){
    const path='accounts/'+uid+'/drafts/'+data.slot,revision=String(data.updated)+'-'+data.id;
    const packed=await serialize(data), meta={revision,format:packed.format,count:packed.chunks.length,updated:data.updated,id:data.id};
    await this.f.runTransaction(this.db,async t=>{
      const ref=this.doc(path), remote=await t.get(ref);
      if(remote.exists()&&remote.data().updated>=data.updated)return;
      const obsolete=remote.data()?.previous;
      if(obsolete)for(let i=0;i<obsolete.count;i++)t.delete(this.doc(path+'/revisions/'+obsolete.revision+'/chunks/'+i));
      if(remote.exists())meta.previous={revision:remote.data().revision,count:remote.data().count};
      packed.chunks.forEach((payload,i)=>t.set(this.doc(path+'/revisions/'+revision+'/chunks/'+i),{payload}));
      t.set(ref,meta);
    });
  }
  async readBlob(path,meta){
    const blocks=await Promise.all(Array.from({length:meta.count},(_,i)=>this.f.getDoc(this.doc(path+'/chunks/'+i))));
    if(blocks.some(d=>!d.exists()))throw Error('The course file could not be loaded.');
    return deserialize(blocks.map(d=>d.data().payload),meta.format);
  }
  async publish(course,order){
    if(this.offline)throw Error('Sign in to publish a course.');
    await this.sync();
    const holes=publishLayout(course,order);
    const data={...copy(course),holes,version:code(10),category:'',description:clean(course.description||'')};
    data.category=competitiveCategory(data);
    const packed=await serialize(data);
    const meta={...optionDoc(data,this.identity.uid,true,packed.format),count:packed.chunks.length};
    await this.f.runTransaction(this.db,async t=>{
      const ref=this.doc('clubs/'+course.id), old=await t.get(ref);
      const latest=old.data();
      if(latest&&latest.owner!==this.identity.uid)throw Error('That course code is taken.');
      const v='clubs/'+course.id+'/versions/'+data.version;
      t.set(this.doc(v),meta);
      packed.chunks.forEach((payload,i)=>t.set(this.doc(v+'/chunks/'+i),{payload}));
      t.set(ref,meta);
    });
    await writeLocal('course/'+data.id+'/'+data.version,data);
    return meta;
  }
  async club(id,version){
    if(BUILT_INS.some(c=>c.id===id))return BUILT_INS.find(c=>c.id===id);
    if(version){
      const cached=await readLocal('course/'+id+'/'+version);
      if(cached)return cached;
    }
    if(this.offline)throw Error('Sign in to open published community courses.');
    const ref='clubs/'+id, listing=await this.f.getDoc(this.doc(ref));
    if(!listing.exists()||!version&&!listing.data().visible)throw Error('No open course matches that code.');
    const meta=version?(await this.f.getDoc(this.doc(ref+'/versions/'+version))).data():listing.data();
    if(!meta)throw Error('That published course version is unavailable.');
    const path=ref+'/versions/'+meta.version, cache='course/'+id+'/'+meta.version;
    const course=await readLocal(cache)||await this.readBlob(path,meta);
    await writeLocal(cache,course);return course;
  }
  async listing(id){
    if(this.offline)return null;
    const doc=await this.f.getDoc(this.doc('clubs/'+id));
    return doc.data()||null;
  }
  async versions(id){
    if(this.offline||BUILT_INS.some(c=>c.id===id))return [];
    const docs=await this.f.getDocs(this.collection('clubs/'+id+'/versions'));
    return docs.docs.map(d=>d.data()).sort((a,b)=>b.updated-a.updated);
  }
  async setVisible(id,visible){
    if(!visible&&this.user.featured===id)await this.changeProfile({featured:''});
    await this.f.updateDoc(this.doc('clubs/'+id),{visible});
  }
  async feature(id){
    if(id){
      const club=await this.listing(id);
      if(club?.owner!==this.identity.uid||club.holes!==18||!club.visible)throw Error('Feature a published eighteen-hole course you own.');
    }
    await this.changeProfile({featured:id});
    await this.sync();
  }
  async featured(){
    if(this.offline)return [];
    const q=this.f.query(this.collection('people'),this.f.where('featured','!=',''),this.f.limit(50));
    const selected=(await this.f.getDocs(q)).docs.map(d=>d.data().featured);
    const found=await Promise.all(selected.map(id=>this.listing(id)));
    return found.filter(c=>c?.visible&&c.holes===18);
  }
  async rating(course,value){
    const path='clubs/'+course+'/ratings';
    if(this.offline)return [];
    if(value)await this.f.setDoc(this.doc(path+'/'+this.identity.uid),{owner:this.identity.uid,value});
    return (await this.f.getDocs(this.collection(path))).docs.map(d=>d.data().value);
  }
  async board(course,n,layout=''){
    if(this.offline)return {rounds:[],players:[],recent:[],aces:[],best:null};
    const path='boards/'+boardId(course.id,course.category,n,layout);
    const [top,recent,players,best,aces]=await Promise.all([
      this.f.getDocs(this.f.query(this.collection(path+'/rounds'),this.f.orderBy('strokes'),this.f.limit(60))),
      this.f.getDocs(this.f.query(this.collection(path+'/rounds'),this.f.orderBy('completed','desc'),this.f.limit(35))),
      this.f.getDocs(this.collection(path+'/players')),
      this.f.getDoc(this.doc(path+'/best/current')),
      this.f.getDocs(this.f.query(this.collection(path+'/rounds'),this.f.where('aces','>',0),this.f.limit(100)))
    ]);
    return {rounds:top.docs.map(d=>d.data()),recent:recent.docs.map(d=>d.data()),players:players.docs.map(d=>d.data()),best:best.data()||null};
  }
  async inbox(){
    if(this.offline)return [];
    const path='inbox/'+this.identity.uid+'/items';
    const query=this.f.query(this.collection(path),this.f.orderBy('at','desc'),this.f.limit(80));
    return (await this.f.getDocs(query)).docs.map(d=>({id:d.id,...d.data()}));
  }
  async friendRequest(name){
    const target=(await this.f.getDoc(this.doc('handles/'+name.toLowerCase()))).data();
    const me=this.identity.uid;
    if(!target)throw Error('That golfer was not found.');
    if(target.id===me)throw Error('Choose another golfer.');
    const ids=[me,target.id].sort(),ref=this.doc('friends/'+ids.join('_'));
    await this.f.runTransaction(this.db,async t=>{
      const old=await t.get(ref);
      if(old.exists())throw Error('A friend connection or request already exists.');
      t.set(ref,{ids,from:me,to:target.id,names:{[me]:this.user.name,[target.id]:target.name},accepted:false,updated:Date.now()});
    });
  }
  async friends(){
    if(this.offline)return [];
    const q=this.f.query(this.collection('friends'),this.f.where('ids','array-contains',this.identity.uid));
    return (await this.f.getDocs(q)).docs.map(d=>({key:d.id,...d.data()}));
  }
  changeFriend(id,accept){
    const ref=this.doc('friends/'+id);
    return accept?this.f.updateDoc(ref,{accepted:true,updated:Date.now()}):this.f.deleteDoc(ref);
  }
  async createCompetition(comp){
    if(this.offline){
      await writeLocal(this.privateKey('competitions/'+comp.id),comp);return;
    }
    const ref=this.doc('golf/'+comp.id);
    await this.f.runTransaction(this.db,async t=>{
      if((await t.get(ref)).exists())throw Error('That event code is already taken.');
      t.set(ref,comp);
    });
  }
  async competition(id){
    if(this.offline)return readLocal(this.privateKey('competitions/'+id));
    return (await this.f.getDoc(this.doc('golf/'+id))).data();
  }
  async competitions(){
    if(this.offline)return (await listLocal(this.privateKey('competitions/'))).map(({key,...data})=>data);
    const q=this.f.query(this.collection('golf'),this.f.where('memberIds','array-contains',this.identity.uid));
    return (await this.f.getDocs(q)).docs.map(d=>d.data());
  }
  async alterCompetition(id,fn){
    if(this.offline){
      const current=await this.competition(id);
      if(!current)throw Error('The competition could not be found.');
      const archive=current.status==='seasonEnd'?seasonArchive(current):null;
      const result=fn(current);if(result===false)return current;
      if(archive&&current.season!==archive.season)await writeLocal(this.privateKey('season/'+id+'/'+archive.season),archive);
      current.updated=Date.now();current.memberIds=Object.keys(current.members);
      await writeLocal(this.privateKey('competitions/'+id),current);return current;
    }
    const ref=this.doc('golf/'+id);
    return this.f.runTransaction(this.db,async t=>{
      const snapshot=await t.get(ref);
      if(!snapshot.exists())throw Error('The competition could not be found.');
      const current=snapshot.data(),archive=current.status==='seasonEnd'?seasonArchive(current):null,before=current.status;
      const result=fn(current);
      if(result===false)return current;
      current.updated=Math.max(Date.now(),current.updated+1);current.memberIds=Object.keys(current.members);
      if(before==='playing'&&current.status==='eventEnd'&&!BUILT_INS.some(c=>c.id===current.event.course.id)){
        const venue=(await t.get(this.doc('clubs/'+current.event.course.id))).data();
        if(venue)t.set(this.doc('inbox/'+venue.owner+'/items/'+id+'_'+current.season+'_'+current.eventIndex+'_tournament'),{
          kind:'event',recipient:venue.owner,owner:this.identity.uid,courseId:venue.id,courseName:current.event.course.name,
          competition:id,event:current.event.plan.name,at:current.updated
        });
      }
      if(archive&&current.season!==archive.season)t.set(this.doc('golf/'+id+'/seasons/'+archive.season),archive);
      t.set(ref,current);return current;
    });
  }
  async pastSeason(id,season){
    if(this.offline)return readLocal(this.privateKey('season/'+id+'/'+season));
    return (await this.f.getDoc(this.doc('golf/'+id+'/seasons/'+season))).data();
  }
  async saveSubmission(id,data){return writeLocal(this.privateKey('submissions/'+id),data);}
  async pendingSubmissions(){return listLocal(this.privateKey('submissions/'));}
  async doneSubmission(key){return removeLocal(key);}
  watchCompetition(id,cb){
    if(this.offline)return ()=>{};
    return this.f.onSnapshot(this.doc('golf/'+id),snap=>{if(snap.exists())cb(snap.data());},()=>{});
  }
}
const seasonArchive=c=>({season:c.season,champion:c.champion,history:c.history,points:c.points});
export function progressionFor(rounds){
  const xp={};
  for(const r of rounds){
    if(r.mode==='practice'||r.mode==='scramble')continue;
    for(const c of r.cards)for(const [key,n] of Object.entries(earnedXP(c)))xp[key]=(xp[key]||0)+n;
  }
  return {xp};
}
export function handicapFor(rounds){
  const results=rounds.filter(r=>r.complete&&r.mode!=='practice'&&!r.cards.some(c=>c.picked)).slice(0,20)
    .map(r=>{const s=summarize(r.cards);return (s.strokes-s.par)*18/s.holes;}).sort((a,b)=>a-b);
  if(results.length<3)return 0;
  const portion=results.slice(0,Math.max(1,Math.floor(results.length*.4)));
  return Math.max(0,Math.min(54,Math.round(portion.reduce((s,v)=>s+v,0)/portion.length*.96)));
}
