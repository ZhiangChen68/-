// All sound is generated in this page, with a single graph for both vehicles.
// No audio context (or samples) is allocated until the user enables sound.
const clamp=(n,max=1)=>Math.max(0,Math.min(max,n));
const cues={
  relay:[[1490,.048,0]], release:[[984,.044,0]],
  start:[[102,.18,0],[184,.15,.08],[335,.28,.18]],stop:[[244,.15,0],[152,.15,.05]],door:[[122,.12,0],[78,.15,.044]],
  gate:[[659,.087,0],[988,.15,.068]],
  win:[[523,.23,0],[659,.23,.11],[784,.26,.22],[1047,.52,.34]],
  mode:[[440,.16,0],[659,.32,.096]]
};

function createGraph(ctx){
  const gain=(to,volume=0)=>{
    const g=ctx.createGain();
    g.gain.value=volume;
    g.connect(to);
    return g;
  };
  const out=gain(ctx.destination);
  const driving=gain(out);

  // Single looping white noise bed split into exhaust, wind, and tyre bands.
  const noiseBuffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*3.47),ctx.sampleRate);
  const data=noiseBuffer.getChannelData(0);
  let seed=96838;
  for(let i=0;i<data.length;i++){
    seed=Math.imul(seed,16807)>>>0;
    data[i]=seed/2147483648-1;
  }
  const noise=ctx.createBufferSource();
  noise.buffer=noiseBuffer;
  noise.loop=true;
  function band(type,freq,q){
    const vol=gain(driving);
    const f=ctx.createBiquadFilter();
    f.type=type;
    f.frequency.value=freq;
    f.Q.value=q;
    noise.connect(f);
    f.connect(vol);
    return {level:vol.gain,freq:f.frequency};
  }
  const air=band('lowpass',420,.55), rumble=band('bandpass',145,1.3);
  const slide=band('bandpass',1850,1.7);
  const rain=band('bandpass',2600,.62),spray=band('highpass',4100,.5),wipe=band('bandpass',580,2.1);
  // Short, irregular impacts over the continuous sound of rainfall, synthesized
  // once and looped. The loop duration differs from the wind noise bed.
  const patter=gain(driving),drops=ctx.createBufferSource()
  const rainBuffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*5.3),ctx.sampleRate)
  const wet=rainBuffer.getChannelData(0)
  for(let i=0;i<690;i++){
    const j=Math.floor(Math.random()*(wet.length-ctx.sampleRate*.047))
    const frequency=(380+Math.random()**2*3200)*2*Math.PI
    const strength=.04+Math.random()**4*.58
    for(let k=0;k<ctx.sampleRate*.039;k++){
      const sec=k/ctx.sampleRate
      wet[j+k]+=strength*Math.sin(frequency*sec*(1+6*sec))*Math.exp(-sec*168)
    }
  }
  drops.buffer=rainBuffer;drops.loop=true;drops.connect(patter);drops.start()
  noise.start();

  // The low harmonics give the coupe its engine note; rotor blade tones are
  // slightly detuned so that the propellers beat against one another.
  function tone(harmonics,hz,to=driving){
    const vol=gain(to);
    const osc=ctx.createOscillator();
    const imag=Float32Array.from([0,...harmonics]);
    osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(imag.length),imag));
    osc.frequency.value=hz;
    osc.connect(vol);
    osc.start();
    return {level:vol.gain,freq:osc.frequency};
  }
  const motor=tone([.48,1,.20,.4,.18,.07,.05,.12,.04,.036,.06],28);
  const intake=tone([.55,.27,.13,.09,.03,.025],109);
  const rotor=tone([.66,.95,.18,.31,.21,.05,.12],47);
  const hub=tone([.52,.68,.16,.05,.13,.04,.02],50);
  const flutter=tone([.65,.22],17,rumble.level);
  const rubber=tone([.9,.10,.03],885);
  // Two reeds with a bright attack. Reuse the voices even for rapid taps.
  const horn=[tone([1,.75,.42,.59,.21,.24,.13,.09,.07],400,out),
              tone([1,.61,.53,.41,.24,.15,.12,.08],500,out)];
  const peerHorn=[tone([1,.69,.53,.29,.11],400),tone([1,.61,.46,.23],500)]
  return {out,driving,air,rumble,slide,motor,intake,rotor,hub,flutter,rubber,horn,peerHorn,
          rain,spray,wipe,patter:patter.gain};
}

export function makeAudio(){
  let ctx=null, g, enabled=false, sleeping=true, idleTimer=0;
  let tick=0, elapsed=0, lastBump=-1;

  function enable(on){
    enabled=!!on;
    if(!ctx && !enabled) return false;
    clearTimeout(idleTimer);
    try {
      if(!ctx || ctx.state==='closed'){
        const Context=window.AudioContext || window.webkitAudioContext;
        if(!Context) return enabled=false;
        ctx=new Context();
        g=createGraph(ctx);
        lastBump=-1;
      }
      if(enabled){
        if(ctx.state!=='running') ctx.resume().catch(()=>{});
      }else{
        idleTimer=setTimeout(()=>{
          if(!enabled && ctx?.state==='running')ctx.suspend().catch(()=>{});
        },180);
      }
      g.out.gain.setTargetAtTime(enabled ? .58 : 0,ctx.currentTime,.024);
      return enabled;
    }catch{
      ctx?.close().catch(()=>{});
      ctx=null;
      return enabled=false;
    }
  }

  function update(dt,p,paused,env,first=false){
    if(!ctx || !enabled || ctx.state==='closed')return;
    const now=ctx.currentTime;
    if(sleeping!==!!paused){
      sleeping=!!paused;
      g.driving.gain.setTargetAtTime(sleeping?0:1,now,.027);
      tick=1;
    }
    if(sleeping || !p)return;
    elapsed+=dt;
    tick+=dt;
    if(tick<.022)return;
    tick=0;
    const set=(param,value,tau=.065)=>param.setTargetAtTime(value,now,tau);
    const q=p.partner
    const near=q?.horn&&!q.paused&&!p.indoor?clamp(1-Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)/100):0
    g.peerHorn.forEach(({level,freq},i)=>{
      if(near)set(freq,q.car.horn[i],.012)
      set(level,near*.093,.023)
    })
    const flying=p.kind==='air', v=Math.abs(p.speed||0);
    const load=clamp(p.throttle||0), boost=p.boost?1:0, turn=clamp(Math.abs(p.steer||0));
    const wind=clamp(v/65), lift=clamp(Math.abs(p.vy||0)/12);
    const rainfall=(env?.rain??0)*(env?.sheltered?.18:1)
    const swish=first&&!flying?(env?.sweep??0):0
    set(g.rain.freq,first?1420:2680,.12)
    set(g.rain.level,rainfall*(first?.068:.105),.19)
    set(g.patter,rainfall*(first?.145:.093),.14)
    set(g.spray.level,flying?0:(env?.wet??0)*wind*(first?.018:.038),.11)
    set(g.wipe.level,swish*.082,.031)
    set(g.wipe.freq,380+swish*500,.04)
    set(g.air.level,.021+.24*wind**1.45+.08*boost+(flying ? .045 : 0),.16);
    set(g.air.freq,270+wind*1280+boost*970,.15);

    const rpm=clamp((p.rpm-900)/((p.car?.redline??9100)-900));
    const electric=p.car?.ev,off=flying||p.engine===false;
    // Four-stroke firing frequency. Keep the strongest body resonance
    // an octave below it, with a brighter pulse from the intake.
    const firing=p.car?.cylinders?Math.max(900,p.rpm)*p.car.cylinders/120:0
    const hz=electric?65+rpm*285:firing?firing*.5:(27+rpm*86+Math.sin(7*elapsed)*.5)*(p.car?.tone??1);
    set(g.motor.freq,hz,.075);
    set(g.motor.level,off?0:electric?.019*load+.012*rpm:.072+load*.080+rpm*.04);
    set(g.intake.freq,firing?firing*(p.car.cylinders===8?1.502:2.003):hz*4.013,.075);
    set(g.intake.level,off?0:electric?.009*load+.01*boost:.007+.028*load+.021*boost);
    const skid=flying?0:clamp((v-5)/16)*clamp((turn-.64)*.90+(p.brake ? .46+.36*turn : 0));
    set(g.slide.level,.33*skid,.035);
    set(g.rubber.level,.026*skid*skid,.044);
    set(g.rubber.freq,788+turn*145+wind*171+40*Math.sin(elapsed*23),.032);

    const rpmAir=43+wind*20+load*5+lift*12+boost*6;
    const active=flying && !p.landed && (p.y>.2 || v>.5 || lift>.1 || load>.1);
    const power=flying?(active?1:.44):0;
    set(g.rotor.freq,rpmAir+.6*Math.sin(elapsed*3.2));
    set(g.hub.freq,rpmAir*1.045+.43*Math.sin(elapsed*3.9));
    set(g.rotor.level,power*(.085+lift*.04));
    set(g.hub.level,power*.068);
    set(g.rumble.freq,flying?365+wind*220:102+rpm*115);
    set(g.rumble.level,flying ? .38*power : off ? 0 : electric?.04*wind+.055*load:.095+load*.25);
    set(g.flutter.freq,rpmAir*.38);
    set(g.flutter.level,power*.19);
  }

  let hornStart=0;
  function horn(pitches,immediate=false){
    if(!ctx || !enabled || ctx.state==='closed')return;
    const now=ctx.currentTime;
    if(pitches)hornStart=now;
    g.horn.forEach(({level,freq},i)=>{
      if(pitches || immediate)level.cancelScheduledValues(now);
      if(pitches){
        const hz=pitches[i];
        freq.setValueAtTime(hz*1.025,now);
        freq.setTargetAtTime(hz,now,.014);
        level.setTargetAtTime(i ? .14 : .17,now,.006);
      }else{
        // Preserve even taps shorter than a render frame. Interruptions bypass the minimum.
        level.setTargetAtTime(0,immediate ? now : Math.max(now,hornStart+.085),.010);
      }
    });
  }

  function ping(type){
    if(!ctx || !enabled || ctx.state==='closed')return;
    const now=ctx.currentTime;
    const bump=type==='bump';
    if(bump){
      if(now-lastBump<.22)return;
      lastBump=now;
    }
    const notes=bump?[[156,.15,0]]:cues[type];
    if(!notes)return;
    for(const [hz,duration,delay] of notes){
      const osc=ctx.createOscillator(), vol=ctx.createGain();
      const start=now+delay;
      osc.type=bump?'triangle':'sine';
      osc.frequency.setValueAtTime(hz,start);
      if(bump)osc.frequency.exponentialRampToValueAtTime(38,start+duration);
      vol.gain.setValueAtTime(0,start);
      vol.gain.linearRampToValueAtTime(bump ? .31 : type==='relay'||type==='release'?.043:.112,start+.009);
      vol.gain.exponentialRampToValueAtTime(.0001,start+duration);
      osc.connect(vol);
      vol.connect(g.out);
      osc.start(start);
      osc.stop(start+duration+.012);
      osc.onended=()=>{osc.disconnect();vol.disconnect();};
    }
  }
  return {enable,update,ping,horn};
}
