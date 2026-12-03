const TILE=192;
export const CROP_SPRITES=Object.create(null);
export const PET_SPRITES=Object.create(null);
const sheets=[];
const variants=new Map();

function atlas(catalog,name,cols,rows,ids,bottoms){
  const sheet={url:new URL('./img/garden-'+name+'.webp?v=4.6.0',import.meta.url).href,cols,rows};
  sheets.push(sheet);
  ids.split(' ').forEach((id,i)=>catalog[id]={
    sheet,x:i%cols,y:Math.floor(i/cols),bottom:bottoms[i]
  });
}

atlas(CROP_SPRITES,'crops-field',4,4,
  'radish carrot strawberry beet sunflower squash peas blueberry marigold pumpkin cherry mulberry peach onion tomato orange',
  [0.932,0.932,0.932,0.932,0.932,0.885,0.932,0.891,0.932,0.833,0.917,0.911,0.932,0.932,0.932,0.932]);
atlas(CROP_SPRITES,'crops-orchard',4,4,
  'plum moonbloom blackberry turnip frostberry pomegranate lavender lantern mango fig dragonfruit sunpeach iris quince apricot starfruit',
  [0.932,0.932,0.932,0.932,0.927,0.927,0.932,0.927,0.901,0.901,0.932,0.911,0.932,0.927,0.932,0.932]);
atlas(CROP_SPRITES,'crops-wonders',4,4,
  'gooseberry jadegourd cloudpear goldenCarrot comet dragonmelon rainbow midnightplum worldapple kingpumpkin peppermint cranberry frostpear sugarplum',
  [0.917,0.932,0.911,0.932,0.932,0.932,0.911,0.927,0.911,0.932,0.917,0.885,0.922,0.932]);
atlas(PET_SPRITES,'pets-meadow',4,4,
  'bee rabbit snail duck frog mouse sparrow ladybug otter turtle axolotl kingfisher moth fox hedgehog bat',
  [0.896,0.932,0.766,0.932,0.844,0.891,0.88,0.844,0.807,0.76,0.828,0.932,0.896,0.932,0.849,0.776]);
atlas(PET_SPRITES,'pets-rare',4,4,
  'owl boar deer raccoon flamingo snowcat firefly koi griffin phoenix dragon unicorn moonhare coconutcrab gingerhare snowturtle',
  [0.932,0.875,0.932,0.88,0.932,0.932,0.88,0.932,0.932,0.917,0.932,0.932,0.932,0.854,0.932,0.875]);
atlas(PET_SPRITES,'pets-winter',2,1,
  'hollyfawn northfox',
  [0.932,0.927]);

export function preloadSprites(){
  for(const sheet of sheets){
    if(sheet.image)continue;
    sheet.image=new Image();
    sheet.image.src=sheet.url;
  }
}

const coatHues=[0,12,-12,26,18,-22];
export function petTint(pet,shiny){
  if(shiny){
    const hue=[30,76,155,198,-48][(pet.species.charCodeAt(0)+pet.species.length)%5];
    return 'hue-rotate('+hue+'deg) saturate(1.42) brightness(1.18)';
  }
  if(!pet.coat)return 'none';
  return 'hue-rotate('+coatHues[pet.coat]+'deg) saturate('+(pet.coat===2?.77:1.12)+')';
}

export function cropTint(genes,mutations){
  const geneTint=Math.round(((genes?.color??50)-50)/12)*3;
  if(mutations.includes('snowbound')||mutations.includes('ice'))
    return 'hue-rotate(19deg) saturate(.7) brightness(1.16)';
  if(mutations.includes('candyglaze')||mutations.includes('mosaic'))
    return 'hue-rotate(-23deg) saturate(1.36) brightness(1.07)';
  if(mutations.includes('santagift')||mutations.includes('gold')||mutations.includes('ember'))
    return 'sepia(.25) saturate(1.48) brightness(1.1)';
  if(mutations.includes('eclipse')||mutations.includes('cosmos'))
    return 'hue-rotate(34deg) saturate(1.4) brightness(.91)';
  return geneTint?'hue-rotate('+geneTint+'deg)':'none';
}

export function spriteStyle({sheet,x,y},tint='none'){
  const size=sheet.cols*100+'% '+sheet.rows*100+'%';
  const position=x/Math.max(1,sheet.cols-1)*100+'% '+y/Math.max(1,sheet.rows-1)*100+'%';
  return 'background-image:url('+sheet.url+');background-size:'+size+';background-position:'+position+';filter:'+tint;
}

function variant(sprite,tint,mark){
  const {sheet,x,y}=sprite;
  const key=sheet.url+':'+x+':'+y+':'+tint+':'+mark;
  if(variants.has(key))return variants.get(key);
  const tile=document.createElement('canvas');
  tile.width=tile.height=TILE;
  const ctx=tile.getContext('2d');
  ctx.filter=tint;
  ctx.drawImage(sheet.image,x*TILE,y*TILE,TILE,TILE,0,0,TILE,TILE);
  if(mark){
    ctx.filter='none';
    ctx.globalCompositeOperation='source-atop';
    ctx.fillStyle=mark===2?'#352c4166':'#fff9d85c';
    const count=mark===1?1:mark===2?6:3;
    for(let i=0;i<count;i++){
      ctx.beginPath();
      ctx.ellipse(87+i*8,116+(i%2)*7,mark===1?14:mark===2?2.4:5,mark===1?10:mark===2?2:5,.3,0,Math.PI*2);
      ctx.fill();
    }
  }
  if(variants.size>=90)variants.delete(variants.keys().next().value);
  variants.set(key,tile);
  return tile;
}

export function spriteLoaded(sprite){
  const image=sprite?.sheet.image;
  return !!(image?.complete&&image.naturalWidth);
}

export function drawSprite(ctx,sprite,size,tint='none',mark=0){
  const {sheet,x,y,bottom}=sprite;
  if(tint!=='none'||mark){
    ctx.drawImage(variant(sprite,tint,mark),-size/2,-size*bottom,size,size);
  }else{
    ctx.drawImage(sheet.image,x*TILE,y*TILE,TILE,TILE,-size/2,-size*bottom,size,size);
  }
}

export function drawRootedSprite(ctx,sprite,size,tint,bend){
  const tile=variant(sprite,tint,0), rows=8, band=TILE/rows;
  const height=size/rows, top=-size*sprite.bottom;
  let sway=bend(sprite.bottom)*size;
  for(let row=0;row<rows;row++){
    const next=bend(sprite.bottom-(row+1)/rows)*size;
    const overlap=row===rows-1?0:1;
    ctx.save();
    ctx.transform(1,0,(next-sway)/height,1,sway,top+row*height);
    ctx.drawImage(tile,0,row*band,TILE,band+overlap,-size/2,0,size,height+overlap*size/TILE);
    ctx.restore();
    sway=next;
  }
}

const petTextures=new WeakMap();
const grid=10, stride=grid+1;
const padding=10;
function texture(sprite,tint,mark,resolution){
  const tile=variant(sprite,tint,mark);
  let sizes=petTextures.get(tile);
  if(!sizes)petTextures.set(tile,sizes=new Map());
  if(sizes.has(resolution))return sizes.get(resolution);
  const canvas=document.createElement('canvas'), span=resolution+2*padding;
  canvas.width=canvas.height=span;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(tile,padding,padding,resolution,resolution);
  const source=ctx.getImageData(0,0,span,span).data;
  const prepared={source,span,resolution};
  sizes.set(resolution,prepared);
  return prepared;
}

function createDeformation(tex){
  const {span,resolution}=tex;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=span;
  const ctx=canvas.getContext('2d');
  const coords=Float32Array.from({length:stride},(_,i)=>(i*(span-1)/grid-padding)/resolution);
  const segments=Array.from({length:span},(_,p)=>{
    const step=p/(span-1)*grid, index=Math.min(grid-1,Math.floor(step));
    return {index,weight:step-index};
  });
  return {tex,canvas,ctx,coords,segments,image:ctx.createImageData(span,span),time:-Infinity,
    gridX:new Float32Array(stride**2),gridY:new Float32Array(stride**2)};
}

// Inverse deformation keeps the painted parts attached, including semi-transparent
// wing and fur edges. A small mesh defines motion while the image fills each cell.
function deform(frame,rig,pose){
  const {tex:{source,span,resolution},coords,segments,image,gridX,gridY}=frame;
  for(let y=0;y<stride;y++)for(let x=0;x<stride;x++){
    let dx=0,dy=0;
    for(const p of rig.parts){
      const px=(coords[x]-p.x)/p.rx,py=(coords[y]-p.y)/p.ry;
      const coverage=Math.max(0,1-px*px-py*py);
      const weight=coverage*coverage*pose.channels[p.channel];
      dx+=weight*p.dx;
      dy+=p.dy*(p.channel.startsWith('step')?-Math.max(0,weight):weight);
    }
    gridX[y*stride+x]=dx*resolution;
    gridY[y*stride+x]=dy*resolution;
  }
  const dst=image.data;
  for(let y=0;y<span;y++){
    const v=segments[y], row=v.index*stride;
    for(let x=0;x<span;x++){
      const u=segments[x], index=row+u.index, next=index+stride;
      const dxTop=gridX[index]+(gridX[index+1]-gridX[index])*u.weight;
      const dxBottom=gridX[next]+(gridX[next+1]-gridX[next])*u.weight;
      const dyTop=gridY[index]+(gridY[index+1]-gridY[index])*u.weight;
      const dyBottom=gridY[next]+(gridY[next+1]-gridY[next])*u.weight;
      const sx=x-dxTop-(dxBottom-dxTop)*v.weight, sy=y-dyTop-(dyBottom-dyTop)*v.weight;
      const offset=(y*span+x)*4;
      if(sx<0||sy<0||sx>=span-1||sy>=span-1){dst[offset+3]=0;continue;}
      const left=Math.floor(sx),top=Math.floor(sy),uBlend=sx-left,vBlend=sy-top;
      const a=(top*span+left)*4,b=a+4,c=a+span*4,d=c+4;
      const wa=(1-uBlend)*(1-vBlend)*source[a+3],wb=uBlend*(1-vBlend)*source[b+3];
      const wc=(1-uBlend)*vBlend*source[c+3],wd=uBlend*vBlend*source[d+3];
      const opacity=wa+wb+wc+wd;
      dst[offset+3]=opacity;
      if(!opacity)continue;
      for(let channel=0;channel<3;channel++){
        dst[offset+channel]=(source[a+channel]*wa+source[b+channel]*wb+
          source[c+channel]*wc+source[d+channel]*wd)/opacity;
      }
    }
  }
  frame.ctx.putImageData(image,0,0);
}

export function drawPetSprite(ctx,sprite,size,tint,mark,rig,pose,motion,time,resolution){
  if(!time){drawSprite(ctx,sprite,size,tint,mark);return;}
  const tex=texture(sprite,tint,mark,resolution);
  if(motion.deformation?.tex!==tex)motion.deformation=createDeformation(tex);
  const frame=motion.deformation;
  if(time-frame.time>=38){
    deform(frame,rig,pose);
    frame.time=time;
  }
  const ratio=size/resolution, margin=ratio*padding, edge=tex.span*ratio;
  ctx.drawImage(frame.canvas,-size/2-margin,-size*sprite.bottom-margin,edge,edge);
}
