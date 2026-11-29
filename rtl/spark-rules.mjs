import {execFileSync} from 'node:child_process';
import {writeFile,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const PROJECT='micrommo-77c6e';
const ruleHost='https://firebaserules.googleapis.com/v1/';
const marker='// Road to the League backend. Only the dedicated login may access this namespace.';
const header=/(^\s*match \/databases\/\{database\}\/documents\s*\{[^\S\n]*\n)/m;
const plainSignedIn=/function signedIn\(\) \{ return request\.auth != null; \}/;
export function applyWorkerRules(source,uid) {
  if(!/^[A-Za-z0-9_-]{8,128}$/.test(uid))throw Error('Enter the dedicated Firebase worker UID.');
  if(source.includes(marker)){
    if(!source.includes("request.auth.uid == '"+uid+"'"))throw Error('Live rules already identify a different football login.');
    return source;
  }
  if(!header.test(source)||!plainSignedIn.test(source))throw Error('Live rules differ from the expected Rec Club structure. Review the existing rules before publishing.');
  if(/match\s+\/rtl(?:\/|\s)/.test(source))throw Error('Live rules already contain an RTL match. Review it before publishing.');
  const updated=source.replace(plainSignedIn,()=>"function signedIn() { return request.auth != null && request.auth.uid != '"+uid+"'; }");
  return updated.replace(header,(_line,open)=>open+
`    ${marker}
    match /rtl/v1/{collection}/{record} {
      allow read, write: if request.auth != null && request.auth.uid == '${uid}';
    }

`);
}
async function releaseRequest(path,token) {
  const response=await fetch(ruleHost+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Could not read the live Firebase rules ('+response.status+'). Confirm the signed-in Google account owns The Rec Club.');
  return response.json();
}
async function deploy(uid){
  const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim();
  const releasePath='projects/'+PROJECT+'/releases/cloud.firestore';
  const live=await releaseRequest(releasePath,token);
  if(!live.rulesetName?.startsWith('projects/'+PROJECT+'/rulesets/'))throw Error('The live Firestore rules reference is unexpected.');
  const rules=await releaseRequest(live.rulesetName,token);
  if(rules.source?.files?.length!==1||!rules.source.files[0].content)throw Error('Live rules have multiple source files. Review the configuration before publishing.');
  const source=rules.source.files[0].content,updated=applyWorkerRules(source,uid);
  const pendingRules='firestore.spark.local.rules', pendingConfig='firebase.spark.local.json';
  await writeFile(pendingRules,updated,{mode:0o600,flag:'wx'});
  try{
    await writeFile(pendingConfig,JSON.stringify({firestore:{rules:pendingRules,indexes:'firestore.indexes.json'}}),{mode:0o600,flag:'wx'});
    const latest=await releaseRequest(releasePath,token);
    if(latest.rulesetName!==live.rulesetName)throw Error('Live rules changed during preparation. Run this command again.');
    execFileSync('npx',['--yes','firebase-tools@15.37.0','deploy','--config',pendingConfig,'--project',PROJECT,'--only',
      'firestore:rules,firestore:indexes','--non-interactive'],{stdio:'inherit'});
    console.log('Road to the League Firestore rules and indexes submitted on Firebase Spark.');
  } finally {
    await Promise.allSettled([unlink(pendingRules),unlink(pendingConfig)]);
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{await deploy(process.argv[2]);}catch(error){console.error(error.message);process.exitCode=1;}
}
