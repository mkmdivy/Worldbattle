import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
const root=new URL(existsSync(new URL('../dist/engine.mjs',import.meta.url))?'../dist/':'../',import.meta.url)
const {Match,MODES,RARES,realms,lottery,prepareBoard,makeRegion,stackType,GRACE,HARD,cost}=await import(new URL('engine.mjs',root))
const data=n=>JSON.parse(readFileSync(new URL('data/'+n+'.json',root),'utf8'))
const w=prepareBoard(data('board'),data('map'),data('voices'))
const seeded=(seed=12)=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const match=(opts={})=>new Match(w,{spawn:126,...opts},seeded())
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' differs from '+b)
const snapshot=g=>JSON.parse(JSON.stringify(g.snapshot()))

test('The world map includes named Seoul and Rome tiles, voices and 32 illustrations',()=>{
  assert.equal(w.cells.length,238)
  assert.equal(w.cells[126].code,'KR')
  assert.equal(w.cells[93].code,'IT')
  assert.equal(w.cells[72].cont,2)
  assert.equal(realms.length,32)
  assert.equal(new Set(realms.map(h=>h[3]+'/'+h[4])).size,32)
  const codes=new Set([...w.origins.map(t=>t.code),...Object.keys(RARES),...w.cells.map(t=>t.code)])
  for(const code of codes){
    const c=w.cards[code]
    assert.ok(c.voice?.[1],code)
    assert.ok(realms[c.hero][6].split(' ').includes(code),code)
  }
})
test('All seven regions are connected with symmetric playable edges',()=>{
  assert.equal(Object.keys(MODES).length,7)
  for(const key of Object.keys(MODES)){
    const r=makeRegion(w,key),seen=new Set([r.ids[0]])
    for(const i of seen)for(const j of r.nb[i]){
      assert.ok(r.set.has(j)&&r.nb[j].includes(i))
      seen.add(j)
    }
    assert.equal(seen.size,r.ids.length)
    assert.equal(r.goal,Math.ceil(.6*r.ids.length))
    assert.ok(r.weights.every(o=>o.weight>0&&r.set.has(o.i)))
  }
})
test('Land-area draw favors large areas and includes all five super nations',()=>{
  const rng=seeded(4573),r=makeRegion(w,'world'),counts={}
  for(let i=0;i<100000;i++){
    const v=lottery(r,rng)
    assert.ok(r.set.has(v.i))
    counts[v.code]=(counts[v.code]||0)+1
  }
  const rare=Object.keys(RARES).reduce((a,c)=>a+counts[c],0)
  assert.ok(rare>390&&rare<610)
  assert.ok(counts.RU>counts.CA&&counts.CA>counts.IN&&counts.IN>counts.KR)
  for(const [idx,code] of r.rare.entries()){
    const draws=[.00001,(idx+.5)/r.rare.length]
    assert.deepEqual(lottery(r,()=>draws.shift()),{code,i:RARES[code]})
  }
})
test('Champion can pick a tile or get exactly double the recruitment rate',()=>{
  const a=match(),b=match({bonus:'double'})
  assert.equal(a.me.home,126)
  assert.equal(a.me.code,'KR')
  near(b.rate(126),a.rate(126)*2)
  assert.equal(b.players[1].boost,false)
  for(const spawn of [203,219,237]){
    const g=match({spawn})
    assert.equal(g.me.lands,3)
    assert.equal(g.me.total,30)
  }
})
test('Production, recruitment and upgrades respect resource and stack caps',()=>{
  const g=match(),p=g.me,i=p.home
  const base=g.rate(i)
  assert.equal(g.upgrade(p.id,0),true)
  near(g.rate(i),1.2*base)
  assert.equal(p.coins,15)
  assert.equal(g.upgrade(p.id,0),false)
  assert.equal(g.recruit(p.id,i),0)
  p.coins=1000
  assert.equal(g.recruit(p.id,i),8)
  assert.equal(p.coins,982)
  g.arm[i]=98
  assert.equal(g.recruit(p.id,i),1)
  assert.equal(g.recruit(p.id,i),0)
  assert.equal(g.recruit(p.id,g.players[1].home),0)
  assert.equal(g.arm[i],HARD)
  for(let k=0;k<3;k++)assert.ok(g.upgrade(0,0))
  assert.equal(cost(p,0),Infinity)
  assert.equal(g.upgrade(0,0),false)
})
test('A shield permits friendly gathering, blocks hostile entry, and expires',()=>{
  const g=match(),home=g.me.home
  assert.equal(g.protectedFrom(home,0),false)
  assert.equal(g.protectedFrom(home,1),true)
  const sent=g.gather(home)
  assert.equal(sent,10)
  assert.ok(g.marches.every(m=>m.path.at(-1)===home))
  assert.equal(g.gather(home),0)
  g.t=GRACE
  assert.equal(g.protectedFrom(home,1),false)
  for(let i=0;i<60;i++)g.advance(.08)
  assert.equal(g.arm[home],28)
  assert.equal(g.marches.length,0)
})
test('Half sends, illegal paths and serialized marches preserve troop totals',()=>{
  const g=match(),home=g.me.home
  g.half=true
  const j=g.map.nb[home].find(i=>g.own[i]===-1)
  assert.equal(g.launch(g.players[1].home,0,home),0)
  assert.equal(g.launch(j,0,home),9)
  g.advance(.22);g.count()
  assert.equal(g.me.total,30)
  assert.equal(g.arm[home],9)
  const saved=snapshot(g),copy=Match.restore(w,saved,seeded())
  assert.ok(copy)
  assert.deepEqual(snapshot(copy),snapshot(g))
  assert.equal(Match.restore(w,{version:3}),null)
  for(const change of [s=>s.marches[0].path=[],s=>s.arm[home]=NaN,s=>s.players[0].hero=120,s=>s.cd=null,s=>s.human=12]){
    const broken=snapshot(g);change(broken.state)
    assert.equal(Match.restore(w,broken),null)
  }
})
test('Forts, mines, archers and commanders affect the simulation',()=>{
  const g=match(),p=g.me
  const target=w.cells.find(t=>t.spec==='fort'&&g.own[t.id]===-1).id
  assert.equal(stackType(w,target,12),2)
  near(g.strength(target,0,10)[1],g.arm[target]*1.23)
  near(g.income({...p,mines:p.mines+1})-g.income(p),.21)
  const tower=w.cells.find(t=>t.spec==='range'&&g.own[t.id]===-1).id
  assert.equal(stackType(w,tower,15),1)
  const next=g.map.nb[tower][0]
  g.own[tower]=0;g.arm[tower]=15;g.cd[tower]=0
  g.own[next]=1;g.arm[next]=5;g.rng=()=>0
  g.support(tower,0,.1)
  assert.equal(g.arm[next],4)
  g.cd[tower]=1;g.support(tower,0,.5)
  near(g.cd[tower],.375)
})
test('Capturing a capital transfers territory and removes its outstanding marches',()=>{
  const g=match({slots:[0,1]}),loser=g.players[1],dest=loser.home
  g.t=GRACE+1
  assert.ok(g.gather(dest,1)>0)
  g.battle({p:0,n:90,at:g.me.home},dest);g.count()
  assert.equal(loser.alive,false)
  assert.equal(loser.lands,0)
  assert.ok(!g.marches.some(m=>m.p===1))
  g.step(.08)
  assert.ok(g.over&&g.winner===0)
})
test('Spectator queue is opt-in. Endgame acceleration and timer settle once',()=>{
  const g=match({watch:true}),h=g.players[0].home
  assert.equal(g.queue,false);assert.equal(g.human,-1)
  g.queue=true;g.players[0].upgradeAt=g.limit+1
  const events=[];g.emit=e=>events.push(e.type)
  const base=g.rate(h)
  g.t=g.limit*.8;g.step(.08)
  assert.ok(g.frenzy);near(g.rate(h),base*1.7)
  assert.ok(Match.restore(w,snapshot(g)).queue)
  g.t=g.limit-.05;g.step(.08);g.step(.08)
  assert.equal(g.remaining,0)
  assert.equal(events.filter(x=>x==='finish').length,1)
  assert.equal(g.winner,g.ranks[0].id)
})
test('Manual control disables auto launches while recruiting continues',()=>{
  const g=match()
  g.auto=false;const start=g.me.total
  for(let i=0;i<210;i++)g.step(.08)
  assert.ok(g.me.total>start&&!g.marches.some(m=>m.p===0))
  assert.equal(g.me.took,0)
  g.auto=true;g.step(.08)
  assert.ok(g.marches.some(m=>m.p===0))
})
for(const [idx,region] of Object.keys(MODES).entries()){
  test('Full bot match terminates with consistent ownership on '+region,()=>{
    const g=new Match(w,{region,watch:true,diff:['normal','hard','easy'][idx%3]},seeded(113+idx))
    let frames=0
    while(!g.over&&frames++<Math.ceil(g.limit/.16)+2){
      g.step(.16)
      if(frames%100===0){
        assert.ok(g.live.every(p=>g.own[p.home]===p.id))
        assert.ok(g.map.ids.every(i=>g.arm[i]>=1&&g.arm[i]<=HARD&&(g.own[i]===-1||g.players[g.own[i]].alive)))
        assert.ok(g.marches.every(m=>m.n>0&&m.path.length&&g.players[m.p].alive))
      }
    }
    assert.ok(g.over&&g.t<=g.limit)
    assert.equal(g.winner,g.ranks[0].id)
    assert.ok(g.live.length===1||g.t===g.limit||g.ranks[0].lands>=g.map.goal)
  })
}
const {command,duelFrame,receiveFrame}=await import(new URL('duel.mjs',root))
test('Private duel keeps both views synchronized and prevents cross-seat moves',()=>{
  const host=match({region:'europe',slots:[0,1],duel:true}),guest=match({region:'europe',slots:[0,1],duel:true})
  const copy=()=>assert.ok(receiveFrame(guest,structuredClone(duelFrame(host,[]))))
  copy()
  assert.equal(guest.human,1)
  assert.equal(command(host,1,['train',host.me.home]),0)
  assert.equal(command(host,1,['go',host.me.home,host.me.home]),0)
  assert.equal(command(host,1,['buy',0]),1)
  assert.equal(command(host,1,['half',true]),1)
  assert.equal(command(host,1,['auto',false]),1)
  const target=host.map.nb[guest.me.home].find(i=>host.own[i]===1)
  assert.equal(command(host,1,['go',target,guest.me.home]),9)
  assert.equal(host.half,false)
  for(let i=0;i<220;i++)host.step(.08)
  copy()
  assert.equal(guest.auto,false);assert.equal(guest.half,true)
  assert.deepEqual(guest.me.level,[1,0,0]);assert.equal(guest.me.took,0)
  assert.equal(command(host,1,['auto',true]),1)
  while(!host.over)host.step(.08)
  copy()
  assert.deepEqual(guest.own,host.own)
  assert.deepEqual(guest.arm,host.arm)
  assert.equal(guest.winner,host.winner)
})
test('Room encryption rejects wrong invites and tampered packets',async()=>{
  const {cipher}=await import(new URL('duel.mjs',root))
  const a=await cipher('TESTROOM22'),b=await cipher('TESTROOM22'),c=await cipher('TESTROOM23')
  const payload={type:'cmd',args:['train',126]}
  const sealed=await a.seal(payload)
  assert.deepEqual(await b.read(sealed),payload)
  await assert.rejects(c.read(sealed))
  sealed[18]^=1
  await assert.rejects(b.read(sealed))
})
test('Manual captures reward unique tiles, expire, and accelerate only issued marches',()=>{
  const g=match(),p=g.me
  const ids=g.map.ids.filter(i=>g.own[i]===-1)
  g.t=2
  for(let n=0;n<8;n++){
    const {chain,bonus,gold}=g.reward({p:0,auto:false},ids[n])
    assert.equal(chain,n+1)
    assert.equal(bonus,Math.min(n,3))
    assert.equal(gold,[0,0,6,0,12,0,0,20][n])
    assert.deepEqual(g.reward({p:0},ids[n]),{})
    g.t+=.5
  }
  assert.equal(p.best,8);assert.equal(p.coins,78)
  assert.deepEqual(g.reward({p:0,auto:true},ids[9]),{})
  const j=g.map.nb[p.home][0]
  assert.ok(g.move(p.home,j,0,2));assert.ok(g.marches.at(-1).rush)
  assert.ok(g.move(p.home,j,0,2,true));assert.equal(g.marches.at(-1).rush,false)
  g.advance(.1);near(g.marches[0].k/g.marches[1].k,1.5)
  const copy=Match.restore(w,snapshot(g))
  assert.equal(copy.me.best,8)
  copy.t+=5;copy.step(.08);assert.equal(copy.combo,0);assert.equal(copy.me.best,8)
  assert.equal(copy.reward({p:0},ids[0]).chain,1)
})
test('Same-tick arrivals combine without double captures or leaving ghost troops',()=>{
  const g=match()
  const t=g.map.ids.find(i=>g.own[i]===-1&&g.map.nb[i].length>1)
  const [a,b]=g.map.nb[t]
  g.own[a]=g.own[b]=0;g.arm[a]=g.arm[b]=6;g.arm[t]=6
  const log=[];g.emit=e=>log.push(e)
  assert.equal(g.move(a,t,0,5),true);assert.equal(g.move(b,t,0,5),true)
  g.advance(4)
  assert.equal(g.own[t],0)
  assert.equal(g.marches.length,0)
  assert.equal(log.filter(e=>e.type==='capture').length,1)
  assert.equal(log.at(-1).sent,10)
})
test('Online combo and rush belong to the correct participant',()=>{
  const h=match({slots:[0,1],duel:true}),g=match({slots:[0,1],duel:true})
  const ids=h.map.ids.filter(i=>h.own[i]===-1)
  for(const i of ids.slice(0,3))h.reward({p:1},i)
  assert.equal(h.combo,0)
  assert.ok(receiveFrame(g,structuredClone(duelFrame(h,[]))))
  assert.equal(g.me.chain,3);assert.equal(g.me.rushUntil,6)
  assert.equal(g.combo,3)
})
test('Streak window tightens at milestones but rush lasts the full six seconds',()=>{
  const g=match(),p=g.me
  for(const i of g.map.ids.slice(0,3))g.reward({p:0},i)
  g.t=3.24;g.step(.005);assert.equal(p.chain,3)
  g.step(.02);assert.equal(p.chain,0)
  assert.ok(p.rushUntil>g.t)
  assert.equal(g.reward({p:0},g.map.ids[0]).chain,1)
  assert.equal(p.best,3)
})
test('Follow-up dispatches survivors only after capture and keeps one home',()=>{
  const g=match(),p=g.me
  const i=g.map.nb[p.home].find(j=>g.own[j]===-1)
  const k=g.map.nb[i].find(j=>g.own[j]===-1)
  g.arm[i]=1;g.arm[k]=1
  assert.ok(g.launch(i,0,p.home))
  assert.equal(g.followSource(k,0),i)
  assert.equal(g.follow(k),-2)
  assert.equal(g.follow(k),-1)
  assert.equal(p.plan,undefined)
  g.follow(k)
  const h=Match.restore(w,snapshot(g),seeded())
  for(let n=0;n<14;n++)h.step(.08)
  assert.equal(h.own[i],0);assert.equal(h.arm[i],1);assert.equal(h.me.plan,undefined)
  assert.ok(h.incoming(k,0)>0)
  for(let n=0;n<14;n++)h.step(.08)
  assert.equal(h.own[k],0);assert.equal(h.me.best,2)
})
test('Repelled squads cannot launch queued moves, including across player seats',()=>{
  const g=match({duel:true,slots:[0,1]}),p=g.me
  const i=g.map.nb[p.home].find(j=>g.own[j]===-1)
  const k=g.map.nb[i].find(j=>g.own[j]===-1)
  g.arm[i]=90;g.launch(i,0,p.home)
  assert.equal(command(g,1,['follow',k,i]),0)
  assert.equal(command(g,0,['follow',k,i]),-2)
  for(let n=0;n<16;n++)g.step(.08)
  assert.equal(g.own[i],-1);assert.equal(g.incoming(k,0),0)
  assert.equal(p.plan,undefined)
})

const royaleSlots=Array.from({length:24},(_,i)=>i)
test('Royale spreads 24 capitals, persists and ends on survival or timeout',()=>{
  const g=match({slots:royaleSlots})
  assert.equal(g.live.length,24)
  assert.equal(new Set(g.players.map(p=>p.home)).size,24)
  assert.equal(g.map.goal,g.map.ids.length)
  const copy=Match.restore(w,structuredClone(g.snapshot()),seeded())
  assert.ok(copy.royale)
  assert.equal(copy.map.goal,g.map.goal)
  while(!copy.over)copy.step(.16)
  assert.ok(copy.live.length===1||copy.remaining===0)
  assert.equal(copy.winner,copy.ranks[0].id)
})
test('All 23 guest views accept the host, preserve seat authority and stay in sync',()=>{
  const opts={slots:royaleSlots,duel:true,humans:24}
  const host=match(opts),guest=match(opts)
  for(let id=1;id<24;id++){
    assert.equal(command(host,id,['train',host.me.home]),0)
    assert.equal(command(host,id,['buy',0]),1)
    assert.ok(receiveFrame(guest,structuredClone(duelFrame(host,[])),id))
    assert.equal(guest.me.id,id)
    assert.equal(guest.me.level[0],1)
  }
  assert.equal(receiveFrame(guest,duelFrame(host,[]),24),false)
  for(let i=0;!host.over;i++){
    host.step(.16)
    if(i%100===0||host.over){
      assert.ok(receiveFrame(guest,structuredClone(duelFrame(host,[])),23))
      assert.deepEqual(host.own,guest.own)
    }
  }
  assert.equal(host.winner,guest.winner)
})
test('Between 80ms simulation steps marches advance smoothly and remote jitter cannot reverse them',async()=>{
  const {marchProgress,marchRate}=await import(new URL('engine.mjs',root))
  const g=match(),at=g.me.home,m={uid:1,p:0,at,path:[g.map.nb[at][0]],k:0}
  const rate=marchRate(g,m),history=new Map()
  for(let i=0;i<30;i++){
    const t=i/60,step=Math.floor(t/.08)*.08
    m.k=step*rate
    near(marchProgress(g,m,t*1000,t-step,history),t*rate)
  }
  g.duel=true;g.human=1;g.frameAt=0;m.k=0
  let previous=0
  for(let now=0;now<600;now+=16){
    if(now%160===0){g.frameAt=now;m.k=Math.max(0,now-90)*rate/1000}
    const k=marchProgress(g,m,now,0,history)
    assert.ok(k>=previous&&k<=1)
    previous=k
  }
})
test('Recorded bank has non-overlapping speech and foley cues',async()=>{
  const {cues}=await import(new URL('cues.mjs',root))
  assert.equal(Object.keys(cues).length,53)
  let end=0
  for(const [offset,len] of Object.values(cues)){
    assert.ok(offset>end&&len>0)
    end=offset+len
  }
  assert.ok(end<43.55)
})
test('Party compacts waiting seats, locks the roster, and reports the correct departed seat',async()=>{
  const {partyRoom}=await import(new URL('duel.mjs',root))
  const {EventEmitter}=await import('node:events')
  const old=globalThis.window
  let host,ready
  const started=new Promise(resolve=>ready=resolve)
  class Peer extends EventEmitter{
    constructor(){super();host=this;queueMicrotask(()=>this.emit('open'))}
    destroy(){}
  }
  globalThis.window={Peer}
  const sizes=[],commands=[],drops=[]
  const room=partyRoom('RABCDEFGHJ',true,ready,n=>sizes.push(n),(d,id)=>commands.push(id),assert.fail,id=>drops.push(id))
  const join=()=>{
    const c=Object.assign(new EventEmitter(),{open:true,send(data){this.last=data},close(){this.open=false;this.emit('close')}})
    host.emit('connection',c);c.emit('open');return c
  }
  try{
    await started
    const a=join(),b=join(),c=join()
    b.close()
    assert.equal(c.last.id,2)
    assert.equal(room.lock(),3)
    assert.equal(join().open,false)
    c.emit('data',{type:'cmd',id:1})
    a.close()
    c.emit('data',{type:'cmd',id:0})
    assert.deepEqual(commands,[2,2])
    assert.deepEqual(drops,[1])
    assert.deepEqual(sizes,[1,2,3,4,3])
  }finally{room.close();globalThis.window=old}
})
test('World renderer reuses a stable board and draws all faction sprites inside the atlas',async()=>{
  const drawCalls=[],troops=[]
  const noop=()=>{}
  const canvasContext=new Proxy({
    drawImage(img,...args){if(args.length===4&&img.width===128&&img.height===128)troops.push(img);if(args.length===8){assert.ok(args[0]>=0&&args[1]>=0&&args[0]+args[2]<=img.width&&args[1]+args[3]<=img.height);drawCalls.push(img)}},
    createLinearGradient:()=>({addColorStop:noop}),measureText:()=>({width:8})
  },{get:(o,k)=>o[k]??noop})
  const canvas=()=>({width:1200,height:800,getContext:()=>canvasContext})
  globalThis.Path2D=class{moveTo(){}lineTo(){}quadraticCurveTo(){}closePath(){}}
  globalThis.document={createElement:canvas}
  try{
    const {BattleMap,ART}=await import(new URL('map.mjs',root))
    for(const k of ['kingdoms','captains','legends','units','icons','ground','sea','impact','towns','guards','palaces','landmarks'])ART[k]={width:1024,height:1024}
    const g=match({slots:royaleSlots})
    const map=Object.assign(Object.create(BattleMap.prototype),{g,world:w,c:canvasContext,canvas:canvas(),mini:canvas(),miniC:canvasContext,cam:{x:360,y:144,s:1.55},fitS:1.55,tiles:new Map(),positions:new Map(),shelf:canvas(),effects:[],lang:0,w:1200,h:800,d:1,motion:true})
    map.draw(0)
    const n=drawCalls.length
    assert.ok(n>0)
    map.draw(16)
    assert.equal(drawCalls.length,n)
    for(const p of g.players)g.marches.push({uid:p.id,p:p.id,at:p.home,path:[g.map.nb[p.home][0]],n:9,k:.5})
    map.draw(32)
    assert.ok(troops.length>0)
    map.motion=false;troops.length=0;map.draw(34)
    const frozen=troops.slice();troops.length=0;map.draw(333)
    assert.ok(frozen.length>0&&frozen.every((img,i)=>img===troops[i]))
    map.motion=true
    map.cam={...w.cells[g.me.home],s:6}
    map.draw(48)
    assert.ok(drawCalls.includes(ART.palaces))
    assert.ok(drawCalls.includes(ART.landmarks))
    const old=map.boardKey
    map.tactical=true
    drawCalls.length=0;troops.length=0
    map.draw(64)
    assert.notEqual(map.boardKey,old)
    assert.ok(!drawCalls.includes(ART.palaces)&&!troops.length)
  }finally{delete globalThis.Path2D;delete globalThis.document}
})
test('Capital guard is scoped to an incoming enemy, expires, and cannot be spammed',()=>{
  const g=match({duel:true,slots:[0,1]}),home=g.players[1].home
  g.t=70
  assert.equal(command(g,1,['guard']),0)
  const base=g.strength(home,0,8)[1]
  g.marches.push({uid:50,p:0,n:15,at:g.me.home,path:[home],k:.4})
  assert.equal(g.danger(1),15)
  assert.equal(command(g,0,['guard']),0)
  assert.equal(command(g,1,['guard']),1)
  near(g.strength(home,0,8)[1],base*1.8)
  g.t=72
  near(g.strength(home,0,8)[1],base)
  assert.equal(command(g,1,['guard']),0)
  g.t=84
  assert.equal(command(g,1,['guard']),1)
})
test('Suggested attack matches the force sent, respects half and ignores shields',()=>{
  for(const half of [false,true]){
    const g=match({slots:royaleSlots})
    g.half=half
    const a=g.recommend()
    assert.ok(a&&!g.shield(a.i))
    assert.equal(g.quickOrder(g.human,a.i,a.n,a.def),a.n)
    assert.ok(g.arm[g.me.home]>=8)
    assert.notEqual(g.recommend()?.i,a.i)
    g.selected=g.me.home
    assert.equal(g.recommend(),null)
  }
})
test('Quick attack cancels stale orders without spending troops, even on a remote seat',()=>{
  const g=match({duel:true,slots:[0,1]})
  g.human=1
  const {i,n,def}=g.recommend()
  g.human=0
  const from=g.sources(i,1)[0]
  g.arm[from]--
  const snapshot=g.arm.slice()
  assert.equal(command(g,1,['quick',i,n,def]),0)
  assert.deepEqual(g.arm,snapshot)
  g.arm[from]+=2
  assert.equal(command(g,1,['quick',i,n,def+1]),0)
  assert.equal(command(g,1,['quick',i,n,def]),n)
  assert.equal(g.incoming(i,1),n)
  assert.equal(command(g,1,['quick',i,n,def]),0)
})

const {direct,routeTo,spend,contract,priceOf,powers,advanceOrder,clearOrder}=await import(new URL('campaign.mjs',root))
test('One destination advances across several hostile tiles, stops and preserves the capital reserve',()=>{
  const g=match({slots:[0,1]});g.auto=false
  const p=g.me
  const i=g.map.ids.find(j=>routeTo(g,0,j).length===4)
  const path=routeTo(g,0,i)
  for(const j of g.map.ids)if(g.own[j]===0)g.arm[j]=24
  for(const j of path.slice(1))g.arm[j]=1
  assert.ok(direct(g,0,i))
  assert.ok(g.arm[p.home]>=8)
  assert.ok(g.marches.every(m=>m.path.at(-1)===path[1]))
  for(let n=0;n<240&&p.objective!=null;n++)g.step(.08)
  assert.equal(g.own[i],0)
  assert.equal(p.objective,undefined)
})
test('Friendly rally, cancellation and ownership use the selected seat over the network',()=>{
  const g=match({duel:true,slots:[0,1]}),p=g.players[1]
  assert.equal(command(g,1,['direct',-1]),0)
  assert.equal(command(g,1,['direct',p.home]),1)
  assert.ok(p.rally&&g.incoming(p.home,1))
  assert.equal(g.me.objective,undefined)
  const guest=match({duel:true,slots:[0,1]})
  assert.ok(receiveFrame(guest,structuredClone(duelFrame(g,[]))))
  assert.equal(guest.me.objective,p.home)
  assert.equal(command(g,1,['cancel']),1)
  assert.equal(p.objective,undefined)
})
test('Tactics expire, reject duplicate charges and permit repeat investments beyond research',()=>{
  const g=match({duel:true,slots:[0,1]}),p=g.players[1]
  p.level=[4,4,4];p.coins=2500
  const rate=g.rate(p.home)
  assert.equal(command(g,1,['power','chest']),1)
  near(g.rate(p.home),rate*2)
  assert.equal(command(g,1,['power','chest']),0)
  assert.equal(command(g,1,['power','bad']),0)
  assert.equal(p.coins,2380)
  g.t=29;near(g.rate(p.home),rate)
  assert.equal(command(g,1,['power','chest']),0)
  g.t=41;assert.equal(command(g,1,['power','chest']),1)
  for(let i=0;i<5;i++)assert.ok(spend(g,1,'crown'))
  assert.equal(priceOf(p,powers[4]),275)
  assert.equal(p.coins,1410)
  const restored=Match.restore(w,snapshot(g))
  assert.equal(restored.players[1].renown,5)
  assert.equal(restored.players[1].buffs.chest,69)
})
test('A full army cannot waste resupply gold and contracts rotate with fresh goals',()=>{
  const g=match(),p=g.me
  for(const i of g.map.ids)if(g.own[i]===p.id)g.arm[i]=99
  assert.ok(!spend(g,0,'supply'))
  assert.equal(p.coins,40)
  p.took=3;g.step(.08);assert.equal(p.contracts,1)
  g.step(.08);assert.equal(p.contracts,2)
  assert.equal(contract(g,p).value,0)
})
test('Relic scoring, rotation and restoring a saved campaign',()=>{
  const g=match({relic:true}),p=g.me
  g.auto=false
  const first=g.relic
  g.own[first]=0;g.step(.08)
  near(p.points,.08)
  g.t=g.shift;g.step(.08)
  assert.notEqual(g.relic,first)
  const copy=Match.restore(w,snapshot(g))
  assert.equal(copy.relic,g.relic)
  copy.own[g.relic]=0;copy.me.points=89.99
  copy.step(.08)
  assert.equal(copy.winner,0)
  assert.equal(copy.me.points,90)
})
test('All seven relic maps resolve within six minutes and preserve valid ownership',()=>{
  for(const region of Object.keys(MODES)){
    const g=match({region,relic:true,watch:true})
    while(!g.over)g.step(.16)
    assert.ok(g.t<=360&&g.players[g.winner].alive)
    assert.ok(g.map.ids.every(i=>g.own[i]===-1||g.players[g.own[i]].alive))
  }
})
test('Expeditions only operate in relic rounds, avoid capitals, charge once and survive reload',async()=>{
  const {expedition}=await import(new URL('campaign.mjs',root))
  assert.ok(!expedition(match(),0))
  const g=match({relic:true})
  assert.ok(expedition(g,0))
  assert.equal(g.me.coins,5)
  const m=g.marches.find(m=>m.expedition!=null)
  assert.ok(g.relic===m.path[0]&&!g.capital(m.path[0]))
  const h=Match.restore(w,snapshot(g))
  h.me.coins=200
  assert.ok(!expedition(h,0))
  h.advance(2.51)
  assert.equal(h.own[m.path[0]],0)
})

const gestures=await import(new URL('gestures.mjs',root))
test('A swipe on a friendly city pans even after crossing the hold threshold',()=>{
  const d=gestures.beginGesture({x:100,y:100},5,true,true,0)
  assert.equal(gestures.moveGesture(d,{x:103,y:99},42),null)
  assert.deepEqual(gestures.moveGesture(d,{x:112,y:105},80),{dx:12,dy:5})
  gestures.moveGesture(d,{x:146,y:125},345)
  assert.equal(d.order,false)
  assert.ok(gestures.momentum(d,350))
  assert.equal(gestures.momentum(d,500),null)
})
test('Stationary touch arms after a hold, mouse arms instantly and enemy tiles never arm',()=>{
  for(const [eligible,touch,ready] of [[true,true,true],[true,false,true],[false,true,false]]){
    const d=gestures.beginGesture({x:50,y:50},5,eligible,touch,10)
    gestures.armGesture(d,100)
    assert.equal(d.order,!touch&&eligible)
    gestures.armGesture(d,300)
    assert.equal(d.order,ready)
    gestures.moveGesture(d,{x:90,y:100},330)
    if(ready)assert.equal(gestures.momentum(d,331),null)
  }
})
test('Kinetic panning has matching travel across refresh rates and a stable pinch center',()=>{
  const travel=hz=>{
    const v={x:1.4,y:0,time:0}
    let sum=0
    for(let i=1;i<=hz/2;i++)sum+=gestures.glide(v,1000*i/hz).dx
    return sum
  }
  near(travel(30),travel(120))
  assert.deepEqual(gestures.pinch({x:10,y:15},{x:40,y:55}),{x:25,y:35,size:50})
})
test('Each map label uniquely identifies its destination in both languages',()=>{
  for(const lang of [0,1])assert.equal(new Set(w.cells.map(t=>t.name[lang])).size,w.cells.length)
})
test('Arrival time includes every remaining leg, partial travel and expedition timing',async()=>{
  const {eta}=await import(new URL('engine.mjs',root))
  const g=match(),at=g.me.home,j=g.map.nb[at][0]
  const m={p:0,at,k:0,path:[j]}
  const first=eta(g,m)
  m.path.push(at)
  assert.ok(eta(g,m)>first)
  m.path=[j];m.k=.5
  assert.ok(eta(g,m)<first)
  m.expedition=0
  assert.equal(eta(g,m),1.3)
})

const {dailyMatch,dayKey,choose,decision,medal,record,score}=await import(new URL('blitz.mjs',root))
test('Daily starts repeat across devices, change at UTC midnight and pause for decisions',()=>{
  const day=dayKey(new Date('2026-12-17T00:15:00+01:00'))
  assert.equal(day,'2026-12-16')
  const g=dailyMatch(Match,w,day),copy=dailyMatch(Match,w,day)
  assert.deepEqual(snapshot(g),snapshot(copy))
  assert.notEqual(g.region,dailyMatch(Match,w,'2026-12-17').region)
  g.step(.08);assert.equal(g.t,0)
  assert.equal(choose(g,0,9),false)
  const n=g.me.total
  assert.ok(choose(g,0,0));assert.equal(g.me.total,n+16)
  assert.ok(!choose(g,0,0))
  while(g.t<35)g.step(.08)
  const when=g.t
  g.step(.08);near(g.t,when);assert.equal(decision(g),1)
  const income=g.income(g.me)
  assert.ok(choose(g,1,2));near(g.income(g.me),income*2)
})
test('Daily random state resumes exactly across save, including later drafts and score splits',()=>{
  const g=dailyMatch(Match,w,'2026-12-16')
  choose(g,0,1)
  for(let i=0;i<200;i++)g.step(.08)
  const h=Match.restore(w,snapshot(g))
  for(const game of [g,h]){
    for(let i=0;i<1501&&!game.over;i++){
      const k=decision(game)
      if(k>=0)choose(game,k,1)
      game.step(.08)
    }
    assert.ok(game.over&&game.t<=120)
  }
  assert.deepEqual(g.own,h.own);assert.deepEqual(g.arm,h.arm)
  assert.deepEqual(g.blitz,h.blitz)
  assert.equal(score(g.me),score(h.me))
  const best=record(null,g)
  assert.equal(record(best,g).runs,2)
  assert.deepEqual([799,800,1800,3200].map(medal),[0,1,2,3])
})
test('All 27 daily builds resolve with legal perk choices and no invalid troop stacks',()=>{
  for(let n=0;n<27;n++){
    const g=dailyMatch(Match,w,'2026-12-17')
    for(let f=0;f<1510&&!g.over;f++){
      const k=decision(g)
      if(k>=0)assert.ok(choose(g,k,Math.floor(n/3**k)%3))
      g.step(.08)
    }
    assert.ok(g.over&&g.t<=120)
    assert.ok(g.map.ids.every(i=>g.arm[i]>=1&&g.arm[i]<=99))
  }
})

test('All commander outfits are unique and the gait loops without a jump',async()=>{
  const {pose,frames}=await import(new URL('parade.mjs',root))
  const outfits=new Set()
  for(let i=0;i<realms.length;i++){
    const start=pose(i,0),end=pose(i,frames)
    outfits.add(start.kit.join(' '))
    assert.ok(Math.abs(start.stride-end.stride)<1e-8)
    assert.equal(pose(i,frames/4).stride,1)
    assert.equal(pose(i,frames*3/4).stride,-1)
    assert.equal(pose(i,frames/4).hop,1)
  }
  assert.equal(outfits.size,realms.length)
})

test('Banner tiers align with rush thresholds and cap at gold',async()=>{
  const {mastery}=await import(new URL('parade.mjs',root))
  assert.deepEqual([0,2,3,4,5,7,8,50].map(n=>mastery(n).rank),[0,0,1,1,2,2,3,3])
  assert.deepEqual([0,3,5,8].map(n=>mastery(n).next),[3,5,8,null])
})

const {preview,standing,supplyPlan}=await import(new URL('pulse.mjs',root))
test('Store projections match simulation under renown, temporary buffs and full towns',()=>{
  for(let k=0;k<3;k++){
    const g=match(),p=g.me;p.coins=2000
    for(const key of ['chest','crown','banner','wall'])assert.ok(spend(g,0,key))
    g.arm[p.home]=45
    const before=preview(g,p)
    assert.ok(g.upgrade(0,k))
    near(preview(g,p).base[k],before.next[k])
    assert.equal(p.level[k],1)
  }
})
test('Resupply preview excludes reserved spaces and matches actual recruits',async()=>{
  const {supplyTargets}=await import(new URL('campaign.mjs',root))
  const g=match(),p=g.me;g.arm[p.home]=98;g.count()
  const plan=supplyPlan(g,p,supplyTargets(g,0)),before=p.total
  assert.ok(spend(g,0,'supply'))
  assert.equal(p.total-before,plan.reduce((sum,t)=>sum+t.n,0))
  assert.equal(g.arm[p.home],99)
})
test('Standing compares the right rival and metric after a lead change',()=>{
  const g=match(),p=g.me
  p.lands=10;g.players[1].lands=15
  assert.equal(standing(g).gap,-5)
  p.lands=20;assert.equal(standing(g).place,1);assert.equal(standing(g).gap,5)
  g.relic=10;p.points=5;g.players[1].points=9
  assert.equal(standing(g).gap,-4)
})

test('First eight seconds show production in every starting town before assisted moves',()=>{
  const g=match({slots:[0,1]}),p=g.me
  const homes=g.map.ids.filter(i=>g.own[i]===p.id),start=g.arm.slice(),births=[]
  g.emit=e=>{if(e.type==='birth')births.push(e.i)}
  for(let n=0;n<99;n++)g.step(.08)
  assert.ok(!g.marches.some(m=>m.p===p.id))
  for(const i of homes){
    assert.ok(g.arm[i]>start[i]&&births.includes(i))
    near(g.arm[i]-start[i]+g.acc[i],g.rate(i)*g.t)
  }
  g.step(.08)
  g.step(.08)
  const waves=g.marches.filter(m=>m.p===0)
  assert.equal(waves.length,1)
  assert.equal(g.own[waves[0].path[0]],-1)
  assert.ok(g.arm[p.home]>=10)
})
test('Auto expansion never initiates a war or empties the reserve',()=>{
  const g=match({slots:[0,1]})
  for(const i of g.map.ids)if(g.own[i]<0)g.own[i]=1
  g.t=100;g.act(0)
  assert.equal(g.marches.length,0)
})
test('Paused and resumed recruitment uses the real production cap',()=>{
  const g=match(),p=g.me,i=p.home
  g.arm[i]=45;g.acc[i]=.6;g.step(.08)
  assert.equal(g.production(i),0);assert.equal(g.acc[i],0)
  g.arm[i]=44;g.step(.08)
  near(g.acc[i],.08*g.rate(i))
  const restored=Match.restore(w,snapshot(g))
  near(restored.acc[i],g.acc[i])
})
test('Guest receives fractional production progress from host without changing the host clock',()=>{
  const host=match({duel:true,slots:[0,1]}),guest=match({duel:true,slots:[0,1]})
  host.step(.08)
  const frame=structuredClone(duelFrame(host,[]))
  assert.ok(receiveFrame(guest,frame,1))
  assert.ok(Math.abs(host.acc[guest.me.home]-guest.acc[guest.me.home])<=.00051)
  assert.notEqual(guest.acc[guest.me.home],0)
  const before=guest.acc.slice()
  frame.acc=[-2];receiveFrame(guest,frame,1)
  assert.deepEqual(guest.acc,before)
})
test('Quick attack leaves reserves and offers no competing front in transit',()=>{
  const g=match(),p=g.me
  const i=g.map.nb[p.home][0]
  g.own[i]=-1;g.arm[i]=1;g.arm[p.home]=20
  for(const j of g.map.nb[i])if(j!==p.home&&g.own[j]===0)g.arm[j]=1
  assert.equal(g.available(p.home,0),12)
  assert.equal(g.quickOrder(0,i,19,1),0)
  assert.equal(g.quickOrder(0,i,12,1),12)
  assert.equal(g.arm[p.home],8)
  assert.equal(g.recommend(),null)
})
