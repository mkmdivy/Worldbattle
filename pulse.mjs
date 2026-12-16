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
