export const BED_SITES=[
  [420,301],[502,301],[420,389],[502,389],
  [605,301],[687,301],[605,389],[687,389],
  [405,191],[488,191],[607,191],[689,191],
  [785,267],[867,267],[785,355],[867,355],[785,443],[867,443],
  [246,278],[327,278],[246,366],[327,366],[245,449],[327,449],
  [231,186],[410,594],[312,648],[405,683],[683,656],[748,691],[814,218],[904,184]
].map(([x,y],i)=>({x,y,i}));
export const PLOTS=BED_SITES.slice(0,24);
export const EXHIBITS=[[463,624],[548,660],[636,682],[766,591]].map(([x,y],i)=>({x,y,i}));
export const PATH_SPOTS=[[548,272],[552,338],[553,407],[551,440],[763,516],[782,502],
  [580,555],[625,578],[536,624],[551,720],[440,913],[530,913],[649,913],[751,913]]
  .map(([x,y],i)=>({x,y,i}));
export const PATH_STYLES={
  flagstone:{name:'Flagstone',color:'#ccc4ac',price:24},
  brick:{name:'Herringbone brick',color:'#bd8067',price:48},
  mosaic:{name:'Sea-glass mosaic',color:'#83b4a2',price:85}
};
export const bedSite=(g,i)=>g.decor?.bedSites?.[i]??i;
export const layoutBeds=(g,limit)=>PLOTS.slice(0,limit).map(({i})=>({...BED_SITES[bedSite(g,i)],i}));
export const siteOccupant=(g,i)=>PLOTS.find(p=>bedSite(g,p.i)===i)?.i;
export const specimens=g=>g.decor?.specimens??{};
export const gardenPaths=g=>g.decor?.paths??{};
