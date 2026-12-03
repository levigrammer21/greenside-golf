import {LIVESTOCK} from './garden-homestead.mjs?v=4.6.0';

export const FARM_MARKERS={
  barnyard:{x:545,y:749,title:'Barnyard',walkX:545,walkY:768},
  pasture:{x:752,y:764,title:'Show Pasture',walkX:752,walkY:778},
  fishing:{x:945,y:538,title:'Fishing Dock',walkX:928,walkY:531},
  mill:{x:845,y:645,title:'Creek Mill',walkX:815,walkY:658}
};

export const PENS=Object.keys(LIVESTOCK).map((species,i)=>({
  species,x:252+(i%3)*210,y:792+Math.floor(i/3)*137,w:174,h:107
}));
const PASTURE={x:666,y:691,w:172,h:72};
const inEnclosure=(p,x,y)=>x>p.x-2&&x<p.x+p.w+2&&y>p.y-4&&y<p.y+p.h+3;
export const pastureAt=(x,y)=>inEnclosure(PASTURE,x,y);

export function penAt(x,y) {
  return PENS.find(p=>inEnclosure(p,x,y));
}

export function farmTerrain(ctx,{round,oval,path,tree,bloomPatch}) {
  for(const [i,p] of PENS.entries()){
    const {x,y,w,h,species}=p;
    round(ctx,x-5,y-5,w+10,h+11,12,'#52684771');
    round(ctx,x,y,w,h,9,i%2?'#afb276':'#a3ab70');
    for(let n=0;n<37;n++){
      const tx=x+8+(n*47+i*89)%(w-16),ty=y+7+(n*71+i*56)%(h-14);
      oval(ctx,tx,ty,1+n%6,.9+n%3,n%2?'#dec28c68':'#667b4c55',n%6);
    }
    round(ctx,x+9,y+8,42,23,5,'#91734f','#6d5a46');
    for(let n=0;n<6;n++)path(ctx,[[x+12,y+13+n*3],[x+47,y+12+n*3]],'#c2a274',1);
    if(species==='duck'||species==='pig'){
      oval(ctx,x+w-36,y+29,25,14,'#bca279');oval(ctx,x+w-37,y+28,22,11,species==='duck'?'#709f99':'#93735b');
      path(ctx,[[x+w-48,y+26],[x+w-41,y+24],[x+w-33,y+25]],'#e9dbc166',1.4);
    } else {
      round(ctx,x+w-61,y+18,39,12,4,'#796149','#e8c78e');
      round(ctx,x+w-57,y+20,31,6,2,'#dbb875');
    }
    for(const [a,b] of [[[x,y],[x+w,y]],[[x,y],[x,y+h]],[[x+w,y],[x+w,y+h]]])
      fence(ctx,path,a,b);
    bloomPatch(ctx,x-11,y+h+9,'barnflower'+i,7);
  }
  for(let i=0;i<17;i++){
    const x=128+(i*133)%865,y=i%2===0?1065:740;
    if(x<223||x>865||y>1040)tree(ctx,x,y,.54+(i%3)*.13,'barnyard'+i,i%3);
  }
  const {x,y,w,h}=PASTURE;
  round(ctx,x-5,y-4,w+10,h+8,12,'#566e533f');
  round(ctx,x,y,w,h,10,'#aabb81','#81915e');
  for(let i=0;i<27;i++){
    const xx=x+8+i*37%(w-16),yy=y+7+i*19%(h-14);
    oval(ctx,xx,yy,2+i%4,1.1,i%2?'#e5ce947d':'#677e525e');
    if(i%4===0)bloomPatch(ctx,xx,yy,'pasture'+i,4);
  }
  for(const [a,b] of [[[x,y],[x+w,y]],[[x,y],[x,y+h]],[[x+w,y],[x+w,y+h]]])fence(ctx,path,a,b);
  for(let i=0;i<14;i++){
    const x=928+i*4,y=540+i*.88;
    round(ctx,x,y,4,25,1,i%2?'#b68c65':'#976c53','#77583f');
  }
  fence(ctx,path,[925,542],[983,554]);
  fence(ctx,path,[926,565],[983,578]);
  oval(ctx,983,568,5,8,'#695d45');oval(ctx,982,563,4,3,'#c5a47b');
}
function fence(ctx,path,a,b) {
  for(let offset=0;offset<=6;offset+=6)
    path(ctx,[[a[0],a[1]-offset],[b[0],b[1]-offset]],offset?'#e6d1a4':'#a3845e',3);
  const dist=Math.hypot(b[0]-a[0],b[1]-a[1]),posts=Math.ceil(dist/26);
  for(let i=0;i<=posts;i++){
    const t=i/posts,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
    path(ctx,[[x,y-11],[x,y+4]],'#7c624a',4.5);
    path(ctx,[[x-1,y-11],[x-1,y+1]],'#e0bf94',2.8);
  }
}
export function farmForeground(ctx,{path,sign}) {
  for(const p of PENS){
    const y=p.y+p.h;
    fence(ctx,path,[p.x,y],[p.x+p.w,y]);
    sign(ctx,p.x+p.w/2,y+3,LIVESTOCK[p.species].name+' Pen',false);
  }
  fence(ctx,path,[PASTURE.x,PASTURE.y+PASTURE.h],[PASTURE.x+PASTURE.w,PASTURE.y+PASTURE.h]);
}
export function farmFigures(ctx,animals,t,now,tools){
  const {oval,path,poly}=tools;
  const residents=new Map();
  return animals.flatMap(a=>{
    const pen=a.pastured?PASTURE:PENS.find(p=>p.species===a.species);
    if(!pen)return [];
    const place=residents.get(pen)??0, columns=a.pastured?3:4;
    residents.set(pen,place+1);
    const seed=[...a.id].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))|0,17)>>>0;
    const phase=seed%997, time=t*(.00058+(seed%5)*.000047);
    const x=pen.x+pen.w*(place%columns+.5)/columns+Math.sin(time+phase)*5;
    const y=pen.y+(a.pastured?32:53)+Math.floor(place/columns)*(a.pastured?26:35)+Math.cos(time*.67+phase)*3;
    return [{y,draw(){
      const baby=now<a.matureAt,k=(baby?.75:1)*({chicken:.86,duck:.95,pig:1.13,goat:1.19,sheep:1.19,cow:1.42})[a.species];
      const colors={chicken:['#f7e8ce','#d89569'],duck:['#d8b679','#677c64'],pig:['#efb5ad','#b87873'],
        goat:['#c2ac8c','#755b49'],sheep:['#f2dec4','#a5876e'],cow:['#f3e3cf','#755044']};
      const [base,accent]=a.shiny?['#f8d989','#ba8c6e']:colors[a.species];
      ctx.save();ctx.translate(x,y);ctx.scale(Math.cos(time+phase)>=0?k:-k,k);
      oval(ctx,0,1,13,4,'#31473552');
      const bird=a.species==='chicken'||a.species==='duck';
      const bob=Math.sin(t*.007+phase)*1.2;
      for(const v of bird?[-3,4]:[-8,-4,5,9])path(ctx,[[v,-6],[v+bob,0]],bird?'#9e7049':'#735b4a',bird?1.5:2.4);
      oval(ctx,0,-7,12,bird?7:7.7,base);
      if(a.species==='sheep'){
        for(let j=0;j<7;j++)oval(ctx,Math.sin(j*2.4)*8,-8+Math.cos(j*2.4)*4,4.2,3.5,j%2?base:'#fcf2db');
      } else {
        oval(ctx,a.coat%2?-4:1,-8,4.6,3.5,accent,.4);
        if(a.species==='cow')oval(ctx,-6,-5,2.3,2.8,accent);
      }
      const head=bird?-15:-11;
      oval(ctx,9,head,5.5,5.6,a.species==='duck'?accent:base);
      if(bird){
        poly(ctx,[[13,head],[19,head+2],[13,head+4]],'#e5a855');
        if(a.species==='chicken')oval(ctx,9.5,head-5.4,2.3,a.sex==='male'?3.5:1.8,'#bd614b');
        oval(ctx,-9,-10,5,3.2,accent,.5);
      }else{
        oval(ctx,14,head+1,4,2.3,a.species==='pig'?'#ba7477':accent);
        oval(ctx,6,head-4,3.1,1.8,accent,-.6);
        if(a.species==='goat'||((a.species==='sheep'||a.species==='cow')&&a.sex==='male'))
          path(ctx,[[8,head-3],[6,head-9],[9,head-9]],'#9c8067',2);
      }
      oval(ctx,10.6,head-.8,.85,.85,'#372f2c');
      if(a.shiny)for(let i=0;i<3;i++){
        const sx=Math.sin(t*.002+phase+i*2.1)*15,sy=-13+Math.cos(t*.002+phase+i*2.1)*9;
        path(ctx,[[sx-2,sy],[sx+2,sy]],'#fff5ba',1.2);
        path(ctx,[[sx,sy-2],[sx,sy+2]],'#fff5ba',1.2);
      }
      ctx.restore();
    }}];
  });
}
