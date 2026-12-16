// UTC keeps the board and retry code identical for players in different time zones.
export const dayKey=(date=new Date())=>date.toISOString().slice(0,10)
export const gates=[0,35,75]
export const picks=[
  [
    [0,'선발대','Vanguard','수도에 병력 16명 합류','16 new troops in the capital'],
    [8,'왕실 금고','Treasury','즉시 70골드 획득','Gain 70 gold now'],
    [1,'바람의 길','Tailwind','이번 판 이동 속도 +30%','March 30% faster all round']
  ],[
    [3,'돌파대','Breakthrough','남은 시간 공격력 +25%','Attack +25% for the rest of the round'],
    [2,'성벽','Citadel','남은 시간 방어력 +35%','Defense +35% for the rest of the round'],
    [5,'전쟁 경제','War economy','남은 시간 골드 수입 2배','Double income for the rest of the round']
  ],[
    [4,'황금 시대','Golden age','남은 시간 생산 속도 2배','Double growth until time runs out'],
    [6,'개척단','Settlers','점령할 때마다 병력 5명 추가','Gain 5 troops per capture'],
    [7,'대역전','Rally','수도에 최대 35명과 80골드','Up to 35 troops at home and 80 gold']
  ]
]
export function dailyRandom(state){
  return ()=>((state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0)/4294967296)
}
export function dailyMatch(Match,world,day=dayKey()){
  const state={day,seed:Number(day.replaceAll('-',''))^0xa3bc94,choices:[],splits:[]}
  const rng=dailyRandom(state)
  const region=['asia','europe','africa','americas','eurafrica','south','world'][Math.floor(Date.parse(day)/86400000)%7]
  const count=region==='world'?24:region==='south'?6:8
  const g=new Match(world,{region,slots:Array.from({length:count},(_,i)=>i)},rng)
  g.blitz=state;g.limit=120;g.queue=false
  return g
}
export function decision(g){
  const k=g.blitz?.choices.length
  return !g.over&&g.me?.alive&&g.t+1e-6>=gates[k]?k:-1
}
export function choose(g,k,index){
  if(k<0||decision(g)!==k||!Number.isInteger(index)||!picks[k]?.[index])return false
  const p=g.me
  g.blitz.choices.push(index)
  if(k===0&&index===0||k===2&&index===2){
    g.arm[p.home]=Math.min(99-g.incoming(p.home,p.id),g.arm[p.home]+(k===0?16:35))
    if(k===2)p.coins+=80
    g.count()
  }else if(!k&&index===1)p.coins+=70
  return true
}
export function score(p){
  return 20*p.took+30*p.maxLands+150*p.kills+40*(p.best||0)+50*(p.contracts||0)
}
export const medals=[800,1800,3200]
export const medal=n=>medals.filter(v=>v<=n).length
export function record(previous,g){
  const points=score(g.me),old=previous?.day===g.blitz.day?previous:{best:0,runs:0}
  const improved=points>old.best
  return {day:g.blitz.day,best:Math.max(points,old.best),runs:old.runs+1,
    splits:improved?[...g.blitz.splits]:old.splits,choices:improved?[...g.blitz.choices]:old.choices}
}
