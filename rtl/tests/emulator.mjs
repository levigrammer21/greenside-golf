import assert from 'node:assert/strict';
import {getApps,initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {FirestoreRepository} from '../repository.mjs';
import {LeagueService} from '../service.mjs';
import {centralTime,weekSlots} from '../league.mjs';

const projectId='demo-rtl',authUrl='http://127.0.0.1:9099';
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')
  throw Error('Run this test against local Firestore and Auth emulators for demo-rtl.');
process.env.RTL_ENTROPY='local-emulator-testing-only-secret-v1';
process.env.GCLOUD_PROJECT=projectId;
if(!getApps().length)initializeApp({projectId});
const {rtlApi}=await import('../firebase.mjs');
const db=getFirestore(),auth=getAuth(), password='emulator-testing-only-password';
const suffix=Date.now(),email='rtl-'+suffix+'@example.test';
const user=await auth.createUser({email,password});
const signed=await fetch(authUrl+'/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})
}).then(r=>r.json());
async function call(action,payload,token=signed.idToken,nonce='test-call'){
  try{
    const decoded=token?await auth.verifyIdToken(token):null;
    const request={data:{action,payload,nonce},...(decoded?{auth:{uid:decoded.uid,token:decoded}}:{})};
    return {result:await rtlApi.run(request)};
  }catch(error){return {error:{status:error.code.toUpperCase().replaceAll('-','_')}};}
}
assert.equal((await call('overview',{},null)).error.status,'UNAUTHENTICATED');
assert.equal((await call('overview',{})).error.status,'FAILED_PRECONDITION');
await db.doc('greenside/platform/accounts/'+user.uid).set({id:user.uid,name:'Tester'});
assert.equal((await call('overview',{})).result.team,null);
const profile={city:'Stroud',name:'Coyotes',abbreviation:'STC',logo:4,colors:['#354968','#d7f878']};
assert.equal((await call('manage',{mode:'create',data:profile})).result.id,user.uid);
assert.equal((await call('overview',{})).result.team.active.length,53);
const forbidden=await fetch('http://127.0.0.1:8080/v1/projects/demo-rtl/databases/(default)/documents/rtl/v1/franchises/'+user.uid,
  {headers:{Authorization:'Bearer '+signed.idToken}});
assert.equal(forbidden.status,403);
const repo=new FirestoreRepository(db);
const week='2026-11-30', at=centralTime('2026-11-29',13), svc=new LeagueService(repo,{salt:'emulator-play-by-play-secret',now:()=>at});
const data=await repo.get('franchises/'+user.uid);
data.joinedAt=at;
await repo.transaction(async tx=>tx.set('franchises/'+user.uid,data));
await svc.openSeason(at,week);
const start=weekSlots(week)[0], first=(await repo.query('fixtures',[['participants','array-contains',user.uid],['status','==','scheduled']],[['scheduled','asc']],1))[0];
assert.equal(first.scheduled,start);
await svc.playOfficial(first);
const game=(await call('report',{id:first.id})).result;
assert(game.events.length>100);
assert.equal(game.team[0].points,game.score[0]);
const friendly=await svc.exhibition(user.uid,{mode:'paid',nonce:'emulator-friendly'});
assert.equal((await svc.report(user.uid,friendly.id)).type,'exhibition');
console.log('Firebase callable auth, shared account gate, direct security rules, Firestore match snapshots, report chunks and exhibition verified.');
