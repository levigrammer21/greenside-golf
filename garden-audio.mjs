const cues={
  plant:{notes:[[240,178,0,.17,.10,'triangle']],texture:[520,0,.15,.13]},
  water:{notes:[[518,368,0,.18,.07],[729,495,.10,.16,.052],[507,308,.21,.18,.04]],texture:[1770,0,.32,.21]},
  harvest:{notes:[[392,440,0,.15,.10,'triangle'],[587,587,.071,.22,.085],[784,784,.14,.24,.065]],texture:[1150,0,.13,.13]},
  rare:{notes:[[494,494,0,.24,.085],[659,659,.09,.26,.08],[988,988,.18,.29,.06],[1318,1318,.24,.32,.042]]},
  wonder:{notes:[[392,392,0,.33,.08],[587,587,.091,.37,.085],[784,784,.18,.39,.08],[1175,1175,.27,.44,.075],[1568,1568,.38,.5,.052],[2093,2093,.48,.45,.033]]},
  coins:{notes:[[770,770,0,.12,.09,'triangle'],[1155,1155,.07,.19,.075],[1575,1575,.12,.18,.034]]},
  buy:{notes:[[445,445,0,.12,.07,'triangle'],[594,594,.075,.14,.062]]},
  seed:{notes:[[587,587,0,.16,.08],[740,740,.07,.22,.07],[880,880,.14,.25,.05]],texture:[940,0,.1,.10]},
  hatch:{notes:[[349,349,0,.15,.072,'triangle'],[466,466,.085,.17,.075],[587,587,.17,.18,.067],
    [698,698,.25,.24,.065],[932,932,.33,.28,.047]],texture:[1200,.03,.11,.11]},
  breed:{notes:[[311,342,0,.22,.07,'triangle'],[466,466,.09,.17,.066],[587,587,.16,.23,.052]]},
  goods:{notes:[[328,272,0,.13,.065,'triangle'],[467,392,.064,.18,.075,'triangle']],texture:[800,.025,.14,.14]},
  lock:{notes:[[394,320,0,.085,.07,'triangle'],[523,523,.08,.11,.052]]},
  cast:{notes:[[290,170,.08,.19,.085]],texture:[1230,0,.23,.18]},
  bite:{notes:[[280,576,0,.13,.105,'triangle'],[498,682,.07,.10,.085]],texture:[970,0,.12,.14]},
  landed:{notes:[[330,480,0,.18,.091],[659,659,.076,.20,.079,'triangle'],[880,880,.16,.23,.071]],texture:[1480,0,.24,.2]},
  miss:{notes:[[317,228,0,.19,.064]],texture:[680,0,.13,.10]}
};

export function gardenAudio(enabled) {
  let context,bus,noise,starting;
  function prepare() {
    if(!enabled())return;
    try{
      if(!context){
        const Context=window.AudioContext||window.webkitAudioContext;
        if(!Context)return;
        context=new Context();
        bus=context.createGain();
        bus.gain.value=.55;
        bus.connect(context.destination);
      }
      if(context.state!=='running'&&!starting){
        starting=context.resume().catch(()=>{}).finally(()=>{starting=null;});
      }
      return starting;
    }catch{}
  }
  function mute(muted) {
    if(bus)bus.gain.setValueAtTime(muted?0:.55,context.currentTime);
  }
  function envelope(source,at,length,volume) {
    const gain=context.createGain();
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(volume,at+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,at+length);
    source.connect(gain).connect(bus);
  }
  function play(cue) {
    if(!enabled()||!cues[cue])return;
    const ready=prepare();
    if(context?.state==='running')return playNow(cue);
    if(ready)ready.then(()=>{
      if(context?.state==='running'&&enabled()&&document.visibilityState==='visible')playNow(cue);
    });
  }
  function playNow(cue) {
    const {notes,texture}=cues[cue];
    const now=context.currentTime+.012;
    for(const [from,to,delay,length,volume,shape='sine'] of notes){
      const at=now+delay,tone=context.createOscillator();
      tone.type=shape;
      tone.frequency.setValueAtTime(from,at);
      tone.frequency.exponentialRampToValueAtTime(to,at+length);
      envelope(tone,at,length,volume);
      tone.start(at);
      tone.stop(at+length);
    }
    if(texture){
      const [frequency,delay,length,volume]=texture, at=now+delay;
      if(!noise){
        noise=context.createBuffer(1,Math.ceil(context.sampleRate*.34),context.sampleRate);
        const samples=noise.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      }
      const source=context.createBufferSource(), filter=context.createBiquadFilter();
      source.buffer=noise;
      filter.type='bandpass';
      filter.frequency.value=frequency;
      filter.Q.value=.75;
      source.connect(filter);
      envelope(filter,at,length,volume);
      source.start(at);
      source.stop(at+length);
    }
  }
  function dispose() {
    if(!context)return;
    mute(true);
    context.close().catch(()=>{});
    context=null;
  }
  return {prepare,play,mute,dispose};
}
