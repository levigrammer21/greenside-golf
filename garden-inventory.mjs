export const STORAGE_LIMIT={seed:200,crop:240};
const ACTIVE_LIMIT={seed:115,crop:145};

export function stockItems(g,kind,inStorage=false){
  const key=kind==='seed'?'seeds':'produce';
  return inStorage?(g.inventoryStorage?.[key]??[]):g[key];
}

export function stockSelection(items,ids){
  if(!Array.isArray(ids)||!ids.length||ids.length>items.length||new Set(ids).size!==ids.length)
    throw Error('Choose the items you want to use.');
  const selected=new Set(ids), found=items.filter(item=>selected.has(item.id));
  if(found.length!==selected.size)throw Error('One of those items has already moved. Check your inventory.');
  return found;
}

export function requireUnlocked(items){
  if(items.some(item=>item?.locked))throw Error('Unlock the item first.');
}

export function addHarvest(to,item,limit,message){
  const stack=to.find(p=>p.id===item.id);
  if(stack){
    stack.count+=item.count;
    stack.value+=item.value;
    if(item.locked)stack.locked=true;
  }else{
    if(to.length>=limit)throw Error(message);
    to.unshift(item);
  }
}

export function manageStock(g,op){
  const {kind,stored}=op;
  if((kind!=='seed'&&kind!=='crop')||typeof stored!=='boolean')throw Error('Choose an inventory location.');
  const key=kind==='seed'?'seeds':'produce';
  const from=stockItems(g,kind,stored);
  if(op.type==='lockStock'){
    if(typeof op.locked!=='boolean')throw Error('Choose Lock or Unlock.');
    const [item]=stockSelection(from,[op.item]);
    if(op.locked)item.locked=true;
    else delete item.locked;
    return (kind==='seed'?'Seed':'Harvest')+(op.locked?' locked.':' unlocked.');
  }
  const selected=stockSelection(from,op.items);
  const storage=g.inventoryStorage??={seeds:[],produce:[]};
  const to=stored?g[key]:storage[key], limit=(stored?ACTIVE_LIMIT:STORAGE_LIMIT)[kind];
  const destination=stored?(kind==='seed'?'the Seed Tin':'the Basket'):'Storage';
  const full='Make room in '+destination+' first.';
  for(const item of selected){
    if(kind==='crop')addHarvest(to,item,limit,full);
    else{
      if(to.some(seed=>seed.id===item.id))throw Error('That seed is already in '+destination+'.');
      if(to.length>=limit)throw Error(full);
      to.push(item);
    }
  }
  const ids=new Set(op.items);
  const remaining=from.filter(item=>!ids.has(item.id));
  if(stored)storage[key]=remaining;
  else g[key]=remaining;
  return 'Moved '+selected.length+(kind==='seed'?(selected.length===1?' seed':' seeds'):(selected.length===1?' harvest stack':' harvest stacks'))+' to '+destination+'.';
}
