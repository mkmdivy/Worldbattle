import {level} from './frontier.mjs?v=4'
export const colors=['#68b7ff','#fa8374','#81d596','#ffbf53']
export const type=t=>t.state?[5,7,4][t.state.kind]:t.p<0?({farm:6,port:0,mine:3,hill:4,fort:5,city:1})[t.trait]:t.job?[0,5,7,2][t.job]:level(t)>2?2:4
const art={}
export async function loadArt(){
 await Promise.all(['town','dungeon'].map(async k=>{
  const im=art[k]=new Image();im.src='art/'+k+'.png';await im.decode()
 }))
}
function sprite(c,key,i,x,y,r){
 c.drawImage(art[key],i%12*16,Math.floor(i/12)*16,16,16,x-r/2,y-r/2,r,r)
}
const hex=new Path2D()
for(let i=0;i<6;i++)hex.lineTo(9.93*Math.cos(i*Math.PI/3-Math.PI/6),9.93*Math.sin(i*Math.PI/3-Math.PI/6))
hex.closePath()
const stamps=new Map()
function motif(t,capital,selected){
 const v=t.state?'state'+t.state.kind:capital?'castle':t.p>=0?'tower'+t.job:t.trait
 const key=[v,t.p,selected,t.id%5,Math.min(3,level(t))].join()
 if(stamps.has(key))return stamps.get(key)
 const cn=document.createElement('canvas');cn.width=64;cn.height=56
 const c=cn.getContext('2d');c.imageSmoothingEnabled=false
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const ink='#242039',dark='#4c4a60',pale='#fff2ca',tint=colors[t.p]||'#ffcb48'
 const tree=(x,y,i=4,size=16)=>sprite(c,'town',i,x,y,size)
 function roof(x,y,w,h,top,face){
  for(let j=0;j<h;j++){const d=Math.floor(w*j/h)
   box(x-d-1,y+j,d*2+3,1,ink);box(x-d,y+j,2*d+1,1,top);box(x-d,y+j,d+1,1,face)}
  box(x-w,y+h,w*2+1,1,ink)
 }
 function keep(x,y,w,h,spike){
  box(x-w-1,y-h,2*w+3,h,ink);box(x-w,y-h+1,w*2+1,h-2,'#848195');box(x-w,y-h+1,w+2,h-2,'#ded5ba')
  box(x-w,y-h+1,2,h-2,pale)
  box(x-1,y-h+4,2,4,ink);box(x+3,y-h+4,1,4,ink)
  if(spike)roof(x,y-h-w-2,w+1,w+3,dark,tint)
  else for(let j=-w;j<=w;j+=4){box(x+j-1,y-h-3,4,5,ink);box(x+j,y-h-2,2,4,'#eee4c9')}
 }
 function house(x,y,w){
  box(x-w,y-8,w*2,9,ink);box(x-w+1,y-7,w*2-2,7,'#ffdea6');box(x-2,y-5,3,5,'#69423a')
  roof(x,y-15,w+2,8,'#a8413f','#fc8450')
 }
 for(let j=0;j<4;j++)box(9+j*2,39+j,46-j*4,1,'#28443a5c')
 tree(10,33,t.id%2?4:5);tree(52,32,4);tree(48,38,5,12)
 if(v==='castle'||v==='state0'||v==='tower1'){
  keep(32,38,8,21,true);keep(19,40,5,15,true);keep(45,40,5,15,true);keep(31,42,8,11,false)
  box(28,36,7,6,ink);box(29,35,5,1,ink)
 }else if(v==='mine'||v==='hill'){
  for(const [x,y,w,h] of [[22,39,12,17],[40,39,13,22],[30,40,15,27]]){
   for(let j=0;j<h;j++){let d=Math.floor(j*w/h)
    box(x-d-1,y-h+j,d*2+3,1,dark);box(x-d,y-h+j,d+1,1,j<9?'#fffbd7':'#9b95a1')
    if(j<6)box(x,y-h+j,d+1,1,'#c4cfe4')
   }
  }
  if(v==='mine'){box(21,29,19,12,ink);box(19,28,23,3,'#c4874f');box(21,31,3,10,'#85502d');box(37,31,3,10,'#85502d');sprite(c,'town',57,39,37,14)}
 }else if(v==='city'||v==='state1'||v==='tower2'||v==='port'){
  house(23,36,8);house(39,32,7);house(34,42,8)
  if(v==='port'){box(12,40,37,4,'#4888cb');box(18,42,6,1,pale);box(38,40,5,1,pale)}
  if(v==='state1')sprite(c,'dungeon',89,32,36,21)
 }else if(v==='farm'){
  for(let j=0;j<4;j++)box(16+j*4,35+j*2,23,2,j%2?'#b87837':'#ffce51')
  tree(18,28,5,18);tree(28,25,4,20);house(39,36,6)
 }else if(v==='fort'){keep(29,40,9,17,false);box(26,35,6,6,ink)}
 else{
  keep(32,41,7,18+Math.min(5,level(t)),true)
  if(level(t)>2)keep(21,41,5,12,true)
  if(v==='state2')sprite(c,'dungeon',97,22,35,16)
 }
 if(t.p>=0||t.state||selected){box(42,8,1,16,ink);box(43,8,11,7,ink);box(43,9,10,5,tint);box(53,10,3,5,ink);box(53,11,2,3,tint)}
 stamps.set(key,cn);return cn
}
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
export class Chart{
 constructor(el,game,select,name){
  this.el=el;this.c=el.getContext('2d');this.game=game;this.name=name;this.fx=[]
  const resize=()=>{const d=Math.min(2,devicePixelRatio);this.w=el.clientWidth;this.h=el.clientHeight;el.width=this.w*d;el.height=this.h*d;this.c.setTransform(d,0,0,d,0,0)}
  resize();new ResizeObserver(resize).observe(el)
  const touches=new Map()
  let anchor,initial
  const gap=()=>{let [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  el.onpointerdown=e=>{
   el.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)
   if(touches.size===1)anchor=[e.x,e.y,this.x,this.y]
   else{anchor=null;initial=[gap(),this.z]}
  }
  el.onpointermove=e=>{
   if(!touches.has(e.pointerId))return
   touches.set(e.pointerId,e)
   if(touches.size===2){this.z=clamp(initial[1]*gap()/Math.max(1,initial[0]),.45,14);return}
   if(!anchor)return
   const [l,t,r,b]=game().map.bounds
   this.x=clamp(anchor[2]-(e.x-anchor[0])/this.z,l,r)
   this.y=clamp(anchor[3]-(e.y-anchor[1])/this.z,t,b)
  }
  el.onpointercancel=e=>{touches.delete(e.pointerId);anchor=null}
  el.onpointerup=e=>{
   touches.delete(e.pointerId)
   if(!anchor||Math.hypot(e.x-anchor[0],e.y-anchor[1])>6)return
   let x=this.x+(e.offsetX-this.w/2)/this.z,y=this.y+(e.offsetY-this.h/2)/this.z,best=10,i
   for(let id of game().map.ids){let a=game().w.cells[id],d=Math.hypot(a.x-x,a.y-y);if(d<best){best=d;i=id}}
   if(i!=null){if(this.z<3.6)this.focus(i);select(i)}
  }
  el.onwheel=e=>{e.preventDefault();this.zoom(e.deltaY<0?1.13:.88)}
 }
 zoom(f){this.z=clamp(this.z*f,.45,14)}
 focus(i){let a=this.game().w.cells[i];this.x=a.x;this.y=a.y;this.z=clamp(Math.min(this.w/76,this.h/76),3.65,9);this.y+=Math.min(12,this.h*.119/this.z);if(this.w>this.h*1.6&&this.h<470)this.x+=this.w*.16/this.z;else if(this.w>700&&i===126)this.x-=this.w*.09/this.z}
 fit(){
  let [l,t,r,b]=this.game().map.bounds
  this.z=Math.min(this.w*.92/(r-l+14),this.h*.60/(b-t+25));this.x=(r+l)/2;this.y=(b+t)/2+this.h*.106/this.z
 }
 draw(now,sel,peek){
  const g=this.game(),s=g.s,c=this.c,z=this.z,tiles=g.tiles,cells=g.w.cells,base=tiles[sel],reachable=new Set()
  if(base.p===0){
   const t=peek?{...base,up:base.up.map((v,k)=>v+Number(k===peek-1))}:base
   for(const path of g.routes(t,g.me))reachable.add(path.at(-1))
  }else if(s.phase==='aim')for(const j of g.map.nb[s.start])reachable.add(j)
  const vis=g.map.ids.filter(i=>Math.abs(cells[i].x-this.x)<this.w/(2*z)+12&&Math.abs(cells[i].y-this.y)<this.h/(2*z)+14)
  c.imageSmoothingEnabled=false;c.clearRect(0,0,this.w,this.h);c.save();c.translate(this.w/2,this.h/2);c.scale(z,z);c.translate(-this.x,-this.y)
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  function line(a,b,col,w){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function label(msg,x,y,r,col='#fffef1',bg='#1b233c'){
   c.font=r+'px Pixel, Jua, sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=.52;c.strokeStyle=bg;c.strokeText(msg,x,y);c.fillStyle=col;c.fillText(msg,x,y)
  }
  for(let j=Math.floor((this.y-this.h/z/2)/6);j<=(this.y+this.h/z/2)/6;j++)
   for(let k=Math.floor((this.x-this.w/z/2)/10);k<=(this.x+this.w/z/2)/10;k++){
    let x=k*10+(j%2)*5+2*Math.cos(k*48+j*28),y=j*6+Math.sin(k*57+j*91)
    const col=Math.cos(k*2+j*87+now/1500)>.55?'#a1f4ecac':'#296fa56e'
    rect(x,y,1.8,.22,col);rect(x+.9,y+.29,1.4,.22,col)
   }
  for(const [d,stroke,col] of [[1.1,3.8,'#50c6d6'],[1,2,'#a3eee3'],[1.1,.5,'#223b60'],[.76,.18,'#875751'],[.4,.18,'#b08762']])for(const i of vis){
   let a=cells[i];c.save();c.translate(a.x,a.y+d);c.strokeStyle=col;c.lineWidth=stroke;c.stroke(hex);c.fillStyle=col;c.fill(hex);c.restore()
  }
  for(const i of vis){
   let a=cells[i]
   for(let j of g.map.nb[i])if(Math.hypot(a.x-cells[j].x,a.y-cells[j].y)>19){c.setLineDash([.44,.9]);line(a,cells[j],'#c7fcf8',.36);c.setLineDash([])}
  }
  for(const i of vis){
   const a=cells[i],t=tiles[i],cap=g.capital(t),picked=sel===i,target=g.me?.target===i
   c.save();c.translate(a.x,a.y)
   c.fillStyle=t.state?'#ffcd68':colors[t.p]||['#a3ce77','#e6bb77','#bedacf','#72bd77'][a.ground]
   c.fill(hex)
   c.save();c.clip(hex)
   for(let n=0;n<27;n++){
    let x=Math.sin(23*i+n*132)*8,y=Math.cos(47*i+n*16)*8
    rect(x,y,.5,.21,n%2?'#fff7b363':'#31494c25')
    if(n%4===0)rect(x+.2,y-.2,.22,.21,'#23432326')
   }
   c.restore()
   c.lineWidth=.2;c.strokeStyle='#25374966';c.stroke(hex)
   c.scale(.965,.965);c.strokeStyle='#fff9ae6b';c.stroke(hex)
   if(t.p>=0||t.state||picked||target||reachable.has(i)){
    c.lineWidth=picked||target?.66:.43;c.strokeStyle=picked?'#fff6aa':target?'#ff4c42':reachable.has(i)?'#fffbe7':t.state?'#a65c32':'#17405f';c.stroke(hex)
   }
   if(z>2.65||cap||t.state||picked){
    const stamp=motif(t,cap||!g.me&&picked,picked)
    c.drawImage(stamp,-7.3,-7.8,14.6,12.78)
    const name=this.name(i),latin=/^[A-Za-z]/.test(name)
    label(name,0,5.6,latin?Math.min(3.65,38/name.length):Math.min(2.65,16/name.length),picked?'#ffef9e':'#fffef7')
    if(g.me||!picked){
     rect(-2.3,-8.25,4.6,3,'#22223f');rect(-2.65,-7.9,5.3,2.28,'#22223f')
     label(g.defend(t),0,-5.84,2.8,t.state?'#ffdc62':'#fff')
    }
    if(t.p>=0)label('L'+level(t),4.4,1.65,2.4,'#ffec97')
   }else if(t.p>=0){rect(-1.5,-1.5,3,3,'#ffffffaa')}
   if(picked){const y=-10.3+Math.sin(now/280)*.48;c.fillStyle='#ffe071';c.strokeStyle='#534425';c.lineWidth=.32;c.beginPath();c.moveTo(-1.6,y-2);c.lineTo(1.6,y-2);c.lineTo(0,y);c.closePath();c.fill();c.stroke()}
   c.restore()
  }
  for(const m of s.army){
   let f=Math.min(.999,m.age/m.duration)*(m.path.length-1),k=Math.floor(f),a=cells[m.path[k]],b=cells[m.path[k+1]],p=f-k
   c.setLineDash([.7,.65]);line(a,b,colors[m.p],.75);c.setLineDash([])
   c.save();c.translate(a.x+(b.x-a.x)*p,a.y+(b.y-a.y)*p)
   c.save();if(b.x<a.x)c.scale(-1,1)
   sprite(c,'dungeon',[97,98,112,99][m.p],0,-1+Math.sin(now/72)*.32,7.2);c.restore()
   label(m.n,0,3.5,2.35,colors[m.p]);c.restore()
  }
  for(const e of g.events.splice(0))this.fx.push({e,born:now})
  this.fx=this.fx.filter(o=>now-o.born<640)
  for(const {e:[kind,i,j],born} of this.fx){
   const a=cells[i],f=(now-born)/640;c.globalAlpha=1-f
   if(kind==='shot'){
    const b=cells[j],p=Math.min(1,f*2.7),v=Math.max(0,p-.23)
    const at=q=>({x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q-Math.sin(q*Math.PI)*4})
    const dot=at(p);line(at(v),dot,'#ffe458',.6);rect(dot.x-.62,dot.y-.62,1.24,1.24,'#fff8d2')
   }else if(kind==='take'||kind==='upgrade'){
    for(let n=0;n<12;n++){
     let theta=Math.PI*n/6,rad=3+8*f
     rect(a.x+Math.cos(theta)*rad,a.y+Math.sin(theta)*rad+3*f*f,1-.48*f,1-.48*f,n%2?'#ffde64':'#fffaba')
    }
    label(kind==='take'?'+9 G':'Lv.'+level(tiles[i]),a.x,a.y-5-8*f,3.8,'#ffec85')
   }
   else{c.strokeStyle=kind==='take'?colors[j]:'#fff';c.lineWidth=.7;c.beginPath();c.arc(a.x,a.y,4+10*f,0,7);c.stroke()}
  }
  c.restore()
 }
}
