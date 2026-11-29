export function detailedPet(ctx,x,y,kind,coat,species,mark,t,{oval,path,poly}){
  const stroke='#574e46', mouth='#5c5143';
  const eye=(ex,ey)=>{
    oval(ctx,ex,ey,1.65,1.8,'#fcf0cb');
    oval(ctx,ex+.28,ey+.05,1.07,1.28,'#334137');
    oval(ctx,ex+.53,ey-.35,.34,.36,'#fffdf0');
  };
  const stride=Math.sin(t/180);
  if(kind==='turtle'){
    for(const [dx,dy,k] of [[-7,-.8,-1],[6,-.8,1],[-7,2.4,1],[5,2.4,-1]]){
      const px=x+dx+stride*k;
      oval(ctx,px,y+dy+2.2,3.4,2.0,stroke,-k*.32);
      oval(ctx,px+.12,y+dy+1.85,2.65,1.4,'#879e70',-k*.32);
      path(ctx,[[px+1.3,y+dy+2.45],[px+2.05,y+dy+2.35]],'#dfd49c',.55);
    }
    poly(ctx,[[x-8,y+1],[x-14,y+2],[x-9,y-2]],'#83945c',stroke);
    oval(ctx,x+8,y,5.8,3.7,'#727c54');
    oval(ctx,x+10.5,y-.8,4.8,3.4,'#a4b978');
    path(ctx,[[x+11,y+.9],[x+14,y+.65]],mouth,.66);
    oval(ctx,x-1,y-1.2,10,6.1,stroke);
    oval(ctx,x-1,y-2.05,9.4,5.4,species.color);
    const cells=[[-7,-2],[-3,-4],[2,-4],[6,-2],[-4,.8],[1,.7]];
    for(const [dx,dy] of cells){
      const points=Array.from({length:6},(_,i)=>[x+dx+Math.cos(i*Math.PI/3)*2.75,y+dy+Math.sin(i*Math.PI/3)*2.3]);
      poly(ctx,points,mark&&dx%2===0?coat:'#748b58','#566548');
    }
    path(ctx,[[x-9,y],[x-4,y+2],[x+4,y+2],[x+8,y]],'#c5c888',.8);
    eye(x+12,y-1.8);
    oval(ctx,x+14.1,y-.6,.35,.35,mouth);return;
  }
  if(kind==='shell'){
    oval(ctx,x-.3,y+3.15,10.4,2.9,'#788454');
    oval(ctx,x+.5,y+2.65,10,2.15,'#a9bd77');
    oval(ctx,x-4,y-2.45,6.2,6.2,stroke);
    oval(ctx,x-4,y-2.85,5.5,5.3,coat);
    const spiral=Array.from({length:16},(_,i)=>{
      const a=i*.51,r=4-i*.23;
      return [x-4+Math.cos(a)*r,y-3+Math.sin(a)*r];
    });
    path(ctx,spiral,'#795c48',.98);
    path(ctx,[[x+6,y+2],[x+7,y-4],[x+10,y-8]],'#8b9c65',1.25);
    path(ctx,[[x+7,y+2],[x+10,y-3],[x+13,y-6]],'#8b9c65',1.05);
    eye(x+10,y-8);eye(x+13,y-6);return;
  }
  if(kind==='crab'){
    for(let i=0;i<6;i++){
      const sign=i<3?-1:1,k=i%3;
      path(ctx,[[x+4*sign,y+2],[x+(7+k)*sign,y+3],[x+(10+k)*sign,y+6]],'#8c5648',1.8);
    }
    oval(ctx,x,y-1,8,5.5,'#966752');oval(ctx,x-.2,y-2,7.35,4.7,species.color);
    oval(ctx,x-2,y-3,3.3,1.2,coat,-.3);
    oval(ctx,x-8,y-1.9,3.75,2.55,'#cf876e',-.6);oval(ctx,x+9,y-2.4,3.9,2.6,'#cf876e',.6);
    path(ctx,[[x+8,y-3],[x+10,y-6],[x+11,y-3]],'#eeb096',1.6);
    path(ctx,[[x-8,y-3],[x-10,y-6],[x-11,y-3]],'#eeb096',1.6);
    eye(x-2.6,y-4);eye(x+3,y-4);return;
  }
  if(kind==='axolotl'){
    for(let i=0;i<3;i++){
      const dx=6+i*1.6;
      path(ctx,[[x+4,y-1],[x+dx,y-4-i*1.3]],'#aa668e',1.4);
      path(ctx,[[x-4,y-1],[x-dx,y-4-i*1.3]],'#aa668e',1.4);
      oval(ctx,x+dx,y-4-i*1.3,1.2,1.2,'#ecb3d2');oval(ctx,x-dx,y-4-i*1.3,1.2,1.2,'#ecb3d2');
    }
    oval(ctx,x-7,y+3,6.2,2.3,'#d58db1',-.23);
    oval(ctx,x,y+.8,7.2,4.5,species.color);oval(ctx,x,y+2.1,5.3,2.25,'#f7d1d6');
    if(mark)oval(ctx,x-3,y+1.6,1.5,.75,coat);
    eye(x-2.5,y-1);eye(x+2.8,y-1);
    path(ctx,[[x-1.4,y+1.35],[x+.3,y+2],[x+1.6,y+1.35]],mouth,.72);
  }
}
