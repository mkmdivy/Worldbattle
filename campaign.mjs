// Strategic orders use the same graph as manual marches. No tile is skipped.
export const powers=[
  {id:'supply',art:0,price:32,cd:6,ko:'전선 보급',en:'Resupply',desc:['목표 근처 아군 최대 3곳에 병력 +6씩','Up to 3 friendly towns near the target gain 6 troops each']},
  {id:'boots',art:1,price:50,cd:22,span:16,ko:'강행군',en:'Forced march',desc:['16초간 모든 부대 이동 속도 +65%','All squads move 65% faster for 16s']},
  {id:'wall',art:2,price:65,cd:30,span:20,ko:'철벽 수비',en:'Ramparts',desc:['20초간 모든 영토 방어력 +40%','All lands gain 40% defense for 20s']},
  {id:'banner',art:3,price:80,cd:26,span:15,ko:'진격의 깃발',en:'War banner',desc:['15초간 모든 공격력 +40%','All attacks gain 40% power for 15s']},
  {id:'crown',art:4,price:100,cd:0,ko:'왕실 명성',en:'Renown',desc:['이번 판 생산·공격·방어 각 +3%p, 반복 투자','Repeatable +3 percentage points to growth, attack and defense this round']},
  {id:'chest',art:5,price:120,cd:40,span:28,ko:'총동원',en:'Mobilize',desc:['28초간 병력 생산 2배','Double recruitment for 28s']}
]
export const priceOf=(p,item)=>item.price+(item.id==='crown'?(p.renown||0)*35:0)
export const active=(p,key,t)=>(p?.buffs?.[key]||0)>t
export const boost=p=>(p?.renown||0)*.03
export function routeTo(g,id,target){
  if(!g.map.set.has(target)||!g.players[id]?.alive)return []
  if(g.own[target]===id)return [target]
  const next=new Map([[target,-1]]),q=[target]
  for(const i of q){
    if(g.own[i]===id){
      const path=[]
      for(let j=i;j!==-1;j=next.get(j))path.push(j)
      return path
    }
    for(const j of g.map.nb[i])if(!next.has(j)&&(!g.protectedFrom(j,id)||j===target)){
      next.set(j,i);q.push(j)
    }
  }
  return []
}
function closest(g,id,i){
  const q=[i],seen=new Set(q)
  for(const a of q)for(const j of g.map.nb[a])if(g.own[j]===id&&!seen.has(j)){seen.add(j);q.push(j)}
  return q
}
export function supplyTargets(g,id){
  const p=g.players[id],i=routeTo(g,id,p.objective)[0]??p.home
  return closest(g,id,i).filter(j=>g.arm[j]+g.incoming(j,id)<99).slice(0,3)
}
export function spend(g,id,key){
  const p=g.players[id],item=powers.find(v=>v.id===key)
  if(!p?.alive||g.over||!item||p.coins<priceOf(p,item)||p.cool?.[key]>g.t)return false
  if(key==='supply'){
    const targets=supplyTargets(g,id)
    if(!targets.length)return false
    for(const i of targets)g.arm[i]+=Math.min(6,99-g.arm[i]-g.incoming(i,id))
    g.count()
  }
  p.coins-=priceOf(p,item)
  if(key==='crown')p.renown=(p.renown||0)+1
  if(item.span)(p.buffs??={})[key]=g.t+item.span
  ;(p.cool??={})[key]=g.t+item.cd
  p.purchases=(p.purchases||0)+1
  return true
}
function reinforce(g,p,target){
  let count=0
  for(const i of closest(g,p.id,target).slice(1)){
    const reserve=i===p.home?8:g.map.nb[i].some(j=>g.own[j]>=0&&g.own[j]!==p.id)?4:2
    const n=Math.min(g.arm[i]-reserve,18-count)
    if(n>0&&g.move(i,target,p.id,n,true))count+=g.marches.at(-1).n
    if(count>=18)break
  }
  return count
}
export function clearOrder(p){
  delete p.objective;delete p.waypoints;delete p.rally;delete p.checkAt;delete p.depot
}
export function direct(g,id,target){
  const p=g.players[id]
  if(!p?.alive||g.over||!Number.isInteger(target)||!g.map.set.has(target))return false
  const path=routeTo(g,id,target)
  if(!path.length)return false
  delete p.plan;delete p.depot
  p.waypoints=path;p.objective=target;p.rally=g.own[target]===id;p.checkAt=g.t;p.next=g.t+3
  advanceOrder(g,p)
  return true
}
export function advanceOrder(g,p){
  if(p.objective==null||p.checkAt>g.t)return
  const id=p.id,target=p.objective
  p.checkAt=g.t+.48
  if(!p.rally&&g.own[target]===id&&!p.bot&&g.relic!==target){
    // Secure a new city with one reinforcement wave, then return control.
    p.rally=true;p.depot=true;p.waypoints=[target]
  }
  if((g.own[target]===id)!==p.rally){clearOrder(p);return}
  const path=p.waypoints=routeTo(g,id,target)
  if(!path.length){clearOrder(p);return}
  const [base,next]=path
  if(g.marches.some(m=>m.p===id&&m.expedition===target))return
  if(p.rally){
    if(!g.incoming(base,id)){
      if(p.depot){
        if(g.arm[base]<8&&!g.danger(id))reinforce(g,p,base)
        clearOrder(p);p.next=g.t+6;return
      }
      if(!g.danger(id)||base===p.home)reinforce(g,p,base)
    }
    p.checkAt=g.t+2.4;return
  }
  if(g.incoming(next,id))return
  const sources=g.sources(next,id)
  const half=id===g.human?g.half:p.split
  const plan=sources.map(i=>[i,Math.max(0,Math.min(g.number(i,half),g.arm[i]-(i===p.home?8:1)))])
  const force=plan.reduce((sum,[,n])=>sum+n,0)
  if(!g.shield(next)&&force&&g.odds(next,id,force)>=.55){
    for(const [i,n] of plan)if(n)g.move(i,next,id,n,false)
    p.next=g.t+4.4
  }else if(!g.incoming(base,id))reinforce(g,p,base)
}
export function contract(g,p){
  const tier=p.contracts||0
  const [label,goal,stat]=[
    [['영토 점령','Capture lands'],3,'took'],
    [['병력 확보','Field troops'],Math.min(80,35+tier*2),'total'],
    [['전술 구매','Buy tactics'],2,'purchases'],
    [['영토 점령','Capture lands'],5,'took']
  ][tier%4]
  const value=(p[stat]||0)-(stat==='total'?0:p.baseline||0)
  return {label,value:Math.max(0,Math.min(goal,value)),goal,reward:25+Math.min(tier*4,55)}
}
export function tickCampaign(g,p){
  advanceOrder(g,p)
  const job=contract(g,p)
  if(job.value>=job.goal){
    p.coins+=job.reward;p.contracts=(p.contracts||0)+1
    p.baseline=p.contracts%4===2?p.purchases||0:p.took
    g.event('contract',{id:p.id,i:p.home,gold:job.reward})
  }
}

// Relic rush. Move the scoring city every 45s. Occupation time survives a change of city.
export function nextRelic(g){
  const pool=g.map.ids.filter(i=>i!==g.relic&&!g.capital(i)&&g.map.nb[i].length>=3)
  const open=pool.filter(i=>g.own[i]===-1)
  const choices=open.length?open:pool
  for(const p of g.players)if(g.relic!=null&&p.objective===g.relic)clearOrder(p)
  g.relic=choices[Math.floor(g.rng()*choices.length)]??g.map.ids[0]
  g.shift=g.t+45
  g.event('relic',{i:g.relic})
}
export function tickRelic(g,dt){
  if(g.t>=g.shift)nextRelic(g)
  const p=g.players[g.own[g.relic]]
  if(p){
    p.points=Math.min(90,(p.points||0)+dt)
    p.coins+=dt*.8
  }
  for(const bot of g.live)if(bot.bot&&bot.objective!==g.relic&&bot.home!==g.relic&&(!bot.targetAt||bot.targetAt<=g.t)){
    bot.targetAt=g.t+6
    if(g.own[g.relic]!==bot.id&&routeTo(g,bot.id,g.relic).length<=4)direct(g,bot.id,g.relic)
    else clearOrder(bot)
  }
}

// A hired expedition contests the relic directly using normal combat rules.
export function expedition(g,id){
  const p=g.players[id]
  if(!p?.alive||g.over||g.relic==null||p.coins<35||p.expeditionAt>g.t)return false
  const i=g.relic
  if(g.capital(i)||(g.own[i]===id&&g.arm[i]+g.incoming(i,id)>79))return false
  p.coins-=35;p.purchases=(p.purchases||0)+1;p.expeditionAt=g.t+32
  const m={uid:g.nextID++,at:p.home,path:[i],p:id,n:20,k:0,kind:0,auto:true,expedition:g.relic}
  g.marches.push(m);g.event('depart',{m})
  direct(g,id,g.relic)
  return true
}
