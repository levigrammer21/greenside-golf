const leafNames={
  radish:[5,19,'spoon'],carrot:[8,29,'fern'],beet:[5,28,'ruffle'],onion:[7,36,'blade'],
  turnip:[7,28,'ruffle'],starfruit:[9,36,'blade'],goldenCarrot:[9,39,'fern'],
  strawberry:[6,15,'ruffle'],blueberry:[9,18,'spoon'],blackberry:[9,21,'ruffle'],
  cranberry:[8,22,'spoon'],frostberry:[8,23,'blade'],gooseberry:[8,24,'ruffle'],rainbow:[10,24,'spoon'],
  squash:[6,21,'ruffle'],peas:[6,19,'spoon'],pumpkin:[7,31,'ruffle'],tomato:[8,19,'fern'],
  lantern:[7,28,'blade'],dragonfruit:[7,29,'blade'],jadegourd:[5,24,'spoon'],
  dragonmelon:[7,29,'fern'],kingpumpkin:[9,35,'ruffle']
};
const treeStyles={
  cherry:[27,23,'#9ab178','cherry',8],mulberry:[26,28,'#6b915f','cluster',7],
  peach:[26,28,'#91a76c','stone',5],orange:[25,31,'#577a54','citrus',7],
  plum:[22,31,'#6d976f','stone',6],pomegranate:[28,24,'#809967','crown',5],
  fig:[31,22,'#5f8759','pear',4],mango:[29,27,'#a0a35e','oval',5],
  sunpeach:[28,34,'#b3a95f','stone',8],quince:[23,35,'#81976a','pear',6],
  apricot:[28,28,'#96a277','stone',6],cloudpear:[31,30,'#a6bea1','pear',6],
  frostpear:[29,37,'#89a8ac','pear',7],sugarplum:[28,42,'#456c60','stone',8],midnightplum:[22,42,'#585b83','oval',9],worldapple:[37,42,'#6e985d','apple',10]
};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const mix=(a,b,t)=>{
  const result=[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t));
  return '#'+result.map(n=>n.toString(16).padStart(2,'0')).join('');
};

export function cropArt(ctx,{id,crop,weight,genes,mutations,progress=1,t=0},spec,traits,{oval,path,poly,glow}){
  const special=mutations.map(key=>traits[key]).filter(Boolean);
  const coat=mix(spec.color,genes.color>=50?'#ffd884':'#ac92d5',Math.abs(genes.color-50)/85);
  const color=special.length?mix(coat,special[0].color,.62):coat;
  const size=weight?clamp(Math.sqrt(weight/spec.weight),.66,3.12):.84+genes.size/240;
  const sway=Math.sin(t/920+genes.color)*1.27;
  const growth=.34+progress*.66;
  const shade=(c,tone)=>mix(c,tone,.46);
  const light=shade(color,'#fff8ca'), dark=shade(color,'#513c53');
  const fruit=(x,y,w,h,shape='round',r=0)=>{
    if(shape==='cherry'){
      path(ctx,[[x-3,y+1],[x,y-5],[x+4,y+1]],'#54673f',.8);
      oval(ctx,x-3,y+2,w*.68,h*.85,dark);oval(ctx,x+3,y+3,w*.67,h*.87,color);
      oval(ctx,x+2,y+2,1,1,light);return;
    }
    if(shape==='cluster'){
      for(let n=0;n<5;n++)oval(ctx,x+Math.cos(n*2.4)*w*.66,y+Math.sin(n*2.4)*h*.63,w*.55,h*.55,n%2?color:dark);
      oval(ctx,x-1.3,y-1,1,1,light);return;
    }
    if(shape==='pear'){
      oval(ctx,x,y-1,w*.69,h*.72,dark,r);y+=h*.32;
    }
    oval(ctx,x,y,w,h,dark,r);
    oval(ctx,x-.5,y-.45,w*.91,h*.85,color,r);
    oval(ctx,x-w*.28,y-h*.35,w*.26,h*.23,light,r);
    if(shape==='crown')poly(ctx,[[x-2,y-h],[x-2.2,y-h-2.5],[x,y-h-1.5],[x+1.7,y-h-3],[x+2,y-h]],dark);
    if(shape==='stone')path(ctx,[[x+1,y-h*.8],[x+1.7,y],[x+.8,y+h*.7]],dark,.62);
    if(shape==='apple'||shape==='citrus')path(ctx,[[x,y-h*.7],[x+.9,y-h-1.3]],'#536841',.85);
  };
  const foliage=(x,y,a,len,form,green)=>{
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    const end=shade(green,'#dce595');
    if(form==='fern'){
      path(ctx,[[0,0],[len*.55,-2],[len,0]],green,1.5);
      for(let i=1;i<6;i++){
        const px=len*i/6,w=len*(1-i/7)*.3;
        oval(ctx,px,-w*1.15,w,1.7,end,-.45);oval(ctx,px,w*.78,w,1.6,green,.5);
      }
    }else{
      const w=len*(form==='blade'?.09:form==='spoon'?.2:.23);
      const points=form==='ruffle'?[[0,0],[len*.19,-w*.7],[len*.44,-w*.77],[len*.55,-w],[len*.76,-w*.65],[len,0],
        [len*.75,w*.84],[len*.51,w*.7],[len*.38,w],[len*.14,w*.45]]:[[0,0],[len*.32,-w*.8],[len*.69,-w],[len,0],[len*.67,w],[len*.3,w*.6]];
      poly(ctx,points,green);path(ctx,[[1,0],[len*.72,0]],end,.67);
    }
    ctx.restore();
  };
  const leaves=leafNames[crop];
  ctx.save();ctx.scale(size*growth,size*growth);
  if(special.length)glow(ctx,0,-17,35,special[0].color+'44');
  if(mutations.includes('eclipse')){
    oval(ctx,0,-23,23,16,'#d7a6fa63',-.38);
    oval(ctx,2,-24,21,14,'#58476aa6',-.38);
  }
  if(mutations.includes('cosmos')){
    for(let i=0;i<4;i++){
      const a=t/1600+i*Math.PI/2;
      oval(ctx,Math.cos(a)*25,-21+Math.sin(a)*13,2.25,1.84,'#e0bcff');
    }
  }
  const greens=['#497851','#6b994f','#86a955','#9bb76b'];
  if(spec.family==='tree'){
    const [w,h,green,shape,number]=treeStyles[crop];
    path(ctx,[[0,4],[1,-h*.36],[sway,-h*.83]],'#685342',5);
    for(let i=0;i<4;i++)path(ctx,[[0,-h*.36],[(i-1.5)*w*.29+sway,-h*.76]],'#8f6e4d',1.85);
    if(crop==='sugarplum')for(let i=0;i<4;i++){
      const y=-h*.94+i*7, width=4+i*4;
      poly(ctx,[[sway,y-8],[sway+width,y+9],[sway,y+11],[sway-width,y+7]],i%2?'#628b72':'#486f62','#375e53');
      path(ctx,[[sway-width*.64,y+4],[sway,y+6],[sway+width*.67,y+3]],'#d7e6ca',1.2);
    }
    else for(let i=0;i<11;i++){
      const angle=i*2.4,d=.47+i%3*.22;
      const x=Math.cos(angle)*w*.57*d+sway,y=-h*.67+Math.sin(angle)*h*.37*d;
      oval(ctx,x,y,w*(.27+Number(i%3===0)*.06),h*(.24+i%3*.045),i%4===0?shade(green,'#c8d49c'):i%3?green:shade(green,'#275944'),angle*.05);
      path(ctx,[[x-2,y+1],[x+3,y-2]],'#e2e7a349',.85);
    }
    if(crop==='frostpear')for(let i=0;i<9;i++)
      oval(ctx,Math.cos(i*2.4)*w*.44+sway,-h*.77+Math.sin(i*2.4)*h*.35,2.1,1.0,'#e1f0df',i*.52);
    if(progress>.53)for(let i=0;i<number;i++){
      const x=Math.cos(i*2.4)*w*(.23+.13*(i%3))+sway,y=-h*.59+Math.sin(i*2.4)*h*.28;
      fruit(x,y,Math.min(6.3,2.8+Math.sqrt(spec.weight)/19),shape==='oval'?4.7:3.45,shape,i*.48);
      if(crop==='cherry'&&(i%2===0))for(let j=0;j<5;j++)
        oval(ctx,x+Math.cos(j*1.26)*2.2,y-7+Math.sin(j*1.26)*2.2,.95,1.05,'#f6c5ce');
      if(crop==='midnightplum'||crop==='worldapple'){
        const twinkle=1.1+.5*Math.sin(t/440+i);
        path(ctx,[[x-twinkle,y],[x+twinkle,y]],'#ffe8a5',.7);
        path(ctx,[[x,y-twinkle],[x,y+twinkle]],'#ffedce',.7);
      }
    }
  }else if(spec.family==='bloom'){
    const lavender=crop==='lavender', iris=crop==='iris', bell=crop==='moonbloom';
    const stem=lavender?36:crop==='comet'?43:iris?34:crop==='marigold'?23:34;
    const heads=lavender?3:bell?2:1;
    for(let j=0;j<heads;j++){
      const x=(j-(heads-1)/2)*9+sway,y=-stem+j%2*7;
      path(ctx,[[0,4],[x*.48,y*.53],[x,y]],greens[0],2);
      foliage(x*.43,y*.44,j%2?3.68:-.6,14,'blade',greens[2]);
      if(progress<.44)continue;
      if(lavender){
        for(let n=0;n<7;n++)oval(ctx,x+(n%2?1.4:-1.4),y+n*1.7,2.5-(n<2?.55:0),1.45,n%3?color:light,.4);
      }else if(bell){
        poly(ctx,[[x,y-5],[x-5,y],[x-7,y+5],[x,y+7],[x+6,y+5],[x+4,y]],color,dark);
        oval(ctx,x,y+6,4.5,1.8,light);
      }else{
        const count=iris?6:crop==='comet'?7:crop==='marigold'?17:13;
        const radius=iris?8:crop==='marigold'?7:11;
        for(let i=0;i<count;i++){
          const a=i*Math.PI*2/count;
          oval(ctx,x+Math.cos(a)*radius*.72,y+Math.sin(a)*radius*.62,iris?6.9:radius*.58,iris?2.6:radius*.24,crop==='peppermint'?(i%2?'#ffece0':color):i%4?color:light,a);
        }
        oval(ctx,x,y,radius*.42,radius*.37,crop==='sunflower'?'#754e35':dark);
        for(let i=0;i<7;i++)oval(ctx,x+Math.cos(i*2.4)*3,y+Math.sin(i*2.4)*2.5,.65,.65,light);
      }
    }
  }else{
    const [num,length,form]=leaves;
    const trellis=['peas','tomato','dragonfruit','lantern','jadegourd'].includes(crop);
    if(trellis){
      path(ctx,[[-12,4],[-7,-28],[9,-28],[13,4]],'#a38464',2.2);
      path(ctx,[[-10,-16],[11,-16]],'#b59971',1.3);
    }
    for(let i=0;i<num;i++){
      const a=-Math.PI+(i+.5)*Math.PI/num;
      foliage(trellis?(i%2?4:-4):0,trellis?-6-(i%3)*6:-2,a,length*(.64+i%3*.16),form,greens[i%greens.length]);
    }
    if(progress>.46){
      if(spec.family==='root'){
        if(crop==='carrot'||crop==='goldenCarrot'){
          poly(ctx,[[-8,1],[0,-4],[9,0],[6,8],[0,17],[-5,10]],color,dark);
          for(let i=0;i<3;i++)path(ctx,[[-5+i,3+3*i],[-1+i,4+3*i]],dark,.7);
          path(ctx,[[2,0],[4,3],[2,7]],light,1.3);
        }else if(crop==='starfruit'){
          const star=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return [Math.cos(a)*(i%2?4:12),4+Math.sin(a)*(i%2?4:10)];});
          poly(ctx,star,color,dark);oval(ctx,0,4,3,3,light);
        }else{
          const w=crop==='onion'?9:crop==='turnip'?11:8;
          fruit(0,5,w,crop==='beet'?8:6,crop==='onion'?'stone':'round');
          path(ctx,[[0,10],[-2,14],[0,16]],dark,.9);
        }
      }else if(spec.family==='berry'||crop==='tomato'){
        const n=crop==='blueberry'?8:crop==='strawberry'?3:5;
        for(let i=0;i<n;i++){
          const x=Math.cos(i*2.4)*14,y=(crop==='tomato'?-8:0)+Math.sin(i*2.4)*5;
          fruit(x,y,crop==='strawberry'?4:3.4,crop==='strawberry'?5.4:3.4,crop==='blackberry'?'cluster':'round',x*.05);
          if(crop==='strawberry')for(let j=0;j<5;j++)oval(ctx,x+Math.cos(j*2.4)*2,y+Math.sin(j*2.4)*2.8,.43,.55,'#fce1a0');
          if(crop==='rainbow')oval(ctx,x+.6,y+.6,1.2,1.1,['#ffdb9f','#bde8bb','#d4bff4'][i%3]);
        }
      }else if(crop==='peas'){
        for(let i=0;i<3;i++){
          const x=-7+i*7,y=-12+i%2*6;
          oval(ctx,x,y,2.6,7,color,-.5);
          for(let j=0;j<3;j++)oval(ctx,x+(j-1)*1.4,y+(j-1)*2.8,1.8,1.65,light);
        }
      }else{
        const long=['squash','jadegourd','dragonfruit'].includes(crop);
        const width=long?10:crop==='lantern'?11:15;
        for(let i=-2;i<=2;i++){
          const x=i*width*.23;
          oval(ctx,x,1,width*.5,long?10:8.4,i%2?dark:color,long?.45:0);
        }
        oval(ctx,-2,-2,width*.52,long?7.3:5.6,color,long?.45:0);
        oval(ctx,-width*.26,-3,width*.23,2.2,light,-.4);
        path(ctx,[[2,-6],[4,-12],[9,-13]],greens[0],2);
        if(crop==='dragonfruit')for(let i=0;i<7;i++)
          poly(ctx,[[i*2.3-8,4],[i*2.3-10,8],[i*2.3-7,7]],greens[2]);
        if(crop==='kingpumpkin'){
          poly(ctx,[[-7,-4],[-8,-10],[-3,-7],[0,-13],[4,-7],[8,-10],[7,-4]],'#e8bf62','#9c6b46');
          oval(ctx,0,-8,1.55,1.1,'#f6e4a1');
        }
        if(crop==='dragonmelon')for(let i=0;i<4;i++)path(ctx,[[i*5-10,-3],[i*4-7,1],[i*5-10,5]],light,.75);
      }
    }
  }
  if(mutations.includes('biolume'))glow(ctx,0,-8,26,'#9fffc76b');
  if(mutations.includes('snowbound'))for(let i=0;i<11;i++){
    const x=(i*17)%29-14,y=(i*13)%24-19;
    oval(ctx,x,y,1.4+i%3*.32,1.1,'#f8fff7de',-.3);
  }
  if(mutations.includes('candyglaze'))for(let i=0;i<4;i++){
    const x=-11+i*6,y=-13+i%2*4;
    path(ctx,[[x-3,y+3],[x,y],[x+4,y-2]],i%2?'#fff1e3d9':'#d95e79d9',1.55);
  }
  if(mutations.includes('santagift')){
    glow(ctx,0,-11,36,'#ffd0806e');
    path(ctx,[[-15,-14],[-5,-18],[6,-14],[15,-19]],'#ffe38f',1.4);
    for(let i=0;i<5;i++){
      const x=-15+i*7.5,y=-15+(i%2?4:0);
      poly(ctx,[[x-1.7,y-2.3],[x+1.7,y-2.3],[x+3,y+1.4],[x-3,y+1.4]],'#f9d473','#aa723a');
    }
  }
  if(special.length){
    for(let i=0;i<Math.min(12,special.length*3+2);i++){
      const a=i*2.4+(t||0)/1400, rx=13+i%4*3, x=Math.cos(a)*rx,y=-12+Math.sin(a)*rx*.63;
      const c=special[i%special.length].color,r=1.2+i%3*.55;
      path(ctx,[[x-r,y],[x+r,y]],c,.9);path(ctx,[[x,y-r],[x,y+r]],c,.9);
    }
  }
  ctx.restore();
}
