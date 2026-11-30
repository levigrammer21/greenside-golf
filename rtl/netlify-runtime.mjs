import {createHmac,timingSafeEqual,verify as verifySignature} from 'node:crypto';
import {VERSION} from './catalog.mjs';
import {GameError,LeagueService} from './service.mjs';
import {SparkRepository} from './spark-store.mjs';

const project='micrommo-77c6e';
const publicFirebaseKey='AIzaSyA4-X-N-wAFnmPwZcJ-SnWJKMI-mNa2kQs';
const defaultOrigin='https://levigrammer21.github.io';
const certUrl='https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const authOrigin='https://identitytoolkit.googleapis.com';
const firestoreOrigin='https://firestore.googleapis.com';
const authError=()=>new GameError('unauthenticated','Sign in to The Rec Club.');
const validUid=uid=>typeof uid==='string'&&/^[A-Za-z0-9_:-]{1,128}$/.test(uid);

function claimsOf(token){
  try{
    if(typeof token!=='string'||token.length>10000)throw Error();
    const [header,claims,signature,rest]=token.split('.');
    if(rest!==undefined||signature===undefined)throw Error();
    return {header:JSON.parse(Buffer.from(header,'base64url')),claims:JSON.parse(Buffer.from(claims,'base64url')),values:[header,claims,signature]};
  }catch{throw authError();}
}

export function verifyTokens({project,fetcher=fetch,now=Date.now}){
  let certs={},expires=0,pending;
  async function refresh(){
    const response=await fetcher(certUrl,{signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new GameError('unavailable','Firebase sign-in verification is temporarily unavailable.');
    const received=await response.json();
    certs=received;
    const maxAge=Number(/max-age=(\d+)/i.exec(response.headers.get('cache-control')||'')?.[1])||300;
    expires=now()+maxAge*1000;
  }
  return async token=>{
    const {header,claims,values}=claimsOf(token), time=Math.floor(now()/1000);
    if(header.alg!=='RS256'||typeof header.kid!=='string'||claims.aud!==project||
      claims.iss!=='https://securetoken.google.com/'+project||!validUid(claims.sub)||
      !Number.isInteger(claims.exp)||claims.exp<=time||!Number.isInteger(claims.iat)||claims.iat>time+60||
      !Number.isInteger(claims.auth_time)||claims.auth_time>time+60)throw authError();
    if(now()>=expires){
      pending ||= refresh().finally(()=>{pending=null;});
      await pending;
    }
    const key=Object.hasOwn(certs,header.kid)&&certs[header.kid];
    if(!key||!verifySignature('RSA-SHA256',Buffer.from(values[0]+'.'+values[1]),key,Buffer.from(values[2],'base64url')))throw authError();
    return claims.sub;
  };
}

export function createBackend({email,password,workerUid,salt,projectId=project,key=publicFirebaseKey,fetcher=fetch,
  authHost=authOrigin,dbHost=firestoreOrigin,webOrigin=defaultOrigin,verifyToken,now=Date.now}){
  const ready=typeof email==='string'&&email.includes('@')&&typeof password==='string'&&password.length>=16&&
    validUid(workerUid)&&typeof salt==='string'&&salt.length>=32;
  let cached=null,signingIn=null;
  async function signIn(){
    if(!ready)throw new GameError('unavailable','The football server is still being configured.');
    const response=await fetcher(authHost+'/v1/accounts:signInWithPassword?key='+encodeURIComponent(key),{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true}),
      signal:AbortSignal.timeout(15000)
    });
    if(!response.ok)throw new GameError('unavailable','The football server could not connect to Firebase.');
    const user=await response.json();
    if(user.localId!==workerUid||!user.idToken)throw new GameError('unavailable','The football server identity does not match its configuration.');
    cached={value:user.idToken,until:Date.now()+Math.max(1,Number(user.expiresIn||3600)-60)*1000};
    return cached.value;
  }
  const token=()=>{
    if(cached&&cached.until>Date.now())return Promise.resolve(cached.value);
    signingIn ||= signIn().finally(()=>{signingIn=null;});
    return signingIn;
  };
  const repo=new SparkRepository({project:projectId,token,fetcher,origin:dbHost});
  const verify=verifyToken||verifyTokens({project:projectId,fetcher});
  const api=()=>new LeagueService(repo,{salt,now});
  const workerAuth=ready?'Bearer '+createHmac('sha256',salt).update('rtl-netlify-worker-v1').digest('hex'):'';
  const same=(given,expected)=>typeof given==='string'&&Buffer.byteLength(given)===Buffer.byteLength(expected)&&
    timingSafeEqual(Buffer.from(given),Buffer.from(expected));
  async function profileUid(request){
    const credential=/^Bearer ([A-Za-z0-9_.-]+)$/.exec(request.headers.get('authorization')||'')?.[1];
    if(!credential)throw authError();
    const uid=await verify(credential);
    if(!validUid(uid)||uid===workerUid)throw authError();
    try{await repo.request('/greenside/platform/accounts/'+uid,undefined,credential);}
    catch(error){
      if(error.code==='NOT_FOUND')throw new GameError('failed-precondition','Choose your Rec Club username first.');
      if(error.code==='PERMISSION_DENIED'||error.code==='UNAUTHENTICATED')throw authError();
      throw error;
    }
    return uid;
  }
  const cors={'Access-Control-Allow-Origin':webOrigin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':'Authorization, Content-Type','Cache-Control':'no-store'};
  const message=(data,status=200)=>Response.json(data,{status,headers:cors});
  async function handle(request){
    if(request.headers.has('origin')&&request.headers.get('origin')!==webOrigin)return message({error:{message:'Open Road to the League from The Rec Club.'}},403);
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
    if(request.method==='GET')return message({game:'Road to the League',version:VERSION,ready},ready?200:503);
    if(request.method!=='POST')return message({error:{message:'Method not supported.'}},405);
    try{
      if(!ready)throw new GameError('unavailable','The football server is still being configured.');
      const uid=await profileUid(request);
      const raw=await request.text();
      if(raw.length>50_000)throw new GameError('invalid-argument','That request is too large.');
      let data;
      try{data=JSON.parse(raw).data;}catch{throw new GameError('invalid-argument','Invalid request body.');}
      const {action,payload={},nonce}=data||{};
      const league=api();
      const handlers={
        overview:()=>league.overview(uid),
        manage:()=>league.manage(uid,payload.mode,payload.data,nonce),
        packs:()=>league.packs(uid,payload.after),
        draft:()=>league.draft(uid),
        draftQueue:()=>league.draftQueue(uid,payload),
        draftPick:()=>league.draftPick(uid,payload),
        reserve:()=>league.roster(uid,payload.after),
        markets:()=>league.markets(payload),
        league:()=>league.league(payload.level,payload.week),
        report:()=>league.report(uid,payload.id),
        profile:()=>league.profile(uid,payload.id),
        collection:()=>league.collection(uid),
        scouting:()=>league.scouting(payload.id),
        exhibitions:()=>league.exhibitions(uid),
        exhibition:()=>league.exhibition(uid,{...payload,nonce}),
        challenge:()=>league.challenge(uid,payload.target,nonce),
        clubs:()=>league.clubs(),
        history:()=>league.history(uid),
        leaders:()=>league.leaders(uid,payload)
      };
      if(!Object.hasOwn(handlers,action))throw new GameError('invalid-argument','Unknown game request.');
      return message({result:await handlers[action]()});
    }catch(error){
      const code=error instanceof GameError?error.code:error.code==='RESOURCE_EXHAUSTED'?'unavailable':'internal';
      if(!(error instanceof GameError))console.error('RTL operation failed',error.code||error.name);
      const status={unauthenticated:401,'permission-denied':403,'not-found':404,'invalid-argument':400,'failed-precondition':409,unavailable:503,internal:500}[code];
      return message({error:{status:code.toUpperCase().replaceAll('-','_'),message:error instanceof GameError?error.message:
        code==='unavailable'?'The shared Firebase allowance is temporarily exhausted. Your progress is saved.':
        'The league could not process this request. Try again shortly.'}},status||500);
    }
  }
  async function work(request){
    if(!ready||request.method!=='POST'||!same(request.headers.get('authorization'),workerAuth))return new Response(null,{status:403});
    const at=now();
    const result=await api().tick(at,at+390000);
    console.log('RTL scheduled job',result.status,result.week||'');
    return Response.json(result);
  }
  async function dispatch(siteUrl,send=fetcher){
    if(!ready)throw Error('RTL worker settings are missing.');
    const url=new URL(siteUrl);
    if(url.protocol!=='https:'||!url.hostname.endsWith('.netlify.app'))throw Error('RTL requires its Netlify HTTPS service URL.');
    const response=await send(new URL('/.netlify/functions/rtl-worker-background',url),{
      method:'POST',headers:{Authorization:workerAuth},redirect:'error',signal:AbortSignal.timeout(15000)
    });
    if(response.status!==202)throw Error('RTL scheduler could not start the worker ('+response.status+').');
    return new Response(null,{status:204});
  }
  return {handle,work,dispatch,repo};
}

export function liveBackend(){
  return createBackend({email:process.env.RTL_FIREBASE_EMAIL,password:process.env.RTL_FIREBASE_PASSWORD,
    workerUid:process.env.RTL_FIREBASE_UID,salt:process.env.RTL_ENTROPY});
}
