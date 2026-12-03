import {DUNGEONS, ELEMENTS} from './content.mjs';

const names = ['briarsteps','mirrorpool','copperwork','tallowcrypt','saffronkiln','weatherpost',
  'rootvault','rimesluice','amberfault','stormbarrow','slagchapel','nightweir'];
export const sceneFor = id => names.includes(id) ? new URL('./scenes/'+id+'.webp',import.meta.url).href : '';
export const bossFor = id => names.includes(id) ? new URL('./bosses/'+id+'.webp',import.meta.url).href : '';
export const hallScene = id => names.includes(id)
  ? '--landscape:url('+sceneFor(id)+');--landscape-tone:'+ELEMENTS[DUNGEONS.find(d=>d.id===id).element].color
  : '';
export const townPositions = {
  hall:[67,52],sanctuary:[53,61],fusion:[83,31],smith:[80,62],essence:[48,27],
  reserve:[38,53],arena:[71,24],library:[58,36],club:[29,39],shop:[58,78]
};
const symbols={entry:'⌂',fight:'✦',elite:'⟡',rare:'✧',treasure:'◆',shrine:'✚',merchant:'▣',event:'◈',secret:'◇',boss:'♛'};
export function routeMap(rooms){
  const layers=Math.max(...rooms.map(room=>room.depth))+1;
  const points=new Map();
  for(let i=0;i<layers;i++){
    const list=rooms.filter(room=>room.depth===i);
    for(const [j,room] of list.entries())points.set(room.id, {
      x:6+i/(layers-1)*88,y:list.length===1?50:20+j/(list.length-1)*60,room
    });
  }
  return {points,symbols};
}
export function drawRoute(panel,rooms,current,visited){
  const canvas=panel.querySelector('canvas'); if(!canvas)return;
  const {clientWidth:width,clientHeight:height}=canvas;
  const density=Math.min(2,window.devicePixelRatio||1);
  canvas.width=width*density;canvas.height=height*density;
  const ctx=canvas.getContext('2d');
  ctx.scale(density,density);
  const {points}=routeMap(rooms);
  const px=p=>p.x/100*width, py=p=>p.y/100*height;
  for(const {x,y,room} of points.values())for(const id of room.next) {
    const dest=points.get(id), start={x,y};
    const path=visited.includes(id)&&visited.includes(room.id);
    const active=room.id===current;
    const mid=(px(start)+px(dest))/2;
    ctx.beginPath();ctx.moveTo(px(start),py(start));
    ctx.bezierCurveTo(mid,py(start),mid,py(dest),px(dest),py(dest));
    ctx.lineWidth=active||path?2.5:1;
    ctx.strokeStyle=path?'#ffc481':active?'#ead8f5dd':'#bda2c88a';
    ctx.setLineDash(active?[4,3]:[]);ctx.stroke();
  }
}
