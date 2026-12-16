import {Siege,stats,STEP,origins,cost} from './siege.mjs'
import {render,palette} from './citadels.mjs'
import {houses,paint,Globe,landPath} from './globe.mjs'
const $=id=>document.getElementById(id)
const store=(key,data)=>{try{localStorage.setItem('ta1:'+key,JSON.stringify(data))}catch{}}
const get=key=>{try{return JSON.parse(localStorage.getItem('ta1:'+key))}catch{return null}}
const language=get('language')
let lang=language===1?1:0,kind=0,game=null,selected=0,speed=1,paused=false,elapsed=0,last=0,stamp='',msg='',expiry=0
const tr=(a,b)=>lang?b:a
const names=[['Skyspire','첨탑'],['Prism','수정탑'],['Bastion','성채']]
const perks=[['Quick volleys · One target','빠른 연사 · 단일 공격'],['Twin beams · Two targets','두 갈래 광선 · 동시 공격'],['Heavy hits · Thick walls','강한 한 방 · 높은 체력']]
const dlg=document.querySelector('dialog'),save=()=>{if(game)store('game',game.s.phase==='end'?null:game.s)}
const getData=async name=>{const r=await fetch(name+'.json');if(!r.ok)throw Error(name);return r.json()}
const [places,coast]=await Promise.all([getData('places'),getData('coast')]).catch(e=>{$('start').textContent='Reload / 새로고침';$('start').disabled=false;$('start').onclick=()=>location.reload();throw e})
const land=landPath(coast),city=i=>places[i][lang],title=k=>names[k][lang]
const map=new Globe($('board'),places,land,i=>{selected=i;msg='';hud()})
let expiryLoss=0
let slot=get('game')
const portrait=(canvas,k,team,stage,big=false)=>{
 const icon=render(k,team,stage,big)
 canvas.width=icon.width;canvas.height=icon.height
 canvas.getContext('2d').drawImage(icon,0,0)
}
function updateLobby(){
 document.documentElement.lang=lang?'ko':'en'
 $('language').textContent=tr('한','EN')
 $('kicker').textContent=tr('Choose your tower','시작 타워 선택')
 $('className').textContent=title(kind);$('benefit').textContent=perks[kind][lang]
 const origin=Number($('starts').value||0)
 $('starts').innerHTML=origins.map(i=>'<option value="'+i+'">'+tr('Start in ','시작 도시 · ')+city(i)+'</option>').join('')
 $('starts').value=origin
 $('dots').innerHTML=[0,1,2].map(k=>'<i class="'+(k===kind?'on':'')+'"></i>').join('')
 for(const [id,k] of [['hero',kind],['left',(kind+2)%3],['right',(kind+1)%3]]){
  const button=$(id)
  portrait(button.querySelector('canvas'),k,[0,4,1][k],3,true)
  button.setAttribute('aria-label',title(k))
  if(id!=='hero')button.querySelector('span').textContent=title(k)
 }
 $('start').textContent=slot?tr('New conquest','새 게임'):tr('Start conquest','정복 시작')
 $('start').disabled=false
 $('resume').hidden=!slot
 if(slot)$('resume').textContent=tr('Continue · ','이어하기 · ')+city(slot.players[0].home)+'   ›'
 $('starts').setAttribute('aria-label',tr('Capital','본진'))
 for(const [id,en,ko] of [['prev','Previous tower','이전 타워'],['next','Next tower','다음 타워'],['back','Menu','메뉴'],['help','Rules','도움말'],['more','Zoom in','확대'],['less','Zoom out','축소'],['all','World','세계지도'],['home','Home tower','본진'],['close','Close','닫기']])$(id).setAttribute('aria-label',tr(en,ko))
}
function change(n){
 kind=(kind+n+3)%3;updateLobby()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('hero').animate([{transform:'scale(.83)',opacity:.45},{transform:'scale(1)',opacity:1}],{duration:270,easing:'ease-out'})
}
$('prev').onclick=$('left').onclick=()=>change(-1)
$('next').onclick=$('right').onclick=()=>change(1)
let drag,swiped=0
$('showcase').onpointerdown=e=>drag=e.clientX
$('showcase').onpointerup=e=>{if(drag!=null&&Math.abs(e.clientX-drag)>35){swiped=performance.now();change(e.clientX>drag?-1:1)}drag=null}
$('showcase').addEventListener('click',e=>{if(swiped&&performance.now()-swiped<350)e.stopPropagation()},true)
$('hero').tabIndex=-1
function message(text){msg=text;expiry=performance.now()+2300}
function modal(title,text,button,action){
 $('dialogBody').innerHTML='<h2>'+title+'</h2>'+text+(button?'<button class="gold" id="confirm">'+button+'</button>':'')
 if(button)$('confirm').onclick=()=>{dlg.close();action()}
 dlg.showModal()
}
$('close').onclick=()=>dlg.close()
$('language').onclick=()=>{lang=1-lang;store('language',lang);updateLobby();msg='';stamp='';if(game)hud()}
$('help').onclick=()=>modal(tr('How to play','게임 방법'),[
 tr('Six rivals start with one tower each. Your towers attack nearby targets on their own. A captured site immediately becomes a new tower of your type.','여섯 진영이 타워 한 채씩으로 시작합니다. 주변을 자동으로 공격하고 점령한 자리에 같은 종류의 타워를 세웁니다.'),
 tr('Choose an enemy or a grey tower, then press Focus. Only towers in reach will follow the order. The gold lines show who can attack.','적이나 회색 타워를 고르고 집중 공격을 누르세요. 사거리 안의 아군만 합류합니다. 금색 선은 공격 가능한 경로입니다.'),
 tr('Select a friendly tower to upgrade it. Your first tower gains one step of reach every level. Other towers gain one every two levels. Reach extends through your territory.','아군 타워를 선택해 강화하세요. 본진은 매 레벨, 나머지는 두 레벨마다 아군 땅을 거쳐 한 칸 더 멀리 공격합니다.'),
 tr('Hold 42 towers, eliminate the other houses, or lead after 10 minutes. Ties go to most captures, then starting order. Losing your last tower ends your run.','42곳 확보, 상대 전멸 또는 10분 뒤 최다 보유 시 승리합니다. 동률이면 누적 점령 수와 시작 순서로 결정합니다. 마지막 타워를 잃으면 패배합니다.'),
 tr('Drag to explore. Pinch or scroll to zoom. Tap ◎ for the world and ⌂ for your strongest surviving tower.','드래그로 이동하고 두 손가락이나 휠로 확대합니다. ◎ 세계지도 · ⌂ 가장 강한 아군 타워')
 ].map(s=>'<p>'+s+'</p>').join('')+'<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth ↗</a>')
function begin(state){
 game=new Siege(places,Number($('starts').value),kind,state)
 houses[0]=[0,4,1][game.ps[0].kind]
 const rest=[1,4,0,2,3,5].filter(n=>n!==houses[0])
 rest.forEach((v,i)=>houses[i+1]=v)
 $('lobby').hidden=true;$('match').hidden=false
 map.w=$('board').clientWidth;map.h=$('board').clientHeight
 selected=strongest(0);map.center(selected);map.sparks=[]
 last=elapsed=expiryLoss=0;speed=1;paused=false;msg='';stamp='';hud();save()
}
function strongest(p){return game.groups[p].slice().sort((a,b)=>Number(b.home)-Number(a.home)||b.level-a.level||b.hp-a.hp)[0]?.id??game.ps[p].home}
$('start').onclick=()=>slot?modal(tr('New conquest','새 게임'),'<p>'+tr('Replace your saved game in ','기존 저장 게임 교체 · ')+city(slot.players[0].home)+'?</p>',tr('Start over','새로 시작'),()=>begin()):begin()
$('resume').onclick=()=>begin(slot)
function leave(){save();slot=get('game');game=null;$('match').hidden=true;$('lobby').hidden=false;updateLobby()}
$('back').onclick=()=>modal(tr('Conquest','영토전'),'<p>'+tr('Your game is saved on this device.','현재 게임은 이 기기에 저장됩니다.')+'</p>',tr('Tower selection','타워 선택 화면'),leave)
function fronts(){
 return game.groups[0].filter(t=>game.range(t).length).sort((a,b)=>a.hp-b.hp||a.id-b.id)
}
$('front').onclick=()=>{
 const active=fronts();if(!active.length)return
 const i=active.findIndex(t=>t.id===selected)
 const next=active[(i+1)%active.length]
 selected=next.id;map.center(selected);hud()
}
$('more').onclick=()=>map.zoom(1.28);$('less').onclick=()=>map.zoom(.78)
$('all').onclick=()=>map.overview()
$('home').onclick=()=>{selected=strongest(0);map.center(selected);hud()}
$('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;hud()}
$('pause').onclick=()=>{paused=!paused;hud()}
$('continue').onclick=()=>{game.resume();hud();save()}
$('act').onclick=()=>{
 if(game.s.phase==='end'){leave();return}
 const t=game.tiles[selected]
 if(t.p===0)game.promote(t.id)
 else game.focus(t.id)
 save();hud()
}
function hud(){
 const g=game,s=g.s,over=s.phase==='end',learn=s.phase==='learn',t=g.tiles[selected],me=g.ps[0],mine=t.p===0
 const list=g.groups.map((a,i)=>[i,a.length]).sort((a,b)=>b[1]-a[1]),gold=Math.floor(me.gold)
 $('bank').textContent='◆ '+gold
 $('gain').textContent='+'+g.income(0).toFixed(1)+tr('/s','/초')
 $('score').textContent=g.groups[0].length+' / '+g.goal
 $('speed').textContent=speed+'×';$('pause').textContent=paused?'▶':'II'
 $('pause').disabled=over||learn
 $('pause').setAttribute('aria-label',paused?tr('Resume','재개'):tr('Pause','일시정지'))
 $('continue').hidden=!learn
 $('continue').textContent=tr('Keep expanding without upgrading  ›','강화 없이 계속 확장  ›')
 const key=[lang,selected,t.kind,t.level,t.p,s.phase,...list.flat()].join('/')
 if(key!==stamp){
  stamp=key
  $('ranking').innerHTML=list.filter(([i,n])=>n).map(([i,n])=>'<button data-house="'+i+'" class="'+(i?'':'mine')+'"><i style="--color:'+paint(i)[1]+'">♜</i><span>'+(i?city(g.ps[i].home):tr('You','나'))+'</span><b>'+n+'</b></button>').join('')
  for(const a of $('ranking').children)a.onclick=()=>{selected=strongest(+a.dataset.house);map.center(selected);hud()}
  portrait($('portrait'),t.kind,t.p<0?6:houses[t.p],Math.min(3,1+Math.floor((t.level-1)/2)))
 }
 const count=mine?0:g.sources(selected).length,d=stats(t),focus=s.focus===selected
 $('front').hidden=over||g.groups[0].length<3||!fronts().length
 $('front').textContent=tr('Front line ›','전선 이동 ›')
 $('owner').style.color=paint(t.p)[0]
 $('owner').textContent=t.p<0?tr('Neutral','중립'):(mine?tr('Your ','아군 '):city(g.ps[t.p].home)+' · ')+title(t.kind)+(t.home?tr(' · Capital',' · 본진'):'')+'  Lv.'+t.level
 $('name').textContent=city(selected)
 $('numbers').textContent='♥ '+t.hp+'/'+g.max(t)+(mine?'    '+tr('Hit ','공격 ')+d.attack+(d.targets===2?'×2':'')+'   '+tr('Reach ','사거리 ')+d.range:'   '+tr('In range: ','공격 가능 ')+count+tr('','곳'))
 $('act').disabled=mine?gold<cost(t):!count||t.ward>0
 $('act').textContent=mine?tr('Upgrade  ','강화  ')+cost(t)+' ◆':focus?tr('Release','집중 해제'):t.ward>0?tr('Ward ','보호 ')+Math.ceil(t.ward)+'s':count?tr('Focus fire','집중 공격'):tr('Out of reach','사거리 밖')
 const next=stats({...t,level:t.level+1})
 $('preview').textContent=mine?tr('Hit ','공격 ')+next.attack+'  ·  '+tr('Reach ','사거리 ')+next.range:focus?tr('Priority target','우선 목표'):tr('On capture: your tower','점령 시 내 타워 생성')
 $('note').textContent=learn?tr('First tower claimed! Upgrade or continue.','첫 점령 성공! 강화하거나 계속하세요.'):paused?tr('Paused','일시정지'):performance.now()<expiry?msg:s.time<8&&!me.taken?tr('Towers fire automatically. Tap a target to focus.','타워는 자동 공격합니다. 목표를 눌러 집중하세요.'):s.focus!=null?tr('Target · ','목표 · ')+city(s.focus):''
 const seconds=Math.max(0,600-Math.floor(s.time))
 $('field').classList.toggle('distant',map.z<4.4)
 $('overview').textContent=(map.z<4.4?tr('World · tap to zoom  ','세계지도 · 눌러서 확대  '):'')+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 if(over){
  $('owner').textContent=tr('Game over','게임 종료');$('name').textContent=s.winner===0?tr('Victory','승리'):tr('Defeat','패배')
  $('numbers').textContent=tr('Captured ','누적 점령 ')+me.taken
  $('act').disabled=false;$('act').textContent=tr('Play again','다시 하기')
  $('preview').textContent=city(g.ps[s.winner].home)+tr(' wins',' 승리');$('note').textContent=''
 }
}
window.onpagehide=save;document.onvisibilitychange=()=>{if(document.hidden&&game){save();if(game.s.phase==='play')paused=true}}
function loop(now){
 requestAnimationFrame(loop)
 if(!game||document.hidden)return
 const dt=last?Math.min(.5,(now-last)/1000):0;last=now
 if(!paused&&!dlg.open&&game.s.phase==='play'){
  elapsed+=dt*speed
  while(elapsed>=STEP){game.tick();elapsed-=STEP}
 }
 for(const [type,i,p,n] of game.events.splice(0)){
  let text=type==='take'?'+'+(n<0?5:9)+' ◆':type==='up'?'Lv.'+game.tiles[i].level:'−'+n
  map.sparks.push({i,p,born:now,text})
  if(type==='take'){
   if(!p&&game.s.phase==='learn'){selected=game.ps[0].home;map.center(selected)}
   if(!p&&game.s.time>expiryLoss)message(city(i)+tr(' claimed',' 점령'))
   if(n===0){expiryLoss=game.s.time+2;message(city(i)+tr(' lost',' 상실'))}
   save()
  }
 }
 if(!loop.next||now>loop.next){save();loop.next=now+2500}
 if(now>(loop.update||0)){hud();loop.update=now+120}
 map.draw(game,selected,lang,now,paused||dlg.open||game.s.phase!=='play'?0:elapsed/STEP)
}
updateLobby();requestAnimationFrame(loop)
// The same coastline appears behind the tower selection.
const sky=$('vista')
function backdrop(){
 const w=sky.clientWidth,h=sky.clientHeight,d=Math.min(devicePixelRatio,2)
 if(!w||!h)return
 sky.width=w*d;sky.height=h*d
 const c=sky.getContext('2d');c.scale(d,d)
 let seed=127
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function light(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 light(w*.5,h*.43,h*.53,'#378cd4aa')
 light(w*.5,h*.46,h*.29,'#80e7fbdd')
 for(let j=0;j<180;j++){
  const x=rnd()*w,y=rnd()*h*.56,r=rnd()*1.25
  c.fillStyle=j%3?'#e8ffff8e':'#fbe198ba'
  c.fillRect(x,y,r,r)
  if(j%12===0){c.fillRect(x-2,y,5,.65);c.fillRect(x,y-2,.65,5);light(x,y,9,'#defaff70')}
 }
 const k=Math.max(w/399,h/388)
 c.save();c.translate(w/2,h*.46);c.scale(k,k)
 c.fillStyle='#73d7f326';c.strokeStyle='#a8e8f933';c.lineWidth=.85/k;c.fill(land);c.stroke(land);c.restore()
 c.save();c.translate(w*.5,h*.445)
 const R=Math.min(w*.39,h*.232)
 for(const r of [R,R*.958,R*.72]){
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle='#ffe2a65c';c.lineWidth=1;c.stroke()
 }
 for(let i=0;i<96;i++){
  c.rotate(Math.PI/48);c.fillStyle='#ffe19788';c.fillRect(-.65,R*.96,1.3,i%4?3:8)
 }
 c.restore()
 for(let j=0;j<5;j++){
  c.beginPath();c.moveTo(0,h)
  let span=Math.max(16,w/42)
  for(let i=0;i<=w+span;i+=span){
   let y=h*(.55+j*.057+.073*Math.cos(i/w*6.28-Math.PI)-rnd()*.088)
   c.lineTo(i,y)
  }
  c.lineTo(w,h);c.fillStyle=['#326294','#284675','#192f57','#102242','#09192e'][j];c.fill()
 }
 const g=c.createLinearGradient(0,h*.48,0,h*.83)
 g.addColorStop(0,'#06162b00');g.addColorStop(1,'#06162b');c.fillStyle=g;c.fillRect(0,h*.48,w,h)
 light(w*.5,h*.96,h*.35,'#193255a8')
}
new ResizeObserver(backdrop).observe(sky);backdrop()
