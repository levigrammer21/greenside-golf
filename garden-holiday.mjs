export const CHRISTMAS_START=Date.UTC(2026,10,29,6);
export const CHRISTMAS_END=Date.UTC(2026,11,31,6);
const DAY=86_400_000;
export const christmasOpen=now=>now>=CHRISTMAS_START&&now<CHRISTMAS_END;
export const christmasDay=now=>Math.floor((now-CHRISTMAS_START)/DAY);
export const christmasReset=now=>CHRISTMAS_START+(christmasDay(now)+1)*DAY;
export const WINTER_SKIES={
  santa:{name:'Santa Flyover',icon:'🛷',mutation:'santagift',frequency:.0035,
    note:'Santa leaves his gift on one random planted bed per garden during each flyover.'},
  candy:{name:'Candy Cane Squall',icon:'🍬',mutation:'candyglaze',frequency:.04,chance:.20,
    note:'Mint-colored flakes can glaze growing or ripe crops.'},
  snow:{name:'Christmas Snow',icon:'❄',mutation:'snowbound',frequency:.12,chance:.32,
    note:'Heavy snowfall can coat growing or ripe crops with bright white crystals.'}
};
export const HOLIDAY_DECOR={
  wreath:{name:'Holly Wreath',icon:'🎀',color:'#a65554'},
  bells:{name:'Jingle Bell Arch',icon:'🔔',color:'#c69748'},
  snowglobe:{name:'Snowglobe Lantern',icon:'❄',color:'#a4cdd7'},
  xmasTree:{name:'Christmas Spruce',icon:'🎄',color:'#678b68'}
};
export const WINTER_MARKET={
  peppermint:{kind:'seed',asset:'peppermint',price:8,count:2},
  cranberry:{kind:'seed',asset:'cranberry',price:13,count:2},
  frostpear:{kind:'seed',asset:'frostpear',price:28,count:1},
  sugarplum:{kind:'seed',asset:'sugarplum',price:48,count:1},
  winterEgg:{kind:'egg',asset:'winter',price:52,count:1},
  wreath:{kind:'decor',asset:'wreath',price:16,count:1},
  bells:{kind:'decor',asset:'bells',price:33,count:1},
  snowglobe:{kind:'decor',asset:'snowglobe',price:48,count:1},
  xmasTree:{kind:'decor',asset:'xmasTree',price:86,count:1}
};
export const WINTER_ERRANDS={
  harvest:{name:'Winter Harvest',verb:'harvest',total:5,reward:12},
  fish:{name:'Creek in the Cold',verb:'land a fish',total:4,reward:11},
  delivery:{name:'Holiday Delivery',verb:'fill a Farm Stand or Town order',total:2,reward:15},
  goods:{name:'Barnyard Gifts',verb:'collect farm goods',total:4,reward:10}
};
const blank=day=>({day,bells:0,progress:{},claimed:{}});
export function winterState(g,now){
  const day=christmasDay(now), saved=g.winter;
  return saved?.day===day?saved:{...blank(day),bells:saved?.bells??0};
}
const activeWinter=(g,now)=>g.winter=winterState(g,now);

export function noteWinterAction(g,op,payload){
  if(!christmasOpen(op.at))return;
  const progress=op.type==='harvest'?['harvest',payload.result.count]:
    op.type==='harvestReady'?['harvest',payload.reduce((sum,p)=>sum+p.result.count,0)]:
    op.type==='catchFish'?['fish',1]:['order','fillTown'].includes(op.type)?['delivery',1]:
    ['collectAnimal','collectBarn'].includes(op.type)?['goods',payload?.count??0]:
    op.type==='crewPulse'?['goods',payload?.gathered??0]:null;
  if(!progress||!progress[1])return;
  const [key,amount]=progress, state=activeWinter(g,op.at);
  state.progress[key]=Math.min(WINTER_ERRANDS[key].total,(state.progress[key]??0)+amount);
}

export function winterAction(g,op,newSeed){
  if(!christmasOpen(op.at))throw Error('The Christmas event has ended.');
  const state=activeWinter(g,op.at);
  if(op.type==='winterClaim'){
    const task=Object.hasOwn(WINTER_ERRANDS,op.task)?WINTER_ERRANDS[op.task]:null;
    if(!task||state.claimed[op.task]||(state.progress[op.task]??0)<task.total)throw Error('That winter errand isn’t ready to claim.');
    if(op.day!==state.day)throw Error('New winter errands are available.');
    state.claimed[op.task]=true;
    state.bells+=task.reward;
    return 'Earned '+task.reward+' Jingle Bells!';
  }
  const offer=Object.hasOwn(WINTER_MARKET,op.item)?WINTER_MARKET[op.item]:null;
  if(!offer)throw Error('Choose a Christmas market item.');
  if(state.bells<offer.price)throw Error('Earn more Jingle Bells first.');
  if(offer.kind==='seed'){
    if(g.seeds.length+offer.count>115)throw Error('Your Seed Tin is full.');
    for(let i=0;i<offer.count;i++)g.seeds.push(newSeed(offer.asset,op.id+'-'+i));
  }else if(offer.kind==='egg'){
    if(g.eggs.length>=12)throw Error('Your egg basket is full.');
    g.eggs.push({id:op.id+'-egg',type:offer.asset});
  }else{
    const box=g.decor.storage??={};
    if((box[offer.asset]??0)>=99)throw Error('Your storage is full for this item.');
    box[offer.asset]=(box[offer.asset]??0)+1;
  }
  state.bells-=offer.price;
  return offer.kind==='decor'?'Stored. Place it from Garden Designer → Decorations.':'Christmas item added to your inventory.';
}
