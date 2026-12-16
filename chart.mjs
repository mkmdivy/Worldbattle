import {level} from './frontier.mjs?v=4'
export const colors=['#68b7ff','#fa8374','#81d596','#ffbf53']
export const type=t=>t.state?[5,7,4][t.state.kind]:t.p<0?({farm:6,port:0,mine:3,hill:4,fort:5,city:1})[t.trait]:t.job?[0,5,7,2][t.job]:level(t)>2?2:4
const art={}
export async function loadArt(){
 await Promise.all(['cities','towns','run','ground'].map(async k=>{
  let im=art[k]=new Image();im.src='art/'+k+'.webp';await im.decode()
 }))
}
function sprite(c,key,i,n,x,y,r){
 let im=art[key],u=im.width/n,v=im.height/n
 c.drawImage(im,i%n*u+1,Math.floor(i/n)*v+1,u-2,v-2,x-r/2,y-r/2,r,r)
}
const hex=new Path2D()
for(let i=0;i<6;i++)hex.lineTo(9.92*Math.cos(i*Math.PI/3-Math.PI/6),9.92*Math.sin(i*Math.PI/3-Math.PI/6))
hex.closePath()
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
 focus(i){let a=this.game().w.cells[i];this.x=a.x;this.y=a.y;this.z=clamp(Math.min(this.w/80,this.h/81),3.7,8.5)}
 fit(){
  let [l,t,r,b]=this.game().map.bounds
  this.z=Math.min(this.w/(r-l+14),this.h/(b-t+25));this.x=(r+l)/2;this.y=(b+t)/2
 }
 draw(now,sel,peek){
  const g=this.game(),s=g.s,c=this.c,z=this.z,tiles=g.tiles,cells=g.w.cells,base=tiles[sel],reachable=new Set()
  if(base.p===0){
   const t=peek?{...base,up:base.up.map((v,k)=>v+Number(k===peek-1))}:base
   for(const path of g.routes(t,g.me))reachable.add(path.at(-1))
  }else if(!g.me||s.phase==='aim')for(const j of g.map.nb[s.start])reachable.add(j)
  const vis=g.map.ids.filter(i=>Math.abs(cells[i].x-this.x)<this.w/(2*z)+12&&Math.abs(cells[i].y-this.y)<this.h/(2*z)+14)
  c.clearRect(0,0,this.w,this.h);c.save();c.translate(this.w/2,this.h/2);c.scale(z,z);c.translate(-this.x,-this.y)
  function line(a,b,col,w){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function label(msg,x,y,r,col='#fffef1',bg='#163640'){
   c.font='bold '+r+'px system-ui, Jua, sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=.55;c.strokeStyle=bg;c.strokeText(msg,x,y);c.fillStyle=col;c.fillText(msg,x,y)
  }
  // Fine sea hatching, fixed to the map while panning.
  c.strokeStyle='#c1fffb30';c.lineWidth=.16;c.beginPath()
  for(let j=Math.floor((this.y-this.h/z/2)/7);j<=(this.y+this.h/z/2)/7;j++){
   for(let k=Math.floor((this.x-this.w/z/2)/14);k<=(this.x+this.w/z/2)/14;k++){
    let x=k*14+(j%2)*7,y=j*7+Math.sin(k*57+j*91)
    c.moveTo(x,y);for(let n=0;n<3;n++)c.quadraticCurveTo(x+n+0.5,y+.52,x+n+1,y)
   }
  }c.stroke()
  for(const i of vis){
   let a=cells[i];c.save();c.translate(a.x,a.y+.6);c.fillStyle='#153e46';c.fill(hex);c.strokeStyle='#c1e3cc99';c.lineWidth=.96;c.stroke(hex);c.restore()
   for(let j of g.map.nb[i])if(Math.hypot(a.x-cells[j].x,a.y-cells[j].y)>19){c.setLineDash([.5,.75]);line(a,cells[j],'#b3e1d7',.36);c.setLineDash([])}
  }
  for(const i of vis){
   const a=cells[i],t=tiles[i],cap=g.capital(t),picked=sel===i,target=g.me?.target===i
   c.save();c.translate(a.x,a.y)
   c.fillStyle=t.state?'#dca95e':colors[t.p]||['#c8d7a3','#e5c494','#c9dee0','#a4c696'][a.ground]
   c.fill(hex);c.save();c.clip(hex);c.globalAlpha=t.p<0?.29:.12
   const u=art.ground.width/2
   c.drawImage(art.ground,a.ground%2*u+i*37%160,Math.floor(a.ground/2)*u+i*11%160,u/2,u/2,-10,-10,20,20)
   c.restore()
   c.lineWidth=.2;c.strokeStyle='#5e756aa6';c.stroke(hex)
   if(t.p>=0||t.state||picked||target||reachable.has(i)){
    c.lineWidth=picked||target?.74:.38;c.strokeStyle=picked?'#fff39b':target?'#ff602b':reachable.has(i)?'#fffbe7':t.state?'#854819':'#17405f';c.stroke(hex)
   }
   if(z>2.65||cap||t.state||picked){
    if(t.p>=0||t.state||picked&&!g.me){
     sprite(c,'cities',cap?level(t)>=6?7:level(t)>=3?2:5:picked&&!g.me?5:type(t),3,0,-1,cap||picked?11.2:9.2)
    }else{
     let icon={farm:8,port:14,hill:10,mine:7,fort:5,city:2}[t.trait]
     sprite(c,'towns',icon,4,0,-1,7.4)
    }
    const name=this.name(i)
    label(name,0,5.75,Math.min(2.26,23/name.length),picked?'#ffef9e':'#fffef7')
    if(g.me||!picked){
     c.fillStyle=t.state?'#92440d':t.p<0?'#364839':t.p===0?'#164c88':'#643638'
     c.beginPath();c.roundRect(-3.1,-8.25,6.2,3.55,1.75);c.fill()
     label(g.defend(t),0,-5.7,2.1,'#fff',c.fillStyle)
    }
    if(t.p>=0)label('L'+level(t),4.4,1.65,1.8,'#ffec97')
   }else if(t.p>=0){c.fillStyle='#ffffff99';c.beginPath();c.arc(0,0,2,0,7);c.fill()}
   if(picked){const y=-10.3+Math.sin(now/280)*.48;c.fillStyle='#ffe071';c.strokeStyle='#534425';c.lineWidth=.32;c.beginPath();c.moveTo(-1.6,y-2);c.lineTo(1.6,y-2);c.lineTo(0,y);c.closePath();c.fill();c.stroke()}
   c.restore()
  }
  for(const m of s.army){
   let f=Math.min(.999,m.age/m.duration)*(m.path.length-1),k=Math.floor(f),a=cells[m.path[k]],b=cells[m.path[k+1]],p=f-k
   c.setLineDash([.7,.65]);line(a,b,colors[m.p],.75);c.setLineDash([])
   c.save();c.translate(a.x+(b.x-a.x)*p,a.y+(b.y-a.y)*p)
   c.save();if(b.x<a.x)c.scale(-1,1)
   sprite(c,'run',4*m.p+Math.floor(now/110)%4,4,0,-1,7.2);c.restore()
   label(m.n,0,3.5,2.35,colors[m.p]);c.restore()
  }
  for(const e of g.events.splice(0))this.fx.push({e,born:now})
  this.fx=this.fx.filter(o=>now-o.born<640)
  for(const {e:[kind,i,j],born} of this.fx){
   const a=cells[i],f=(now-born)/640;c.globalAlpha=1-f
   if(kind==='shot')line(a,cells[j],'#fff393',.7)
   else{c.strokeStyle=kind==='take'?colors[j]:'#fff';c.lineWidth=.7;c.beginPath();c.arc(a.x,a.y,4+10*f,0,7);c.stroke()}
  }
  c.restore()
 }
}
