import {palette,render} from './citadels.mjs?v=3'
import {stats} from './siege.mjs'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const houses=[0,1,2,3,4,5]
export function paint(p){return palette[p<0?6:houses[p]]}
export function landPath(data){
 const p=new Path2D()
 for(const a of data){p.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);p.closePath()}
 return p
}
function line(c,a,b,color,width){
 c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function oval(c,x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
function gradient(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');oval(c,x,y,r,r,g)
}
function face(x,y,places){
 let a=[[-180,-84],[180,-84],[180,60],[-180,60]]
 for(const [,,u,v] of places){
  if(x===u&&y===v)continue
  let next=[]
  const f=p=>(p[0]-(u+x)/2)*(u-x)+(p[1]-(v+y)/2)*(v-y)
  for(let n=0;n<a.length;n++){
   const p=a[n],q=a[(n+1)%a.length],b=f(p),d=f(q)
   if(b<=0)next.push(p)
   if((b>0)!==(d>0)){let t=b/(b-d);next.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}
  }
  a=next
 }
 const path=new Path2D();for(const p of a)path.lineTo(...p);path.closePath();return path
}
export class Globe{
 constructor(canvas,places,land,select){
  this.canvas=canvas;this.c=canvas.getContext('2d');this.places=places;this.land=land;this.sparks=[]
  this.faces=places.map(([,,x,y])=>face(x,y,places))
  const resize=()=>{
   let w=this.w=canvas.clientWidth,h=this.h=canvas.clientHeight,r=Math.min(devicePixelRatio,2.25)
   canvas.width=w*r;canvas.height=h*r;this.c.setTransform(r,0,0,r,0,0)
   this.fit=Math.min((w-26)/360,(h-20)/148)
   if(this.whole)this.overview()
   else this.z=clamp(this.z||10,this.fit,21)
  }
  resize();new ResizeObserver(resize).observe(canvas)
  const touches=new Map();let start,gap
  const spread=()=>{let [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.onpointerdown=e=>{
   touches.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId)
   if(touches.size===1)start=[e.x,e.y,this.x,this.y]
   else{gap=[spread(),this.z];start=null}
  }
  canvas.onpointermove=e=>{
   if(!touches.has(e.pointerId))return
   touches.set(e.pointerId,e)
   if(touches.size===2){this.whole=false;this.z=clamp(gap[1]*spread()/Math.max(1,gap[0]),this.fit,21);return}
   if(start){this.x=clamp(start[2]-(e.x-start[0])/this.z,-177,177);this.y=clamp(start[3]-(e.y-start[1])/this.z,-81,55)}
  }
  canvas.onpointercancel=e=>{touches.delete(e.pointerId);start=null}
  canvas.onpointerup=e=>{
   touches.delete(e.pointerId);if(!start||Math.hypot(e.x-start[0],e.y-start[1])>7)return
   let id=null,min=Infinity
   for(const [i,[x,y]] of this.screen.entries()){
    const d=Math.hypot(x-e.offsetX,y-e.offsetY-this.size*.22)
    if(d<min&&d<Math.max(18,this.size*.62)){min=d;id=i}
   }
   if(id!=null){if(this.z<5||e.offsetY<100||e.offsetY>this.h-60)this.center(id);select(id)}
  }
  canvas.onwheel=e=>{e.preventDefault();this.zoom(e.deltaY>0?.83:1.2)}
 }
 zoom(f){this.whole=false;this.z=clamp(this.z*f,this.fit,21)}
 center(i){
  this.whole=false;const [,,x,y]=this.places[i]
  this.x=x;this.y=y;this.z=clamp(Math.min(this.w/46,this.h/50),6.2,14)
 }
 overview(){this.whole=true;this.x=0;this.y=-11;this.z=this.fit}
 draw(g,selected,lang,now,blend=0){
  const c=this.c,z=this.z,w=this.w,h=this.h,pts=this.places,tiles=g.tiles
  const ox=w/2-this.x*z,oy=h/2-this.y*z+Math.min(14,z)
  const pos=this.screen=pts.map(([,,x,y])=>[ox+x*z,oy+y*z])
  const size=this.size=Math.min(129,z*9.3),tiny=z<4.4
  c.clearRect(0,0,w,h);c.lineJoin='round'
  c.save();c.translate(ox,oy);c.scale(z,z)
  for(let x=-180;x<=180;x+=10)line(c,[x,-110],[x,110],'#61bdf01d',.7/z)
  for(let y=-90;y<=90;y+=10)line(c,[-220,y],[220,y],'#61bdf01d',.7/z)
  for(const [width,col] of [[12,'#3180aa1f'],[6,'#49b9cf37'],[2,'#90cbd9b3']]){
   c.strokeStyle=col;c.lineWidth=width/z;c.stroke(this.land)
  }
  c.save();c.clip(this.land)
  c.fillStyle='#39687a';c.fillRect(-180,-90,360,180)
  for(const t of tiles){
   const f=this.faces[t.id],p=t.p
   if(p>=0||t.id===selected){c.fillStyle=p>=0?paint(p)[1]+'a8':'#ebd18970';c.fill(f)}
   c.strokeStyle='#0c24397a';c.lineWidth=1/z;c.stroke(f)
  }
  c.restore();c.restore()
  const t=tiles[selected],front=new Set(t.p===0?g.range(t):g.sources(selected).map(u=>u.id))
  const possible=new Set(tiles.filter(t=>t.p===0).flatMap(t=>g.range(t)))
  if(!tiny)for(let i=0;i<pts.length;i++)for(let j of pts[i][4])if(j>i){
   const a=pos[i],b=pos[j],ours=tiles[i].p===0&&tiles[j].p===0
   if(Math.abs(pts[i][2]-pts[j][2])>180){
    line(c,a,[a[0]+(a[0]>ox?1:-1)*36*z,a[1]],'#9bcdd5',1)
    line(c,b,[b[0]+(b[0]>ox?1:-1)*36*z,b[1]],'#9bcdd5',1);continue
   }
   c.setLineDash(ours?[]:[3,5])
   line(c,a,b,ours?'#71f2ff91':'#b4d7da68',ours?2.3:1.2);c.setLineDash([])
  }
  for(const i of front){
   if(Math.abs(pts[i][2]-pts[selected][2])>180)continue
   c.setLineDash([6,6]);c.lineDashOffset=(t.p===0?-1:1)*now/70
   line(c,pos[selected],pos[i],'#ffe39bba',tiny?1:2);c.setLineDash([]);c.lineDashOffset=0
  }
  const visible=tiles.filter(t=>{const [x,y]=pos[t.id];return x>-size&&x<w+size&&y>-size&&y<h+size})
  visible.sort((a,b)=>a.id===selected?1:b.id===selected?-1:pos[a.id][1]-pos[b.id][1])
  for(const u of visible){
   const i=u.id,[x,y]=pos[i],col=paint(u.p),on=selected===i,focus=g.s.focus===i,owned=u.p>=0
   if(tiny){
    let r=Math.max(2.2,Math.min(8,z*1.65))
    oval(c,x,y,r+1.3,r+1.3,on?'#fff':'#102031')
    oval(c,x,y,r,r,owned?col[1]:u.p<0&&possible.has(i)?'#ffde7f':'#9ca8af')
    if(u.home){c.fillStyle=col[0];c.fillRect(x-2,y-r*2,4,2*r)}
    continue
   }
   const scale=(owned?u.home?1:.87:.7)*size
   c.save();c.translate(x,y)
   if(on||focus||u.home){
    const glow=focus?'#ff7755':on?'#ffd775':col[0]
    gradient(c,0,-scale*.24,scale*.77,glow+'55')
    c.strokeStyle=glow;c.lineWidth=2.3;c.beginPath();c.ellipse(0,0,scale*.43+Math.sin(now/260)*2,scale*.155,0,0,Math.PI*2);c.stroke()
   }
   oval(c,0,3,scale*.37,scale*.145,'#0817298c')
   oval(c,0,0,scale*.36,scale*.13,owned?col[2]:'#596271')
   if(!owned)c.globalAlpha=front.has(i)||possible.has(i)?1:.78
   const icon=render(u.kind,owned?houses[u.p]:6,u.level>=4?3:u.level>=2?2:1,false)
   c.drawImage(icon,-scale/2,-scale*.979,scale,scale*308/240)
   c.globalAlpha=1
   const r=clamp(scale*.44,24,55),bh=owned?6:4,yy=scale*.065
   c.fillStyle='#101925';c.beginPath();c.roundRect(-r/2-1,yy-1,r+2,bh+2,3);c.fill()
   c.fillStyle=owned?col[0]:'#ddd8bb';c.fillRect(-r/2,yy,r*u.hp/g.max(u),bh)
   if(owned){
    c.fillStyle='#102039';c.beginPath();c.arc(-r/2,yy+bh/2,8,0,Math.PI*2);c.fill();c.fillStyle=col[0];c.textAlign='center';c.font='bold 11px system-ui';c.fillText(u.level,-r/2,yy+bh/2+3.8)
   }
   const crowded=visible.some(v=>v.id!==i&&Math.abs(pos[v.id][0]-x)<size*.68&&pos[v.id][1]>y&&pos[v.id][1]-y<size*1.35)
   if((!crowded||on||focus)&&(on||focus||front.has(i)||owned||z>8)){
    const text=pts[i][lang]
    c.textAlign='center';c.font='bold '+clamp(z*1.42,11,15)+'px system-ui'
    c.lineWidth=3.6;c.strokeStyle='#0e1e33';c.strokeText(text,0,yy+22,size*1.02)
    c.fillStyle=on||focus?'#ffe291':'#fff9e8';c.fillText(text,0,yy+22,size*1.02)
   }
   if(on||focus){
    const top=-scale*.94+Math.sin(now/220)*3
    c.fillStyle=focus?'#ff7755':'#ffd066';c.beginPath();c.moveTo(-7,top-5);c.lineTo(7,top-5);c.lineTo(0,top+3);c.fill()
   }
   c.restore()
  }
  for(const m of g.s.shots){
   if(m.dot||g.s.turn<m.born)continue
   const a=pos[m.a],b=pos[m.b],f=(g.s.turn-m.born+blend)/(m.due-m.born)
   if(Math.abs(pts[m.a][2]-pts[m.b][2])>180){
    const from=f<.5?a:b,sgn=from[0]<ox?-1:1
    const px=from[0]+sgn*(f<.5?f:1-f)*z*60,py=from[1]-size*.4
    gradient(c,px,py,12,paint(m.p)[0]+'dd');oval(c,px,py,3,3,'#fff8df');continue
   }
   const arc=m.manual?0:(m.k===1?0:m.k===2?1.35:.65)*Math.min(size,Math.hypot(b[0]-a[0],b[1]-a[1])*.34)
   const at=k=>[a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])-size*(.62-.32*k)-arc*Math.sin(k*Math.PI)]
   const [x,y]=at(f),color=palette[[0,4,1][m.k]]
   if(m.manual){line(c,at(0),at(f),"#ffbc4277",9);line(c,at(0),at(f),"#fff5b0",3);gradient(c,x,y,26,"#ffab43ed")}
   if(m.k===1&&!tiny){line(c,at(0),at(f),"#aa55ff88",6);line(c,at(0),at(f),"#fff0ff",1.6)}
   if(m.k===2&&!tiny){gradient(c,x,y,23,"#ff6c22ff");oval(c,x,y,7,7,"#ffae22")}
   for(let j=0;j<5;j++)line(c,at(Math.max(0,f-j*.04)),at(Math.max(0,f-(j+1)*.04)),color[1]+['ee','bd','99','55','33'][j],Math.max(1,(6-j)*size/110))
   gradient(c,x,y,size*.14,color[0]+'dd');oval(c,x,y,tiny?1.5:4,tiny?1.5:4,'#fff8df')
  }
  this.sparks=this.sparks.filter(e=>now-e.born<800)
  if(!tiny)for(const e of this.sparks){
   const f=(now-e.born)/800,[x,y]=pos[e.i],r=size*(.1+.36*f)
   c.save();c.translate(x,y-size*.34);c.globalAlpha=1-f
   if(e.manual||e.type==="tap"){const q=Math.min(1,f*3);c.globalAlpha=1-q;c.lineWidth=4*(1-q)+1;c.strokeStyle=e.manual?"#fff197":"#fff";c.beginPath();c.arc(0,0,size*(.13+.44*q),0,Math.PI*2);c.stroke();if(e.type==="tap"){c.restore();continue}gradient(c,0,0,size*.58,"#ffdfa6ef");c.globalAlpha=1-f;c.scale(1.35,1.35)}
   if(e.type==="up"||e.type==="take"){c.lineWidth=4*(1-f);c.strokeStyle="#ffe596";c.beginPath();c.ellipse(0,size*(.36-f*.9),size*(.32+.25*f),size*.16,0,0,Math.PI*2);c.stroke()}
   for(let j=0;j<11;j++){const a=j*2.4;c.fillStyle=j%2?'#fff8c7':paint(e.p)[0];c.fillRect(Math.cos(a)*r,Math.sin(a)*r+f*f*19,3,3)}
   if(e.p===0){c.textAlign='center';c.font='bold 18px system-ui';c.fillStyle='#fff4a8';c.strokeStyle='#112037';c.lineWidth=3;c.strokeText(e.text,0,-f*43);c.fillText(e.text,0,-f*43)}
   c.restore()
  }
 }
}
