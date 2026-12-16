import {makeRegion} from './engine.mjs?v=front1'
export const rank=a=>1+Math.floor(a.reduce((s,n)=>s+n,0)/3)
export const stats=a=>({power:(2+a[0]*2)*(rank(a)>=4?2:1),period:2.5/(1+a[1]*.32)/(rank(a)>=2?1.2:1),range:1+a[2],targets:rank(a)>=3?2:1})
// Every pair is mutually exclusive for this campaign.
export const tech=[
 [['개척단','새 타워 비용 20% 절감'],['징세소','점령 보상 +5 G']],
 [['정밀 조준','모든 타워 공격력 +1'],['교역로','영토 수입을 지역당 초당 0.06 G 추가']],
 [['감시망','사거리 +1칸'],['축성술','새 타워가 공격력 강화 1회로 시작']],
 [['민병대','적 이동 속도 30% 감소'],['현상금','웨이브 방어 보상 +35 G']],
 [['길드','모든 일반 강화 비용 25% 절감'],['수레길','새 타워가 공격 속도 강화 1회로 시작']],
 [['집중 사격','요새에 주는 피해 2배'],['연쇄 공격','동시 공격 대상 +1곳']],
 [['세관','현재 및 이후 타워마다 초당 +0.6 G'],['은행','즉시 160 G 획득']],
 [['전령망','모든 타워 공격 속도 30% 증가'],['원정대','새 타워가 사거리 강화 2회로 시작']],
 [['수호대','침입자에게 주는 피해 3배'],['측량술','사거리 +1칸']],
 [['왕실 공방','모든 타워 공격력 +4'],['자치령','새 타워 비용이 최대 45 G로 고정']],
 [['동맹','동시 공격 대상 +1곳'],['비축고','점령할 때마다 +20 G']],
 [['대통합','모든 타워 공격력 2배'],['대이동','사거리 +2칸, 즉시 150 G 획득']]
]
export class Realm{
 constructor(world,key='asia',save){
  this.map=makeRegion(world,key)
  this.cells=world.cells
  const start=this.map.set.has(126)?126:this.map.ids.find(i=>this.map.nb[i].length>=5)
  this.s=save||{key,start,gold:0,time:0,tiles:{},wave:null,countdown:35,phase:'place',waves:0}
  if(this.s.life==null){
   Object.assign(this.s,{life:5,wave:null,waves:0,kills:0,countdown:14})
  }
  this.s.study??=[]
  this.s.peak=Math.max(this.s.peak||0,this.land)
  this.events=[]
 }
 get land(){return Object.values(this.s.tiles).filter(t=>t.ours).length}
 get towers(){return Object.values(this.s.tiles).filter(t=>t.a)}
 threshold(k){return Math.round(3+(Math.floor(this.goal*.94)-3)*k/11)}
 has(k,v){return this.s.study[k]===v}
 get ready(){return this.s.phase==='play'&&this.s.study.length<tech.length&&this.s.peak>=this.threshold(this.s.study.length)}
 learn(k,v){
  if(!this.ready||this.s.study.length!==k||![0,1].includes(v))return false
  this.s.study.push(v)
  if(k===6&&v===1)this.s.gold+=160
  if(k===11&&v===1)this.s.gold+=150
  for(const t of this.towers)t.cd=Math.min(t.cd,this.stats(t).period)
  return true
 }
 stats(t){
  let b=stats(t.a),m=t.master||[0,0,0]
  b.power=(b.power+Number(this.has(1,0))+4*this.has(9,0)+4*m[0])*(this.has(11,0)?2:1)
  b.period/=this.has(7,0)?1.3:1
  b.range+=Number(this.has(2,0))+Number(this.has(8,1))+2*this.has(11,1)+m[1]
  b.targets+=Number(this.has(5,1))+Number(this.has(10,0))
  return b
 }
 masteryCost(t,k){return 90+35*(t.master?.[k]||0)}
 master(i,k){
  const t=this.s.tiles[i]
  if(!t?.a||rank(t.a)!==4||![0,1,2].includes(k)||this.s.phase!=='play'||this.s.gold<this.masteryCost(t,k))return false
  this.s.gold-=this.masteryCost(t,k)
  t.master??=[0,0,0];t.master[k]++
  return true
 }
 get income(){return this.land ? 0.65+(this.has(1,1)?.18:.12)*this.land+this.towers.reduce((n,t)=>n+(this.has(6,0)?.6:0)+(t.master?.[2]||0)*1.5,0):0}
 get reward(){return 8+5*this.has(0,1)+20*this.has(10,1)}
 get defense(){return 10+35*this.has(3,1)}
 get resistance(){return 8+2*Math.floor(9*this.s.peak/this.goal)}
 maxHp(i){return this.resistance*(this.fort(i)?2:1)}
 get price(){return Math.min(this.has(9,1)?45:Infinity,Math.ceil((30+5*Math.max(0,this.towers.length-1))*(this.has(0,0)?.8:1)))}
 get goal(){return Math.ceil(this.map.ids.length*.75)}
 fort(i){return this.cells[i].spec==='fort'}
 hp(i){return this.s.tiles[i]?.hp??this.maxHp(i)}
 build(i){
  let s=this.s,t=s.tiles[i]
  if(!this.map.set.has(i)||['won','lost'].includes(s.phase))return false
  if(!this.land){s.start=i;s.phase='play';t=s.tiles[i]={}}
  else if(!t?.ours||t.a||s.gold<this.price)return false
  else s.gold-=this.price
  Object.assign(t,{ours:true,a:[+this.has(2,1),+this.has(4,1),2*this.has(7,1)],id:i,cd:2.5})
  t.cd=this.stats(t).period
  s.peak=Math.max(s.peak,this.land)
  this.resume()
  return true
 }
 cost(t,k){return t.a[k]>=3?Infinity:Math.ceil((30+20*t.a[k]+10*(rank(t.a)-1))*(this.has(4,0)?.75:1))}
 up(i,k){
  const t=this.s.tiles[i]
  if(!t?.a||!(this.s.gold>=this.cost(t,k))||['won','lost'].includes(this.s.phase))return false
  this.s.gold-=this.cost(t,k);t.a[k]++
  t.cd=Math.min(t.cd,this.stats(t).period)
  this.resume();return true
 }
 resume(){if(this.s.phase==='choice')this.s.phase='play'}
 reach(t){
  let set=new Set([t.id]),queue=[[t.id,0]],r=this.stats(t).range
  for(const [i,d] of queue)if(d<r&&this.s.tiles[i]?.ours)
   for(const j of this.map.nb[i])if(!set.has(j)){set.add(j);queue.push([j,d+1])}
  return queue.slice(1).map(([i])=>i)
 }
 targets(t){
  const {tiles,wave}=this.s,area=this.reach(t)
  const ids=area.filter(i=>!tiles[i]?.ours).sort((a,b)=>this.hp(a)-this.hp(b))
  if(this.s.finale)return []
  return ids.slice(0,this.stats(t).targets)
 }
 route(){
  const s=this.s,paths=[[s.start]],seen=new Set([s.start]),front=[]
  for(const path of paths){
   let i=path.at(-1)
   if(path.length>=6||this.map.nb[i].some(j=>!s.tiles[j]?.ours))front.push(path)
   if(path.length<6)for(const j of this.map.nb[i])if(!seen.has(j)&&s.tiles[j]?.ours){
    seen.add(j);paths.push([...path,j])
   }
  }
  const opts=front.filter(p=>p.length>=Math.min(3,paths.at(-1).length))
  return (opts[s.waves%opts.length]||paths.at(-1)).slice().reverse()
 }
 launch(final=false){
  const s=this.s,path=this.route(),n=++s.waves
  const boss=final||n%4===0
  const hp=4+2*Math.floor((n-1)/2)+Math.floor(10*s.peak/this.goal)
  const count=final?5:Math.min(6,2+Math.floor(n/2))
  const mobs=Array.from({length:count},(_,i)=>{
   const big=boss&&i===count-1,life=big?hp*(final?5:3):hp
   return {hp:life,max:life,boss:big,pos:-i*.78}
  })
  s.wave={path,mobs,id:path[0],delay:5,final,count}
  this.events.push(['wave',path[0]])
 }
 cell(m){return this.s.wave.path[Math.max(0,Math.floor(m.pos))]}
 invaders(t){
  if(!this.s.wave)return []
  const area=new Set([t.id,...this.reach(t)])
  return this.s.wave.mobs.filter(m=>m.pos>=0&&m.hp>0&&area.has(this.cell(m)))
 }
 advance(dt){
  const s=this.s,w=s.wave
  if(!w){
   if(s.finale)this.launch(true)
   else if(this.land>=3&&(s.countdown-=dt)<=0)this.launch()
   return
  }
  if(w.delay>0){w.delay-=dt;return}
  for(const m of w.mobs){
   m.pos+=dt*(this.has(3,0)?.7:1)/(m.boss?5:4)
   if(m.pos>=w.path.length){
    m.hp=0;w.breached=true;s.life=Math.max(0,s.life-(m.boss?3:1));this.events.push(['lost',s.start])
    if(!s.life){s.phase='lost';s.wave=null;return}
   }
  }
  w.mobs=w.mobs.filter(m=>m.hp>0)
  if(!w.mobs.length){
   s.wave=null;s.countdown=21
   if(!w.breached){s.gold+=this.defense;this.events.push(['safe',s.start])}
   if(w.final)s.phase='won'
  }else w.id=this.cell(w.mobs[0])
 }
 step(dt){
  const s=this.s
  if(s.phase!=='play')return
  s.time+=dt;s.gold+=dt*this.income
  this.advance(dt)
  if(s.phase!=='play')return
  for(const t of this.towers){
   t.cd=Math.max(0,t.cd-dt)
   if(t.cd>0)continue
   const st=this.stats(t)
   const enemies=this.invaders(t).slice(0,st.targets)
   for(const m of enemies){
    const damage=st.power*(this.has(8,0)?3:1)
    t.cd=st.period;this.events.push(['hit',this.cell(m),t.id,damage,m.pos,s.wave.path])
    if((m.hp-=damage)<=0){s.kills++;s.gold+=3}
   }
   for(const i of this.targets(t).slice(0,st.targets-enemies.length)){
    const damage=st.power*(this.fort(i)&&this.has(5,0)?2:1)
    t.cd=st.period;this.events.push(['hit',i,t.id,damage])
    const hp=this.hp(i)-damage
    if(hp>0){s.tiles[i]={hp};continue}
    const first=this.land===1
    s.tiles[i]={ours:true,id:i};s.gold+=first?30:this.reward
    s.peak=Math.max(s.peak,this.land)
    this.events.push(['take',i])
    if(this.land>=this.goal){s.finale=true;if(!s.wave)this.launch(true);return}
    if(first){s.phase='choice';s.first=i;return}
   }
  }
 }
}
