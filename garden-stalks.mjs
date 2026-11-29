const INTERVAL=15*60_000;
export const STALK_FEE=6;
export const STALKS={
  sprout:{name:'Sprout Supply',tier:'Low-priced',base:900,volatility:.50,seed:461,icon:'🌱',color:'#73965e'},
  creek:{name:'Creekside Co-op',tier:'Mid-priced',base:28000,volatility:.86,seed:829,icon:'💧',color:'#5c9b9e'},
  moon:{name:'Moonwater Orchards',tier:'High-priced',base:350000,volatility:1.26,seed:2119,icon:'🌙',color:'#9a79a6'}
};
export const stalkTick=now=>Math.floor(now/INTERVAL);
export const stalkClose=tick=>(tick+1)*INTERVAL;

function noise(tick,seed){
  let n=(tick^Math.imul(seed,0x9e3779b1))>>>0;
  n=Math.imul(n^n>>>16,0x7feb352d);
  n=Math.imul(n^n>>>15,0x846ca68b);
  return ((n^n>>>16)>>>0)/0x80000000-1;
}
function trend(tick,period,seed){
  const segment=Math.floor(tick/period), progress=tick/period-segment;
  return noise(segment,seed)*(1-progress)+noise(segment+1,seed)*progress;
}
export function stalkPrice(stock,tick){
  const {base,volatility,seed}=STALKS[stock];
  const move=.57*trend(tick,9,seed)+.31*trend(tick,3,seed+171)+.12*noise(tick,seed+29);
  return Math.round(base*Math.max(.16,1+move*volatility));
}

export const stalkHolding=(g,stock)=>g.stalks?.holdings[stock]??{shares:0,cost:0};
export function tradeQuote(price,shares,side){
  if(!Number.isSafeInteger(shares)||shares<1||!['buy','sell'].includes(side))return null;
  const gross=price*shares;
  if(!Number.isSafeInteger(gross))return null;
  const fee=Math.floor(gross/100)*STALK_FEE+Math.ceil((gross%100)*STALK_FEE/100);
  const total=side==='buy'?gross+fee:gross-fee;
  return Number.isSafeInteger(total)?{gross,fee,total}:null;
}

export function tradeStalks(g,op,spend){
  const {stock,side,shares,at,tick}=op;
  if(!Object.hasOwn(STALKS,stock))throw Error('Choose a Stalk Market stock.');
  if(tick!==stalkTick(at))throw Error('Prices updated. Refresh the quote to trade.');
  const price=stalkPrice(stock,tick), quote=tradeQuote(price,shares,side);
  if(!quote)throw Error('Enter a valid number of shares.');
  const book=g.stalks??={holdings:{},history:[]};
  const holding=stalkHolding(g,stock);
  const receipt={stock,side,shares,price,fee:quote.fee,total:quote.total,at};
  if(side==='buy'){
    const count=holding.shares+shares, cost=holding.cost+quote.total;
    if(!Number.isSafeInteger(count)||!Number.isSafeInteger(cost))throw Error('That order is too large.');
    spend(g,quote.total);
    book.holdings[stock]={shares:count,cost};
  }else{
    if(holding.shares<shares)throw Error('You don’t own that many shares.');
    if(!Number.isSafeInteger(g.coins+quote.total))throw Error('That sale is too large.');
    const left=holding.shares-shares;
    const remaining=left?Math.round(holding.cost*(left/holding.shares)):0;
    receipt.profit=quote.total-(holding.cost-remaining);
    g.coins+=quote.total;
    if(left)book.holdings[stock]={shares:left,cost:remaining};
    else delete book.holdings[stock];
  }
  book.history=[receipt,...book.history].slice(0,6);
  return receipt;
}
