import {CROPS,orders} from './garden-core.mjs?v=4.4.0';
import {FISH,LIVESTOCK,homestead,townOrders,orderItems} from './garden-homestead.mjs?v=4.4.0';
import {fairRound,fairEvents,fairEndgame,fairCandidates,fairScore} from './garden-endgame.mjs?v=4.4.0';

export function taskProgress(g,now){
  const h=homestead(g), results={};
  for(const o of townOrders(h,now)){
    if(o.done)continue;
    const label=o.kind==='stock'?LIVESTOCK[o.item].product:o.item?FISH[o.item].name:'fish';
    results[o.id]={title:o.name,label,count:Math.min(o.qty,orderItems(h,o)),total:o.qty,tab:'town',
      verb:o.kind==='fish'?'caught':'collected'};
  }
  for(const o of orders(g,now)){
    if(o.done||o.lock)continue;
    const count=g.produce.filter(p=>!p.locked&&p.crop===o.crop&&Boolean(p.mutation)===o.mutation).reduce((n,p)=>n+p.count,0);
    results['stand-'+o.id]={title:'Farm Stand',label:(o.mutation?'Mutated ':'')+CROPS[o.crop].name,
      count:Math.min(count,o.qty),total:o.qty,tab:'market',verb:'picked'};
  }
  const round=fairRound(now);
  for(const event of fairEvents(round)){
    const best=fairEndgame(g).fair[round]?.[event.kind]?.score??0;
    const item=fairCandidates(g,event,now)[0];
    if(!item||fairScore(event,item)<=best)continue;
    results['fair-'+event.kind]={title:'County Fair',label:event.name,count:1,total:1,tab:'fairSeason',verb:'eligible'};
  }
  return results;
}

export function advancedTasks(previous,current,now){
  const before=taskProgress(previous,now);
  return Object.entries(taskProgress(current,now)).filter(([id,p])=>p.count>(before[id]?.count??0)).map(([,p])=>p);
}
export const progressText=p=>p.count+'/'+p.total+' '+p.verb+' · '+p.label+(p.count===p.total?' · Ready':'');
