export const origins=[0,52,84,69,99,16]
export const types=['spire','prism','keep']
export const STEP=.1
export const base=[
 {attack:4,delay:1.55,hp:28,reach:1},
 {attack:6,delay:2.55,hp:32,reach:1},
 {attack:8,delay:3.1,hp:48,reach:1}
]
export function stats(t){
 const b=base[t.kind],[power,reach,wall]=t.ranks||[0,0,0]
 return {attack:b.attack+power*(t.kind===0?1:2),delay:b.delay/(1+.18*reach),
 hp:b.hp+wall*20+(t.home?28:0),regen:wall,
 range:1+reach+(t.home?power+wall:0),targets:t.kind===1?2+power:1,
 repeat:t.kind===0&&power?5-power:0,splash:t.kind===2?power*3:0}
}
export const cost=(t,path=0)=>t.ranks[path]>=4?Infinity:[16,14,12][path]+t.ranks[path]*12+2*(t.level-1)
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
  this.tiles=s.tiles;this.ps=s.players
  for(const t of this.tiles){
   if(!t.ranks){
    const l=Math.max(0,Math.min(12,t.level-1))
    t.ranks=[Math.ceil(l/3),Math.floor((l+1)/3),Math.floor(l/3)]
    if(t.p>=0)t.level=l+1
    t.hp=Math.min(t.hp,this.max(t))
   }
   t.volley??=0
  }
  this.update()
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
 promote(i,p=0,path=0){
  const t=this.tiles[i],player=this.ps[p]
  if(!t||t.p!==p||this.s.phase==='end'||![0,1,2].includes(path)||player.gold<cost(t,path))return false
  player.gold-=cost(t,path);t.ranks[path]++;t.level++;if(path===2)t.hp+=20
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
  Object.assign(t,{p:h.p,home:false,kind:p.kind,level:1,ranks:[0,0,0],volley:0,cd:4.5,ward:5})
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
    if(pick){
     const path=(Math.floor(s.time/10)+p.id)%3
     for(let j=0;j<3;j++)if(this.promote(pick.id,p.id,(path+j)%3))break
    }
   }
  }
  for(const t of this.tiles){
   if(t.p<0)continue
   t.ward=Math.max(0,t.ward-STEP);t.cd=Math.max(0,t.cd-STEP)
   if(t.ranks[2]&&s.turn%10===0)t.hp=Math.min(this.max(t),t.hp+t.ranks[2])
   if(t.cd>0)continue
   const target=this.targets(t),b=stats(t)
   if(target.length){
    t.volley++
    if(!t.p)this.events.push(['fire',t.id,t.p,t.kind])
   }
   for(const i of target){
    const flight=5+Math.min(7,Math.floor(Math.abs(this.map[t.id][2]-this.map[i][2])/14))
    const shot={a:t.id,b:i,p:t.p,k:t.kind,force:b.attack,born:s.turn,due:s.turn+flight}
    s.shots.push(shot)
    if(b.repeat&&t.volley%b.repeat===0)s.shots.push({...shot,due:shot.due+3})
    if(b.splash)for(const j of this.map[i][4]){
     if(this.tiles[j].p!==t.p&&this.range(t).includes(j))
      s.shots.push({...shot,a:i,b:j,force:b.splash,born:shot.due,due:shot.due+3})
    }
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
