import {ELEMENTS,SPECIES} from './content.mjs';
import {random} from './creatures.mjs';
const cache=new Map();
const dark='#20182e',eyes='#fff2bb';
// Each body recipe is authored on a 40 × 40 sprite grid. Pairings reuse the
// anatomy with a second pose, a defining appendage, and their own markings.
const silhouettes={
  fox:{body:[9,22,19,10],head:[23,16,12,11],feet:[[11,28,5,6],[25,26,5,7]],extra:[[9,27,2,22,2,13,7,15,13,24],[24,18,24,10,29,15,33,10,34,19]]},
  tortoise:{body:[6,17,26,15],head:[30,22,8,8],feet:[[8,27,7,7],[22,28,7,6]],extra:[[9,25,8,18,13,14,25,14,32,23,29,28]]},
  moth:{body:[17,15,8,20],head:[15,9,10,10],feet:[[12,23,2,7],[26,23,2,7]],extra:[[18,20,3,9,2,20,7,30,17,27],[22,20,37,9,38,20,33,30,23,27],[16,13,10,6,15,7,20,12],[22,12,27,5,29,7,25,14]]},
  drake:{body:[7,20,24,12],head:[23,13,14,13],feet:[[11,28,6,6],[26,27,6,7]],extra:[[10,26,4,18,2,23,6,29],[14,22,10,10,20,13,22,20],[25,14,28,7,32,14,36,10,36,18]]},
  wisp:{body:[10,16,20,18],head:[15,10,14,16],feet:[],extra:[[9,28,9,19,4,21,8,10,13,18,17,14,18,5,25,11,24,19,33,16,30,24,34,29,25,34]]},
  otter:{body:[11,22,20,9],head:[23,15,12,13],feet:[[13,26,6,7],[24,27,6,6]],extra:[[14,29,6,29,2,32,9,34,17,33],[23,19,23,14,29,14,34,17,36,23,30,25]]},
  ray:{body:[10,17,20,12],head:[14,17,12,8],feet:[],extra:[[15,18,2,13,4,23,9,29,17,26],[25,18,37,13,36,24,31,29,23,26],[21,26,20,34,28,37,34,34,25,33,24,26]]},
  heron:{body:[12,17,15,10],head:[22,9,10,8],feet:[[16,24,2,10],[22,24,2,10]],extra:[[22,24,21,13,26,10,28,25],[28,11,39,14,29,16],[15,19,6,16,9,26,17,27]]},
  snail:{body:[6,24,28,9],head:[27,21,10,9],feet:[],extra:[[8,26,8,16,13,11,24,11,30,18,28,28],[29,23,28,13,30,12,32,24],[33,23,35,12,37,13,36,24]]},
  eel:{body:[16,17,19,12],head:[26,15,12,12],feet:[],extra:[[21,20,11,21,9,28,2,26,3,14,8,17,9,22,17,16],[16,25,14,34,23,31,26,24],[21,18,22,10,29,17]]},
  boar:{body:[7,17,23,15],head:[24,18,12,12],feet:[[10,28,5,6],[24,27,6,7]],extra:[[8,24,4,23,4,17,7,19],[13,19,14,12,17,16,20,11,21,17,26,13,29,19],[32,28,37,22,36,29]]},
  hare:{body:[10,20,19,12],head:[19,13,13,13],feet:[[9,27,8,6],[24,27,8,5]],extra:[[19,17,12,6,13,3,20,8,24,15],[24,16,23,5,27,2,30,6,29,16],[7,20,3,24,7,28,13,24]]},
  mushroom:{body:[12,20,17,13],head:[11,16,18,11],feet:[[12,29,5,5],[24,29,5,5]],extra:[[4,22,5,14,10,10,16,6,25,7,32,11,37,19,32,23,15,25]]},
  mantis:{body:[15,16,10,15],head:[14,9,12,10],feet:[[14,25,3,9],[23,25,3,9]],extra:[[16,20,10,15,5,19,8,23,13,20,15,25],[24,20,30,15,35,18,32,25,27,21],[16,12,11,4,14,4,20,12],[23,12,28,4,30,4,26,12]]},
  stag:{body:[7,20,21,11],head:[24,11,11,12],feet:[[10,27,3,8],[24,25,3,10]],extra:[[23,16,21,5,24,6,26,12,27,5,30,4,29,16],[29,13,33,7,36,6,34,14,31,18],[7,24,3,22,4,18,10,21]]},
  armadillo:{body:[6,18,25,14],head:[25,22,12,9],feet:[[9,28,6,5],[23,29,7,4]],extra:[[7,27,5,19,12,13,24,15,31,20,27,30],[6,24,2,27,3,31,10,29],[26,23,26,18,31,19,32,23]]},
  crab:{body:[9,17,23,13],head:[14,14,12,10],feet:[[8,25,4,8],[13,26,4,8],[23,26,4,8],[29,25,4,8]],extra:[[11,23,4,21,1,13,4,10,9,12,6,16,12,18],[29,23,36,21,39,13,36,10,31,12,34,16,28,18]]},
  owl:{body:[10,16,23,17],head:[11,10,21,15],feet:[[14,29,5,5],[24,29,5,5]],extra:[[11,16,8,8,16,11,22,10,31,8,33,18],[12,19,6,19,5,31,12,29],[31,19,35,20,37,29,31,29]]},
  golem:{body:[11,17,20,16],head:[15,9,12,12],feet:[[11,27,7,8],[24,27,7,8]],extra:[[12,18,6,16,3,20,5,28,13,28],[29,18,35,17,38,23,34,29,29,27],[16,15,15,5,21,3,24,7,23,13]]},
  lizard:{body:[7,21,27,11],head:[25,17,13,9],feet:[[8,27,6,7],[24,26,7,7]],extra:[[9,23,3,21,1,26,6,30,13,26],[11,24,12,14,17,17,20,11,24,18,28,16,29,24]]},
  cat:{body:[7,20,22,11],head:[21,13,13,13],feet:[[10,26,5,8],[25,26,5,7]],extra:[[9,23,3,19,2,11,6,14,7,17,12,20],[21,17,21,7,27,12,32,9,34,17]]},
  dragonfly:{body:[18,13,5,22],head:[15,9,11,10],feet:[],extra:[[20,19,5,7,2,9,9,17,19,23],[21,19,35,7,38,10,32,18,23,22],[19,22,4,23,4,27,13,28,20,25],[23,22,37,22,38,26,30,29,23,25]]},
  ram:{body:[5,18,25,13],head:[24,15,13,13],feet:[[8,27,5,7],[24,26,5,8]],extra:[[24,19,19,13,21,8,26,7,31,11,31,16,26,17,25,12,23,12,23,16],[11,20,7,16,5,19,6,23]]},
  jelly:{body:[7,12,26,14],head:[9,12,22,13],feet:[[10,22,3,10],[16,22,3,14],[22,22,3,12],[28,22,3,9]],extra:[[6,20,8,13,13,9,26,9,32,13,35,20,29,26,13,25]]},
  falcon:{body:[13,16,15,13],head:[23,9,10,12],feet:[[19,26,3,7],[25,26,3,7]],extra:[[17,22,3,10,8,25,14,28,22,24],[22,20,26,24,36,19,39,11,32,15,30,19],[29,12,37,14,32,18,28,17]]},
  pangolin:{body:[8,19,23,12],head:[26,19,11,9],feet:[[15,28,5,6],[27,27,5,6]],extra:[[14,27,8,29,6,24,10,17,7,13,2,19,3,28,9,34,17,32],[13,23,16,13,20,12,27,17,30,24]]},
  effigy:{body:[13,16,15,15],head:[13,10,15,11],feet:[[14,25,4,9],[23,24,4,10]],extra:[[13,19,5,15,3,19,13,25],[25,20,35,15,37,19,26,25],[11,14,15,8,26,7,31,15]]},
  skeleton:{body:[14,18,12,13],head:[12,8,17,14],feet:[[15,26,4,9],[22,26,4,9]],extra:[[15,18,8,20,10,28,13,28,13,22,17,23],[25,19,32,20,33,27,29,29,29,23,25,23]]},
  hound:{body:[8,18,24,12],head:[24,12,14,13],feet:[[10,25,5,9],[26,24,5,10]],extra:[[11,23,3,18,1,10,6,16,15,19],[24,16,23,6,28,10,33,7,35,15],[28,21,38,19,37,24,32,26]]},
  lantern:{body:[10,14,21,18],head:[13,12,16,14],feet:[],extra:[[10,16,15,10,15,5,26,5,26,10,32,16],[11,25,10,33,31,33,31,25],[15,30,13,36,22,39,27,35,26,30]]}
};
const traits={
  ember:[[-4,0,-7,-6,-5,-7,-3,-5,-2,-11,3,-5,7,-8,6,-1,3,3]],
  vent:[[-6,2,-6,-8,3,-8,3,2],[-8,-8,-8,-11,5,-11,5,-8]],
  drape:[[-6,-2,-11,4,-9,10,-3,6,0,2],[4,-3,11,6,9,10,3,6,1,2]],
  crest:[[-6,1,-8,-8,-3,-5,-2,-10,2,-6,6,-8,4,1]],
  ring:[[-8,-4,7,-4,10,0,6,4,-7,4,-10,0]],
  fin:[[-9,2,-5,-7,0,-5,4,-10,8,-6,6,2]],
  plume:[[-6,1,-5,-8,-2,-10,2,-7,4,-13,6,-8,5,0]],
  spiral:[[-7,-4,4,-5,8,0,5,7,-4,8,-7,4]],
  briar:[[-7,2,-10,-5,-4,-3,-4,-10,0,-6,4,-11,5,-3,10,-5,8,2]],
  clover:[[-5,-3,-5,-7,-1,-7,0,-4,3,-7,7,-6,7,-2,3,0,6,4,2,7,-1,4,-4,6,-7,3,-4,0]],
  cap:[[-10,0,-8,-6,-3,-10,4,-10,9,-6,11,0,5,4,-5,4]],
  sickle:[[-7,2,-12,-2,-13,-7,-10,-9,-10,-5,-5,-2], [6,2,11,-2,12,-7,9,-9,9,-5,4,-2]],
  plate:[[-10,3,-8,-7,2,-9,9,-4,8,2,0,6]],
  pincer:[[-5,2,-10,3,-13,-1,-11,-7,-8,-8,-9,-4,-5,-6,-2,-3]],
  crystal:[[-7,3,-9,-3,-5,-10,-2,-5,0,0,1,-9,5,-15,8,-10,8,2]],
  obelisk:[[-8,3,-8,-6,-4,-9,0,-6,0,3],[2,3,1,-10,6,-14,10,-10,9,3]],
  bolt:[[-7,-8,2,-8,-1,-3,7,-3,0,7,1,0,-7,0]]
};
// Transplanted features have their own anatomy rather than copying a whole
// second creature. The attach point controls the pose on the primary body.
const grafts = {
  fox:['tail',[[2,2,-7,5,-15,-4,-16,-13,-9,-9,-5,-2,4,-4]]],
  tortoise:['back',[[-12,1,-9,-7,-4,-12,6,-12,12,-7,15,2,6,7,-8,6]]],
  moth:['wing',[[0,1,-9,-10,-17,-12,-15,-2,-12,7,-7,4],[2,2,8,-9,15,-13,16,-5,12,5,7,7]]],
  drake:['back',[[-11,3,-10,-7,-6,-4,-2,-12,4,-7,9,-10,10,1,7,4]]],
  wisp:['crown',[[-7,2,-11,-3,-8,-7,-5,-5,-2,-13,2,-8,3,-4,9,-7,10,-2,5,4]]],
  otter:['tail',[[2,1,-4,4,-11,8,-15,8,-13,4,-7,0,-1,-2]]],
  ray:['wing',[[0,2,-12,-7,-18,-8,-15,4,-8,8],[1,2,11,-8,18,-9,16,3,9,9]]],
  heron:['crown',[[-5,1,-2,-5,3,-5,17,0,4,2,1,4]]],
  snail:['back',[[-10,3,-11,-4,-7,-10,1,-12,9,-9,11,-3,8,5,-7,6]]],
  eel:['tail',[[4,2,-2,6,-9,8,-16,6,-17,-1,-13,-6,-10,-5,-13,-1,-12,3,-7,4,1,0]]],
  boar:['crown',[[-6,-3,-6,4,-2,5,0,1,3,7,6,3,7,-3,10,2,8,8,2,10,-4,8,-8,4]]],
  hare:['crown',[[-6,4,-12,-12,-8,-13,-4,-10,-1,4],[3,4,3,-12,7,-16,10,-11,7,4]]],
  mushroom:['back',[[-13,2,-11,-4,-6,-11,2,-14,11,-8,15,1,8,4,-4,5]]],
  mantis:['wing',[[0,2,-10,7,-16,5,-17,-2,-13,-5,-13,0,-10,3,-5,0],[3,2,12,7,17,4,18,-3,14,-6,14,-1,11,3,7,1]]],
  stag:['crown',[[-4,5,-12,-7,-11,-14,-8,-15,-8,-9,-4,-6,-5,-14,-2,-12,-1,-5,3,3],[2,5,6,-3,7,-11,10,-13,11,-11,10,-7,14,-10,15,-7,10,-3,7,5]]],
  armadillo:['back',[[-12,4,-12,-3,-7,-9,0,-11,7,-10,12,-5,12,4,7,6,-7,5]]],
  crab:['wing',[[0,2,-12,5,-17,3,-17,-5,-13,-9,-11,-6,-13,-3,-9,-6,-7,-3,-10,3], [4,2,13,5,17,1,17,-6,14,-9,11,-5,13,-3,9,-5,8,-1,10,3]]],
  owl:['wing',[[0,2,-9,-2,-15,-9,-16,-2,-13,8,-9,10,-7,5],[3,2,11,-2,16,-8,18,-1,15,8,11,10,9,5]]],
  golem:['back',[[-13,2,-14,-7,-8,-11,-3,-9,1,3],[3,3,3,-6,10,-10,15,-7,13,2]]],
  lizard:['tail',[[6,1,-2,7,-9,7,-16,4,-17,-1,-12,2,-8,1,-4,-5,1,-2]]],
  cat:['tail',[[4,2,-1,5,-8,4,-13,-1,-14,-7,-11,-10,-8,-10,-10,-5,-9,-1,-5,1,3,-2]]],
  dragonfly:['wing',[[0,0,-16,-13,-18,-9,-13,-4,-6,-1],[2,0,15,-13,18,-9,14,-5,7,0],[1,4,-17,4,-18,8,-9,9,0,5],[4,4,17,3,18,7,13,10,6,6]]],
  ram:['crown',[[-3,2,-9,0,-12,-6,-10,-12,-4,-14,1,-9,0,-4,-4,-4,-4,-8,-6,-10,-8,-8,-7,-4,-3,-3],[5,1,11,-3,14,-8,12,-12,7,-13,6,-9,9,-8,10,-10,11,-8,8,-4]]],
  jelly:['back',[[-12,0,-9,-6,-2,-10,7,-9,13,-4,14,0,8,4,-7,4],[-8,3,-6,3,-7,9,-6,13,-10,13,-10,7],[3,3,7,3,7,10,5,14,3,14,4,8]]],
  falcon:['wing',[[0,2,-11,-5,-18,-11,-14,-2,-19,-3,-14,3,-16,5,-8,7],[3,3,11,-4,18,-12,16,-3,19,-3,15,2,18,4,11,7]]],
  pangolin:['back',[[-12,3,-12,-3,-9,-5,-9,-8,-5,-9,-3,-12,2,-10,5,-9,10,-8,10,-5,14,-2,11,4,1,6,-8,6]]],
  effigy:['wing',[[-2,-2,-7,-4,-15,-3,-17,4,-13,8,-12,2,-5,3],[4,-2,11,-3,16,0,17,5,14,8,12,2,8,3]]],
  skeleton:['back',[[-8,-2,-8,-5,8,-5,10,0,8,3,6,-2],[-9,2,-9,5,9,5,11,7,8,9,4,7,-9,7],[-1,-11,3,-11,3,9,-1,9]]],
  hound:['crown',[[-7,3,-10,-9,-7,-12,-4,-7,-1,2],[3,2,7,-6,10,-8,11,-5,8,4]]],
  lantern:['crown',[[-7,3,-8,-7,-5,-11,5,-11,9,-6,7,3],[0,-10,0,-15,5,-15,5,-12,2,-12,2,-9]]]
};
function appendage(ctx, partner, body, palette, spec){
  const [site,shapes]=grafts[partner.body], [bx,by,bw,bh]=body.body, [hx,hy,hw,hh]=body.head;
  const sites={
    tail:[bx+2,by+bh*.56],back:[bx+bw*.47,by+1],
    crown:[hx+hw*.47,hy+2],wing:[bx+bw*.53,by+1+bh*.17]
  };
  const [x,y]=sites[site], scale=.67+((spec.index+partner.index*3)%5)*.047;
  for(const points of shapes){
    poly(ctx,points,'#1b1426',x,y+1,scale*1.1);
    poly(ctx,points,palette.dark,x,y,scale);
    poly(ctx,points,palette.color,x,y-1,scale*.81);
  }
}
function poly(ctx,xy,color,offsetX=0,offsetY=0,scale=1){
  ctx.beginPath();
  for(let i=0;i<xy.length;i+=2){
    const x=Math.round(xy[i]*scale+offsetX),y=Math.round(xy[i+1]*scale+offsetY);
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function oval(ctx,x,y,w,h,color){
  ctx.fillStyle=color;
  for(let j=0;j<h;j++){
    const chord=Math.max(.13,Math.sqrt(1-((j+.5-h/2)/(h/2))**2));
    const a=Math.round(w*(1-chord)/2);ctx.fillRect(x+a,y+j,Math.max(1,w-2*a),1);
  }
}
function draw(spec,variant){
  const canvas=document.createElement('canvas');canvas.width=40;canvas.height=40;
  const ctx=canvas.getContext('2d'), body=silhouettes[spec.body];
  const colors=ELEMENTS[spec.elements[0]], partner=SPECIES[spec.heritage?.[1]], alt=ELEMENTS[partner?.elements[0]??spec.elements[0]];
  const palette=variant.includes('Shiny')?{color:colors.light,light:'#f8fbfe',dark:alt.color}:colors;
  const randomPixels=random(spec.id);
  oval(ctx,4,33,32,5,'#0d0a25a8');
  if(variant.includes('Anomaly')){oval(ctx,4,7,32,28,'#ba87f24a');oval(ctx,8,8,25,25,'#7751d84a');}
  const [bx,by,bw,bh]=body.body,[hx,hy,hw,hh]=body.head;
  const frontGraft=partner&&grafts[partner.body][0]==='crown';
  if(partner&&!frontGraft)appendage(ctx,partner,body,alt,spec);
  for(const [x,y,w,h] of body.feet){oval(ctx,x-1,y,w+2,h+1,dark);oval(ctx,x,y,w,h,palette.dark);}
  for(const points of body.extra){poly(ctx,points,dark,0,1);poly(ctx,points,palette.dark);}
  oval(ctx,bx-1,by-1,bw+2,bh+2,dark);oval(ctx,bx,by,bw,bh,palette.dark);
  oval(ctx,bx+1,by,bw-2,bh-3,palette.color);
  oval(ctx,hx-1,hy-1,hw+2,hh+2,dark);oval(ctx,hx,hy,hw,hh,palette.dark);
  oval(ctx,hx,hy,hw,hh-2,palette.color);
  if(frontGraft)appendage(ctx,partner,body,alt,spec);
  if(spec.body==='mushroom')for(const points of body.extra)poly(ctx,points,palette.dark);
  const traitX=partner?Math.round(bx+bw*.35):Math.round(bx+bw*.37), traitY=by+(partner?4:2);
  if(partner||!['drape','pincer','sickle'].includes(spec.trait)){
    for(const points of traits[spec.trait]){poly(ctx,points,dark,traitX,traitY+1,.7);poly(ctx,points,partner?alt.color:palette.light,traitX,traitY,.65);}
  }
  const spots=partner?5:3;
  ctx.fillStyle=partner?alt.light:palette.light;
  for(let j=0;j<spots;j++){const x=Math.round(bx+bw*(.22+randomPixels()*.43)),y=Math.round(by+bh*(.26+randomPixels()*.4));ctx.fillRect(x,y,randomPixels()>.6?2:1,1);}
  const centered=['moth','wisp','ray','jelly','effigy','skeleton','golem','owl','lantern','mantis','dragonfly','crab','mushroom'].includes(spec.body);
  const eyeX=centered?Math.round(hx+hw*.35):Math.round(hx+hw*.66), eyeY=spec.body==='mushroom'?21:hy+Math.floor(hh*.42);
  const face=x=>{ctx.fillStyle=dark;ctx.fillRect(x,eyeY,3,3);ctx.fillStyle=eyes;ctx.fillRect(x+1,eyeY,1,2);};
  face(eyeX);if(centered&&spec.body!=='golem')face(hx+Math.floor(hw*.67));
  if(partner?.body==='skeleton'){
    ctx.fillStyle=alt.light;
    for(let i=0;i<4;i++)ctx.fillRect(Math.round(bx+bw*.25)+i*2,by+4+(i%2),1,Math.max(2,Math.floor(bh*.42)));
  }
  if(partner?.body==='lantern'){
    oval(ctx,hx+Math.floor(hw*.2),hy+Math.floor(hh*.35),Math.max(4,Math.floor(hw*.65)),4,'#e0b8ff');
  }
  if(variant.includes('Shiny')){
    ctx.fillStyle='#fff4bb';
    for(const [x,y] of [[6,9],[32,13],[34,29]]){ctx.fillRect(x-1,y,3,1);ctx.fillRect(x,y-1,1,3);}
  }
  return canvas.toDataURL();
}
export function sprite(c){
  const spec=SPECIES[c.species], variant=c.variants??[], key=spec.id+':'+variant.join('+');
  if(!cache.has(key))cache.set(key,draw(spec,variant));
  return cache.get(key);
}
