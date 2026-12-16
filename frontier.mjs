import {makeRegion} from './engine.mjs?v=front1'
export const sum=(xs,f)=>xs.reduce((a,x)=>a+f(x),0)
export const level=t=>1+t.up[0]+t.up[1]+t.up[2]
export const newTile=(id,cell)=>({id,p:-1,n:cell.spec==='fort'?9:5+(id%3),up:[0,0,0],job:0,clock:0,fire:0,artisan:0,trait:({125:'city',127:'hill',107:'farm',106:'mine',126:'fort'})[id]||({mine:'mine',range:'hill',fort:'fort'})[cell.spec]||(cell.nb.length<=3?'port':cell.ground===2?'hill':'farm')})
export function distances(map,root,allow=()=>true){
 const d={[root]:0},q=[root]
 for(const i of q)for(const j of map.nb[i])if(d[j]==null&&allow(j)){d[j]=d[i]+1;q.push(j)}
 return d
}
export class Front{
 constructor(world,key='asia',save){
  this.w=world;this.map=makeRegion(world,key);this.events=[]
  const ids=this.map.ids,start=this.map.set.has(126)?126:ids.find(i=>this.map.nb[i].length>=4)
  this.s=save||{key,start,phase:'place',time:0,tiles:world.cells.map(t=>newTile(t.id,t)),players:[],army:[],log:[],winner:-1,seed:Math.floor(Math.random()*4294967296)}
  this.tiles=this.s.tiles;this.ps=this.s.players
  this.goal=Math.ceil(ids.length*.60)
 }
 rng(){return (this.s.seed=(Math.imul(this.s.seed,1664525)+1013904223)>>>0)/4294967296}
 get me(){return this.ps[0]}
 get lands(){return this.map.ids.map(i=>this.tiles[i])}
 owned(p){return this.lands.filter(t=>t.p===p.id)}
 city(i){return this.w.cells[i].name[0]}
 log(str){this.s.log.unshift([Math.floor(this.s.time),str]);this.s.log.length=Math.min(24,this.s.log.length)}
 place(i){
  if(this.s.phase!=='place'||!this.map.set.has(i))return false
  let starts=[i],n=this.s.key==='world'?4:this.map.ids.length<30?2:3
  while(starts.length<n){
   const ds=starts.map(j=>distances(this.map,j))
   let best=-1,id
   for(const j of this.map.ids){
    const sc=Math.min(...ds.map(d=>d[j]))+Math.min(this.map.nb[j].length,4)*.36+this.rng()*.45
    if(sc>best){best=sc;id=j}
   }
   starts.push(id)
  }
  starts.forEach((home,id)=>{
   const p={id,home,gold:18,target:null,next:0,auto:id!==0,alive:true,captures:0}
   this.ps.push(p);Object.assign(this.tiles[home],{p:id,n:18})
  })
  this.s.start=i;this.s.phase='aim';this.populate()
  return true
 }
 populate(){}
 capital(t){return this.ps[t.p]?.home===t.id}
 stat(t){
  const home=this.capital(t),lv=level(t),[drill,reach,trade]=t.up
  return {lv,range:1+reach+(home?lv-1:0)+Number(t.trait==='hill')+2*(t.job===3),
   income:(home?1.15:.24)+.6*['city','mine'].includes(t.trait)+trade*.43+1.3*(t.job===2),
   rate:((home?.86:.33)+drill*.24+t.artisan*.12+.65*(t.job===1))*(t.trait==='farm'?1.35:1),
   guard:3*(t.trait==='fort')+4*home+Math.floor((lv-1)/2),
   shot:lv>=3||t.job===3?1+Math.floor(lv/3)+2*(t.job===3):0,
   cap:(home?42:19)+lv*4}
 }
 cost(t,k){return 22+8*t.up[k]+4*(level(t)-1)}
 up(t,k,p=this.me){
  if(!p?.alive||t.p!==p.id||![0,1,2].includes(k)||this.s.phase==='end'||p.gold<this.cost(t,k))return false
  p.gold-=this.cost(t,k);t.up[k]++;return true
 }
 specialize(t,k,p=this.me){
  if(!p?.alive||t.p!==p.id||level(t)<3||t.job||![1,2,3].includes(k)||this.s.phase==='end')return false
  t.job=k;return true
 }
 income(p){return sum(this.owned(p),t=>this.stat(t).income)}
 defend(t){return Math.ceil(t.n)+(t.p>=0?this.stat(t).guard:0)}
 traversable(t,p){return t.p===p.id}
 // Traverse friendly territory once per source. Only frontier endpoints are attackable.
 routes(t,p){
  const paths=[[t.id]],seen=new Set([t.id]),out=[],range=this.stat(t).range
  for(const path of paths){
   if(path.length>range&&(!this.tiles[path.at(-1)].state||!this.traversable(this.tiles[path.at(-1)],p)))continue
   for(const j of this.map.nb[path.at(-1)])if(!seen.has(j)){
    seen.add(j);const dest=this.tiles[j],r=[...path,j]
    if(dest.p!==p.id)out.push(r)
    if(this.traversable(dest,p))paths.push(r)
   }
  }
  return out
 }
 sources(i,p=this.me){
  if(!p)return []
  return this.owned(p).flatMap(t=>{
   const path=this.routes(t,p).find(a=>a.at(-1)===i)
   return path?[{t,path,free:this.free(t)}]:[]
  })
 }
 free(t){return Math.max(0,Math.floor(t.n)-(this.capital(t)?6:2))}
 aim(i,p=this.me){
  if(!p?.alive||this.s.phase==='end'||!this.sources(i,p).length||this.capital(this.tiles[i])&&this.s.time<60)return false
  p.target=i;p.next=0
  if(!p.id&&['aim','choice'].includes(this.s.phase))this.s.phase='play'
  return true
 }
 auto(p=this.me){p.auto=!p.auto;if(p.auto&&['aim','choice'].includes(this.s.phase))this.s.phase='play'}
 forecast(i,p=this.me){
  const src=this.sources(i,p),attack=sum(src,a=>a.free),guard=this.defend(this.tiles[i])
  return {src,attack,guard,loss:Math.min(attack,guard),seconds:Math.max(0,...src.map(a=>this.duration(a.path)))}
 }
 duration(path){return (2.5+1.35*(path.length-2))*(path.some(i=>this.tiles[i].trait==='port')?.65:1)}
 available(r,p){return !this.tiles[r.at(-1)].state||p.target===r.at(-1)}
 choose(p,paths,t){
  const score=r=>{
   const d=this.tiles[r.at(-1)]
   if(d.id===p.target)return 10000
   return (d.p<0?5:0)+(this.capital(d)?6:0)+2*this.stat(d).income-this.defend(d)*.25-r.length
  }
  return paths.sort((a,b)=>score(b)-score(a))[0]
 }
 order(p){
  const own=this.owned(p)
  if(p.id&&this.s.time<12)return
  if(p.id)this.bot(p,own)
  if(p.target==null&&!p.auto)return
  if(p.target!=null&&!this.sources(p.target,p).length)p.target=null
  let limit=Math.min(4,1+Math.floor(own.length/9))
  const incoming=new Map()
  for(const m of this.s.army)if(m.p===p.id)incoming.set(m.path.at(-1),(incoming.get(m.path.at(-1))||0)+m.n)
  for(const t of own.sort((a,b)=>this.free(b)-this.free(a))){
   if(!limit)break
   let free=this.free(t)
   if(free<3)continue
   const paths=this.routes(t,p).filter(r=>{
    const d=this.tiles[r.at(-1)],need=this.defend(d)
    if(d.p>=0&&this.capital(d)&&this.s.time<60)return false
    if(!this.available(r,p)||(incoming.get(d.id)||0)>need)return false
    if(d.id===p.target)return true
    if(!p.auto||p.target!=null)return false
    return free>need||free>=Math.min(13,this.stat(t).cap-3)
   })
   const path=this.choose(p,paths,t)
   if(!path)continue
   const id=path.at(-1),d=this.tiles[id]
   const n=Math.min(free,Math.max(5,this.defend(d)+3)+(p.study?.[8]===1?10:0))
   t.n-=n;limit--;incoming.set(id,(incoming.get(id)||0)+n)
   this.s.army.push({p:p.id,n,path,age:0,duration:this.duration(path)})
  }
  p.next=this.s.time+(p.target!=null?5:10)
 }
 bot(p,own){
  if(p.target!=null&&!this.sources(p.target,p).length)p.target=null
  const t=this.rng()<.5?this.tiles[p.home]:own[Math.floor(this.rng()*own.length)]
  this.up(t,Math.floor(this.rng()*3),p)
  if(!t.job)this.specialize(t,1+Math.floor(this.rng()*3),p)
 }
 loss(t,p){}
 spoils(t,p){}
 capture(t,p,left){
  const old=this.ps[t.p],cap=this.capital(t)
  if(old)this.loss(t,p)
  this.spoils(t,p)
  t.p=p.id;t.n=Math.min(left,this.stat(t).cap);t.fire=0;t.clock=0;p.captures++;p.gold+=9
  if(p.target===t.id)p.target=null
  this.events.push(['take',t.id,p.id])
  if(!p.id||old?.id===0)this.log(['take',t.id,p.home])
  if(cap){
   old.alive=false
   for(const v of this.owned(old))v.p=p.id
   this.log(['fall',old.home,p.home])
   p.relics=[...new Set([...(p.relics||[]),...(old.relics||[])])];old.relics=[]
  }
  this.check(p)
  if(this.s.phase!=='end'&&!p.id&&p.captures===1)this.s.phase='choice'
 }
 check(p){
  if(!this.me.alive||this.ps.filter(q=>q.alive).length===1||this.owned(p).length>=this.goal){
   this.s.phase='end';this.s.winner=p.id
  }
 }
 arrive(m){
  const p=this.ps[m.p],t=this.tiles[m.path.at(-1)]
  if(!p.alive)return
  if(t.p===m.p){t.n=Math.min(t.n+m.n,this.stat(t).cap);return}
  const left=m.n-this.defend(t)
  if(left>0)this.capture(t,p,left)
  else{t.n=Math.max(0,t.n-Math.max(1,m.n-(t.p>=0?this.stat(t).guard:0)));this.events.push(['loss',t.id,m.p])}
 }
 tick(dt){
  const s=this.s
  if(s.phase!=='play')return
  s.time+=dt
  for(const t of this.lands)if(t.p>=0){
   const p=this.ps[t.p],b=this.stat(t)
   p.gold+=b.income*dt;t.clock+=b.rate*dt
   if(t.clock>=1){t.n=Math.min(b.cap,t.n+1);t.clock--}
   t.fire-=dt
   if(b.shot&&t.fire<=0&&s.army.length){
    const d=distances(this.map,t.id)
    const m=s.army.find(a=>a.p!==p.id&&a.n>0&&this.tiles[a.path.at(-1)].p===p.id&&d[a.path.at(-1)]<=b.range)
    if(m){m.n-=b.shot;t.fire=p.study?.[5]===0?2:4;this.events.push(['shot',t.id,m.path.at(-1)])}
    else{
     const march=s.army.find(a=>a.p===p.id&&a.n>0&&this.tiles[a.path.at(-1)].p!==p.id&&d[a.path.at(-1)]<=b.range)
     if(march){
      const target=this.tiles[march.path.at(-1)]
      target.n=Math.max(0,target.n-b.shot);t.fire=p.study?.[5]===0?2:4
      this.events.push(['shot',t.id,target.id])
     }
    }
   }
  }
  for(const p of this.ps)if(p.alive&&s.time>=p.next){
   p.next=s.time+2;this.order(p)
  }
  for(const m of [...s.army]){
   m.age+=dt
   if(m.n<=0||!this.ps[m.p].alive||m.age>=m.duration){
    s.army.splice(s.army.indexOf(m),1)
    if(m.n>0&&this.ps[m.p].alive)this.arrive(m)
    if(s.phase!=='play')break
   }
  }
 }
}
