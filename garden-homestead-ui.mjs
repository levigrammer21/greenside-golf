import {
  FISH,LIVESTOCK,GRADE_NAMES,ANIMAL_SHINY_CHANCE,adult,animalPrice,animalTitle,animalWorth,animalGenetics,animalSaleBlock,
  breedingMales,breedingPrice,hasLivestockCollection,canProduce,orderItems,penCapacity,penOccupancy,penPrice,productGrade,
  productReady,productWorth,sexLabel,townEnds,townOrders
} from './garden-homestead.mjs?v=4.0.0';

export function homesteadUI({btn,empty,esc,genes,hint,row,saleLabel,section,tags,timer,token,weightLabel}) {
  const coins=n=>saleLabel(n)+' coins';
  const genetics=a=>animalGenetics(a).toLocaleString(undefined,{maximumFractionDigits:2});
  const keepButton=a=>btn(a.kept?'Unkeep':'Keep','keepAnimal',a.id,a.kept?'is-selected':'quiet',
    'data-enable="'+!a.kept+'" aria-pressed="'+Boolean(a.kept)+'"');
  const sortOrders={genetics:'Overall genetics',size:'Size',yield:'Yield',quality:'Quality',fertility:'Fertility',value:'Sale value'};
  const fishArt=f=>token(FISH[f.species].icon,FISH[f.species].color);
  const animalArt=a=>token(LIVESTOCK[a.species].icon,a.shiny?'#f8dd8a':LIVESTOCK[a.species].color);
  const shiny=a=>a.shiny?tags('✦ Shiny','shiny'):'';
  const hero=(type,title,subtitle)=>'<div class="bb-homestead-hero bb-homestead-'+type+'"><div><strong>'+title+'</strong><p>'+subtitle+'</p></div></div>';
  const choices=(entries,current,event)=>'<div class="bb-farm-choices">'+Object.entries(entries).map(([id,spec])=>
    btn('<span aria-hidden="true">'+spec.icon+'</span> '+spec.name,event,id,current===id?'is-selected':'','aria-pressed="'+(current===id)+'"')).join('')+'</div>';
  function animal(a,now,actions=''){
    const spec=LIVESTOCK[a.species], ready=productReady(a,now);
    const status=a.pregnancy?'Baby '+timer(a.pregnancy.ready,'ready to welcome'):!adult(a,now)?
      'Grows up in '+timer(a.matureAt):canProduce(a)?ready?ready+' ready to collect':spec.product+' in '+timer(a.productAt):
      a.breedAfter>now?'Breeding rest · '+timer(a.breedAfter):'Ready to breed';
    return row({art:animalArt(a),title:esc(animalTitle(a))+' '+shiny(a),
      sub:sexLabel(a)+' · '+status,actions});
  }
  function stockRows(h){
    return Object.entries(h.stock).map(([key,n])=>{
      const [id,grade]=key.split(':'), spec=LIVESTOCK[id];
      return row({art:token(spec.productIcon,spec.color),title:spec.product+' × '+n,
        sub:GRADE_NAMES[grade]+' · '+coins(productWorth(id,grade))+' each',
        actions:btn('Sell '+(n>1?'stack':'one'),'stockSaleAsk',key,'quiet')});
    }).join('');
  }
  const farm = (h,id,now,{breeder,auto}) => {
    const perPen=species=>h.animals.filter(animal=>animal.species===species);
    const gather=hasLivestockCollection(h,now);
    const basket=section('Farm Basket',stockRows(h)||empty('Collect from your animals to fill the basket.'),btn('Town Orders','tab','town','quiet'));
    const header=hero('barn','The Barnyard',h.animals.length?String(h.animals.length)+' animals across your farm.':'Choose a pen to buy your first animals.');
    const tools='<div class="bb-small-actions">'+(gather?btn('Collect all goods','collectBarn','','primary'):'')+
      btn('Manage herd','herdOpen','','primary')+btn('Breeding Book','tab','lines')+btn('Farmhands','tab','crew','quiet')+'</div>';
    if(!id)return header+tools+'<div class="bb-pen-grid" aria-label="Animal pens">'+Object.entries(LIVESTOCK).map(([key,spec])=>{
      const residents=perPen(key), ready=residents.reduce((n,a)=>n+productReady(a,now),0);
      const births=residents.filter(a=>a.pregnancy?.ready<=now).length;
      return btn(animalArt({species:key})+'<span><b>'+spec.name+'</b><small>'+
        (residents.length?residents.length+' '+(residents.length===1?'animal':'animals'):coins(animalPrice(h,key)))+'</small>'+
        (births||ready?'<small class="bb-pen-ready">'+(births?'Baby ready':ready+' goods ready')+'</small>':'')+
        '</span>','animalSpecies',key,'bb-pen-card');
    }).join('')+'</div>'+basket;
    const spec=LIVESTOCK[id], residents=perPen(id);
    const space=penCapacity(h,id), used=penOccupancy(h,id);
    const goBack=btn('‹ All pens','animalSpecies','','quiet');
    const available=used<space;
    const buy=btn('Buy animal · '+coins(animalPrice(h,id)),'animalPenBuy',id,'primary',available?'':'disabled');
    const rows=residents.map(a=>{
      const males=available?breedingMales(h,a,now):[];
      const quick=a.pregnancy?.ready<=now?btn('Welcome baby','birthAnimal',a.id,'primary'):
        males.length===1?btn('Breed · '+saleLabel(breedingPrice(id)),'quickBreed',a.id,'','data-father="'+esc(males[0].id)+'"'):
        males.length>1?btn('Breed…','animalCare',a.id):'';
      return animal(a,now,'<div class="bb-small-actions">'+quick+
        btn('Care','animalCare',a.id,'quiet','aria-label="Care for '+esc(animalTitle(a))+'"')+'</div>');
    }).join('');
    return '<div class="bb-small-actions">'+goBack+btn('Manage herd','herdOpen',id,'primary')+(gather?btn('Collect all goods','collectBarn','','primary'):'')+'</div>'+
      section(spec.name+' Pen',rows||empty('This pen is empty.'),tags(used+'/'+space+' spaces'))+
      '<div class="bb-small-actions">'+buy+
      ((h.pens[id]??0)<2?btn('Expand pen','penAsk',id,'quiet'):'')+'</div>'+
      (breeder?'<div class="bb-mini-line">'+hint('Farmhand breeding')+
        btn(auto?'On · Pause':'Off · Enable','crewPen',id,auto?'is-selected':'quiet','data-enable="'+!auto+'" aria-pressed="'+auto+'"')+'</div>':'')+basket;
  };
  function care(h,a,now){
    const spec=LIVESTOCK[a.species], ready=productReady(a,now), males=breedingMales(h,a,now);
    const pregnancy=a.pregnancy?btn(a.pregnancy.ready<=now?'Welcome baby':'Baby in '+timer(a.pregnancy.ready),
      'birthAnimal',a.id,'primary','data-baby-ready="'+a.pregnancy.ready+'" '+(a.pregnancy.ready>now?'disabled':'')):'';
    const breed=males.length&&penOccupancy(h,a.species)<penCapacity(h,a.species)?
      '<form class="bb-inline-form" data-form="farmBreed" data-item="'+esc(a.id)+'"><label>Father <select name="father" required>'+
      males.map(m=>'<option value="'+esc(m.id)+'">'+esc(animalTitle(m))+' · '+m.genes.fertility+' fertility</option>').join('')+
      '</select></label><button class="bb-button primary" type="submit">Breed · '+coins(breedingPrice(a.species))+'</button></form>'+
      hint('Babies inherit traits from both parents. Shiny odds '+(ANIMAL_SHINY_CHANCE*100)+'%, or 6% with a shiny parent.') :
      a.sex==='female'&&!a.pregnancy?hint('Breeding needs a ready adult male and female, plus one free pen space.'):'';
    const verb={sheep:'Shear',cow:'Milk',goat:'Milk'}[a.species]??'Collect';
    return animal(a,now)+
      '<div class="bb-mini-line">'+tags('Genetics '+genetics(a)+'/100')+keepButton(a)+'</div>'+
      (canProduce(a)?hint(GRADE_NAMES[productGrade(a)]+' '+spec.product+' · '+coins(productWorth(a.species,productGrade(a)))+' each'):'')+
      '<div class="bb-small-actions">'+(ready?btn(verb+' · '+ready,'collectAnimal',a.id,'primary'):'')+pregnancy+'</div>'+breed+
      '<details class="bb-seed-group bb-animal-options"><summary>Genetics, name and sale</summary>'+genes(a)+
      hint('Yield makes goods ready sooner. Quality improves their sale grade. All four traits affect sale value.')+
      '<form class="bb-inline-form" data-form="farmName" data-item="'+esc(a.id)+'"><label>Name <input name="name" maxlength="20" autocomplete="off" value="'+esc(a.name)+'"></label>'+
      '<button class="bb-button" type="submit">Save name</button></form>'+
      (animalSaleBlock(a)?hint(animalSaleBlock(a)+' · Sale locked'):btn('Sell · '+coins(animalWorth(a,now)),'animalSaleAsk',a.id,'quiet'))+'</details>';
  }
  function herd(h,now,{species,sex,sort,picked}){
    const filter=(name,label,items,value)=>'<div><label for="bb-'+name+'">'+label+'</label><select id="bb-'+name+'" name="'+name+'">'+
      Object.entries(items).map(([k,title])=>'<option value="'+k+'" '+(k===value?'selected':'')+'>'+esc(title)+'</option>').join('')+'</select></div>';
    const animals=h.animals.filter(a=>(!species||a.species===species)&&(!sex||a.sex===sex));
    const metric=sort==='genetics'?animalGenetics:sort==='value'?a=>animalWorth(a,now):a=>a.genes[sort];
    animals.sort((a,b)=>metric(b)-metric(a)||animalGenetics(b)-animalGenetics(a)||a.born-b.born||a.id.localeCompare(b.id));
    const cards=animals.map(a=>{
      const label=a.name||sexLabel(a), blocked=animalSaleBlock(a);
      const art=animalArt(a), title=esc(label);
      const select='<label class="bb-herd-pick"><input type="checkbox" name="herdAnimal" value="'+esc(a.id)+'" '+
        (picked.has(a.id)&&!blocked?'checked ':'')+(blocked?'disabled ':'')+'aria-label="Select '+title+' for sale">'+
        '<span>'+(blocked?blocked:'Sell')+'</span></label>';
      return '<article class="bb-herd-card">'+row({art,title:title+' '+shiny(a),
        sub:LIVESTOCK[a.species].name+' · '+(a.sex==='male'?'Male':'Female')+' · Gen '+a.generation+' · '+(adult(a,now)?'Adult':'Baby'),
        actions:keepButton(a)})+
        '<div class="bb-herd-score"><b>'+genetics(a)+' <small>/ 100 overall</small></b><span>'+coins(animalWorth(a,now))+'</span></div>'+
        genes(a)+
        '<div class="bb-herd-card-foot">'+select+btn('Care','animalCare',a.id,'quiet','aria-label="Care for '+title+'"')+'</div></article>';
    });
    return '<div class="bb-section-head"><h2>Herd Manager</h2>'+btn('Back to pens','herdBack','','quiet')+'</div>'+
      '<div class="bb-herd-filters">'+filter('herdSpecies','Species',{'':'All species',...Object.fromEntries(Object.entries(LIVESTOCK).map(([k,v])=>[k,v.name]))},species)+
      filter('herdSex','Sex',{'':'All',female:'Female',male:'Male'},sex)+filter('herdSort','Sort by',sortOrders,sort)+'</div>'+
      hint('Overall is the average of all four traits. Use Keep to protect animals from sale.')+
      (cards.length?'<div class="bb-herd-list">'+cards.join('')+'</div>':empty('No animals match these filters.'))+
      '<div class="bb-herd-footer"><span aria-live="polite" data-herd-total>0 selected</span>'+
      btn('Review sale','herdReview','','primary','disabled')+'</div>';
  }
  const catchSub=f=>weightLabel(f.weight)+' · '+coins(f.value)+(f.trophy?' '+tags('✦ Trophy','shiny'):'');
  const fishing=(h)=>hero('creek','Creek Fishing','A cast takes a few seconds. Reel when the marker reaches the green zone.')+
    '<div class="bb-small-actions">'+btn('Cast line','castFish','','primary',h.fish.length>=80?'disabled':'')+
    btn('Fishing Records','tab','fishRecords')+btn('Town Orders','tab','town')+'</div>'+
    section('Creel · '+h.fish.length+'/80',h.fish.map(f=>row({art:fishArt(f),title:FISH[f.species].name,
      sub:catchSub(f),actions:btn('Sell',f.trophy?'fishSaleAsk':'sellFish',f.id,'quiet')})).join('')||
      empty('Your catch will show up here. Sell fish for coins or bring them to town.'),
      h.fish.length>1?btn('Sell all','creelAsk','','quiet'):'');
  const caught=f=>'<div class="bb-fish-result '+(f.trophy?'is-trophy':'')+'">'+fishArt(f)+
    '<strong>'+FISH[f.species].name+'</strong><span>'+catchSub(f)+'</span></div>'+
    '<div class="bb-small-actions">'+btn('Cast again','castFish','','primary')+btn('Sell for '+coins(f.value),'sellFish',f.id)+'</div>';
  const records=(h,id,board,mode)=>{
    const spec=FISH[id], personal=h.records[id];
    const ranks=key=>board?.[key]?.length?board[key].map((r,i)=>row({
      art:token(String(i+1),spec.color),title:esc(r.name),sub:weightLabel(r[key].weight)+(r[key].trophy?' '+tags('✦ Trophy','shiny'):'')
    })).join(''):empty('No club catches for this species yet.');
    return choices(FISH,id,'fishSpecies')+section(spec.name,hint(spec.description)+
      (personal?'<div class="bb-record-pair"><div><span>Your biggest</span><b>'+weightLabel(personal.big.weight)+'</b></div>'+
      '<div><span>Your smallest</span><b>'+weightLabel(personal.small.weight)+'</b></div></div>':empty('Catch this fish to set your first records.')),
      personal?tags(personal.count+' caught'):'')+
      (mode!=='cloud'?hint('Sign in with a synced garden to see the club leaderboards.'):board?.error?
        hint(board.error)+btn('Reload','reloadFishBoard'):board?
        section('Club · Biggest',ranks('big'))+section('Club · Smallest',ranks('small')):hint('Loading club records…'));
  };
  const town=(h,now)=>hero('town','Town Orders','Fill orders from your farm basket and creel. The lowest-value eligible items go first.')+
    section('Today’s Requests',townOrders(h,now).map(o=>{
      const got=orderItems(h,o);
      const desc=o.kind==='stock'?LIVESTOCK[o.item].product:o.item?FISH[o.item].name:'Any fish';
      const art=o.kind==='stock'?token(LIVESTOCK[o.item].productIcon,LIVESTOCK[o.item].color):o.item?fishArt({species:o.item}):token('🐟','#aaccc3');
      return row({art,title:o.name,sub:o.qty+' × '+desc+' · '+coins(o.reward),
        actions:o.done?tags('Delivered','heritable'):btn(got>=o.qty?'Deliver':Math.min(got,o.qty)+'/'+o.qty,'fillTown',o.id,got>=o.qty?'primary':'quiet',got<o.qty?'disabled':'')});
    }).join(''),timer(townEnds(now),'Refreshing'));
  return {farm,care,herd,fishing,caught,records,town,coins};
}

export function playFishing(dialog,onLand,onSound) {
  const note=dialog.querySelector('[data-fishing-note]');
  const meter=dialog.querySelector('.bb-reel-meter');
  const button=dialog.querySelector('[data-reel]');
  const biteAt=performance.now()+850+Math.random()*1050;
  const center=.53+Math.random()*.11;
  const sweep=1420;
  meter.style.setProperty('--target',(center*100)+'%');
  let frame,finished=false,started=false;
  const stop=()=>{finished=true;cancelAnimationFrame(frame);};
  const miss=msg=>{
    stop();note.textContent=msg;onSound('miss');
    button.textContent='Cast again';button.dataset.bb='castFish';
    button.focus({preventScroll:true});
  };
  const tick=t=>{
    if(finished||!dialog.open||!meter.isConnected)return;
    const p=(t-biteAt)/sweep;
    if(p>1){miss('The fish got away. Ready for another cast?');return;}
    if(p>=0&&!started){
      started=true;
      meter.classList.add('is-biting');
      note.textContent='Bite! Reel when the marker is green.';
      onSound('bite');
    }
    meter.style.setProperty('--position',Math.max(0,p*100)+'%');
    frame=requestAnimationFrame(tick);
  };
  button.addEventListener('click',event=>{
    if(finished)return;
    event.stopPropagation();
    const p=(performance.now()-biteAt)/sweep;
    if(p<0){miss('Too early. Wait for the bite.');return;}
    const error=Math.abs(p-center);
    if(error>.26){miss('That one slipped off the hook. Try again?');return;}
    stop();button.disabled=true;note.textContent=error<=.115?'Great reel!':'Fish on!';
    onLand(Math.max(0,1-error/.26));
  });
  dialog.addEventListener('close',()=>{if(!dialog.open||!meter.isConnected)stop();},{once:true});
  button.focus({preventScroll:true});
  frame=requestAnimationFrame(tick);
}
