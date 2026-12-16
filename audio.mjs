// Recorded CC0 sounds from Kenney. See CREDITS.md for performers and licensing.
import {cues} from './cues.mjs?v=sprint1'
let ctx,read,fx,voice,clip,loading,current,duckUntil=0
const recent=new Map(),index=new Map()
let bytes
export function preloadAudio(){
  if(!bytes)bytes=fetch('art/battle.mp3').then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).catch(()=>{bytes=null;return null})
  return bytes
}
export function initSound(settings){
  read=settings
  try{
    if(!ctx){
      ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
      fx=ctx.createGain();voice=ctx.createGain()
      const out=ctx.createDynamicsCompressor()
      out.threshold.value=-12;out.ratio.value=5;out.attack.value=.004
      fx.connect(out);voice.connect(out);out.connect(ctx.destination)
      document.addEventListener('visibilitychange',()=>{
        if(document.hidden){stopVoice();ctx.suspend().catch(()=>{})}
        else ctx.resume().catch(()=>{})
      })
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
    if(!clip&&!loading)loading=preloadAudio().then(b=>b&&ctx.decodeAudioData(b.slice(0))).then(b=>clip=b).catch(()=>null).finally(()=>loading=null)
    mix()
  }catch{}
}
function choose(key,list){
  const n=((index.get(key)??Math.floor(Math.random()*list.length))+1)%list.length
  index.set(key,n);return list[n]
}
export function mix(){
  if(!ctx||!fx)return
  const p=read(),t=ctx.currentTime
  fx.gain.setTargetAtTime(p.sound?p.fxLevel/100*(t<duckUntil?.46:1):0,t,.035)
  voice.gain.setTargetAtTime(p.sound&&p.speech?p.voiceLevel/100:0,t,.025)
}
export function stopVoice(){
  serial++
  if(current){current.stop();current=null}
  duckUntil=0;mix()
}
export function duckVoice(){if(ctx){duckUntil=ctx.currentTime+1.4;mix();setTimeout(mix,1450)}}
function sample(name,gain,delay=0,pan=0,spoken=false){
  if(!clip||!cues[name])return
  const [offset,length]=cues[name],t=ctx.currentTime+delay
  const source=ctx.createBufferSource(),amp=ctx.createGain()
  source.buffer=clip
  const speed=spoken?1:.956+Math.random()*.086
  source.playbackRate.value=speed
  amp.gain.setValueAtTime(gain,t);amp.gain.setTargetAtTime(0,t+Math.max(.01,length/speed-.025),.006)
  source.connect(amp)
  if(spoken)amp.connect(voice)
  else if(ctx.createStereoPanner){
    const p=ctx.createStereoPanner();p.pan.value=Math.max(-.8,Math.min(.8,pan))
    amp.connect(p);p.connect(fx)
  }else amp.connect(fx)
  source.start(t,offset,length)
  return source
}
const lines={intro:['ready'],attack:['go','war_go_go_go'],capture:['war_target_engaged'],alarm:['war_look_out'],rush:['hurry_up'],win:['you_win'],lose:['you_lose'],power:['power_up'],level:['level_up']}
const announcer={
  intro:['prepare_yourself','begin'],royale:['survival_mode','prepare_yourself'],
  attack:['fight'],power:['combo'],rush:['sudden_death','final_round'],
  win:['winner','you_win'],lose:['game_over']
}
let serial=0
export async function voiceCue(cue,hero,force=false){
  if(!ctx)return false
  const id=++serial
  if(!clip)await loading
  if(!clip||id!==serial||document.hidden||!read().sound||!read().speech)return false
  if(current&&!force)return false
  stopVoice()
  const actor=[1,5,9,15,17,21,23,25,27,30].includes(hero)?'Female':'Male'
  const arena=read().voiceMode==='arena'
  const key=arena&&cue==='alarm'?'arena_'+actor:
    arena&&announcer[cue]?'arena_'+choose('arena_'+cue,announcer[cue]):
    actor+'_'+choose(cue,lines[cue]||lines.intro)
  duckUntil=ctx.currentTime+cues[key][1]+.1;mix()
  const src=current=sample(key,.82,.055,0,true)
  src.onended=()=>{if(current===src){current=null;duckUntil=0;mix()}}
  return true
}
export function playFx(name,pan=0){
  if(!ctx||!clip||!read().sound||document.hidden)return
  const now=ctx.currentTime
  if(now-(recent.get(name)??-1)<(name==='support'?.22:.06))return
  recent.set(name,now);mix()
  const play=(file,gain,offset=0)=>sample(file,gain,offset,pan)
  const metal=()=>choose('metal',['impactMetal_light_000','impactMetal_light_003','metalClick'])
  const boot=()=>choose('grass',['footstep_grass_000','footstep_grass_001','footstep_grass_002'])
  const coins=()=>choose('coins',['handleCoins','handleCoins2'])
  switch(name){
    case 'send':
      play(choose('fabric',['cloth1','cloth2']),.38)
      play(boot(),.32,.055);play(boot(),.24,.19);play(boot(),.18,.346);break
    case 'block':case 'hit':
      play(choose('plate',['impactPlate_medium_001','impactPlate_medium_002']),.64)
      play(choose('wood',['impactWood_heavy_001','impactWood_heavy_003']),.59,.024);break
    case 'coin':case 'chain':case 'breakthrough':
      play(choose('punch',['impactPunch_heavy_000','impactPunch_heavy_001']),.73)
      play(metal(),.34,.028)
      if(name!=='coin')play(choose('slice',['knifeSlice','knifeSlice2']),.39,.012)
      if(name==='breakthrough')play('impactSoft_heavy_001',.75,.086)
      play(coins(),name==='coin'?.28:.49,.125);break
    case 'support':play(choose('air',['knifeSlice','knifeSlice2']),.16);break
    case 'level':case 'crown':play('metalClick',.43);play(coins(),.53,.036);break
    case 'book':play('bookFlip1',.56);break
    default:play('click_002',.24)
  }
}
