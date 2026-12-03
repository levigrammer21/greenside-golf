const arrangements={
  town:[[57,60,64,67],[53,57,60,65],[55,59,62,67],[52,55,59,64]],
  dungeon:[[45,52,57,60],[43,50,55,58],[41,48,53,57],[47,52,55,59]],
  battle:[[45,52,57,60],[48,55,60,63],[46,53,58,62],[44,51,56,59]],
  boss:[[39,46,51,54],[36,43,48,51],[37,44,49,52],[40,47,52,56]]
};
export class ForgeAudio{
  constructor(settings){
    this.settings=settings;this.scene='town';this.index=0;this.engine=null;this.timer=null;
  }
  unlock(){
    if(!this.engine&&globalThis.AudioContext)this.engine=new AudioContext();
    if(!this.engine)return;
    if(this.engine.state==='suspended')this.engine.resume().catch(()=>{});
    if(!this.timer)this.timer=setInterval(()=>this.playBeat(),500);
  }
  stop(){clearInterval(this.timer);this.timer=null;if(this.engine)this.engine.close().catch(()=>{});this.engine=null;}
  tone(note,delay,length,volume,type='triangle'){
    const a=this.engine;if(a?.state!=='running'||volume<=0)return;
    const at=a.currentTime+delay, o=a.createOscillator(), gain=a.createGain();
    o.frequency.value=440*2**((note-69)/12);o.type=type;
    gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.02);
    gain.gain.exponentialRampToValueAtTime(.001,at+length);
    o.connect(gain);gain.connect(a.destination);o.start(at);o.stop(at+length+.02);
  }
  playBeat(){
    if(document.hidden)return;
    const vol=this.settings('music')*.00055;
    const chord=arrangements[this.scene][Math.floor(this.index/4)%4], beat=this.index%4;
    this.tone(chord[beat]+(beat===3?12:0),0,.49,vol);
    if(beat===0)this.tone(chord[0]-12,0,.78,vol*.62,'sine');
    this.index++;
  }
  windup(kind,element){
    const vol=this.settings('sfx')*.00075;
    if(kind==='strike'){
      this.tone(37,0,.16,vol*.65,'triangle');
      return;
    }
    const pitch={Fire:52,Water:62,Nature:57,Earth:42,Lightning:69,Dark:47}[element]??54;
    this.tone(pitch,0,.24,vol*.58,'sine');
    this.tone(pitch+7,.11,.20,vol*.61,'triangle');
  }
  impact(kind,element){
    const vol=this.settings('sfx')*.001;
    if(kind==='miss'){this.tone(51,0,.14,vol*.55,'sine');return;}
    if(kind==='heal'||kind==='shield'){
      const notes=kind==='heal'?[65,69,74]:[48,60,67];
      notes.forEach((note,i)=>this.tone(note,i*.062,.28,vol*.66,'triangle'));
      return;
    }
    const notes={Fire:[43,34],Water:[61,47],Nature:[56,46],Earth:[38,28],Lightning:[75,51],Dark:[45,36]}[element]??[48,38];
    this.tone(notes[0],0,.14,vol*.58,element==='Lightning'?'square':'triangle');
    this.tone(notes[1],.035,.22,vol*.77,'sine');
    if(kind==='critical')this.tone(74,.085,.29,vol*.61,'triangle');
  }
  play(kind){
    const vol=this.settings('sfx')*.0011;
    const notes={click:[58],attack:[48,44],heal:[60,65,69],loot:[64,69,76],tame:[60,64,67,72],fusion:[53,60,65,74,77],miss:[42,41]}[kind]??[58];
    notes.forEach((note,i)=>this.tone(note,i*.065,.19,vol,kind==='attack'?'square':'triangle'));
  }
}
