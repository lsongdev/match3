// Original, synthesized effects. No audio files, network requests or game-engine dependencies.
const semitone=(base,n)=>base*2**(n/12);
const note=(frequency,start,duration,volume=.18,type='sine',end=frequency)=>({frequency,start,duration,volume,type,end});
const phrase=(base,steps,spacing=.065,duration=.13,volume=.17)=>steps.map((n,i)=>note(semitone(base,n),i*spacing,duration,volume,'sine'));

export function soundPattern(name,event={}){
  const combo=Math.max(1,Math.min(7,event.combo||1));
  const root=semitone(523.25,(combo-1)*2);
  switch(name){
    case 'select':return [note(660,0,.065,.09,'sine',820)];
    case 'swap':return [note(400,0,.09,.10,'triangle',620)];
    case 'undo':return [note(350,0,.14,.12,'triangle',180)];
    case 'clear':{
      const tones=phrase(root,combo===1?[0,7]:[0,4,7,12],.045,.13);
      if(event.damaged?.length)tones.push(note(180,0,.11,.13,'triangle',75));
      if(event.triggered?.length||event.tool==='bomb'){
        tones.push(note(130,0,.22,.21,'triangle',40),note(220,.02,.15,.11,'sawtooth',55));
        if(event.triggered?.some(t=>t.type==='rainbow'))tones.push(...phrase(root,[0,4,7,11,12,16],.035,.13,.10));
      }else if(event.created?.length)tones.push(...phrase(root,[7,12,16],.06,.16,.12));
      else if(event.tool==='hammer')tones.push(note(230,0,.09,.14,'triangle',90));
      return tones;
    }
    case 'shuffle':return phrase(392,[0,5,2,9,12],.045,.10,.10);
    case 'tool':return phrase(440,[0,7],.04,.09,.09);
    case 'hint':return phrase(740,[0,4],.08,.12,.08);
    case 'win':return [...phrase(523.25,[0,4,7,12],.105,.28,.16),note(523.25,.42,.45,.12),note(659.25,.42,.45,.10),note(783.99,.42,.45,.10),note(1046.5,.42,.45,.12)];
    case 'lose':return phrase(440,[0,-3,-7],.16,.22,.12);
    default:return [];
  }
}

export function createAudio({Context=globalThis.AudioContext||globalThis.webkitAudioContext,storage,volume=.65}={}){
  let enabled=true,ctx=null,master=null,pending=null,primed=false;
  const voices=new Set();
  try{enabled=storage?.getItem('match3.sound.v1')!=='off';}catch{}
  function stop(){
    pending=null;
    for(const osc of voices){try{osc.stop();}catch{}}
    voices.clear();
  }
  function setEnabled(value){
    enabled=!!value;
    try{storage?.setItem('match3.sound.v1',enabled?'on':'off');}catch{}
    if(!enabled)stop();
    if(master&&ctx)master.gain.setValueAtTime(enabled?volume:0,ctx.currentTime);
    return enabled;
  }
  function flush(){
    if(!enabled||ctx?.state!=='running'||!pending)return;
    const effect=pending;pending=null;
    if(Date.now()-effect.time<750)play(effect.name,effect.event);
  }
  function unlock(){
    if(!enabled||!Context)return Promise.resolve(false);
    try{
      if(!ctx||ctx.state==='closed'){
        ctx=new Context();
        master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);
        primed=false;
        ctx.addEventListener?.('statechange',flush);
      }
      // Prime the output with a silent buffer inside the gesture itself.
      if(!primed&&ctx.createBuffer&&ctx.createBufferSource){
        const source=ctx.createBufferSource();
        source.buffer=ctx.createBuffer(1,1,ctx.sampleRate||44100);
        source.connect(master);source.onended=()=>source.disconnect();source.start(0);
        primed=true;
      }
      if(ctx.state==='running'){flush();return Promise.resolve(true);}
      // Do not reuse a pending resume promise: WebKit can leave it unresolved
      // when the original gesture did not grant activation.
      return Promise.resolve(ctx.resume()).then(()=>{flush();return ctx.state==='running';},()=>false);
    }catch{return Promise.resolve(false);}
  }
  function play(name,event){
    if(!enabled||!ctx)return false;
    if(ctx.state!=='running'){pending={name,event,time:Date.now()};return false;}
    const pattern=soundPattern(name,event);
    try{
      const now=ctx.currentTime;
      for(const n of pattern){
        if(voices.size>=48)break;
        const t=now+n.start,osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type=n.type;
        osc.frequency.setValueAtTime(n.frequency,t);
        osc.frequency.exponentialRampToValueAtTime(n.end,t+n.duration);
        gain.gain.setValueAtTime(.0001,t);
        gain.gain.exponentialRampToValueAtTime(n.volume,t+.008);
        gain.gain.exponentialRampToValueAtTime(.0001,t+n.duration);
        osc.connect(gain);gain.connect(master);
        voices.add(osc);
        osc.onended=()=>{voices.delete(osc);osc.disconnect();gain.disconnect();};
        osc.start(t);osc.stop(t+n.duration+.015);
      }
      return pattern.length>0;
    }catch{return false;}
  }
  return {get enabled(){return enabled;},get ready(){return ctx?.state==='running';},setEnabled,unlock,play,stop};
}
