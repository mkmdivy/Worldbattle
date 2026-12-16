import {Front,distances,level,sum} from './frontier.mjs?v=4'
export const research=[
 [['Toll charter','통행증','Half-price passage','통행료 절반'],['Prospecting','광맥 탐사','Mines pay twice their bonus','광산 추가 수입 두 배']],
 [['Post roads','역참','March 25% sooner','행군 시간 −25%'],['Masons','석공','Forts gain 4 more guard','요새 방어 +4']],
 [['Refuge','피난처','Twice as many artisans escape','피난 기술자 두 배'],['Public works','부역','Upgrades cost 20% less','강화 비용 −20%']],
 [['Mustering','징병','New towers start with 5 more troops','점령 직후 지원군 5명'],['Reach','봉수','All towers reach one tile farther','모든 거점 사거리 +1']],
 [['Guilds','길드','Markets collect 1 more gold per second','시장마다 초당 금화 +1'],['Caravans','대상','Double interest on deposits','예금 이자 두 배']],
 [['Watchfires','횃불','Support fires twice as often','지원 주기 절반'],['Reserves','예비군','Every tower holds 12 more troops','주둔 한도 +12']],
 [['Academy','학당','Each artisan recruits twice as fast','기술자의 모병 효과 두 배'],['Militia','민병','Farms recruit twice as fast','평야 모병 두 배']],
 [['Corsairs','사략선','Ports gain 3 range','항구 사거리 +3'],['Royal mint','조폐국','Claim the current value of your treasury again','현재 보유 금화 두 배']],
 [['Allies','동맹군','Free passage through all city-states','모든 중립국 자유 통행'],['Vanguard','선봉','Depart with up to 10 extra troops','한 번에 최대 10명 더 출정']],
 [['Crossfire','교차 지원','Double support damage','지원 피해 두 배'],['Central levy','수도 징병','Capital recruitment triples','본진 모병 세 배']],
 [['Citadels','성벽','All towers gain 5 guard','전 거점 방어 +5'],['Master builders','장인','Claimed towers gain a free range level','점령 시 사거리 1회 강화']],
 [['Royal road','왕도','Capital reaches every connected frontier','본진에서 연결된 국경 전체 지원'],['Free companies','자유 용병단','20 troops per tower, up to capacity','모든 거점에 최대 20명 충원']]
]
export class Realm extends Front{
 populate(){
  const s=this.s
  for(const p of this.ps)Object.assign(p,{study:[],peak:1})
  const ds=this.ps.map(p=>distances(this.map,p.home))
  const pool=this.map.ids.filter(i=>Math.min(...ds.map(d=>d[i]))>=2&&this.map.nb[i].length>=2)
  const ids=[]
  for(const d of ds){
   const i=pool.find(j=>d[j]===2&&!ids.includes(j))
   if(i!=null)ids.push(i)
  }
  while(ids.length<Math.min(pool.length,Math.max(3,Math.floor(this.map.ids.length/10)))){
   const i=pool[Math.floor(this.rng()*pool.length)]
   if(!ids.includes(i))ids.push(i)
  }
  ids.forEach((i,j)=>{
   const t=this.tiles[i],kind=(j+s.seed%3)%3
   t.n=kind===2?24:14
   t.state={kind,vault:kind===2?15:35,deposit:{},pass:[],debt:{},ally:null}
  })
 }
 has(p,k,v=0){return p?.study?.[k]===v}
 threshold(k){return Math.round(3+(this.goal-4)*k/11)}
 ready(p=this.me){return !!p?.alive&&p.study.length<12&&p.peak>=this.threshold(p.study.length)&&this.s.phase!=='end'}
 study(v,p=this.me){
  if(!this.ready(p)||![0,1].includes(v))return false
  let k=p.study.length;p.study.push(v)
  if(k===7&&v)p.gold*=2
  if(k===11&&v)for(const t of this.owned(p))t.n=Math.min(this.stat(t).cap,t.n+20)
  return true
 }
 stat(t){
  const b=super.stat(t),p=this.ps[t.p]
  if(!p)return b
  if(this.has(p,0,1)&&t.trait==='mine')b.income+=.6
  if(this.has(p,1,1)&&t.trait==='fort')b.guard+=4
  if(this.has(p,3))b.cap+=5
  if(this.has(p,3,1))b.range++
  if(this.has(p,4)&&t.job===2)b.income++
  if(this.has(p,5,1))b.cap+=12
  if(this.has(p,6))b.rate+=t.artisan*.12
  if(this.has(p,6,1)&&t.trait==='farm')b.rate*=2
  if(this.has(p,7)&&t.trait==='port')b.range+=3
  if(this.has(p,9))b.shot*=2
  if(this.has(p,9,1)&&this.capital(t))b.rate*=3
  if(this.has(p,10))b.guard+=5
  if(this.has(p,11)&&this.capital(t))b.range=this.map.ids.length
  return b
 }
 duration(path){return super.duration(path)*(this.ps[this.tiles[path[0]].p]?.relics?.includes('horse')?.65:1)*(this.has(this.ps[this.tiles[path[0]].p],1)?.75:1)}
 cost(t,k){return Math.ceil(super.cost(t,k)*(this.has(this.ps[t.p],2,1)?.8:1))}
 traversable(t,p){return super.traversable(t,p)||!!t.state&&(t.state.pass.includes(p.id)||this.has(p,8)||p.relics?.includes('gate'))}
 adjacent(t,p){return this.map.nb[t.id].some(i=>this.tiles[i].p===p.id)}
 toll(p){return this.has(p,0)?9:18}
 canAlly(t,p){
  let rivals=this.ps.filter(q=>q.alive&&q!==p)
  return t.state?.ally==null&&rivals.length>=2&&this.owned(p).length<Math.max(...rivals.map(q=>this.owned(q).length))&&this.owned(p).length<=3
 }
 deal(t,act,p=this.me){
  const f=t.state
  if(!f||!p?.alive||this.s.phase==='end'||!this.adjacent(t,p))return false
  const id=p.id,bal=f.deposit[id]||0
  if(act==='pass'&&!this.traversable(t,p)&&p.gold>=this.toll(p)){
   p.gold-=this.toll(p);f.vault+=this.toll(p);f.pass.push(id)
  }else if(act==='save'&&f.kind===1&&p.gold>=30){
   p.gold-=30;f.vault+=30;f.deposit[id]=bal+30
  }else if(act==='cash'&&bal>0&&f.vault>=bal){
   p.gold+=bal;f.vault-=bal;delete f.deposit[id]
  }else if(act==='borrow'&&f.kind===1&&!f.debt[id]&&f.vault>=40){
   p.gold+=40;f.vault-=40;f.debt[id]=50
  }else if(act==='hire'&&f.kind===2&&t.n>=10&&p.gold>=24){
   p.gold-=24;f.vault+=24;t.n-=8;const dest=this.tiles[p.home];dest.n+=8
  }else if(act==='ally'&&this.canAlly(t,p)&&p.gold>=20){
   f.ally=id;p.gold-=20;f.vault+=20
   if(!f.pass.includes(id))f.pass.push(id)
  }else return false
  if(!id&&p.target===t.id)p.target=null
  this.log([act,t.id,p.home]);return true
 }
 loss(t,p){
  const old=this.ps[t.p]
  if(level(t)>1&&old.home!==t.id){
   const home=this.tiles[old.home],saved=Math.ceil((level(t)-1)/3)*(this.has(old,2)?2:1)
   home.artisan+=saved
   if(!old.id)this.log(['refuge',t.id,old.home,saved])
   t.up=t.up.map(v=>Math.floor(v/2));if(level(t)<3)t.job=0
  }
 }
 spoils(t,p){
  const f=t.state
  if(f){
   const loot=Math.floor(f.vault)
   p.gold+=loot
   if(f.kind!==1)p.relics=[...new Set([...(p.relics||[]),f.kind===2?'horse':'gate'])]
   for(const [id,n] of Object.entries(f.debt))if(+id!==p.id)this.ps[id].creditor={id:p.id,n}
   this.log(['loot',t.id,p.home,loot])
   delete t.state
  }
  if(this.has(p,10,1))t.up[1]++
 }
 capture(t,p,left){
  super.capture(t,p,left+(this.has(p,3)?5:0))
  p.peak=Math.max(p.peak,this.owned(p).length)
 }
 check(p){
  super.check(p)
  if(this.s.phase==='end')return
  const cities=this.lands.filter(t=>t.state?.ally===p.id)
  if(cities.length&&this.owned(p).length+sum(cities,t=>this.map.nb[t.id].filter(i=>this.tiles[i].p<0).length+1)>=this.goal){
   const land=new Set(cities.flatMap(t=>[t.id,...this.map.nb[t.id].filter(i=>this.tiles[i].p<0&&!this.tiles[i].state)]))
   if(this.owned(p).length+land.size>=this.goal){this.s.phase='end';this.s.winner=p.id;this.s.shared=true}
  }
 }
 bot(p,own){
  if(this.ready(p))this.study(this.rng()<.5?0:1,p)
  const choices=this.lands.filter(t=>t.state&&this.adjacent(t,p))
  if(choices.length&&this.rng()<.55){
   const t=choices[Math.floor(this.rng()*choices.length)]
   if(this.canAlly(t,p))this.deal(t,'ally',p)
   else if(!this.traversable(t,p))this.deal(t,'pass',p)
   else if(t.state.kind===1&&this.rng()<.6)this.deal(t,p.gold<40?'borrow':'save',p)
   else if(t.state.kind===2&&this.rng()<.4)this.deal(t,'hire',p)
   else if(p.target==null&&t.state.vault>40)p.target=t.id
  }
  super.bot(p,own)
 }
 tick(dt){
  const s=this.s,prev=s.time
  super.tick(dt)
  if(s.time===prev||s.phase==='end')return
  if(Math.floor(prev)!==Math.floor(s.time)){
   for(const t of this.lands)if(t.state){
    const f=t.state
    if(Math.floor(s.time)%12===0&&t.n<42&&f.vault>=sum(Object.values(f.deposit),v=>v)+3){f.vault-=3;t.n++}
    for(const [id,n] of Object.entries(f.deposit)){
     const interest=n*(this.has(this.ps[id],4,1)?.008:.004)
     f.deposit[id]+=interest;f.vault+=interest
    }
    for(const [id,n] of Object.entries(f.debt)){
     const q=this.ps[id],due=Math.min(n,q.gold,1)
     q.gold-=due;f.vault+=due;f.debt[id]-=due
    }
   }
   for(const p of this.ps)if(p.creditor&&p.alive){
    const c=p.creditor,due=Math.min(c.n,p.gold,1)
    p.gold-=due;this.ps[c.id].gold+=due;c.n-=due
    if(!c.n)delete p.creditor
   }
   if(s.time>=900){s.phase='end';s.winner=this.ps.slice().sort((a,b)=>this.owned(b).length-this.owned(a).length||b.gold-a.gold)[0].id}
  }
 }
}
