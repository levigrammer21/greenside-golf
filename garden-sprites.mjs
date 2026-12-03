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

function load(sheet){
  if(!sheet.promise){
    sheet.image=new Image();
    sheet.promise=new Promise(resolve=>{
      sheet.image.onload=()=>resolve(true);
      sheet.image.onerror=()=>resolve(false);
    });
    sheet.image.src=sheet.url;
  }
  return sheet.promise;
}

export function preloadSprites(){
  for(const sheet of sheets)load(sheet);
}

export function whenSpriteReady(sprite,callback){
  if(sprite&&!spriteLoaded(sprite))load(sprite.sheet).then(ok=>{if(ok)callback();});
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
