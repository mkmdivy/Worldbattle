// Short UI and combat effects only. No backing track.
let ctx,fx,noise,read
export function initSound(settings){
  read=settings
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  try{
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    const out=ctx.createDynamicsCompressor()
    out.threshold.value=-14;out.ratio.value=5;out.connect(ctx.destination)
    fx=ctx.createGain();fx.gain.value=.65;fx.connect(out)
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1
    document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx.suspend().catch(()=>{});else ctx.resume().catch(()=>{})})
  }catch{}
}
export function duckVoice(){if(ctx&&fx)fx.gain.setTargetAtTime(read().fxLevel/240,ctx.currentTime,.02)}
let previous={}
export function playFx(name,pan=0){
  if(!ctx||!noise||!read().sound||document.hidden)return
  const now=ctx.currentTime
  fx.gain.setTargetAtTime(read().fxLevel/(window.speechSynthesis?.speaking?240:100),now,.016)
  if(now-(previous[name]??-1)<.065)return
  previous[name]=now
  const bus=ctx.createStereoPanner?.()||ctx.createGain()
  if(bus.pan)bus.pan.value=Math.min(.82,Math.max(-.82,pan))
  bus.connect(fx)
  const burst=(start,end,duration,volume,offset=0,q=1,rise=.003)=>{
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),t=now+offset
    source.buffer=noise;filter.type='bandpass';filter.Q.value=q
    filter.frequency.setValueAtTime(start,t);filter.frequency.exponentialRampToValueAtTime(end,t+duration)
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(volume,t+rise);amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
    source.connect(filter);filter.connect(amp);amp.connect(bus)
    source.start(t,Math.random()*.15);source.stop(t+duration+.01)
  }
  const thump=(amount,delay=0)=>{
    const o=ctx.createOscillator(),a=ctx.createGain(),t=now+delay
    o.frequency.setValueAtTime(205,t);o.frequency.exponentialRampToValueAtTime(43,t+.125)
    a.gain.setValueAtTime(amount,t);a.gain.exponentialRampToValueAtTime(.0001,t+.29)
    o.connect(a);a.connect(bus);o.start(t);o.stop(t+.3)
  }
  if(name==='breakthrough'||name==='chain'){
    const heavy=name==='breakthrough'
    thump(heavy?.72:.51);burst(4100,450,.19,.61);burst(540,115,.39,1.35,.034)
    burst(720,5800,.28,.28,.045,1.6,.072)
    if(heavy){thump(.38,.115);burst(1420,200,.58,.7,.095);burst(3900,870,.38,.27,.12,3)}
    for(let i=0;i<(heavy?9:4);i++)burst(2400+Math.random()*3500,1800,.13,.32,.11+Math.random()*.24,7)
  }else if(name==='block'){
    thump(.38);burst(480,130,.15,1.25)
    for(const f of [1720,2381,3820])burst(f,f*.91,.38,.58,.012,21)
  }else if(name==='hit'||name==='coin'||name==='clash'){
    thump(.55);burst(3300,340,.28,.7);burst(470,135,.44,1.3,.03)
    for(const f of [1717,2861,4317])burst(f,f*.94,.33,.32,.017,28)
    if(name==='coin')for(let i=0;i<3;i++)burst(4400+i*317,3910,.16,.28,.105+i*.047,11)
  }else if(name==='send'){
    burst(380,3100,.32,.29,0,1,.1);burst(2500,270,.34,.29,.085,1,.035);thump(.19,.13)
  }else if(name==='level'||name==='crown'){
    burst(520,3290,.54,.27,0,1,.19);thump(.32,.17)
    for(let i=0;i<7;i++)burst(3100+Math.random()*1800,3900,.22,.33,.14+Math.random()*.24,14)
  }else if(name==='support')burst(4300,730,.24,.14,0,1,.04)
  else {burst(1830,710,.07,.29);burst(560,320,.09,.38,.01)}
  setTimeout(()=>bus.disconnect(),1100)
}
