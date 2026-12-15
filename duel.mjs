// The host owns the clock and both armies. Guests send intentions, never game state.
export function command(g,id,msg){
  const p=g.players[id]
  if(!g.duel||g.over||!p?.alive||!Array.isArray(msg))return 0
  const [op,i,src]=msg
  if(op==='auto'&&typeof i==='boolean'){p.assist=i;p.next=g.t+.45;return 1}
  if(op==='half'&&typeof i==='boolean'){p.split=i;return 1}
  if(!Number.isInteger(i))return 0
  if(op==='buy')return Number(g.upgrade(id,i))
  if(!g.map.set.has(i))return 0
  if(op==='train')return g.recruit(id,i)
  if(op==='gather')return g.gather(i,id)
  if(op==='hold'&&g.own[i]===id){p.next=g.t+5;return 1}
  if(op==='go'&&(src===-1||Number.isInteger(src)&&g.own[src]===id)){
    const old=g.half
    try{g.half=!!p.split;return g.launch(i,id,src)}finally{g.half=old}
  }
  return 0
}
export function duelFrame(g,events){
  const {players,t,own,arm,marches,frenzy,winner,over,region}=g
  return {type:'frame',players,t,own,arm,marches,frenzy,winner,over,region,events}
}
export function receiveFrame(g,f){
  if(f.region!==g.region||f.t<g.t||f.t>g.limit||!Number.isFinite(f.t)||!Array.isArray(f.players)||f.players.length!==2||
    !f.players.every((p,i)=>p.id===i&&p.slot===i&&g.world.cards[p.code]?.hero===p.hero&&g.map.set.has(p.capital)&&(!p.alive||g.map.set.has(p.home))&&p.level?.length===3&&p.level.every(v=>Number.isInteger(v)&&v>=0&&v<=4)&&Number.isFinite(p.coins))||
    f.own?.length!==g.own.length||f.arm?.length!==g.arm.length||!g.map.ids.every(i=>[-1,0,1].includes(f.own[i])&&Number.isInteger(f.arm[i])&&f.arm[i]>0&&f.arm[i]<=99)||
    !Array.isArray(f.marches)||!f.marches.every(m=>[0,1].includes(m.p)&&g.map.set.has(m.at)&&m.path?.length&&m.path.every(i=>g.map.set.has(i))&&Number.isInteger(m.n)&&Number.isFinite(m.k))||
    (f.over&&![0,1].includes(f.winner)))return false
  for(const k of ['players','t','own','arm','marches','frenzy','winner','over'])g[k]=f[k]
  g.human=1;g.duel=true;g.queue=false;g.auto=g.me.assist;g.half=g.me.split
  g.combo=g.me.chain||0;g.lastCapture=g.me.last??-10
  if(g.own[g.selected]!==1)g.selected=-1
  g.count();g.updateRegions()
  return true
}

export function linkRoom(code,host,onReady,onOpen,onMessage,onFail){
  let peer,conn,closed=false,connected=false,last=Date.now(),timer
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('worldbattle-duel-'+code):null
  const token=crypto.randomUUID()
  let other=null,local=false
  const stop=()=>{closed=true;clearInterval(timer);channel?.close();conn?.close();peer?.destroy()}
  const send=data=>{
    if(closed)return
    if(local)channel.postMessage({from:token,to:other,data})
    else if(conn?.open)conn.send(data)
  }
  const fail=reason=>{if(!closed){stop();onFail(reason)}}
  const open=()=>{connected=true;last=Date.now();onOpen()}
  const message=data=>{
    if(!data||closed)return
    last=Date.now()
    if(data.type==='bye')return fail('left')
    if(data.type!=='ping')onMessage(data)
  }
  if(channel){
    channel.onmessage=({data:m})=>{
      if(closed||m.from===token||m.to&&m.to!==token)return
      if(host&&m.hello&&!connected&&!conn){
        local=true;other=m.from;channel.postMessage({from:token,to:other,accept:true});open()
      }else if(!host&&m.accept&&!connected){local=true;other=m.from;open()}
      else if(local&&other===m.from)message(m.data)
    }
    if(!host)channel.postMessage({from:token,hello:true})
  }
  const attach=c=>{
    if(closed||connected||conn){c.close();return}
    conn=c
    c.on('open',()=>{if(!closed&&!local)open()})
    c.on('data',d=>{if(!local)message(d)})
    c.on('close',()=>{if(!local)fail('left')})
    c.on('error',()=>{if(!local)fail('link')})
  }
  timer=setInterval(()=>{
    if(connected){send({type:'ping'});if(Date.now()-last>22000)fail('timeout')}
    else if(Date.now()-last>(host?600000:35000))fail('timeout')
  },2500)
  async function connect(){
    try{
      if(!window.Peer)await new Promise((resolve,reject)=>{
        const s=document.createElement('script')
        s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'
        s.onload=resolve;s.onerror=reject;document.head.append(s)
      })
      if(closed||local)return
      const id='wb-duel-2-'+code
      peer=new window.Peer(host?id:undefined,{debug:0})
      peer.on('open',()=>{if(!closed&&!local){if(host)onReady();else attach(peer.connect(id,{reliable:true,serialization:'json'}))}})
      peer.on('connection',c=>{if(host)attach(c);else c.close()})
      peer.on('error',()=>{if(!connected)fail('link')})
    }catch{if(!closed&&!local)fail('relay')}
  }
  setTimeout(connect,host?0:450)
  return {host,send,close(){if(!closed){send({type:'bye'});stop()}}}
}
