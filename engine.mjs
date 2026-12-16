import {dailyRandom,decision,score} from './blitz.mjs?v=sprint1'
import {nextRelic,tickRelic,active,boost,tickCampaign,spend,clearOrder} from './campaign.mjs?v=city1'
// World Battle. All gameplay is independent of the scene and DOM.
export const MODES = {
  europe:   ['유럽','Europe',8,[-12,60,25,71]],
  world:    ['세계','World',9,null],
  asia:     ['아시아','Asia',11,[62,150,-12,60]],
  africa:   ['아프리카','Africa',10,[-20,55,-36,38]],
  south:    ['남아메리카','S. America',12,[-90,-30,-56,14]],
  americas: ['아메리카','Americas',13,[-130,-32,-56,62]],
  eurafrica:['유럽 · 아프리카','Europe & Africa',8,[-20,55,-36,71]]
}
export const realms = [
  ['GB','왕실 기사','Royal Knight','kingdoms',0,'guard','GB DE PL BE NL LU AT CH CZ HU SK RO BG HR SI GR GE LT LV EE ME AL MK CY FK GS'],
  ['JP','붉은 무사','Crimson Samurai','kingdoms',1,'charge','JP'],
  ['IR','비취 궁수','Jade Archer','kingdoms',2,'bow','IR TR SA AM OM AE IQ SY IL PS JO YE QA KW BH LB AZ'],
  ['NO','북해의 방패','North Sea Guard','kingdoms',3,'guard','NO DK SE FI GL IS FO AX'],
  ['KR','청룡 무관','Azure Sentinel','kingdoms',8,'bow','KR KP'],
  ['NG','사바나의 창','Savanna Spear','kingdoms',9,'charge','NG CM CD CG ZA GN KE TZ ML UG AO BJ BF CI GA MZ ZW SN SD SS NE SO NA BW CF ZM RW MW GM TD MR MG SL GN LR GW LS BI CV KM DJ GQ TG SZ MU'],
  ['MN','초원 기병','Steppe Rider','kingdoms',10,'horse','MN KZ UZ TM KG TJ'],
  ['FR','백합 근위대','Royal Musketeer','kingdoms',11,'bow','FR LU TF'],
  ['CN','금룡 장군','Golden Dragon','captains',0,'charge','CN TW HK MO'],
  ['IN','사프란 용사','Saffron Guard','captains',1,'guard','IN PK BD AF NP BT LK MV'],
  ['EG','태양의 수호자','Sun Keeper','captains',2,'guard','EG'],
  ['ET','고원의 왕','Highland King','captains',3,'guard','ET ER'],
  ['IT','제국 백부장','Centurion','captains',4,'guard','IT MT'],
  ['RU','설원의 용사','Snow Warden','captains',5,'guard','RU BY UA MD RS BA'],
  ['ES','황금 원정대','Golden Vanguard','captains',6,'charge','ES PT AD'],
  ['IE','숲의 수호자','Forest Guardian','captains',7,'bow','IE'],
  ['MX','독수리 전사','Eagle Warrior','captains',8,'charge','MX GT HN SV BZ NI CR PA'],
  ['BR','밀림 사수','Rainforest Archer','captains',9,'bow','BR VE CO GY SR GF'],
  ['AR','팜파스 기수','Pampas Rider','captains',10,'horse','AR CL UY PY'],
  ['PE','태양 전사','Sun Warrior','captains',11,'charge','PE BO EC'],
  ['US','서부 개척대','Frontier Marshal','captains',12,'horse','US PR CU DO HT BS JM KY VI VC TT'],
  ['CA','단풍 정찰대','Maple Scout','captains',13,'horse','CA'],
  ['AU','아웃백 기수','Outback Scout','captains',14,'horse','AU NZ PG FJ NR NC WS KI PF SB VU'],
  ['ID','가루다 근위대','Garuda Guard','captains',15,'charge','ID MY PH BN TL'],
  ['VA','황금 근위대','Golden Sentinel','legends',0,'guard','VA'],
  ['MC','장미 기사단','Rose Guard','legends',1,'gold','MC'],
  ['SG','사자 근위대','Lion Guard','legends',2,'supply','SG'],
  ['LI','알프스 사수','Alpine Marksman','legends',3,'bow','LI'],
  ['SM','푸른 깃털 기사','Sky Knight','legends',4,'charge','SM'],
  ['MA','사막의 기수','Desert Rider','legends',5,'horse','MA DZ LY TN EH'],
  ['TH','황금 사원지기','Temple Guard','legends',6,'guard','TH VN MM KH LA'],
  ['GH','황금 해안대','Gold Coast Guard','legends',7,'gold','GH']
]
export const RARES = {VA:93,MC:92,LI:94,SM:93,SG:194}
export const trait = {
  guard:['방어력 +15%','Defense +15%','방어력 +40%','Defense +40%'],
  charge:['돌격력 +12%','Assault +12%','돌격력 +35%','Assault +35%'],
  horse:['이동 속도 +25%','March speed +25%'],
  bow:['원거리 지원 속도 +25%','Ranged support +25%','원거리 지원 속도 +60%','Ranged support +60%'],
  gold:['골드 수입 +20%','Gold income +20%','골드 수입 +60%','Gold income +60%'],
  supply:['병력 생산 +40%','Recruitment +40%','병력 생산 +40%','Recruitment +40%']
}
const commanderIndex=new Map()
realms.forEach((hero,i)=>hero[6].split(' ').forEach(code=>commanderIndex.set(code,i)))
realms.forEach((hero,i)=>commanderIndex.set(hero[0],i))
export const heroOf=code=>commanderIndex.get(code)??0
const cityCountry={13:'SE',32:'US',70:'DE',71:'BY',72:'UA',89:'US',93:'IT',94:'AT',95:'RO',97:'GE',116:'AM',120:'KG',126:'KR',136:'SY',140:'AF',142:'BT',158:'NP',159:'BD',162:'GT',164:'SN',166:'NE',173:'TH',174:'VN',176:'VE',179:'CI',189:'CM',190:'CF',191:'RW',194:'BN',200:'CD',202:'BI',211:'MW',218:'ZW',225:'PY',233:'CL'}
const displayNames={100:['Astana','아스타나'],72:['Kyiv','키이우'],112:['Washington','워싱턴'],68:['Dublin','더블린'],15:['Urals','우랄'],45:['Kostroma','코스트로마']}
export const terrain=t=>{let lat=84-t.y/2,lon=t.x/2-180
  if(lat>=61)return 2
  if((lat<36&&lat>13&&lon>-18&&lon<69)||(lat<-18&&lat>-34&&lon>116&&lon<143)||(lat>37&&lat<48&&lon>52&&lon<106))return 1
  return Math.abs(lat)<18||t.id%7===0?3:0
}
export function prepareBoard(board,map,voices={}){
  const cards=Object.create(null)
  const names=['ko','en'].map(lang=>{
    try{return new Intl.DisplayNames([lang],{type:'region',style:'short'})}catch{return null}
  })
  for(const [ko,code,en] of map.meta){if(!/^[A-Z]{2}$/.test(code)||cards[code])continue
    cards[code]={code,name:[names[0]?.of(code)||ko,names[1]?.of(code)||en],hero:heroOf(code),voice:voices[code]||null,rare:code in RARES}}
  for(const [k,v] of Object.entries({IR:['이란','Iran'],ID:['인도네시아','Indonesia'],TR:['튀르키예','Türkiye'],LY:['리비아','Libya'],AE:['아랍에미리트','UAE'],BA:['보스니아 헤르체고비나','Bosnia & Herzegovina'],RU:['러시아','Russia'],KR:['대한민국','South Korea'],US:['미국','United States'],VA:['바티칸','Vatican City'],SM:['산마리노','San Marino'],KZ:['카자흐스탄','Kazakhstan'],TG:['토고','Togo'],TZ:['탄자니아','Tanzania'],CD:['콩고민주공화국','DR Congo'],SS:['남수단','South Sudan'],MM:['미얀마','Myanmar'],GL:['그린란드','Greenland'],GB:['영국','United Kingdom'],MN:['몽골','Mongolia'],AU:['호주','Australia']})) if(cards[k])cards[k].name=v
  const cells=board.terr.map(t=>{
    const code=cityCountry[t.id]||t.a2
    const name=displayNames[t.id]||t.name
    const spec=t.city===2?(t.id%3===0?'fort':t.id%3===1?'range':'mine'):t.city===1?(t.id%2?'range':'mine'):'wild'
    const cont=t.id===72?2:t.id===194?4:t.cont
    return {...t,code,cont,name:[name[1],name[0]],ground:terrain(t),spec}
  })
  // Label repeated country placeholders as sectors, in stable west-to-east order.
  for(const lang of [0,1]){
    const groups=new Map()
    for(const t of cells){
      const label=t.name[lang]
      if(!groups.has(label))groups.set(label,[])
      groups.get(label).push(t)
    }
    for(const [label,group] of groups)if(group.length>1){
      group.sort((a,b)=>a.x-b.x||a.y-b.y)
      group.forEach((t,i)=>{
        const short=lang?t.code:label==='러시아 연방'?'러시아':label
        t.name[lang]=short+' '+String.fromCharCode(65+i)
      })
    }
  }
  // Allocate each half-degree land pixel to its nearest playable hex. Longitude cells shrink toward the poles.
  let origins=[],byCell=cells.map(()=>new Map()),cache={}
  map.rle.split('|').forEach((row,y)=>{let x=0
    const weight=Math.cos((map.LAT0-(y+.5)*map.STEP)*Math.PI/180)
    for(const run of row.split(',')){let [v,n]=run.split('.').map(k=>parseInt(k,36))
      const code=v?map.meta[v-1][1]:null
      if(code&&cards[code])for(let pos=x;pos<x+n;pos++){
        const key=Math.floor(pos/3)+':'+Math.floor(y/3)
        let id=cache[key]
        if(id===undefined){let min=Infinity
          for(const t of cells){const d=(t.x-pos-.5)**2+(t.y-y-.5)**2;if(d<min){min=d;id=t.id}}
          cache[key]=id}
        let group=byCell[id];group.set(code,(group.get(code)||0)+weight)
      }x+=n
    }
  })
  byCell.forEach((g,i)=>g.forEach((weight,code)=>origins.push({code,i,weight})))
  const continents=board.conts.map((c,id)=>({...c,ids:cells.filter(t=>t.cont===id).map(t=>t.id)}))
  return {cells,cards,origins,lanes:board.lanes,continents}
}
export function makeRegion(world,key){
  const box=MODES[key][3],cells=world.cells
  let inside=new Set(cells.filter(t=>!box||(t.lx/2-180>=box[0]&&t.lx/2-180<=box[1]&&84-t.ly/2>=box[2]&&84-t.ly/2<=box[3])).map(t=>t.id)),ids=[]
  while(inside.size){let q=[inside.values().next().value];inside.delete(q[0])
    for(const i of q)for(const o of cells[i].nb)if(inside.delete(o))q.push(o)
    if(q.length>ids.length)ids=q
  }
  ids.sort((a,b)=>a-b)
  let set=new Set(ids),nb=cells.map(t=>set.has(t.id)?t.nb.filter(j=>set.has(j)):[])
  const weights=world.origins.filter(o=>set.has(o.i)),total=weights.reduce((a,t)=>a+t.weight,0)
  const rare=Object.keys(RARES).filter(code=>set.has(RARES[code]))
  let xs=ids.map(i=>cells[i].x),ys=ids.map(i=>cells[i].y)
  return {key,ids,set,nb,weights,total,rare,goal:Math.ceil(.6*ids.length),bounds:[Math.min(...xs)-9,Math.min(...ys)-10,Math.max(...xs)+9,Math.max(...ys)+10],continents:world.continents.map(c=>c.ids.filter(i=>set.has(i)))}
}
export function lottery(region,random=Math.random){
  if(region.rare.length&&random()<.005){const code=region.rare[Math.floor(random()*region.rare.length)];return {code,i:RARES[code]}}
  let k=random()*region.total
  for(const q of region.weights)if((k-=q.weight)<=0)return q
  return region.weights.at(-1)
}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const DIFF=['easy','normal','hard']
export const WINDOW=4.2
export const chainWindow=n=>n>=8?1.65:n>=5?2.45:n>=3?3.25:WINDOW
export const RUSH=6
export const GRACE=60
export const cost=(p,k)=>p.level[k]>=4?Infinity:[25,55,100,170][p.level[k]]
export const HARD=99
export const stackType=(world,i,count)=>world.cells[i].spec==='range'?1:world.cells[i].spec==='fort'?2:count>=18?3:0
const pick=(arr,rng)=>arr[Math.floor(arr.length*rng())]
export function marchRate(g,m){
  if(m.expedition!=null)return .4
  const cells=g.world.cells
  const duration=Math.min(3,Math.max(.66,dist(cells[m.at],cells[m.path[0]])/17.32*.91))
  return (g.blitz&&m.p===g.human&&g.blitz.choices[0]===2?1.3:1)*(active(g.players[m.p],'boots',g.t)?1.65:1)*(m.rush?1.5:1)*(g.perk(g.players[m.p],'horse')?1.25:1)*(g.frenzy?1.3:1)/duration
}
export function eta(g,m){
  let total=(1-m.k)/marchRate(g,m)
  for(let i=1;i<m.path.length;i++){
    total+=1/marchRate(g,{...m,at:m.path[i-1],path:[m.path[i]]})
  }
  return Math.max(.1,Math.ceil(total*10)/10)
}
export function marchProgress(g,m,now,remainder,history){
  const remote=g.duel&&g.human>0,rate=marchRate(g,m)
  const elapsed=remote?Math.min(.3,Math.max(0,(now-(g.frameAt??now))/1000)):remainder
  let k=Math.min(1,m.k+elapsed*rate)
  if(!remote)return k
  const last=history.get(m.uid)
  if(last?.at===m.at){
    const dt=Math.max(0,Math.min(.12,(now-last.now)/1000))
    const predicted=Math.min(k+.06,last.k+dt*rate)
    k=Math.max(last.k,Math.min(1,k+(predicted-k)*Math.exp(-dt/.08)))
  }
  history.set(m.uid,{at:m.at,k,now})
  return k
}
export class Match{
  constructor(world,options={},rand=Math.random){
    this.world=world;this.rng=rand;this.emit=()=>{}
    this.region=options.region||'world';this.map=makeRegion(world,this.region)
    this.diff=options.diff||'normal';this.limit=this.region==='world'?900:420
    this.own=world.cells.map(t=>this.map.set.has(t.id)?-1:-2)
    this.arm=world.cells.map(t=>this.map.set.has(t.id)?(t.city===2?5:t.city===1?3:2)+Math.floor(rand()*3):0)
    this.acc=this.arm.map(()=>0);this.cd=this.arm.map(()=>rand()*4)
    this.marches=[];this.t=0;this.nextID=1;this.over=false;this.winner=-1;this.combo=0;this.lastCapture=-10;this.contOwner=[]
    this.duel=!!options.duel;this.queue=!options.watch;this.half=false;this.auto=true;this.human=options.watch?-1:0;this.frenzy=false;
    this.players=[];this.selected=-1
    const seeds=[]
    const first=this.map.set.has(options.spawn)?{i:options.spawn,code:world.cells[options.spawn].code}:lottery(this.map,rand)
    const slots=options.slots||[0,1,2,3]
    this.royale=slots.length>4
    if(this.royale)this.map.goal=this.map.ids.length
    for(let id=0;id<slots.length;id++){
      let i=first.i,code=first.code
      if(id>0){
        const avail=this.map.ids.filter(i=>this.map.nb[i].length>1&&!seeds.includes(i))
        const sc=i=>Math.min(...seeds.map(s=>dist(world.cells[i],world.cells[s])))*(.78+rand()*.32)*(world.cells[i].city?1.12:1)
        let max=-1
        for(const v of avail){let score=sc(v);if(score>max){i=v;max=score}}
        code=world.cells[i].code
      }
      seeds.push(i)
      this.players.push({id,bot:this.duel?id>=(options.humans??2):id!==this.human,assist:true,split:false,slot:slots[id],code,hero:heroOf(code),home:i,capital:i,alive:true,took:0,kills:0,coins:40,level:[0,0,0],next:2.5+rand()*2,upgradeAt:9+rand()*9,boost:id===0&&options.bonus==='double',maxLands:1})
      this.own[i]=id;this.arm[i]=18
    }
    // When the capital is an island with one link, take a second tile through its neighbor.
    for(const p of this.players){
      const held=[p.home]
      while(held.length<3){
        const choices=held.map(i=>this.map.nb[i].filter(j=>this.own[j]===-1)).find(list=>list.length)
        if(!choices)break
        const j=pick(choices,rand);this.own[j]=p.id;this.arm[j]=6;held.push(j)
      }
      this.arm[p.home]+=6*(3-held.length)
    }
    // Let players see the first production cycle before any assisted launch.
    for(const p of this.players)if(!p.bot)p.next=8
    this.count();this.updateRegions()
    if(options.relic&&!this.duel){
      this.limit=360;this.map.goal=90
      for(const p of this.players)p.points=0
      nextRelic(this)
    }
  }
  get me(){return this.players[this.human]}
  get remaining(){return Math.max(0,this.limit-this.t)}
  get live(){return this.players.filter(p=>p.alive)}
  get ranks(){return [...this.players].sort((a,b)=>Number(b.alive)-Number(a.alive)||(b.points||0)-(a.points||0)||b.lands-a.lands||b.total-a.total||b.took-a.took||a.id-b.id)}
  count(){
    for(const p of this.players){p.lands=0;p.total=0;p.mines=0;p.towers=0;p.forts=0}
    for(const i of this.map.ids){const p=this.players[this.own[i]];if(!p)continue
      p.lands++;p.total+=this.arm[i];const s=this.world.cells[i].spec
      if(s==='mine')p.mines++;if(s==='range')p.towers++;if(s==='fort')p.forts++
    }
    for(const m of this.marches)this.players[m.p].total+=m.n
    for(const p of this.players)p.maxLands=Math.max(p.lands,p.maxLands)
  }
  event(type,data){this.emit({type,...data})}
  updateRegions(){
    this.contOwner=this.map.continents.map((ids,c)=>{
      if(ids.length<3)return -1
      const owner=this.own[ids[0]]
      if(owner<0||!ids.every(i=>this.own[i]===owner))return -1
      if(this.contOwner[c]!==owner)this.event('continent',{owner,c})
      return owner
    })
  }
  perk(p,type){return realms[p.hero][5]===type}
  rate(i){
    const p=this.players[this.own[i]];if(!p)return 0
    const t=this.world.cells[i];const r=p.home===i?.64:t.city===2?.32:t.city===1?.23:.15
    return r*(this.blitz&&p===this.me&&this.blitz.choices[2]===0?2:1)*(p.boost?2:1)*(this.perk(p,'supply')?1.4:1)*(1+p.level[0]*.2+boost(p))*(active(p,'chest',this.t)?2:1)*(this.contOwner[t.cont]===p.id?2:1)*(this.frenzy?1.7:1)
  }
  production(i){
    const id=this.own[i]
    if(id<0)return 0
    return this.arm[i]>=(this.capital(i)?45:30)||this.arm[i]+this.incoming(i,id)>=HARD?0:this.rate(i)
  }
  income(p){return (this.blitz&&p===this.me&&this.blitz.choices[1]===2?2:1)*(.63+.075*p.lands+.21*p.mines)*(this.perk(p,'gold')?(p.code==='MC'?1.6:1.2):1)}
  recruit(id,i){
    const p=this.players[id]
    if(this.over||!p?.alive||this.own[i]!==id||p.coins<18)return 0
    const n=Math.min(8,HARD-this.arm[i]-this.incoming(i,id))
    if(n<=0)return 0
    p.coins-=18;this.arm[i]+=n;this.count()
    return n
  }
  upgrade(id,k){
    const p=this.players[id];if(!p?.alive||this.over||![0,1,2].includes(k)||p.coins<cost(p,k))return false
    p.coins-=cost(p,k);p.level[k]++;this.event('level',{id,k});return true
  }
  capital(i){return this.own[i]>=0&&this.players[this.own[i]].home===i}
  shield(i){return this.t<GRACE&&this.capital(i)}
  protectedFrom(i,id){return this.own[i]!==id&&this.shield(i)}
  reach(src,id){
    if(this.own[src]!==id||id<0)return new Map()
    const prev=new Map([[src,-1]]),q=[src]
    for(const i of q)if(this.own[i]===id)for(const j of this.map.nb[i])if(!prev.has(j)){prev.set(j,i);q.push(j)}
    prev.delete(src);return prev
  }
  danger(id=this.human){
    const p=this.players[id]
    if(!p?.alive||this.over)return 0
    return this.marches.reduce((n,m)=>m.p!==id&&m.path.at(-1)===p.home?n+m.n:n,0)
  }
  guard(id=this.human){
    const p=this.players[id]
    if(!this.danger(id)||this.shield(p.home)||p.guardReady>this.t)return 0
    p.guardUntil=this.t+2;p.guardReady=this.t+14
    return 1
  }
  // Recommendations protect the capital and leave a garrison. Direct drags still allow an all-in.
  available(i,id){
    const p=this.players[id],half=id===this.human?this.half:!!p.split
    const reserve=p.home===i?8:this.map.nb[i].some(j=>this.own[j]>=0&&this.own[j]!==id)?3:2
    return Math.max(0,Math.min(this.number(i,half),this.arm[i]-reserve))
  }
  // Chain suggestions stay on the front the player opened.
  recommend(previous=-1){
    const p=this.me
    if(!p?.alive||this.over||this.selected>=0||this.danger())return null
    if(this.marches.some(m=>m.p===p.id&&this.own[m.path.at(-1)]!==p.id))return null
    const anchor=p.chain?p.route?.at(-1):null
    const front=new Set()
    for(const i of this.map.ids)if(this.own[i]===p.id){
      for(const j of this.map.nb[i])if(this.own[j]!==p.id)front.add(j)
    }
    let best=null,high=-1
    for(const i of front){
      if(this.shield(i)||this.incoming(i,p.id)||p.plan?.target===i)continue
      if(anchor!=null&&this.own[anchor]===p.id&&dist(this.world.cells[anchor],this.world.cells[i])>36)continue
      const sources=this.sources(i,p.id)
      if(!this.shield(p.home)&&sources.includes(p.home)&&!this.half&&this.map.nb[p.home].some(j=>this.own[j]>=0&&this.own[j]!==p.id))continue
      const n=sources.reduce((sum,j)=>sum+this.available(j,p.id),0)
      const odds=this.odds(i,p.id,n)
      if(odds<.65)continue
      const tile=this.world.cells[i]
      const score=odds+(this.capital(i)?2:tile.spec==='mine'?.24:tile.spec==='range'?.18:.04)+(i===previous?.36:0)+(p.chain&&!p.route?.includes(i)?.5:0)
      if(score>high){high=score;best={i,n,def:this.arm[i]}}
    }
    return best
  }
  strength(i,id,force){
    const p=this.players[id],def=this.players[this.own[i]]
    const atk=force*(this.blitz&&p===this.me&&this.blitz.choices[1]===0?1.25:1)*(1+p.level[1]*.135+boost(p))*(active(p,'banner',this.t)?1.4:1)*(this.perk(p,'charge')?(p.code==='SM'?1.35:1.12):1)
    let guard=(this.capital(i)?1.35:1)*(this.world.cells[i].spec==='fort'?1.23:1)
    if(this.relic!=null&&this.capital(i))guard*=1.6
    if(def?.home===i&&def.guardUntil>this.t)guard*=1.8
    if(this.blitz&&def===this.me&&this.blitz.choices[1]===1)guard*=1.35
    if(def)guard*=(1+def.level[2]*.135+boost(def))*(active(def,'wall',this.t)?1.4:1)*(this.perk(def,'guard')?(def.code==='VA'?1.4:1.15):1)
    return [atk,Math.max(1,this.arm[i])*guard]
  }
  odds(i,id,n){
    if(n<=0||this.shield(i))return 0
    const [a,d]=this.strength(i,id,n)
    return Math.max(.02,Math.min(.98,.5+Math.tanh((a-d)/Math.sqrt(a+d+1)*.92)*.49))
  }
  number(i,half=this.half){return Math.max(0,half?Math.floor(this.arm[i]/2):this.arm[i]-1)}
  sources(target,id){
    return this.map.nb[target]?.filter(i=>this.own[i]===id&&this.arm[i]>1)||[]
  }
  move(src,target,id,n,auto=false){
    if(this.over||!this.players[id]?.alive||this.own[src]!==id||this.protectedFrom(target,id)||!this.map.set.has(target)||!Number.isFinite(n))return false
    const prev=this.reach(src,id);if(!prev.has(target))return false
    const path=[];for(let i=target;i!==src;i=prev.get(i))path.unshift(i)
    n=Math.min(this.arm[src]-1,Math.floor(n));if(n<1)return false
    if(this.own[target]===id)n=Math.min(n,HARD-this.arm[target]-this.incoming(target,id))
    if(n<1)return false
    const m={uid:this.nextID++,at:src,path,p:id,n,k:0,kind:stackType(this.world,src,n),auto,rush:!auto&&this.players[id].rushUntil>this.t}
    this.arm[src]-=n;this.marches.push(m);this.event('depart',{m});return true
  }
  incoming(i,id){return this.marches.reduce((n,m)=>n+(m.p===id&&m.path.at(-1)===i?m.n:0),0)}
  // One follow-up per player, linked to a march already on the map.
  followSource(i,id){
    if(!this.map.set.has(i)||this.own[i]===id||this.shield(i))return -1
    let best=-1,size=0
    for(const m of this.marches){
      const j=m.path.at(-1)
      if(!m.auto&&m.p===id&&this.own[j]!==id&&this.map.nb[i].includes(j)&&m.n>size){
        size=m.n;best=j
      }
    }
    return best
  }
  follow(i,id=this.human,source=this.followSource(i,id)){
    const p=this.players[id]
    if(!p?.alive||this.over)return 0
    if(p.plan?.target===i){delete p.plan;return -1}
    if(!this.map.set.has(i)||!this.map.nb[i]?.includes(source)||this.protectedFrom(i,id)||this.own[i]===id)return 0
    const half=id===this.human?this.half:!!p.split
    // A guest's request can arrive just after the source changed hands.
    if(this.own[source]===id){
      const count=this.number(source,half)
      if(!this.move(source,i,id,count))return 0
      p.next=this.t+4.4
      return count
    }
    if(!this.marches.some(m=>m.p===id&&!m.auto&&m.path.at(-1)===source))return 0
    p.plan={source,target:i,half}
    return -2
  }
  resolvePlans(){
    for(const p of this.players){
      if(!p.plan)continue
      const {source,target,half}=p.plan
      if(p.alive&&this.own[source]!==p.id&&this.own[target]!==p.id&&this.incoming(source,p.id))continue
      delete p.plan
      if(!p.alive)continue
      const n=this.number(source,half)
      const sent=this.own[source]===p.id&&this.own[target]!==p.id&&this.move(source,target,p.id,n)
      if(sent)p.next=this.t+4.4
      this.event('follow',{i:target,p:p.id,n:sent?n:0})
    }
  }
  quickOrder(id,i,shown,defenders){
    const p=this.players[id]
    if(!p?.alive||this.over||!this.map.set.has(i)||this.own[i]===id||this.shield(i)||
       this.incoming(i,id)||this.danger(id)||this.arm[i]!==defenders||!Number.isInteger(shown)||shown<=0)return 0
    const orders=this.sources(i,id).map(j=>[j,this.available(j,id)])
    if(orders.reduce((sum,[,n])=>sum+n,0)<shown||this.odds(i,id,shown)<.65)return 0
    let left=shown
    for(const [j,n] of orders){
      const size=Math.min(n,left)
      if(size&&this.move(j,i,id,size))left-=size
      if(!left)break
    }
    if(left<shown)p.next=this.t+4.4
    return shown-left
  }
  launch(i,id=this.human,src=-1){
    if(this.over||!this.players[id]?.alive||this.protectedFrom(i,id)||!this.map.set.has(i))return 0
    const from=src>=0?[src]:this.sources(i,id)
    let total=0
    for(const a of from){const n=this.number(a);if(this.move(a,i,id,n))total+=this.marches.at(-1).n}
    if(total)this.players[id].next=this.t+4.4
    return total
  }
  gather(i,id=this.human){
    if(id<0||this.own[i]!==id||!this.players[id]?.alive)return 0
    let n=0;for(const [a] of this.reach(i,id)){if(this.own[a]!==id||this.arm[a]<=1)continue
      if(this.move(a,i,id,this.arm[a]-1))n+=this.marches.at(-1).n
    }
    this.players[id].next=this.t+4.5;return n
  }
  // A new tile, rather than a repeat trade across one border, advances the chain.
  reward(m,i){
    const p=this.players[m.p]
    if(m.auto||(!this.duel&&m.p!==this.human))return {}
    if(!p.route||this.t-p.last>chainWindow(p.chain))p.route=[]
    if(p.route.includes(i))return {}
    p.route.push(i)
    p.last=this.t
    p.chain=p.route.length
    p.best=Math.max(p.best||0,p.chain)
    const bonus=Math.min(HARD-this.arm[i],Math.min(3,p.chain-1))
    this.arm[i]+=bonus
    const gold=p.chain===3?6:p.chain===5?12:p.chain===8?20:0
    p.coins+=gold
    if(p.chain===3||p.chain===5||p.chain===8)p.rushUntil=this.t+RUSH
    if(m.p===this.human){this.combo=p.chain;this.lastCapture=this.t}
    return {chain:p.chain,bonus,gold}
  }
  battle(m,i){
    if(!this.players[m.p].alive)return
    if(this.shield(i)){if(this.own[m.at]===m.p)this.arm[m.at]=Math.min(HARD,this.arm[m.at]+m.n);return}
    const foe=this.own[i],before=this.arm[i],oldCap=this.capital(i),[atk,def]=this.strength(i,m.p,m.n)
    // Resolve a group of opposed skirmishes with bounded uncertainty; numbers and unit bonuses still matter.
    const impact=atk*(.84+this.rng()*.32),wall=def*(.88+this.rng()*.24)
    if(impact>wall){
      this.arm[i]=Math.max(1,Math.min(HARD,Math.round(m.n*(1-wall/impact))))
      this.own[i]=m.p;this.acc[i]=0;this.players[m.p].took++;this.players[m.p].coins+=this.world.cells[i].city?6:3
      if(this.blitz&&m.p===this.human&&this.blitz.choices[2]===1)this.arm[i]=Math.min(HARD,this.arm[i]+5)
      const reward=this.reward(m,i)
      if(oldCap){
        const loser=this.players[foe];clearOrder(loser);loser.alive=false;loser.home=-1;this.players[m.p].kills++
        for(const k of this.map.ids)if(this.own[k]===foe)this.own[k]=m.p
        this.marches=this.marches.filter(x=>x.p!==foe)
      }
      this.event('capture',{i,foe,p:m.p,oldCap,before,...reward,auto:m.auto,at:m.at,sent:m.n,survivors:this.arm[i]});this.updateRegions()
    }else{
      this.arm[i]=Math.max(1,Math.round(before*(1-impact/wall)));this.event('repel',{i,p:m.p,foe,auto:m.auto,at:m.at,sent:m.n,lost:before-this.arm[i]})
    }
  }
  advance(dt){
    const arrivals=[]
    for(const m of this.marches){
      m.k+=dt*marchRate(this,m)
      if(m.k>=1)arrivals.push(m)
    }
    // Resolve synchronized arrivals from multiple source tiles as one attack.
    const groups=new Map()
    for(const m of arrivals){
      const target=m.path[0]
      if(m.path.length!==1||this.own[target]===m.p)continue
      const key=m.p+'/'+target,lead=groups.get(key)
      if(!lead){groups.set(key,m);continue}
      lead.n+=m.n
      lead.auto=lead.auto&&m.auto
      this.marches.splice(this.marches.indexOf(m),1)
    }
    for(const m of arrivals){
      if(!this.players[m.p].alive)continue
      const i=m.path[0]
      if(this.own[i]===m.p&&m.path.length>1){m.at=m.path.shift();m.k=Math.min(.99,m.k-1);continue}
      const index=this.marches.indexOf(m);if(index===-1)continue
      this.marches.splice(index,1)
      if(this.own[i]===m.p)this.arm[i]=Math.min(HARD,this.arm[i]+m.n)
      else this.battle(m,i)
    }
  }
  support(i,id,dt){
    if(this.arm[i]<10||this.world.cells[i].spec!=='range'&&!this.capital(i))return
    const p=this.players[id]
    this.cd[i]-=dt*(this.perk(p,'bow')?(p.code==='LI'?1.6:1.25):1)
    if(this.cd[i]>0)return
    this.cd[i]=3.1+this.rng()
    const zone=new Set(this.map.nb[i]);for(const j of this.map.nb[i])for(const n of this.map.nb[j])zone.add(n)
    const possible=[...zone].filter(j=>this.own[j]>=0&&this.own[j]!==id&&this.arm[j]>=2&&!this.shield(j))
    if(!possible.length)return
    const j=possible.find(t=>this.incoming(t,id))??pick(possible,this.rng)
    const hit=this.rng()<.54
    if(hit)this.arm[j]--
    this.event('support',{i,j,id,hit})
  }
  act(id){
    const p=this.players[id],isUser=this.duel?!p.bot:id===this.human,d=DIFF.indexOf(this.diff)
    p.next=this.t+(isUser?3.9:[4.8,3.8,2.55][d])*(.84+this.rng()*.3)*(this.frenzy?.53:1)
    if(isUser){
      // A single, conservative expansion front. Manual orders and defense take priority.
      p.next=this.t+(this.frenzy?3:6)
      if(this.danger(id)||this.marches.some(m=>m.p===id))return
      let best=null
      for(const src of this.map.ids){
        if(this.own[src]!==id)continue
        const n=Math.min(12,this.number(src,this.duel?p.split:this.half),this.arm[src]-(src===p.home?10:4))
        if(n<3)continue
        for(const target of this.map.nb[src]){
          if(this.own[target]!==-1||this.odds(target,id,n)<.83)continue
          const score=(this.world.cells[target].spec==='mine'?3:0)+n-this.arm[target]
          if(!best||best.score<score)best={src,target,n,score}
        }
      }
      if(best)this.move(best.src,best.target,id,best.n,true)
      return
    }
    const candidates=new Set(),back=[]
    for(const i of this.map.ids)if(this.own[i]===id){
      const edge=this.map.nb[i].filter(j=>this.own[j]!==id)
      if(edge.length)for(const j of edge)candidates.add(j)
      else if(this.arm[i]>5)back.push(i)
    }
    let best=-1,bscore=-1,send=[]
    for(const j of candidates){
      if(this.shield(j)||this.incoming(j,id)>0)continue
      const sources=this.sources(j,id).map(i=>[i,this.arm[i]-(p.home===i?Math.max(5,Math.round(this.arm[i]*.32)):2)]).filter(a=>a[1]>0)
      const n=sources.reduce((s,[,v])=>s+v,0)
      const chance=this.odds(j,id,n)
      if(chance<(isUser?.76:[.83,.69,.56][d]))continue
      const score=chance+this.rng()*.18+(this.capital(j)?3:0)+(this.own[j]<0?.28:0)+this.world.cells[j].city*.1
      if(score>bscore){bscore=score;best=j;send=sources}
    }
    if(best!==-1)for(const [i,n] of send)this.move(i,best,id,n,true)
    if(back.length&&(best===-1||this.rng()<.36)){
      const src=back.sort((a,b)=>this.arm[b]-this.arm[a])[0]
      let front=[...this.reach(src,id).keys()].filter(i=>this.own[i]===id&&this.map.nb[i].some(j=>this.own[j]!==id)&&this.arm[i]<30)
      if(front.length)this.move(src,front.sort((a,b)=>this.arm[a]-this.arm[b])[0],id,this.arm[src]-(src===p.home?8:2),true)
    }
  }
  step(dt){
    if(this.over||this.blitz&&decision(this)>=0||dt<=0||!Number.isFinite(dt))return
    this.t=Math.min(this.limit,this.t+dt)
    if(!this.frenzy&&this.remaining<=this.limit*.2){this.frenzy=true;this.event('frenzy',{})}
    for(const i of this.map.ids){
      const id=this.own[i];if(id<0)continue
      this.support(i,id,dt)
      const speed=this.production(i)
      if(!speed){this.acc[i]=0;continue}
      this.acc[i]+=dt*speed
      if(this.acc[i]>=1){
        this.arm[i]++;this.acc[i]--
        if(!this.players[id].bot)this.event('birth',{id,i})
      }
    }
    for(const p of this.players)if(p.chain&&this.t-p.last>chainWindow(p.chain)){
      p.chain=0;p.route=[]
      if(p.id===this.human)this.combo=0
    }
    this.advance(dt);this.resolvePlans();this.count()
    for(const p of this.live){
      p.coins+=dt*this.income(p)
      tickCampaign(this,p)
      if((this.duel?p.bot:p.id!==this.human)&&this.t>=p.upgradeAt){
        const k=p.level.indexOf(Math.min(...p.level))
        if(p.coins>=120&&p.level[k]>=2)spend(this,p.id,['supply','banner','wall','crown','chest'][p.id%5])
        this.upgrade(p.id,k)
        p.upgradeAt=this.t+10+this.rng()*14
      }
      if(p.objective==null&&!p.plan&&p.next<=this.t&&(this.duel?p.assist:p.id!==this.human||this.auto))this.act(p.id)
    }
    if(this.relic!=null)tickRelic(this,dt)
    if(this.blitz){
      const b=this.blitz
      while(b.splits.length<Math.floor((this.t+1e-6)/5))b.splits.push(score(this.me))
      if(!this.me.alive||this.remaining<1e-6||this.live.length===1){
        this.over=true;this.winner=this.ranks[0].id;this.event('finish',{id:this.winner})
      }
      return
    }
    if(this.live.length===1||this.remaining<=0||this.live.some(p=>(this.relic!=null?p.points:p.lands)>=this.map.goal)){
      this.over=true;this.winner=this.ranks[0].id;this.event('finish',{id:this.winner})
    }
  }
  snapshot(){const {world,map,emit,rng,...state}=this;return {version:4,state}}
  static restore(world,s,rand=Math.random){
    if(!s||s.version!==4||!s.state||!Object.hasOwn(MODES,s.state.region))return null
    const g=Object.create(Match.prototype)
    Object.assign(g,s.state,{world,map:makeRegion(world,s.state.region),rng:rand,emit:()=>{}})
    if(!Array.isArray(g.players)||g.players.some(p=>p?.plan&&(!g.map.set.has(p.plan.source)||!g.map.nb[p.plan.source].includes(p.plan.target))) ||!Number.isInteger(g.human)||g.human< -1||g.human>=g.players.length||![g.acc,g.cd,g.own,g.arm].every(a=>Array.isArray(a)&&a.length===world.cells.length)||!Array.isArray(g.contOwner)||g.players.length>24||g.players.length<2||!Array.isArray(g.marches)||g.own?.length!==world.cells.length||g.arm?.length!==g.own.length||!Number.isFinite(g.t)||g.t<0||g.over||!g.players.every((p,id)=>p&&id===p.id&&world.cards[p.code]&&heroOf(p.code)===p.hero&&Array.isArray(p.level)&&p.level.length===3&&p.level.every(v=>Number.isInteger(v)&&v>=0&&v<=4)&&Number.isFinite(p.coins)&&Number.isInteger(p.slot)&&p.slot>=0&&p.slot<24&&(!p.alive||g.own[p.home]===p.id)))return null
    if(g.map.ids.some(i=>!(g.arm[i]>=1&&g.arm[i]<=HARD&&Number.isInteger(g.arm[i]))||g.own[i]!==-1&&!g.players[g.own[i]]?.alive))return null
    if(g.marches.some(m=>!m||!Number.isInteger(m.n)||m.n<1||m.n>=HARD||!Number.isFinite(m.k)||!g.players[m.p]?.alive||!g.map.set.has(m.at)||!Array.isArray(m.path)||!m.path.length||m.path.some(i=>!g.map.set.has(i))))return null
    if(g.blitz){
      const b=g.blitz
      if(!g.me||g.duel||g.limit!==120||!Number.isInteger(b.seed)||!Array.isArray(b.splits)||!Array.isArray(b.choices)||b.choices.length>3||!b.choices.every(n=>[0,1,2].includes(n)))return null
      g.rng=dailyRandom(b)
    }
    if(g.royale)g.map.goal=g.map.ids.length
    if(g.relic!=null){
      if(!g.map.set.has(g.relic)||!Number.isFinite(g.shift))return null
      g.map.goal=90
    }
    for(const p of g.players)if(p.objective!=null&&(!g.map.set.has(p.objective)||!Array.isArray(p.waypoints)||p.waypoints.some(i=>!g.map.set.has(i))))return null
    g.count();g.updateRegions();return g
  }
}
