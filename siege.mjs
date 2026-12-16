export const origins=[0,52,84,69,99,16]
export const types=['spire','prism','keep']
export const STEP=.1
export const base=[
 {attack:4,delay:1.55,hp:28,reach:1},
 {attack:6,delay:2.55,hp:32,reach:1},
 {attack:8,delay:3.1,hp:48,reach:1}
]
export function stats(t){
 const b=base[t.kind],lv=t.level-1
 return {attack:b.attack+2*lv+Math.floor(lv/3)*2,delay:Math.max(.65,b.delay/(1+lv*.095)),hp:b.hp+lv*(t.kind===2?14:9)+(t.home?28:0),
 range:1+(t.home?lv:Math.floor(lv/2)),targets:t.kind===1?2:1}
}
export const cost=t=>18+12*(t.level-1)
export class Siege{
 constructor(places,city=0,kind=0,save){
  this.map=places;this.events=[]
  this.goal=Math.ceil(places.length*.4)
  this.s=save||{time:0,turn:0,focus:null,winner:null,phase:'play',players:[],shots:[],tiles:places.map(([,,,y],i)=>({id:i,p:-1,hp:12+(i*7%3)*4,level:0,kind:i%3,home:false,cd:0,ward:0}))}
  const s=this.s
  if(!save){
   const starts=[city,...origins.filter(i=>i!==city)]
   starts.forEach((id,p)=>{
    const k=(kind+p)%3
    s.players.push({id:p,kind:k,gold:12,next:24+p*1.6,home:id,taken:0})
    const t=s.tiles[id]
    Object.assign(t,{p,home:true,kind:k,level:1,cd:1.25,ward:35})
    t.hp=stats(t).hp
   })
  }
  this.tiles=s.tiles;this.ps=s.players;this.update()
 }
 update(){
  this.groups=this.ps.map(()=>[])
  for(const t of this.tiles)if(t.p>=0)this.groups[t.p].push(t)
  this.ranges=new Map()
 }
 max(t){return t.p<0?12+(t.id*7%3)*4:stats(t).hp}
 income(p){return this.groups[p].length?.53+Math.min(16,this.groups[p].length)*.105:0}
 range(t){
  if(t.p<0)return []
  if(this.ranges.has(t.id))return this.ranges.get(t.id)
  const r=stats(t).range,q=[[t.id,0]],seen=new Set([t.id]),out=[]
  for(const [i,d] of q)if(d<r)for(const j of this.map[i][4])if(!seen.has(j)){
   seen.add(j)
   if(this.tiles[j].p===t.p)q.push([j,d+1])
   else out.push(j)
  }
  this.ranges.set(t.id,out)
  return out
 }
 sources(i,p=0){return this.groups[p].filter(t=>this.range(t).includes(i))}
 focus(i){
  if(this.s.phase==='end'||!this.sources(i).length||this.tiles[i].ward>0)return false
  this.s.focus=this.s.focus===i?null:i;this.resume();return true
 }
 resume(){if(this.s.phase==='learn')this.s.phase='play'}
 promote(i,p=0){
  const t=this.tiles[i],player=this.ps[p]
  if(!t||t.p!==p||this.s.phase==='end'||player.gold<cost(t))return false
  player.gold-=cost(t);t.level++;t.hp=Math.min(this.max(t),t.hp+18)
  this.ranges.delete(t.id)
  this.events.push(['up',i,p]);this.resume();return true
 }
 targets(t){
  const arr=this.range(t).filter(i=>this.tiles[i].ward<=0)
  const score=i=>{
   const u=this.tiles[i]
   if(t.p===0&&this.s.focus===i)return -10000
   return u.hp+(u.p<0?0:4)+(i*3+t.id)%7
  }
  return arr.sort((a,b)=>score(a)-score(b)).slice(0,stats(t).targets)
 }
 capture(t,h){
  const p=this.ps[h.p],old=t.p
  Object.assign(t,{p:h.p,home:false,kind:p.kind,level:1,cd:4.5,ward:5})
  t.hp=stats(t).hp
  p.gold+=old<0?5:9;p.taken++
  this.update()
  if(this.s.focus===t.id||this.s.focus!=null&&!this.sources(this.s.focus).length)this.s.focus=null
  this.events.push(['take',t.id,p.id,old])
  if(!this.groups[0].length||this.groups[p.id].length>=this.goal||this.groups.filter(a=>a.length).length===1){
   this.s.phase='end';this.s.winner=p.id
  }else if(!p.id&&p.taken===1)this.s.phase='learn'
 }
 tick(){
  const s=this.s
  if(s.phase!=='play')return
  s.time+=STEP;s.turn++
  for(const p of this.ps){
   const own=this.groups[p.id]
   p.gold+=this.income(p.id)*STEP
   if(p.id&&own.length&&s.time>=p.next){
    p.next=s.time+10
    const front=own.filter(t=>this.range(t).length)
    const home=own.find(t=>t.home)
    const pick=home&&Math.floor(s.time/10)%3!==0?home:front[(p.id+Math.floor(s.time))%front.length]||home
    if(pick)this.promote(pick.id,p.id)
   }
  }
  for(const t of this.tiles){
   if(t.p<0)continue
   t.ward=Math.max(0,t.ward-STEP);t.cd=Math.max(0,t.cd-STEP)
   if(t.cd>0)continue
   const target=this.targets(t),b=stats(t)
   for(const i of target){
    const flight=5+Math.min(7,Math.floor(Math.abs(this.map[t.id][2]-this.map[i][2])/14))
    s.shots.push({a:t.id,b:i,p:t.p,k:t.kind,force:b.attack,born:s.turn,due:s.turn+flight})
   }
   t.cd=target.length?b.delay:.45
  }
  const queue=s.shots;s.shots=[]
  for(const h of queue){
   if(h.due>s.turn||s.phase!=='play'){s.shots.push(h);continue}
   const t=this.tiles[h.b]
   if(t.p===h.p||t.ward>0||!this.groups[h.p].length)continue
   t.hp-=h.force;this.events.push(['hit',t.id,h.p,h.force])
   if(t.hp<=0)this.capture(t,h)
  }
  if(s.time>=600&&s.phase==='play'){
   const winner=this.ps.slice().sort((a,b)=>this.groups[b.id].length-this.groups[a.id].length||b.taken-a.taken||a.id-b.id)[0]
   s.winner=winner.id;s.phase='end'
  }
 }
}
