import {Realm,tech,rank} from './bastion.mjs?v=td3'
import {MODES,prepareBoard} from './engine.mjs?v=front1'
import {BattleMap,ART} from './map.mjs?v=front1'
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),dlg=document.querySelector('dialog')
const data=k=>fetch('data/'+k+'.json').then(r=>r.json())
const [board,grid]=await Promise.all([data('board'),data('map'),...['cities','ground','landmarks','run'].map(async k=>{let img=new Image();img.src='art/'+k+'.webp';await img.decode();ART[k]=img})])
const world=prepareBoard(board,grid),cells=world.cells,cache={tiles:new Map()},key='wb_tower1'
let old
try{old=JSON.parse(localStorage.getItem(key))}catch{}
let g,s,sel,x,y,z,w,h,paused=false,speed=1,latest='',until=0,fx=[],prev='',now=0
const save=()=>{try{localStorage.setItem(key,JSON.stringify(s))}catch{}}
function start(k,state){
 g=new Realm(world,k,state);s=g.s;sel=s.start;paused=!!state&&s.phase==='play';speed=1;fx=[];until=0;prev=''
 $('menu').textContent=MODES[k][0]+' ▾';resize();focus(sel);save()
}
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight
 let d=Math.min(2,devicePixelRatio);canvas.width=w*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0)
}
const clamp=(v,l,r)=>Math.max(l,Math.min(v,r))
function fit(){
 let [l,t,r,b]=g.map.bounds
 x=(r+l)/2;y=(b+t)/2;z=Math.min(w/(r-l+6),h/(b-t+16))
}
function focus(i){sel=i;x=cells[i].x;y=cells[i].y;z=clamp(Math.min(w/82,h/73),3.7,8)}
function zoom(f){z=clamp(z*f,.45,13)}
function msg(v){latest=v;until=now+3000}
function spot(pos,path){
 const n=Math.floor(pos),a=cells[path[n]],b=cells[path[n+1]]||a,f=pos-n
 return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}
}
function scene(){
 c.clearRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.scale(z,z);c.translate(-x,-y)
 const vis=g.map.ids.filter(i=>Math.abs(cells[i].x-x)<w/2/z+14&&Math.abs(cells[i].y-y)<h/2/z+14)
 const tower=s.tiles[sel]?.a?s.tiles[sel]:null,reach=tower?g.reach(tower):[],targets=tower?g.targets(tower).slice(0,Math.max(0,g.stats(tower).targets-g.invaders(tower).length)):[]
 function line(a,b,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
 }
 for(let i of vis)for(let j of g.map.nb[i])if(Math.hypot(cells[i].x-cells[j].x,cells[i].y-cells[j].y)>19){
  c.setLineDash([1,1]);line(cells[i],cells[j],'#c6fbff99',.38);c.setLineDash([])
 }
 for(let i of vis){
  const t=cells[i],team=s.wave?.id===i?1:s.tiles[i]?.ours?0:-1
  c.drawImage(BattleMap.prototype.getTile.call(cache,t,team),t.x-10.333,t.y-10.5,248/12,272/12)
 }
 function text(v,a,b,size,col='#fff'){
  c.font=size+'px Jua';c.textAlign='center';c.lineJoin='round';c.lineWidth=.55;c.strokeStyle='#142d43';c.strokeText(v,a,b);c.fillStyle=col;c.fillText(v,a,b)
 }
 function sprite(img,n,cols,size){
  const u=img.width/cols,v=img.height/cols
  const rows=cols===4?[0,.274,.497,.735,1]:[0,1/3,2/3,1],r=Math.floor(n/cols),sy=rows[r]*img.height,sh=(rows[r+1]-rows[r])*img.height
  c.drawImage(img,n%cols*u+1,sy+1,u-2,sh-2,-size/2,-size/2-1.1,size,size)
 }
 for(let i of vis){
  const t=cells[i],tile=s.tiles[i],a=tile?.a,hot=targets.includes(i),on=sel===i
  c.save();c.translate(t.x,t.y)
  if(on||hot||reach.includes(i)){
   c.beginPath();for(let j=0;j<6;j++){let q=j*Math.PI/3-Math.PI/6;c.lineTo(9.4*Math.cos(q),9.4*Math.sin(q))}c.closePath()
   c.strokeStyle=on?'#fff16c':hot?'#ff6439':'#dbfff9';c.lineWidth=on?.88:.5;c.stroke()
  }
  if(a)sprite(ART.cities,[0,4,5,2,7][rank(a)],3,13)
  else if(tile?.ours)text('＋',0,1.4,6,'#acfaff')
  else if(on&&!g.land){c.globalAlpha=.78;sprite(ART.cities,4,3,13);c.globalAlpha=1}
  else if(g.fort(i))sprite(ART.landmarks,1,4,9)
  else sprite(ART.landmarks,[[4,5,6],[8,9,13],[10,11,6],[12,4,5]][t.ground][i%3],4,6+i%3)
  if(z>2.65||on||a){
   const label=t.name[0];text(label,0,6.1,Math.min(2.45,14/label.length),on?'#ffeb6f':'white')
   if(a){let b=g.stats(tile);text((i===s.start?'본진 ':'')+(b.power*b.targets/b.period).toFixed(1)+'/초',0,-5.3,2.1,'#ffe773')}
   if(!tile?.ours&&(hot||tile?.hp||on&&g.land||g.fort(i))){
    let hp=g.hp(i);c.fillStyle='#552738';c.fillRect(-5,-6,10,1.1);c.fillStyle='#ff7653';c.fillRect(-5,-6,10*hp/g.maxHp(i),1.1);text(hp,0,-4.8,2)
   }
   if(a&&tile.cd>0){c.fillStyle='#0d3962';c.fillRect(-4,2.5,8,.78);c.fillStyle='#95ffea';c.fillRect(-4,2.5,8*(1-tile.cd/g.stats(tile).period),.78)}
   if(s.wave?.id===i)text('⚠ '+s.wave.hp,0,-3,3,'#ffb360')
  }
  c.restore()
 }

 if(!g.land){
  let a=cells[sel];text('여기에 건설 ▼',a.x,a.y-9+Math.sin(now/280)*.6,2.7,'#fff78b')
 }
 if(s.wave){
  const {path,mobs}=s.wave
  for(let j=1;j<path.length;j++){
   let a=cells[path[j-1]],b=cells[path[j]]
   line(a,b,'#802132b8',1.25)
   c.setLineDash([1.7,1]);c.lineDashOffset=-now/200;line(a,b,'#ffb490',.68);c.setLineDash([]);c.lineDashOffset=0
  }
  for(const m of mobs)if(m.hp>0&&m.pos>=0){
   const b=spot(m.pos,path),d=m.boss?12:8,u=ART.run.width/4,v=ART.run.height/4
   c.drawImage(ART.run,Math.floor(now/140)%4*u,v,u,v,b.x-d/2,b.y-d*.9,d,d)
   c.fillStyle='#65122b';c.fillRect(b.x-4,b.y-d,8,.95);c.fillStyle='#ff5344';c.fillRect(b.x-4,b.y-d,8*m.hp/m.max,.95)
   text((m.boss?'보스 ':'')+m.hp,b.x,b.y-d,2.4,'#fff')
  }
 }
 if(tower)for(const i of targets){c.setLineDash([.65,.85]);line(cells[sel],cells[i],'#fff498',.34);c.setLineDash([])}
 fx=fx.filter(e=>now-e.born<920)
 for(const e of fx){
  let b=e.point||cells[e.id],u=(now-e.born)/920
  if(e.from!=null&&u<.36){
   let a=cells[e.from];let f=Math.min(1,u*4);b={x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};line(a,b,'#fff794',.72*(1-u*2));c.fillStyle='#fff9ae';c.beginPath();c.arc(b.x,b.y,1+u*5,0,7);c.fill()
  }
  c.globalAlpha=1-u;text(e.txt,b.x,b.y-3-u*7,3.8,'#ffeb85');c.globalAlpha=1
 }
 c.restore()
}
const titles=['','감시탑','성채','왕성','황금 궁전']
function panel(){
 const t=s.tiles[sel],a=t?.a,st=a&&g.stats(t),free=!g.land,choice=s.phase==='choice',lost=s.phase==='lost',won=s.phase==='won'||lost
 const gold=Math.floor(s.gold),can=n=>gold>=n,at=cells[sel].name[0]
 $('score').textContent=g.land+' / '+g.goal+' 지역'
 $('gold').innerHTML=gold+' G<small>+'+g.income.toFixed(1)+' /초</small>'
 $('pause').textContent=paused?'▶':'Ⅱ';$('pause').disabled=free||won||choice
 $('speed').textContent=speed+'×'
 $('wave').hidden=!s.wave
 const wave=s.wave,alive=wave?.mobs.filter(m=>m.hp>0)||[],count=alive.length,danger=alive.some(m=>m.pos>=wave.path.length-1)
 const stage=s.study.length
 $('tech').className=g.ready?'ready':''
 $('tech').textContent='연구 '+stage+'/12  ·  '+(stage===12?'효과 보기':g.ready?'무료 선택 가능':g.threshold(stage)+'지역에서 해금')+'  ›'
 $('hearts').textContent='본진 ♥ '+s.life+'/5'
 $('progress').firstElementChild.style.width=(100*g.land/g.goal)+'%'
 $('state').textContent=lost?'본진 함락':won?'방어 성공':free?'타워 디펜스 v3':danger?'본진 위험':wave?'방어 중 · 적 '+count+'기':s.finale?'최종 방어':g.land<3?'준비 단계':'안전 · '+s.kills+'기 처치'
 $('status').className=danger||lost?'danger':wave?'under':''
 $('waveNo').textContent=won?'처치 '+s.kills:wave?(wave.final?'최종전':'웨이브 '+s.waves):g.land<3?'3지역부터 침공':'다음 침공 '+Math.ceil(s.countdown)+'초'
 if(wave)$('wave').textContent=(wave.delay>0?Math.ceil(wave.delay)+'초 후 ':'')+(wave.final?'최종 보스':alive.some(m=>m.boss)?'보스 침공':'적 '+count+'기')+' · 경로 보기 ›'
 let idle=g.towers.every(t=>!g.targets(t).length)
 $('note').textContent=lost?'본진 함락 · 경로에 타워를 더 배치해 보세요':won?'정복 성공! 마지막 웨이브를 막았습니다':free?'① 노란색 건설 버튼을 누르세요':choice?'② 시간이 멈췄어요. 강화 또는 새 타워를 고르세요':paused?'일시정지 · ▶ 버튼으로 재개':wave?(wave.delay>0?'붉은 길을 따라 적이 옵니다. 경로에 타워를 지으세요':danger?'적이 본진에 도착했습니다! 본진 타워를 강화하세요':'붉은 길의 적을 자동 공격합니다 · 남은 적 '+count+'기'):now<until?latest:g.ready?'새 연구가 열렸습니다. 연구 버튼을 누르세요':idle?'파란 + 땅에 타워를 짓거나 사거리를 늘리세요':g.land===1?'첫 타워가 자동 공격합니다. 체력이 0이 되면 점령합니다':g.land<3?'3지역을 확보하면 적이 몰려옵니다':'본진을 지키면서 '+(g.goal-g.land)+'곳을 더 점령하세요'
 const sig=JSON.stringify([sel,stage,g.ready,s.phase,t,g.land,g.price,s.wave?.id,can(g.price),a&&a.map((_,k)=>can(rank(a)===4?g.masteryCost(t,k):g.cost(t,k))),idle],(k,v)=>k==='cd'?undefined:v)
 if(sig===prev)return
 prev=sig
 let name=free?'본진을 세우세요':a?titles[rank(a)]+' · 최대 초당 '+(st.power*st.targets/st.period).toFixed(1):t?.ours?'전초 기지':g.fort(sel)?'요새':'미점령 지역'
 let desc=a?'공격 '+st.power+' × '+st.targets+' · '+st.period.toFixed(2)+'초 · 사거리 '+st.range+'칸':free?'지도에서 다른 시작 지역도 고를 수 있습니다':t?.ours?'타워를 지으면 주변을 자동으로 공격합니다':'남은 체력 '+g.hp(sel)+' · 아군 사거리 안에서 자동 공격'
 $('info').innerHTML='<img src="art/helm.png"><div><small>'+at+'</small><h2>'+name+'</h2><small>'+desc+'</small></div>'
 const box=$('actions');box.replaceChildren()
 function add(label,sub,price,fn,bright=false){
  const b=document.createElement('button');b.innerHTML='<span>'+label+(sub?'<small>'+sub+'</small>':'')+'</span><b>'+(price===Infinity?'MAX':price==null?'›':price+' G')+'</b>'
  b.disabled=price!=null&&!can(price);if(bright)b.className='buy'
  b.onclick=()=>{fn();save();prev='';panel()};box.append(b)
 }
 let tip='본진을 지키고 '+g.goal+'곳을 점령한 뒤 최종 보스를 막으세요.'
 if(won){add('새 전장 선택','',null,menu,true);tip='점령 '+g.land+'곳 · 처치 '+s.kills+'기 · 웨이브 '+s.waves}
 else if(free)add(at+'에 무료 건설','공격력 2 · 2.5초마다 자동 공격',0,()=>{g.build(sel);focus(sel)},true)
 else if(a){
  const next=rank(a),left=3-a.reduce((n,m)=>n+m,0)%3
  tip=next===4?'최종 진화 완료 · 공격력 2배':left+'회 강화하면 '+titles[next+1]+' 진화 · '+['','공격 속도 증가','동시 공격 2곳','공격력 2배'][next]
  if(next===4){
   tip='황금 궁전 · 골드가 있으면 계속 강화할 수 있습니다.'
   for(let k=0;k<3;k++)add(['화력','시야','무역'][k]+' +'+(t.master?.[k]||0),['공격력 +'+(g.has(11,0)?8:4),'사거리 +1칸','수입 +1.5 G/초'][k],g.masteryCost(t,k),()=>g.master(sel,k))
  }else for(let k=0;k<3;k++){
   let q=a.slice();q[k]++;let n=g.stats({...t,a:q})
   add(['공격력','공격 속도','사거리'][k]+' '+a[k]+'/3',a[k]===3?'최대 강화':[st.power+' → '+n.power,st.period.toFixed(2)+' → '+n.period.toFixed(2)+'초',st.range+' → '+n.range+'칸'][k],g.cost(t,k),()=>{g.up(sel,k);msg(at+' 강화 완료')})
  }
  const front=Object.values(s.tiles).filter(v=>v.ours&&!v.a).sort((a,b)=>Number(g.map.nb[b.id].some(i=>!s.tiles[i]?.ours))-Number(g.map.nb[a.id].some(i=>!s.tiles[i]?.ours)))[0]
  if(front)add(cells[front.id].name[0]+'에 새 타워',choice?'강화 대신 영토 확장':'',g.price,()=>{g.build(front.id);focus(front.id)},true)
 }else{
  if(t?.ours)add('여기에 타워 건설','주변 자동 공격 · 반격 방어',g.price,()=>g.build(sel),true)
  add('기존 타워 강화','',null,()=>focus(g.towers.reduce((u,v)=>Math.hypot(cells[u.id].x-x,cells[u.id].y-y)<Math.hypot(cells[v.id].x-x,cells[v.id].y-y)?u:v).id))
 }
 $('tip').textContent=tip
}
function lab(){
 const n=s.study.length
 $('content').innerHTML='<h2>왕국 연구 · '+n+'/12</h2><p>최고 영토 기록에 따라 열립니다. 단계마다 둘 중 하나를 무료로 고르면 이번 판 내내 적용됩니다.</p><div id="choices"></div><div id="road"></div>'
 if(g.ready)tech[n].forEach(([title,desc],v)=>{
  let b=document.createElement('button');b.innerHTML='<span>'+title+'<small>'+desc+'</small></span>';b.className=v?'':'buy'
  b.onclick=()=>{if(g.learn(n,v)){dlg.close();save();msg(title+' 연구 완료');panel()}}
  $('choices').append(b)
 })
 $('road').innerHTML=tech.map((pair,i)=>'<div class="'+(i<n?'done':i===n?'next':'')+'">'+(i+1)+' · '+(i<n?'✓ '+pair[s.study[i]][0]+' '+pair[s.study[i]][1]:g.threshold(i)+'곳　'+pair[0][0]+' / '+pair[1][0])+'</div>').join('')
 dlg.showModal();dlg.scrollTop=0
}
$('tech').onclick=lab
function menu(){
 $('content').innerHTML='<h2>전장 선택</h2><select id="region">'+Object.entries(MODES).map(([k,v])=>'<option value="'+k+'" '+(k===s.key?'selected':'')+'>'+v[0]+'</option>').join('')+'</select><p>새로 시작하면 현재 타워와 영토가 초기화됩니다.</p><button class="buy" id="new">새로 시작</button><a href="classic.html">기존 전투 · 친구 대전</a>'
 $('new').onclick=()=>{start($('region').value);dlg.close()};dlg.showModal()
}
$('menu').onclick=menu
$('help').onclick=()=>{
 $('content').innerHTML='<h2>타워 정복전</h2><p>① 원하는 지역을 눌러 무료 타워를 세우세요. 주황색 테두리는 자동 공격 대상입니다.</p><p>② 점령한 땅마다 초당 수입이 늘어납니다. 파란 + 땅에 타워를 짓거나 기존 타워를 눌러 강화하세요. 사거리는 아군 땅을 거쳐 이어집니다.</p><p>③ 강화 3회마다 진화합니다. 성채는 공격이 빨라지고 왕성은 두 곳을 공격합니다. 황금 궁전은 공격력이 두 배입니다.</p><p>④ 3곳 점령 후 14초 뒤 침공 경로가 나타납니다. 적은 붉은 길을 따라 본진으로 이동합니다. 일반 적이 통과하면 ♥ 1개, 보스는 3개를 잃습니다. 0이 되면 패배합니다.</p><p>⑤ 75%를 점령하고 마지막 웨이브를 버티면 승리합니다. 연구는 12단계입니다. 황금 궁전에서 반복 강화가 열립니다.</p><p>초당 화력은 공격력 × 동시 공격 수 ÷ 공격 간격으로 계산한 최대치입니다. 적의 이동과 남은 체력에 따라 실제 피해는 달라집니다.</p><p>◎ 본진 이동 · 전체 지도에서 지역을 누르면 확대됩니다. 진행 상황은 이 기기에 자동 저장됩니다.</p>'
 dlg.showModal()
}
$('close').onclick=()=>dlg.close()
$('pause').onclick=()=>paused=!paused
$('speed').onclick=()=>speed=speed===1?2:speed===2?.5:1
$('plus').onclick=()=>zoom(1.3);$('minus').onclick=()=>zoom(.75);$('fit').onclick=fit;$('home').onclick=()=>focus(s.start)
$('wave').onclick=()=>{if(s.wave){
 const path=s.wave.path.map(i=>cells[i]),xs=path.map(a=>a.x),ys=path.map(a=>a.y)
 x=(Math.min(...xs)+Math.max(...xs))/2;y=(Math.min(...ys)+Math.max(...ys))/2
 z=Math.min(8,w/(Math.max(...xs)-Math.min(...xs)+32),h/(Math.max(...ys)-Math.min(...ys)+44));sel=s.wave.id
}}
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,x,y]}
canvas.onpointermove=e=>{
 if(!drag)return
 const [l,t,r,b]=g.map.bounds
 x=clamp(drag[2]-(e.clientX-drag[0])/z,l,r);y=clamp(drag[3]-(e.clientY-drag[1])/z,t,b)
}
canvas.onpointercancel=()=>drag=null
canvas.onpointerup=e=>{
 if(!drag)return
 const moved=Math.hypot(e.clientX-drag[0],e.clientY-drag[1]);drag=null
 if(moved>6)return
 let best=10,id
 for(let i of g.map.ids){
  let d=Math.hypot((e.offsetX-w/2)/z+x-cells[i].x,(e.offsetY-h/2)/z+y-cells[i].y)
  if(d<best){best=d;id=i}
 }
 if(id!=null){sel=id;if(z<3)focus(id)}
}
canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.12:.9)}
new ResizeObserver(resize).observe(canvas);window.onresize=resize;window.onpagehide=save
document.onvisibilitychange=()=>{if(document.hidden){save();if(s.phase==='play')paused=true}}
start(old?.key||'asia',old)
let last=0,saved=0
function frame(time){
 now=time;let dt=last?Math.min(.6,(time-last)/1000):0;last=time
 if(!paused&&!dlg.open&&!document.hidden)for(let left=dt*speed;left>0;left-=.1)g.step(Math.min(.1,left))
 for(let [kind,id,from,n,pos,path] of g.events.splice(0)){
  fx.push({born:now,id,from,point:path?spot(pos,path):null,txt:kind==='hit'?'−'+n:({take:'점령!',wave:'침공!',lost:'본진 피해',safe:'방어!',secured:'확보!'})[kind]})
  if(kind==='take'){if(s.phase==='choice')focus(s.start);msg(cells[id].name[0]+' 점령 · +'+(s.phase==='choice'?30:g.reward)+' G');save()}
  if(kind==='wave'&&(s.waves===1||s.wave?.final))$('wave').onclick()
  if(kind==='lost'||kind==='safe')msg(kind==='lost'?'본진 피해!':'방어 성공 · +'+g.defense+' G')
 }
 if(now-saved>2000){save();saved=now}
 scene();panel();requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
