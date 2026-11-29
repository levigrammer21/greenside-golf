export const RODS={
  willow:{name:'Willow Rod',price:0,rating:1,control:0,description:'A simple rod for the shallows.'},
  creek:{name:'Creek Runner',price:4500,rating:2,control:.22,description:'A steadier rod for big creek fish.'},
  iron:{name:'Iron Current',price:48000,rating:3,control:.4,description:'Built to hold fish that make a second run.'},
  moon:{name:'Moonwater Rod',price:350000,rating:4,control:.61,description:'Extra control for the rarest fish in the creek.'}
};
export const BAIT={
  none:{name:'No bait',icon:'◦'},
  worm:{name:'Earthworm',icon:'🪱',price:55,count:8,description:'Brings out trout and mud-dwellers.'},
  cricket:{name:'Meadow Cricket',icon:'🦗',price:95,count:8,description:'Draws quick fish up to the surface.'},
  glow:{name:'Glow Grub',icon:'✦',price:285,count:6,description:'Lights up deep water and draws its rarest residents.'}
};
const fish=(name,icon,color,odds,min,max,value,description,fight=1,bait=null,rod=1)=>
  ({name,icon,color,odds,min,max,value,description,fight,bait,rod});
export const FISH={
  shiner:fish('Silver Shiner','🐟','#d1ddd4',26,8,92,8,'A quick flash in the shallows.'),
  chub:fish('Creek Chub','🐟','#b3a67a',20,24,390,11,'Found near the dock pilings.'),
  bluegill:fish('Bluegill','🐟','#7ca4b8',16,42,830,15,'Small fish with a surprising pull.'),
  sunfish:fish('Pumpkinseed Sunfish','🐟','#e1b56e',12,35,690,19,'Spots like sparks along its sides.'),
  perch:fish('Yellow Perch','🐠','#c5b55c',9,78,1450,28,'Look for stripes through the clear water.'),
  crappie:fish('Black Crappie','🐟','#82958a',7,100,2250,41,'Hides in the shadow of the bridge.'),
  bass:fish('Smallmouth Bass','🐟','#889e70',5,185,4300,65,'A strong pull in the main channel.',2),
  catfish:fish('Channel Catfish','🐟','#aa8c78',3,210,10800,105,'A heavy fish from the deep bend.',2),
  gar:fish('Needlenose Gar','🐟','#9bc59d',1.8,460,14500,205,'A rare, narrow fish from the lower creek.',2),
  ghost:fish('Ghost Gar','✦','#bcade6',.2,700,22100,1050,'A pale flash that almost never breaks the surface.',3),
  trout:fish('Roseback Trout','🐟','#e7a2a9',24,150,3600,75,'Pink-backed trout take Earthworms.',2,'worm'),
  burbot:fish('Moss Burbot','🐟','#a2ab7e',12,300,8100,123,'Hunts on the bottom and takes Earthworms.',2,'worm',2),
  dace:fish('Golden Dace','🐟','#eac16d',24,42,560,54,'A gold flash that rises for Meadow Crickets.',1,'cricket'),
  pike:fish('Copper Pike','🐟','#b48664',9,450,17000,350,'Strikes Meadow Crickets and makes a second run.',3,'cricket',2),
  glassfin:fish('Glassfin Eel','✦','#9be5da',17,310,16000,560,'A translucent eel drawn to Glow Grubs.',3,'glow',3),
  koi:fish('Starfall Koi','✦','#ffd39a',5,660,13500,1150,'A comet-colored koi that bites on Glow Grubs.',3,'glow',3),
  sturgeon:fish('Ancient Sturgeon','✦','#b3b6e0',2,4500,51000,2700,'The giant of the creek takes Glow Grubs.',4,'glow',4),
  moonray:fish('Moonveil Ray','✦','#c6b6fa',.55,1500,37000,5400,'Seen by moonlight and drawn to Glow Grubs.',4,'glow',4)
};
export const standardFish=Object.keys(FISH).filter(id=>!FISH[id].bait);
export const specialFish=f=>f.trophy||f.variant||FISH[f.species].fight>=3;
export const tackle=h=>h.gear??{rod:'willow',owned:['willow'],bait:'none',stock:{}};

export function encounter(gear,roll){
  const rod=RODS[gear.rod];
  const pool=Object.entries(FISH).filter(([,fish])=>(!fish.bait||fish.bait===gear.bait)&&fish.rod<=rod.rating);
  let ticket=roll()*pool.reduce((n,[,f])=>n+f.odds,0);
  const species=pool.find(([,f])=>(ticket-=f.odds)<0)?.[0]??pool.at(-1)[0];
  const spec=FISH[species];
  const size=Math.pow(roll(),1.98);
  const trophy=roll()<.007||size>=.977;
  const heavy=size>=.87&&spec.max>=1450;
  const weight=Math.round(spec.min+(spec.max-spec.min)*(trophy?.94+.06*size:size));
  const variant=roll()<(spec.fight>=3?.065:.017)?(roll()<.12?'Star-speckled':'Golden'):null;
  const fight=Math.min(4,spec.fight+Number((heavy||trophy)&&spec.fight<3));
  const rounds=fight>=4?3:fight>=2?2:1;
  const window=.242-(fight-1)*.052+rod.control*.073;
  const beats=Array.from({length:rounds},()=>({center:.48+roll()*.23,window,sweep:1540-(fight-1)*195+rod.control*220}));
  const value=Math.max(2,Math.round(spec.value*(.72+weight/spec.max*1.95)*(trophy?3:1)*(variant==='Star-speckled'?5:variant?2.4:1)));
  return {species,weight,value,variant,trophy,fight,beats,rod:gear.rod,bait:gear.bait};
}
export const gearMatches=(gear,setup)=>gear.rod===setup.rod&&gear.bait===setup.bait;

export function fishPortrait(canvas,f){
  const cx=canvas.getContext('2d');
  const spec=FISH[f.species], main=f.variant?'#f9d390':spec.color;
  const sleek=['gar','ghost','glassfin','pike','sturgeon'].includes(f.species), ray=f.species==='moonray';
  const height=ray?32:sleek?14:23;
  cx.translate(canvas.width*.53,canvas.height*.49);
  cx.lineWidth=1.5;
  const shape=(points,fill,stroke)=>{
    cx.beginPath();cx.moveTo(...points[0]);for(const point of points.slice(1))cx.lineTo(...point);
    cx.closePath();cx.fillStyle=fill;cx.fill();
    if(stroke){cx.strokeStyle=stroke;cx.stroke();}
  };
  const oval=(x,y,w,h,fill)=>{
    cx.beginPath();cx.ellipse(x,y,w,h,0,0,Math.PI*2);cx.fillStyle=fill;cx.fill();
  };
  shape([[-65,-1],[-96,-19],[-89,0],[-98,18]],main,'#564f63');
  shape(ray?[[-52,0],[3,-32],[42,-24],[61,0]]:[[-25,-height*.6],[-7,-height-12],[16,-height-9],[32,-height*.7]],main,'#635767');
  shape(ray?[[-36,0],[8,28],[40,18],[59,0]]:[[-22,8],[9,height+9],[29,10]],main,'#635767');
  const skin=cx.createLinearGradient(0,-height,0,height);
  skin.addColorStop(0,'#637173');skin.addColorStop(.37,main);skin.addColorStop(1,'#f3dcb0');
  oval(0,0,72,height,skin);
  if(sleek)shape([[49,-height*.54],[83,-5],[83,3],[48,9]],skin);
  for(let i=0;i<23;i++){
    const x=(i*17)%104-53,y=Math.sin(i*2.4)*(height*.59);
    oval(x,y,i%4===0?2.7:1.4,i%4===0?1.8:.8,f.variant==='Star-speckled'?'#fff1ab':'#f8f1ccaa');
  }
  oval(59,-3,4.8,4.8,'#fff4cd');oval(60,-3,2.65,2.65,'#313b43');
  cx.strokeStyle='#68716c';cx.beginPath();cx.arc(48,2,7,.8,2.5);cx.stroke();
}
