export const INCUBATOR_PRICES=[0,35000,240000];
export const incubatorCount=g=>g.incubatorCount??1;
export const incubatorNests=g=>Array.from({length:incubatorCount(g)},(_,i)=>i===0?g.nest??null:g.extraNests?.[i-1]??null);
export const firstFreeIncubator=g=>incubatorNests(g).findIndex(egg=>!egg);
export function setIncubatorNest(g,i,egg){
  if(i===0){g.nest=egg;return;}
  const extra=g.extraNests??=[null,null];
  extra[i-1]=egg;
}
