import {sound,unlock} from './sfx.mjs?v=5'
import {forks,choice,Siege,stats,STEP,origins,cost} from './siege.mjs?v=5'
import {render,palette} from './citadels.mjs?v=5'
import {district,houses,paint,Globe,landPath} from './globe.mjs?v=6'
const $=id=>document.getElementById(id)
const store=(key,data)=>{try{localStorage.setItem('ta1:'+key,JSON.stringify(data))}catch{}}
const get=key=>{try{return JSON.parse(localStorage.getItem('ta1:'+key))}catch{return null}}
const language=get('language')
const compact=matchMedia('(max-width: 760px), (max-height: 540px) and (max-width: 1024px), (pointer:coarse) and (max-width:1024px)')
let expanded=false
let staging=true
let lang=language===1?1:0,kind=0,game=null,selected=0,speed=1,paused=false,elapsed=0,last=0,stamp='',msg='',expiry=0
const tr=(a,b)=>lang?b:a
let audible=get('audio')!==false
const fx=id=>sound(id,audible)
function audioUI(){
 $('waves').setAttribute('d',audible?'M15 8q4 4 0 8M18 5q7 7 0 14':'M16 9l6 6m0-6-6 6')
 $('sound').setAttribute('aria-label',audible?tr('Mute','소리 끄기'):tr('Enable sound','소리 켜기'))
}
for(const ev of ['pointerdown','keydown','click'])document.addEventListener(ev,()=>{if(audible)unlock()},true)
document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#sound,#paths,#showcase,#choose,#fireNow'))fx('tap')},true)
$('sound').onclick=()=>{audible=!audible;store('audio',audible);if(audible){unlock();fx('take')}audioUI()}
const mods={
 burst:['Burst fire','3연발','Three quick hits at half power each.','한 번에 세 발. 한 발마다 공격력의 절반.'],
 bounce:['Ricochet','도탄','Shots bounce once to a nearby target, even beyond your reach.','맞은 곳에서 이웃 도시로 한 번 튕깁니다. 사거리 밖까지 닿습니다.'],
 lens:['Focus lens','집광','Focus fire trades all split beams for one double hit.','집중 공격을 걸면 광선이 하나로 모여 두 배 피해를 줍니다.'],
 ice:['Frost','빙결','Each beam delays the enemy’s next attack by 1.2s.','광선에 맞은 적은 다음 공격이 1.2초 늦어집니다.'],
 burn:['Wildfire','화공','After impact, deal 3 more damage every 0.8s for three ticks.','적중 후 0.8초마다 3씩, 세 번 더 피해를 줍니다.'],
 finish:['Coup de grâce','마무리','One direct hit takes any tower at 40% health or less.','체력이 40% 이하인 타워는 한 방에 점령합니다.'],
 loot:['Spoils','전리품','Earn 12 extra gold when this tower lands the final blow.','이 타워가 마지막 일격을 날리면 금화 12개를 더 얻습니다.'],
 breach:['Chain reaction','연쇄 폭발','Capture with this tower to hit every adjacent foe for 10.','이 타워로 점령하면 점령지 주변 모든 적에게 10의 피해를 줍니다.']
}
const buzz=ms=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)navigator.vibrate?.(ms)}
function forge(){
 const t=game.tiles[selected],options=choice(t)
 if(!options||dlg.open)return
 modal(city(selected)+' · '+tr('Pick one','하나 선택'),options.map(k=>'<button class="mod" data-key="'+k+'"><strong>'+mods[k][lang]+'</strong><span>'+mods[k][lang+2]+'</span></button>').join('')+'<p>'+tr('Free. Permanent until this tower falls.','무료 · 점령당할 때까지 변경할 수 없습니다.')+'</p>')
 for(const btn of dlg.querySelectorAll('.mod'))btn.onclick=()=>{
  if(game.specialize(t.id,btn.dataset.key)){buzz(25);save();hud()}
  dlg.close()
 }
}
$('forge').onclick=forge
const paths=[...$('paths').children]
const icons=['M2 19L16 5M8 21L21 8M9 5h7v7M14 8h7v7','M12 1v6m0 10v6M1 12h6m10 0h6M12 3a9 9 0 1 0 .1 0M12 10v4','M12 2L3 6v5q1 7 9 11 8-4 9-11V6Z M12 7v9M8 11h8']
paths.forEach((b,j)=>{
 b.innerHTML='<strong><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="'+icons[j]+'"/></svg><span></span></strong><small></small><b></b>'
 b.onclick=()=>{if(game.promote(selected,0,j)){expanded=false;buzz(20);save();hud();forge()}}
})
function skills(t,gold){
 // Preview the next purchase on each path.
 const names=[ [tr('Double shot','연속 사격'),tr('Split beam','광선 분열'),tr('Blast','폭발')][t.kind],tr('Range','사거리'),tr('Rampart','성벽')]
 paths.forEach((btn,j)=>{
  const price=cost(t,j),max=!isFinite(price),ranks=t.ranks.slice()
  if(!max)ranks[j]++
  const n=stats({...t,ranks})
  const effects=[[tr('2 shots every '+n.repeat,'매 '+n.repeat+'회 2연발'),tr(n.targets+' targets',n.targets+'곳 동시 공격'),tr('Area hit '+n.splash,'주변 피해 '+n.splash)][t.kind],
  tr('Reach ','거리 ')+n.range+' · '+n.delay.toFixed(1)+tr('s','초'),
  '♥ '+n.hp+' · +'+n.regen+tr('/s','/초')]
  btn.disabled=gold<price
  btn.querySelector('span').textContent=names[j]+' '+t.ranks[j]
  btn.querySelector('small').textContent=effects[j]
  btn.querySelector('b').textContent=max?'MAX':'◆ '+price
 })
}
const names=[['Skyspire','첨탑'],['Prism','수정탑'],['Bastion','성채']]
const perks=[['Quick volleys · One target','빠른 연사 · 단일 공격'],['Twin beams · Two targets','두 갈래 광선 · 동시 공격'],['Heavy hits · Thick walls','강한 한 방 · 높은 체력']]
const dlg=document.querySelector('dialog'),save=()=>{if(game&&!staging)store('game',game.s.phase==='end'?null:game.s)}
const getData=async name=>{const r=await fetch(name+'.json');if(!r.ok)throw Error(name);return r.json()}
const [places,coast]=await Promise.all([getData('places'),getData('coast')]).catch(e=>{$('start').textContent='Reload / 새로고침';$('start').disabled=false;$('start').onclick=()=>location.reload();throw e})
const land=landPath(coast),city=i=>places[i][lang],title=k=>names[k][lang]
const map=new Globe($('board'),places,land,aim)
function aim(i){
 if(staging){
  if(origins.includes(i)){$('starts').value=i;prepare()}
  return
 }
 if(game.s.phase==='end')return
 if(compact.matches&&game.s.phase==='learn'&&game.tiles[i].p!==0)return
 selected=i;msg='';expiry=0;alertCity=null
 expanded=game.tiles[i].p===0
 const s=game.s
 if(!paused&&!dlg.open&&game.strike(i)){
  const perfect=s.shots.at(-1).perfect
  fx(perfect?'perfect':'strike');buzz(perfect?28:12)
  map.sparks.push({type:'tap',i,p:0,born:performance.now(),text:''})
 }else{
  fx('tap')
  if(game.tiles[i].p!==0&&!paused){
   const reason=game.tiles[i].ward>0?tr('Shielded','보호 중'):!game.sources(i).length?tr('Out of range','사거리 밖'):tr('Reloading','충전 중')
   map.sparks.push({type:'wait',i,p:0,born:performance.now(),text:reason})
  }
 }
 hud()
}
$('fireNow').onclick=()=>aim(selected)
let expiryLoss=0,alertCity=null
$('note').onclick=()=>{
 if(!compact.matches||staging||alertCity==null||game.s.phase!=='play')return
 selected=alertCity;expanded=false;map.center(selected);expiry=0;alertCity=null;hud()
}
let slot=get('game')
const portrait=(canvas,k,team,stage,big=false)=>{
 const icon=render(k,team,stage,big)
 canvas.width=icon.width;canvas.height=icon.height
 canvas.getContext('2d').drawImage(icon,0,0)
}
function updateLobby(){
 audioUI()
 document.documentElement.lang=lang?'ko':'en'
 $('language').textContent=tr('한','EN')
 $('kicker').textContent=tr('Choose your tower','시작 타워 선택')
 $('className').textContent=title(kind);$('benefit').textContent=perks[kind][lang]
 const origin=Number($('starts').value||'99')
 $('starts').innerHTML=origins.map(i=>'<option value="'+i+'">'+(compact.matches?'':tr('Start in ','시작 도시 · '))+city(i)+'</option>').join('')
 $('starts').value=origin
 $('dots').innerHTML=[0,1,2].map(k=>'<i class="'+(k===kind?'on':'')+'"></i>').join('')
 for(const [id,k] of [['hero',kind],['left',(kind+2)%3],['right',(kind+1)%3]]){
  const button=$(id)
  const cv=button.querySelector('canvas');cv.width=cv.height=190
  district(cv.getContext('2d'),k,95,148,190)
  button.setAttribute('aria-label',title(k))
  button.querySelector('span').textContent=title(k)
 }
 $('start').textContent=slot?tr('New conquest','새 게임'):tr('Start conquest','정복 시작')
 $('start').disabled=false
 $('resume').hidden=!slot
 if(slot)$('resume').textContent=tr('Continue · ','이어하기 · ')+city(slot.players[0].home)+'   ›'
 $('starts').setAttribute('aria-label',tr('Capital','본진'))
 for(const [id,en,ko] of [['prev','Previous tower','이전 타워'],['next','Next tower','다음 타워'],['back','Menu','메뉴'],['help','Rules','도움말'],['more','Zoom in','확대'],['less','Zoom out','축소'],['all','World','세계지도'],['home','Home tower','본진'],['close','Close','닫기']])$(id).setAttribute('aria-label',tr(en,ko))
}
function change(n){
 kind=(kind+n+3)%3;fx(kind);updateLobby();prepare()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('hero').animate([{transform:'scale(.83)',opacity:.45},{transform:'scale(1)',opacity:1}],{duration:270,easing:'ease-out'})
}
$('prev').onclick=$('left').onclick=()=>change(-1)
$('next').onclick=$('right').onclick=()=>change(1)
let drag,swiped=0
$('showcase').onpointerdown=e=>drag=e.clientX
$('showcase').onpointerup=e=>{if(drag!=null&&Math.abs(e.clientX-drag)>35){swiped=performance.now();change(e.clientX>drag?-1:1)}drag=null}
$('showcase').addEventListener('click',e=>{if(swiped&&performance.now()-swiped<350)e.stopPropagation()},true)
$('hero').tabIndex=-1
function message(text,id=null){alertCity=id;msg=text;expiry=performance.now()+2300}
function modal(title,text,button,action){
 $('dialogBody').innerHTML='<h2>'+title+'</h2>'+text+(button?'<button class="gold" id="confirm">'+button+'</button>':'')
 if(button)$('confirm').onclick=()=>{dlg.close();action()}
 dlg.showModal()
}
$('close').onclick=()=>dlg.close()
$('language').onclick=()=>{lang=1-lang;store('language',lang);updateLobby();msg='';stamp='';if(game)hud()}
$('help').onclick=()=>modal(tr('How to play','게임 방법'),[
 tr('Six rivals start with one tower each. Your towers attack nearby targets on their own. A captured site immediately becomes a new tower of your type.','여섯 진영이 타워 한 채씩으로 시작합니다. 주변을 자동으로 공격하고 점령한 자리에 같은 종류의 타워를 세웁니다.'),
 tr('Tap a target to fire. You have three shots. Tap again within half a second of impact for double damage. Each shot takes two seconds to recharge. Pick a permanent perk at levels 2 and 4.','목표를 누르면 한 발씩 나갑니다. 적중 후 0.5초 안에 다시 쏘면 피해가 두 배입니다. 최대 3발, 2초마다 한 발 충전됩니다. 2레벨과 4레벨에 특성을 선택하세요.'),
 tr('Choose an enemy or neutral city, then press Focus. Only towers in reach will follow the order. The gold lines show who can attack.','적이나 중립 도시를 고르고 집중 공격을 누르세요. 사거리 안의 아군만 합류합니다. 금색 선은 공격 가능한 경로입니다.'),
 tr('Each tower has three paths with four ranks each. The first boosts damage and adds double shots, extra beams or blasts that hit shared neighbors. Range also speeds up fire. Ramparts restore health every second. All capital upgrades extend reach through friendly land.','세 갈래를 각각 4단계까지 강화할 수 있습니다. 공격 강화는 위력과 함께 연속 사격, 광선 분열, 공통 사거리 안의 인접 지역 폭발 중 하나를 키웁니다. 사거리를 늘리면 발사도 빨라집니다. 성벽은 매초 체력을 회복합니다. 본진은 어떤 강화든 아군 땅을 거쳐 한 칸 더 멀리 공격합니다.'),
 tr('Hold 42 towers, eliminate the other houses, or lead after 10 minutes. Ties go to most captures, then starting order. Losing your last tower ends your run.','42곳 확보, 상대 전멸 또는 10분 뒤 최다 보유 시 승리합니다. 동률이면 누적 점령 수와 시작 순서로 결정합니다. 마지막 타워를 잃으면 패배합니다.'),
 tr('Drag to explore. Pinch or scroll to zoom. Tap ◎ for the world and ⌂ for your strongest surviving tower.','드래그로 이동하고 두 손가락이나 휠로 확대합니다. ◎ 세계지도 · ⌂ 가장 강한 아군 타워')
 ].map(s=>'<p>'+s+'</p>').join('')+'<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth ↗</a>')
function prepare(){
 if(!staging)return
 begin(null,true)
}
$('starts').onchange=prepare
function begin(state,draft=false){
 staging=draft;expanded=false
 document.querySelector('footer').scrollTop=0
 $('match').classList.toggle('draft',draft)
 $('match').classList.remove('fold')
 game=new Siege(places,Number($('starts').value),kind,state)
 houses[0]=[0,4,1][game.ps[0].kind]
 const rest=[1,4,0,2,3,5].filter(n=>n!==houses[0])
 rest.forEach((v,i)=>houses[i+1]=v)
 $('lobby').hidden=!draft;$('match').hidden=false
 map.w=$('board').clientWidth;map.h=$('board').clientHeight
 selected=strongest(0);map.center(selected);map.sparks=[]
 last=elapsed=expiryLoss=expiry=0;alertCity=null;speed=1;paused=false;msg='';stamp='';hud();document.querySelector('footer').scrollTop=0;save()
}
function strongest(p){return game.groups[p].slice().sort((a,b)=>Number(b.home)-Number(a.home)||b.level-a.level||b.hp-a.hp)[0]?.id??game.ps[p].home}
$('start').onclick=()=>slot?modal(tr('New conquest','새 게임'),'<p>'+tr('Replace your saved game in ','기존 저장 게임 교체 · ')+city(slot.players[0].home)+'?</p>',tr('Start over','새로 시작'),()=>begin()):begin()
$('resume').onclick=()=>begin(slot)
function leave(){save();slot=get('game');staging=true;updateLobby();prepare()}
$('back').onclick=()=>modal(tr('Conquest','영토전'),'<p>'+tr('Your game is saved on this device.','현재 게임은 이 기기에 저장됩니다.')+'</p>',tr('Tower selection','타워 선택 화면'),leave)
function fronts(){
 return game.groups[0].filter(t=>game.range(t).length).sort((a,b)=>a.hp-b.hp||a.id-b.id)
}
$('front').onclick=()=>{
 const active=fronts();if(!active.length){$('home').click();return}
 const i=active.findIndex(t=>t.id===selected)
 const next=active[(i+1)%active.length]
 selected=next.id;map.center(selected);hud()
}
$('more').onclick=()=>map.zoom(1.28);$('less').onclick=()=>map.zoom(.78)
$('all').onclick=()=>map.overview()
$('home').onclick=()=>{selected=strongest(0);map.center(selected);hud()}
$('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;hud()}
$('pause').onclick=()=>{paused=!paused;hud()}
$('continue').onclick=()=>{expanded=false;game.resume();hud();save()}
$('act').onclick=()=>{
 if(game.s.phase==='end'){leave();return}
 const t=game.tiles[selected]
 if(t.p!==0)game.focus(t.id)
 save();hud()
}
function phoneMenu(){
 const actions=[['language',tr('한국어','English')],['sound',$('sound').getAttribute('aria-label')],['help',tr('How to play','게임 방법')]]
 if(!staging){
  actions.push(['reports',tr('Standings','순위')])
  if(game.s.phase==='play')actions.push(['front',tr('Next front','다음 전선')])
  actions.push(['back',tr('Save & exit','저장 후 나가기')])
 }
 modal(tr('Menu','메뉴'),'<div id="settings">'+actions.map(([id,label])=>'<button data-for="'+id+'">'+label+'</button>').join('')+'</div>')
 for(const btn of $('settings').children)btn.onclick=()=>{
  const id=btn.dataset.for
  dlg.close()
  if(id==='back'){leave();return}
  if(id==='front'){expanded=false}
  $(id).click()
  if(id==='sound')phoneMenu()
 }
}
$('options').onclick=phoneMenu
$('base').onclick=()=>{expanded=false;$('home').click()}
$('world').onclick=()=>{expanded=false;if(map.whole)$('home').click();else $('all').click();hud()}
$('inspect').onclick=()=>{map.center(selected);if(game.tiles[selected].p===0)expanded=!expanded;hud()}
$('expand').onclick=()=>{if(choice(game.tiles[selected])&&!expanded){forge();return}expanded=!expanded;hud()}
compact.onchange=()=>{expanded=false;$('match').classList.remove('fold');if(game){updateLobby();hud()}}
function phoneHud(t,mine,over,learn,ready){
 const root=$('match')
 root.classList.toggle('open',expanded&&mine&&!over&&!staging)
 root.classList.toggle('ours',mine)
 root.classList.toggle('ended',over)
 root.classList.toggle('tutorial',learn)
 $('options').setAttribute('aria-label',tr('Menu','메뉴'))
 $('base').setAttribute('aria-label',tr('Capital','본진'))
 $('world').setAttribute('aria-label',tr('World map','세계지도'))
 $('inspect').querySelector('strong').textContent=over?$('name').textContent:city(t.id)+(mine?' · Lv.'+t.level:'')
 $('inspect').querySelector('small').textContent=over?$('numbers').textContent:'♥ '+t.hp+'/'+game.max(t)+(mine?'   ⚔ '+stats(t).attack:'')
 $('expand').textContent=expanded?tr('Close','닫기'):choice(t)?tr('Pick perk','특성 선택'):tr('Upgrade','강화')
 $('expand').setAttribute('aria-expanded',expanded)
 $('ammo').textContent=(ready?'×2 ':'')+'●'.repeat(game.s.ammo)+'○'.repeat(3-game.s.ammo)
 if(learn){
  const first=game.groups[0].find(u=>!u.home)
  $('note').textContent=first?city(first.id)+tr(' captured!',' 점령 성공!'):tr('First capture!','첫 점령!')
 }
 if(learn)$('continue').textContent=tr('Keep playing','그대로 계속')
 if(!staging&&!over&&!learn&&!paused&&game.s.time>6&&performance.now()>expiry){
  const threat=game.s.shots.find(h=>h.p!==0&&game.tiles[h.b].p===0&&h.born<=game.s.turn)
  if(threat){
   message(city(threat.b)+tr(' under fire ›',' 공격받는 중 ›'),threat.b)
   $('note').textContent=msg
  }
 }
 const note=$('note')
 if(staging||over||paused||learn||performance.now()>=expiry)alertCity=null
 if(!staging&&!over&&!learn&&!paused&&mine&&!expanded&&!note.textContent&&!game.range(t).length){
  const next=fronts()[0]
  if(next){
   alertCity=next.id
   note.textContent=tr('Front line · ','전선 보기 · ')+city(next.id)+' ›'
  }
 }
 note.classList.toggle('jump',alertCity!=null&&!!note.textContent)
 $('tech').textContent=tr('Perks','특성')
 if(mine&&!over){
  const d=stats(t)
  $('numbers').textContent=tr('Reach ','사거리 ')+d.range+' · '+d.delay.toFixed(1)+tr('s','초')+(t.mod?' · '+mods[t.mod][lang]:'')
 }
 if(!mine&&!over&&game.s.ammo===0)$('fireNow').textContent=(game.s.reload/10).toFixed(1)+tr('s','초')
 $('base').disabled=$('world').disabled=learn
 if(learn&&!mine){selected=strongest(0);expanded=true}
 if(!staging&&!learn&&!paused&&game.s.time<6&&!game.ps[0].taken){
  $('note').textContent=ready?tr('Tap again for ×2','지금 한 번 더 누르면 ×2'):game.s.ammo<3?'':tr('Auto fire · Tap to shoot','자동 공격 중 · 도시를 눌러 추가 사격')
 }
 if(!over&&!mine&&!game.sources(selected).length)$('act').textContent=tr('Out of range','사거리 밖')
 if(!over&&!mine&&paused)$('fireNow').textContent=tr('Paused','일시정지')
 if(staging){
  $('start').textContent=slot?tr('New','새 게임'):tr('Play','시작')
  $('resume').textContent=tr('Continue','이어서')
 }
}
function hud(){
 const g=game,s=g.s,over=s.phase==='end',learn=s.phase==='learn',t=g.tiles[selected],me=g.ps[0],mine=t.p===0
 const list=g.groups.map((a,i)=>[i,a.length]).sort((a,b)=>b[1]-a[1]),gold=Math.floor(me.gold)
 $('tab').textContent=tr('Active Research','진행 중인 연구')
 $('tab').setAttribute('aria-expanded',!$('match').classList.contains('fold'))
 $('tech').textContent=tr('Open Technology Tree','기술 계통도 열기')
 $('reports').textContent=tr('Reports','보고서')
 $('power').textContent='⚔ '+g.groups[0].reduce((n,u)=>n+stats(u).attack,0)
 $('science').textContent='⚗ '+g.groups[0].reduce((n,u)=>n+u.level-1,0)
 $('orderLabel').textContent=staging?(slot?tr('Continue','이어하기'):tr('Start','정복 시작')):over?tr('Play again','다시 하기'):learn?tr('Continue','계속'):paused?tr('Resume','재개'):!mine?tr('Fire','사격'):tr('Next front','다음 전선')
 $('go').setAttribute('aria-label',$('orderLabel').textContent)
 $('go').disabled=$('orderLabel').disabled=!staging&&!over&&!learn&&!paused&&!mine&&(!s.ammo||!g.sources(selected).length||t.ward>0)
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
  portrait($('portrait'),t.kind,t.p<0?6:houses[t.p],t.level>=4?3:t.level>=2?2:1)
 }
 const count=mine?0:g.sources(selected).length,d=stats(t),focus=s.focus===selected
 $('front').hidden=over||g.groups[0].length<3||!fronts().length
 $('front').textContent=tr('Front line ›','전선 이동 ›')
 $('owner').style.color=paint(t.p)[0]
 $('owner').textContent=t.p<0?tr('Neutral','중립'):(mine?tr('Your ','아군 '):city(g.ps[t.p].home)+' · ')+title(t.kind)+(t.home?tr(' · Capital',' · 본진'):'')+'  Lv.'+t.level
 $('name').textContent=city(selected)
 $('numbers').textContent='♥ '+t.hp+'/'+g.max(t)+(mine?'    '+tr('Hit ','공격 ')+d.attack+(d.targets>1?'×'+d.targets:'')+'   '+tr('Reach ','사거리 ') +d.range+' · '+d.delay.toFixed(1)+tr('s','초'):'   '+tr('In range: ','공격 가능 ')+count+tr('','곳'))
 $('forge').hidden=!mine||over||!choice(t)
 $('forge').textContent=tr('Pick a perk','특성 선택')
 if(mine&&t.mod)$('owner').textContent+=' · '+[t.mod,t.gift].filter(Boolean).map(k=>mods[k][lang]).join(' + ')
 const ready=s.turn<=s.window&&s.ammo>0
 $('ammo').classList.toggle('ready',ready)
 $('ammo').hidden=over
 $('ammo').textContent=(ready?tr('HIT ×2 ','지금 ×2 '):tr('Tap ','직접 사격 '))+'●'.repeat(s.ammo)+'○'.repeat(3-s.ammo)
 $('paths').hidden=!mine||over
 $('action').hidden=mine&&!over
 $('studies').hidden=!mine||over
 if(mine&&!over)for(const [j,b] of [...$('studies').children].entries()){
  const level=j?4:2,k=j?t.gift:t.mod,keys=forks[j?3:t.kind]
  const label=k?mods[k][lang]:keys.map(x=>mods[x][lang]).join(' / ')
  const html='<i>'+(j?'♛':'✦')+'</i><span>'+label+'</span><small>'+ (k?tr('Active','적용 중'):tr('Unlock at Lv. ','해금 레벨 ')+level)+'</small>'
  if(b.dataset.html!==html){b.dataset.html=html;b.innerHTML=html}
  b.onclick=()=>choice(t)&&choice(t)===keys?forge():techTree()
 }
 if(mine&&!over)skills(t,gold)
 $('fireNow').hidden=over
 $('fireNow').disabled=paused||s.phase!=='play'||!count||t.ward>0||!s.ammo
 $('fireNow').textContent=ready?tr('Fire ×2','사격 ×2'):!s.ammo?tr('Reload ','충전 ')+(s.reload/10).toFixed(1):tr('Fire','사격')
 $('act').disabled=!count||t.ward>0
 $('act').textContent=focus?tr('Release','집중 해제'):t.ward>0?tr('Ward ','보호 ')+Math.ceil(t.ward)+'s':count?tr('Focus fire','집중 공격'):tr('Out of reach','사거리 밖')
 $('preview').textContent=focus?tr('Priority target','우선 목표'):tr('On capture: your tower','점령 시 내 타워 생성')
 $('note').textContent=staging?'':learn?tr('First capture! Choose an upgrade.','첫 점령! 연구를 고르세요.'):paused?tr('Paused','일시정지'):performance.now()<expiry?msg:s.time<8&&!me.taken?tr('Tap a nearby city to fire. Tap on impact for ×2.','주변 도시를 누르세요. 맞자마자 또 누르면 ×2'):s.focus!=null?tr('Target · ','목표 · ')+city(s.focus):''
 const seconds=Math.max(0,600-Math.floor(s.time))
 $('field').classList.toggle('distant',map.z<4.4)
 $('overview').textContent=(map.z<4.4&&!compact.matches?tr('World · tap to zoom  ','세계지도 · 눌러서 확대  '):'')+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 if(over){
  $('owner').textContent=tr('Game over','게임 종료');$('name').textContent=s.winner===0?tr('Victory','승리'):tr('Defeat','패배')
  $('numbers').textContent=tr('Captured ','누적 점령 ')+me.taken
  $('act').disabled=false;$('act').textContent=tr('Play again','다시 하기')
  $('preview').textContent=city(g.ps[s.winner].home)+tr(' wins',' 승리');$('note').textContent=''
 }
 if(compact.matches)phoneHud(t,mine,over,learn,ready)
}
window.onpagehide=save;document.onvisibilitychange=()=>{if(document.hidden&&game){save();if(!staging&&game.s.phase==='play')paused=true}}
function loop(now){
 requestAnimationFrame(loop)
 if(!game||document.hidden)return
 if((staging||dlg.open||paused||game.s.phase!=='play')&&now<(loop.draftFrame||0)){last=now;return}
 loop.draftFrame=now+50
 const dt=last?Math.min(.5,(now-last)/1000):0;last=now
 if(!staging&&!paused&&!dlg.open&&game.s.phase==='play'){
  elapsed+=dt*speed
  while(elapsed>=STEP){game.tick();elapsed-=STEP}
 }
 for(const [type,i,p,n,extra] of game.events.splice(0)){
  if(type==='fire'){sound(n,audible,extra);continue}
  if(type==='hit'&&(extra||!p||game.tiles[i].p===0))loop.update=0
  if(type==='hit'&&extra){
   loop.update=0
   buzz(extra===2?32:14)
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('board').animate([{transform:'translate(0)'},{transform:'translate(3px,-3px)'},{transform:'translate(-2px,2px)'},{transform:'translate(0)'}],{duration:125})
  }
  if(!p)fx(type)
  else if(type==='take'&&n===0)fx('loss')
  else if(type==='hit'&&!game.tiles[i].p)fx('hit')
  let text=type==='take'?'+'+extra+' ◆':type==='up'?'Lv.'+game.tiles[i].level:(extra===2?'×2  ':'')+'−'+n
  const harm=p!==0&&(type==='take'?n===0:type==='hit'&&game.tiles[i].p===0)
  if(type==='take'&&(harm||!p))text=harm?tr('Lost','함락'):tr('Captured ','점령 ')+text
  map.sparks.push({i,p,born:now,text,type,harm,manual:type==="hit"&&extra})
  if(type==='take'){
   loop.update=0
   if(harm&&i===selected)expanded=false
   if(!p&&game.s.phase==='learn'){expanded=true;$('match').classList.remove('fold');selected=game.ps[0].home;map.center(selected)}
   if(!p&&game.s.time>expiryLoss)message(city(i)+tr(' claimed',' 점령'),i)
   if(n===0){expiryLoss=game.s.time+2;message(city(i)+tr(' lost',' 상실'),i)}
   save()
  }
 }
 if(game.s.phase==='end'&&!game.announced){game.announced=true;fx(game.s.winner?'loss':'up');save()}
 if(!loop.next||now>loop.next){save();loop.next=now+2500}
 if(now>(loop.update||0)){hud();loop.update=now+120}
 map.draw(game,selected,lang,now,paused||dlg.open||game.s.phase!=='play'?0:elapsed/STEP)
}

function techTree(){
 const u=game.tiles[selected],k=u.p===0?u.kind:game.ps[0].kind
 modal(title(k),'<p>'+tr('Upgrade any path. Choose one perk at each milestone.','어느 갈래든 강화하세요. 각 단계에서 특성 하나를 고릅니다.')+'</p>'+[k,3].map((j,i)=>'<h3>Lv. '+(i?4:2)+'</h3>'+forks[j].map(key=>'<p><b>'+mods[key][lang]+'</b><br>'+mods[key][lang+2]+'</p>').join('')).join(''))
}
$('tech').onclick=techTree
$('reports').onclick=()=>modal(tr('Reports','보고서'),'<p>'+tr('Research · Attack · Gold · Towers','연구 · 공격 · 금화 · 타워')+'</p>'+game.groups.map((a,i)=>[i,a.length]).sort((a,b)=>b[1]-a[1]).map(([i,n])=>'<p style="color:'+paint(i)[0]+'">'+(i?city(game.ps[i].home):tr('You','나'))+'   ♜ '+n+'</p>').join(''))
$('tab').onclick=()=>{$('match').classList.toggle('fold');hud()}
$('orderLabel').onclick=$('go').onclick=()=>{
 if(staging){(slot?$('resume'):$('start')).click();return}
 if(game.s.phase==='end'){leave();return}
 if(game.s.phase==='learn'){$('continue').click();return}
 if(paused){$('pause').click();return}
 if(game.tiles[selected].p!==0){aim(selected);return}
 const a=fronts()
 if(a.length){const t=a[(a.findIndex(x=>x.id===selected)+1)%a.length];selected=t.id;map.center(selected);hud()}
 else $('home').click()
}
updateLobby();prepare();requestAnimationFrame(loop)
