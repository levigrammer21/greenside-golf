import {randomBytes} from 'node:crypto';
import {writeFile,readFile} from 'node:fs/promises';

const path=process.argv[2];
if(!path)throw Error('Provide a private file path for the Netlify environment settings.');
try{await readFile(path);throw Error('The worker setup file already exists. Use its existing settings.');}
catch(error){if(error.code!=='ENOENT')throw error;}
const source=await readFile(new URL('../store.mjs',import.meta.url),'utf8');
const key=/apiKey:'([^']+)'/.exec(source)?.[1];
if(!key||!source.includes("projectId:'micrommo-77c6e'"))throw Error('The expected Rec Club project configuration was not found.');
const nonce=randomBytes(10).toString('hex');
const email='rtl-worker-'+nonce+'@example.invalid',password=randomBytes(32).toString('base64url'),entropy=randomBytes(32).toString('hex');
const resp=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+encodeURIComponent(key),{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true}),signal:AbortSignal.timeout(18000)
});
const result=await resp.json();
if(!resp.ok||!result.localId)throw Error('Firebase worker signup failed ('+(result.error?.message||resp.status)+').');
const env={RTL_FIREBASE_UID:result.localId,RTL_FIREBASE_EMAIL:email,RTL_FIREBASE_PASSWORD:password,RTL_ENTROPY:entropy};
await writeFile(path,Object.entries(env).map(([k,v])=>k+'='+v).join('\n')+'\n',{mode:0o600,flag:'wx'});
console.log('Firebase worker UID: '+result.localId);
