const crop=(name,icon,color,family,tier,price,value,time,weight,harvests=1,rarity='Common') =>
  ({name,icon,color,family,tier,price,value,time,weight,harvests,rarity,rare:rarity!=='Common'});

export const CROPS={
  radish:crop('Cherry Radish','🌱','#d85472','root',1,14,30,48,85),
  carrot:crop('Honey Carrot','🥕','#f2994e','root',1,31,61,92,180),
  strawberry:crop('Strawberry','🍓','#e94c58','berry',1,86,69,145,105,3),
  beet:crop('Sugar Beet','🌱','#c25183','root',2,79,151,174,440),
  sunflower:crop('Sunflower','🌻','#f4b94d','bloom',2,133,255,236,320),
  squash:crop('Butter Squash','🍐','#ffc97b','vine',3,219,241,315,990,2),
  peas:crop('Sugar Snap Peas','🫛','#a2c35e','vine',3,312,243,400,130,3),
  blueberry:crop('Blueberry','🫐','#766ac9','berry',4,495,359,500,130,3),
  marigold:crop('Marigold','🌼','#ec912f','bloom',4,660,1180,600,380),
  pumpkin:crop('Cider Pumpkin','🎃','#e5793c','vine',5,960,1760,710,3860),
  cherry:crop('Blush Cherry','🍒','#eb687e','tree',3,285,185,420,72,3),
  mulberry:crop('Ink Mulberry','🫐','#9a658e','tree',4,524,300,520,98,3),
  peach:crop('Orchard Peach','🍑','#f2a58a','tree',5,1410,848,865,475,3),
  onion:crop('Crimson Onion','🧅','#bd6a9d','root',6,1930,3520,985,635),
  tomato:crop('Amber Tomato','🍅','#e8a23c','vine',7,3020,1580,1240,340,4),
  orange:crop('Blood Orange','🍊','#ff8e42','tree',7,2810,1505,1230,410,4),
  plum:crop('Velvet Plum','🟣','#a178c4','tree',8,4380,2590,1500,290,3),
  moonbloom:crop('Moonbell','🌙','#c7b1f1','bloom',8,6700,13900,1800,260,1,'Rare'),
  blackberry:crop('Midnight Blackberry','🫐','#6454a1','berry',9,7800,4590,1900,180,3),
  turnip:crop('Marble Turnip','🌱','#d9b1b1','root',10,10400,17600,2100,870),
  frostberry:crop('Frostberry','❄','#93d8eb','berry',10,14700,8900,2400,148,3,'Rare'),
  pomegranate:crop('Ruby Pomegranate','🔴','#dc536e','tree',11,21500,12500,2600,800,3),
  lavender:crop('Silver Lavender','🪻','#b6b2e4','bloom',12,26600,44700,2800,510),
  lantern:crop('Lantern Gourd','🏮','#f6a060','vine',12,34500,28000,3200,2850,2,'Rare'),
  mango:crop('Ember Mango','🥭','#efb95d','tree',12,28300,17200,3100,670,3),
  fig:crop('Gilded Fig','🟠','#cfab67','tree',13,46800,27100,3900,930,3),
  dragonfruit:crop('Ember Dragonfruit','🐉','#ea557e','vine',14,63700,39800,4300,1550,3),
  sunpeach:crop('Sunspun Peach','☀','#ffe181','tree',15,92000,62000,4900,650,3,'Epic'),
  iris:crop('Stargazer Iris','🪻','#a397fa','bloom',16,128000,236000,5700,770,1,'Epic'),
  quince:crop('Pearl Quince','🍐','#c5d195','tree',16,137000,82600,5900,835,3),
  apricot:crop('Opal Apricot','🍑','#f3c393','tree',17,185000,117000,6200,1170,3),
  starfruit:crop('Starleaf','✦','#ffdb97','root',18,265000,520000,6900,840,1,'Epic'),
  gooseberry:crop('Crystalline Gooseberry','🟢','#b9eaa6','berry',19,340000,220000,7800,215,3,'Epic'),
  jadegourd:crop('Jade Bottle Gourd','🍐','#89d6af','vine',20,465000,318000,8800,4800,3,'Epic'),
  cloudpear:crop('Cloud Pear','🍐','#cbe9df','tree',21,615000,419000,9500,1650,3,'Epic'),
  goldenCarrot:crop('Golden Crown Carrot','🥕','#ffc342','root',22,860000,1630000,10800,2100,1,'Legendary'),
  comet:crop('Comet Blossom','✧','#eaa9ff','bloom',24,1420000,2850000,14400,1130,1,'Legendary'),
  dragonmelon:crop('Dragonfire Melon','🍈','#fa864a','vine',26,2260000,1730000,18000,12500,2,'Legendary'),
  rainbow:crop('Prismberry','🌈','#aaadf5','berry',28,3650000,2890000,21600,350,3,'Mythic'),
  midnightplum:crop('Midnight Plum','🟣','#a590e6','tree',26,1960000,1380000,16900,1100,4,'Legendary'),
  worldapple:crop('Worldtree Apple','🍎','#e784bf','tree',30,5800000,4220000,28800,2800,4,'Mythic'),
  kingpumpkin:crop('King of the Harvest','🎃','#f7ae58','vine',32,9500000,19600000,36000,28000,1,'Mythic'),
  peppermint:{...crop('Peppermint Bloom','🌸','#dc6890','bloom',2,120,250,240,370,1,'Seasonal'),seasonal:true},
  cranberry:{...crop('Cranberry Garland','🍒','#cc5862','berry',3,330,320,470,260,3,'Seasonal'),seasonal:true},
  frostpear:{...crop('Frostlight Pear','🍐','#a2cadd','tree',8,5200,4200,1250,725,4,'Seasonal'),seasonal:true},
  sugarplum:{...crop('Sugarplum Fir','🎄','#d49bcb','tree',15,98000,76000,3400,1480,4,'Seasonal'),seasonal:true}
};

export const FERTILIZERS={
  bloom:{name:'Bloom Booster',icon:'🌿',price:450,mult:1.5},
  stardust:{name:'Stardust Fertilizer',icon:'✦',price:1800,mult:2}
};

export const MUTATIONS={
  dew:{name:'Pearldew',color:'#abedee',value:1.55,chance:.18},
  vein:{name:'Coppervein',color:'#ffd28b',value:2.8,chance:.12},
  ice:{name:'Glassfrost',color:'#bdf2ff',value:2.4,chance:.14},
  gold:{name:'Honeyglow',color:'#ffdc70',value:1.9,chance:.17},
  aurora:{name:'Aurorabloom',color:'#eaa1ff',value:4.7,chance:.08},
  giant:{name:'Colossal',color:'#fbab8b',value:2.1,chance:.045},
  mosaic:{name:'Petalmosaic',color:'#fea4b3',value:3.15,chance:.035},
  wind:{name:'Windkissed',color:'#c8e894',value:1.8,chance:.13},
  crystal:{name:'Meteor Glass',color:'#d8c2ff',value:6.5,chance:.055},
  rainbow:{name:'Prismatic',color:'#f5b1e8',value:5.5,chance:.075},
  ember:{name:'Emberheart',color:'#ff9b51',value:4.2,chance:.035,exotic:true},
  porcelain:{name:'Porcelain',color:'#c9eeed',value:5.2,chance:.027,exotic:true},
  biolume:{name:'Lanternlit',color:'#97f6ab',value:7.5,chance:.019,exotic:true},
  eclipse:{name:'Eclipse',color:'#9c8de0',value:10.2,chance:.011,exotic:true},
  titan:{name:'Titan',color:'#ffcb75',value:12.5,chance:.006,exotic:true},
  cosmos:{name:'Cosmic',color:'#c9b3ff',value:17,chance:.003,exotic:true},
  snowbound:{name:'Snowbound',color:'#d9f3f8',value:4.4,chance:0,seasonal:true},
  candyglaze:{name:'Candy Glaze',color:'#f698ac',value:8.5,chance:0,seasonal:true},
  santagift:{name:'Santa’s Gift',color:'#ffcf6b',value:28,chance:0,seasonal:true}
};

export const WEATHER=[
  {name:'Sunbreak',icon:'☀',mutation:null,online:.0,note:'Clear skies. Grow, water, and pick your crops.'},
  {name:'Overcast',icon:'☁',mutation:'mosaic',online:.09,note:'Can give crops petal-colored flecks.'},
  {name:'Silver Rain',icon:'☂',mutation:'dew',online:.23,note:'Can cover crops in tiny pearl-like drops.'},
  {name:'Golden Hour',icon:'✦',mutation:'gold',online:.20,note:'Can turn crops honey gold.'},
  {name:'Thunder Shower',icon:'ϟ',mutation:'vein',online:.19,note:'Can run copper-colored veins through crops.'},
  {name:'Frostfall',icon:'❄',mutation:'ice',online:.21,note:'Can put a clear icy coating on crops.'},
  {name:'Aurora Night',icon:'✧',mutation:'aurora',online:.13,note:'Can give crops a glow like the northern lights.'},
  {name:'High Winds',icon:'≋',mutation:'wind',online:.18,note:'Can curl leaves and give crops a lime-green tint.'},
  {name:'Rainbow Mist',icon:'🌈',mutation:'rainbow',online:.12,note:'Rare weather that can turn crops iridescent.'},
  {name:'Meteor Shower',icon:'☄',mutation:'crystal',online:.09,note:'Very rare weather that can grow crystal specks on crops.'}
];
export const WEATHER_ODDS=[18,12,15,13,11,11,7,9,3,1];

const pet=(name,icon,color,rarity,effect,perk,shape)=>({name,icon,color,rarity,effect,perk,shape});
const perks={
  breed:'Helps pass down mutations and make extra seeds at the Seed Bench.',
  seeds:'Finds seeds and eggs at harvest and helps make extra seeds at the Seed Bench.',
  sale:'Raises the coin value of your harvests.', water:'Makes watering cut more growing time.',
  mutation:'Improves weather mutation odds.'
};
export const PETS=Object.fromEntries([
  ['bee','Bumblebee','🐝','#f5c558','Common','breed','fly'],
  ['rabbit','Cottontail','🐇','#e7c0aa','Common','seeds','rabbit'],
  ['snail','Garden Snail','🐌','#bf9e73','Common','sale','shell'],
  ['duck','Puddle Duck','🦆','#f4d695','Common','water','bird'],
  ['frog','Moss Frog','🐸','#91bd74','Uncommon','mutation','frog'],
  ['mouse','Field Mouse','🐁','#cbb39a','Common','seeds','mammal'],
  ['sparrow','Hedgerow Sparrow','🐦','#d4a584','Uncommon','water','bird'],
  ['ladybug','Seven-Spot Ladybug','🐞','#ea9a92','Uncommon','mutation','fly'],
  ['otter','Creek Otter','🦦','#b8907f','Rare','seeds','otter'],
  ['turtle','Creek Turtle','🐢','#a6bd80','Uncommon','water','turtle'],
  ['axolotl','Pink Axolotl','🫧','#edb1c3','Epic','mutation','axolotl'],
  ['kingfisher','Blue Kingfisher','🐦','#85bad4','Rare','sale','bird'],
  ['moth','Luna Moth','🦋','#bdccc4','Rare','mutation','wings'],
  ['fox','Fox Kit','🦊','#df936c','Rare','sale','fox'],
  ['hedgehog','Bramble Hedgehog','🦔','#aa8f84','Uncommon','seeds','spines'],
  ['bat','Pocket Bat','🦇','#b49acd','Rare','breed','wings'],
  ['owl','Cinder Owl','🦉','#c4a78d','Epic','sale','bird'],
  ['boar','Truffle Piglet','🐖','#ebb6ab','Rare','seeds','mammal'],
  ['deer','Fern Fawn','🦌','#d5ab87','Epic','breed','horns'],
  ['raccoon','Thimble Raccoon','🦝','#b7b7bf','Rare','seeds','otter'],
  ['flamingo','Rose Flamingo','🦩','#ed9eb9','Epic','water','bird'],
  ['snowcat','Snow Lynx','🐈','#d5dce9','Epic','mutation','fox'],
  ['firefly','Golden Firefly','✦','#efcf70','Legendary','breed','fly'],
  ['koi','Dawn Koi','🐟','#f5c692','Legendary','water','fish'],
  ['griffin','Greenhouse Griffin','🦅','#ddaf68','Legendary','sale','wings'],
  ['phoenix','Pocket Phoenix','🔥','#ff9e69','Mythic','mutation','wings'],
  ['dragon','Tiny Orchard Dragon','🐉','#a1d6ab','Mythic','seeds','horns'],
  ['unicorn','Starlight Unicorn','🦄','#edc7f2','Mythic','breed','horns'],
  ['moonhare','Moon Hare','🌙','#cdc4f3','Legendary','seeds','rabbit'],
  ['coconutcrab','Coconut Crab','🦀','#ec9c85','Rare','sale','crab'],
  ['gingerhare','Gingerbread Hare','🐇','#c69270','Uncommon','seeds','rabbit'],
  ['snowturtle','Snowcap Turtle','🐢','#a1bfd0','Rare','water','turtle'],
  ['hollyfawn','Holly Reindeer','🦌','#c49377','Epic','breed','horns'],
  ['northfox','Northstar Fox','🦊','#b4cfe8','Legendary','mutation','fox']
].map(([id,name,icon,color,rarity,effect,shape])=>[id,pet(name,icon,color,rarity,effect,perks[effect],shape)]));

const egg=(name,icon,color,level,price,time,contents)=>({
  name,icon,color,level,price,time,species:contents.map(row=>row[0]),odds:contents.map(row=>row[1])
});
export const EGGS={
  winter:{...egg('Snowglobe Egg','❄','#9ecedc',1,0,1800,[['gingerhare',59],['snowturtle',27],['hollyfawn',12],['northfox',2]]),seasonal:true},
  meadow:egg('Meadow Egg','🥚','#ead4ad',1,190,240,[['bee',30],['rabbit',25],['snail',19],['duck',13],['mouse',8],['frog',4.7],['firefly',.3]]),
  hedgerow:egg('Hedgerow Egg','🪺','#d5cd88',3,780,810,[['mouse',29],['sparrow',27],['ladybug',20],['hedgehog',16],['fox',7.5],['moonhare',.5]]),
  creek:egg('Riverstone Egg','🪺','#89c9c4',6,3700,2400,[['duck',28],['turtle',28],['frog',21],['otter',12],['kingfisher',7],['axolotl',3.5],['koi',.5]]),
  dusk:egg('Twilight Egg','🌙','#b99ddf',9,12500,4200,[['hedgehog',27],['moth',26],['bat',22],['fox',16],['owl',8.5],['moonhare',.45],['phoenix',.05]]),
  woods:egg('Wildwood Egg','🍃','#a9bd88',13,43000,8400,[['boar',35],['raccoon',29],['deer',20],['owl',11],['snowcat',4.1],['griffin',.8],['unicorn',.1]]),
  coast:egg('Tidepool Egg','🐚','#f0b2ae',17,136000,14400,[['kingfisher',32],['coconutcrab',27],['otter',21],['flamingo',14],['axolotl',4.8],['koi',1.1],['dragon',.1]]),
  royal:egg('Golden Nest Egg','☀','#ebc77b',23,510000,25200,[['deer',33],['flamingo',30],['snowcat',25],['firefly',5.5],['griffin',5.5],['dragon',.7],['unicorn',.3]]),
  celestial:egg('Celestial Egg','✧','#d8b9ee',29,1800000,43200,[['snowcat',40],['owl',25],['moonhare',14],['griffin',10],['koi',9],['phoenix',1],['unicorn',.7],['dragon',.3]])
};

const costs=[0,190,550,1200,2200,4000,7000,11500,19000,30000,48000,75000,115000,175000,260000,380000,560000,820000,1200000,1750000,2600000,3900000,5800000,8800000];
export const EXPANSIONS=costs.map((cost,i)=>({
  name:i<4?'Kitchen Garden':i<8?'Cottage Beds':i<12?'Orchard Walk':i<18?'Creekside':'Fern Meadow',
  count:i+1,cost,level:i===0?1:1+Math.floor((i-1)*1.23)
}));

export const MILESTONES=[
  {id:'pick',name:'First Pick',goal:'Pick your first 3 harvests',key:'harvests',target:3,coins:45},
  {id:'basket',name:'Full Basket',goal:'Pick 15 harvests',key:'harvests',target:15,coins:250},
  {id:'seed',name:'Seed Saver',goal:'Make 4 seeds at the greenhouse',key:'bred',target:4,coins:300},
  {id:'weather',name:'Weather Watcher',goal:'Pick 8 mutated harvests',key:'mutations',target:8,coins:750},
  {id:'stand',name:'Farm Stand Regular',goal:'Fill 10 stand orders',key:'orders',target:10,coins:3100},
  {id:'hatch',name:'Friend of the Garden',goal:'Hatch 8 pets',key:'eggs',target:8,coins:7400},
  {id:'harvest',name:'Market Gardener',goal:'Pick 120 harvests',key:'harvests',target:120,coins:18000},
  {id:'greenhouse',name:'Greenhouse Breeder',goal:'Make 50 seeds at the greenhouse',key:'bred',target:50,coins:42000},
  {id:'collection',name:'Botanical Collection',goal:'Grow 20 different crops',key:'species',target:20,coins:150000},
  {id:'master',name:'Master Gardener',goal:'Grow 32 different crops',key:'species',target:32,coins:650000}
];

export const BREEDING_LESSONS=[
  {id:'first',name:'Pick your first crop',steps:'Plant a seed in your bed. When the crop is ready, tap it to pick it.',coins:20,seed:'carrot'},
  {id:'save',name:'Make seeds from a picked crop',steps:'Open Farm Stand and tap Make Seed next to a crop in your Basket.',coins:35,seed:'strawberry'},
  {id:'grow',name:'Grow a crop from a seed you made',steps:'Select one of your new seeds. Plant it, wait, then pick its crop.',coins:60,seed:'squash'}
];
export const BREEDING_CONTRACTS=[
  {id:'honey',name:'Honey in the Roots',steps:'Turn in one Honey Carrot with the Honeyglow mutation.',coins:180,egg:'meadow'},
  {id:'lineage',name:'Garden Family Tree',steps:'Turn in one crop grown from a second-generation seed or later.',coins:120,seed:'sunflower'},
  {id:'double',name:'Double the Surprise',steps:'Turn in one crop that has two or more mutations.',coins:320,egg:'creek'}
];
export const CLUB_TRACKS=[
  {id:'roots',name:'Root crops',note:'Radish, carrot, beet, or another root crop',icon:'🥕',target:12},
  {id:'flowers',name:'Flowers',note:'Sunflower, marigold, or another flower',icon:'🌻',target:8},
  {id:'fruit',name:'Mutated fruit',note:'A berry or tree fruit with a mutation',icon:'🍓',target:4}
];
export const CLUB_PRIZE={coins:450,egg:'hedgerow'};
export const SHINY_CHANCE=.01;
