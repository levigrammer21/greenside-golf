import {COASTAL_COURSES} from './coastal.mjs?v=1.2.0';

export const WIDTH = 1620, HEIGHT = 1430;
export const TYPES = {
  fair: 'Fairway', green: 'Green', light: 'Light rough', rough: 'Heavy rough', sand: 'Bunker',
  water: 'Water', dirt: 'Dirt', path: 'Cart path', flower: 'Wildflowers', forest: 'Woodland',
  tee: 'Tee box', ob: 'Out of bounds'
};
export const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
export const lerp = (a,b,t) => a+(b-a)*t;
export const mix = (a,b,t) => [lerp(a[0],b[0],t), lerp(a[1],b[1],t)];
export const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
export function hash(value) {
  let h = 2166136261;
  for (const c of String(value)) h = Math.imul(h ^ c.charCodeAt(0),16777619);
  return h >>> 0;
}
export function rng(seed) {
  let x = seed >>> 0;
  return () => { x += 0x6D2B79F5; let t = Math.imul(x ^ x >>> 15, x | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function segmentDistance(x,y,a,b) {
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
  return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);
}
export const STYLES = {
  magnolia:{label:'Woodland parkland',base:'#466c38',light:'#5d8648',fair:'#81ac56',green:'#a6c471',dark:'#284c34',water:'#377b81',accent:'#edb0ba',wind:0.8,slope:1.25},
  pebble:{label:'Pacific coast',base:'#777e47',light:'#8c9956',fair:'#a4b968',green:'#bfcc83',dark:'#485735',water:'#377e93',accent:'#f1d3a3',wind:1.55,slope:1.05},
  arctic:{label:'Arctic links',base:'#72785e',light:'#889265',fair:'#a0ad75',green:'#bbc78b',dark:'#4b5c53',water:'#35637b',accent:'#b99eb8',wind:1.82,slope:1.08},
  andrew:{label:'Scottish links',base:'#827d4c',light:'#939250',fair:'#a5aa60',green:'#c2c477',dark:'#575c37',water:'#558583',accent:'#deb67b',wind:1.65,slope:1.15},
  lakeside:{label:'Lakeside parkland',base:'#58783e',light:'#71904a',fair:'#8fa459',green:'#b1c480',dark:'#2b523d',water:'#387d83',accent:'#e8be8a',wind:1,slope:.95},
  sawgrass:{label:'Wetland stadium',base:'#466d41',light:'#638849',fair:'#8bb15a',green:'#acc97a',dark:'#254c3d',water:'#366f73',accent:'#c1cf8f',wind:1,slope:0.65}
};
// Each entry sets the routing, scale and hazard composition of an individual hole.
// Name | par, length, dogleg offset, fairway half-width, green radius, hazard recipe.
const magnolia = [
 ['Azalea Gate',4,394,-31,26,18,'b'],['Longleaf Turn',5,509,53,30,20,'sb'],['Dogwood Rise',4,324,-41,24,17,'b'],
 ['Redbud Ridge',3,172,0,26,18,'bf'],['Hawthorn Bend',4,429,62,24,19,'bs'],['Camellia Bowl',3,184,0,23,19,'s'],
 ['Pine Needle',4,404,-38,22,17,'bs'],['Yellow Jasmine',5,507,-28,28,22,'s'],['Juniper Knoll',4,413,28,27,17,'f'],
 ['High Canopy',4,440,-56,25,20,'bs'],['Whitewater Bend',4,446,38,24,18,'wb'],['Creek Crossing',3,146,0,21,15,'cb'],
 ['Azalea Alley',5,498,-65,24,20,'wbs'],['Chinese Fir',4,410,-20,25,20,'s'],['Firethorn Reach',5,511,39,28,18,'gb'],
 ['Reflecting Pool',3,159,0,26,17,'wb'],['Nandina Rise',4,419,44,22,18,'bf'],['Holly Home',4,423,-51,24,19,'bs']
];
const pebble = [
 ['Salt House',4,355,24,27,18,'b'],['Dune Crossing',5,497,-36,26,18,'sb'],['Sea Oats',4,372,51,24,18,'f'],
 ['Windward Shelf',4,313,-35,22,16,'wb'],['Lookout',3,178,0,22,15,'s'],['Cliff Stair',5,513,52,27,18,'wb'],
 ['Gull Point',3,112,0,20,15,'cbs'],['Cove Carry',4,408,-39,25,16,'cb'],['Breakers Edge',4,446,31,23,16,'wb'],
 ['Otter Cove',4,436,-33,24,17,'ws'],['Cypress Hollow',4,354,31,24,18,'s'],['Sea Wall',3,181,0,22,17,'bf'],
 ['Inland Rise',4,392,-31,25,18,'s'],['Sand Ladder',5,510,44,26,19,'bs'],['Headland',4,376,-28,24,18,'wb'],
 ['Cove Road',4,395,44,23,17,'sb'],['Anvil Green',3,182,0,21,16,'bfs'],['Bluff Home',5,507,-49,26,18,'wbs']
];
const andrew = [
 ['Opening Burn',4,354,-24,36,26,'c'],['Whin Ridge',4,413,36,32,23,'pp'],['Cart Ruts',4,390,-25,31,24,'ps'],
 ['Yellow Dune',4,445,42,29,25,'pp'],['Heather Mile',5,511,-54,34,25,'ppb'],['The Basin',4,398,48,33,27,'p'],
 ['Gull Hollow',4,369,-29,32,23,'ps'],['Low Flag',3,166,0,29,23,'p'],['Tailwind',4,315,33,34,23,'ps'],
 ['Saddleback',4,362,-44,32,25,'pp'],['High Blow',3,174,0,25,24,'pfs'],['Long Grass',4,337,36,31,23,'pp'],
 ['Kettle Pits',4,423,-35,30,24,'pps'],['The Far Dunes',5,524,43,34,28,'pp'],['Heather Bank',4,420,-47,31,24,'ps'],
 ['Fence Corner',4,390,38,27,21,'pb'],['The Stone Road',4,444,59,24,20,'pf'],['Bridge Home',4,364,-20,37,27,'c']
];
const sawgrass = [
 ['Palmetto Gate',4,390,37,28,19,'wb'],['Heron Run',5,506,-52,27,19,'sb'],['Blackwater',3,172,0,25,18,'ws'],
 ['Alligator Bend',4,370,-47,23,18,'wb'],['Reed Line',4,421,50,24,18,'s'],['Cypress Cut',4,379,-35,23,20,'cb'],
 ['Marsh Ribbon',4,423,32,24,17,'wb'],['Pond Pocket',3,170,0,24,17,'bf'],['The Long Bank',5,518,-45,28,19,'wbs'],
 ['White Ibis',4,391,25,24,18,'bs'],['Split Lake',5,509,-54,26,20,'wgb'],['Short Cut',4,313,37,22,17,'cb'],
 ['Across the Reeds',3,180,0,22,18,'wb'],['Oak Chicane',4,428,-49,22,19,'s'],['Crowded Shore',4,422,44,24,17,'wb'],
 ['Risk Bank',5,499,-58,27,19,'wgb'],['The Island',3,137,0,24,16,'i'],['Waterline Home',4,438,-45,24,18,'wsb']
];
const point=(x,y)=>[Math.round(x*10)/10,Math.round(y*10)/10];
const ellipse=(type,p,rx,ry=rx,angle=0)=>({type,p,rx,ry,angle});
const stroke=(type,pts,r)=>({type,pts,r});
function ribbon(type,anchors,halfwidth,variation,phase){
  const pts=[],widths=[];
  const smooth=(a,b,c,d,t)=>.5*((2*b)+t*((-a+c)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d))));
  for(let i=0;i<anchors.length-1;i++){
    const a=anchors[Math.max(0,i-1)],b=anchors[i],c=anchors[i+1],d=anchors[Math.min(i+2,anchors.length-1)];
    const steps=Math.max(3,Math.ceil(distance(b,c)/18));
    for(let k=0;k<steps;k++){
      const t=k/steps,f=(i+t)/(anchors.length-1);
      pts.push(point(smooth(a[0],b[0],c[0],d[0],t),smooth(a[1],b[1],c[1],d[1],t)));
      widths.push(halfwidth*(1+variation*(.68*Math.sin(f*9.9+phase)+.32*Math.sin(f*17.4+phase*.44))));
    }
  }
  pts.push(anchors.at(-1));widths.push(halfwidth*.82);
  return {type,pts,widths,r:Math.max(...widths)};
}
const object=(kind,p,s=1,a=0)=>({kind,p,s,a});
const configs=[
 ['magnolia','Magnolia National',magnolia,'Flowering corridors, elevated greens and the three-hole creek stretch.'],
 ['pebble','Pebble Bluff Golf Links',pebble,'Exposed bluffs, small landing targets and shots over coastal coves.'],
 ['andrew','Old Andrew’s Links',andrew,'Broad links fairways, hidden pot bunkers and a winding burn.'],
 ['sawgrass','Sawgrass Swamp',sawgrass,'Narrow wetland approaches and a short shot to the island at 17.']
];
function makeStarter([id,name,rows,description],index) {
  const base=[], routing=[], features=[], objects=[], holes=[];
  const r=rng(hash(id));
  if(id==='pebble') base.push(ribbon('water',[[1602,-60],[1575,188],[1604,399],[1560,596],[1601,821],[1568,1077],[1590,1490]],64,.26,2));
  if(id==='magnolia') base.push(stroke('water',[[0,810],[140,801],[370,810],[529,798],[706,814],[930,798],[1090,805],[1280,787],[1620,804]],8));
  if(id==='andrew') base.push(stroke('water',[[6,40],[130,58],[335,42],[600,62],[850,44],[1080,53],[1390,34],[1620,51]],6));
  if(id==='sawgrass') {
    base.push(stroke('water',[[0,470],[225,461],[463,479],[691,469],[941,460],[1168,475],[1620,468]],12));
    base.push(stroke('water',[[0,1140],[250,1137],[462,1152],[684,1140],[925,1156],[1200,1132],[1620,1145]],10));
  }
  rows.forEach(([title,par,length,bend,width,green,recipe],i)=>{
    const row=Math.floor(i/3), order=i%3, column=row%2?2-order:order;
    const direction=(i%2===0?1:-1)*(index%2===0?1:-1);
    const cx=270+530*column, cy=135+224*row+(id==='andrew'?8:0);
    const dy=(i%4-1.5)*20 + (index-1.5)*8;
    const dx=Math.sqrt(length*length-dy*dy)*direction;
    const tee=point(cx-dx/2,cy-dy/2),cup=point(cx+dx/2,cy+dy/2);
    const aim=point(cx+.045*dx,cy+bend);
    const along=(t,side=0)=>{
      const lin=mix(tee,cup,t);
      return point(lin[0],lin[1]+Math.sin(t*Math.PI)*bend+side);
    };
    const layout=[tee,along(.20),along(.41),along(.61),along(.80),cup];
    const landing=along(.52);
    const shape=(type,t,side,rx,ry,angle=0)=>features.push(ellipse(type,along(t,side),rx,ry,angle));
    routing.push(stroke('path',[[tee[0],tee[1]+15],[tee[0],cy+94],[cup[0],cy+94],[cup[0],cup[1]+16]],2.4));
    routing.push(ribbon('light',layout,width+14,.19,i*2.36));
    routing.push(ribbon('fair',par===3?layout.slice(2):layout.slice(1),width,.28,i*2.36));
    routing.push(ellipse('fair',tee,18,12,0.15*direction));
    let pits=0;
    for(const h of recipe) {
      if(h==='w') shape('water',.56,(i%2?1:-1)*(width+30),par===3?45:78,37,.17*direction);
      if(h==='g') shape('water',.86,(i%2?-1:1)*(width+24),49,29,-.3);
      if(h==='c') shape('water',par===3?.56:.82,0,par===3?15:10,par===3?44:35,.16);
      if(h==='i') shape('water',.93,0,65,46,.13);
      if(h==='b') shape('sand',.88,(i%2?1:-1)*(green+13),18,9,-.28*direction);
      if(h==='s') shape('sand',.55,(i%2?-1:1)*width,23,11,.20*direction);
      if(h==='f') shape('sand',1,(i%2?-1:1)*(green+8),16,8,-.46);
      if(h==='p') { shape('sand',pits?.69:.42,(pits===1?-1:1)*(width-5)*(i%2?1:-1),pits?10:13,pits?9:10); pits++; }
    }
    features.push(ellipse('light',cup,green+4,green+1,-.26*direction));
    features.push(ellipse('green',cup,green,green*.79,-.26*direction));
    features.push(ellipse('tee',tee,11,7,.1*direction));
    const count=id==='magnolia'?37:id==='sawgrass'?29:id==='pebble'?15:4;
    for(let k=0;k<count;k++){
      const t=r(),side=(k%2===0?1:-1)*(width+22+r()*31), tree=along(t,side);
      if(tree[0]<29||tree[0]>1580||tree[1]<27||tree[1]>1400) continue;
      if(recipe.includes('i')&&distance(tree,cup)<84) continue;
      objects.push(object(id==='magnolia'?(k%5===0?'bloom':k%3===0?'pine':'oak'):id==='sawgrass'?(k%3===0?'palm':'oak'):id==='pebble'?'cypress':'bush',tree,.45+r()*.65,r()*6.28));
    }
    if(recipe.includes('c')) objects.push(object('bridge',along(par===3?.56:.82,37),.65,0));
    if(i%3===0) objects.push(object('bench',point(tee[0],tee[1]+14),.75,0));
    holes.push({id:'h'+(i+1),name:title,tee,cup,par,lane:par===3?[]:[aim],landing,route:layout,dist:Math.round(distance(tee,cup)),bounds:[Math.min(tee[0],cup[0])-66,cy-105,Math.max(tee[0],cup[0])+66,cy+104]});
  });
  objects.push(object('clubhouse',[811,1385],1.35,0),object('shelter',[540,697],1,0),object('clubhouse',[1075,26],.85,0));
  return {id,version:'1',category:'starter1',name,description,theme:id,w:WIDTH,h:HEIGHT,seed:hash(id),base:[...base,...routing,...features],paint:[],elev:[],objects,holes,starter:true};
}
const ring=(type,points)=>{
  const outline=[];
  for(let i=0;i<points.length;i++){
    const a=points[(i+points.length-1)%points.length],b=points[i],c=points[(i+1)%points.length],d=points[(i+2)%points.length];
    for(let k=0;k<5;k++){
      const t=k/5;
      outline.push(b.map((v,j)=>.5*(2*v+t*((-a[j]+c[j])+t*(2*a[j]-5*v+4*c[j]-d[j]+t*(-a[j]+3*v-3*c[j]+d[j]))))));
    }
  }
  return {type,outline};
};
const routing = [
  ['Clubhouse Bend',4,36,23,[[879,1300],[784,1276],[658,1250],[534,1186]]],
  ['Tall Pines',5,37,23,[[489,1222],[351,1217],[217,1113],[179,977],[168,833]]],
  ['Fern Gully',3,25,20,[[146,792],[140,746],[171,690],[188,625]]],
  ['Willow Run',4,34,25,[[217,593],[267,504],[389,451],[472,407],[558,365]]],
  ['Lookout',4,31,23,[[599,340],[653,277],[718,237],[812,151]]],
  ['Sunlit Ridge',4,33,22,[[866,153],[948,145],[1056,169],[1116,204],[1184,234]]],
  ['The Long Descent',5,38,27,[[1192,281],[1080,322],[987,403],[869,509],[752,622]]],
  ['Stonebank',3,26,21,[[702,654],[664,686],[618,723],[565,753]]],
  ['The Sycamores',4,35,25,[[581,798],[609,901],[678,1005],[752,1088],[864,1190]]],
  ['South Meadow',4,38,26,[[962,1292],[1062,1334],[1182,1320],[1283,1275],[1341,1225]]],
  ['Orchard Turn',4,31,23,[[1390,1249],[1454,1246],[1553,1219],[1641,1132]]],
  ['High Bluff',3,23,22,[[1671,1074],[1694,1027],[1664,962],[1631,907]]],
  ['Eagle Ridge',5,34,26,[[1668,861],[1695,749],[1658,618],[1610,493],[1543,346]]],
  ['Pine Chute',4,29,23,[[1490,310],[1469,425],[1447,520],[1406,614],[1339,702]]],
  ['Across the Valley',5,38,25,[[1292,737],[1178,751],[1053,774],[919,820],[787,867]]],
  ['Creek Glass',3,23,19,[[781,917],[828,937],[875,947],[941,957]]],
  ['Red Cedar',4,32,23,[[981,931],[1066,892],[1193,882],[1299,933],[1371,1008]]],
  ['Lakeside Home',4,34,26,[[1405,1081],[1293,1061],[1166,1055],[1045,1074],[958,1145],[976,1204]]]
];
function makeLakeCourse(){
  const id='lakeside',seed=hash(id),w=1810,h=1470,r=rng(seed),holes=[],base=[],paths=[],rough=[],mown=[],features=[],objects=[];
  const add=(kind,x,y,s=1,a=0)=>objects.push(object(kind,point(x,y),s,a));
  const valley=[[0,447],[148,486],[250,536],[384,567],[477,615],[505,676],[487,725],[520,785],[567,842],[628,875],[707,907],[767,958],[852,994],[919,1020],[975,1097],[1037,1131]];
  const brook=[[703,908],[777,903],[867,924],[951,889],[1058,839],[1146,805],[1272,817],[1400,793],[1491,738],[1512,656],[1555,591]];
  const shore=[[986,1138],[1032,1122],[1082,1110],[1129,1103],[1165,1089],[1220,1102],[1284,1148],[1295,1181],[1264,1205],[1202,1213],[1157,1241],[1096,1241],[1060,1220],[1011,1208],[990,1185],[976,1156]];
  const pond=[[472,643],[499,657],[519,682],[551,698],[573,718],[556,743],[525,755],[500,779],[470,757],[451,726],[451,688]];
  const woods=[
    [[0,0],[696,0],[712,98],[577,178],[504,234],[343,230],[249,312],[147,398],[0,366]],
    [[0,558],[95,596],[110,709],[88,923],[139,1051],[117,1205],[0,1256]],
    [[176,1371],[312,1265],[459,1261],[561,1320],[681,1336],[775,1470],[208,1470]],
    [[222,658],[358,553],[450,601],[438,760],[499,877],[445,1036],[319,1114],[261,1010],[215,841]],
    [[590,573],[626,462],[796,352],[906,333],[979,276],[969,220],[1046,228],[1098,259],[1011,341],[888,438],[751,554]],
    [[1250,0],[1810,0],[1810,326],[1615,313],[1550,221],[1396,186],[1278,182],[1200,94]],
    [[1770,435],[1810,397],[1810,1302],[1732,1370],[1646,1320],[1706,1185],[1737,1027],[1738,887],[1768,687]],
    [[1340,1354],[1498,1338],[1615,1351],[1725,1438],[1770,1470],[1226,1470]],
    [[1493,465],[1543,456],[1561,574],[1508,665],[1480,624]],
    [[1080,580],[1182,523],[1282,442],[1375,425],[1369,511],[1277,628],[1183,669]]
  ];
  for(const region of woods)base.push(ring('forest',region));
  base.push(ring('light',[[740,1156],[754,1250],[847,1404],[1136,1382],[1297,1291],[1233,1176],[1024,1090],[945,1135]]));
  base.push(ring('light',[[558,277],[654,174],[777,106],[914,101],[1034,107],[1139,179],[1128,251],[923,261],[712,294]]));
  const waters=[ribbon('water',valley,9,.32,1),ribbon('water',brook,7,.3,2),ring('water',pond),ring('water',shore)];
  const boardwalks=[];
  const transitions=[
    [[507,1203]],[[143,816]],[[196,610]],[[573,346]],[[840,133]],[[1212,259]],
    [[728,641]],[[569,776]],[[884,1231],[932,1263]],[[1364,1245]],[[1647,1100]],
    [[1655,884]],[[1517,324]],[[1316,726]],[[770,891]],[[952,938]],[[1396,1033]],[[952,1241],[911,1257]]
  ];
  for(let i=0;i<routing.length;i++){
    const [name,par,width,green,route]=routing[i],tee=route[0],cup=route.at(-1);
    const angle=Math.atan2(cup[1]-tee[1],cup[0]-tee[0]),n=[-Math.sin(angle),Math.cos(angle)];
    const shaped=ribbon('light',route,width+15,.24,i*1.36);
    rough.push(shaped);
    if(par>3){
      const fairRoute=[mix(route[0],route[1],.64),...route.slice(1)];
      mown.push(ribbon('fair',fairRoute,width,.29,i*1.36));
    }else{
      const from=route.at(-2), short=mix(from,cup,.28);
      mown.push(ribbon('fair',[short,cup],width,.31,i*.84));
    }
    const j=i%3===0?-1:1;
    const greenSpot=(ds,side)=>[cup[0]+Math.cos(angle)*ds+n[0]*side,cup[1]+Math.sin(angle)*ds+n[1]*side];
    features.push(ellipse('sand',greenSpot(-10,j*(green+8)),15+(i%4)*2,7+(i%3),angle+i*.13));
    if(par===5||i%4===2){
      const dog=route[2];
      features.push(ellipse('sand',[dog[0]-n[0]*width*.82,dog[1]-n[1]*width*.82],17+i%5,8,angle-.22));
    }
    const greenCenter=(offset,side)=>[cup[0]+Math.cos(angle)*offset+n[0]*side,cup[1]+Math.sin(angle)*offset+n[1]*side];
    const lobes=Array.from({length:11},(_,k)=>{
      const a=k*2*Math.PI/11,z=1+.15*Math.sin(k*1.76+i*.71);
      return greenCenter(Math.cos(a)*green*z,Math.sin(a)*green*.79*z);
    });
    features.push(ellipse('light',cup,green+7,green*.86+4,angle),ring('green',lobes),ellipse('tee',tee,12,8,angle));
    const next=routing[(i+1)%18][4][0];
    paths.push(ribbon('path',[cup,...transitions[i],next],2.6,.08,i));
    const b=greenSpot(6,-j*(green+14));
    add('bench',b[0],b[1],.9,angle+1.5);
    if(i%4===0){
      const p=greenSpot(28,j*22);
      add('flowers',p[0],p[1],1.65,j*.5);
    }
    const approach=shaped.pts.filter((_,k)=>k%3===0).filter(p=>distance(p,tee)>65&&distance(p,cup)>22);
    holes.push({id:'h'+(i+1),name,tee,cup,par,route:[tee,...approach,cup],dist:Math.round(distance(tee,cup))});
  }
  paths.push(ribbon('path',[[1810,1430],[1654,1432],[1513,1409],[1252,1393],[1101,1371],[1000,1361],[939,1347],[889,1329],[879,1300]],4.8,.12,3));
  paths.push(ribbon('path',[[938,1340],[933,1309],[933,1284],[961,1287]],3,.12,0));
  paths.push(ribbon('path',[[960,1216],[939,1244],[931,1290],[931,1331]],3.1,.08,0));
  paths.push(ribbon('path',[[696,892],[709,923],[728,947],[763,968],[780,982]],3,.1,1));
  boardwalks.push(object('bridge',[711,923],1.45,.88),object('bridge',[951,936],1.36,1.28));
  const baseArt=[...base,...rough,...mown,...paths,...waters,...features];
  const course={id,version:'1',category:'lakeside1',name:'Lakeside Country Club',description:'Eighteen holes wind from the clubhouse through pine ridges, a shared creek valley and the lake on the way home.',theme:id,w,h,seed,base:baseArt,paint:[],elev:[],objects,holes,starter:true};
  const inRouting=p=>holes.some(h=>h.route.slice(1).some((end,i)=>segmentDistance(p[0],p[1],h.route[i],end)<22));
  for(let y=13;y<course.h-12;y+=17){
    for(let x=13;x<course.w-12;x+=17){
      const p=point(x+(r()-.5)*18,y+(r()-.5)*18), lie=surface(course,p);
      const chance=lie==='forest'?.85:lie==='rough'?.14:lie==='light'?.035:0;
      if(r()>chance||inRouting(p)||holes.some(h=>distance(h.tee,p)<26||distance(h.cup,p)<27))continue;
      if(distance(p,[928,1349])<72)continue;
      const t=r(), kind=t<.46?'pine':t<.83?'oak':t<.93?'cypress':'bloom';
      add(kind,p[0],p[1],.64+r()*.78,r()*6.28);
    }
  }
  for(const [x,y,rx,ry,delta] of [[328,267,280,154,25],[852,190,230,155,21],[1445,272,240,170,30],[1600,623,170,300,25],[392,1010,214,198,13],[1098,457,185,138,12],[998,1144,223,168,-7]]){
    course.elev.push({p:[x,y],rx,ry,angle:.24,delta});
  }
  add('clubhouse',931,1365,2.45,-.14);
  add('shelter',895,1343,1.55,-.12);
  add('shelter',1275,730,1.1,1.7);
  add('shelter',1647,1110,.86,.12);
  add('bridge',610,854,1.35,.76);
  add('bloom',875,1358,1.28,.9);add('bloom',984,1355,1.38,.5);
  add('flowers',912,1336,1.75,.11);add('flowers',978,1375,2,.1);
  objects.push(...boardwalks);
  invalidate(course);
  return course;
}

function makeCoastalCourse(spec){
  const {id,name,theme,description,clubhouse}=spec,seed=hash(id),random=rng(seed);
  const arctic=theme==='arctic', holes=[], rough=[], fair=[], paths=[], greens=[], sand=[], objects=[];
  for(const [i,[name,par,width,green,route]] of spec.holes.entries()){
    const tee=route[0],cup=route.at(-1);
    const front=route.at(-2),angle=Math.atan2(cup[1]-front[1],cup[0]-front[0]);
    const local=(x,y)=>[cup[0]+x*Math.cos(angle)-y*Math.sin(angle),cup[1]+x*Math.sin(angle)+y*Math.cos(angle)];
    const shoulders=ribbon('light',route,width+(arctic?18:12),.28,i*1.7);
    const mowing=par===3?[mix(front,cup,.45),cup]:[mix(tee,route[1],.47),...route.slice(1)];
    rough.push(shoulders);
    fair.push(ribbon('fair',mowing,width,.31,i*1.7));
    const side=i%3===1?-1:1;
    sand.push(ellipse('sand',local(-6,side*(green+6)),12+i%6,6+i%4,angle-.23));
    if(par===5||i%4===3){
      const p=route[2], a=route[1], b=route[3]||cup,k=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const offset=(width+3)*side;
      sand.push(ellipse('sand',[p[0]-Math.sin(k)*offset,p[1]+Math.cos(k)*offset],12+i%7,arctic?5:9,k+.37));
    }
    const greenOutline=Array.from({length:9},(_,j)=>{
      const a=j*2*Math.PI/9, lobes=1+.13*Math.sin(j*2+i);
      return local(green*lobes*Math.cos(a),(arctic?.81:.73)*green*lobes*Math.sin(a));
    });
    greens.push(ellipse('light',cup,green+4,green*.78+4,angle),ring('green',greenOutline));
    greens.push(ellipse('tee',tee,12,7,Math.atan2(route[1][1]-tee[1],route[1][0]-tee[0])));
    const next=spec.holes[(i+1)%spec.holes.length][4][0];
    paths.push(stroke('path',[cup,next],2.15));
    const extension=shoulders.pts.filter((p,k)=>k%3===0&&distance(p,tee)>52&&distance(p,cup)>28);
    holes.push({id:'h'+(i+1),name,par,tee,cup,route:[tee,...extension,cup],dist:Math.round(distance(tee,cup))});
  }
  const base=[...spec.banks.map(region=>ring('forest',region)),...rough,...fair,...paths,
    ...spec.fringes.map(edge=>ribbon(arctic?'sand':'dirt',edge,arctic?19:12,.47,2.1)),
    ...[...spec.seas,...spec.wetland].map(region=>ring('water',region)),
    ...spec.outcrops.map(([p,rx,ry])=>ellipse('dirt',p,rx,ry,.24)),...sand,...greens];
  const elev=spec.highlands.map(([x,y,rx,ry,delta])=>({p:[x,y],rx,ry,delta,angle:.17}));
  const course={id,name,theme,description,w:1820,h:1470,seed,version:'1',category:id+'1',starter:true,base,paint:[],elev,objects,holes};
  for(let y=25;y<course.h-24;y+=24)for(let x=25;x<course.w-24;x+=24){
    const p=point(x+(random()-.5)*21,y+(random()-.5)*21),lie=surface(course,p);
    if(lie!=='forest'&&lie!=='rough'&&lie!=='dirt')continue;
    const chance=arctic?(lie==='forest'?.50:lie==='dirt'?.45:.035):(lie==='forest'?.62:lie==='dirt'?.28:.032);
    if(random()>chance||distance(p,clubhouse)<54||holes.some(h=>distance(p,h.tee)<26||distance(p,h.cup)<30))continue;
    const kind=arctic?(random()<.73?'rock':'bush'):(lie==='dirt'?'rock':random()<.78?'cypress':'oak');
    objects.push(object(kind,p,.52+random()*.84,random()*6.28));
  }
  objects.push(object('clubhouse',clubhouse,2.1,.25));
  invalidate(course);
  return course;
}

export const blankCourse=(id,name,theme='magnolia')=>({id,name,theme,description:'',w:WIDTH,h:HEIGHT,seed:hash(id),paint:[],elev:[],objects:[],holes:[]});

const compiled=new WeakMap();
function buckets(items) {
  const result=new Map(), size=96;
  for(const item of items){
    const pts=item.outline||item.pts||[item.p], r=item.r||Math.max(item.rx||0,item.ry||0);
    if(!pts.length)continue;
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    for(const [x,y] of pts){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
    for(let y=Math.floor((minY-r)/size);y<=Math.floor((maxY+r)/size);y++){
      for(let x=Math.floor((minX-r)/size);x<=Math.floor((maxX+r)/size);x++){
        const key=x+','+y;
        if(!result.has(key))result.set(key,[]);
        result.get(key).push(item);
      }
    }
  }
  return (x,y)=>result.get(Math.floor(x/size)+','+Math.floor(y/size))||[];
}
export function invalidate(course){compiled.delete(course);}
function getCompiled(course){
  if(!compiled.has(course)) compiled.set(course,{
    surface:buckets([...(course.base||[]),...course.paint]),
    elevation:buckets(course.elev),
    objects:buckets(course.objects.filter(o=>['oak','pine','palm','bloom','cypress','rock','clubhouse','shelter','fence'].includes(o.kind)).map(o=>({...o,r:Math.max(4,12*o.s)})))
  });
  return compiled.get(course);
}
function shapeDistance(item,x,y){
  if(item.outline){
    let inside=false;
    const p=item.outline;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const [ax,ay]=p[i],[bx,by]=p[j];
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
    }
    return inside?0:Infinity;
  }
  if(item.pts){
    if(item.widths){
      let result=Infinity;
      for(let i=1;i<item.pts.length;i++){
        const a=item.pts[i-1],b=item.pts[i],dx=b[0]-a[0],dy=b[1]-a[1];
        const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
        result=Math.min(result,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)/lerp(item.widths[i-1],item.widths[i],t));
        if(result<=.55)return result;
      }
      return result;
    }
    let d=distance(item.pts[0],[x,y]);
    for(let i=1;i<item.pts.length;i++) d=Math.min(d,segmentDistance(x,y,item.pts[i-1],item.pts[i]));
    return d/item.r;
  }
  const dx=x-item.p[0],dy=y-item.p[1],a=item.angle||0;
  return Math.hypot((dx*Math.cos(a)+dy*Math.sin(a))/item.rx,(-dx*Math.sin(a)+dy*Math.cos(a))/item.ry);
}
export function surface(course,p){
  const [x,y]=p;
  if(x<0||x>course.w||y<0||y>course.h) return 'ob';
  const nearby=getCompiled(course).surface(x,y);
  for(let i=nearby.length-1;i>=0;i--) if(nearby[i].type!=='flower'&&shapeDistance(nearby[i],x,y)<=1) return nearby[i].type;
  return course.theme==='andrew'?'light':'rough';
}
const treeHeight={oak:13,pine:17,palm:13,bloom:9,cypress:12};
export function obstruction(course,p,z,flight=false){
  return getCompiled(course).objects(...p).find(o=>{
    const d=distance(p,o.p), radius=o.r*.68, tree=treeHeight[o.kind];
    if(d>=radius)return false;
    if(flight&&tree){
      const h=z/(tree*o.s);
      const canopy=h>.24&&h<1?Math.sqrt(1-((h-.62)/.38)**2):0;
      if(d>=radius*Math.max(h<.64?.19:0,canopy))return false;
    }else if(z>=(['rock','fence'].includes(o.kind)?2:14)*o.s)return false;
    return surface(course,o.p)!=='water';
  });
}
export function height(course,p){
  const [x,y]=p, f=STYLES[course.theme].slope;
  const native=(3.3*Math.sin(x/91+y/108)+2.3*Math.sin(y/41-x/52)+1.3*Math.sin(x/29+y/58))*f;
  let result=native;
  for(const item of getCompiled(course).elevation(x,y)){
    const d=shapeDistance(item,x,y);
    if(d>=1)continue;
    const weight=(1-d)**2*(1+2*d);
    result=item.target==null?result+item.delta*weight:lerp(result,item.target,weight);
  }
  return clamp(result,-42,58);
}
export function slope(course,p,step=2){
  return [(height(course,[p[0]+step,p[1]])-height(course,[p[0]-step,p[1]]))/(2*step),
    (height(course,[p[0],p[1]+step])-height(course,[p[0],p[1]-step]))/(2*step)];
}
export function holeProblem(course,h){
  if(!h?.tee||!h?.cup) return 'Place both a tee and a cup.';
  const d=distance(h.tee,h.cup), allowed=[30,650];
  if(d<allowed[0]||d>allowed[1]) return 'Tee-to-cup distance must be 30–650 yd.';
  if(!['tee','fair','light'].includes(surface(course,h.tee))) return 'Place the tee on a tee box, fairway or light rough.';
  if(surface(course,h.cup)!=='green') return 'Place the cup on a green.';
  if(obstruction(course,h.tee,0)||obstruction(course,h.cup,0)) return 'Move objects away from the tee and cup.';
  if(slope(course,h.cup).some(v=>Math.abs(v)>.27)) return 'Smooth the slope surrounding the cup.';
  if(![3,4,5].includes(h.par)) return 'Choose a par of 3, 4 or 5.';
  if(h.par===3&&d>260||h.par===4&&(d<165||d>550)||h.par===5&&d<345) return 'Choose a par that fits this distance.';
  const steps=Math.ceil(d/22);let gap=0;
  for(let i=1;i<steps;i++){
    const p=mix(h.tee,h.cup,i/steps), dx=(h.cup[1]-h.tee[1])/d,dy=(h.tee[0]-h.cup[0])/d;
    const any=[-45,0,45].some(o=>!['water','ob'].includes(surface(course,[p[0]+dx*o,p[1]+dy*o])));
    gap=any?0:gap+d/steps;
    if(gap>210)return 'Leave a reachable route across the property or add a lay-up area.';
  }
  return '';
}
export function suggestPar(d){return d<235?3:d<465?4:5;}
export function publishLayout(course,order){
  const valid=course.holes.filter(h=>!holeProblem(course,h));
  if(valid.length<9) throw Error('Add '+(9-valid.length)+' more valid holes before opening.');
  const count=valid.length===18?18:9;
  const selected=order?.length?order:valid.slice(0,count).map(h=>h.id);
  if(selected.length!==count||new Set(selected).size!==count||selected.some(id=>!valid.some(h=>h.id===id))) throw Error('Select and order '+count+' valid holes.');
  return selected.map(id=>valid.find(h=>h.id===id));
}
export function competitiveCategory(course){
  return hash(JSON.stringify([course.theme,course.paint.filter(x=>x.type!=='flower'),course.elev,course.objects.filter(o=>['oak','pine','palm','bloom','cypress','rock','clubhouse','shelter','fence'].includes(o.kind)),course.holes.map(h=>[h.id,h.tee,h.cup,h.par])])).toString(36);
}

export const STARTERS=[makeLakeCourse(),...COASTAL_COURSES.map(makeCoastalCourse)];
export const BUILT_INS=[...STARTERS,...configs.map(makeStarter)];
