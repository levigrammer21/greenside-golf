const PREFERENCE='recclub:backyard:music';
const TRACK=new URL('./audio/light-on-the-creek.mp3',import.meta.url).href;

export function gardenMusic(){
  let enabled=true, player, started=false;
  try{enabled=localStorage.getItem(PREFERENCE)!=='off';}catch{}

  function play(){
    if(!enabled||document.hidden)return;
    if(!player){
      player=new Audio();
      player.preload='none';
      player.loop=true;
      player.src=TRACK;
    }
    if(!player.paused)return;
    player.play().then(()=>{started=true;},()=>{});
  }
  function toggle(){
    enabled=!enabled;
    try{localStorage.setItem(PREFERENCE,enabled?'on':'off');}catch{}
    if(enabled)play();
    else player?.pause();
  }
  function visibilityChanged(){
    if(document.hidden)player?.pause();
    else if(started)play();
  }
  function dispose(){
    if(!player)return;
    player.pause();
    player.removeAttribute('src');
    player.load();
    player=null;
  }
  return {enabled:()=>enabled,play,toggle,visibilityChanged,dispose};
}
