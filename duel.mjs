import {spend,direct,clearOrder} from './campaign.mjs?v=city1'
// The host owns the clock and both armies. Guests send intentions, never game state.
export function command(g,id,msg){
  const p=g.players[id]
  if(!g.duel||g.over||!p?.alive||!Array.isArray(msg))return 0
  const [op,i,src]=msg
  if(op==='direct')return Number(direct(g,id,i))
  if(op==='cancel'){clearOrder(p);delete p.plan;p.next=g.t+3;return 1}
  if(op==='power')return Number(spend(g,id,i))
  if(op==='guard')return g.guard(id)
  if(op==='auto'&&typeof i==='boolean'){p.assist=i;p.next=g.t+.45;return 1}
  if(op==='half'&&typeof i==='boolean'){p.split=i;return 1}
  if(!Number.isInteger(i))return 0
  if(op==='buy')return Number(g.upgrade(id,i))
  if(!g.map.set.has(i))return 0
  if(op==='quick'){const n=g.quickOrder(id,i,src,msg[3]);if(n)clearOrder(p);return n}
  if(op==='follow'&&Number.isInteger(src)&&g.map.set.has(src))return g.follow(i,id,src)
  if(op==='train')return g.recruit(id,i)
  if(op==='gather')return g.gather(i,id)
  if(op==='hold'&&g.own[i]===id){p.next=g.t+5;return 1}
  if(op==='go'&&(src===-1||Number.isInteger(src)&&g.own[src]===id)){
    const old=g.half
    try{g.half=!!p.split;const n=g.launch(i,id,src);if(n)clearOrder(p);return n}finally{g.half=old}
  }
  return 0
}
export function duelFrame(g,events){
  const {players,t,own,arm,marches,frenzy,winner,over,region}=g
  return {type:'frame',acc:g.acc.map(n=>Math.round(n*1000)/1000),players,t,own,arm,marches,frenzy,winner,over,region,events}
}
export function receiveFrame(g,f,seat=1){
  const valid=id=>Number.isInteger(id)&&id>=0&&id<g.players.length
  if(!valid(seat)||!seat)return false
  if(f.region!==g.region||f.t<g.t||f.t>g.limit||!Number.isFinite(f.t)||!Array.isArray(f.players)||f.players.length!==g.players.length||
    !f.players.every((p,i)=>p.id===i&&p.slot===i&&(p.objective==null||g.map.set.has(p.objective))&&(!p.waypoints||Array.isArray(p.waypoints)&&p.waypoints.length<=g.map.ids.length&&p.waypoints.every(j=>g.map.set.has(j)))&&(!p.plan||g.map.nb[p.plan.source]?.includes(p.plan.target))&&Number.isInteger(p.lands)&&Number.isInteger(p.took)&&Number.isInteger(p.hero)&&(!p.route||Array.isArray(p.route))&&(!p.chain||Number.isInteger(p.chain)&&Number.isFinite(p.last))&&(!p.rushUntil||Number.isFinite(p.rushUntil))&&g.world.cards[p.code]?.hero===p.hero&&g.map.set.has(p.capital)&&(!p.alive||g.map.set.has(p.home))&&p.level?.length===3&&p.level.every(v=>Number.isInteger(v)&&v>=0&&v<=4)&&Number.isFinite(p.coins))||
    f.own?.length!==g.own.length||f.arm?.length!==g.arm.length||!g.map.ids.every(i=>(f.own[i]===-1||valid(f.own[i]))&&Number.isInteger(f.arm[i])&&f.arm[i]>0&&f.arm[i]<=99)||
    !Array.isArray(f.marches)||!f.marches.every(m=>valid(m.p)&&g.map.set.has(m.at)&&m.path?.length&&m.path.every(i=>g.map.set.has(i))&&Number.isInteger(m.n)&&Number.isFinite(m.k))||
    (f.over&&!valid(f.winner)))return false
  for(const k of ['players','t','own','arm','marches','frenzy','winner','over'])g[k]=f[k]
  if(Array.isArray(f.acc)&&f.acc.length===g.acc.length&&f.acc.every(n=>Number.isFinite(n)&&n>=0&&n<=1))g.acc=f.acc.slice()
  g.human=seat;g.duel=true;g.queue=false;g.auto=g.me.assist;g.half=g.me.split
  g.combo=g.me.chain||0;g.lastCapture=g.me.last??-10
  if(g.own[g.selected]!==seat)g.selected=-1
  g.count();g.updateRegions()
  return true
}

// Short-lived 1v1 rooms. Use WebRTC when possible, encrypted MQTT otherwise.
// Neither discovery address includes the invitation code. No retained messages.
const enc=new TextEncoder(),dec=new TextDecoder()
export async function cipher(code){
  const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s+code)))
  const address=Array.from((await hash('wb3-address')).slice(0,16),v=>v.toString(16).padStart(2,'0')).join('')
  const key=await crypto.subtle.importKey('raw',await hash('wb3-key'),'AES-GCM',false,['encrypt','decrypt'])
  return {address,async seal(data){
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const result=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(data)))
    const bytes=new Uint8Array(result.byteLength+12);bytes.set(iv);bytes.set(new Uint8Array(result),12)
    return bytes
  },async read(bytes){
    if(bytes.length>64000)throw Error('Oversize')
    const payload=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},key,bytes.subarray(12))
    return JSON.parse(dec.decode(payload))
  }}
}
function script(name,file){
  if(window[name])return Promise.resolve()
  return new Promise((ok,no)=>{
    const el=document.createElement('script')
    el.src='https://cdn.jsdelivr.net/npm/'+file;el.onload=ok;el.onerror=no;document.head.append(el)
  })
}
export function linkRoom(code,host,onReady,onOpen,onMessage,onFail){
  let peer,client,closed=false,active,last=Date.now(),timer,other,seq=0,box,ready=false
  const token=crypto.randomUUID(),channels=[],brokers=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt']
  const stop=()=>{closed=true;clearInterval(timer);peer?.destroy();client?.end(true)}
  const fail=reason=>{if(!closed){stop();onFail(reason)}}
  const signal=()=>{if(host&&!closed&&!ready){ready=true;onReady()}}
  function add(name,write){
    const c={name,write,out:Promise.resolve(),incoming:Promise.resolve(),seen:0}
    channels.push(c)
    if(name==='relay')signal()
    if(!host)post(c,{type:'hello'})
    return c.reader=bytes=>{
      c.incoming=c.incoming.then(async()=>{
        if(closed||active&&active!==c)return
        const msg=await box.read(new Uint8Array(bytes))
        if(closed||msg.host===host||msg.to&&msg.to!==token||other&&msg.from!==other||msg.n<=c.seen)return
        const d=msg.data
        if(!active){
          if(d.type!==(host?'hello':'welcome'))return
          active=c;other=msg.from;last=Date.now()
          if(host)post(c,{type:'welcome'})
          onOpen()
        }
        if(c!==active)return
        c.seen=msg.n;last=Date.now()
        if(d.type==='hello'){if(host)post(c,{type:'welcome'});return}
        if(d.type==='bye')return fail('left')
        if(!['ping','welcome'].includes(d.type))onMessage(d)
      }).catch(()=>{})
    }
  }
  function post(c,data){
    const msg={n:++seq,host,from:token,to:other,data,ts:Date.now()}
    c.out=c.out.then(async()=>{if(!closed||data.type==='bye')c.write(await box.seal(msg))}).catch(()=>{})
  }
  const send=data=>{if(active&&!closed)post(active,data)}
  async function relay(){
    try{
      await script('mqtt','mqtt@5.10.4/dist/mqtt.min.js')
      if(active||closed||client)return
      const topic='wb3/'+box.address+'/',side=host?'a':'b'
      const connect=()=>{
        if(active||closed||!brokers.length)return
        const cl=client=window.mqtt.connect(brokers.shift(),{reconnectPeriod:0,connectTimeout:4500,clean:true})
        cl.on('error',()=>{})
        cl.on('close',()=>{if(cl===client&&!closed){if(active?.name==='relay')fail('left');else connect()}})
        cl.on('connect',()=>{
          cl.subscribe(topic+(host?'b':'a'),{qos:1},err=>{
            if(err||closed||active)return
            const read=add('relay',bytes=>cl.publish(topic+side,bytes,{qos:1,retain:false}))
            cl.on('message',(_,b)=>read(b))
          })
        })
      }
      connect()
    }catch{}
  }
  function attach(c){
    if(closed||active){c.close();return}
    let read
    c.on('open',()=>{
      if(closed||active){c.close();return}
      read=add('direct',bytes=>c.send(bytes.buffer))
    })
    c.on('data',bytes=>read?.(bytes))
    c.on('close',()=>{if(read&&active?.name==='direct'&&read===active.reader)fail('left')})
    c.on('error',()=>{})
  }
  async function setup(){
    box=await cipher(code)
    if(closed)return
    setTimeout(()=>{if(!closed&&!active)relay()},host?0:2800)
    try{
      await script('Peer','peerjs@1.5.5/dist/peerjs.min.js')
      if(closed||active)return
      const id='wb3-'+box.address
      peer=new window.Peer(host?id:undefined,{debug:0})
      peer.on('open',()=>{if(closed||active)return;if(host)signal();else attach(peer.connect(id,{reliable:true,serialization:'raw'}))})
      peer.on('connection',c=>{if(host)attach(c);else c.close()})
      peer.on('error',()=>{})
    }catch{}
  }
  setup().catch(()=>fail('link'))
  timer=setInterval(()=>{
    if(active){send({type:'ping'});if(Date.now()-last>25000)fail('timeout')}
    else if(Date.now()-last>(host&&ready?600000:33000))fail('timeout')
    else if(!host)for(const c of channels)post(c,{type:'hello'})
  },1700)
  return {host,send,get path(){return active?.name},close(){if(!closed){send({type:'bye'});closed=true;clearInterval(timer);setTimeout(stop,350)}}}
}

// A trusted invite room with a single authoritative host. Each direct channel
// owns one seat. The sender cannot choose a player ID in a command.
export function partyRoom(code,host,onReady,onRoster,onMessage,onFail,onDrop){
  let peer,closed=false,locked=false,seat=0,last=0,clock
  const links=new Map()
  const send=(data,to)=>{
    for(const [id,c] of links)if(c.open&&(to==null||to===id)){
      if(data.type==='frame'&&!data.over&&c.dataChannel?.bufferedAmount>96000)continue
      c.send(data)
    }
  }
  function close(){
    if(closed)return
    closed=true;clearInterval(clock);peer?.destroy();links.clear()
  }
  function fail(reason){if(!closed){close();onFail(reason)}}
  const roster=()=>{
    if(!host||closed||locked)return
    let i=0
    const peers=[...links.values()]
    links.clear()
    for(const c of peers){links.set(++i,c);c.send({type:'seats',id:i,count:peers.length+1})}
    onRoster(peers.length+1)
  }
  function attach(c){
    let dropped=false
    const drop=()=>{
      if(dropped||closed)return
      dropped=true
      if(!host)return fail('left')
      for(const [id,channel] of links)if(channel===c){
        links.delete(id)
        if(locked)onDrop(id)
        else roster()
        break
      }
    }
    c.on('close',drop);c.on('error',drop)
    c.on('open',()=>{
      if(closed||dropped||host&&(locked||links.size>=23)){c.close();return}
      links.set(host?links.size+1:0,c)
      roster()
    })
    c.on('data',data=>{
      if(closed||dropped||!data)return
      if(host){
        if(!locked||data.type!=='cmd')return
        for(const [id,ch] of links)if(ch===c){onMessage(data,id);break}
      }else if(!locked&&data.type==='seats'){
        if(!Number.isInteger(data.id)||data.id<1||data.id>=24)return
        seat=data.id;last=Date.now();onRoster(data.count)
      }else if(seat){
        if(data.type==='frame')locked=true
        onMessage(data)
      }
    })
  }
  async function setup(){
    await script('Peer','peerjs@1.5.5/dist/peerjs.min.js')
    const id='wb-party-'+(await cipher(code)).address
    if(closed)return
    peer=new window.Peer(host?id:undefined,{debug:0})
    peer.on('open',()=>{
      if(closed)return
      if(host){onReady();roster()}
      else attach(peer.connect(id,{reliable:true,serialization:'binary'}))
    })
    peer.on('connection',c=>{if(host)attach(c);else c.close()})
    peer.on('error',()=>{if(!locked&&!links.size)fail('link')})
  }
  setup().catch(()=>fail('link'))
  if(!host)clock=setTimeout(()=>{if(!last)fail('timeout')},25000)
  return {host,party:true,path:'direct',send,close,get seat(){return seat},
    lock(){if(!host||locked||!links.size)return 0;locked=true;return links.size+1}}
}
