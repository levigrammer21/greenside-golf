import assert from 'node:assert/strict';
import {initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {createBackend} from '../netlify-runtime.mjs';
import {LeagueService} from '../service.mjs';
import {centralTime,weekSlots} from '../league.mjs';
import {createDraft,draftTurn} from '../draft.mjs';

const projectId='demo-rtl',authHost='http://127.0.0.1:9099/identitytoolkit.googleapis.com',dbHost='http://127.0.0.1:8080';
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')
  throw Error('Run this test against local Firestore and Auth emulators for demo-rtl.');
initializeApp({projectId});
const db=getFirestore(),auth=getAuth(),password='emulator-testing-only-password',key='demo-key';
const suffix=Date.now(),email='rtl-'+suffix+'@example.test';
const user=await auth.createUser({email,password});
const worker={email:'worker@example.test',uid:'RTL_WORKER_UID_REPLACE_AT_DEPLOYMENT'};
await auth.createUser({...worker,password});
const endpoint='https://therecclub-rtl.netlify.app/.netlify/functions/rtl-api';
const webOrigin='https://levigrammer21.github.io';
const signIn=async email=>fetch(authHost+'/v1/accounts:signInWithPassword?key='+key,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})
}).then(r=>r.json());
const signed=await signIn(email), workerSigned=await signIn(worker.email);
const week='2026-11-30', at=centralTime('2026-11-29',13), salt='emulator-play-by-play-entropy-test-only';
const backend=createBackend({email:worker.email,password,workerUid:worker.uid,salt,projectId,key,authHost,dbHost,now:()=>at,
  verifyToken:async token=>(await auth.verifyIdToken(token)).uid});
const repo=backend.repo, svc=new LeagueService(repo,{salt,now:()=>at});
async function call(action,payload,token=signed.idToken,nonce='test-call',origin=webOrigin){
  const headers={Origin:origin,'Content-Type':'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  const response=await backend.handle(new Request(endpoint,{method:'POST',headers,body:JSON.stringify({data:{action,payload,nonce}})}));
  return response.json();
}
assert.equal((await call('overview',{},null)).error.status,'UNAUTHENTICATED');
assert.equal((await call('overview',{},workerSigned.idToken)).error.status,'UNAUTHENTICATED');
assert.equal((await call('overview',{})).error.status,'FAILED_PRECONDITION');
await db.doc('greenside/platform/accounts/'+user.uid).set({id:user.uid,name:'Tester'});
assert.equal((await call('overview',{})).result.team,null);
const blocked=await backend.handle(new Request(endpoint,{method:'OPTIONS',headers:{Origin:'https://untrusted.example'}}));
assert.equal(blocked.status,403);
const profile={city:'Stroud',name:'Coyotes',abbreviation:'STC',logo:4,colors:['#354968','#d7f878']};
assert.equal((await call('manage',{mode:'create',data:profile})).result.id,user.uid);
assert.equal((await call('overview',{})).result.team.active.length,53);
const collection=(await call('collection',{})).result;
assert.equal(collection.owned.length,53);
assert.deepEqual(collection.found,collection.owned);
const welcome=(await call('overview',{})).result.packs.find(pack=>pack.kind==='welcome');
assert(welcome&&!Object.hasOwn(welcome,'cards'));
assert.equal((await call('manage',{mode:'reveal',data:{id:welcome.id,index:0}},signed.idToken,'welcome-card')).result.revealed.length,1);
const recruits=await Promise.all(['first','retry'].map(nonce=>call('manage',{mode:'dailyRecruit'},signed.idToken,nonce)));
assert.equal(recruits[0].result.revealed[0].id,recruits[1].result.revealed[0].id);
assert.equal((await call('overview',{})).result.reserve.filter(copy=>copy.source==='Daily recruit').length,1);
const raw=dbHost+'/v1/projects/demo-rtl/databases/(default)/documents';
async function status(path,token){return (await fetch(raw+path,{headers:{Authorization:'Bearer '+token}})).status;}
assert.equal(await status('/rtl/v1/franchises/'+user.uid,signed.idToken),403);
assert.equal(await status('/rtl/v1/franchises/'+user.uid,workerSigned.idToken),200);
assert.equal(await status('/greenside/platform/accounts/'+user.uid,workerSigned.idToken),403);
const protectedWrite=await fetch(raw+'/greenside/platform/accounts/'+user.uid,{
  method:'PATCH',headers:{Authorization:'Bearer '+workerSigned.idToken,'Content-Type':'application/json'},
  body:JSON.stringify({fields:{name:{stringValue:'Overwritten'}}})
});
assert.equal(protectedWrite.status,403);
assert.equal((await db.doc('rtl/v1/franchises/'+user.uid).get()).data().active,undefined);
assert(Buffer.isBuffer((await db.doc('rtl/v1/franchises/'+user.uid).get()).data().packed));
const purchase=(await call('manage',{mode:'buyPack',data:{level:0}},signed.idToken,'pack-purchase')).result;
assert.equal(purchase.size,3);
assert(!Object.hasOwn(purchase,'cards'));
assert.equal((await call('manage',{mode:'buyPack',data:{level:0}},signed.idToken,'pack-purchase')).result.id,purchase.id);
assert.equal((await call('overview',{})).result.team.balance,250);
const boardId='emulator-0';
const draft=createDraft(boardId,week,0,[{id:user.uid,name:'Coyotes',npc:false,place:1}],at,at+draftTurn*3,'draft-test');
await repo.transaction(async tx=>{
  const team=await tx.get('franchises/'+user.uid);
  tx.set('franchises/'+user.uid,{...team,latestDraft:boardId});
  tx.set('drafts/'+boardId,draft);
});
assert.equal(await status('/rtl/v1/drafts/'+boardId,signed.idToken),403);
const room=(await call('draft',{})).result;
assert.equal(room.onClock.id,user.uid);
const [pick,replay]=await Promise.all([0,1].map(()=>call('draftPick',{board:boardId,turn:0,player:room.open[0]})));
assert.equal(pick.result.picks.length,1);
assert.equal(pick.result.picks[0].copy,replay.result.picks[0].copy);
assert.equal((await repo.get('players/'+pick.result.picks[0].copy)).owner,user.uid);
assert(Buffer.isBuffer((await db.doc('rtl/v1/drafts/'+boardId).get()).data().packed));
for(let i=0;i<2;i++)await repo.transaction(async tx=>tx.set('players/page-'+i,{id:'page-'+i,owner:user.uid,player:i,skills:{}}));
const reserve=await repo.query('players',[['owner','==',user.uid]],[['id','asc']],1,['page-0']);
assert.equal(reserve[0].id,'page-1');
const countPath='control/transactionTest', ledgerPath='control/transactionTestLedger';
let allowCommit, bothRead, attempts=0;
const paused=new Promise(resolve=>{allowCommit=resolve;});
const concurrent=new Promise(resolve=>{bothRead=resolve;});
const firstWrite=repo.transaction(async tx=>{
  const count=(await tx.get(countPath))?.count||0;
  if(++attempts===1){bothRead();await paused;}
  tx.set(countPath,{count:count+1});
  tx.set(ledgerPath,{count:count+1});
});
await concurrent;
try{await repo.transaction(async tx=>tx.set(countPath,{count:3}));}
finally{allowCommit();}
await firstWrite;
assert.equal(attempts,2);
assert.deepEqual(await repo.get(countPath),{count:4});
assert.deepEqual(await repo.get(ledgerPath),{count:4});

const rival=await auth.createUser({email:'rival-'+suffix+'@example.test',password});
await svc.manage(rival.uid,'create',{...profile,name:'Raptors'});
const challenges=await Promise.allSettled(['first','second'].map(nonce=>svc.challenge(user.uid,rival.uid,nonce)));
assert.equal(challenges.filter(result=>result.status==='fulfilled').length,1);
assert.match(challenges.find(result=>result.status==='rejected').reason.message,/already waiting/);
await repo.transaction(async tx=>tx.set('control/launch',{week}));
await svc.bootstrapTeams(at);
await svc.openSeason(at,week);
const start=weekSlots(week)[0], first=(await repo.query('fixtures',[['participants','array-contains',user.uid],['status','==','scheduled']],[['scheduled','asc']],1))[0];
assert.equal(first.scheduled,start);
await svc.playOfficial(first);
const game=(await call('report',{id:first.id})).result;
assert(game.events.length>100);
assert.equal(game.team[0].points,game.score[0]);
assert((await call('leaders',{level:0})).result.rows.length);
const playerId=Object.keys(game.participation[game.teams.findIndex(team=>team.id===user.uid)])
  .find(id=>id.startsWith(user.uid+'-')&&Object.hasOwn(game.players,id));
assert(playerId);
const stats=(await call('profile',{id:playerId})).result.stats.find(row=>row.period===week).stats;
assert.deepEqual(stats,game.players[playerId]);
const savedGroups=await db.collection('rtl/v1/statGroups').get();
assert(savedGroups.docs.length&&savedGroups.docs.every(doc=>Buffer.isBuffer(doc.data().packed)));
assert.equal((await repo.get('snapshots/'+first.id)).seed,game.seed);
const friendly=await svc.exhibition(user.uid,{mode:'paid',nonce:'emulator-friendly'});
assert.equal((await svc.report(user.uid,friendly.id)).type,'exhibition');
const request=new Request(endpoint,{method:'POST'});
assert.equal((await backend.work(request)).status,403);
let authHeader;
const dispatch=await backend.dispatch('https://therecclub-rtl.netlify.app',async (url,settings)=>{
  assert.equal(url.hostname,'therecclub-rtl.netlify.app');
  assert.equal(url.pathname,'/.netlify/functions/rtl-worker-background');
  authHeader=settings.headers.Authorization;
  return new Response(null,{status:202});
});
assert.equal(dispatch.status,204);
assert.equal((await backend.work(new Request(endpoint,{method:'POST',headers:{Authorization:authHeader}}))).status,200);
console.log('Netlify adapter, Firebase token and profile gate, Spark rules, scoped REST transactions, compressed history, and scheduled recovery verified.');
