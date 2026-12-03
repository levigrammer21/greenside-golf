import {christmasOpen} from './garden-holiday.mjs?v=4.6.1';
import {incubatorNests} from './garden-incubators.mjs?v=4.6.1';
import {cropArt} from './garden-plant-art.mjs?v=4.6.1';
import {detailedPet} from './garden-pet-art.mjs?v=4.6.1';
import {CROP_SPRITES,PET_SPRITES,spriteLoaded,drawSprite,drawRootedSprite,drawPetSprite,cropTint,petTint} from './garden-sprites.mjs?v=4.6.1';
import {PET_MOTION,newPetMotion,advancePetMotion,petPose,branchBend} from './garden-motion.mjs?v=4.6.1';
import {layoutBeds,BED_SITES,EXHIBITS,PATH_SPOTS,PATH_STYLES,gardenPaths,specimens,bedSite,BUILD_GRID,GRID_STEP,gridHit,gridPieces,unplacedBeds,freeBedSquares} from './garden-landscape.mjs?v=4.6.1';
import {awardColors,trophyScene} from './garden-endgame.mjs?v=4.6.1';
import {lineScene,farmScene,LIVESTOCK_LIMIT,PASTURE_DISPLAY} from './garden-homestead.mjs?v=4.6.1';
import {CROPS, MUTATIONS, PETS, DECOR_SPOTS, START, random, phenotype, plotCount, weather, winterWeather, yardIds, mutationKeys, isShiny} from './garden-core.mjs?v=4.6.1';

import {FARM_MARKERS, farmTerrain, farmForeground, farmFigures, penAt, pastureAt} from './garden-farm-map.mjs?v=4.6.1';

const W=1120, H=1110;
const minmax=(n,min,max)=>Math.max(min,Math.min(max,n));
const round=(ctx,x,y,w,h,r,fill,stroke)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
const oval=(ctx,x,y,w,h,color,angle=0)=>{ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();};
function path(ctx,points,color,width=1) {
  ctx.beginPath();ctx.moveTo(...points[0]);for(const point of points.slice(1))ctx.lineTo(...point);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
}
function poly(ctx,points,fill,stroke) {
  ctx.beginPath();ctx.moveTo(...points[0]);for(const point of points.slice(1))ctx.lineTo(...point);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
}
function glow(ctx,x,y,r,color) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');oval(ctx,x,y,r,r,g);
}
function blossom(ctx,x,y,scale,color) {
  const r=scale;
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;oval(ctx,x+Math.cos(a)*r,y+Math.sin(a)*r,r*.77,r*.67,color,a);}
  oval(ctx,x,y,r*.62,r*.62,'#f3c875');
}
function tree(ctx,x,y,scale,seed,tone=0) {
  const rnd=random(seed);
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  oval(ctx,8,1,38,12,'#293e253a');
  path(ctx,[[0,4],[-3,-33],[4,-60]],'#69533d',10);
  path(ctx,[[-1,-20],[-16,-47]],'#8f6644',5);
  const colors=[['#314f38','#3e6240','#55764b','#769155','#8ea360'],
    ['#345849','#46745a','#60906b','#82a77b','#9cb38a'],
    ['#465438','#697943','#86954d','#a3a85b','#b5b274']][tone];
  const boughs=[[-24,-41,24],[-17,-62,32],[9,-71,35],[27,-49,30],[1,-36,33],[-11,-51,30],[10,-56,28]];
  boughs.forEach(([a,b,r],i)=>oval(ctx,a,b,r,r*.76,colors[Math.min(4,Math.floor(i*.68))],-.23));
  for(let i=0;i<90;i++){
    const angle=rnd()*6.283, d=Math.sqrt(rnd()), a=Math.cos(angle)*48*d,b=Math.sin(angle)*33*d-54;
    oval(ctx,a,b,1+rnd()*4,1+rnd()*2,colors[Math.floor(rnd()*colors.length)]+'9c',rnd()*3);
  }
  ctx.restore();
}
function bloomPatch(ctx,x,y,seed,wide=21) {
  const rnd=random(seed), palette=['#eed190','#e3bace','#dddff3','#ffdca5','#caa9ed','#f8e6be'];
  for(let i=0;i<12;i++){
    const px=x+(rnd()-.5)*wide*2,py=y+(rnd()-.5)*13;
    path(ctx,[[px-2,py+7],[px+1,py]],'#506f42',1);
    blossom(ctx,px+1,py,1.1+rnd()*2.15,palette[Math.floor(rnd()*palette.length)]);
  }
}
function cottage(ctx,x,y,{glass=false,market=false,coop=false}={}) {
  const w=glass?104:market?83:coop?66:85,h=glass?58:coop?41:55;
  ctx.save();ctx.translate(x,y);
  oval(ctx,13,10,w*.74,21,'#263a264d');
  round(ctx,-w/2,-h,w,h,3,glass?'#9bb4a1':coop?'#b88061':'#dfb585','#775943');
  poly(ctx,[[w/2,-h],[w/2+21,-h-14],[w/2+21,-13],[w/2,1]],glass?'#5c8a7d':'#9f7554','#665745');
  if(glass){
    const glassShade=ctx.createLinearGradient(-53,-58,50,0);glassShade.addColorStop(0,'#dce7bc');glassShade.addColorStop(.5,'#83b8a7');glassShade.addColorStop(1,'#507d74');
    round(ctx,-w/2+3,-h+6,w-6,h-8,0,glassShade);
    for(let i=0;i<18;i++){const rnd=random(i+'glass');oval(ctx,(rnd()-.5)*85,-5-rnd()*24,3+rnd()*11,3+rnd()*16,['#4d7150','#67946c','#8cac6b'][i%3]+'ce',.3);}
    for(let i=-w/2+3;i<w/2;i+=16)path(ctx,[[i,-h],[i,0]],'#e6e5cc',2);
    path(ctx,[[-w/2,-h/2],[w/2,-h/2]],'#dadcbb',2);
    poly(ctx,[[-w/2-8,-h+1],[-w/2-7,-h-29],[w/2-9,-h-49],[w/2+8,-h-23],[w/2+7,-h+1]],'#9ec5ad','#dce3be');
    poly(ctx,[[w/2-9,-h-49],[w/2+18,-h-55],[w/2+31,-h-35],[w/2+8,-h-23]],'#82a99a','#e3e2c3');
    for(let i=-46;i<50;i+=20)path(ctx,[[i,-h],[i,-h-29-(i+48)*.2]],'#e5e9ce',1.6);
    path(ctx,[[-51,-h-13],[58,-h-12]],'#f1f1cb9e',2);
    round(ctx,-9,-31,18,31,2,'#456858','#e7dfb8');
  } else {
    for(let i=-h+6;i<0;i+=6)path(ctx,[[-w/2+1,i],[w/2,i]],'#946b5484');
    if(!market){
      convexRoof();
      round(ctx,-9,-27,20,28,2,'#755741','#f1ca95');
      round(ctx,18,-37,15,12,2,'#596850','#f5d49d');
      path(ctx,[[25,-36],[25,-25]],'#f5d49d',1);
      oval(ctx,6,-13,1.5,1.5,'#edc37f');
    } else {
      round(ctx,-w/2+9,-h+4,w-18,h-12,1,'#5b5b42');
      poly(ctx,[[-w/2-9,-h],[-w/2+4,-h-20],[w/2+9,-h-20],[w/2+16,-h]],'#f0d2a2','#7b5a46');
      for(let i=0;i<6;i+=2)poly(ctx,[[-w/2+4+i*(w+5)/6,-h-20],[-w/2+4+(i+1)*(w+5)/6,-h-20],[-w/2-9+(i+1)*(w+25)/6,-h],[-w/2-9+i*(w+25)/6,-h]],'#a95448');
      round(ctx,-w/2-3,-18,w+6,10,2,'#9d6549','#715038');
      for(let i=0;i<13;i++)oval(ctx,-32+i*5,-22-i%2*4,4,4,['#de8165','#d9be66','#94a65e'][i%3]);
      path(ctx,[[-w/2+2,-h],[-w/2+2,-7]],'#e6c08d',3);
      path(ctx,[[w/2-2,-h],[w/2-2,-7]],'#e6c08d',3);
    }
  }
  round(ctx,-17,2,34,5,2,'#af8e66');
  ctx.restore();
  function convexRoof(){
    poly(ctx,[[-w/2-8,-h+1],[-w/2+4,-h-18],[1,-h-35],[w/2+2,-h-18],[w/2+9,-h+1]],coop?'#747b58':'#ac624a','#754c3c');
    poly(ctx,[[1,-h-35],[19,-h-44],[w/2+22,-h-26],[w/2+9,-h+1],[w/2+2,-h-18]],coop?'#565d48':'#824d43','#6a483c');
    for(let i=0;i<3;i++)path(ctx,[[-w/2+2+i*8,-h-i*8],[w/2+4-i*9,-h-i*8]],'#783e3c80',1);
    if(!coop){round(ctx,-29,-h-32,10,23,1,'#824f44','#6b4836');round(ctx,-31,-h-35,14,5,1,'#d99b79');}
  }
}
const creek=ctx=>{
  ctx.beginPath();ctx.moveTo(1006,-30);ctx.bezierCurveTo(1091,117,956,216,1007,348);
  ctx.bezierCurveTo(1049,452,1001,526,940,590);ctx.bezierCurveTo(897,650,877,686,928,770);ctx.bezierCurveTo(1018,880,853,972,908,1130);
};
const trail=(ctx,width,color,draw)=>{
  ctx.save();ctx.beginPath();draw();ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=color;ctx.stroke();ctx.restore();
};
export const PLACES = {
  shop:{x:317,y:193,title:'Seed Shed'},
  bench:{x:551,y:154,title:'Greenhouse'},
  market:{x:698,y:570,title:'Farm Stand'},
  pets:{x:357,y:572,title:'Pet Lodge'}
};
function background() {
  const c=document.createElement('canvas');c.width=W*2;c.height=H*2;
  const ctx=c.getContext('2d');ctx.scale(2,2);
  const gd=ctx.createLinearGradient(0,0,W,H);
  gd.addColorStop(0,'#446c50');gd.addColorStop(.37,'#929f63');gd.addColorStop(.72,'#79925c');gd.addColorStop(1,'#476f58');
  ctx.fillStyle=gd;ctx.fillRect(0,0,W,H);
  const rnd=random('backyard terrain');
  for(let i=0;i<8500;i++){
    const x=rnd()*W,y=rnd()*H, w=.5+rnd()*2.3;
    oval(ctx,x,y,w,.45+rnd()*1.4,['#e6d08e36','#3c684c35','#fbdf9c28','#72885868','#d0cc7635'][i%5],rnd()*6.3);
  }
  for(let i=0;i<81;i++) {
    const x=rnd()*W,y=rnd()*H,r=13+rnd()*44;
    glow(ctx,x,y,r,i%2?'#caaf6c28':'#2f6a4b26');
  }
  glow(ctx,460,337,338,'#eadf9c67');
  glow(ctx,262,100,390,'#ffcf8559');
  glow(ctx,510,837,275,'#e6bc7544');
  const stream=()=>creek(ctx);
  trail(ctx,87,'#57734f',stream);trail(ctx,69,'#b7b68a',stream);
  trail(ctx,59,'#6e9d89',stream);trail(ctx,51,'#507e7d',stream);trail(ctx,39,'#659594',stream);
  const streamEdge=[[[1006,-30],[1091,117],[956,216],[1007,348]],[[1007,348],[1049,452],[1001,526],[940,590]],[[940,590],[897,650],[877,686],[928,770]],[[928,770],[1018,880],[853,972],[908,1130]]];
  for(let i=0;i<300;i++){
    const [a,b,c,d]=streamEdge[i%streamEdge.length], t=rnd(),s=1-t, u=rnd()-.5;
    const v=k=>s*s*s*a[k]+3*s*s*t*b[k]+3*s*t*t*c[k]+t*t*t*d[k];
    const x=v(0)+u*49, y=v(1)+u*5;
    if(i%4)path(ctx,[[x-5-rnd()*8,y],[x+2,y-1],[x+9+rnd()*6,y+1]],i%3?'#b9c9ad63':'#2d6f6a8c',.65+rnd()*1.5);
    else oval(ctx,x+Math.sign(u)*17,y,1+rnd()*3,1+rnd()*4,'#bbb89b');
  }
  for(let i=0;i<96;i++){
    const [a,b,c,d]=streamEdge[i%streamEdge.length],t=rnd(),q=1-t,side=i%2?1:-1;
    const v=k=>q*q*q*a[k]+3*q*q*t*b[k]+3*q*t*t*c[k]+t*t*t*d[k];
    const x=v(0)+side*(29+rnd()*10),y=v(1);
    if(y>484&&y<585)continue;
    if(i%7===0){
      oval(ctx,x-side*10,y+2,7,3.5,'#36594c80');
      oval(ctx,x-side*10,y,6,3,'#8eae71',.2);
      path(ctx,[[x-side*10,y],[x-side*6,y-1]],'#5b7857',.8);
      if(i%14===0)blossom(ctx,x-side*10,y-2,2.2,'#eebba7');
    }else{
      for(let j=0;j<3;j++){
        const offset=(j-1)*4,h=5+rnd()*8;
        path(ctx,[[x+offset,y+3],[x+offset*1.5,y-h]],j===1?'#5f7547':'#8b9860',1.3);
        if(i%3===0&&j===1)oval(ctx,x+offset,y-h,.9,2.5,'#876349',.16);
      }
    }
  }
  const paths=()=>{
    ctx.moveTo(548,741);ctx.bezierCurveTo(560,670,473,642,510,552);
    ctx.bezierCurveTo(535,508,556,473,553,417);ctx.lineTo(546,246);
    ctx.bezierCurveTo(535,225,530,196,551,166);
    ctx.moveTo(548,741);ctx.bezierCurveTo(548,775,436,760,441,801);
    ctx.lineTo(441,1032);
    ctx.moveTo(548,741);ctx.bezierCurveTo(548,775,655,760,650,801);ctx.lineTo(650,1032);
    ctx.moveTo(232,913);ctx.lineTo(872,913);
    ctx.moveTo(316,205);ctx.bezierCurveTo(375,232,459,220,546,246);
    ctx.bezierCurveTo(625,225,720,221,776,222);ctx.bezierCurveTo(849,220,916,211,951,242);
    ctx.moveTo(361,578);ctx.bezierCurveTo(409,542,462,518,510,552);
    ctx.bezierCurveTo(587,582,632,602,698,579);ctx.bezierCurveTo(771,573,837,533,898,519);ctx.bezierCurveTo(936,516,954,514,979,520);
  };
  trail(ctx,29,'#72865b',paths);trail(ctx,23,'#bfa678',paths);
  trail(ctx,17,'#d1b786',paths);trail(ctx,9,'#d8c395',paths);
  for(let i=0;i<9;i++){
    const x=548+Math.sin(i*.7)*4,y=252+i*20;
    oval(ctx,x,y+1,6.5,3.5,'#887b6570',i*.37);
    oval(ctx,x-1,y,6.5,2.7,i%3?'#d9ccb1':'#c7d0b2',i*.37);
  }
  for(let i=0;i<90;i++){
    const y=211+rnd()*475,x=549+(rnd()-.5)*10;
    if(y<478)oval(ctx,x,y,1.1,.6,'#a49775');
    else oval(ctx,359+rnd()*335,539+rnd()*45,1.6,1,'#c2b69380');
  }
  // Footbridge and the boundary hedges frame the canvas even when zoomed.
  round(ctx,970,502,94,34,6,'#405a4c70');
  for(let i=0;i<14;i++)round(ctx,970+i*6,503,5,29,1,i%2?'#946b4a':'#b88b61');
  path(ctx,[[967,503],[1057,503]],'#704f3d',4);path(ctx,[[966,532],[1057,532]],'#704f3d',4);
  for(let i=0;i<36;i++){
    const x=145+i*22;
    if(x<463||x>654){
      oval(ctx,x,128,17+rnd()*9,15,'#567b4c');
      oval(ctx,x-3,124,12,8,'#799557');
    }
  }
  for(let i=0;i<46;i++){
    const x=15+rnd()*110,y=110+rnd()*610;tree(ctx,x,y,.49+rnd()*.69,'left-'+i,i%3);
  }
  for(let i=0;i<20;i++)tree(ctx,96+i*44,66+rnd()*38,.65+rnd()*.45,'north-'+i,i%3);
  for(let i=0;i<17;i++){
    const x=80+i*47;
    if(x<442||x>604)tree(ctx,x,692+rnd()*45,.48+rnd()*.65,'south-'+i,i%3);
  }
  for(let i=0;i<21;i++){
    const x=1047+rnd()*69,y=28+rnd()*682;
    if(y<464||y>561)tree(ctx,x,y,.6+rnd()*.73,'right-'+i,i%3);
  }
  for(let i=0;i<37;i++){
    const x=141+rnd()*799,y=150+rnd()*531;
    if(x<218||x>910||y>605||y<171) {
      bloomPatch(ctx,x,y,'edge-'+i,9+rnd()*17);
      if(i%3===0){oval(ctx,x+3,y+4,10,5,'#48634553');oval(ctx,x,y,8,5,'#a7a78c');oval(ctx,x-2,y-2,4,2.5,'#bab89e');}
    }
  }
  const posts=[[[186,203],[186,515]],[[202,513],[302,513]],[[761,609],[902,560]],[[895,158],[936,199]]];
  for(const [a,b] of posts){
    for(let o=0;o<2;o++)path(ctx,[[a[0],a[1]-o*6],[b[0],b[1]-o*6]],o?'#ded0a0':'#94875c',2.5);
    for(let j=0;j<=1;j+=.095){const x=a[0]+(b[0]-a[0])*j,y=a[1]+(b[1]-a[1])*j;
      path(ctx,[[x,y+3],[x,y-13]],'#e0d2a7',3.2);}
  }
  farmTerrain(ctx,{round,oval,path,tree,bloomPatch});
  bloomPatch(ctx,461,503,'entrance',17);bloomPatch(ctx,605,529,'entry two',24);
  return c;
}
function bed(ctx,plot,selected) {
  const x=plot.x,y=plot.y;
  oval(ctx,x+3,y+16,36,12,'#34432c50');
  round(ctx,x-32,y-21,64,47,7,'#9d7255','#526044');
  round(ctx,x-32,y-25,64,43,6,'#c19b6e','#806649');
  round(ctx,x-27,y-20,54,33,5,'#69503d');
  path(ctx,[[x-28,y-22],[x+25,y-23],[x+30,y-20]],'#e0ba88',1.25);
  path(ctx,[[x-27,y+16],[x+26,y+16]],'#d7ad7e',1.05);
  for(let i=0;i<4;i++)path(ctx,[[x-22,y-13+i*7],[x+21,y-12+i*7]],i%2?'#7f654b':'#826549',1.1);
  for(let i=0;i<4;i++){
    oval(ctx,x-25+i*16,y+21,1.25,1.25,'#604d3a');
    oval(ctx,x-24+i*16,y-11+(i%3)*7,1.8,.65,'#af856247',i);
  }
  if(selected){ctx.lineWidth=2.3;round(ctx,x-36,y-29,72,58,10,null,'#fff1af');}
}
function lobes(ctx,x,y,size,color,pumpkin=false) {
  const highlight=ctx.createRadialGradient(x-size*.34,y-size*.36,1,x,y,size*1.2);
  highlight.addColorStop(0,'#fff1c79c');highlight.addColorStop(.64,color);highlight.addColorStop(1,'#70455f');
  if (pumpkin) {
    for(let i=-2;i<=2;i++)oval(ctx,x+i*size*.24,y,size*.62,size*(.63-Math.abs(i)*.05),highlight);
    path(ctx,[[x,y-size*.53],[x+2,y-size*.87],[x+6,y-size*.94]],'#5f7943',2.6);
  } else {
    ctx.beginPath();ctx.moveTo(x,y+size*.88);
    ctx.bezierCurveTo(x-size*1.48,y-size*.65,x-size*.55,y-size*1.32,x,y-size*.68);
    ctx.bezierCurveTo(x+size*.63,y-size*1.3,x+size*1.38,y-size*.64,x,y+size*.88);
    ctx.fillStyle=highlight;ctx.fill();
  }
}
const cropMagic={
  sunpeach:['#fff098','#ffc56e'],iris:['#f0d0ff','#aac4ff'],starfruit:['#ffffbd','#e8e89d'],
  gooseberry:['#d7ffff','#a9f7c6'],jadegourd:['#cbffc8','#f6dc89'],cloudpear:['#f8f8e0','#bdeeff'],
  goldenCarrot:['#fff3a0','#f3a542'],comet:['#fff49e','#ff9774','#e0a7ff'],
  dragonmelon:['#ffbc63','#f96d53'],rainbow:['#b8efff','#fab9f6','#ffefa6','#b3efc8'],
  midnightplum:['#d5c6ff','#a3a6ff'],worldapple:['#ffe793','#bcffc9','#ffaf82'],kingpumpkin:['#fff1a5','#ebb57e'],
  frostpear:['#deffff','#acd5ff'],sugarplum:['#ffeabd','#ecb5e9']
};
const rootDepths={radish:.12,carrot:.26,beet:.14,onion:.13,turnip:.14,goldenCarrot:.24};
function mote(ctx,x,y,r,color){
  poly(ctx,[[x,y-r],[x+r*.44,y-r*.34],[x+r,y],[x+r*.42,y+r*.35],
    [x,y+r],[x-r*.42,y+r*.34],[x-r,y],[x-r*.42,y-r*.34]],color);
}
function cropSpriteArt(ctx,record,sprite,spec,progress,t,mutations,wind,field){
  const scale=record.weight?minmax(Math.sqrt(record.weight/spec.weight),.66,3.12):.84+record.genes.size/240;
  const size=(spec.family==='tree'?67:49)*Math.min(1.3,1+spec.tier*.009)*scale*(.72+progress*.28);
  const colors=cropMagic[record.crop]??(spec.rare?[spec.color]:[]);
  const clock=t*.001, phase=record.genes?.color??0;
  const finish=record.crop==='dragonmelon'||record.crop==='comet'?'ember':
    record.crop==='frostpear'||record.crop==='cloudpear'?'drift':'orbit';
  const soil=field?size*(rootDepths[record.crop]??0):0;
  const center=-size*.38+soil*.5;
  if(colors.length)glow(ctx,0,center,size*.49,colors[0]+'38');
  const tint=cropTint(record.genes,mutations), bend=depth=>branchBend(spec.family,depth,t,phase,wind);
  if(soil){
    ctx.save();ctx.beginPath();ctx.rect(-size,-size,size*2,size+5);ctx.clip();
    ctx.translate(0,soil);
  }
  if(t)drawRootedSprite(ctx,sprite,size,tint,bend);
  else drawSprite(ctx,sprite,size,tint);
  if(soil)ctx.restore();
  for(let i=0;i<colors.length*2;i++){
    const a=i*2.4+phase+clock*.56;
    const life=(i*.47+clock*.46)%1;
    const y=finish==='orbit'?center+Math.sin(a)*size*.31:
      center-size*.32*(finish==='ember'?life:1-life)+Math.sin(a)*size*.14;
    const x=Math.cos(a)*size*(finish==='orbit'?.39:.31)+bend(-y/size)*size;
    const r=(1+(i%3)*.36)*(.72+life*.45);
    if(finish==='ember')oval(ctx,x,y,r,r*1.6,colors[i%colors.length],.33);
    else mote(ctx,x,y,r,colors[i%colors.length]);
  }
  mutations.forEach((id,i)=>{
    const mutation=MUTATIONS[id];
    if(!mutation)return;
    const a=phase+i*2.4+clock*.38;
    const x=Math.cos(a)*size*.4,y=center+Math.sin(a)*size*.4;
    mote(ctx,x,y,id==='santagift'?3.6:2.25,mutation.color);
    if(mutation.exotic||mutation.seasonal)oval(ctx,x+3,y+2,1.05,1.05,mutation.color);
  });
}
function paintCrop(ctx,x,y,record,progress,t,wind=1,field=false){
  const spec=CROPS[record.crop],sprite=CROP_SPRITES[record.crop], mutations=mutationKeys(record);
  const bloom=spriteLoaded(sprite)?minmax((progress-.55)/.34,0,1):0;
  ctx.save();ctx.translate(x,y);
  if(bloom<1){
    ctx.globalAlpha=1-bloom;
    cropArt(ctx,{...record,mutations,progress,t},spec,MUTATIONS,{oval,path,poly,glow});
  }
  if(bloom){
    ctx.globalAlpha=bloom;
    cropSpriteArt(ctx,record,sprite,spec,progress,t,mutations,wind,field);
  }
  ctx.restore();
}
function animatePortrait(canvas,sprite,render){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let last=-Infinity, start=null, still=null;
  const draw=now=>{
    if(!canvas.isConnected||!canvas.closest('dialog')?.open)return;
    if(!document.hidden&&now-last>=41){
      start??=now;
      const loaded=motion.matches?spriteLoaded(sprite):null;
      if(!motion.matches||loaded!==still)render(motion.matches?0:now-start+1);
      still=loaded;
      last=now;
    }
    requestAnimationFrame(draw);
  };
  render(0);
  requestAnimationFrame(draw);
}
export function cropPortrait(canvas,record){
  animatePortrait(canvas,CROP_SPRITES[record.crop],t=>{
    const ctx=canvas.getContext('2d');
    ctx.save();ctx.clearRect(0,0,canvas.width,canvas.height);
    const crop=CROPS[record.crop], size=minmax(Math.sqrt(record.weight/crop.weight)||1,.66,3.12);
    const scale=Math.min(canvas.width/91,canvas.height/(crop.family==='tree'?95:76))/size;
    ctx.translate(canvas.width/2,canvas.height*.84);ctx.scale(scale,scale);
    oval(ctx,0,4*size,24*size,5*size,'#254f3f60');
    paintCrop(ctx,0,0,record,1,t);
    ctx.restore();
  });
}
function plantArt(ctx,plot,plant,now,t,wind,events) {
  const progress=minmax((now-plant.started)/Math.max(1,plant.ready-plant.started),.06,1);
  const ready=progress>=1;
  const result=ready?events(plant):{...plant.seed,mutations:plant.weatherHits??[]};
  const {x,y}=plot;
  oval(ctx,x+4,y+1,18*(.48+progress*.52),7,'#2b362949');
  paintCrop(ctx,x,y,result,progress,t,wind,true);
  if(ready){
    if(!spriteLoaded(CROP_SPRITES[result.crop])&&(mutationKeys(result).length>=3||CROPS[result.crop].rare))
      glow(ctx,x,y-20,35,(MUTATIONS[result.mutation]?.color??CROPS[result.crop].color)+'55');
    const bx=x+23,by=y-19+.7*Math.sin(t/270+x);
    oval(ctx,bx,by,5.5,5.5,result.mutation?'#ffe4a4':'#f7ebbc');
    path(ctx,[[bx-2,by],[bx-.5,by+1.5],[bx+2,by-2]],'#50704f',1.15);
  }else{
    round(ctx,x-13,y+15,26,2.8,2,'#3c4e31ad');
    round(ctx,x-13,y+15,26*progress,2.8,2,plant.watered?'#a8dae1':'#dbc88e');
  }
}
export const PET_COATS=['#fae7cb','#d2a47d','#8f715e','#aa9db8','#c0b077','#a1c3a2'];
const showcasePet={owl:38,dragon:54,phoenix:56,griffin:49,unicorn:47,moonhare:44,northfox:47,koi:45};
function companion(ctx,x,y,pet,t,motion,portrait=false) {
  if(!pet)return;
  const species=PETS[pet.species], kind=species.shape;
  const shiny=isShiny(pet);
  const palette=['#fff18e','#9cece2','#f3adeb','#add4ff','#f5be83'];
  const coat=shiny?palette[Math.floor(random('shiny coat:'+pet.species)()*palette.length)]:species.rarity==='Mythic'||species.rarity==='Legendary'?species.color:PET_COATS[pet.coat]??species.color;
  const bob=Math.sin(t/175)*1.1, flying=['fly','wings','fish'].includes(kind);
  const py=y+(flying?-9:0)+bob;
  const sprite=PET_SPRITES[pet.species];
  if(spriteLoaded(sprite)){
    const special=['Epic','Legendary','Mythic'].includes(species.rarity), shimmer=shiny?coat:species.color;
    const size=showcasePet[pet.species]??(special?38:32);
    const rig=PET_MOTION[pet.species], pose=petPose(rig,motion,t);
    const base=y+4-pose.lift, air=pose.lift/13;
    oval(ctx,x+air*2,y+5,size*(.21+air*.05),size*(.064+air*.018),'#35472e3a');
    if(air<.45)oval(ctx,x,y+4,size*.14,size*.035,'#32392e51');
    if(shiny||['firefly','phoenix'].includes(pet.species))
      glow(ctx,x,base-size*.28,size*.49,shimmer+(shiny?'54':'35'));
    ctx.save();
    ctx.translate(x,base);ctx.scale(pose.facing,1);ctx.rotate(pose.pitch);
    drawPetSprite(ctx,sprite,size,petTint(pet,shiny),pet.mark??0,rig,pose,motion,t,portrait?144:96);
    ctx.restore();
    if(t&&(shiny||species.rarity==='Mythic'))for(let i=0;i<(shiny?3:2);i++){
      const life=(t/1100+i*.47)%1;
      const xx=x+Math.cos(i*2.4+life)*size*.36,yy=base-size*(.25+life*.5);
      ctx.save();ctx.globalAlpha=Math.sin(life*Math.PI)*.78;
      mote(ctx,xx,yy,shiny?1.5:1,i%2?shimmer:'#fff5c1');
      ctx.restore();
    }
    return;
  }
  oval(ctx,x,y+5,8,3,'#35473055');
  if(['turtle','shell','crab','axolotl'].includes(kind)){
    if(shiny)glow(ctx,x,py-3,22,coat+'a0');
    detailedPet(ctx,x,py,kind,coat,shiny?{...species,color:coat}:species,pet.mark,t,{oval,path,poly});
    if(shiny)path(ctx,[[x+10,py-10],[x+16,py-10]],'#fff6c7',1.15);
    return;
  }
  if(flying&&kind!=='fish'){
    const flap=Math.sin(t/56)*.45+.4;
    oval(ctx,x-5,py-3,kind==='wings'?7:5,3.7,'#e6eee4cf',-flap);
    oval(ctx,x+5,py-3,kind==='wings'?7:5,3.7,'#f6f1cacf',flap);
    if(kind==='wings'){
      oval(ctx,x-6,py-4,2.2,1.6,coat);
      oval(ctx,x+6,py-4,2.2,1.6,coat);
    }
  }
  if(kind==='rabbit'){
    oval(ctx,x-3,py-7,2.7,6.6,coat,-.27);oval(ctx,x+2,py-8,2.6,6.8,coat,.18);
    oval(ctx,x-4,py-8,1.05,5,'#ddaab0',-.27);oval(ctx,x+2.3,py-9,1.0,4.8,'#ddaab0',.18);
    oval(ctx,x-6,py+2,3,2.6,'#f6e7d1');
  } else if(kind==='fox'){
    poly(ctx,[[x-5,py-4],[x-5,py-12],[x+1,py-5]],coat);
    poly(ctx,[[x+5,py-4],[x+7,py-11],[x+8,py-3]],coat);
    poly(ctx,[[x-4,py-5],[x-4,py-10],[x-1,py-5]],'#eab6a3');
    oval(ctx,x-8,py+2,8,3.3,coat,-.32);
    oval(ctx,x-13,py+4,3,2.3,'#f1dfc8',-.23);
  } else if(kind==='otter'){
    oval(ctx,x-7,py+3,6,2.4,coat,-.24);
    oval(ctx,x-3,py-5,3,3.1,coat);
    oval(ctx,x+4,py-5,2.4,2.5,coat);
  } else if(kind==='bird')oval(ctx,x+3,py-5,4.5,4.5,coat);
  oval(ctx,x,py,7.7,5.5,coat);
  if(kind==='fish')poly(ctx,[[x-6,py],[x-13,py-4],[x-12,py+4]],species.color);
  if(kind==='mammal'){oval(ctx,x+4,py-4,2.5,2.5,species.color);oval(ctx,x+7,py,2.3,1.7,species.color);}
  if(kind==='spines')for(let i=0;i<5;i++)
    poly(ctx,[[x-8+i*2.5,py],[x-10+i*2.5,py-7],[x-4+i*2.5,py-2]],species.color);
  if(kind==='horns'){
    oval(ctx,x+3,py-4,4.5,4.6,coat);
    poly(ctx,[[x+2,py-6],[x+1,py-14],[x+7,py-7]],'#fff0c0');
    oval(ctx,x-7,py+2,5,2.4,species.color,-.15);
  }
  if(shiny||species.rarity==='Mythic'||species.rarity==='Legendary'){
    const sparkle=Math.sin(t/290+x)*2;
    glow(ctx,x,py,shiny?21:15,shiny?coat+'9b':species.color+'79');
    oval(ctx,x-9,py-9+sparkle,1.3,1.3,'#ffe7a0');
    oval(ctx,x+9,py-3-sparkle,1.2,1.2,'#fff0cf');
    if(shiny){
      path(ctx,[[x+11,py-13+sparkle],[x+17,py-13+sparkle]],'#fff6c7',1.05);
      path(ctx,[[x+14,py-16+sparkle],[x+14,py-10+sparkle]],'#fff6c7',1.05);
    }
  }
  if(kind==='bird')oval(ctx,x+7.3,py-3,4.1,1.5,'#d99551');
  if(kind==='frog'){oval(ctx,x-4,py-4,3,3,coat);oval(ctx,x+4,py-4,3,3,coat);}
  if(pet.species==='bee')for(let i=0;i<2;i++)oval(ctx,x-4+i*3,py,1.1,4.6,'#9c7c53');
  if(kind==='fox'||kind==='otter')oval(ctx,x+4,py+1.7,4.4,2.6,'#f4dfbf');
  if(pet.mark===1)oval(ctx,x-3,py-1,2.3,3,'#fff2da9f');
  if(pet.mark===2)for(let i=0;i<4;i++)oval(ctx,x-4+i*2,py+1+(i%2)*1.2,.54,.55,'#6c4e496e');
  if(pet.mark===3)for(let i=0;i<3;i++)oval(ctx,x-5+i*2,py-1+i*.7,.9,1.7,'#fff2da9f');
  const faceY=py-(kind==='bird'?5:1);
  oval(ctx,x+3,faceY,1.45,1.55,'#f1e7cf');
  oval(ctx,x+3.55,faceY-.1,1.04,1.19,'#364237');
  oval(ctx,x+3.85,faceY-.57,.34,.36,'#fff7df');
  if(!flying&&kind!=='bird'&&kind!=='frog'){
    oval(ctx,x+5.9,faceY+2.0,1.24,.73,'#e2aa9b95');
    path(ctx,[[x+5,faceY+2.85],[x+7,faceY+3],[x+8,faceY+2.4]],'#735c52',.65);
  }
  if(kind==='bird')path(ctx,[[x-7,py+1],[x-4,py-.95],[x-1,py]],'#f8e6bb9a',1);
  if(kind==='frog')oval(ctx,x-4,py-5,.85,.85,'#404135');
}
export function petPortrait(canvas,pet) {
  const motion=newPetMotion();
  animatePortrait(canvas,PET_SPRITES[pet.species],t=>{
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const scale=Math.min(canvas.width/54,canvas.height/55);
    ctx.save();ctx.translate(canvas.width/2,canvas.height*.92);ctx.scale(scale,scale);
    companion(ctx,0,0,pet,t,motion,true);
    ctx.restore();
  });
}
function person(ctx,p,t,moving,visitor,facing,winter) {
  ctx.save();ctx.translate(p.x,p.y);
  oval(ctx,3,4,13,5,'#33463070');
  oval(ctx,-2,4,9,3,'#3f46345a');
  const stride=moving?Math.sin(t/62)*4:0, bob=moving?Math.abs(stride*.42):0;
  ctx.translate(0,-bob);ctx.scale(facing,1);
  path(ctx,[[-3,-7],[-4,2+stride]],'#4e5646',4.4);
  path(ctx,[[4,-7],[5,2-stride]],'#4e5646',4.4);
  round(ctx,-8,-21,16,15,5,visitor?'#937faf':'#b6694f','#5b5842');
  round(ctx,-4,-20,8,12,2,'#ded4a2');
  path(ctx,[[-7,-17],[-11,-11+stride]],'#e0a47a',3.6);
  path(ctx,[[7,-17],[10,-11-stride]],'#e0a47a',3.6);
  oval(ctx,0,-25,7,7,'#dda784');oval(ctx,-4,-27,3,5,'#604c3d',.3);
  if(winter){
    path(ctx,[[-6,-22],[2,-20],[8,-21]],'#a95658',3.1);
    path(ctx,[[5,-20],[8,-16],[9,-11]],'#9e4f57',2.6);
  }
  oval(ctx,0,-30,12,3.5,'#e4c68a');round(ctx,-6,-36,12,6.5,3,'#eccc90','#a88a62');
  oval(ctx,3,-25,1,1,'#473a33');
  path(ctx,[[1,-20],[2,-16],[0,-13]],'#b28b64',.9);
  round(ctx,-7,-14,3,6,1,'#875e46');
  path(ctx,[[-8,-30],[-2,-30],[3,-31],[8,-30]],'#f7dc9b',.8);
  ctx.restore();
}
function furnishing(ctx,spot,type,t=0) {
  const {x,y}=spot;
  if(type==='flowers')bloomPatch(ctx,x,y,'decor'+x,16);
  if(type==='lantern'){
    glow(ctx,x,y-13,21,'#f8d28376');
    path(ctx,[[x,y+7],[x,y-23],[x+6,y-24]],'#53523b',2.5);
    round(ctx,x+2,y-23,9,11,2,'#f0cb83','#7d6a47');
  }
  if(type==='bench'){
    path(ctx,[[x-13,y-6],[x-13,y+5]],'#765b3e',3);
    path(ctx,[[x+13,y-6],[x+13,y+5]],'#765b3e',3);
    round(ctx,x-16,y-11,32,8,2,'#b4845c','#765f45');
    round(ctx,x-16,y-17,32,5,2,'#c89865','#765f45');
  }
  if(type==='trellis'){
    ctx.beginPath();ctx.moveTo(x-12,y+4);ctx.lineTo(x-12,y-18);ctx.quadraticCurveTo(x,y-41,x+12,y-18);ctx.lineTo(x+12,y+4);
    ctx.lineWidth=4;ctx.strokeStyle='#866d4b';ctx.stroke();
    for(let i=0;i<7;i++){
      const a=Math.PI+i*Math.PI/6;
      blossom(ctx,x+Math.cos(a)*13,y-18+Math.sin(a)*10,2.4,i%2?'#e4a1ab':'#d6858e');
    }
  }
  if(type==='fountain'){
    oval(ctx,x+2,y+5,23,10,'#314b3e59');
    oval(ctx,x,y+1,23,11,'#a3a798');oval(ctx,x,y,19,8,'#578d8c');
    oval(ctx,x,y-1,14,4,'#81bcb3');round(ctx,x-3,y-15,6,14,2,'#b0c2ab');
    oval(ctx,x,y-14,9,4,'#d0d4b9');
    for(let i=0;i<6;i++){
      const splash=(t/650+i*.19)%1, direction=i%2?1:-1;
      oval(ctx,x+splash*14*direction,y-18+16*splash*splash,1.2,1.35,'#d7f0d5');
    }
  }
  if(type==='topiary'){
    oval(ctx,x+3,y+4,18,8,'#354c3f60');round(ctx,x-13,y-2,26,7,2,'#a98a69','#6e654a');
    for(const dx of [-8,-4,3,7])path(ctx,[[x+dx,y],[x+dx,y-13]],'#406854',3.4);
    oval(ctx,x-2,y-16,12,6.1,'#5d8760');oval(ctx,x-5,y-18,7,3.35,'#789765');
    path(ctx,[[x+6,y-14],[x+11,y-25]],'#507654',5);
    oval(ctx,x+13,y-25,5,3,'#759461');
    for(const dx of [-2,4])path(ctx,[[x+11+dx,y-26],[x+11+dx,y-35],[x+9+dx,y-38]],'#698e5b',1.6);
    oval(ctx,x+14.3,y-25,.65,.65,'#344634');
  }
  if(type==='pavilion'){
    oval(ctx,x+3,y+4,27,12,'#354c3f60');round(ctx,x-22,y-4,44,12,4,'#a99ea9','#7a7583');
    for(const dx of [-17,-7,10,20])round(ctx,x+dx,y-25,3,24,1,'#cec6b1','#867a8e');
    poly(ctx,[[x-26,y-22],[x,y-48],[x+26,y-22],[x,y-13]],'#817eaa','#584d72');
    poly(ctx,[[x-26,y-22],[x,y-48],[x+4,y-21],[x,y-13]],'#9a93bd');
    glow(ctx,x,y-13,24,'#f8cf9a75');oval(ctx,x,y-14,3,4,'#ffe5a7');
  }
  if(type==='wreath'){
    round(ctx,x-2,y-20,4,24,1,'#927455');
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      oval(ctx,x+Math.cos(a)*9,y-18+Math.sin(a)*9,4.2,3,i%2?'#60835a':'#315d51',a);
    }
    for(const dx of [-6,2,8])oval(ctx,x+dx,y-21+dx*.25,1.25,1.25,'#cb635d');
    poly(ctx,[[x-6,y-10],[x,y-8],[x+5,y-11],[x+3,y-5],[x-5,y-5]],'#c45757');
  }
  if(type==='bells'){
    path(ctx,[[x-14,y+5],[x-14,y-18],[x,y-30],[x+14,y-18],[x+14,y+5]],'#586e55',3.8);
    for(const dx of [-8,0,8]){
      glow(ctx,x+dx,y-17,11,'#f8cc7670');
      oval(ctx,x+dx,y-20+Math.abs(dx)*.3,3.7,4.4,'#e5bb67');
      oval(ctx,x+dx,y-17+Math.abs(dx)*.3,4.3,1.65,'#b58449');
    }
  }
  if(type==='snowglobe'){
    round(ctx,x-8,y-5,16,10,3,'#a89ab0','#716984');glow(ctx,x,y-15,22,'#b6eced8c');
    oval(ctx,x,y-14,10.5,10.5,'#a5cfdb');oval(ctx,x-1,y-15,8.8,9,'#c9e7dc');
    poly(ctx,[[x-5,y-8],[x,y-17],[x+5,y-8]],'#55886e');
    for(let i=0;i<5;i++)oval(ctx,x+(i*7)%14-6,y-9-(i*3)%14,.8,.8,'#fffae6');
  }
  if(type==='xmasTree'){
    oval(ctx,x,y+5,15,7,'#3c56415f');round(ctx,x-3,y-13,6,17,1,'#8b6e50');
    for(let i=0;i<4;i++){
      const top=y-42+i*8,w=5+i*3.5;
      poly(ctx,[[x,top],[x+w,top+14],[x-1,top+16],[x-w,top+12]],i%2?'#64895d':'#426f5a','#315c50');
      path(ctx,[[x-w*.67,top+8],[x,top+10],[x+w*.73,top+7]],'#c8dcc195',1.1);
      for(const side of [-1,1])oval(ctx,x+side*w*.54,top+10,1.45,1.45,(i+side)%2?'#f0bf6c':'#df666b');
    }
    glow(ctx,x,y-42,15,'#f9d57c85');oval(ctx,x,y-43,2.6,2.6,'#ffe69e');
  }
}
function pathTile(ctx,spot,key,full=false){
  const style=PATH_STYLES[key];
  if(!style)return;
  const {x,y}=spot, n=full?11:5, width=full?12:8, dx=full?12:8.5;
  if(full)round(ctx,x-23,y-18,46,36,6,'#8d83715e');
  for(let i=0;i<n;i++){
    const sx=x+(i%3-1)*dx+(full&&Math.floor(i/3)%2?4:0),sy=y-(full?13:7)+Math.floor(i/3)*(full?8:10)+(i%2)*1.5;
    round(ctx,sx-width/2,sy,width,full?7:8,key==='brick'?1:3,style.color,'#665a4677');
    path(ctx,[[sx-width*.31,sy+1],[sx+width*.22,sy+1]],'#fff9dc68',.7);
  }
}
function winterLights(ctx,x,y,t){
  const cord=Array.from({length:9},(_,i)=>[x+(i-4)*8,y+Math.sin(i*Math.PI/8)*7]);
  path(ctx,cord,'#43614c',1.2);
  for(let i=0;i<cord.length;i++){
    const [px,py]=cord[i], color=['#ebb96c','#e37b7a','#9fd8b0'][i%3];
    if(Math.sin(t/660+i*.84)>-.1)glow(ctx,px,py,7,color+'80');
    oval(ctx,px,py,1.7,2,color);
  }
}
function santaSleigh(ctx,x,y,t){
  ctx.save();ctx.translate(x,y);
  for(let i=0;i<14;i++){
    const d=43+i*8, drift=Math.sin(t/360+i*.7)*7;
    const color=i%3?'#ffdf99aa':'#fff3d2cb';
    oval(ctx,-d,7+drift,Math.max(.7,2.6-i*.13),1.15,color);
  }
  path(ctx,[[5,-1],[89,-6]],'#edbd75',.85);
  for(const [lead,offset] of [[42,0],[74,-8]]){
    const leap=Math.sin(t/145+lead)*2.5;
    oval(ctx,lead,offset+leap,9,3.4,'#9b6445',-.16);
    path(ctx,[[lead+5,offset+leap],[lead+9,offset-7+leap]],'#9b6445',4.3);
    oval(ctx,lead+12,offset-7+leap,4.2,2.7,'#bc8a55');
    path(ctx,[[lead+10,offset-8+leap],[lead+7,offset-14+leap],[lead+10,offset-12+leap]],'#edc493',1.4);
    const stride=Math.sin(t/100+lead)*2.4;
    path(ctx,[[lead-5,offset+leap],[lead-10+stride,offset+6],[lead-13+stride,offset+5]],'#865435',1.7);
    path(ctx,[[lead+3,offset+leap],[lead+9-stride,offset+5],[lead+12-stride,offset+4]],'#865435',1.7);
    if(lead===74)oval(ctx,lead+16,offset-7+leap,1.6,1.45,'#ffa08e');
  }
  oval(ctx,-5,-10,5,8,'#bd494b',.14);
  oval(ctx,-2,-17,4.1,4.5,'#f5d9ba');
  oval(ctx,1,-15,3.6,3.1,'#fff0d9');
  poly(ctx,[[-7,-20],[-5,-27],[1,-23],[4,-20]],'#c65256');
  path(ctx,[[-7,-20],[3,-20]],'#fff1da',1.8);
  oval(ctx,-5,-26,1.8,1.8,'#fff1da');
  oval(ctx,-19,-5,7,7,'#b38152');
  poly(ctx,[[-31,-4],[-22,4],[0,5],[11,-2],[14,0],[5,10],[-25,10]],'#ad4648','#704749');
  path(ctx,[[-28,11],[-24,14],[8,14],[15,9]],'#ffdb80',2);
  path(ctx,[[-28,3],[-21,6],[3,6],[10,1]],'#f5b974',1.1);
  ctx.restore();
}
function sign(ctx,x,y,title,compact=false) {
  ctx.font=(compact?'600 10px':'700 10px')+' system-ui';
  ctx.textAlign='center';ctx.textBaseline='middle';
  const width=ctx.measureText(title).width+12;
  round(ctx,x-width/2,y-8,width,16,5,'#263d30e6','#d1cba659');
  ctx.fillStyle='#fff1ce';ctx.fillText(title,x,y+.3);
  ctx.textBaseline='alphabetic';
}

function creekMill(ctx,x,y,open,t){
  const timber=open?'#97684b':'#777061';
  oval(ctx,x+9,y+7,43,13,'#3d564866');
  round(ctx,x-30,y-37,57,38,3,open?'#d0b691':'#97977b','#685f4b');
  for(let i=0;i<4;i++)path(ctx,[[x-29,y-5-i*8],[x+25,y-5-i*8]],'#6c625160',1);
  poly(ctx,[[x-39,y-35],[x-7,y-66],[x+32,y-48],[x+36,y-33]],open?'#7e4b44':'#67675c','#534d40');
  poly(ctx,[[x-39,y-35],[x-7,y-66],[x+2,y-46],[x-18,y-34]],open?'#a56852':'#7f7966');
  round(ctx,x-19,y-24,14,24,2,timber,'#665240');
  round(ctx,x+1,y-26,14,12,1,open?'#ffdda0':'#77736b','#785d43');
  path(ctx,[[x+8,y-25],[x+8,y-15]],'#785d43',1);
  const wx=x+34,wy=y-10,r=16;
  ctx.beginPath();ctx.arc(wx,wy,r,0,Math.PI*2);ctx.strokeStyle=timber;ctx.lineWidth=4;ctx.stroke();
  for(let i=0;i<7;i++){
    const dx=Math.cos(i*2*Math.PI/7+(open?t*.001:0)),dy=Math.sin(i*2*Math.PI/7+(open?t*.001:0));
    path(ctx,[[wx,wy],[wx+dx*r,wy+dy*r]],timber,2);
    oval(ctx,wx+dx*r,wy+dy*r,2.4,2.4,open?'#d2a77c':'#888177');
  }
  oval(ctx,wx,wy,4,4,'#6c5140');
  if(open){
    glow(ctx,x+8,y-20,22,'#fdd68a69');
    for(let i=0;i<4;i++){
      const splash=(i*.27+t*.001)%1;
      oval(ctx,wx+8+splash*12,wy+9+splash*10,3.6*(1-splash),1,'#c8e4cfb0');
    }
  }else{
    path(ctx,[[x-21,y-12],[x-3,y-7]],'#a0886c',4);
    path(ctx,[[x-22,y-5],[x-4,y-13]],'#a0886c',4);
  }
}
function awardsOnMap(ctx,x,y,trophies,line){
  round(ctx,x-31,y,62,7,2,'#b48a62','#785941');
  path(ctx,[[x-26,y+6],[x-26,y+15]],'#855f44',2);
  path(ctx,[[x+26,y+6],[x+26,y+15]],'#855f44',2);
  trophies.forEach(({tone},i)=>{
    const tx=x-21+i*15,color=awardColors[tone]??'#edce98';
    if(tone==='ribbon'){
      oval(ctx,tx,y-9,4.7,4.7,color);
      poly(ctx,[[tx-3,y-7],[tx+3,y-7],[tx+3,y],[tx,y-2],[tx-3,y]],color);
    }else{
      poly(ctx,[[tx-5,y-14],[tx+5,y-14],[tx+3,y-7],[tx,y-5],[tx-3,y-7]],color);
      path(ctx,[[tx,y-5],[tx,y-2]],color,2.1);path(ctx,[[tx-4,y-1],[tx+4,y-1]],color,2.2);
    }
  });
  if(line){
    path(ctx,[[x+20,y+1],[x+20,y-17]],'#957752',2);
    poly(ctx,[[x+20,y-18],[x+33,y-16],[x+28,y-10],[x+19,y-10]],'#bb9caf');
  }
  sign(ctx,x,y+26,trophies.length?'Trophy Shelf':'Breeding Line',true);
}
const BOUNDS={left:184,right:965,top:119,bottom:1064};
const landmarks=Object.entries(PLACES);
const farmSpots=Object.entries(FARM_MARKERS);
const bounded=(x,y)=>({x:minmax(x,BOUNDS.left,BOUNDS.right),y:minmax(y,BOUNDS.top,BOUNDS.bottom)});
function walkingSpace(x,y,beds) {
  if(penAt(x,y)||pastureAt(x,y)||(y>595&&x>(y<785?864:878)))return false;
  if(x<BOUNDS.left||x>BOUNDS.right||y<BOUNDS.top||y>BOUNDS.bottom)return false;
  if(landmarks.some(([key,p])=>x>p.x-(key==='bench'?56:44)&&x<p.x+(key==='bench'?72:54)&&y>p.y-45&&y<p.y+12))return false;
  return !beds.some(p=>Math.abs(p.x-x)<35&&y>=p.y-26&&y<=p.y+27);
}
function clearPath(a,b,beds) {
  const steps=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/6));
  for(let i=1;i<=steps;i++){
    const f=i/steps;
    if(!walkingSpace(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,beds))return false;
  }
  return true;
}
function walkingRoute(start,goal,beds) {
  if(clearPath(start,goal,beds))return [goal];
  const cell=12;
  const width=Math.floor((BOUNDS.right-BOUNDS.left)/cell)+1;
  const height=Math.floor((BOUNDS.bottom-BOUNDS.top)/cell)+1;
  const point=i=>({x:BOUNDS.left+(i%width)*cell,y:BOUNDS.top+Math.floor(i/width)*cell});
  const index=p=>minmax(Math.round((p.y-BOUNDS.top)/cell),0,height-1)*width+minmax(Math.round((p.x-BOUNDS.left)/cell),0,width-1);
  const first=index(start),wanted=index(goal),parent=new Int32Array(width*height).fill(-1);
  const queue=[first];parent[first]=first;
  let nearest=first, best=Infinity;
  for(let k=0;k<queue.length;k++){
    const current=queue[k], p=point(current);
    const d=Math.hypot(p.x-goal.x,p.y-goal.y);
    if(d<best){best=d;nearest=current;}
    if(current===wanted)break;
    const neighbors=[current-width,current+width];
    if(current%width)neighbors.push(current-1);
    if(current%width<width-1)neighbors.push(current+1);
    for(const next of neighbors){
      if(next<0||next>=parent.length||parent[next]!==-1)continue;
      const n=point(next);
      if(!walkingSpace(n.x,n.y,beds))continue;
      parent[next]=current;queue.push(next);
    }
  }
  const raw=[];
  for(let i=nearest;i!==first;i=parent[i])raw.push(point(i));
  raw.reverse();
  if(clearPath(raw.at(-1)||start,goal,beds))raw.push(goal);
  const route=[];
  let from=start;
  for(let i=0;i<raw.length;){
    let j=i;
    while(j+1<raw.length&&clearPath(from,raw[j+1],beds))j++;
    route.push(raw[j]);from=raw[j];i=j+1;
  }
  return route;
}

export function mountMap(canvas, get, select, open, decorate) {
  const ctx=canvas.getContext('2d');
  const base=background();
  const position={...START}, petPos={x:START.x-17,y:START.y+10};
  let follower=newPetMotion(), followerKey='';
  const center={x:550,y:370}, keys=new Set(), pointers=new Map();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const phenotypeCache=new Map(), events=[];
  let frame=0,tick=0,w=1,h=1,dpr=1,zoom=1,follow=true,pinch=null,moving=false,targetAction=null,pan=false,facing=1;
  let route=[];
  const roamPoints=[[392,504],[439,253],[512,459],[572,527],[630,468],[711,487],[545,264],
    [566,203],[358,346],[749,236],[903,513],[788,544],[436,567],[286,483],[667,601]];
  const roaming=new Map();
  let realm='', yardRef=null, yardSignature='', outside=[];
  function roam(dt, t, list, beds, owner) {
    if(realm!==owner){roaming.clear();realm=owner;}
    const active=new Set(list.map(p=>p.id));
    for(const id of roaming.keys())if(!active.has(id))roaming.delete(id);
    return list.map((pet,index)=>{
      const rig=PET_MOTION[pet.species];
      let walker=roaming.get(pet.id);
      if(!walker){
        const roll=random(pet.id+' yard'), origin=roamPoints[index];
        const speed=(.028+roll()*.032)*(rig.style==='glide'?.46:rig.style==='lumber'?.72:1);
        walker={x:origin[0],y:origin[1],speed,roll,route:[],pause:t+1200+roll()*3200,motion:newPetMotion()};
        roaming.set(pet.id,walker);
      }
      const px=walker.x,py=walker.y;
      const next=walker.route[0];
      if(next){
        const d=Math.hypot(next.x-walker.x,next.y-walker.y);
        if(d<1.5)walker.route.shift();
        else {
          const step=Math.min(d,dt*walker.speed);
          walker.x+=(next.x-walker.x)*step/d;walker.y+=(next.y-walker.y)*step/d;
        }
      } else if(t>=walker.pause){
        const choices=roamPoints.filter(([x,y])=>walkingSpace(x,y,beds)&&Math.hypot(x-walker.x,y-walker.y)<300);
        const point=choices[Math.floor(walker.roll()*choices.length)];
        if(point)walker.route=walkingRoute(walker,{x:point[0],y:point[1]},beds);
        walker.pause=t+3200+walker.roll()*5500+walker.route.length*2100;
      }
      advancePetMotion(walker.motion,rig,walker.x-px,walker.y-py,dt);
      return {walker,pet};
    });
  }
  const clamp=()=>{center.x=minmax(center.x,240,880);center.y=minmax(center.y,174,944);};
  const scale=()=>Math.max(w/1040,h/685)*zoom;
  const wx=(x)=>center.x+(x-w/2)/scale();
  const wy=(y)=>center.y+(y-h/2)/scale();
  let layoutSource, layoutVisible, blockers, bedSquares;
  const visibleBeds=()=>{
    const {view,garden}=get(),source=view||garden;
    if(source!==layoutSource){
      layoutSource=source;
      const count=plotCount(source);
      layoutVisible=layoutBeds(source,count);
      bedSquares=!view&&unplacedBeds(source,count).length?new Set(freeBedSquares(source,count).map(p=>p.i)):undefined;
      blockers=[...layoutVisible,...Object.entries(gridPieces(source)).flatMap(([i,piece])=>
        piece.startsWith('d:')&&BED_SITES[i]&&piece!=='d:flowers'?[BED_SITES[i]]:[])];
    }
    return layoutVisible;
  };
  const obstacles=()=>{visibleBeds();return blockers;};
  const focus=(x,y)=>{targetAction=null;route=walkingRoute(position,bounded(x,y),obstacles());follow=true;};
  const resize=()=>{
    const rect=canvas.getBoundingClientRect();w=rect.width||1;h=rect.height||1;
    dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  };
  const ro=new ResizeObserver(resize);ro.observe(canvas);resize();
  const reset=()=>{zoom=1;follow=true;center.x=550;center.y=370;};
  const zoomBy=(factor)=>{zoom=minmax(zoom*factor,.62,2);};
  const localPoint=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const touchDown=e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    const p=localPoint(e);p.startX=p.x;p.startY=p.y;
    pointers.set(e.pointerId,p);
    if(pointers.size===2){
      const [a,b]=[...pointers.values()];
      pinch={d:dist(a,b),z:zoom};pan=true;follow=false;
    } else pan=false;
  };
  const touchMove=e=>{
    const prev=pointers.get(e.pointerId);
    if(!prev)return;
    const p={...prev,...localPoint(e)};pointers.set(e.pointerId,p);
    if(pointers.size===2&&pinch){
      const [a,b]=[...pointers.values()];
      zoom=minmax(pinch.z*dist(a,b)/Math.max(1,pinch.d),.62,2);
    } else if(pan||Math.hypot(p.x-p.startX,p.y-p.startY)>8) {
      follow=false;pan=true;
      center.x-=(p.x-prev.x)/scale();
      center.y-=(p.y-prev.y)/scale();
      clamp();
    }
  };
  const touchUp=e=>{
    if(!pointers.has(e.pointerId))return;
    const p=localPoint(e);
    pointers.delete(e.pointerId);
    if(pan||pinch||e.type==='pointercancel'){if(!pointers.size)pinch=null;return;}
    const x=wx(p.x),y=wy(p.y);
    const state=get();
    if(state.decorating) {
      const spot=DECOR_SPOTS.findIndex(o=>dist(o,{x,y})<22);
      if(spot>=0){focus(x,y+17);decorate(spot);return;}
    }
    if(!state.view&&state.layoutMode==='grid'){
      const layout=visibleBeds().find(p=>Math.abs(x-p.x)<32&&Math.abs(y-p.y)<26);
      if(layout&&!state.editorSource){open('gridBed',layout.i);return;}
      const legacy=DECOR_SPOTS.find(p=>state.garden.decor[p.i]&&Math.hypot(x-p.x,y-p.y)<18);
      if(legacy&&!state.editorSource){open('gridLegacy',legacy.i);return;}
      const path=PATH_SPOTS.find(p=>gardenPaths(state.garden)[p.i]&&Math.hypot(x-p.x,y-p.y)<15);
      if(path&&!state.editorSource){open('gridPath',path.i);return;}
      const tile=gridHit(x,y);
      if(tile){open('gridTile',tile.i);return;}
      return;
    }
    const exhibit=EXHIBITS.find(p=>Math.abs(x-p.x)<29&&y>p.y-35&&y<p.y+19);
    if(exhibit&&(specimens(state.view||state.garden)[exhibit.i]||!state.view)){
      open('showcaseSite',exhibit.i);return;
    }
    const plot=visibleBeds().find(({x:px,y:py})=>Math.abs(x-px)<=34&&y>=py-39&&y<=py+26);
    if(plot){
      focus(plot.x,plot.y+32);
      select(plot.i,true);
      return;
    }
    if(!state.view&&Math.abs(x-614)<37&&Math.abs(y-609)<28){
      if(trophyScene(state.garden).length){open('trophies');return;}
      if(lineScene(state.garden.homestead)){open('lines');return;}
    }
    for(const [name,place] of farmSpots){
      if(state.view&&name!=='mill')continue;
      const pen=name==='barnyard'?penAt(x,y):null;
      if(pen||(name==='pasture'&&pastureAt(x,y))||
        (Math.abs(x-place.x)<47&&y>place.y-(name==='mill'?65:30)&&y<place.y+30)){
        if(!pen)focus(place.walkX,place.walkY);
        open(name,pen?.species);return;
      }
    }
    if(!state.view)for(const [name,place] of landmarks){
      if(Math.abs(x-place.x)<45&&y>place.y-57&&y<place.y+24){
        focus(place.x,place.y+25);open(name);return;
      }
    }
    targetAction=null;focus(x,y);
  };
  const wheel=e=>{if(!e.ctrlKey&&!e.metaKey&&document.activeElement!==canvas)return;e.preventDefault();zoomBy(Math.exp(-e.deltaY*.002));};
  const keyboard=e=>{
    const key=e.key.toLowerCase();
    if(!['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(key))return;
    e.preventDefault();keys.add(key);follow=true;
  };
  const keyup=e=>keys.delete(e.key.toLowerCase());
  const release=()=>keys.clear();
  canvas.addEventListener('pointerdown',touchDown);canvas.addEventListener('pointermove',touchMove);
  canvas.addEventListener('pointerup',touchUp);canvas.addEventListener('pointercancel',touchUp);
  canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('keydown',keyboard);
  canvas.addEventListener('keyup',keyup);canvas.addEventListener('blur',release);
  function move(dt) {
    const dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
    const dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
    const beds=obstacles();
    moving=false;
    if(dx||dy){
      targetAction=null;route=[];
      const step=dt*.198/Math.hypot(dx,dy);
      if(dx&&walkingSpace(position.x+dx*step,position.y,beds)){position.x+=dx*step;facing=dx;moving=true;}
      if(dy&&walkingSpace(position.x,position.y+dy*step,beds)){position.y+=dy*step;moving=true;}
    } else if(route.length){
      const target=route[0], d=dist(target,position);
      if(d<1.2){route.shift();}
      else{
        const step=Math.min(d,dt*.223);
        if(Math.abs(target.x-position.x)>3)facing=Math.sign(target.x-position.x);
        position.x+=(target.x-position.x)*step/d;position.y+=(target.y-position.y)*step/d;
        moving=true;
      }
    } else if(targetAction){
      const fn=targetAction;targetAction=null;fn();
    }
    const speed=Math.min(1,dt*.009);
    petPos.x+=(position.x-17*facing-petPos.x)*speed;petPos.y+=(position.y+8-petPos.y)*speed;
    if(follow){
      const zoomScale=scale();
      const cx=w/zoomScale>820?550:position.x+28;
      const cy=h/zoomScale>604?Math.max(370,position.y-95):position.y-108;
      center.x+=(cx-center.x)*speed;center.y+=(cy-center.y)*speed;clamp();
    }
  }
  let sleighSlot, sleighStart=0;
  function render(t) {
    const state=get(), elapsed=t-tick;
    if(document.hidden||elapsed<(state.overlay?48:23)){frame=requestAnimationFrame(render);return;}
    const dt=Math.min(elapsed,65);tick=t;
    const px=petPos.x,py=petPos.y;
    move(dt);
    const now=Date.now(), g=state.garden, v=state.view || g, sky=winterWeather(now);
    const pet=state.view?v.pet:g.pets.find(p=>p.id===g.pet);
    if(pet){
      const key=(state.view?v.owner:'home')+':'+pet.id;
      if(key!==followerKey){followerKey=key;follower=newPetMotion();}
      if(!reduced.matches)advancePetMotion(follower,PET_MOTION[pet.species],petPos.x-px,petPos.y-py,dt);
    }
    const signature=state.view?state.view.owner+':'+v.updated:String(g.rev);
    if(yardRef!==v||yardSignature!==signature){
      yardRef=v;yardSignature=signature;
      const yard=state.view?null:new Set(yardIds(g));
      outside=state.view?(v.roamingPets??[]):g.pets.filter(p=>yard.has(p.id)&&p.id!==g.pet);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#3d5d47';ctx.fillRect(0,0,w,h);
    const s=scale();
    ctx.translate(w/2-center.x*s,h/2-center.y*s);ctx.scale(s,s);
    ctx.drawImage(base,0,0,W,H);
    const tm=reduced.matches?0:t;
    const condition=weather(now).name;
    const wind=condition==='High Winds'?2.4:condition==='Thunder Shower'?1.64:condition==='Silver Rain'?1.24:1;
    const onScreen=(x,y,r,height=r)=>Math.abs(x-center.x)<=w/(2*s)+r&&
      y+12>=center.y-h/(2*s)&&y-height<=center.y+h/(2*s);
    for(const plot of visibleBeds()) {
      bed(ctx,plot,state.layoutMode==='grid'?state.editorSource?.kind==='bed'&&state.editorSource.plot===plot.i:state.selection===plot.i);
      const plant=v.slots[plot.i];
      if(plant?.fertilizer){
        const color=plant.fertilizer==='stardust'?'#e2c0ff':'#e2dfa0';
        for(let grain=0;grain<5;grain++)
          oval(ctx,plot.x-24+grain*11,plot.y+9+(grain%2)*6,1.8,1.1,color,grain);
      }
      if(plant?.hold){
        oval(ctx,plot.x-23,plot.y-18,6,6,'#526978');
        path(ctx,[[plot.x-23,plot.y-23],[plot.x-25,plot.y-17],[plot.x-21,plot.y-17],[plot.x-23,plot.y-13]],'#fff3cc',1.15);
      }
    }
    for(let i=0;i<DECOR_SPOTS.length;i++){
      const p=DECOR_SPOTS[i];
      if(v.decor[i])furnishing(ctx,p,v.decor[i]);
      if(state.decorating){
        oval(ctx,p.x,p.y,13,11,'#fff2babc');
        path(ctx,[[p.x-4,p.y],[p.x+4,p.y]],'#4c6240',1.5);
        path(ctx,[[p.x,p.y-4],[p.x,p.y+4]],'#4c6240',1.5);
      }
    }
    const christmas=christmasOpen(now);
    for(const spot of PATH_SPOTS){
      pathTile(ctx,spot,gardenPaths(v)[spot.i]);
    }
    const pieces=Object.entries(gridPieces(v)).filter(([id])=>BED_SITES[id]);
    for(const [id,piece] of pieces)if(piece.startsWith('p:'))pathTile(ctx,BED_SITES[id],piece.slice(2),true);
    if(state.layoutMode==='grid'){
      const occupied=new Set(visibleBeds().map(p=>bedSite(g,p.i)));
      const placing=state.editorSource?.kind==='newBed';
      for(const spot of BUILD_GRID){
        if(Math.abs(spot.x-center.x)>w/s*.56||Math.abs(spot.y-center.y)>h/s*.56)continue;
        const chosen=state.editorSource?.site===spot.i&&state.editorSource.kind==='grid';
        const free=placing&&bedSquares?.has(spot.i);
        round(ctx,spot.x-GRID_STEP/2+1,spot.y-GRID_STEP/2+1,GRID_STEP-2,GRID_STEP-2,3,
          chosen?'#f4d68b8a':free?'#d5f09b5c':placing||occupied.has(spot.i)||gridPieces(g)[spot.i]?'#344a4272':'#e7f2cd29',
          free?'#f1ffc6cc':'#edf2c279');
        ctx.font='600 10px system-ui';ctx.textAlign='left';ctx.fillStyle='#fbefcc';
        ctx.fillText(spot.label,spot.x-21,spot.y+20);
      }
    }
    const shown=specimens(v);
    for(const spot of EXHIBITS){
      oval(ctx,spot.x,spot.y+3,29,13,'#3d533c62');
      round(ctx,spot.x-27,spot.y-11,54,24,9,'#b58c6a','#dfcfa2');
      round(ctx,spot.x-22,spot.y-8,44,16,6,'#5e6250','#8c9c73');
    }
    const figures=landmarks.map(([key,spot])=>({y:spot.y,draw:()=>{
      cottage(ctx,spot.x,spot.y,{glass:key==='bench',market:key==='market',coop:key==='pets'});
      bloomPatch(ctx,spot.x-42,spot.y+2,key+'flowers',16);
      bloomPatch(ctx,spot.x+47,spot.y+4,key+'flowers2',17);
      if(christmas)winterLights(ctx,spot.x,spot.y-28,tm);
    }}));
    for(const [id,piece] of pieces)if(piece.startsWith('d:')){
      const spot=BED_SITES[id];
      figures.push({y:spot.y,draw:()=>furnishing(ctx,spot,piece.slice(2),tm)});
    }
    const mill=FARM_MARKERS.mill;
    figures.push({y:mill.y,draw:()=>creekMill(ctx,mill.x,mill.y-12,state.millRestored,tm)});
    for(const plot of visibleBeds()){
      const plant=v.slots[plot.i];
      if(!plant||!onScreen(plot.x,plot.y,155,275))continue;
      figures.push({y:plot.y,draw:()=>plantArt(ctx,plot,plant,now,tm,wind,current=>{
        const cacheKey=current.id+':'+current.n+':'+(state.view?v.updated:g.pet+':'+g.rev);
        if(!phenotypeCache.has(cacheKey)){
          if(phenotypeCache.size>100)phenotypeCache.clear();
          phenotypeCache.set(cacheKey,phenotype(current,state.view?{pets:[],pet:null}:g));
        }
        return phenotypeCache.get(cacheKey);
      })});
    }
    for(const spot of EXHIBITS){
      const record=shown[spot.i];
      if(record&&onScreen(spot.x,spot.y,155,275))
        figures.push({y:spot.y,draw:()=>paintCrop(ctx,spot.x,spot.y-1,record,1,tm,wind)});
    }
    const roamed=roam(reduced.matches?0:dt,t,outside,obstacles(),state.view?v.owner:'home');
    for(const {walker,pet} of roamed){
      if(onScreen(walker.x,walker.y,58,72))
        figures.push({y:walker.y,draw:()=>companion(ctx,walker.x,walker.y,pet,tm?tm+walker.speed*12000:0,walker.motion)});
    }
    const livestock=state.view?state.view.farmAnimals??[]:farmScene(g.homestead,LIVESTOCK_LIMIT+PASTURE_DISPLAY);
    figures.push(...farmFigures(ctx,livestock,tm,now,{oval,path,poly}));
    if(pet&&onScreen(petPos.x,petPos.y,58,72))
      figures.push({y:petPos.y,draw:()=>companion(ctx,petPos.x,petPos.y,pet,tm,follower)});
    figures.push({y:position.y,draw:()=>person(ctx,position,tm,moving,!!state.view,facing,christmas)});
    figures.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
    farmForeground(ctx,{path,sign});
    for(const [,p] of farmSpots)sign(ctx,p.x,p.y,p.title,!!state.view);
    if(!reduced.matches){
      const ripple=(t/1600)%1;
      ctx.beginPath();ctx.ellipse(1002,559,4+ripple*13,2+ripple*6,0,0,Math.PI*2);
      ctx.strokeStyle='#e3efcd'+Math.round(118*(1-ripple)).toString(16).padStart(2,'0');ctx.stroke();
    }
    for(const [key,p] of landmarks) sign(ctx,p.x,p.y+16,p.title,!!state.view);
    if(!state.view)incubatorNests(g).forEach((nest,i)=>{
      if(!nest)return;
      const x=PLACES.pets.x+13+i*9,y=PLACES.pets.y-17;
      oval(ctx,x,y,3.1,4.4,now>=nest.ready?'#ffe9ad':'#d8bba3');
      if(now>=nest.ready)glow(ctx,x,y,13,'#fff0a283');
    });
    if(!state.view||Object.keys(shown).length)sign(ctx,547,681,'Showcase Beds',true);
    if(v.display.length) {
      for(let i=0;i<Math.min(6,v.display.length);i++){
        const x=585+i*10,y=550;
        if(i===0)round(ctx,579,y+1,64,9,3,'#aa825b','#7a6148');
        lobes(ctx,x,y-3,5,MUTATIONS[v.display[i].mutation]?.color??CROPS[v.display[i].crop].color);
      }
      sign(ctx,610,566,'Show Shelf',true);
    }
    const trophies=state.view?v.trophies??[]:trophyScene(g);
    const line=state.view?v.featuredLine:lineScene(g.homestead);
    if(trophies.length||line)awardsOnMap(ctx,614,609,trophies,line);
    if(christmas&&!reduced.matches)for(let i=0;i<(sky?.id==='snow'?115:sky?.id==='candy'?71:35);i++){
      const heavy=sky?.id==='snow', candy=sky?.id==='candy';
      const x=(i*173+100+Math.sin(tm/(candy?620:1200)+i)*(candy?42:16))%W,y=(i*139+tm*(heavy?.088:.036))%H;
      const color=candy?(i%3?'#fff4e7e5':'#fba0aece'):heavy?'#fff9e8df':'#fbf2dbbf';
      oval(ctx,x,y,1.1+i%3*(heavy?.74:.47),1.0+i%3*.43,color);
    }
    if(!reduced.matches)for(let i=0;i<13;i++){
      const drift=(tm*.00038+i*.075)%1,x=1018-drift*103,y=420+drift*213;
      path(ctx,[[x-3,y],[x+2,y-.6],[x+6,y]],i%3?'#d9ebe363':'#aad2bc62',.85);
    }
    if(['High Winds','Rainbow Mist','Meteor Shower'].includes(condition)){
      if(condition==='Meteor Shower'){ctx.fillStyle='#36345842';ctx.fillRect(0,0,W,H);}
      if(condition==='Rainbow Mist'){
        glow(ctx,480,340,400,'#ffc9b74b');glow(ctx,885,470,300,'#bcc8ed5c');
      }
      if(!reduced.matches)for(let i=0;i<25;i++){
        const x=(i*167+t*(condition==='High Winds'?.27:.18))%W,y=(i*113+t*.05)%H;
        if(condition==='Meteor Shower')path(ctx,[[x-18,y-7],[x,y]],'#ffdfbd91',1.2);
        else oval(ctx,x,y,condition==='High Winds'?3.4:1.9,1.2,
          ['#e7dc9788','#eac1d188','#c7e5b377'][i%3],.43);
      }
    } else if(['Silver Rain','Thunder Shower','Frostfall','Aurora Night'].includes(condition)) {
      ctx.fillStyle=condition==='Aurora Night'?'#2d3b7337':condition==='Frostfall'?'#b9e4fa29':'#4e73812d';
      ctx.fillRect(0,0,W,H);
      if(!reduced.matches)for(let i=0;i<69;i++){
        const x=(i*173+t*.036)%W,y=(i*97+t*(condition==='Frostfall'?.035:.23))%H;
        if(condition==='Frostfall')oval(ctx,x,y,1.3,1.3,'#f3f8df9e');
        else if(condition==='Aurora Night')oval(ctx,x,y,1.6,1.6,['#b8f8c572','#f4b5ec88','#e9dac069'][i%3]);
        else path(ctx,[[x,y],[x+2,y+8]],'#dbebee57',1);
      }
    } else {
      glow(ctx,320,90,450,condition==='Golden Hour'?'#ffca703a':'#fff2ab21');
      if(!reduced.matches)for(let i=0;i<12;i++){
        const x=(i*147+Math.sin(t/2310+i)*15+100)%W,y=(i*93+Math.cos(t/2030+i)*11+100)%H;
        const size=1+(i%3)*.55;
        oval(ctx,x,y,size,size*.59,i%3?'#f4e9ad76':'#f5cf807d',Math.sin(t/530+i)*3);
      }
    }
    for(let i=events.length-1;i>=0;i--){
      const e=events[i],phase=(t-e.at)/1160;
      if(phase>1){events.splice(i,1);continue;}
      ctx.globalAlpha=1-phase;
      sign(ctx,e.x,e.y-phase*42,e.text);
      if(!reduced.matches)for(let j=0;j<13;j++){
        const a=j*Math.PI*2/13,r=14+phase*42;
        oval(ctx,e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,2.3,2.3,j%2?'#fff1a7':'#ffd1ac');
      }
      ctx.globalAlpha=1;
    }
    if(sky?.id==='santa'){
      if(sleighSlot!==sky.slot){sleighSlot=sky.slot;sleighStart=t;}
      const phase=(t-sleighStart)%23000/4600;
      if(reduced.matches||phase<=1){
        const x=reduced.matches?w*.48:-100+(w+158)*phase;
        ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);
        santaSleigh(ctx,x,Math.max(83,Math.min(124,h*.21))+Math.sin(tm/450)*4,tm);
        ctx.restore();
      }
    }
    frame=requestAnimationFrame(render);
  }
  frame=requestAnimationFrame(render);
  return {
    zoomBy,reset,
    focusPlace(name){
      const p=FARM_MARKERS[name];
      if(!p)return;
      focus(p.walkX,p.walkY);
      if(name==='barnyard'||name==='pasture')center.y=720;
      else center.x=790;
    },
    focusPlot(i,fn){
      const spot=BED_SITES[bedSite(get().view||get().garden,i)];
      if(!spot)return;
      focus(spot.x,spot.y+31);targetAction=fn||null;
    },
    effect(i,text){const plot=BED_SITES[bedSite(get().view||get().garden,i)];if(plot)events.push({x:plot.x,y:plot.y-27,text,at:performance.now()});},
    destroy(){cancelAnimationFrame(frame);ro.disconnect();}
  };
}
