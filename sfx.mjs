// Short, non-musical mechanical and impact sounds, made on demand.
let ctx,noise,bus
const last=new Map()
export function unlock(){
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)()
   bus=ctx.createDynamicsCompressor()
   bus.threshold.value=-16;bus.connect(ctx.destination)
   noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
   const a=noise.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
 }catch{}
}
export function sound(id,enabled=true){
 if(!enabled||!noise||ctx.state!=='running'||document.hidden)return
 const now=ctx.currentTime,combat=typeof id==='number'
 if(now-(last.get(id)??-1)<(combat?.24:.065))return
 last.set(id,now)
 function layer(from,to,len,vol,offset=0,q=1){
  const at=now+offset,g=ctx.createGain(),f=ctx.createBiquadFilter(),src=ctx.createBufferSource()
  src.buffer=noise;f.type='bandpass';f.Q.value=q
  f.frequency.setValueAtTime(from,at);f.frequency.exponentialRampToValueAtTime(to,at+len)
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.005);g.gain.exponentialRampToValueAtTime(.0001,at+len)
  src.connect(f);f.connect(g);g.connect(bus);src.start(at,Math.random()*.15,len)
 }
 switch(id){
  case 0:layer(3100,380,.24,.31);layer(850,220,.09,.43);break
  case 1:layer(3900,260,.38,.48,0,7);layer(680,6000,.22,.21,.03,4);break
  case 2:layer(320,48,.65,1.3);layer(1800,90,.33,.32);break
  case 'hit':layer(1150,210,.13,.24);break
  case 'loss':layer(1200,80,.72,.68);layer(450,60,.62,.75,.12);break
  case 'up':layer(360,5700,.49,.6,0,2);layer(4300,800,.36,.46,.17,6);layer(310,90,.4,.96,.17);break
  case 'take':layer(600,150,.36,.8);layer(6000,2200,.31,.39,.07,4);layer(1800,5500,.38,.31,.14);break
  default:layer(1800,420,.1,.34);layer(420,130,.13,.44)
 }
}
