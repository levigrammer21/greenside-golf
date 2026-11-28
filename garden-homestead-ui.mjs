import {
  FISH,LIVESTOCK,GRADE_NAMES,ANIMAL_SHINY_CHANCE,adult,animalPrice,animalTitle,animalWorth,
  breedingMales,breedingPrice,canProduce,orderItems,penCapacity,penOccupancy,penPrice,productGrade,
  productReady,productWorth,sexLabel,townEnds,townOrders
} from './garden-homestead.mjs?v=3.0.0';

export function homesteadUI({btn,empty,esc,genes,hint,row,saleLabel,section,tags,timer,token,weightLabel}) {
  const coins=n=>saleLabel(n)+' coins';
  const fishArt=f=>token(FISH[f.species].icon,FISH[f.species].color);
  const animalArt=a=>token(LIVESTOCK[a.species].icon,a.shiny?'#f8dd8a':LIVESTOCK[a.species].color);
  const shiny=a=>a.shiny?tags('✦ Shiny','shiny'):'';
  const hero=(type,title,subtitle)=>'<div class="bb-homestead-hero bb-homestead-'+type+'"><div><strong>'+title+'</strong><p>'+subtitle+'</p></div></div>';
  const choices=(entries,current,event)=>'<div class="bb-farm-choices">'+Object.entries(entries).map(([id,spec])=>
    btn('<span aria-hidden="true">'+spec.icon+'</span> '+spec.name,event,id,current===id?'is-selected':'','aria-pressed="'+(current===id)+'"')).join('')+'</div>';
  function animal(a,now,showCare=true){
    const spec=LIVESTOCK[a.species], ready=productReady(a,now);
    const status=a.pregnancy?'Baby '+timer(a.pregnancy.ready,'ready to welcome'):!adult(a,now)?
      'Grows up in '+timer(a.matureAt):canProduce(a)?ready?ready+' ready to collect':spec.product+' in '+timer(a.productAt):
      a.breedAfter>now?'Breeding rest · '+timer(a.breedAfter):'Ready to breed';
    return row({art:animalArt(a),title:esc(animalTitle(a))+' '+shiny(a),
      sub:sexLabel(a)+' · '+status,actions:showCare?btn('Care','animalCare',a.id,'quiet','aria-label="Care for '+esc(animalTitle(a))+'"'):''});
  }
  function stockRows(h){
    return Object.entries(h.stock).map(([key,n])=>{
      const [id,grade]=key.split(':'), spec=LIVESTOCK[id];
      return row({art:token(spec.productIcon,spec.color),title:spec.product+' × '+n,
        sub:GRADE_NAMES[grade]+' · '+coins(productWorth(id,grade))+' each',
        actions:btn('Sell '+(n>1?'stack':'one'),'stockSaleAsk',key,'quiet')});
    }).join('');
  }
  const farm = (h,id,now) => {
    const spec=LIVESTOCK[id], residents=h.animals.filter(a=>a.species===id);
    const ready=residents.find(a=>productReady(a,now));
    const space=penCapacity(h,id), used=penOccupancy(h,id);
    const button=(sex)=>btn('Buy '+spec[sex],'animalBuyAsk',id,'','data-sex="'+sex+'" '+(used>=space?'disabled':''));
    return hero('barn','The Barnyard','Raise animals, collect goods, and breed for better genetics.')+
      choices(LIVESTOCK,id,'animalSpecies')+
      section(spec.name+' Pen',
        '<div class="bb-small-actions">'+button('female')+button('male')+'</div>'+
        hint(coins(animalPrice(h,id))+' each. The price rises after every purchase.')+
        (residents.map(a=>animal(a,now)).join('')||empty('This pen is empty.'))+
        '<div class="bb-small-actions">'+(ready?btn('Collect pen','collectPen',ready.id,'primary'):'')+
        ((h.pens[id]??0)<2?btn('Expand · '+coins(penPrice(h,id)),'penAsk',id):'')+'</div>',tags(used+'/'+space+' spaces'))+
      section('Farm Basket',stockRows(h)||empty('Collect goods from your animals to fill the basket.'),btn('Town Orders','tab','town','quiet'));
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
    return animal(a,now,false)+genes(a)+hint('Yield makes goods ready sooner. Quality can improve their sale grade. All four traits help determine what a baby sells for.')+
      (canProduce(a)?hint(GRADE_NAMES[productGrade(a)]+' '+spec.product+' · '+coins(productWorth(a.species,productGrade(a)))+' each'):'')+
      '<div class="bb-small-actions">'+(ready?btn(verb+' · '+ready,'collectAnimal',a.id,'primary'):'')+pregnancy+'</div>'+breed+
      '<form class="bb-inline-form" data-form="farmName" data-item="'+esc(a.id)+'"><label>Name <input name="name" maxlength="20" autocomplete="off" value="'+esc(a.name)+'"></label>'+
      '<button class="bb-button" type="submit">Save name</button></form>'+
      (a.pregnancy?'':btn('Sell · '+coins(animalWorth(a,now)),'animalSaleAsk',a.id,'quiet'));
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
  return {farm,care,fishing,caught,records,town,coins};
}

export function playFishing(dialog,onLand) {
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
    stop();note.textContent=msg;
    button.textContent='Cast again';button.dataset.bb='castFish';
    button.focus({preventScroll:true});
  };
  const tick=t=>{
    if(finished||!dialog.open||!meter.isConnected)return;
    const p=(t-biteAt)/sweep;
    if(p>1){miss('The fish got away. Ready for another cast?');return;}
    if(p>=0&&!started){started=true;meter.classList.add('is-biting');note.textContent='Bite! Reel when the marker is green.';}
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
