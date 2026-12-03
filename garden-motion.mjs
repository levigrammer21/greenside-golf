// Each region is placed on the painted animal. Coordinates are relative to its atlas tile.
const part=(channel,x,y,rx,ry,dx,dy)=>({channel,x,y,rx,ry,dx,dy});
const head=(x,y,dx=.021,dy=.02)=>part('head',x,y,.27,.25,dx,dy);
const tail=(x,y,dx=.064,dy=.057)=>part('tail',x,y,.29,.31,dx,dy);
const wing=(x,y,dx,dy)=>part('wing',x,y,.39,.39,dx,dy);
const ear=(x,y,dx,dy)=>part('ear',x,y,.26,.26,dx,dy);
const foot=(x,y,other=false,dx=.062,dy=.038)=>part(other?'stepB':'stepA',x,y,.24,.24,dx,dy);
const fin=(x,y,dx,dy)=>part('fin',x,y,.32,.29,dx,dy);
const body=(x,y,dy=.013)=>part('breath',x,y,.4,.32,0,dy);
const rig=(style,facing,period,stride,...parts)=>({style,facing,period,stride,parts});

export const PET_MOTION={
  bee:rig('hover',1,125,12,wing(.27,.24,-.036,-.113),wing(.45,.16,.026,-.085),head(.72,.49),tail(.24,.66,-.027,.026)),
  rabbit:rig('hop',1,1470,23,ear(.43,.17,-.072,.042),ear(.6,.15,.035,.052),head(.64,.43,.025,.035),foot(.61,.83),foot(.39,.82,true),body(.49,.58)),
  snail:rig('glide',1,1860,8,ear(.87,.29,.067,.05),head(.79,.56,.073,-.025),tail(.2,.71,-.05,.013)),
  duck:rig('waddle',1,1140,13,head(.67,.24,.036,.044),tail(.22,.52),foot(.4,.84),foot(.64,.85,true),body(.48,.59)),
  frog:rig('hop',1,1690,27,head(.57,.34,.008,.035),foot(.25,.76,false,-.082,.044),foot(.72,.78,true,.067,.06),body(.53,.6,.026)),
  mouse:rig('scurry',1,1020,10,ear(.42,.26,.036,-.029),head(.68,.37,.036,.03),tail(.19,.54,.049,.056),foot(.43,.81),foot(.66,.82,true)),
  sparrow:rig('bird',1,1080,14,head(.74,.29,.046,.043),tail(.22,.3,-.019,.066),foot(.54,.85),foot(.73,.79,true)),
  ladybug:rig('hover',1,153,11,wing(.2,.37,-.037,-.088),wing(.86,.31,.033,-.094),head(.46,.58,.011,.017),foot(.51,.76),foot(.76,.7,true)),
  otter:rig('trot',-1,1510,14,head(.26,.34,-.06,.031),tail(.79,.69,.059,.062),foot(.27,.69,false,-.046),foot(.61,.7,true,-.045)),
  turtle:rig('lumber',1,1720,10,head(.83,.46,.07,.033),foot(.2,.66,false,.045,.028),foot(.41,.7,true,.05,.028),foot(.8,.64,false,.046,.03)),
  axolotl:rig('paddle',-1,1280,12,fin(.21,.37,-.036,-.07),fin(.52,.37,.055,-.058),head(.33,.51,-.022,.024),tail(.8,.29,-.077,.077),foot(.55,.73,true,-.039)),
  kingfisher:rig('flutter',-1,495,17,wing(.77,.22,.06,.15),tail(.67,.8,.047,.04),head(.32,.38,-.021,.023)),
  moth:rig('hover',1,426,13,wing(.21,.29,-.062,-.11),wing(.79,.32,.067,-.118),tail(.27,.77,.065,.061),body(.5,.46)),
  fox:rig('trot',1,1360,16,ear(.29,.25,-.05,.04),head(.51,.43,.043,.029),tail(.75,.59,.065,.09),foot(.34,.85),foot(.52,.87,true),body(.38,.62)),
  hedgehog:rig('scurry',-1,1560,10,head(.24,.5,-.051,.014),ear(.33,.34,.035,.017),foot(.25,.76,false,-.05),foot(.61,.78,true,-.055),body(.55,.46,.014)),
  bat:rig('hover',1,395,15,wing(.23,.46,-.05,-.132),wing(.81,.46,.047,-.141),ear(.47,.31,-.031,.04),ear(.65,.28,.025,.029)),
  owl:rig('bird',1,1490,12,head(.65,.32,.044,.034),ear(.42,.16,.041,.036),wing(.2,.62,-.04,-.057),foot(.49,.83),foot(.69,.83,true)),
  boar:rig('trot',1,1390,17,ear(.84,.2,.031,.035),head(.8,.46,.039,.045),tail(.17,.29,-.024,.062),foot(.17,.78),foot(.43,.78,true),foot(.69,.79)),
  deer:rig('trot',1,1250,20,head(.63,.28,.022,.035),ear(.48,.16,-.043,.031),foot(.27,.8,false,.08,.057),foot(.42,.82,true,.08,.05),foot(.62,.83,false,.081,.051)),
  raccoon:rig('trot',-1,1560,14,head(.28,.39,-.045,.036),ear(.4,.19,-.035,.037),tail(.83,.52,.064,.082),foot(.25,.8,false,-.052),foot(.47,.81,true,-.05)),
  flamingo:rig('waddle',1,1520,23,head(.63,.24,.056,.047),tail(.32,.52,-.036,.041),foot(.47,.86,false,.086,.044),foot(.58,.87,true,.093,.046)),
  snowcat:rig('trot',1,1440,17,ear(.7,.18,-.029,.034),head(.75,.34,.048,.023),tail(.25,.46,-.036,.073),foot(.29,.83),foot(.51,.86,true),foot(.79,.84)),
  firefly:rig('hover',1,145,12,wing(.25,.28,-.071,-.124),wing(.26,.52,-.053,.097),head(.72,.36,.026,.019),tail(.45,.71,-.058,.055)),
  koi:rig('paddle',1,810,16,fin(.28,.49,-.073,.082),fin(.32,.74,.081,.07),fin(.5,.29,.025,.043),head(.76,.46,.026,.035)),
  griffin:rig('glidewing',-1,620,19,wing(.68,.34,.044,-.131),ear(.33,.23,-.034,.024),head(.24,.42,-.027,.024),tail(.84,.66,.038,.058),foot(.29,.84,false,-.058),foot(.63,.83,true,-.062)),
  phoenix:rig('hover',1,695,18,wing(.19,.36,-.07,-.148),wing(.79,.35,.055,-.151),tail(.43,.74,.102,.055),head(.53,.31,.016,.025)),
  dragon:rig('trot',1,780,16,wing(.31,.34,-.045,-.105),wing(.81,.49,.042,-.067),head(.69,.39,.044,.023),tail(.26,.78,-.058,.075),foot(.43,.81),foot(.68,.75,true)),
  unicorn:rig('trot',-1,1400,22,head(.32,.34,-.037,.033),ear(.38,.25,.045,.059),tail(.79,.61,.063,.072),foot(.31,.83,false,-.077,.052),foot(.66,.82,true,-.072,.048)),
  moonhare:rig('hop',1,1640,23,ear(.31,.17,-.052,.074),ear(.27,.38,-.045,.077),head(.7,.32,.03,.032),tail(.24,.74,-.033,.049),foot(.54,.84),foot(.38,.84,true)),
  coconutcrab:rig('shuffle',1,1280,11,fin(.23,.58,-.072,-.082),fin(.74,.61,.062,.082),ear(.35,.26,-.044,.028),foot(.12,.65),foot(.87,.62,true),tail(.54,.76,.022,.024)),
  gingerhare:rig('hop',1,1480,22,ear(.46,.19,-.051,.064),ear(.61,.15,.047,.053),head(.65,.42,.027,.027),foot(.64,.85),foot(.39,.84,true)),
  snowturtle:rig('lumber',-1,1870,10,head(.19,.46,-.068,.021),foot(.2,.74,false,-.05,.027),foot(.44,.8,true,-.055,.025),foot(.8,.77,false,-.04,.027)),
  hollyfawn:rig('trot',1,1440,19,head(.61,.35,.051,.024),ear(.67,.16,.021,.045),tail(.25,.44,-.043,.04),foot(.27,.8),foot(.44,.84,true),foot(.62,.85)),
  northfox:rig('trot',-1,1630,18,ear(.23,.24,-.04,.041),head(.28,.37,-.05,.024),tail(.78,.51,.047,.108),tail(.55,.25,.047,.077),foot(.32,.84,false,-.051),foot(.58,.83,true,-.053))
};

const TAU=Math.PI*2;
export const newPetMotion=()=>({gait:0,pace:0,facing:null});
export function advancePetMotion(motion,rig,dx,dy,dt){
  if(!dt)return;
  const distance=Math.hypot(dx,dy);
  motion.gait=(motion.gait+distance/rig.stride*TAU)%TAU;
  const pace=Math.min(1,distance/(dt*.039));
  motion.pace+=(pace-motion.pace)*Math.min(1,dt/(pace>motion.pace?86:135));
  if(Math.abs(dx)>.35)motion.facing=Math.sign(dx);
}

export function petPose(rig,motion,t){
  const {gait,pace}=motion;
  const phase=t/rig.period*TAU;
  const wave=Math.sin(gait), opposite=-wave;
  const hover=rig.style==='hover'||rig.style==='flutter', glidewing=rig.style==='glidewing', paddle=rig.style==='paddle';
  // The flight stroke flexes the wings before the body rises.
  const wings=Math.sin(phase)*.76+Math.sin(phase*2+.4)*.24;
  const h=rig.style==='hop'?Math.max(0,-Math.cos(gait))**1.3*pace:
    rig.style==='trot'||rig.style==='scurry'?Math.abs(wave)*pace*.22:
    rig.style==='waddle'||rig.style==='bird'?Math.abs(wave)*pace*.12:0;
  const breathe=Math.sin(t/390+rig.period)*.44;
  return {
    facing:motion.facing===null?1:motion.facing*rig.facing,
    lift: hover?8+2.7*Math.sin(phase-.85):paddle?4+Math.sin(phase)*1.5:glidewing?pace*(5+2*Math.sin(phase-.85)):h*5.8,
    pitch:rig.style==='shuffle'?.062*wave*pace:rig.style==='waddle'?.08*wave*pace:
      rig.style==='hop'?Math.sin(gait-.2)*pace*-.079:paddle?Math.sin(phase)*.07:0,
    channels:{
      breath:breathe,
      head:Math.sin(t/(rig.period*.31)+rig.stride)*.56+wave*pace*.54,
      ear:Math.sin(t/(rig.period*.24)-.3)*.56+opposite*pace*.36,
      tail:Math.sin(t/(rig.period*.22)+.45)*.64+wave*pace*.41,
      fin:Math.sin(phase+1.2),
      wing:wings*(hover||glidewing?1:rig.style==='bird'?.4:.58),
      stepA:wave*pace,
      stepB:opposite*pace
    }
  };
}

const foliage={
  root:[.45,.052],berry:[.24,.054],vine:[.23,.055],bloom:[.12,.081],tree:[.19,.048]
};
export function branchBend(family,depth,time,phase,weather){
  if(!time)return 0;
  const [stem,flex]=foliage[family];
  if(depth<=stem)return 0;
  const tip=(depth-stem)/(1-stem);
  const breeze=Math.sin(time*.0024+phase-tip*.86)*.63+Math.sin(time*.0041+phase*.75-tip*1.5)*.37;
  return tip**1.65*flex*(breeze*weather+(weather-1)*.31);
}
