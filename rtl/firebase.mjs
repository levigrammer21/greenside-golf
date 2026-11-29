import {getApps,initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {onSchedule} from 'firebase-functions/v2/scheduler';
import {defineSecret} from 'firebase-functions/params';
import {FirestoreRepository} from './repository.mjs';
import {GameError,LeagueService} from './service.mjs';

if(!getApps().length)initializeApp();
const database=getFirestore();
const secret=defineSecret('RTL_ENTROPY');
const options={region:'us-central1',secrets:[secret],maxInstances:5};
const service=()=>new LeagueService(new FirestoreRepository(database),{salt:secret.value()});
function gameError(error){
  if(error instanceof GameError)return new HttpsError(error.code,error.message);
  console.error(error);
  return new HttpsError('internal','The league could not process this request. Try again shortly.');
}
export const rtlApi=onCall({...options,timeoutSeconds:120},async request=>{
  if(!request.auth)throw new HttpsError('unauthenticated','Sign in to The Rec Club.');
  const uid=request.auth.uid;
  if(!(await database.doc('greenside/platform/accounts/'+uid).get()).exists)
    throw new HttpsError('failed-precondition','Choose your Rec Club username first.');
  const {action,payload={},nonce}=request.data||{};
  try{
    const api=service();
    if(action==='overview')return await api.overview(uid);
    if(action==='manage')return await api.manage(uid,payload.mode,payload.data,nonce);
    if(action==='reserve')return await api.roster(uid,payload.after);
    if(action==='markets')return await api.markets(payload);
    if(action==='league')return await api.league(payload.level,payload.week);
    if(action==='report')return await api.report(uid,payload.id);
    if(action==='profile')return await api.profile(uid,payload.id);
    if(action==='scouting')return await api.scouting(payload.id);
    if(action==='exhibitions')return await api.exhibitions(uid);
    if(action==='exhibition')return await api.exhibition(uid,{...payload,nonce});
    if(action==='challenge')return await api.challenge(uid,payload.target,nonce);
    if(action==='clubs')return await api.clubs();
    if(action==='history')return await api.history(uid);
    if(action==='leaders')return await api.leaders(uid,payload);
    throw new HttpsError('invalid-argument','Unknown game request.');
  }catch(error){throw error instanceof HttpsError?error:gameError(error);}
});
export const rtlTick=onSchedule({...options,schedule:'*/5 * * * *',timeZone:'America/Chicago',timeoutSeconds:480,maxInstances:1,retryCount:3,minBackoffSeconds:30},async ()=>{
  await service().tick();
});
export const rtlRecover=onCall({...options,timeoutSeconds:480,maxInstances:1},async request=>{
  if(request.auth?.token.rtlAdmin!==true)throw new HttpsError('permission-denied','League administrator access required.');
  try{return await service().tick();}catch(error){throw gameError(error);}
});
