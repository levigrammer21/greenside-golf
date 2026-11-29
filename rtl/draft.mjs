import {identity,random,rollPlayer} from './catalog.mjs';

export const packPrices=[750,1500,2500,4000,6000];
export const draftRounds=3;
export const draftTurn=20*60000;
export const draftQueueLimit=12;

export function createDraft(id,week,level,order,opensAt,closesAt,seed){
  const pool=new Set(), rng=random(seed);
  while(pool.size<order.length*4)pool.add(rollPlayer(rng,level));
  const prospects=[...pool].sort((a,b)=>identity(b).overall-identity(a).overall||a-b);
  return {id,week,level,order,pool:prospects,picks:[],queues:{},turnSince:Math.min(opensAt,closesAt),closesAt,turnUntil:Math.min(opensAt+draftTurn,closesAt)};
}

export function draftTurnFor(board){
  const index=board.picks.length;
  return index<board.order.length*draftRounds?board.order[index%board.order.length]:null;
}

export function draftView(board,uid){
  const {id,week,level,order,pool,picks,turnUntil,closesAt}=board;
  const taken=new Set(picks.map(p=>p.player));
  return {id,week,level,order,picks,turnUntil,closesAt,onClock:draftTurnFor(board),open:pool.filter(p=>!taken.has(p)),
    queue:(board.queues[uid]||[]).filter(p=>!taken.has(p)),rank:order.findIndex(t=>t.id===uid)+1};
}
