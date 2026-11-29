import {gzipSync,gunzipSync} from 'node:zlib';
import {identity} from './catalog.mjs';

const compactFields = {
  snapshots:['input'], reports:['players','participation','scoring','drives'],
  eventChunks:['events'], franchises:['active','depth','exhibitionDepth','recentTendencies'],
  playerStats:['periods'], leaderBoards:['players']
};

function compactInputs(teams){
  return teams.map(({roster,...team})=>({...team,roster:roster.map(copy=>{
    const {id,player,energy,stats}=copy, base=identity(player).stats;
    const changes=Object.fromEntries(Object.entries(stats).filter(([key,v])=>base[key]!==v));
    return [id,player,energy,...(Object.keys(changes).length?[changes]:[])];
  })}));
}
function restoreInputs(teams){
  return teams.map(({roster,...team})=>({...team,roster:roster.map(row=>{
    if(!Array.isArray(row))return row;
    const [id,player,energy,changes]=row, base=identity(player);
    return {id,player,energy,name:base.name,position:base.position,stats:{...base.stats,...changes}};
  })}));
}
export function packDocument(collection,document){
  const keys=compactFields[collection];
  if(!keys)return document;
  const packed={}, top={...document};
  for(const key of keys)if(Object.hasOwn(top,key)){
    packed[key]=collection==='snapshots'&&key==='input'?compactInputs(top[key]):top[key];
    delete top[key];
  }
  return {...top,packed: gzipSync(JSON.stringify(packed))};
}
function unpackDocument(data){
  if(!Buffer.isBuffer(data.packed))return data;
  const {packed,...top}=data;
  const content=JSON.parse(gunzipSync(packed).toString('utf8'));
  if(content.input)content.input=restoreInputs(content.input);
  return {...top,...content};
}
function value(data){
  if(data===null)return {nullValue:null};
  if(Buffer.isBuffer(data)) return {bytesValue:data.toString('base64')};
  if(Array.isArray(data))return {arrayValue:{values:data.map(value)}};
  if(typeof data==='boolean')return {booleanValue:data};
  if(typeof data==='string')return {stringValue:data};
  if(Number.isSafeInteger(data))return {integerValue:String(data)};
  if(typeof data==='number'&&Number.isFinite(data))return {doubleValue:data};
  if(data&&typeof data==='object')return {mapValue:{fields:fields(data)}};
  throw Error('Unsupported Firestore field value.');
}
const fields=object=>Object.fromEntries(Object.entries(object).filter(([,v])=>v!==undefined).map(([k,v])=>[k,value(v)]));
function fromValue(v){
  if('nullValue' in v)return null;
  if('integerValue' in v)return Number(v.integerValue);
  if('booleanValue' in v)return v.booleanValue;
  if('doubleValue' in v)return v.doubleValue;
  if('stringValue' in v)return v.stringValue;
  if('bytesValue' in v)return Buffer.from(v.bytesValue,'base64');
  if('arrayValue' in v)return (v.arrayValue.values||[]).map(fromValue);
  if('mapValue' in v)return decode(v.mapValue.fields);
  throw Error('Unsupported Firestore response value.');
}
const decode=(data={})=>Object.fromEntries(Object.entries(data).map(([k,v])=>[k,fromValue(v)]));
const ops={'==':'EQUAL','<=':'LESS_THAN_OR_EQUAL','>=':'GREATER_THAN_OR_EQUAL','<':'LESS_THAN','>':'GREATER_THAN','array-contains':'ARRAY_CONTAINS'};
const readDocument=doc=>doc?.fields?unpackDocument(decode(doc.fields)):null;
class StoreError extends Error {
  constructor(code){super('Firestore request failed ('+code+').');this.code=code;}
}

export class SparkRepository {
  constructor({project,token,fetcher=fetch,origin='https://firestore.googleapis.com'}){
    this.base='projects/'+project+'/databases/(default)/documents';
    this.root=this.base+'/rtl/v1';
    this.url=origin+'/v1/'+this.base;
    this.token=token;
    this.fetch=fetcher;
  }
  async request(path,body,token){
    const resp=await this.fetch(this.url+path,{
      method:body===undefined?'GET':'POST',
      headers:{Authorization:'Bearer '+(token||await this.token()),...(body===undefined?{}:{'Content-Type':'application/json'})},
      ...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(25000)
    });
    const result=await resp.json();
    if(!resp.ok)throw new StoreError(result.error?.status||resp.status);
    return result;
  }
  async get(path){
    try{return readDocument(await this.request('/rtl/v1/'+path));}
    catch(error){if(error.code==='NOT_FOUND')return null;throw error;}
  }
  async query(collection,filters=[],sort=[],limit=100,after=null,transaction){
    const structuredQuery={from:[{collectionId:collection}],limit};
    if(filters.length){
      const clauses=filters.map(([fieldPath,op,operand])=>({fieldFilter:{field:{fieldPath},op:ops[op],value:value(operand)}}));
      structuredQuery.where=clauses.length===1?clauses[0]:{compositeFilter:{op:'AND',filters:clauses}};
    }
    if(sort.length)structuredQuery.orderBy=sort.map(([fieldPath,dir])=>({field:{fieldPath},direction:dir==='asc'?'ASCENDING':'DESCENDING'}));
    if(after!==null)structuredQuery.startAt={values:after.map(value),before:false};
    const result=await this.request('/rtl/v1:runQuery',{structuredQuery,...(transaction?{transaction}:{} )});
    return result.flatMap(row=>row.document?[readDocument(row.document)]:[]);
  }
  async batch(paths,transaction){
    if(!paths.length)return new Map();
    const documents=paths.map(p=>this.root+'/'+p);
    const data=await this.request(':batchGet',{documents,transaction});
    return new Map(data.map(row=>row.found
      ?[row.found.name.slice(this.root.length+1),readDocument(row.found)]
      :[row.missing.slice(this.root.length+1),null]));
  }
  async transaction(action){
    for(let attempt=0;attempt<5;attempt++){
      let transaction;
      try{
        ({transaction}=await this.request(':beginTransaction',{options:{readWrite:{}}}));
        const writes=new Map(),reads=new Map();
        const getMany=async paths=>{
          const needed=[...new Set(paths)].filter(path=>!writes.has(path)&&!reads.has(path));
          for(let i=0;i<needed.length;i+=200){
            for(const [k,v] of await this.batch(needed.slice(i,i+200),transaction))reads.set(k,v);
          }
          return paths.map(path=>writes.has(path)?writes.get(path):reads.get(path)??null);
        };
        const answer=await action({
          get:async path=>(await getMany([path]))[0],getMany,
          query:(c,f=[],s=[],l=100,a=null)=>this.query(c,f,s,l,a,transaction),
          set:(path,data)=>writes.set(path,data), delete:path=>writes.set(path,null)
        });
        if(writes.size){
          await this.request(':commit',{transaction,writes:[...writes].map(([path,data])=>{
            const name=this.root+'/'+path;
            return data===null?{delete:name}:{update:{name,fields:fields(packDocument(path.split('/')[0],data))}};
          })});
        }else await this.request(':rollback',{transaction});
        return answer;
      }catch(error){
        if(transaction)await this.request(':rollback',{transaction}).catch(()=>{});
        if(error.code!=='ABORTED'||attempt===4)throw error;
        await new Promise(resolve=>setTimeout(resolve,50+100*attempt+Math.random()*100));
      }
    }
  }
}
