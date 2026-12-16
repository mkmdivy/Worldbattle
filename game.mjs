import {standing,objective,preview,supplyPlan,suggest} from './pulse.mjs?v=city1'
import {soldier,standard,mastery} from './parade.mjs?v=parade1'
import {dayKey,dailyMatch,decision,choose,score,picks,medals,medal,record} from './blitz.mjs?v=sprint1'
let pace=null,priorPlace=0,placeUntil=0,placeDelta=0
import {expedition,direct,clearOrder,powers,spend,priceOf,contract,supplyTargets} from './campaign.mjs?v=city1'
import {initSound,playFx,duckVoice,preloadAudio,mix,stopVoice,voiceCue} from './audio.mjs?v=sprint1'
import {partyRoom,linkRoom,command,duelFrame,receiveFrame} from './duel.mjs?v=city1'
import {eta,chainWindow,RUSH,MODES,realms,trait,DIFF,GRACE,RARES,Match,prepareBoard,makeRegion,cost} from './engine.mjs?v=front1'
import {BattleMap,preload,TEAM,uniform} from './map.mjs?v=front1'

const $=id=>document.getElementById(id)
const shapes={
  help:'M9 8a3.1 3.1 0 0 1 6.1 1c0 2-3.1 2.4-3.1 4.7M12 17.6v.2M12 2a10 10 0 1 0 .01 0',
  settings:'m9 4 1-2h4l1 2 2 1 2.6-.2 2 3.6-1.6 2v3.2l1.6 2-2 3.6L17 19l-2 1-1 2h-4l-1-2-2-1-2.6.2-2-3.6 1.6-2v-3.2l-1.6-2 2-3.6L7 5 9 4ZM12 8.5a3.5 3.5 0 1 0 .01 0',
  sound:'M3 9h4l5-5v16l-5-5H3zM16 8c2.4 2.1 2.4 5.9 0 8M19 5c4.2 4.2 4.2 9.8 0 14',
  muted:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6M22 9l-6 6',
  close:'m6 6 12 12M18 6 6 18',swap:'M4 8h15l-4-4M20 16H5l4 4',check:'m5 12 4 4L19 6',
  pause:'M8 5v14M16 5v14',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  home:'M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10',fit:'M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5',
  play:'M6 4v16l14-8Z',lang:'M3 12h18M12 3c-6 5-6 13 0 18 6-5 6-13 0-18ZM12 2a10 10 0 1 0 .01 0'
}
const icon=k=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[k]+'"/></svg>'
const art=(sheet,i)=>'<span aria-hidden="true" class="art '+sheet+'" style="--x:'+i%4+';--y:'+Math.floor(i/4)+'"></span>'
const badge=i=>'<span aria-hidden="true" class="atlas-icon" style="--col:'+i%3+';--row:'+Math.floor(i/3)+'"></span>'
const ico=i=>art('icons',i)
const heroArt=i=>art(...uniform(i))
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const read=(k,f=null)=>{try{return JSON.parse(localStorage.getItem('wb_atlas_'+k))??f}catch{return f}}
const store=(k,v)=>{try{if(v===null)localStorage.removeItem('wb_atlas_'+k);else localStorage.setItem('wb_atlas_'+k,JSON.stringify(v));return true}catch{return false}}
const bind=(id,fn)=>{$(id).onclick=fn}
const label=(id,txt)=>{const a=$(id);a.setAttribute('aria-label',txt);a.title=txt}
const set=(key,html)=>{const e=$(key);if(e._html!==html){e.innerHTML=html;e._html=html}}
const onMany=(attr,fun)=>document.querySelectorAll('#modal [data-'+attr+']').forEach(el=>el.onclick=()=>fun(el.dataset[attr],el))
const pref={lang:0,region:'world',relic:false,royal:24,slots:[0,1,2,3],difficulty:'normal',watch:false,haptic:true,fxLevel:70,voiceLevel:75,sound:true,speech:true,voiceMode:"arena",motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,labels:true,speed:1,...read('pref',{})}
if(!pref.announcerVersion){
  if(pref.voiceMode==='cast')pref.voiceMode='arena'
  pref.announcerVersion=1
}
if(!(pref.region in MODES))pref.region='world'
const tx=(ko,en)=>pref.lang?en:ko
const names=()=>[tx('쉬움','Easy'),tx('보통','Normal'),tx('어려움','Hard')]
const specText=(type)=>({range:tx('궁수탑','Archer tower'),fort:tx('요새','Fort'),mine:tx('금광','Gold mine'),wild:tx('평야','Field')})[type]
const roleText=type=>({range:tx('주변 2칸 원거리 지원','Ranged support within 2 tiles'),fort:tx('방어력 +23%','Defense +23%'),mine:tx('초당 골드 +0.21','+0.21 gold/s'),wild:tx('기본 병력 생산','Recruits infantry')})[type]
const savePref=()=>store('pref',pref)
let W,map,G=null,booted=false,popup='',resume=null,phase='lobby',paused=true,lastTime=0,acc=0,endAt=0,queueBonus=null,placing=null,msgUntil=0,tipUntil=0,welcomeEnd=0,history=read('history',[]),menuOptions=null,heroIndex=0,rareOnly=false,ctx=null,voiceAt=-1e9,rollback=null,readyAt=0,saveError=false,languageReturn=null
const honors=read('honors',{})
for(const h of history)if(realms[h.hero])honors[h.hero]=Math.max(honors[h.hero]||0,h.best||0)
const unlocked=new Set(read('unlocked',[]))
let lastUI=0,lastSaved=0
let noticeTimer
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
for(let i=0;i<26;i++){
 const dot=document.createElement('i');dot.style.cssText='--p:'+((i*37+9)%100)+'%;--d:'+(2+i%4)+'px;--a:'+(-i*1.65)+'s;--t:'+(9+i%9)+'s'
 $('motes').append(dot)
}
let room=null,events=[],lastPacket=0,localReady=false,remoteReady=false
const seats=o=>o.region==='world'&&o.royal>4?Array.from({length:o.royal},(_,i)=>i):o.slots
const roomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
const cleanCode=v=>v.toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,10)
function disconnect(){
  const old=room;room=null;old?.close();events=[];lastPacket=0;localReady=remoteReady=false
  if(location.hash.startsWith('#join='))window.history.replaceState(null,'',location.pathname+location.search)
}
function duelMenu(invite=''){
  disconnect()
  modal('duel',tx('친구와 대전','Play with friends'),ico(0),
    '<div class="duelPair">'+heroArt(0)+'<strong>VS</strong>'+heroArt(1)+'</div><p class="intro">'+tx('생존전은 최대 24명이 같은 링크로 참가합니다. 방장이 시작하면 빈자리는 봇이 맡습니다.','Invite up to 24 players to the world. The host starts the match. Bots fill vacant seats.')+'</p>'+
    '<button id="party" class="gold">'+tx('24진영 세계 생존전','World royale · 24')+'</button>'+
    '<button id="host" class="btn-blue">'+tx('1대1 방 만들기','Host 1v1')+' · '+MODES[pref.region][pref.lang]+'</button>'+
    '<div class="joinRow"><input id="code" maxlength="10" autocomplete="off" aria-label="Room code" placeholder="'+tx('방 코드','Room code')+'" value="'+cleanCode(invite)+'"><button class="btn-blue" id="enter">'+tx('참가','Join')+'</button></div>'+
    '<p class="instruction">'+tx('방장이 선택한 전장에서 1배속으로 진행됩니다. 게임 화면을 열어 두세요. 생존전은 직접 연결 전용입니다. 1대1은 암호화 중계도 지원합니다. 직접 연결 시 상대에게 네트워크 주소가 보일 수 있으니 아는 분과만 공유하세요.','The host chooses the map. Keep both tabs open at 1×. Only duels have a relay fallback. Direct connections may reveal network addresses. Invite trusted friends only.')+'</p>')
  bind('party',()=>connectRoom('R'+roomCode().slice(1),true))
  bind('host',()=>connectRoom(roomCode().replace(/^R/,'D'),true))
  bind('enter',()=>{const c=cleanCode($('code').value);if(c.length!==10)return notify(tx('코드 10자리를 확인해 주세요.','Enter the 10-character code.'));connectRoom(c,false)})
  $('code').onkeydown=e=>{if(e.key==='Enter')$('enter').click()}
  if(invite)$('enter').focus()
}
function connectRoom(code,host){
  disconnect()
  const url=location.origin+location.pathname+'?v=front1#join='+code
  modal('wait',tx('친구 대전','Online duel'),ico(0),'<div class="duelPair">'+heroArt(0)+'<strong>VS</strong>'+heroArt(1)+'</div><p id="linkState" class="sub">'+tx('연결 중…','Connecting…')+'</p>'+
    (host?'<div id="invite" hidden><strong>'+code+'</strong><input readonly id="url" aria-label="Invite URL"><div class="joinRow"><button class="btn-blue" id="copyLink">'+tx('링크 복사','Copy link')+'</button><button class="gold" id="shareLink">'+tx('초대하기','Share')+'</button></div></div>':'')+
    '<p class="instruction">'+tx('연결이 끝날 때까지 이 창을 열어 두세요.','Keep this window open until the connection is ready.')+'</p>')
  if(host){
    $('url').value=url;$('url').onclick=()=>$('url').select()
    bind('copyLink',async()=>{try{await navigator.clipboard.writeText(url);$('copyLink').textContent=tx('복사 완료','Copied')}catch{$('url').select();notify(tx('선택된 링크를 복사하세요.','Copy the selected link.'))}})
    bind('shareLink',async()=>{if(!navigator.share)return $('copyLink').click();try{await navigator.share({title:'World Battle',url})}catch{}})
  }
  if(code.startsWith('R')){
    if(host){
      $('invite').insertAdjacentHTML('beforeend','<button class="gold" disabled id="launchParty">'+tx('생존전 시작','Start royale')+'</button>')
      bind('launchParty',()=>{
        const humans=room.lock()
        if(!humans)return
        events=[]
        const match=new Match(W,{region:'world',duel:true,humans,slots:Array.from({length:24},(_,i)=>i)})
        match.queue=false;newRound({duel:match});broadcast(true)
      })
    }
    room=partyRoom(code,host,()=>{$('invite').hidden=false},count=>{
      $('linkState').textContent=tx('접속 ','Online ')+count+' / 24 · '+tx('봇 ','Bots ')+(24-count)+(host?'':tx(' · 시작 대기',' · Waiting'))
      if(host)$('launchParty').disabled=count<2
    },packet,()=>{
      lobby();notify(tx('방에 연결할 수 없습니다. 이미 시작했거나 연결이 종료되었습니다.','Room unavailable, match started or host left.'))
    },id=>{
      const p=G?.players[id]
      if(p){p.bot=true;p.assist=true;message(tx('친구가 떠나 봇이 이어받았습니다.','A bot took over a disconnected seat.'))}
    })
    return
  }
  room=linkRoom(code,host,()=>{$('invite').hidden=false;$('linkState').textContent=tx('친구를 기다리는 중','Waiting for your friend')},()=>{
    if(host)beginDuel()
  },packet,reason=>{
    room=null
    if(phase==='result'){if($('rematch'))$('rematch').disabled=true;return}
    if(phase==='battle')lobby()
    duelMenu()
    notify(reason==='left'?tx('상대가 방을 나갔습니다.','Your friend left.'):tx('연결 실패 · 방 코드와 네트워크를 확인해 주세요.','Connection failed. Check the code and network.'))
  })
}
function beginDuel(){
  localReady=remoteReady=false;events=[]
  const match=new Match(W,{region:pref.region,slots:[0,1],duel:true})
  match.queue=false
  newRound({duel:match})
  broadcast(true)
}
function broadcast(force=false){
  if(!room?.host||!G?.duel||(!force&&performance.now()-lastPacket<(room.path==='relay'?250:room.party?160:95)))return
  lastPacket=performance.now()
  room.send(duelFrame(G,events.splice(0)))
}
function packet(f,sender=1){
  if(!room||!f||typeof f!=='object')return
  if(f.type==='again'&&phase==='result'){
    remoteReady=true
    if(localReady&&room.host)beginDuel()
    else if($('rematch'))$('rematch').textContent=tx('다시 대결!','Rematch!')
    return
  }
  if(room.host){
    if(f.type==='cmd'&&phase==='battle'&&Array.isArray(f.args)){
      const n=command(G,sender,f.args)
      room.send({type:'ack',op:f.args[0],n,i:f.args[1]},sender)
      broadcast(!room.party)
    }
    return
  }
  if(f.type==='ack'&&phase==='battle'){
    if(f.op==='buy'){if(f.n)upgradeNotice(f.i);else notify(tx('구매 불가','Unavailable'));return}
    if(f.op==='power'){if(f.n)powerFeedback(f.i);else notify(tx('구매 불가 · 골드와 대기시간을 확인하세요','Check gold and cooldown'));return}
    if(f.op==='direct'||f.op==='cancel'){
      if(f.n&&f.op==='direct'&&G.map.set.has(f.i))orderFeedback(f.i)
      else if(!f.n)message(tx('경로를 찾지 못했습니다','No route available'))
      else message(tx('지시 해제','Order cleared'))
      return
    }
    if(f.n&&f.op==='guard'){guardFeedback();return}
    if(f.op==='follow'&&G.map.set.has(f.i)){showPlan(f.i,f.n);return}
    if(f.n&&f.op==='train'&&G.map.set.has(f.i)){map.fx({i:f.i,count:f.n,type:'recruit'});effect('level')}
    if(f.n&&f.op==='buy')effect('level')
    if(f.n&&['go','gather','quick'].includes(f.op)&&G.map.set.has(f.i))sent(f.i,f.n)
    if(!f.n&&f.op==='quick'){staleTarget();return}
    if(!f.n)message(tx('명령 실패 · 병력과 골드를 확인하세요.','Order failed. Check troops and gold.'))
    return
  }
  if(f.type!=='frame'||!Object.hasOwn(MODES,f.region))return
  const fresh=phase==='lobby'||phase==='result'
  if(fresh&&(f.over||phase==='result'&&!localReady))return
  const g=fresh?new Match(W,{duel:true,region:f.region,slots:room.party?Array.from({length:24},(_,i)=>i):[0,1]}):G
  if(!g?.duel||!receiveFrame(g,f,room.seat??1))return
  g.frameAt=performance.now()
  if(fresh){localReady=remoteReady=false;newRound({duel:g})}
  if(Array.isArray(f.events))for(const e of f.events){
    if(!e||!['capture','support','repel','frenzy','follow','contract'].includes(e.type))continue
    if(e.type!=='frenzy'&&(!g.map.set.has(e.i)||e.type==='support'&&!g.map.set.has(e.j)))continue
    if(e.type==='capture'&&(e.foe!==-1&&!g.players[e.foe]||e.oldCap&&e.foe===-1))continue
    onEvent(e)
  }
  if(g.over)result()
  else if(popup==='upgrades'&&g.me.level.join()!==$('content').dataset.levels)upgrades()
}
function remote(...args){
  if(!room||room.host||!G?.duel)return false
  room.send({type:'cmd',args});return true
}
const dailyKey=day=>'sprint_'+day
const dailyBest=day=>read(dailyKey(day),null)
const medalNames=()=>[tx('도전자','Challenger'),tx('동메달','Bronze'),tx('은메달','Silver'),tx('금메달','Gold')]
function dailyIntro(){
  const day=dayKey(),game=dailyMatch(Match,W,day),best=dailyBest(day)
  const place=esc(W.cards[game.me.code].name[pref.lang])
  const info=tx('120초 동안 최대한 많은 점수를 모으세요. 수도를 잃으면 도전이 끝납니다.','Score as much as possible in 120 seconds. Your run ends if your capital falls.')
  modal('dailyIntro',tx('오늘의 속공전','Daily Blitz'),badge(1),
    '<div class="dailyIntro">'+heroArt(game.me.hero)+'<div><small>'+day+' UTC</small><h3>'+place+' · '+MODES[game.region][pref.lang]+'</h3><span>'+game.players.length+tx('진영 · 매일 같은 조건으로 재도전',' factions · Identical starts today')+'</span></div></div>'+
    '<p class="intro">'+info+'</p>'+stats(medals.map((v,i)=>[v,medalNames()[i+1]]))+
    '<p class="instruction">'+tx('점령 20점 · 최대 영토 한 칸당 30점 · 수도 격파 150점 · 최고 콤보 한 단계당 40점 · 임무 완료 50점','20 per capture · 30 per peak tile · 150 per capital · 40 per best combo step · 50 per mission')+'</p>'+
    '<p class="sub">'+tx('오늘의 최고점 ','Best today ')+(best?.best||0)+' · '+tx('도전 ','Runs ')+(best?.runs||0)+'</p>',
    '<button class="gold" id="startDaily">'+tx('특성 선택하기','Choose a perk')+'</button>')
  bind('startDaily',()=>newRound({daily:day}))
}
function draft(){
  const k=decision(G)
  if(k<0)return
  const cards=picks[k].map(([id,ko,en,d,detail],index)=>'<button class="draftCard" data-pick="'+index+'">'+badge(id)+'<span><b>'+esc(tx(ko,en))+'</b><small>'+esc(tx(d,detail))+'</small></span><i>›</i></button>').join('')
  modal('draft',tx('특성 선택','Choose a perk')+'  '+(k+1)+'/3',badge(4),
    '<div class="draftHead">'+tx('하나를 고르면 전투가 시작됩니다','Choose one to continue')+' · '+fmt(Math.ceil(G.remaining))+'</div>'+cards+
    '<p class="instruction">'+tx('시작할 때, 35초, 75초에 한 번씩 선택합니다. 선택 중에는 시간이 멈춥니다.','Choose at the start, 35s and 75s. The clock stops while you choose.')+'</p>',
    '<button id="leaveDraft" class="btn-dark">'+tx('저장 후 나가기','Save & exit')+'</button>')
  $('close').hidden=true
  bind('leaveDraft',()=>{save();lobby()})
  onMany('pick',v=>{
    if(!choose(G,k,+v))return
    hide();acc=0;readyAt=performance.now()+280;effect('level')
    message(picks[k][+v][1+pref.lang]+' · '+picks[k][+v][3+pref.lang],1800)
    hud(true);save()
  })
}
function dailyResult(){
  const g=G,p=g.me,day=g.blitz.day,old=dailyBest(day),best=record(old,g),points=score(p)
  phase='result';paused=true;endAt=0
  const persisted=store(dailyKey(day),best)
  store('dailySave',null)
  const tier=medal(points),title=medalNames()[tier],delta=points-(old?.best||0)
  const banner=old&&delta>0?tx('최고 기록 경신!','New personal best!'):tx('속공전 결과','Blitz results')
  const share='World Battle · '+day+' · '+title+' · '+points+tx('점',' pts')+' · ×'+(p.best||0)+'\n'+location.origin+location.pathname+'?v=front1#daily'
  modal('result',banner,badge(4),'<div class="endScore tier'+tier+'"><b>'+title+'</b><strong>'+points+'</strong><small>'+tx('최고점 ','Best ')+best.best+' · '+(tier===3?tx('최고 등급 달성','Top medal earned'):tx('다음 메달까지 ','Next medal in ')+(medals[tier]-points))+'</small></div>'+
    stats([[p.took,tx('점령','Captures')],[p.maxLands,tx('최대 영토','Peak lands')],[p.best||0,tx('최고 콤보','Best combo')]])+
    '<div class="draftSummary">'+g.blitz.choices.map((n,k)=>'<span>'+badge(picks[k][n][0])+picks[k][n][1+pref.lang]+'</span>').join('')+'</div>'+
    '<p class="instruction">'+(persisted?tx('기록은 이 브라우저에 저장됩니다.','Saved in this browser.'):tx('기록을 저장하지 못했습니다.','Could not save your score.'))+'</p><button class="btn-blue shareRun" id="shareRun">'+tx('기록 공유','Share result')+'</button><textarea id="copyRun" readonly hidden></textarea>',
    '<button class="btn-dark" id="resultHome">'+tx('메인 화면','Home')+'</button><button class="gold" id="retryDaily">'+tx('다시 도전','Retry')+'</button>')
  bind('resultHome',lobby);bind('retryDaily',()=>newRound({daily:day}))
  bind('shareRun',async()=>{
    try{
      if(navigator.share){await navigator.share({text:share});return}
      await navigator.clipboard.writeText(share);$('shareRun').textContent=tx('복사 완료','Copied')
    }catch(e){if(e.name!=='AbortError'&&$('copyRun')){const field=$('copyRun');field.hidden=false;field.value=share;field.select()}}
  })
  effect(tier?'crown':'level')
}
function blitzHud(){
  const b=G.blitz,points=score(G.me),previous=pace?.splits?.[b.splits.length-1]
  const delta=b.splits.at(-1)-previous,step=medal(points)
  const note=Number.isFinite(delta)?' · '+(delta>=0?'+':'')+delta:''
  $('goal').textContent=points+tx('점',' pts')+note
  $('race').firstElementChild.style.width=Math.min(100,points/(medals[step]||medals[2])*100)+'%'
  $('timer').classList.toggle('ahead',delta>0)
}

function colors(hero){
  const best=Number(honors[hero])||0,{rank,next,color}=mastery(best)
  const name=[tx('기본','Recruit'),tx('청동 군기','Bronze banner'),tx('은빛 군기','Silver banner'),tx('황금 군기','Gold banner')][rank]
  return '<div class="honor"><strong style="color:'+(color||'#bcd8ef')+'">'+name+'</strong> · '+tx('최고 콤보 ×','Best combo ×')+best+
    '<small>'+(next?tx(next+'콤보 달성 시 다음 군기 획득','Reach ×'+next+' to unlock the next banner'):tx('최고 등급 달성','All banners earned'))+'</small></div>'
}
function logResult(){
  const p=G.me
  if(!p)return
  honors[p.hero]=Math.max(honors[p.hero]||0,p.best||0)
  store('honors',honors)
  history.unshift({daily:G.blitz?score(p):null,hero:p.hero,code:p.code,win:G.winner===p.id,lands:p.lands,t:G.t,region:G.region,best:p.best||0,duel:!!G.duel})
  history=history.slice(0,40);store('history',history)
}
function duelResult(){
  phase='result';endAt=0;paused=true
  const won=G.winner===G.human
  modal('result',won?tx('승리!','Victory!'):tx('패배','Defeat'),ico(3),
    '<div class="result">'+heroArt(G.ranks[0].hero)+'<h3>'+esc(W.cards[G.ranks[0].code].name[pref.lang])+tx('의 승리!',' wins!')+'</h3></div>'+stats([[fmt(G.t),tx('시간','Time')],[Number(G.me.took),tx('점령','Captures')],[Number(G.me.best)||0,tx('최고 콤보','Best combo')]]),
    '<button id="homeD" class="btn-dark">'+tx('나가기','Leave')+'</button><button id="rematch" class="gold">'+tx('재대결','Rematch')+'</button>')
  if(room?.party)$('rematch').hidden=true
  bind('homeD',lobby)
  bind('rematch',()=>{if(!room)return;localReady=true;room.send({type:'again'});$('rematch').textContent=tx('응답 대기 중','Waiting');if(room.host&&remoteReady)beginDuel()})
  effect(won?'crown':'hit')
}

function notify(text){
  if($('modal').open){
    let el=$('localFeedback')
    if(!el){el=document.createElement('div');el.id='localFeedback';el.className='sub feedback';$('content').prepend(el)}
    el.textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.remove(),2900)
  }else{
    $('notice').textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',2800)
  }
}
function message(text,time=2400){
  $('status').textContent=text;msgUntil=performance.now()+time;$('welcome').hidden=true
}
function hint(text,timeout=4300){$('prompt').textContent=text;tipUntil=performance.now()+timeout}
function save(){
  if(G?.duel)return
  if(!G||G.over||phase!=='battle')return
  const snapshot=G.snapshot()
  if(!store(G.blitz?'dailySave':'save',snapshot)&&!saveError){saveError=true;notify(tx('이 브라우저에서 자동 저장을 사용할 수 없습니다.','Local saves are unavailable.'))}
}
function enableAudio(){
  initSound(()=>pref)
}
function effect(name='tap',i){
  if(!pref.sound||document.hidden)return
  enableAudio()
  const pan=W?.cells[i]&&map?.w?(map.point(W.cells[i]).x/map.w-.5)*1.6:0
  playFx(name,pan)
}
function speak(code,manual=false,cue='intro'){
  if(!pref.sound||!pref.speech||!pref.voiceLevel||document.hidden){
    if(manual)notify(tx('설정에서 음성과 소리를 켜 주세요.','Enable voice and sound in settings.'))
    return
  }
  const priority=['alarm','win','lose','rush','preview'].includes(cue)
  if(!manual&&!priority&&performance.now()-voiceAt<(cue==='power'?1800:10500))return
  if(!manual&&cue==='attack'&&pref.voiceMode==='arena'&&G?.me?.took>1)return
  if(cue==='preview')cue='intro'
  if(cue==='royale'&&pref.voiceMode!=='arena')cue='intro'
  if(!manual&&pref.voiceMode!=='local'){
    voiceAt=performance.now();enableAudio()
    window.speechSynthesis?.cancel()
    voiceCue(cue,W.cards[code]?.hero??0,priority)
    return
  }
  stopVoice()
  const line=W.cards[code]?.voice
  if(!line||!window.speechSynthesis){if(manual)notify(tx('음성을 지원하지 않습니다.','Speech unavailable.'));return}
  const syn=window.speechSynthesis
  const quality=v=>Number(/natural|premium|neural|enhanced/i.test(v.name))
  const voices=syn.getVoices().sort((a,b)=>quality(b)-quality(a)),locale=line[0]
  const pick=lang=>voices.find(v=>v.lang.replace('_','-').toLowerCase()===lang.toLowerCase())||voices.find(v=>v.lang.split(/[-_]/)[0]===lang.split('-')[0])
  const local=tx('ko-KR','en-US')
  const fallback={intro:tx('전진 준비 완료!','Ready to march!'),attack:tx('진격하라!','Forward!'),power:tx('돌파!','Power up!'),capture:tx('도시를 확보했습니다.','City secured!'),alarm:tx('수도가 위험합니다!','Protect the capital!'),rush:tx('최종 격돌입니다!','Final rush!'),win:tx('승리했습니다!','Victory!'),lose:tx('다시 도전합시다.','We will return.')}
  const native=pick(locale),useNative=(manual||cue==='intro'||cue==='attack')&&(native||!voices.length)
  if(manual&&!useNative){notify(tx('해당 언어 음성이 기기에 없습니다.','Voice for this language is not installed.'));return}
  const u=new SpeechSynthesisUtterance(useNative?line[1]:fallback[cue])
  u.lang=useNative?locale:local
  const v=useNative?native:pick(local)
  if(v)u.voice=v
  u.volume=pref.voiceLevel/100;u.rate=1;u.pitch=1
  voiceAt=performance.now();u.onstart=duckVoice
  syn.cancel();syn.speak(u)
}
function syncLobby(){
  const m=MODES[pref.region];document.documentElement.lang=pref.lang?'en':'ko'
  $('arenaPic').innerHTML=ico(m[2]);$('arenaTitle').textContent=m[pref.lang]
  $('arenaMeta').textContent=seats(pref).length+tx('진영',' factions')+' · '+names()[DIFF.indexOf(pref.difficulty)]+' · '+(pref.relic?6:pref.region==='world'?15:7)+tx('분',' min')
  const royal=seats(pref).length>4
  $('modeWorld').textContent=royal?tx('최후의 생존자','Last standing'):tx('영토 정복','Conquest')
  $('purpose').textContent=objective(royal,pref.relic,pref.lang)
  $('modeRelic').innerHTML=badge(5)+tx('보물 쟁탈전 · 6분','Relic rush · 6m')
  $('modeWorld').classList.toggle('picked',!pref.relic)
  $('modeRelic').classList.toggle('picked',pref.relic)
  $('playText').textContent=!booted?tx('전장 준비 중','Loading'):pref.watch?tx('관전 시작','Spectate'):tx('전투 시작','Play')
  const d=dayKey(),last=dailyBest(d),run=read('dailySave')?.state?.blitz
  $('daily').disabled=!booted
  $('daily').innerHTML=badge(1)+'<span><b>'+tx('오늘의 속공전','Daily Blitz')+'</b><small>'+(run?.day===d?tx('이어서 도전','Resume run'):last?tx('최고점 ','Best ')+last.best:tx('매일 바뀌는 출발지','A new start every day'))+'</small></span><strong>120s ›</strong>'
  $('tPlay').disabled=!booted
  $('duel').disabled=!booted
  $('duel').innerHTML=heroArt(1)+tx('친구와 대전','Play online')+'<small>2 ~ 24</small>'
  $('speed').disabled=!!G?.duel
  $('tCodex').lastElementChild.textContent=tx('지휘관 도감','Heroes')
  $('tHistory').lastElementChild.textContent=tx('전투 기록','Records')
  $('tSound').innerHTML=icon(pref.sound?'sound':'muted')
  $('tSound').setAttribute('aria-pressed',String(pref.sound))
  $('tCont').hidden=!resume
  if(resume)$('tCont').innerHTML=icon('play')+tx('이어하기','Resume')+' · '+MODES[resume.region][pref.lang]+' '+fmt(resume.remaining)
  $('motes').hidden=!pref.motion
  const labels={tactical:tx('전술 보기 전환','Toggle tactical map'),overview:tx('미니맵 · 눌러서 이동','Mini-map · Tap to navigate'),board:tx('세계 전장','Battlefield'),tRules:tx('게임 방법','How to play'),tSound:pref.sound?tx('소리 끄기','Mute'):tx('소리 켜기','Unmute'),tSettings:tx('설정','Settings'),close:tx('닫기','Close'),menuB:tx('일시정지','Pause'),zHome:tx('내 수도','My capital'),zIn:tx('확대','Zoom in'),zOut:tx('축소','Zoom out'),zFit:tx('전장 전체 보기','Fit map'),speed:tx('속도 변경','Change speed'),arena:tx('전장과 난이도 설정','Choose map and difficulty')}
  for(const [k,v] of Object.entries(labels))label(k,v)
  if(map){map.lang=pref.lang;map.tactical=!!pref.tactical;$('tactical').setAttribute('aria-pressed',String(map.tactical));map.motion=pref.motion;map.labels=pref.labels}
}
function modal(id,title,im,body,foot='',wide=false){
  popup=id
  const dlg=$('modal');dlg.classList.toggle('wide',wide)
  $('modalTitle').textContent=title;$('modalIcon').innerHTML=im
  if(id==='result'&&G.me){
    const rank=G.ranks.indexOf(G.me)+1
    if(!G.blitz)body='<div class="finishLine">'+(G.me.alive?tx('내 순위 ','Placed ')+'#'+rank+' / '+G.players.length:tx('최대 영토 ','Peak lands ')+G.me.maxLands)+' · '+(!G.me.alive?tx('수도 함락','Capital lost'):G.remaining<=0?tx('시간 종료','Time up'):G.live.length===1?tx('최후의 생존자','Last standing'):G.relic!=null?tx('보물 90초 달성','Relic target reached'):tx('정복 목표 달성','Conquest goal reached'))+'</div>'+body
    body+=colors(G.me.hero)
  }
  $('content').innerHTML=body;$('foot').innerHTML=foot
  $('close').hidden=id==='result'
  if(!dlg.open){rollback=document.activeElement;dlg.showModal()}
  $('content').scrollTop=0
  $('notice').textContent=''
  if(phase==='battle'&&!G.duel)paused=true
}
function hide(clear=true){
  popup='';if($('modal').open)$('modal').close()
  if(clear&&phase==='battle'){paused=false;lastTime=performance.now()}
  if(phase==='lobby'&&rollback?.isConnected)rollback.focus({preventScroll:true})
}
function closePopup(){
  if(popup==='wait'||popup==='duel')disconnect()
  if(popup==='result'||popup==='draft')return
  if(popup==='rules'&&languageReturn==='pause'){languageReturn=null;showSettings(true);return}
  hide()
}
bind('close',closePopup)
$('modal').addEventListener('cancel',e=>{e.preventDefault();closePopup()})
$('modal').addEventListener('click',e=>{if(e.target!==$('modal'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePopup()})
function arena(){
  menuOptions={...pref,slots:[...pref.slots]};$('content').scrollTop=0
  const paint=()=>{
    const opt=menuOptions,scroll=$('content').scrollTop
    const mapCards=['world',...Object.keys(MODES).filter(k=>k!=='world')].map(k=>[k,MODES[k]]).map(([k,v])=>'<button class="map-card '+(opt.region===k?'selected':'')+'" data-map="'+k+'" aria-pressed="'+(opt.region===k)+'">'+ico(v[2])+'<strong>'+v[pref.lang]+'</strong><small>'+(opt.relic?6:k==='world'?15:7)+tx('분',' min')+' · '+makeRegion(W,k).ids.length+tx('칸',' tiles')+'</small>'+(opt.region===k?'<span class="check">'+icon('check')+'</span>':'')+'</button>').join('')
    const seat=Array.from({length:4},(_,i)=>'<button data-seat="'+i+'" style="--c:'+TEAM[i]+'" class="seat '+(!opt.slots.includes(i)?'off':'')+'">'+art('kingdoms',i)+'<span>'+(!opt.slots.includes(i)?tx('없음','Off'):opt.slots[0]===i&&!opt.watch?tx('나','You'):tx('봇','Bot'))+'</span></button>').join('')
    const diff='<div class="seg">'+DIFF.map((v,i)=>'<button data-diff="'+v+'" class="'+(v===opt.difficulty?'on':'')+'">'+names()[i]+'</button>').join('')+'</div>'
    const body='<div class="maps">'+mapCards+'<div class="map-card full">'+ico(2)+'<small>'+tx('전장 7개','7 maps')+'</small></div></div>'+
      '<div class="setting"><strong>'+tx('상대 난이도','Difficulty')+'</strong>'+diff+'</div>'+
      (opt.region==='world'?'<div class="setting"><strong>'+tx('생존전','Royale')+'</strong><div class="seg">'+[0,12,24].map(n=>'<button data-royal="'+n+'" class="'+(opt.royal===n?'on':'')+'">'+(n?n+tx('진영',' teams'):tx('일반','Classic'))+'</button>').join('')+'</div></div>':'')+
      (seats(opt).length>4?'<p class="instruction">'+(opt.relic?tx('누적 90초 보유 승리 · 봇 ','Hold for 90s · Bots '):tx('최후의 한 진영이 되세요. 제한 시간에는 영토가 가장 넓은 진영이 승리합니다. 봇 ','Last faction standing or land leader at timeout. Bots · '))+(opt.royal-Number(!opt.watch))+'</p>':
      '<div class="setting"><div><strong>'+tx('참가 진영','Factions')+'</strong><small>'+tx('눌러서 나, 봇, 빈자리로 변경','Tap to change player or bot seats')+'</small></div><div class="seats">'+seat+'</div></div>')+
      '<div class="setting"><strong>'+tx('플레이 방식','Mode')+'</strong><div class="seg"><button data-watch="0" class="'+(!opt.watch?'on':'')+'">'+tx('직접 플레이','Play')+'</button><button data-watch="1" class="'+(opt.watch?'on':'')+'">'+tx('관전','Spectate')+'</button></div></div>'
    modal('arena',tx('전장 선택','Choose your battlefield'),ico(2),body,'<button class="gold" id="acceptArena">'+tx('선택 완료','Confirm')+'</button>',true)
    if(scroll)$('content').scrollTop=scroll
    onMany('map',k=>{opt.region=k;paint()});onMany('diff',k=>{opt.difficulty=k;paint()});onMany('watch',v=>{opt.watch=v==='1';paint()})
    onMany('royal',v=>{opt.royal=+v;paint()})
    onMany('seat',v=>{
      const i=+v,idx=opt.slots.indexOf(i)
      if(idx<0)opt.slots.push(i)
      else if(idx===0&&!opt.watch)opt.slots.push(opt.slots.shift())
      else if(opt.slots.length>2)opt.slots.splice(idx,1)
      else if(!opt.watch){opt.slots.splice(idx,1);opt.slots.unshift(i)}
      else{notify(tx('최소 두 진영이 필요합니다.','At least two factions are needed.'));return}
      paint()
    })
    bind('acceptArena',()=>{Object.assign(pref,opt);savePref();syncLobby();hide()})
  };paint()
}
function rules(pausing=false){
  languageReturn=pausing?'pause':null
  const rows=[
    [ico(9),tx('어디에서 시작할까요?','A new origin every time'),tx('전장에 속한 육지의 면적에 비례해 출신국이 정해집니다. 세계전에는 다섯 슈퍼 국가를 뽑는 0.5% 특별 추첨도 있습니다. 깃발이 꽂힌 성이 수도입니다.','Your nation is drawn by land area in the region. World battles include a 0.5% rare draw for five special origins. The flag marks your capital.')],
    [ico(14),tx('왕관과 추천 공격','Crown and attack'),tx('금색 왕관이 내 수도입니다. 왕관 버튼으로 복귀하고 적이 접근할 때 누르면 2초간 방어력이 80% 오릅니다. 재사용은 14초 후입니다. 초록색 추천 공격은 왼쪽 내 병력과 오른쪽 수비 병력을 확인한 뒤 한 번 눌러 출정하세요. 단축키는 공격 Q, 방어 D입니다.','Tap the crown to return home. When enemies approach, tap it for +80% defense for 2s, with a 14s cooldown. The green button shows your attackers on the left and defenders on the right. Tap to march. Q attacks and D defends.')],
    [badge(3),tx('목적지만 누르세요','Tap a destination'),tx('아군 도시는 집결, 다른 도시는 진격입니다. 먼 곳도 여러 칸을 따라 이동하며 불리하면 지원을 기다립니다. 같은 목표를 다시 누르거나 ×로 해제합니다. 화면을 밀어 지도를 옮기세요. 한 부대는 아군 땅을 길게 누른 뒤 끌어 이동하세요.','Tap friendly land to rally. Tap other land to advance via intermediate towns, waiting for support when outmatched. Tap again or use × to cancel. Swipe to pan. Hold a friendly tile then drag to move one squad.')],
    [badge(5),tx('보물 쟁탈전','Relic rush'),tx('싱글 전장에서 보물은 45초마다 이동합니다. 이 모드에서 수도 방어력은 60% 더 높습니다. 35골드로 원정대 20명을 보물 도시로 보낼 수 있습니다. 누적 90초 보유하면 승리합니다. 6분이 지나면 살아 있는 진영 중 보유 시간이 가장 긴 쪽이 이깁니다.','In solo Relic rush the relic moves every 45s. Capitals gain 60% defense. Spend 35 gold to send 20 recruits directly to the relic. Hold for 90s total or lead the survivors at 6 minutes.')],
    [badge(4),tx('전술 상점','Tactics'),tx('임무 보상은 자동 지급됩니다. 전술은 대기시간 후 다시 쓸 수 있고 명성에는 계속 투자할 수 있습니다.','Mission rewards are automatic. Reuse tactics after cooldowns and reinvest in renown.')],
    [ico(0),tx('연속 점령과 돌파','Combo rush'),tx('직접 출정해 4.2초 안에 다른 칸을 점령하면 콤보가 이어집니다. 3·5·8콤보부터 제한 시간이 3.25초, 2.45초, 1.65초로 줄어듭니다. 2콤보부터 새 영토에 최대 3명이 합류합니다. 3·5·8콤보에서 골드 6·12·20개를 얻고 6초간 직접 출정하는 부대가 50% 빨라집니다. 자동 출정과 같은 칸 재점령은 콤보에 포함되지 않습니다.','Capture different tiles manually within 4.2 seconds to chain. At 3, 5 and 8 the window shrinks to 3.25, 2.45 and 1.65 seconds. Earn up to 3 extra troops per capture. At 3, 5 and 8, collect 6, 12 and 20 gold and launch 50% faster for 6 seconds. Auto moves and repeated tiles do not count.')],
    [ico(14),tx('올인할지, 절반을 남길지','Decide how many to send'),tx('추천 공격은 수도에 8명, 그 외에는 2~3명을 남깁니다. 직접 드래그하면 1명만 남길 수 있습니다. 집결할 도시를 누르면 수도에는 8명을 남기고 지원합니다. 자동 개척은 중립 땅만 노립니다.','Quick attacks reserve eight at home and two or three elsewhere. Drag to send all but one. Tap a friendly city to rally. Auto only claims neutral ground.')],
    [art('legends',8),tx('어떤 도시부터 차지할까요?','Choose the next town'),tx('병력 10명 이상인 궁수탑과 수도는 2칸 이내 적을 지원 사격합니다. 요새는 방어력 23%가 추가되고 금광은 골드를 생산합니다. 전장 안에서 한 대륙을 모두 점령하면 그곳의 병력 생산이 두 배가 됩니다.','Towers and capitals with 10 troops support fights up to two tiles away. Forts add 23% defense and mines earn gold. A full continent doubles its recruitment.')],
    [ico(5),tx('수도를 지키세요','Protect your capital'),tx('첫 60초는 수도 보호 시간입니다. 이후에는 수도를 잃으면 모든 땅을 빼앗깁니다. 일반전에서 60%를 점령하거나 최후까지 남으면 승리합니다. 마지막 20% 시간에는 생산과 이동이 빨라지며, 시간이 끝나면 영토가 가장 넓은 진영이 이깁니다.','Capitals are protected for 60 seconds. Losing one transfers your lands. Control 60% in classic mode, be the last faction, or lead when time runs out. The last fifth of each match speeds up growth and marches.')],
    [ico(3),tx('승자의 특전','Champion’s choice'),tx('승리하면 다음 판의 출발지를 고르거나 생산 두 배를 선택할 수 있습니다. 관전 중 다음 판에 참가할 수도 있습니다. 우승 특전은 봇 전용입니다. 친구 대전은 두 분이 재대결을 선택하면 이어집니다.','Win a round to choose your next spawn or double recruitment. Queue from spectator mode to join the next round. Perks apply to solo play. Both friends can vote to rematch in a duel.')]
  ]
  modal('rules',tx('게임 방법','How to play'),ico(1),'<div class="guide">'+rows.map(([pic,h,p])=>'<article>'+pic+'<div><h3>'+h+'</h3><p>'+p+'</p></div></article>').join('')+'</div>','<button class="gold" id="gotIt">'+tx('알겠습니다','Got it')+'</button>')
  bind('gotIt',closePopup)
}
function soundToggle(){
  pref.sound=!pref.sound
  if(!pref.sound){stopVoice();window.speechSynthesis?.cancel()}
  mix()
  savePref();syncLobby();if(pref.sound)effect()
}
function showSettings(battle=false){
  const setting=(key,title)=>'<div class="setting"><strong>'+title+'</strong><button class="pill '+(pref[key]?'on':'')+'" aria-pressed="'+pref[key]+'" data-opt="'+key+'">'+(pref[key]?tx('켜짐','On'):tx('꺼짐','Off'))+'</button></div>'
  const row=(s,k,items,values,selected)=>'<div class="setting"><strong>'+s+'</strong><div class="seg">'+items.map((v,i)=>'<button data-'+k+'="'+values[i]+'" class="'+(selected===values[i]?'on':'')+'">'+v+'</button>').join('')+'</div></div>'
  const slider=(k,label)=>'<label class="volume"><span>'+label+'</span><input type="range" min="0" max="100" data-vol="'+k+'" value="'+pref[k]+'"><output>'+pref[k]+'</output></label>'
  let html=row(tx('언어','Language'),'lang',['한국어','English'],[0,1],pref.lang)+(G?.duel?'<p class="sub">'+tx('친구 대전 · '+(room?.path==='direct'?'직접 연결':'중계 연결')+' · 1배속','Live duel · '+room?.path+' · 1×')+'</p>':row(tx('게임 속도','Speed'),'speed',['1×','2×','4×'],[1,2,4],pref.speed))
    +setting('sound',tx('전체 소리','Master sound'))
    +slider('fxLevel',tx('효과음','Effects'))+slider('voiceLevel',tx('음성','Voice'))+setting('speech',tx('지휘관 음성','Commander voices'))+row(tx('전투 대사','Battle voice'),'cast',[tx('해설','Arena'),tx('지휘관','Cast'),tx('국가별','Local')],['arena','cast','local'],pref.voiceMode)
    +setting('motion',tx('화면 효과','Motion effects'))+setting('labels',tx('도시 이름','City names'))+(navigator.vibrate?setting('haptic',tx('타격 진동','Haptics')):'')
    +'<div class="setting"><strong>'+tx('도움말','Help')+'</strong><button class="pill" id="settingsHelp">'+tx('게임 방법','How to play')+'</button></div>'
    +'<p class="instruction">'+tx('해설과 지휘관은 영어 녹음입니다. 국가별 대사와 도감은 기기에 설치된 음성을 사용합니다.','Recorded voices are in English. Local and collection lines use device voices.')+'</p>'
  if(!battle)html+='<p class="minor">World Battle · <a href="https://github.com/mkmdivy/Worldbattle" target="_blank" rel="noopener">GitHub</a> · <a href="https://github.com/mkmdivy/Worldbattle/blob/main/CREDITS.md" target="_blank" rel="noopener">Kenney CC0 · Jeffrey M. Smith / Giselle</a> · Natural Earth · <a href="art/OFL-Jua.txt" target="_blank">Jua</a> / <a href="art/OFL-Lilita.txt" target="_blank">Lilita One</a></p>'
  modal(battle?'pause':'settings',battle?(G.duel?tx('대전 설정','Duel settings'):tx('일시정지','Paused')):tx('설정','Settings'),battle?ico(14):ico(6),html,(battle?'<button id="leave" class="btn-dark">'+(G.duel?tx('대전 종료','Leave duel'):tx('저장 후 나가기','Save & exit'))+'</button>':'')+'<button class="gold" id="resume">'+(battle?tx('계속하기','Resume'):tx('확인','Done'))+'</button>')
  document.querySelectorAll('[data-vol]').forEach(el=>{
    el.oninput=()=>{pref[el.dataset.vol]=Number(el.value);el.nextElementSibling.textContent=el.value;mix();savePref()}
    el.onchange=()=>{if(el.dataset.vol==='voiceLevel')previewVoice();if(el.dataset.vol==='fxLevel')effect('hit')}
  })
  const update=()=>{savePref();syncLobby();if(battle)hud(true);showSettings(battle)}
  onMany('lang',v=>{pref.lang=+v;update()});onMany('speed',v=>{pref.speed=+v;update()})
  function previewVoice(){voiceAt=-1e9;speak(G?.me?.code||'KR',false,'preview')}
  onMany('cast',v=>{stopVoice();window.speechSynthesis?.cancel();pref.voiceMode=v;update();if(pref.sound&&pref.speech)previewVoice()})
  onMany('opt',v=>{if(v==='sound')soundToggle();else pref[v]=!pref[v];if(!pref.speech){stopVoice();window.speechSynthesis?.cancel()}mix();update()})
  bind('settingsHelp',()=>rules(battle));bind('resume',()=>hide())
  if(battle)bind('leave',()=>{save();lobby()})
}
function heroDetails(idx,code){
  const h=realms[idx],c=W.cards[code||h[0]],v=c.voice
  const perk=trait[h[5]][pref.lang+(c.rare?2:0)]
  return '<div class="commander">'+heroArt(idx)+'<div><h3>'+esc(c.name[pref.lang])+' <small>'+esc(h[1+pref.lang])+'</small></h3><p>'+(c.rare?'★ ':'')+perk+'</p>'+(v?'<button class="quote" data-voice="'+c.code+'">'+icon('sound')+'<span dir="auto">'+esc(v[1])+'</span></button>':'')+'</div></div>'
}
function voices(){onMany('voice',code=>speak(code,true))}
function previewTroop(now){
  const cv=$('parade')
  if(!cv)return
  const step=pref.motion?Math.floor(now/39):3
  if(cv.step===step&&cv.hero===heroIndex)return
  cv.step=step;cv.hero=heroIndex
  const c=cv.getContext('2d')
  c.clearRect(0,0,240,120)
  for(const [x,y,size,delay] of [[48,58,77,5],[188,58,77,8],[118,61,110,0]]){
    c.fillStyle='#07132788';c.beginPath();c.ellipse(x,y+size*.39,size*.38,size*.075,0,0,Math.PI*2);c.fill()
    if(!delay)standard(c,x,y,size,honors[heroIndex],false,step)
    soldier(c,heroIndex,step+delay,x,y,size)
  }
}
function codex(){
  let body='<div id="heroPreview">'+heroDetails(heroIndex)+'</div><div class="honorRow"><canvas id="parade" aria-hidden="true" width="240" height="120"></canvas><div id="honorStats">'+colors(heroIndex)+'</div></div><div class="codex-top"><div class="seg"><button data-filter="all" class="'+(!rareOnly?'on':'')+'">'+tx('전체','All')+'</button><button data-filter="rare" class="'+(rareOnly?'on':'')+'">'+tx('슈퍼 국가','Rare nations')+'</button></div><span class="sub">'+tx('발견 ','Found ')+unlocked.size+' / '+realms.length+'</span></div><div class="heroes">'
  realms.forEach((h,i)=>{
    const card=W.cards[h[0]]
    if(rareOnly&&!card.rare)return
    body+='<button class="hero-card '+(i===heroIndex?'selected ':'')+(card.rare?'rare':'')+'" data-hero="'+i+'">'+heroArt(i)+'<b>'+esc(card.name[pref.lang])+'</b>'+(card.rare?'<span class="star">★</span>':'')+(unlocked.has(i)?'<span class="check">'+icon('check')+'</span>':'')+'</button>'
  })
  body+='</div><p class="instruction">'+tx('첫 출전으로 지휘관을 발견합니다. 도감에는 복장의 모티브가 된 대표 국가가 표시되며, 일부 국가는 같은 병종을 공유합니다. 슈퍼 국가는 세계전 특별 추첨에서 각각 0.1% 확률로 등장합니다.','Start with a commander to discover them. Each entry shows one representative nation. Several origins share a character. Each rare origin has a 0.1% bonus chance in World mode.')+'</p>'
  modal('codex',tx('지휘관 도감','Commander collection'),ico(1),body,'',true);voices()
  onMany('hero',(v,el)=>{heroIndex=+v;$('heroPreview').innerHTML=heroDetails(heroIndex);$('honorStats').innerHTML=colors(heroIndex);document.querySelectorAll('.hero-card').forEach(e=>e.classList.toggle('selected',el===e));voices();$('content').scrollTo({top:0,behavior:pref.motion?'smooth':'instant'})})
  onMany('filter',k=>{rareOnly=k==='rare';heroIndex=rareOnly?24:0;codex()})
}
const stats=items=>'<div class="stats">'+items.map(([v,k])=>'<div><strong>'+esc(v)+'</strong><small>'+k+'</small></div>').join('')+'</div>'
function records(){
  const list=history.slice(0,40),matches=list.filter(e=>e.daily==null),wins=matches.filter(e=>e.win).length
  const html=stats([[list.length,tx('최근 전투','Battles')],[wins,tx('승리','Wins')],[matches.length?Math.round(wins/matches.length*100)+'%':'0%',tx('일반전 승률','Match win rate')]])+
    (list.length?'<div class="history-list">'+list.map(e=>'<div>'+heroArt(e.hero)+'<div><b>'+(e.daily!=null?tx('속공전 ','Blitz ')+e.daily+' · ':e.duel?tx('친구전 · ','Online · '):'')+esc(W.cards[e.code]?.name[pref.lang]||e.code)+'</b><small>'+MODES[e.region][pref.lang]+' · '+fmt(e.t)+' · '+e.lands+tx('칸',' tiles')+(e.best?' · ×'+Number(e.best):'')+'</small></div><strong>'+(e.daily!=null?medalNames()[medal(e.daily)]:e.win?tx('승리','Victory'):tx('패배','Defeat'))+'</strong></div>').join('')+'</div>':'<div class="empty">'+ico(3)+tx('아직 완료한 전투가 없습니다.','No finished battles yet.')+'</div>')
  modal('records',tx('전투 기록','Battle records'),ico(3),html+'<p class="minor">'+tx('이 기기에서 끝낸 최근 40경기를 기록합니다.','Shows the last 40 rounds completed on this device.')+'</p>')
}
function canBuy(p,v){
  return p.alive&&p.coins>=priceOf(p,v)&&!(p.cool?.[v.id]>G.t)&&(v.id!=='supply'||supplyTargets(G,p.id).length>0)
}
function powerFeedback(key){
  const v=powers.find(item=>item.id===key)
  if(!v)return
  effect('level')
  if(key==='crown'&&popup==='upgrades'){upgrades(tx('명성 강화 · 생산, 공격, 방어 +3%p','Renown · +3 points to all stats'));hud(true);save();return}
  if(popup==='upgrades')hide()
  message(v[pref.lang?'en':'ko']+' · '+v.desc[pref.lang],2400)
  hud(true);save()
}
function buyPower(key){
  if(remote('power',key))return
  const plan=key==='supply'?supplyPlan(G,G.me,supplyTargets(G,G.human)):[]
  if(spend(G,G.human,key)){
    powerFeedback(key)
    if(plan.length){
      for(const {i,n} of plan)map.fx({i,type:'recruit',count:n})
      message(tx('보급 완료 · 병력 +','Resupplied · +')+plan.reduce((sum,t)=>sum+t.n,0),1800)
    }
  }
  else refreshStore()
}
const forge=i=>'<i aria-hidden="true" class="forge" style="--fx:'+i%3+';--fy:'+Math.floor(i/3)+'"></i>'
const researchNames=()=>[tx('병력 생산','Recruitment'),tx('돌격 훈련','Assault'),tx('방어 진형','Fortification')]
function upgradeNotice(k){
  effect('level')
  const note=researchNames()[k]+tx(' 강화 완료',' upgraded')
  if($('receipt'))$('receipt').textContent=note
  else message(note)
}
function refreshStore(){
  const p=G.me
  if(!p?.alive){hide();return}
  const {base,next}=preview(G,p)
  const plan=supplyPlan(G,p,supplyTargets(G,p.id))
  const total=plan.reduce((sum,t)=>sum+t.n,0)
  const choices=new Map()
  const balance=Math.floor(p.coins),income=G.income(p)+(G.relic!=null&&G.own[G.relic]===p.id?.8:0)
  $('wallet').textContent=balance+' G  ·  +'+income.toFixed(1)+tx(' G/초',' G/s')
  const prices=(b,price,lock='')=>{
    b.disabled=!!lock||price>balance
    b.querySelector('strong').textContent=lock||(price>balance?tx((price-balance)+' G 부족','Need '+(price-balance)+' G'):price+' G')
    b.classList.remove('best')
  }
  const stat=[tx('현재 생산력 /분','Current recruits/min'),tx('10명 출정 시 공격력','Attack of 10 troops'),tx('현재 수도 방어력','Capital defense')]
  for(let k=0;k<3;k++){
    const b=$('tech'+k),max=p.level[k]>=4
    b.querySelector('small').textContent=stat[k]
    b.querySelector('output').textContent=base[k].toFixed(1)+(max?'':' → '+next[k].toFixed(1))
    prices(b,cost(p,k),max?'MAX':'')
    choices.set(k,b)
  }
  for(const v of powers){
    const b=$('buy_'+v.id),cd=Math.ceil((p.cool?.[v.id]||0)-G.t),left=Math.ceil((p.buffs?.[v.id]||0)-G.t)
    const lock=left>0?tx('적용 중 ','Active ')+left+'s':cd>0?tx('대기 ','Wait ')+cd+'s':v.id==='supply'&&!total?tx('병력 가득 참','Full'):''
    prices(b,priceOf(p,v),lock)
    if(v.id==='supply'){
      b.querySelector('small').textContent=plan.map(({i,n})=>W.cells[i].name[pref.lang]+' +'+n).join(' · ')||tx('충원 가능한 도시가 없습니다','No room for troops')
      b.querySelector('b').textContent=v[pref.lang?'en':'ko']+' +'+total
    }
    if(v.id==='crown')b.querySelector('b').textContent=v[pref.lang?'en':'ko']+' Lv.'+(p.renown||0)
    choices.set(v.id,b)
  }
  const key=suggest(G,p,base[0]).find(k=>!choices.get(k).disabled),best=choices.get(key)
  if(best)best.classList.add('best')
  const reason=G.danger()?tx('수도에 적 '+G.danger()+'명 접근','Capital threatened'):p.chain?tx('연속 점령 중','Combo active'):tx('영토 '+p.lands+'칸','Lands '+p.lands)
  const name=typeof key==='number'?researchNames()[key]:powers.find(v=>v.id===key)?.[pref.lang?'en':'ko']
  $('tipBuy').textContent=best?reason+'  ·  '+tx('추천 ','Try ')+name:tx('골드를 모으는 중','Saving gold')
}
function campaignHUD(live){
  const p=G.me,relic=G.relic!=null,ordered=live&&p.objective!=null
  $('mission').hidden=true
  $('routeBar').hidden=!ordered
  $('treasure').hidden=!relic
  $('expedition').hidden=!relic||!live
  if(relic&&live){
    const sec=Math.ceil((p.expeditionAt||0)-G.t)
    $('expedition').disabled=sec>0||p.coins<35
    set('expedition',badge(1)+tx('원정대 20명','Expedition ×20')+' · '+(sec>0?sec+tx('초','s'):'35 G'))
  }
  $('match').classList.toggle('hasRelic',relic)
  if(relic){
    const i=G.relic,owner=G.players[G.own[i]]
    const name=owner?owner===p?tx('보유 중','Held'):W.cards[owner.code].name[pref.lang]:tx('중립','Neutral')
    set('treasure',badge(5)+'<span><b>'+esc(W.cells[i].name[pref.lang])+'</b><small>'+esc(name)+' · '+Math.ceil(G.shift-G.t)+tx('초 후 이동','s to move')+'</small></span>')
  }
  if(!live)return
  const buffs=powers.filter(v=>p.buffs?.[v.id]>G.t).map(v=>badge(v.art)+Math.ceil(p.buffs[v.id]-G.t)+'s').join(' ')
  $('up').title=buffs?tx('강화 적용 중','Buff active'):tx('전술 상점','Tactics')
  if(!ordered)return
  const i=p.objective,path=p.waypoints||[],base=path[0],next=path[1]
  const flying=G.marches.some(m=>m.p===p.id&&m.expedition===i)
  const dest=p.rally||flying?i:next
  const waves=G.marches.filter(m=>m.p===p.id&&m.path.at(-1)===dest)
  const n=waves.reduce((sum,m)=>sum+m.n,0)
  const support=G.marches.filter(m=>m.p===p.id&&m.path.at(-1)===base)
  const moving=n?waves:support
  const desc=flying?tx('원정대','Expedition'):p.rally?tx('계속 집결','Rallying'):G.shield(next)?tx('수도 보호','Shield'):n?tx('진격','March'):support.length?tx('지원','Support'):tx('병력 충원','Regroup')
  const note=moving.length?' +'+moving.reduce((sum,m)=>sum+m.n,0)+' · '+Math.min(...moving.map(m=>eta(G,m))).toFixed(1)+tx('초','s'):
    G.shield(next)?' '+Math.ceil(GRACE-G.t)+tx('초','s'):base!=null?' · '+G.arm[base]+(next!=null?' vs '+G.arm[next]:''):''
  set('routeFocus',badge(p.rally?3:7)+'<span><b>'+esc(W.cells[i].name[pref.lang])+(p.rally||flying?'':' · '+Math.max(0,path.length-1)+tx('칸',' tiles'))+'</b><small>'+desc+note+'</small></span>')
}
function focusCity(i){
  if(!G.map.set.has(i))return
  const t=W.cells[i];map.fitted=false
  map.look(t.x,t.y,Math.min(map.maxS,Math.max(map.fitS*1.25,Math.min(6,map.w/75))))
}
function upgrades(receipt=''){
  const p=G.me;if(!p?.alive)return
  const keep=popup==='upgrades'?$('content').scrollTop:0
  const items=researchNames().map((name,k)=>'<button class="gear tech" id="tech'+k+'" data-buy="'+k+'">'+forge(k)+'<span><b>'+name+' · Lv.'+p.level[k]+'</b><small></small><output></output></span><strong></strong></button>').join('')
  const card=v=>'<button class="gear" data-power="'+v.id+'" id="buy_'+v.id+'">'+forge(v.art+3)+'<span><b>'+v[pref.lang?'en':'ko']+'</b><small>'+v.desc[pref.lang]+'</small></span><strong></strong></button>'
  const job=contract(G,p)
  const mission='<div class="job">'+job.label[pref.lang]+' '+job.value+' / '+job.goal+' · +'+job.reward+' G</div>'
  const body='<div class="funds"><div id="wallet"></div><div id="tipBuy"></div></div><div id="receipt" role="status"></div>'+mission+
    '<h3 class="shelfTitle">'+tx('이번 판 끝까지','Lasts all match')+'</h3><div class="gearList">'+items+card(powers.find(v=>v.id==='crown'))+'</div>'+
    '<h3 class="shelfTitle">'+tx('즉시 발동','Instant tactics')+'</h3><div class="gearList">'+powers.filter(v=>v.id!=='crown').map(card).join('')+'</div>'
  modal('upgrades',tx('전술 상점','Tactics'),forge(8),body,'<button class="gold" id="applyUp">'+(G.duel?tx('전투 진행 중 · 복귀','Live · Return'):tx('전투 재개','Resume'))+'</button>',true)
  $('receipt').textContent=typeof receipt==='string'?receipt:''
  $('content').dataset.levels=p.level.join()
  onMany('power',buyPower);refreshStore()
  onMany('buy',v=>{
    if(remote('buy',+v))return
    if(G.upgrade(p.id,+v)){
      save();hud(true);upgrades();upgradeNotice(+v)
    }
  })
  $('content').scrollTop=keep
  bind('applyUp',()=>hide())
}
function rankModal(){
  if(G.blitz){
    const p=G.me,b=G.blitz
    modal('rank',tx('속공전 점수','Blitz score'),badge(4),stats([[score(p),tx('현재 점수','Score')],[pace?.best||0,tx('오늘의 최고','Best today')],[medalNames()[medal(score(p))],tx('메달','Medal')]])+
      '<div class="draftSummary">'+b.choices.map((v,k)=>'<span>'+badge(picks[k][v][0])+picks[k][v][1+pref.lang]+'</span>').join('')+'</div>'+
      '<p class="instruction">'+tx('점령 20점 · 최대 영토 한 칸당 30점 · 수도 격파 150점 · 최고 콤보 한 단계당 40점 · 임무 완료 50점','20 per capture · 30 per peak tile · 150 per capital · 40 per best combo step · 50 per mission')+'</p>'+
      '<p class="sub">'+tx('점수 옆의 차이는 5초마다 내 최고 기록과 비교한 값입니다.','The difference beside your score compares against your best run every five seconds.')+'</p>')
    return
  }
  const html=G.ranks.map((p,i)=>'<div class="rank-line '+(p.id===G.human?'mine':'')+'"><b>'+(i+1)+'</b>'+heroArt(p.hero)+'<div><b>'+esc(W.cards[p.code].name[pref.lang])+' '+(p.id===G.human?tx('(나)','(You)'):p.bot?'BOT':G.duel?'LIVE':'')+'</b><small>'+(p.alive?tx('병력 ','Troops ')+p.total+' · '+tx('격파 ','Defeated ')+p.kills:tx('탈락','Eliminated'))+'</small></div><strong>'+(G.relic!=null?Math.floor(p.points)+tx('초','s'):p.lands+tx('칸',' tiles'))+'</strong></div>').join('')
  modal('rank',tx('전장 순위','Battle rankings'),ico(3),html+'<p class="instruction">'+(G.relic!=null?tx('보물을 누적 90초 보유하거나 종료 시 보유 시간 1위로 생존하세요.','Hold for a total of 90s or survive with the most time.'):G.royale?tx('마지막까지 생존하거나 시간 종료 시 영토 1위를 달성하세요.','Survive or lead on land at timeout.'):tx('전체 영토의 60%인 '+G.map.goal+'칸을 차지하면 즉시 승리합니다.','Take '+G.map.goal+' tiles (60% of the map) for immediate victory.'))+'</p>')
}
function personal(){
  const p=G.me;if(!p)return
  const body=heroDetails(p.hero,p.code)+colors(p.hero)+stats([[p.total,tx('병력','Troops')],[p.lands,tx('영토','Lands')],[p.took,tx('점령','Captures')]])+'<p class="sub">'+tx('금광 '+p.mines+' · 궁수탑 '+p.towers+' · 요새 '+p.forts,'Mines '+p.mines+' · Towers '+p.towers+' · Forts '+p.forts)+'</p><p class="intro">'+tx('수도','Capital')+' · '+esc(W.cells[p.capital].name[pref.lang])+(p.boost?tx(' · 생산 두 배',' · Double recruits'):'')+'</p>'
  modal('personal',tx('내 왕국','My kingdom'),ico(5),body,'<button class="gold" id="capitalBtn">'+tx('수도로 이동','Find capital')+'</button>');voices()
  bind('capitalBtn',()=>{hide();map.home()})
}
function lobby(){
  disconnect()
  hide(false);phase='lobby';paused=true;G=null;map.g=null;map.placing=false;placing=null;endAt=0
  $('lobby').hidden=false;$('match').hidden=true;resume=Match.restore(W,read('save'));syncLobby()
}
function newRound({daily=null,duel=null,saved=null,spawn=null,bonus=null,watch=pref.watch}={}){
  hide(false);phase='battle';paused=false;placing=null;map.placing=false;acc=0;endAt=0;queueBonus=null
  G=daily?dailyMatch(Match,W,daily):duel||saved||new Match(W,{region:pref.region,diff:pref.difficulty,relic:pref.relic,slots:seats(pref),watch,spawn,bonus})
  priorPlace=placeUntil=placeDelta=0
  pace=G.blitz?dailyBest(G.blitz.day):null
  $('match').classList.toggle('blitz',!!G.blitz)
  $('timer').classList.remove('ahead')
  if(saved&&!G.blitz){
    Object.assign(pref,{region:G.region,relic:G.relic!=null,difficulty:G.diff,royal:G.royale?G.players.length:0,slots:G.royale?[0,1,2,3]:G.players.map(p=>p.slot),watch:G.human===-1})
    savePref()
  }
  G.emit=onEvent;G.selected=-1;$('match').classList.remove('rushing');delete $('combo').dataset.key
  $('lobby').hidden=true;$('match').hidden=false;$('welcome').hidden=true
  $('status').textContent='';$('prompt').textContent='';$('combo').hidden=true;$('notice').textContent=''
  alarmAt=-Infinity;lastThreat=0;map.set(G,true,!saved);map.honor=honors[G.me?.hero]||0;syncLobby()
  if(G.me?.alive){
    const p=G.me,c=W.cards[p.code];unlocked.add(p.hero);store('unlocked',[...unlocked])
    if(!saved){voiceAt=-1e9;speak(c.code,false,G.royale?'royale':'intro')}
  }
  readyAt=performance.now()+(saved?0:800);lastTime=performance.now();hud(true);save()
  if(G.blitz){
    map.home(true);map.draw(performance.now())
    if(decision(G)>=0)draft()
  }
}
function play(){
  effect()
  if(resume){
    modal('replace',tx('새 전투 시작','New battle'),ico(0),'<p class="intro">'+tx('새 전투를 시작하면 저장된 전투가 사라집니다.','Starting a new battle replaces the saved round.')+'</p>','<button class="btn-dark" id="keepSave">'+tx('이어하기','Resume')+'</button><button class="gold" id="newSave">'+tx('새 전투','New game')+'</button>')
    bind('keepSave',()=>newRound({saved:resume}));bind('newSave',()=>newRound());return
  }
  newRound()
}
let buzzAt=-1000
function showMilestone(chain){
  const el=$('milestone')
  el.textContent='×'+chain+'  '+tx('돌파!','RUSH!')
  if(!pref.motion||!el.animate)return
  el.getAnimations().forEach(a=>a.cancel())
  el.animate([{opacity:0,scale:.5},{opacity:1,scale:1.16,offset:.14},{opacity:1,scale:1,offset:.55},{opacity:0,translate:'0 -35px'}],{duration:860,easing:'ease-out'})
}
function feedback(e){
  if(e.auto||!pref.motion||popup||document.hidden)return
  const now=performance.now(),heavy=e.oldCap||e.gold>0
  if(pref.haptic&&navigator.vibrate&&now-buzzAt>160){
    buzzAt=now
    try{navigator.vibrate(heavy?[16,28,30]:e.type==='repel'?8:15)}catch{}
  }
}
function streak(now){
  const p=G.me,el=$('combo')
  if(!p?.alive||phase!=='battle'){el.hidden=true;return}
  const chain=Number.isInteger(p.chain)?p.chain:0
  const duration=chainWindow(chain)
  const left=chain?Math.max(0,duration-(G.t-p.last)):0
  const rush=Math.max(0,(p.rushUntil||0)-G.t)
  if(!left&&!rush){if(el.hidden)return;el.hidden=true;$('match').classList.remove('rushing');return}
  el.hidden=false
  const key=[p.last,chain,!!rush,pref.lang].join(':')
  if(key!==el.dataset.key){
    el.dataset.key=key
    el.classList.toggle('hot',rush>0)
    $('chainNo').textContent=chain?'×'+chain:'1.5×'
    $('chainTitle').textContent=rush?tx('돌파!','RUSH!'):chain===1?tx('연속 점령 도전','CHAIN START'):'COMBO'
    const next=[3,5,8].find(n=>n>chain)
    $('chainPerk').textContent=rush?tx('출정 속도 +50%','March +50%'):next?tx((next-chain)+'칸 더 점령 시 돌파',next-chain+' more for rush'):tx('최고 기록 도전','Keep going!')
    if(pref.motion&&chain&&el.animate)el.animate([{scale:1.13,rotate:'-3deg'},{scale:.97,offset:.6},{scale:1}],{duration:290,easing:'ease-out'})
  }
  const timeText=(Math.ceil((left||rush)*10)/10).toFixed(1)+'s'
  if($('chainTime').textContent!==timeText)$('chainTime').textContent=timeText
  if(rush&&left)$('chainPerk').textContent=tx('속도 +50% · ','Speed +50% · ')+Math.ceil(rush)+'s'
  $('chainFill').style.transform='scaleX('+(left?left/duration:rush/RUSH)+')'
  $('rushFill').style.transform='scaleX('+rush/RUSH+')'
  $('match').classList.toggle('rushing',rush>0)
}
function onEvent(e){
  if(room?.host&&G.duel&&['capture','repel','support','frenzy','follow','contract'].includes(e.type))events.push(e)
  if(e.type==='contract'&&e.id===G.human){message(tx('임무 달성!  +','Mission clear!  +')+e.gold+tx(' 골드',' gold'));effect('level');return}
  if(e.type==='relic'){message(tx('보물 이동 · ','Relic moved · ')+W.cells[e.i].name[pref.lang]);effect('crown');return}
  map.fx(e)
  const me=G.human
  if(e.type==='follow'&&e.p===me){
    if(e.n){effect('send',e.i);message(W.cells[e.i].name[pref.lang]+tx(' 연속 출정!',' · Follow-up!'),700)}
    else message(tx('예약 종료 · 출정할 수 없습니다.','Follow-up unavailable.'),1100)
  }

  if(e.type==='support'&&e.id===me)effect('support',e.i)

  if(e.type==='capture'){
    if(e.p===me){
      if(e.chain&&[3,5,8].includes(e.chain)){
        showMilestone(e.chain)
        if(e.chain>map.honor){
          map.honor=honors[G.me.hero]=e.chain
          store('honors',honors)
          hint(tx(({3:'청동',5:'은빛',8:'황금'})[e.chain]+' 군기 획득!',({3:'Bronze',5:'Silver',8:'Gold'})[e.chain]+' banner unlocked!'),2400)
        }
      }
      effect(e.gold||e.oldCap?'breakthrough':e.chain>1?'chain':'coin',e.i)
      feedback(e)
      if(e.chain){$('welcome').hidden=true;if(![3,5,8].includes(e.chain))hint('',0);$('status').textContent=''}
      if(e.gold||[3,5,8].includes(e.chain))speak(G.me.code,false,'power')
      if(!e.auto||e.oldCap){
        const t=W.cells[e.i],gain=(t.city?6:3)+(e.gold||0)
        const extra=e.oldCap?tx(' · 진영 흡수',' · Annexed'):t.spec==='mine'?tx(' · 금광 확보',' · Mine secured'):''
        message(t.name[pref.lang]+tx(' 점령  +',' secured  +')+gain+' G'+extra,1250)
      }
    }
    if(e.foe===me&&me>=0){
      effect('hit',e.i)
      if(e.oldCap)message(tx('수도 함락! 남은 전투를 관전할 수 있습니다.','Capital lost! Spectate the remaining battle.'),4900)
      else message(W.cells[e.i].name[pref.lang]+tx(' 함락 · ',' lost · ')+W.cards[G.players[e.p].code].name[pref.lang],1550)
    }
    if(e.oldCap&&e.foe!==me&&e.p!==me&&(!G.me?.alive||G.live.length<=5))message(G.royale?W.cells[G.players[e.foe].capital].name[pref.lang]+tx(' 탈락 · 생존 ',' out · Alive ')+G.live.length:W.cards[G.players[e.foe].code].name[pref.lang]+tx('의 수도가 함락됐습니다.',' lost its capital!'))
    if(e.foe===me&&(e.oldCap||e.i===G.selected))G.selected=-1
  }else if(e.type==='repel'&&e.foe===me&&me>=0&&e.i===G.me.home){
    effect('block',e.i);message(tx('수도 방어 성공!','Capital defended!'),1800)
  }else if(e.type==='repel'&&e.p===me){feedback(e);effect('block',e.i);if(G.t-G.lastCapture>2)message(W.cells[e.i].name[pref.lang]+tx(' 공격 실패 · 아군 −',' held · Lost ')+e.sent+tx(' / 적 −',' / foe −')+e.lost,1750)}
  else if(e.type==='continent'&&e.owner===me)message(W.continents[e.c].name[pref.lang?0:1]+tx(' 장악! 이 지역 생산 두 배',' secured! Local growth doubled'))
  else if(e.type==='frenzy'){if(G.me)speak(G.me.code,false,'rush');message(tx('최종 격돌! 생산과 행군이 빨라집니다.','Final rush! Faster recruitment and marches.'),4100)}
  else if(e.type==='finish')result()
}
function result(){
  logResult()
  if(G.blitz){dailyResult();return}
  if(G.me){voiceAt=-1e9;speak(G.me.code,false,G.winner===G.human?'win':'lose')}
  if(G.duel){broadcast(true);duelResult();return}
  phase='result';paused=true;savePref();store('save',null);resume=null
  const w=G.players[G.winner],p=G.me,won=w.id===G.human,c=W.cards[w.code]

  const gameStats=stats([[fmt(G.t),tx('전투 시간','Duration')],[p?p.best||0:w.took,p?tx('최고 콤보','Best combo'):tx('점령 횟수','Captures')],[(p||w).maxLands,tx('최대 영토','Peak lands')]])
  const prize=won?'<p class="sub">'+tx('다음 전투의 특전을 선택하세요.','Select a perk for the next round.')+'</p><div class="perks"><button class="perk-card selected" data-prize="double">'+ico(6)+tx('병력 생산 두 배','Double recruits')+'</button><button class="perk-card" data-prize="location">'+ico(2)+tx('시작 위치 지정','Pick your start')+'</button></div>':''
  queueBonus=won?'double':null
  modal('result',!p?tx('전투 종료','Battle over'):won?tx('승리!','Victory!'):tx('패배','Defeat'),ico(3),'<div class="result">'+heroArt(w.hero)+'<h3>'+esc(c.name[pref.lang])+tx('의 승리!',' wins!')+'</h3></div>'+gameStats+prize+'<div class="sub" id="countdown"></div>','<button class="btn-dark" id="resultHome">'+tx('메인 화면','Home')+'</button><button class="gold" id="again">'+tx('다시 전투','Play again')+'</button>')
  onMany('prize',(k,el)=>{queueBonus=k;document.querySelectorAll('.perk-card').forEach(b=>b.classList.toggle('selected',b===el))})
  bind('resultHome',lobby);bind('again',()=>nextGame(true))
  endAt=performance.now()+18000;effect(won?'crown':'hit')
}
function nextGame(join){
  const bonus=queueBonus;endAt=0
  if(join&&bonus==='location'){
    $('spectator').hidden=true;$('inspect').hidden=true;
    hide(false);phase='selection';map.placing=true;placing=performance.now()+20000;paused=true
    const g=new Match(W,{region:G.region,slots:seats(pref),watch:true})
    for(const i of g.map.ids){g.own[i]=-1;g.arm[i]=1}
    g.count();g.selected=-1;G=g;map.set(G,false)
    $('status').textContent='';$('welcome').hidden=true;$('combo').hidden=true;$('match').classList.add('placing')
    $('controls').hidden=true;$('player').hidden=true;$('scoreboard').hidden=true;$('timer').hidden=true;$('quick').hidden=true
    hint(tx('우승 특전 · 시작할 땅을 누르세요','Champion perk · Tap your starting tile'),21000);return
  }
  newRound({watch:!join,bonus:join?bonus:null})
}
function spawnAt(i){
  $('match').classList.remove('placing');for(const id of ['scoreboard','timer','quick','controls'])$(id).hidden=false
  newRound({spawn:i,watch:false})
}
function showPlan(i,n){
  G.selected=-1
  if(n>0){sent(i,n);return}
  if(n===-2){effect();message(W.cells[i].name[pref.lang]+tx(' 예약 · 다시 누르면 취소',' queued · Tap again to cancel'),1450)}
  else message(n===-1?tx('출정 예약 취소','Order cancelled'):tx('예약할 부대가 없습니다.','No pending squad.'))
  hud(true);save()
}
function order(i,src=-1){
  if(phase==='selection'){if(G.map.set.has(i))spawnAt(i);return}
  if(!G||paused||popup||G.over)return
  $('welcome').hidden=true;hint('',0)
  const me=G.human,p=G.me
  if(!G.map.set.has(i)){G.selected=-1;hud(true);return}
  if(!p?.alive){G.selected=i;message(W.cells[i].name[pref.lang]+' · '+specText(W.cells[i].spec)+' · '+G.arm[i]);return}
  if(src>=0){
    if(src===i||G.own[src]!==me||!G.reach(src,me).has(i)||G.protectedFrom(i,me)){
      message(tx('한 부대가 갈 수 없는 곳입니다. 목적지를 눌러 전체 진격하세요.','Tap the destination to advance in stages.'),1600);return
    }
    if(remote('go',i,src))return
    const n=G.launch(i,me,src)
    if(n){clearOrder(p);sent(i,n);return}
    message(tx('이동 가능한 병력이 없습니다','No troops available'));return
  }
  if(p.objective===i){cancelObjective();return}
  if(remote('direct',i))return
  if(direct(G,me,i))orderFeedback(i)
  else message(tx('다른 목표를 선택하세요','Choose another destination'))
}
function orderFeedback(i){
  map.signal(i)
  $('welcome').hidden=true;hint('',0)
  const friendly=G.own[i]===G.human
  effect('send',i)
  if(!friendly)speak(G.me.code,false,'attack')
  $('status').textContent=''
  hud(true);save()
}
function cancelObjective(){
  if(!G?.me?.alive||remote('cancel'))return
  clearOrder(G.me);delete G.me.plan;G.me.next=G.t+3
  message(tx('지시 해제 · 출발한 부대는 계속 이동합니다','Order cleared · Marches already underway continue'),1500)
  hud(true);save()
}
function sent(i,n){
  map.signal(i)
  if(G.own[i]!==G.human)speak(G.me.code,false,'attack')
  G.selected=-1;effect('send',i);message(W.cells[i].name[pref.lang]+tx('에 '+n+'명 출정',' · '+n+' marching'),1250);hud(true);save()
}
function train(){
  const p=G.me;if(!p?.alive||G.over||paused)return
  const base=p.waypoints?.[0],i=G.own[base]===p.id?base:p.home
  if(p.coins<18){message(tx('골드 18개가 필요합니다.','You need 18 gold.'));return}
  if(remote('train',i))return
  const count=G.recruit(p.id,i)
  if(count<=0){message(tx('이 칸은 병력이 가득 찼습니다.','This stack is full.'));return}
  effect('level');message(W.cells[i].name[pref.lang]+tx(' · 병력 +',' · Troops +')+count);map.fx({i,type:'recruit',count});hud(true);save()
}
let alarmAt=-Infinity,lastThreat=0,pressedTarget=-1,strikeAt=-Infinity
const crownIcon='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 5l5 4 5-7 5 7 5-4-3 13H5zm3 15h14v2H5z"/></svg>'
function ordersHUD(){
  const p=G.me,home=$('stronghold'),strike=$('strike')
  const off=!p?.alive||phase!=='battle'
  home.hidden=off||!G.danger()
  if(off){$('rallyNow').hidden=true;strike.hidden=true;map.suggest=-1;map.threat=0;return}
  const threat=map.threat=G.danger(),active=p.guardUntil>G.t,wait=Math.ceil((p.guardReady||0)-G.t)
  if(threat&&!lastThreat&&G.t-alarmAt>12){
    alarmAt=G.t;speak(p.code,false,'alarm')
    message(wait>0?tx('수도 접근 중 · 적 '+threat,'Incoming · '+threat):tx('적군 '+threat+'명 수도 접근! 왕관을 눌러 방어하세요','Capital under attack! Tap the crown to defend'),1600)
  }
  lastThreat=threat
  const canGuard=threat&&!active&&wait<=0&&!G.shield(p.home)
  const detail=active?tx('방어력 +80%','Guard +80%'):canGuard?tx('방어하기 · 적 '+threat,'Guard · '+threat+' incoming'):G.shield(p.home)?tx('수도 보호 ','Shield ')+Math.ceil(GRACE-G.t)+tx('초','s'):wait>0?tx('방어 대기 ','Cooldown ')+wait+tx('초','s'):tx('내 수도 보기','My capital')
  home.classList.toggle('danger',!!threat&&!active)
  home.classList.toggle('protected',active)
  set('stronghold',crownIcon+'<span><b>'+esc(W.cells[p.home].name[pref.lang])+' · '+G.arm[p.home]+'</b><small>'+detail+'</small></span>')
  const ordered=p.objective!=null
  const target=ordered?null:G.recommend(map.suggest)
  map.offer=target
  map.suggest=target?.i??-1
  strike.hidden=!target
  const idle=$('rallyNow')
  idle.hidden=!!target||ordered||!!threat||G.selected>=0
  if(!target){
    if(!idle.hidden){
      const f=G.marches.find(m=>m.p===p.id&&G.own[m.path.at(-1)]!==p.id)
      idle.disabled=!!f
      idle.textContent=f?W.cells[f.path.at(-1)].name[pref.lang]+' · '+f.n+tx('명 이동 중',' marching'):tx('전선에 병력 모으기','Reinforce frontier')
    }
    return
  }
  const label=G.capital(target.i)?tx('수도 공략','Capital'):p.chain?tx('콤보 잇기','Chain'):tx('점령하기','Capture')
  const t=W.cells[target.i]
  const reward=G.capital(target.i)?tx('진영 흡수','Annex'):t.spec==='mine'?tx('금광','Mine'):t.spec==='range'?tx('궁수탑','Tower'):t.spec==='fort'?tx('요새','Fort'):'+'+(t.city?6:3)+' G'
  set('strike',forge(1)+'<span><small>'+label+' · '+reward+'</small><b>'+esc(W.cells[target.i].name[pref.lang])+'</b></span><strong>'+target.n+' <i>vs</i> '+target.def+'</strong>')
}
function guardFeedback(){
  effect('block',G.me.home);message(tx('수도 수비 강화! 2초간 방어력 +80%','Capital reinforced! +80% defense for 2s'),1700)
}
function defend(){
  if(!G?.me?.alive||paused||popup)return
  map.home()
  if(G.danger()&&!(G.me.guardReady>G.t)&&!remote('guard')&&G.guard())guardFeedback()
  hud()
}
function staleTarget(){
  message(tx('전선이 바뀌어 출정을 취소했습니다','Front changed. Order cancelled.'),1000)
  hud()
}
function strikeNow(expected=map.offer){
  if(!G?.me?.alive||paused||popup||$('strike').hidden)return
  const i=map.suggest
  if(performance.now()-strikeAt<260)return
  if(i<0||expected?.i!==i||G.recommend(i)?.i!==i)return staleTarget()
  strikeAt=performance.now()
  const t=W.cells[i],pos=map.point(t)
  if(pos.x<50||pos.x>map.w-50||pos.y<110||pos.y>map.h-170||map.cam.s<3){
    map.fitted=false;map.look(t.x,t.y,Math.min(map.maxS,Math.max(map.cam.s,Math.min(6,map.w/75))))
  }
  $('welcome').hidden=true;hint('',0)
  if(remote('quick',i,expected.n,expected.def))return
  const n=G.quickOrder(G.human,i,expected.n,expected.def)
  if(n){clearOrder(G.me);sent(i,n)}
  else staleTarget()
}
function showRace(p){
  const {place,value,alive,gap}=standing(G),relic=G.relic!=null
  const now=performance.now(),daily=G.blitz
  if(priorPlace&&priorPlace!==place){
    placeDelta=(now<placeUntil?placeDelta:0)+priorPlace-place
    placeUntil=now+2600
    if(pref.motion&&placeDelta>0)$('scoreboard').animate([{scale:1.04},{scale:1}],{duration:280})
  }
  priorPlace=place
  const unit=relic?tx('초','s'):tx('칸',' tiles')
  const lead=gap===0?tx('공동 선두','Tied lead'):gap>0?gap+unit+tx(' 앞섬',' ahead'):tx('선두까지 ','Behind by ')+(-gap)+unit
  const points=daily?score(p):0,next=medals[medal(points)]
  const title=daily?(next?tx('다음 메달','Next medal'):tx('금메달','Gold')):relic?tx('보물 90초 보유','Hold for 90s'):G.royale?tx('최후의 생존자','Last standing'):tx('영토 60% 점령','Take 60%')
  const diff=daily?(next?tx('남은 점수 ','Need ')+(next-points):points+tx('점',' pts')):lead
  const delta=!daily&&now<placeUntil&&placeDelta?'<em class="'+(placeDelta>0?'gain':'loss')+'">'+(placeDelta>0?'▲':'▼')+Math.abs(placeDelta)+'</em>':''
  const rank=daily?tx('속공','Blitz'):'#'+place
  set('scoreboard','<button class="raceCard" data-faction="'+p.id+'"><span class="rankNum">'+rank+delta+'</span><span class="raceText"><b>'+title+'</b><small>'+diff+'</small></span><span class="myLand">'+value+unit+'<small>'+tx('생존 ','Alive ')+alive+'</small></span></button>')
  if(!daily){
    $('goal').textContent=relic?value+' / 90s':G.royale?tx('종료 시 영토 1위','Most land at time'):value+' / '+G.map.goal+unit
    if(G.royale&&!relic)$('race').firstElementChild.style.width=(G.players.length-alive)/(G.players.length-1)*100+'%'
  }
}
function hud(force=false){
  if(!G||phase==='selection')return
  const p=G.me,live=p?.alive,sel=G.selected
  $('player').hidden=!live;$('inspect').hidden=!live||sel<0;$('orders').hidden=!live;$('spectator').hidden=!!live
  $('match').classList.toggle('inspecting',!!live&&sel>=0)
  $('clock').textContent=fmt(Math.ceil(G.remaining));$('timer').classList.toggle('hot',G.frenzy)
  $('goal').textContent=G.relic!=null?Math.floor((live?p:G.ranks[0]).points)+tx(' / 90초',' / 90s'):G.royale?tx('생존 ','Alive ')+G.live.length+' / '+G.players.length:(live?p.lands:G.ranks[0].lands)+' / '+G.map.goal+tx('칸',' tiles')
  $('race').firstElementChild.style.width=(G.relic!=null?(live?p:G.ranks[0]).points/90*100:G.royale?G.live.length/G.players.length*100:Math.min(100,(live?p.lands:G.ranks[0].lands)/G.map.goal*100))+'%'
  if(G.blitz)blitzHud()
  $('speed').textContent=G.duel?(G.royale?'LIVE':'1:1'):pref.speed+'×'
  if(live)showRace(p)
  else {
  const leaders=G.royale?[...(live?[p]:[]),...G.ranks.filter(a=>a.alive&&(!live||a.id!==p.id))].slice(0,4):G.players
  set('scoreboard',leaders.map(a=>'<button class="faction '+(!a.alive?'out ':'')+(a.id===G.human?'mine':'')+'" style="--c:'+TEAM[a.slot]+'" data-faction="'+a.id+'" title="'+esc(W.cards[a.code].name[pref.lang])+'"><span class="coat">'+heroArt(a.hero)+'</span><span><small>'+esc(a.id===G.human?tx('나','You'):W.cards[a.code].name[pref.lang])+'</small><strong>'+(G.relic!=null?Math.floor(a.points)+'s':a.lands)+'</strong></span></button>').join(''))
  }
  ordersHUD();campaignHUD(live)
  if(!live){
    set('spectator','<span>'+tx('관전 중','Spectating')+'</span><button class="btn-blue" id="join">'+(G.queue?tx('다음 판 참가 ✓','Queued ✓'):tx('다음 판 참가','Join next round'))+'</button>')
    if(G.duel){$('join').hidden=true;return}
    bind('join',()=>{G.queue=!G.queue;hud(true);save()});return
  }
  const code=p.code
  let production=0
  for(const i of G.map.ids)if(G.own[i]===p.id)production+=G.production(i)
  set('player','<span class="coat" style="--c:'+TEAM[p.slot]+'">'+heroArt(p.hero)+'</span><span class="p-info"><strong>'+esc(W.cards[code].name[pref.lang])+'</strong><span class="row"><span>'+ico(6)+p.total+'</span><span class="outputRate">+'+production.toFixed(1)+tx('/초','/s')+'</span></span></span>')
  if(sel>=0){
    const t=W.cells[sel],tag=G.capital(sel)?tx('수도','Capital'):specText(t.spec)
    const detail=G.shield(sel)?tx('보호 ','Shield ')+Math.ceil(GRACE-G.t)+'s':roleText(t.spec)
    set('inspect','<span><strong>'+esc(t.name[pref.lang])+'</strong> · '+G.arm[sel]+'</span><small>'+tag+'</small><small class="detail-text">'+detail+'</small><button class="take" id="gatherB">'+tx('모으기','Gather')+'</button><button class="dismiss" id="selX" aria-label="'+tx('선택 취소','Deselect')+'">'+icon('close')+'</button>')
    bind('gatherB',()=>{if(remote('gather',sel))return;const n=G.gather(sel);if(n)sent(sel,n);else message(tx('모을 수 있는 병력이 없습니다.','No troops available to gather.'))})
    bind('selX',()=>{G.selected=-1;hud()})
  }
  const button=(key,sprite,title,detail,cls='')=>{
    $(key).setAttribute('aria-label',title+' · '+detail)
    set(key,sprite+'<div>'+title+'<small>'+detail+'</small></div>');$(key).className='order '+cls
  }
  const base=p.waypoints?.[0],town=G.own[base]===p.id?base:p.home
  const slots=Math.max(0,Math.min(8,99-G.arm[town]-G.incoming(town,p.id)))
  button('train',forge(0),tx('모병 +','Hire +')+slots,tx('18 골드','18 gold'),p.coins>=18?'':'disabled')
  button('up',forge(8),tx('전술 상점','Tactics'),Math.floor(p.coins)+tx(' 골드',' gold'),'upgrade-action')
  $('up').classList.toggle('available',p.level.some((_,k)=>cost(p,k)<=p.coins)||powers.some(v=>canBuy(p,v)))
  button('autoB',forge(6),tx('자동 개척','Auto claim'),G.auto?'ON':'OFF',G.auto?'active':'')
  $('autoB').setAttribute('aria-pressed',String(G.auto))
  button('sendB',forge(4),tx('출정 비율','Send'),G.half?tx('절반','Half'):tx('최대','Max'),'highlight')
}
function frame(now){
  if(popup==='codex')previewTroop(now)
  const dt=Math.max(0,Math.min(.4,(now-lastTime)/1000));lastTime=now
  if(G?.duel&&phase==='battle'&&popup==='upgrades'&&now-lastUI>=280){lastUI=now;refreshStore()}
  if(phase==='battle'&&G&&!paused&&now>=readyAt&&(!G.duel||room?.host)){
    acc+=dt*(G.duel?1:pref.speed)
    while(acc>=.08&&!G.over){G.step(.08);acc-=.08;if(G.blitz&&decision(G)>=0){save();draft();break}}
    if(G.duel&&!G.over)broadcast()
    if(now-lastSaved>4200){lastSaved=now;save()}
  }
  if(phase==='result'&&endAt){
    const left=Math.max(0,Math.ceil((endAt-now)/1000))
    if($('countdown'))$('countdown').textContent=(G.queue?tx('다음 판 자동 참가','Joining next round'):tx('다음 판 관전','Spectating next round'))+' · '+left+tx('초','s')
    if(!left)nextGame(G.queue)
  }
  if(phase==='selection'){
    const left=Math.max(0,Math.ceil((placing-now)/1000));$('prompt').textContent=tx('시작할 땅을 고르세요 · ','Choose your start · ')+left+tx('초','s')
    if(!left)spawnAt(null)
  }
  if(G&&phase!=='lobby'&&(!popup||phase==='selection')){
    map.draw(now,Math.min(.08,acc))
    if(now-lastUI>=120||map.threat!==G.danger()){hud();lastUI=now}
    if(now>welcomeEnd)$('welcome').hidden=true
    if(now>msgUntil)$('status').textContent=''
    if(now>tipUntil&&phase!=='selection')$('prompt').textContent=''
    streak(now)
  }
  requestAnimationFrame(frame)
}
function setup(){
  document.addEventListener('pointerdown',enableAudio,{once:true})
  document.addEventListener('keydown',enableAudio,{once:true})
  window.speechSynthesis?.getVoices()
  for(const [id,value] of [['modeWorld',false],['modeRelic',true]])bind(id,()=>{pref.relic=value;savePref();syncLobby()})
  bind('duel',()=>duelMenu())
  bind('daily',()=>{
    const saved=Match.restore(W,read('dailySave'))
    if(saved?.blitz?.day===dayKey())newRound({saved})
    else dailyIntro()
  })
  bind('tPlay',play);bind('tCont',()=>newRound({saved:resume}));bind('arena',arena);bind('tRules',()=>rules());bind('tSettings',()=>showSettings());bind('tCodex',codex);bind('tHistory',records);bind('tSound',soundToggle)
  $('strike').onpointerdown=()=>{pressedTarget=map.offer}
  bind('strike',e=>strikeNow(e.detail?pressedTarget:map.offer));bind('stronghold',defend)
  bind('routeFocus',()=>focusCity(G.marches.some(m=>m.p===G.human&&m.expedition===G.me?.objective)?G.me.objective:G.me?.waypoints?.[1]??G.me?.objective))
  bind('routeCancel',cancelObjective)
  bind('treasure',()=>{focusCity(G.relic);if(G.me?.alive&&G.me.objective!==G.relic)order(G.relic)})
  bind('expedition',()=>{
    if(!expedition(G,G.human)){message(tx('원정대가 도착할 곳이 없습니다','No landing site available'));return}
    focusCity(G.relic);effect('send',G.relic)
    message(tx('원정대 20명 출발 · 보물 도시로 직행','20 recruits en route to the relic'),1600)
    hud();save()
  })
  bind('rallyNow',()=>{
    const p=G.me
    if(!p?.alive||popup||paused)return
    const front=G.map.ids.filter(i=>G.own[i]===p.id&&G.map.nb[i].some(j=>G.own[j]!==p.id))
    const score=i=>G.map.nb[i].filter(j=>G.own[j]!==p.id&&!G.shield(j)).length*5-G.arm[i]
    const i=front.sort((a,b)=>score(b)-score(a))[0]??p.home
    focusCity(i)
    order(i)
  })
  bind('mission',upgrades)
  label('routeCancel',tx('지시 해제','Cancel order'))
  bind('tactical',()=>{
    pref.tactical=!pref.tactical;savePref();syncLobby()
    message(pref.tactical?tx('전술 보기 · 병력과 국경','Tactical · Troops and borders'):tx('일반 보기 · 도시와 병사','World · Towns and squads'),1000)
  })
  bind('menuB',()=>showSettings(true));bind('zHome',()=>map.home());bind('zFit',()=>map.fit())
  bind('zIn',()=>map.zoom(1.35));bind('zOut',()=>map.zoom(1/1.35))
  bind('speed',()=>{pref.speed=pref.speed===1?2:pref.speed===2?4:1;hud();savePref()})
  bind('scoreboard',rankModal);bind('player',personal);bind('train',train);bind('up',upgrades)
  bind('autoB',()=>{G.auto=!G.auto;G.me.assist=G.auto;remote('auto',G.auto);G.me.next=G.t+.45;message(G.auto?tx('빈 땅만 자동으로 점령합니다','Auto claim neutral land'):tx('직접 출정을 지휘합니다.','Manual control on.'));hud();save()})
  bind('sendB',()=>{G.half=!G.half;G.me.split=G.half;remote('half',G.half);message(G.half?tx('절반만 출정합니다.','Send half the garrison.'):tx('수비대를 남기고 최대한 출정합니다.','Send the most available after reserves.'));hud();save()})
  document.addEventListener('click',e=>{const b=e.target.closest('button:not(:disabled)')
    if(!b||!pref.sound||b.matches('[data-power],[data-voice],[data-buy],[data-cast],#tSound,#train,#tPlay,#strike,#stronghold'))return
    effect(b.matches('#tCodex,#tRules,#tHistory')?'book':'tap')})
  document.addEventListener('keydown',e=>{
    if($('modal').open||e.repeat)return
    if(phase==='lobby'&&e.key==='Enter'&&document.activeElement===document.body&&booted){e.preventDefault();play();return}
    if(phase!=='battle')return
    const key=e.key.toLowerCase()
    if(key==='escape'){if(G.me?.objective!=null){cancelObjective();return}if(G.selected>=0){G.selected=-1;hud()}else showSettings(true);return}
    if(key==='t'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)$('tactical').click();if(key==='f')map.home();if(key==='0')map.fit();if(key==='+'||key==='=')map.zoom(1.25);if(key==='-')map.zoom(.8)
    if(!G.me?.alive)return
    if(key==='d')defend()
    if(key===' '&&e.target===map.canvas)return
    if(key==='q')strikeNow()
    if(key==='1')train();if(key==='2')upgrades();if(key==='a')$('autoB').click();if(key==='3')$('sendB').click();if(key==='g')order(G.me.home)
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden)window.speechSynthesis?.cancel();if(document.hidden&&phase==='battle'&&!G.duel){save();if(!paused)showSettings(true)}})
  window.addEventListener('pagehide',save)
}
async function boot(){
  preloadAudio()
  syncLobby()
  try{
    const get=async name=>{const res=await fetch('data/'+name+'.json');if(!res.ok)throw Error('World data '+res.status);return res.json()}
    const [board,grid,voices]=await Promise.all([get('board'),get('map'),get('voices'),preload()])
    W=prepareBoard(board,grid,voices);map=new BattleMap($('board'),W,grid,order)
    resume=Match.restore(W,read('save'));booted=true;setup();syncLobby()
    if(location.hash==='#daily')$('daily').click()
    if(location.hash==='#parade'){heroIndex=4;codex()}
    if(/^#join=[A-Z2-9]{10}$/.test(location.hash))duelMenu(location.hash.slice(6))
    requestAnimationFrame(frame)
  }catch(err){
    console.error(err);$('fail').hidden=false;$('fail').innerHTML=tx('전장을 준비하지 못했습니다. ','The board could not be loaded. ')+'<button id="retry">'+tx('다시 시도','Retry')+'</button>';bind('retry',()=>location.reload())
  }
}
boot()
