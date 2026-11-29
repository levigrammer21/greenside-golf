import {
  LIVESTOCK,applyHomestead,breedingMales,breedingPrice,hasLivestockCollection,collectLivestock,homestead,
  penCapacity,penOccupancy
} from './garden-homestead.mjs?v=4.3.0';
import {EXPANSIONS,FERTILIZERS} from './garden-catalog.mjs?v=4.3.0';
import {bedSite} from './garden-landscape.mjs?v=4.3.0';

const HOUR=3_600_000;
export const HANDS={
  sorter:{name:'Seed Sorter',icon:'🧺',hire:95,wage:12,work:'Puts mutated and bred seeds at the front of your Seed Tin and planting menu.'},
  waterer:{name:'Waterer',icon:'💧',hire:250,wage:35,work:'Waters every growing bed once each harvest cycle.'},
  collector:{name:'Barn Collector',icon:'🥚',hire:525,wage:65,work:'Gathers ready animal goods into your Farm Basket.'},
  breeder:{name:'Animal Breeder',icon:'🐣',hire:1150,wage:140,work:'Pairs adults and welcomes babies in the pens you enable. Normal breeding fees apply.'},
  fertilizer:{name:'Fertilizer Hand',icon:'✦',hire:4800,wage:165,work:'Fertilizes the beds you assign once per harvest cycle. Each dose is bought at the regular price.'}
};
export const handState=(g,key)=>g.crew?.jobs[key];
export const handActive=(g,key,now)=>Boolean(handState(g,key)?.enabled&&handState(g,key).paidUntil>now);
export const crewPen=(g,species)=>g.crew?.pens[species]===true;
export const crewDose=(g,plot)=>g.crew?.doses?.[plot]??null;
const canWater=(plant,at)=>plant&&!plant.watered&&plant.ready>at;
const canFertilize=(plant,at)=>plant&&!plant.fertilizer&&plant.ready>at;
function fertilizerTargets(g,at){
  return g.slots.flatMap((plant,plot)=>{
    const dose=crewDose(g,plot), spec=Object.hasOwn(FERTILIZERS,dose)?FERTILIZERS[dose]:null;
    return spec&&canFertilize(plant,at)?[{plant,dose,price:spec.price}]:[];
  });
}
const seedScore=seed=>(seed.mutations?.length??Number(!!seed.mutation))*1200+
  seed.generation*40+(seed.genes.size+seed.genes.yield+seed.genes.vigor)*.1;
export const compareSeeds=(a,b)=>seedScore(b)-seedScore(a);

function breedCandidates(g,now){
  const h=homestead(g);
  const mothers=h.animals.filter(a=>crewPen(g,a.species)&&a.sex==='female');
  const births=mothers.filter(a=>a.pregnancy?.ready<=now);
  const pairs=[];
  for(const species of new Set(mothers.map(m=>m.species))){
    if(penOccupancy(h,species)>=penCapacity(h,species)||g.coins<breedingPrice(species))continue;
    for(const mother of mothers.filter(m=>m.species===species)){
      const father=breedingMales(h,mother,now).sort((a,b)=>b.genes.fertility-a.genes.fertility)[0];
      if(father){pairs.push({mother,father});break;}
    }
  }
  return {births,pairs};
}

export function pendingCrew(g,now) {
  if(!g.crew)return false;
  if(Object.values(g.crew.jobs).some(hand=>hand.enabled&&hand.paidUntil<=now))return true;
  if(handActive(g,'waterer',now)&&g.slots.some(plant=>canWater(plant,now)))return true;
  if(handActive(g,'fertilizer',now)&&fertilizerTargets(g,now).some(({price})=>g.coins>=price))return true;
  if(handActive(g,'collector',now)&&hasLivestockCollection(homestead(g),now))return true;
  if(handActive(g,'breeder',now)){
    const {births,pairs}=breedCandidates(g,now);
    return Boolean(births.length||pairs.length);
  }
  return false;
}

export function applyCrew(g,op,roll,spend,{waterPlant,fertilizePlant}){
  const crew=g.crew??={jobs:{},pens:{}};
  const {type,at,hand:key}=op;
  if(type==='crewBed'){
    const {plot,dose}=op;
    if(!crew.jobs.fertilizer)throw Error('Hire the Fertilizer Hand first.');
    if(!Number.isInteger(plot)||plot<0||plot>=EXPANSIONS[g.expansion].count||bedSite(g,plot)===null)
      throw Error('Choose a placed garden bed.');
    if(dose!==null&&!Object.hasOwn(FERTILIZERS,dose))throw Error('Choose a fertilizer or turn this bed off.');
    const doses=crew.doses??={};
    if(dose===null)delete doses[plot];
    else doses[plot]=dose;
    return {message:dose?'Bed '+(plot+1)+' assigned '+FERTILIZERS[dose].name+'.':'Auto-fertilizing turned off for Bed '+(plot+1)+'.'};
  }
  if(type==='crewPen'){
    if(!Object.hasOwn(LIVESTOCK,op.species)||!crew.jobs.breeder)throw Error('Hire the Animal Breeder first.');
    if(typeof op.enabled!=='boolean')throw Error('Choose whether to enable this pen.');
    crew.pens[op.species]=op.enabled;
    return {message:'Auto-breeding '+(crew.pens[op.species]?'enabled':'paused')+' for this pen.'};
  }
  if(type==='hireHand'||type==='toggleHand'){
    const spec=Object.hasOwn(HANDS,key)?HANDS[key]:null;
    if(!spec)throw Error('Choose a farmhand.');
    const hand=crew.jobs[key];
    if(type==='hireHand'){
      if(hand)throw Error('You already hired this farmhand.');
      spend(g,spec.hire+spec.wage);
      crew.jobs[key]={enabled:true,paidUntil:at+HOUR};
      return {message:spec.name+' started working.'};
    }
    if(!hand)throw Error('Hire this farmhand first.');
    if(typeof op.enabled!=='boolean')throw Error('Choose whether to resume this shift.');
    if(!op.enabled){
      hand.enabled=false;
      return {message:spec.name+' paused.'};
    }
    if(hand.enabled)return {message:spec.name+' is already working.'};
    if(hand.paidUntil<=at){spend(g,spec.wage);hand.paidUntil=at+HOUR;}
    hand.enabled=true;
    return {message:spec.name+' is back to work.'};
  }
  const payload={watered:0,fertilized:0,gathered:0,bred:0,born:[],paused:[]};
  for(const [key,hand] of Object.entries(crew.jobs)){
    if(!hand.enabled||hand.paidUntil>at)continue;
    const spec=HANDS[key];
    if(g.coins<spec.wage){
      hand.enabled=false;
      payload.paused.push(spec.name);
    }else{
      spend(g,spec.wage);
      hand.paidUntil=at+HOUR;
    }
  }
  if(handActive(g,'waterer',at))for(const plant of g.slots){
    if(!canWater(plant,at))continue;
    waterPlant(g,plant,at);
    payload.watered++;
  }
  if(handActive(g,'fertilizer',at))for(const {plant,dose,price} of fertilizerTargets(g,at)){
    if(g.coins<price)continue;
    fertilizePlant(g,plant,dose,at);
    payload.fertilized++;
  }
  if(handActive(g,'collector',at)&&g.homestead)
    payload.gathered=collectLivestock(g.homestead,g.homestead.animals,at);
  if(handActive(g,'breeder',at)){
    const {births,pairs}=breedCandidates(g,at);
    for(const mother of births){
      const result=applyHomestead(g,{...op,type:'birthAnimal',animal:mother.id},roll);
      payload.born.push(result.payload);
    }
    for(const {mother,father} of pairs){
      if(g.coins<breedingPrice(mother.species))continue;
      applyHomestead(g,{...op,id:op.id+'-'+mother.id,type:'breedAnimal',animal:mother.id,father:father.id},roll);
      payload.bred++;
    }
  }
  return {message:'',payload};
}
