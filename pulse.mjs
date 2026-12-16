export function standing(g){
  const ranked=g.ranks.filter(x=>x.alive),p=g.me
  const relic=g.relic!=null,metric=x=>relic?Math.floor(x.points||0):x.lands
  const rival=ranked.find(x=>x.id!==p?.id)
  const value=metric(p?.alive?p:ranked[0])
  return {place:ranked.indexOf(p)+1,alive:ranked.length,value,gap:rival?value-metric(rival):0}
}
export function objective(royale,relic,lang){
  return (relic?['보물 도시를 총 90초 지키세요','Hold the relic city for 90s']:
    royale?['수도를 지키고 마지막까지 살아남으세요','Protect your capital. Be the last standing.']:
    ['수도를 지키고 영토 60%를 차지하세요','Protect your capital. Take 60% of the map.'])[lang]
}

// Preview uses the same multipliers and production caps as the simulation.
export function preview(g,p){
  let rate=0
  for(const i of g.map.ids){
    if(g.own[i]!==p.id||g.arm[i]>=(p.home===i?45:30)||g.arm[i]+g.incoming(i,p.id)>=99)continue
    rate+=g.rate(i)
  }
  const growth=1+.2*p.level[0]+(p.renown||0)*.03
  const [attack,defense]=g.strength(p.home,p.id,10)
  const base=[rate*60,attack,defense]
  const next=base.map((value,i)=>value*(1+(i?.135:.2)/(i?1+p.level[i]*.135+(p.renown||0)*.03:growth)))
  return {base,next}
}
export function supplyPlan(g,p,targets){
  return targets.map(i=>({i,n:Math.max(0,Math.min(6,99-g.arm[i]-g.incoming(i,p.id)))}))
}
export function suggest(g,p,rate){
  const danger=g.danger(p.id)
  const orders=danger?['wall',2,'supply',0,1]:
    p.chain?[1,'banner','boots',0,2]:rate>0?[0,1,2]:[1,2,0]
  return [...orders,'crown','chest','supply','boots','banner','wall']
}
