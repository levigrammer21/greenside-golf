// Each row names the pairings between its base creature and those below it
// in the Sanctuary roster. Pairing IDs remain independent of display names.
const names = [
  // Cinderkit
  'Hearthshell|Saffrontail|Torchsnarl|Furnacekit|Steampelt|Kilnfin|Firequill|Thawtail|Geyserfox|Brushfire Boar|Coaljack|Sporecinder|Flamesickle|Ashhart|Clinkerpelt|Emberclack|Sootpinion|Coal Prism|Obsidian Fox|Flashfur|Cindermidge|Thunderbrush|Static Coal|Firebolt Kestrel|Hushcoal|Candlejackal|Marrowfox|Duskflicker|The Last Hearth',
  // Kilnback
  'Silk Kiln|Bellowshell|Shrineback|Steamreef|Inletkiln|Potter’s Crane|Porcelain Whorl|Boilercoil|Kilnbristle|Rabitile|Mosskiln|Forgeclippers|Claybranch Tortoise|Clinker Roller|Crucible Crab|Kilnbeak|Furnace Sentinel|Basalt Furnace|Static Kiln|Copperflue|Thunderglaze|Ion Crucible|Rooftop Raptor|Ashen Pangolin|Coffin Kiln|Ossuary Shell|Sootmuzzle|Midnight Chimney',
  // Saffermoth
  'Singeveil|Temple Wick|Steamwing|Satin Ray|Saffron Crane|Frostwick|Emberribbon|Cinderhide|Lantern Hare|Saffron Spore|Candleblades|Lanternhart|Emberfelt|Charwing Crab|Kindle Owl|Sunstone Moth|Obsidian Lace|Filament Cat|Saffron Arc|Copperhorn|Aurora Bell|Stormsilk Kite|Gloamveil|Ribbonmoth|Saffron Shroud|Hushwing|Sunless Wick',
  // Flarejaw
  'Sunfurnace|Cloudjaw|Steam Ray|Cinderbill|Glaciermaw|Boilerjaw|Brushburn Tusk|Emberfoot|Sporemaw|Scorchreaper|Cinderbough Drake|Magma Scales|Furnace Claw|Emberbeak Drake|Prismjaw|Blackfire Basilisk|Arcjaw|Flare Needle|Thundersnout|Plasma Maw|Stormjaw Kite|Oven Shade|Effigy Drake|Cinderbones|Hellglow Hound|Hollow Furnace',
  // Pyrepillar
  'Steam Font|The Floating Hearth|Coalspire Heron|Thawing Shrine|Geyserwyrm|Burning Brushhenge|Hearthhare|Spore Reliquary|Furnace Harvester|Crown of Coals|Pillarback|Firepot Claw|Shrine Owl|Lantern Monolith|Walking Volcano|Spark Shrine|Arcobelisk|Thundermantle|Plasma Pillar|Tempest Belfry|Ash Casket|Tallow Totem|Ossuary Flame|Night Pyre|The Cold Pyre',
  // Rillfin
  'Velvet Otter|Ford Guide|Ice Paddle|Reedcoil|Otterroot|Clover Paddle|River Morel|Sluice Sickle|Reedhart|Pebblepaddle|Rockpool Snap|Ford Sentinel|River Geode|Silt Basilisk|Rillvolt|Holdfasteel|Floodhorn|Tide Bell|Sluice Kite|Rillshelter|Drowned Ribbon|Rill Rook|Fordhound|Deep Lantern',
  // Velvetide
  'Mantle Crane|Frost Sail|Velvet Coil|Bogmantle|Poolhopper|Spore Sail|Tidesickle|Tidelace Stag|Shingle Ray|Tideclasp|Nightreef Owl|Pearl Prism|Reefback|Static Velvet|Skimwing|Soft Thunder|Capacitor Ray|Riptide Kite|Driftveil|Mourning Sail|Bone Manta|Drowned Shadow|The Lanternfish',
  // Poolstilt
  'Icereed|Current Needle|Marsh Tusk|Reedjack|Morel Stilt|Sedge Harvester|Willow Crane|Flint Toe|Pool Pincer|Quarry Heron|Glimmerbeak|Basalt Stilt|Reedflash|Cattail Arc|Storm Stilts|Static Ibis|Windseam Heron|Umbra Ibis|Wicker Stilt|Bone Crane|Gloam Plume|Candle Crake',
  // Icewhorl
  'Rimecoil|Frostbristle|Hailjack|Snowmorel|Sickle Shell|Frostbough|Hailback|Rime Clasp|Icepinion|Ice Lens|Glacierback|Ice Spark|Frostwing Loop|Sleethorn|Static Glacier|Iceglass Kite|Permafurl|Winter Wicker|Frost Ossuary|Whorlstalker|Winter Light',
  // Brinegar
  'Brinebristle|Undertow Jack|Siltmorel|Brine Sickle|Kelp Crown|Brineplate|Tidecrusher|Riptide Owl|Salt Geode|Obsidian Eel|Coilmane|Eelwire|Thunderwake|Salt Capacitor|Brine Kite|Ebbscale|Salt Effigy|Wreck Ribs|Brine Stalker|Lamplure',
  // Mosskin
  'Clover Tusk|Bogrind|Hedge Scythe|Boughboar|Cairn Tusk|Quarry Bristle|Mossquill|Stonebrush|Briar Bastion|Briarvolt|Thistle Current|Thunder Tusk|Hedgebell|Kitebristle|Hedgehush|Moss Effigy|Bramble Bones|Dusktusk|Hedgelight',
  // Cloverjack
  'Capjack|Shearfoot|Hedgehopper|Flintfoot|Cloverclack|Meadow Beak|Prism Jack|Stonejack|Shockhopper|Voltage Leap|Thunderfoot|Static Clover|Skyjack|Jackfold|Ribbon Hare|Wishbone Hare|Duskjack|Candle Leap',
  // Morelume
  'Spore Shear|Orchard Morel|Quarry Cap|Mushclasp|Orecap Owl|Glimmer Morel|Stonecap|Sparksprout|Lantern Gnat|Thunder Cap|Spore Capacitor|Skymorel|Umbrella Shade|Mourning Morel|Gravecap|Sporehound|Hollow Morel',
  // Sicklewing
  'Orchard Shears|Razorflint|Quarry Reaper|Slatewing Reaper|Prism Shear|Basalt Reaper|Live Sickle|Wirecut|Thundershear|Ion Shears|Knife Kite|Foldscythe|Wicker Sickle|Bone Reaper|Shadeblades|Hollow Sickle',
  // Arborant
  'Cairn Crown|Rootclamp|Orchard Owl|Crystal Orchard|Basalt Orchard|Live Bough|Copper Branch|Stormhart|Hanging Bells|Canopy Kite|Duskbough|Orchard Wight|Antler Rook|Gloamhart|The Lantern Orchard',
  // Flintlet
  'Cliff Pincer|Flintfeather|Geode Roller|Basalt Curl|Sparkstone|Fulgur Roller|Rumble Flint|Ion Flint|Falcon Flint|Flintfold|Flint Effigy|Flint Ossuary|Stone Stalker|Flint Lantern',
  // Shalesnap
  'Quarry Clasp|Prismclaw|Basalt Pincer|Copperclack|Arc Clasp|Faultjaw Ram|Ion Claw|Skysnap|Gloampincer|Wicker Crab|Marrow Claw|Shadowclack|Lightless Claw',
  // Orebeak
  'Lensowl|Basalt Pinion|Glimmerwhisker|Orewing Loop|Stormbeak Owl|Cloud Ore|Rivetowl|Night Quarry Owl|Wicker Owl|Ossuary Owl|Gloam Pinion|Lantern Owl',
  // Geodeye
  'Basalt Colossus|Static Facet|Geode Circuit|Thunder Lens|Prism Bell|Sky Prism|Dusk Geode|Wicker Lens|The Bone Lens|Gloam Prism|The Hollow Lens',
  // Basalisk
  'Lightning Basalt|Fulgurglass|Thundercrag|Plasma Spire|Storm Monolith|Basalt Fold|Wicker Monolith|Marrow Monolith|Nightstone Basilisk|The Black Lighthouse',
  // Joltvane
  'Wirewhisker|Thunder Lynx|Plasma Purr|Cloudcat|Shade Whisker|Wicker Whisker|Wishbone Cat|Stormstalker|Nightwire Lantern',
  // Voltmidge
  'Copper Ram|Loop Bell|Rivetwing|Hush Circuit|Wickwire|Skeletal Filament|Night Arc|The Quiet Circuit',
  // Thunderib
  'Capacitor Ram|Tempest Horn|Foldhorn|Wicker Horn|Thunder Skeleton|Nightstampede|The Storm Lantern',
  // Ionling
  'Sky Capacitor|Shade Jelly|Tallow Bell|Marrow Bell|Gloam Glow|Void Bell',
  // Skyrivet
  'Night Rivet|Wicker Kestrel|Bone Kite|Gloam Raptor|Lamplight Kite',
  // Umbuckle
  'Wickerfold|Gravecurl|Shadow Scale|Lanternfold',
  // Wickerwight
  'Ribbon Rook|Dusk Effigy|Hushwick',
  // Ribrook
  'Marrow Hound|Ossuary Lantern',
  // Gloamstalker
  'Darkwatch Hound'
].map(row => row.split('|'));

export function hybridNames(base) {
  if (base.length !== names.length + 1 || names.some((row, i) => row.length !== base.length - i - 1)) {
    throw new Error('A hybrid naming row does not cover its base pairings.');
  }
  return Object.fromEntries(names.flatMap((row, i) => row.map((name, j) => [
    [base[i].id, base[i + j + 1].id].sort().join('~'), name
  ])));
}
