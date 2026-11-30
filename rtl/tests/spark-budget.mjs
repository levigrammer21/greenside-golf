import assert from 'node:assert/strict';
import {packDocument} from '../spark-store.mjs';
import {MemoryRepository} from '../repository.mjs';
import {LeagueService} from '../service.mjs';
import {centralTime,weekSlots} from '../league.mjs';

const time={value:centralTime('2026-11-29',13)};
const repo=new MemoryRepository(), base=repo.transaction.bind(repo), api=new LeagueService(repo,{salt:'spark-budget-validation-only-seed',now:()=>time.value});
let writes=0,reads=0;
const get=repo.get.bind(repo), query=repo.query.bind(repo);
repo.get=async key=>{reads++;return get(key);};
repo.query=async (...args)=>{const values=await query(...args);reads+=Math.max(1,values.length);return values;};
repo.transaction=action=>base(async tx=>{
  const unique=new Set();
  const result=await action({
    get:key=>{reads++;return tx.get(key);},
    getMany:keys=>{reads+=keys.length;return tx.getMany(keys);},
    query:async (...args)=>{const values=await tx.query(...args);reads+=Math.max(1,values.length);return values;},
    set:(path,data)=>{unique.add(path);tx.set(path,data);},
    delete:(path)=>{unique.add(path);tx.delete(path);}
  });
  writes+=unique.size;
  return result;
});
const profile={name:'Coyote Club',city:'Stroud',abbreviation:'COY',colors:['#345780','#d7f878'],logo:1};
for(let i=0;i<8;i++)await api.manage('human'+i,'create',profile,'found');
await api.tick();
const week='2026-11-30',slots=weekSlots(week);
const one=async (at,name)=>{
  time.value=at;
  const before={reads,writes};
  await api.tick();
  return {name,reads:reads-before.reads,writes:writes-before.writes};
};
const workload=[await one(centralTime(week,1),'Monday open')];
for(const [i,at] of slots.entries())workload.push(await one(at+60000,'Round '+(i+1)));
const across=(indices)=>indices.reduce((a,i)=>({reads:a.reads+workload[i].reads,writes:a.writes+workload[i].writes}),{reads:0,writes:0});
const steady=await one(slots.at(-1)+300000,'An idle tick');
const monday=across([0,1]),saturday=across([5,6]);
const bytes=Object.fromEntries([...repo.values].map(([key,doc])=>[key,packDocument(key.split('/')[0],doc)]).reduce((map,[path,doc])=>{
  const key=path.split('/')[0],payload=doc.packed?.length||0;
  const metadata=Buffer.byteLength(JSON.stringify({...doc,packed:undefined}))+Buffer.byteLength(path)+64;
  map.set(key,(map.get(key)||0)+payload+metadata);
  return map;
},new Map()));
console.log(JSON.stringify({workload,steady,monday,saturday,bytes,weekGames:(await repo.query('fixtures',[['status','==','final']],[],1000)).length},null,2));

assert(saturday.writes<2000);
assert(saturday.reads<2500);
assert(workload.every(x=>x.writes<1500));
assert.equal(steady.writes,0);
assert(bytes.reports+bytes.eventChunks+bytes.snapshots<8*1024*1024);
