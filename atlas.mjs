import {initSound,playFx,mix} from './audio.mjs?v=front1'
import {prepareBoard,MODES} from './engine.mjs?v=front1'
import {Realm,research} from './realms.mjs?v=4'
import {level,sum} from './frontier.mjs?v=4'
import {Chart,colors,type,loadArt} from './chart.mjs?v=51'
import {horizon} from './horizon.mjs?v=51'
horizon(document.getElementById('sky'))
import {sources,events,traits,jobs,cities} from './gazette.mjs?v=4'
const $=id=>document.getElementById(id),dlg=document.querySelector('dialog'),article=document.querySelector('article')
const data=k=>fetch('data/'+k+'.json').then(r=>r.json())
const [b,m]=await Promise.all([data('board'),data('map'),loadArt()])
const world=prepareBoard(b,m),key='wb_frontiers_4'
const prefs={sound:false,fxLevel:46,speech:false,voiceLevel:0}
try{prefs.sound=localStorage.getItem('wb_fx5')==='yes'}catch{}
function toggleAudio(){
 prefs.sound=!prefs.sound
 try{localStorage.setItem('wb_fx5',prefs.sound?'yes':'no')}catch{}
 initSound(()=>prefs);mix();playFx('click');soundLabel()
}
function soundLabel(){
 const txt=prefs.sound?L('Sound on','효과음 켜짐'):L('Sound off','효과음 꺼짐')
 for(const k of ['audio','musicless'])if($(k)){$(k).textContent=txt;$(k).setAttribute('aria-pressed',String(prefs.sound))}
}
$('audio').onclick=toggleAudio
document.addEventListener('click',e=>{
 if(e.target.closest('button')&&prefs.sound){initSound(()=>prefs);playFx('click')}
},true)
let lang=0,old=null,g,s,sel,tab=0,paused=false,speed=1,peek=0,dirty='',until=0,message='',last=0,saved=0
try{lang=Number(localStorage.getItem('wb_atlas_language')==='ko');old=JSON.parse(localStorage.getItem(key))}catch{}
const L=(en,ko)=>lang?ko:en,city=i=>{
 const t=world.cells[i],n=t?.name[1-lang]||''
 return /^[A-Z]{2} [A-Z]$/.test(n)?(world.cards[t.code]?.name[1]||t.code)+' '+n.at(-1):n
},fixed=n=>n.toFixed(1),save=()=>{try{localStorage.setItem(key,JSON.stringify(s));localStorage.setItem('wb_atlas_language',L('en','ko'))}catch{}}
const board=new Chart(document.querySelector('canvas'),()=>g,i=>select(i),city)
function select(i,center=false){
 sel=i;tab=0;dirty='';peek=0;article.scrollTop=0
 if(center)board.focus(i)
}
function start(k,state){
 g=new Realm(world,k,state);s=g.s;paused=!!state&&s.phase==='play';speed=1;until=0;board.fx=[]
 select(s.start,true);save();draw()
}
const flash=str=>{until=performance.now()+2400;message=str}
const dot=id=>'<i class="dot" style="--c:'+colors[id]+'"></i>'
const row=(...values)=>'<div class="row">'+values.map(([a,b])=>'<div><b>'+a+'</b><small>'+b+'</small></div>').join('')+'</div>'
const minor=a=>'<small>'+a+'</small>'
const tag=a=>'<div class="tag">'+a+'</div>'
const quote=k=>{let src=sources[k];return '<blockquote>'+src[lang]+'</blockquote><small><a target="_blank" rel="noopener" href="'+src[4]+'">'+src[lang+2]+' ↗</a></small>'}
const btn=(a,sub='',right='›',style='')=>'<button class="line '+style+'"><span>'+a+(sub?minor(sub):'')+'</span><strong>'+right+'</strong></button>'
function add(a,desc,right,fn,style='',disabled=false){
 $('actions').insertAdjacentHTML('beforeend',btn(a,desc,right,style))
 const button=$('actions').lastElementChild
 button.disabled=disabled
 button.onclick=()=>{peek=0;fn();save();dirty='';draw()}
 return button
}
function stand(){
 return g.ps.map(p=>({p,n:g.owned(p).length,force:sum(g.owned(p),t=>t.n)+sum(s.army.filter(a=>a.p===p.id),a=>Math.max(0,a.n))})).sort((a,b)=>b.n-a.n||b.force-a.force)
}
function tutorial(){
 const p=g.me
 if(s.phase==='end')return s.winner===0?L('Victory','승리'):city(g.ps[s.winner].home)+L(' wins',' 승리')
 if(paused)return L('Paused  ·  Press ▶ to resume','일시정지 · ▶ 재개')
 if(!p)return L('Tap the map to choose your capital','시작할 땅을 고르세요')
 if(s.phase==='aim')return L('Choose your first target','첫 출정지를 고르세요')
 if(s.phase==='choice')return L('First capture! Upgrade or march on','첫 점령! 강화 또는 진격')
 if(performance.now()<until)return message
 if(p.target!=null)return L('Marching on ','진격 중 · ')+city(p.target)
 if(!p.auto)return L('Select a border tile or turn on Auto.','국경을 누르거나 자동 진격을 켜세요.')
 return ''
}
function header(){
 const p=g.me,playing=s.phase==='play',end=s.phase==='end'
 document.documentElement.lang=L('en','ko');document.title=L('World Battle · Frontiers','세계 땅따먹기 · 영토전')
 soundLabel()
 $('titleLang').textContent=L('한국어','EN')
 $('enter').textContent=p?L('CONTINUE','이어하기'):L('PLAY','게임 시작')
 $('pick').textContent=p?L('New game','새 게임'):L('Map   ·   ','전장   ·   ')+MODES[s.key][1-lang]+'  ▾'
 $('enter').disabled=false
 $('menu').textContent=MODES[s.key][1-lang]+' ▾'
 $('lang').textContent=L('한국어','EN')
 $('score').textContent=(p?g.owned(p).length:0)+' / '+g.goal+L(' lands',' 지역')
 $('gold').innerHTML='◆ '+Math.floor(p?.gold||0)+' G'+minor('+'+fixed(p?g.income(p):0)+L('/s','/초'))
 $('speed').textContent=speed+'×';$('pause').textContent=paused?'▶':'II';$('pause').disabled=!playing
 $('pause').setAttribute('aria-label',paused?L('Resume','재개'):L('Pause','일시정지'))
 $('local').textContent=L('Province','영토');$('study').textContent=L('Tech ','연구 ')+(p?.study.length||0)+'/12';$('history').textContent=L('Ledger','기록')
 ;['local','study','history'].forEach((id,i)=>$(id).className=i===tab?'active':'')
 $('study').classList.toggle('ready',g.ready())
 $('bottom').hidden=!p||end
 $('auto').textContent=s.phase==='choice'?L('Auto march','자동 진격'):p?.auto?L('Auto · On','자동 진격 켜짐'):L('Auto · Off','자동 진격 꺼짐')
 $('auto').className=s.phase==='choice'?'primary':p?.auto?'active':''
 $('focus').textContent=p?.target!=null?L('Stop orders','출정 중지'):L('Capital','본진으로')
 $('notice').textContent=tutorial()
 document.body.dataset.phase=s.phase
 document.body.dataset.panel=tab===0?(g.tiles[sel].state?'foreign':'province'):'detail'
 $('close').setAttribute('aria-label',L('Close','닫기'))
 $('timer').textContent=clock(Math.max(0,900-s.time))
 const list=stand(),signature=[lang,s.phase,...list.map(({p,n})=>p.id+'-'+n)].join()
 if($('ladder').dataset.sig!==signature){
  $('ladder').dataset.sig=signature
  $('ladder').hidden=!p
  $('ladder').innerHTML=p?list.map(({p,n})=>'<button data-id="'+p.home+'">'+dot(p.id)+(p.id?city(p.home):L('You','나'))+' <b>'+n+'</b></button>').join(''):'<span class="edition">FRONTIERS　/　04</span>'
  for(const a of $('ladder').querySelectorAll('[data-id]'))a.onclick=()=>select(+a.dataset.id,true)
 }
}
function order(i){
 if(!g.aim(i))return
 playFx('send')
 tab=0;sel=i;article.scrollTop=0
}
function researchPanel(){
 let p=g.me,k=p?.study.length||0
 $('info').innerHTML=tag(L('Kingdom','왕국'))+'<h2>'+L('Research','연구')+'　'+k+'/12</h2>'+minor(k===12?L('All choices made','연구 완료'):g.ready()?L('Choose one for this campaign.','이번 판에 적용할 기술 하나를 고르세요.'):L('Next choice at ','다음 연구 · 영토 ')+g.threshold(k)+L(' lands.','곳'))
 if(g.ready())research[k].forEach((a,i)=>add(a[lang],a[lang+2],L('Free','무료'),()=>{g.study(i);flash(a[lang]);tab=0},i?'':'primary'))
 $('foot').innerHTML=research.map((pair,j)=>'<div class="unit">'+(j<k?'✓ '+pair[p.study[j]][lang]:g.threshold(j)+'　'+pair[0][lang]+' / '+pair[1][lang])+'</div>').join('')
}
function ledger(){
 const p=g.me
 $('info').innerHTML=tag(L('Standings','세력 순위'))+'<h2>'+L('Field report','전황')+'</h2>'+minor(L('Lands · troops · gold per second','영토 · 병력 · 초당 수입'))+stand().map(({p,n,force})=>'<div class="unit">'+dot(p.id)+city(p.home)+'<b>'+n+'　'+force+'　+'+fixed(g.income(p))+'</b></div>').join('')
 $('foot').innerHTML=(p?.relics||[]).map(r=>'<p>'+ (r==='gate'?L('Open borders · all passes','모든 중립국 통행'):L('Remounts · shorter marches','군마 · 행군 시간 단축'))+'</p>').join('')+(p?.creditor?minor(L('Debt to ','채권국 ')+city(g.ps[p.creditor.id].home)+' · '+p.creditor.n+' G'):'')+s.log.map(([time,[event,a,b,n]])=>'<div class="unit">'+clock(time)+'　'+events[event](city(a),city(b),n)[lang]+'</div>').join('')+quote(1)
}
function neutral(t){
 let f=t.state,p=g.me,adj=g.adjacent(t,p),bank=f.deposit[0]||0
 function deal(key,title,desc,cost){
  add(title,desc,cost?cost+' G':'›',()=>{if(g.deal(t,key)){playFx('level');flash(title)}},'',p.gold<cost)
 }
 if(adj){
  if(!g.traversable(t,p))deal('pass',L('Buy passage','통행권 구매'),L('March through without a fight.','교전 없이 통과'),g.toll(p))
  if(f.kind===1){
   deal('save',L('Deposit','예금'),(g.has(p,4,1)?'0.8':'0.4')+L('% per second. Lost on conquest.','% 이자/초 · 함락 시 몰수'),30)
   if(bank)deal('cash',L('Withdraw','인출'),fixed(bank)+' G',0)
   if(!f.debt[0]&&f.vault>=40)deal('borrow',L('Borrow 40 G','40 G 대출'),L('Repay 50 G over time.','초당 1 G씩 총 50 G 상환'),0)
  }
  if(f.kind===2&&t.n>=10)deal('hire',L('Hire 8 riders','기병 8명 고용'),L('Join your capital garrison.','본진으로 합류'),24)
  if(g.canAlly(t,p))deal('ally',L('Sign a pact','동맹 체결'),L('Count this city and its unclaimed neighbors toward victory.','승리 판정에 이 도시와 인근 빈 땅 포함'),20)
 }
 $('foot').innerHTML=cities[f.kind][2+lang]+minor((adj?'':L('Share a border to trade. ','국경이 닿아야 거래할 수 있습니다. '))+(g.traversable(t,p)?L('Passage granted','통행 가능'):'')+(f.ally!=null?' · '+L('Ally','동맹')+' '+city(g.ps[f.ally].home):''))+quote(1)
}
function province(){
 const p=g.me,t=g.tiles[sel],a=g.stat(t),own=t.p===0,cap=g.capital(t),tr=traits[t.trait],f=t.state
 const phase=s.phase,choosing=phase==='choice',img=!p||cap?5:type(t)
 const top=!p?L('Starting capital','출발지'):f?cities[f.kind][lang]:t.p<0?L('Unclaimed','미점령'):city(g.ps[t.p].home)+' · '+(cap?L('Capital','본진'):jobs[t.job][lang])+' Lv.'+a.lv
 $('info').innerHTML='<div class="summary"><div>'+tag(top)+'<h1>'+city(sel)+'</h1>'+minor(tr[lang]+' · '+tr[lang+2])+'</div></div>'
 if(!p){
  add(L('Set capital','본진 건설'),L('No cost','무료 건설'),'→',()=>{g.place(sel);select(sel,true)},'primary')
  $('foot').innerHTML=L('Hold ','영토 ')+g.goal+L(' lands or take every rival capital.','곳 확보 또는 상대 본진 전부 점령')
  return
 }
 if(own){
  $('info').innerHTML+=row([g.defend(t),L('Defence','방어력')],[fixed(a.rate),L('Troops/s','초당 모병')],[a.range,L('Reach','사거리')],['+'+fixed(a.income),L('Gold/s','초당 수입')])
  if(phase==='aim'||choosing){
   const around=g.routes(t,p).map(r=>g.tiles[r.at(-1)]).filter(d=>d.p<0&&!d.state)
   if(phase==='aim')for(const [k,d] of around.entries()){
    const item=traits[d.trait]
    add(city(d.id),item[lang]+' · '+item[lang+2],g.defend(d)+' →',()=>order(d.id),k?'':'primary')
   }
   
  }
  if(phase!=='aim'){
   if(!t.job&&level(t)>=3)jobs.slice(1).forEach((job,i)=>add(job[lang],job[2+lang],L('Choose','특화'),()=>g.specialize(t,i+1),'primary'))
   for(let k=0;k<3;k++){
    const u={...t,up:t.up.map((v,j)=>v+Number(j===k))},next=g.stat(u),price=g.cost(t,k)
    const title=[L('Recruit','모병'),L('Reach','사거리'),L('Income','수입')][k]
    const before=[fixed(a.rate),a.range,fixed(a.income)],after=[fixed(next.rate),next.range,fixed(next.income)]
    const button=add(title,before[k]+' → '+after[k]+(cap&&k!==1?L(' · +1 R',' · 사거리 +1'):''),price+' G',()=>{
     if(g.up(t,k)){g.events.push(['upgrade',t.id,0]);playFx('level');flash(title+' · '+after[k]);if(choosing){s.phase='play';p.auto=true}}
    },'',p.gold<price)
    button.onpointerenter=()=>peek=k+1;button.onpointerleave=()=>peek=0
   }
   $('foot').innerHTML=minor(L('Garrison ','주둔 ')+t.n+'/'+a.cap+' · '+L('Guard +','방어 +')+a.guard+' · '+L('Support ','지원 피해 ')+a.shot+(t.artisan?' · '+L('Artisans ','기술자 ')+t.artisan:''))+(t.job?'':minor(L('Choose a speciality at level 3.','3레벨에 특화 선택')))+(choosing?minor(L('Upgrading resumes auto march.','강화 시 자동 진격이 시작됩니다.')):'')
  }
 }else{
  const r=g.forecast(sel),locked=cap&&s.time<60
  $('info').innerHTML+=row([r.guard,L('Defence','방어력')],[r.attack,L('Available','동원 가능')],f?[Math.floor(f.vault)+' G',L('Vault','국고')]:[r.src.length,L('In reach','지원 거점')])
  if(r.src.length&&!locked&&p.target!==sel){
   const loss=L('Est. loss ','예상 손실 ')+r.loss+L(' troops','명')
   add(p.target===sel?L('Stop orders','출정 중지'):f?L('Lay siege','공성'):L('March here','이곳으로 출정'),r.attack<3?L('Waiting for recruits','모병 대기'):loss,r.attack>r.guard?'→':L('Risk','위험'),()=>p.target===sel?p.target=null:order(sel),'primary')
   $('foot').innerHTML=minor(L('Before support fire and new recruits.','지원 사격과 추가 모병 전 기준'))
  }else if(p.target===sel){
   const n=sum(s.army.filter(m=>m.p===0&&m.path.at(-1)===sel),m=>m.n)
   $('info').innerHTML+=minor(n?n+L(' on the road','명 이동 중'):L('Gathering troops','병력 집결 중'))
  }else if(!f)add(locked?L('Capital protected','본진 보호 중'):L('Beyond reach','사거리 밖'),locked?clock(60-s.time):L('Find your nearest tower','가장 가까운 아군 타워로'),'◎',()=>select(nearest(sel),true))
  if(f)neutral(t)
 }
}
function nearest(i){
 const a=world.cells[i],d=t=>Math.hypot(world.cells[t.id].x-a.x,world.cells[t.id].y-a.y)
 return g.owned(g.me).sort((a,b)=>d(a)-d(b))[0].id
}
function clock(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function draw(){
 const t=g.tiles[sel],p=g.me
 const sig=[lang,sel,tab,paused,speed,s.phase,Math.floor(s.time*3),p?.target,p?.auto,t.n,Math.floor(p?.gold||0),s.log.length].join()
 if(dirty===sig)return
 header()
 const next=JSON.stringify([lang,sel,tab,s.phase,t.p,t.job,t.up,t.artisan,p?.relics,t.state&&g.me&&g.canAlly(t,p),t.state?.pass,t.state?.ally,t.state?.debt[0]>0,t.state?.vault>=40,t.state?.deposit[0]>0,t.n>=10,s.army.filter(m=>m.p===0&&m.path.at(-1)===sel).length,p?.target,p?.auto,p?.study,p?.peak,s.time<60,g.ready(),[9,18,20,24,30,...t.up.map((_,k)=>g.cost(t,k))].map(n=>p?.gold>=n),g.me&&t.p!==0?g.sources(sel).map(a=>a.t.id):null])
 const refresh=$('actions').dataset.key!==next
 if(!refresh&&tab===0){
  const values=$('info').querySelectorAll('.row b')
  if(values.length&&p){
   values[0].textContent=g.defend(t)
   if(t.p!==0){
    const q=g.forecast(sel)
    values[1].textContent=q.attack
    if(t.state)values[2].textContent=Math.floor(t.state.vault)+' G'
    if(t.state?.deposit[0]){
     const cash=[...$('actions').querySelectorAll('button')].find(el=>el.textContent.startsWith(L('Withdraw','인출')))
     if(cash)cash.querySelector('small').textContent=fixed(t.state.deposit[0])+' G'
    }
    let btn=$('actions').querySelector('.primary')
    if(btn){btn.querySelector('small').textContent=q.attack<3?L('Waiting for recruits','모병 대기'):L('Est. loss ','예상 손실 ')+q.loss+L(' troops','명');btn.querySelector('strong').textContent=q.attack>q.guard?'→':L('Risk','위험')}
   }
  }
  dirty=sig;return
 }
 if(!refresh&&tab===1){dirty=sig;return}
 $('actions').dataset.key=next;dirty=sig
 $('info').replaceChildren();$('actions').replaceChildren();$('foot').replaceChildren()
 if(tab===1)researchPanel()
 else if(tab===2)ledger()
 else if(s.phase==='end'){
  $('info').innerHTML=tag(clock(s.time))+'<h1>'+tutorial()+'</h1>'+minor(s.shared?L('Alliance victory','동맹 승리'):L('Campaign over','전쟁 종료'))
  add(L('New campaign','새 게임'),'', '→',menu,'primary');$('foot').innerHTML=quote(2)
 }else province()
}
function menu(){
 $('content').innerHTML=tag('World Battle / 05')+'<h2>'+L('New campaign','새 게임')+'</h2><div class="grid"><select id="region">'+Object.entries(MODES).map(([k,v])=>'<option value="'+k+'" '+(k===s.key?'selected':'')+'>'+v[1-lang]+'</option>').join('')+'</select>'+minor((g.me?L('Starting over replaces this campaign.','새로 시작하면 현재 판이 초기화됩니다.'):L('Choose a battlefield','전장 선택')))+btn(g.me?L('Start over','새로 시작'):L('Play','게임 시작'),'','→','primary')+'<a href="classic.html">'+L('Classic & multiplayer','기존 전투 · 친구 대전')+' ↗</a><a href="defense.html">'+L('Tower Defense v3 · Korean','타워 디펜스 v3')+' ↗</a></div>'
 $('content').querySelector('button').onclick=()=>{start($('region').value);dlg.close();$('title').hidden=true};dlg.showModal()
}
$('menu').onclick=menu
$('help').onclick=()=>{
 $('content').innerHTML=tag('World Battle / 05')+'<h2>'+L('Field guide','게임 방법')+'</h2>'+[
 L('Pick a capital and a first target. The map pauses after your first capture. Every new province raises its own troops.','본진과 첫 출정지를 고르세요. 첫 점령 뒤에는 시간이 멈춥니다. 점령지는 자동으로 병력을 모읍니다.'),
 L('Numbers show troops plus guard. A march wins if it arrives stronger. White borders show targets within reach. Each capital upgrade extends reach. Level 3 unlocks support fire and a free speciality.','지도 숫자는 병력과 방어의 합입니다. 도착한 병력이 이 수를 넘으면 점령합니다. 흰 테두리는 사거리 안의 목표입니다. 본진은 강화할 때마다 사거리가 늘고 3레벨부터 지원 사격과 특화가 열립니다.'),
 L('Auto skips the amber city-states. Buy passage, trade or order a siege. Deposits belong to the conqueror if a bank falls. A trailing realm with at most three lands and two surviving rivals can sign a pact.','자동 진격은 황토색 중립국을 건너뜁니다. 통행권을 사거나 거래하거나 직접 공성할 수 있습니다. 은행이 함락되면 예금은 점령자에게 넘어갑니다. 경쟁국이 둘 이상이고 선두보다 뒤처진 3개 영토 이하의 세력은 동맹을 맺을 수 있습니다.'),
 L('Hold 60% of the map or take all rival capitals. Capitals are protected for 60 seconds. At 15 minutes most land wins, then most gold.','지도 60%를 차지하거나 상대 수도를 모두 점령하세요. 수도는 첫 60초간 보호됩니다. 15분 뒤 영토 수, 동률이면 금화로 승부를 가릅니다.'),
 L('Drag to pan. Pinch or scroll to zoom. ◎ returns home. ↔ fits the map.','드래그로 이동하고 두 손가락이나 휠로 확대합니다. ◎ 본진 · ↔ 전체 지도')
 ].map(s=>'<p>'+s+'</p>').join('')+quote(0)+quote(1)+quote(2)+minor('Pixel art · Kenney / Jersey 10 / Jua')
 $('content').querySelector('h2').insertAdjacentHTML('afterend','<button id="musicless"></button>')
 $('musicless').onclick=toggleAudio;soundLabel()
 dlg.showModal()
}
$('close').onclick=()=>dlg.close()
$('lang').onclick=()=>{lang=1-lang;until=0;save();draw()}
$('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;draw()}
$('pause').onclick=()=>{paused=!paused;draw()}
$('auto').onclick=()=>{if(s.phase==='choice')g.me.auto=false;g.auto();save();draw()}
$('focus').onclick=()=>{if(g.me.target!=null)g.me.target=null;else select(s.start,true);save();draw()}
$('home').onclick=()=>select(s.start,true)
$('fit').onclick=()=>board.fit()
$('plus').onclick=()=>board.zoom(1.25)
$('minus').onclick=()=>board.zoom(.8)
;['local','study','history'].forEach((id,i)=>$(id).onclick=()=>{tab=i;article.scrollTop=0;peek=0;draw()})
window.onpagehide=save;document.onvisibilitychange=()=>{if(document.hidden){save();if(s.phase==='play')paused=true}}
$('titleLang').onclick=$('lang').onclick
$('titleHelp').onclick=$('help').onclick
$('enter').onclick=()=>{$('title').hidden=true;paused=false;dirty='';last=0;draw()}
$('pick').onclick=menu
const returnTitle=()=>{save();$('title').hidden=false}
document.querySelector('.brand').onclick=returnTitle
document.querySelector('.brand').onkeydown=e=>{if(e.key==='Enter')returnTitle()}
start(old?.key||'asia',old)
function frame(now){
 if(!$('title').hidden){last=0;requestAnimationFrame(frame);return}
 const dt=last?Math.min(.6,(now-last)/1000):0;last=now
 const phase=s.phase
 if(!paused&&!dlg.open&&!document.hidden)for(let left=dt*speed;left>0;left-=.1)g.tick(Math.min(left,.1))
 if(phase!==s.phase){
  if(s.phase==='choice')select(s.start,true)
  if(s.phase==='end')select(g.ps[s.winner].home,true)
  save()
 }
 if(now-saved>2000){save();saved=now}
 for(const [kind,i,j] of g.events)if(j===0&&kind==='take')playFx('coin')
 draw();board.draw(now,sel,peek);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
