const starterSites=[
  [420,301],[502,301],[420,389],[502,389],
  [605,301],[687,301],[605,389],[687,389],
  [405,191],[488,191],[607,191],[689,191],
  [785,267],[867,267],[785,355],[867,355],[785,443],[867,443],
  [246,278],[327,278],[246,366],[327,366],[245,449],[327,449],
  [231,186],[410,594],[312,648],[405,683],[683,656],[748,691],[814,218],[904,184]
];
export const EXHIBITS=[[463,624],[548,660],[636,682],[766,591]].map(([x,y],i)=>({x,y,i}));
export const DECOR_SPOTS=[[445,477],[505,477],[591,466],[694,468],[580,600],[744,480],[348,372],[761,376]].map(([x,y],i)=>({x,y,i}));
export const PATH_SPOTS=[[548,272],[552,338],[553,407],[551,440],[763,516],[782,502],
  [580,555],[625,578],[536,624],[551,720],[440,913],[530,913],[649,913],[751,913]].map(([x,y],i)=>({x,y,i}));
export const PATH_STYLES={
  flagstone:{name:'Flagstone',color:'#ccc4ac',price:24},
  brick:{name:'Herringbone brick',color:'#bd8067',price:48},
  mosaic:{name:'Sea-glass mosaic',color:'#83b4a2',price:85}
};
const protectedAreas=[
  [317,192,65,66],[551,156,88,68],[698,556,67,55],[357,551,61,60],
  [845,621,55,62],[614,605,35,38],[511,518,30,25],
  ...EXHIBITS.map(({x,y})=>[x,y,42,30])
];
export const GRID_STEP=52;
export const BUILD_GRID=Array.from({length:108},(_,n)=>{
  const col=n%12,row=Math.floor(n/12);
  return {x:233+col*GRID_STEP,y:248+row*GRID_STEP,col,row};
}).filter(({x,y})=>!protectedAreas.some(([cx,cy,w,h])=>Math.abs(x-cx)<w&&Math.abs(y-cy)<h))
  .map((p,i)=>({...p,i:starterSites.length+i,label:String.fromCharCode(65+p.col)+(p.row+1)}));
export const BED_SITES=[...starterSites.map(([x,y],i)=>({x,y,i})),...BUILD_GRID];
export const PLOTS=BED_SITES.slice(0,24);
export const bedSite=(g,i)=>g.decor?.bedSites?.[i]===undefined?i:g.decor.bedSites[i];
export const setBedSite=(g,plot,site)=>{g.decor.bedSites=PLOTS.map(({i})=>i===plot?site:bedSite(g,i));};
export const layoutBeds=(g,limit)=>PLOTS.slice(0,limit).flatMap(({i})=>{
  const site=BED_SITES[bedSite(g,i)];
  return site?[{...site,i}]:[];
});
export const siteOccupant=(g,site,limit)=>PLOTS.slice(0,limit).find(({i})=>bedSite(g,i)===site)?.i;
export const unplacedBeds=(g,limit)=>PLOTS.slice(0,limit).filter(({i})=>bedSite(g,i)===null).map(({i})=>i);
export const specimens=g=>g.decor?.specimens??{};
export const gardenPaths=g=>g.decor?.paths??{};
export const gridPieces=g=>g.decor?.grid??{};
export const storedDecor=g=>g.decor?.storage??{};
export const stashKey=piece=>piece.startsWith('d:')?piece.slice(2):piece;
export const pieceAt=(g,from)=>{
  if(!from)return null;
  if(from.kind==='grid')return gridPieces(g)[from.site]??null;
  if(from.kind==='decor'&&DECOR_SPOTS[from.site]&&g.decor?.[from.site])return 'd:'+g.decor[from.site];
  if(from.kind==='path'&&PATH_SPOTS[from.site]&&gardenPaths(g)[from.site])return 'p:'+gardenPaths(g)[from.site];
  return null;
};
export const gridHit=(x,y)=>BUILD_GRID.find(p=>Math.abs(x-p.x)<GRID_STEP/2&&Math.abs(y-p.y)<GRID_STEP/2);
const near=(a,b,w,h)=>Math.abs(a.x-b.x)<w&&Math.abs(a.y-b.y)<h;
export function placementConflict(g,plots,site,type,{plot,from}={}){
  const point=BED_SITES[site], bed=type==='bed';
  if(layoutBeds(g,plots).some(p=>p.i!==plot&&near(point,p,bed?66:46,bed?49:35)))return true;
  if(Object.keys(gridPieces(g)).some(key=>!(from?.kind==='grid'&&Number(key)===from.site)&&
    BED_SITES[key]&&near(point,BED_SITES[key],bed?46:24,bed?35:24)))return true;
  if(DECOR_SPOTS.some(p=>!(from?.kind==='decor'&&p.i===from.site)&&g.decor[p.i]&&near(point,p,bed?46:33,bed?37:29)))return true;
  return PATH_SPOTS.some(p=>!(from?.kind==='path'&&p.i===from.site)&&gardenPaths(g)[p.i]&&near(point,p,bed?39:16,bed?31:16));
}
export const freeBedSquares=(g,limit)=>BUILD_GRID.filter(({i})=>!placementConflict(g,limit,i,'bed'));
export function removePiece(g,from){
  if(from.kind==='grid')delete g.decor.grid[from.site];
  else if(from.kind==='decor')delete g.decor[from.site];
  else delete g.decor.paths[from.site];
}
