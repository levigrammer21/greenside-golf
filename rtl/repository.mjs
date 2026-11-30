// Domain transactions work with either Firestore or the deterministic test repository.
export class FirestoreRepository {
  constructor(db){this.root=db.doc('rtl/v1');this.db=db;}
  ref(path){return this.root.collection(path.split('/')[0]).doc(path.split('/')[1]);}
  async get(path){return (await this.ref(path).get()).data()??null;}
  async query(collection, filters=[], sort=[], limit=100, after=null){
    const query=this.makeQuery(collection,filters,sort,limit,after);
    return (await query.get()).docs.map(d=>d.data());
  }
  makeQuery(collection,filters,sort,limit,after){
    let q=this.root.collection(collection);
    for(const [name,op,value] of filters)q=q.where(name,op,value);
    for(const [name,direction] of sort)q=q.orderBy(name,direction);
    if(after!==null)q=q.startAfter(...after);
    return q.limit(limit);
  }
  transaction(action){
    return this.db.runTransaction(async t=>{
      const writes=new Map();
      const tx={
        get:async path=>writes.has(path)?writes.get(path):(await t.get(this.ref(path))).data()??null,
        getMany:async paths=>{
          const needed=[...new Set(paths)].filter(path=>!writes.has(path));
          const docs=needed.length?await t.getAll(...needed.map(path=>this.ref(path))):[];
          const data=new Map(needed.map((path,i)=>[path,docs[i].data()??null]));
          return paths.map(path=>writes.has(path)?writes.get(path):data.get(path));
        },
        query:async (collection,filters=[],sort=[],limit=100,after=null)=>(await t.get(this.makeQuery(collection,filters,sort,limit,after))).docs.map(d=>d.data()),
        set:(path,data)=>writes.set(path,data),
        delete:path=>writes.set(path,null)
      };
      const answer=await action(tx);
      for(const [path,data] of writes){
        if(data===null)t.delete(this.ref(path));
        else t.set(this.ref(path),data);
      }
      return answer;
    });
  }
}
function readQuery(map,collection,filters,sort,limit,after) {
  const test=(x,op,y)=>op==='=='?x===y:op==='<='?x<=y:op==='>='?x>=y:op==='<'?x<y:op==='>'?x>y:op==='array-contains'?x?.includes(y):false;
  const compare=(a,b)=>a===b?0:a>b?1:-1;
  const field=(data,path)=>path.split('.').reduce((value,key)=>value?.[key],data);
  return [...map].filter(([path])=>path.startsWith(collection+'/')).map(([,d])=>d)
    .filter(d=>filters.every(([k,op,v])=>test(field(d,k),op,v)))
    .sort((a,b)=>sort.reduce((n,[k,d])=>n||compare(field(a,k),field(b,k))*(d==='desc'?-1:1),0)||
      (sort.length?compare(a.id,b.id)*(sort.at(-1)[1]==='desc'?-1:1):0))
    .filter(d=>after===null||sort.reduce((n,[k,dir],i)=>n||compare(field(d,k),after[i])*(dir==='desc'?-1:1),0)>0)
    .slice(0,limit).map(d=>structuredClone(d));
}
export class MemoryRepository {
  values=new Map();
  queue=Promise.resolve();
  async get(path){return structuredClone(this.values.get(path)??null);}
  async query(c,f=[],s=[],l=100,a=null){return readQuery(this.values,c,f,s,l,a);}
  transaction(action){
    const result=this.queue.then(async()=>{
      const writes=new Map();
      const tx={
        get:async path=>structuredClone(writes.has(path)?writes.get(path):this.values.get(path)??null),
        getMany:async paths=>paths.map(path=>structuredClone(writes.has(path)?writes.get(path):this.values.get(path)??null)),
        query:(c,f=[],s=[],l=100,a=null)=>readQuery(this.values,c,f,s,l,a),
        set:(path,data)=>writes.set(path,structuredClone(data)),
        delete:path=>writes.set(path,null)
      };
      const output=await action(tx);
      for(const [path,data] of writes)data===null?this.values.delete(path):this.values.set(path,data);
      return output;
    });
    this.queue=result.catch(()=>{});
    return result;
  }
}
