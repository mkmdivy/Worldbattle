import {soldier,volley,clash,standard} from './parade.mjs?v=parade1'
import {beginGesture,moveGesture,armGesture,momentum,glide,pinch,HOLD} from './gestures.mjs?v=sprint1'
import {marchProgress,realms,dist} from './engine.mjs?v=front1'
export const TEAM=['#3486f4','#f35952','#29bb74','#ffb82c']
const EDGE=['#123d9c','#a32f3c','#107552','#b86015']
const LIGHT=['#8bcbff','#ff9d79','#98eda4','#ffe16f']
for(const color of ['9157ef','ec569c','0ec5c8','fb7930','738499','99cb23','af4755','6464eb','2ba9e8','f392b6','84754f','048780','c7a6fa','ca4380','76d8a1','d09451','ba6bdf','cdf051','735fa6','64894e']){
  TEAM.push('#'+color)
  const tint=(a,b)=>'#'+color.match(/../g).map(s=>Math.round(parseInt(s,16)*a+b).toString(16).padStart(2,'0')).join('')
  EDGE.push(tint(.54,0));LIGHT.push(tint(.62,96))
}
const shade=['#aad463','#e1b06a','#e5f3fc','#85c974']
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
export const ART={}
export async function preload(){
  const sheets=['captains','legends','icons','ground','sea','impact','guards','palaces','landmarks','orders','cities']
  await Promise.all(sheets.map(async key=>{const img=new Image();img.src='art/'+key+'.webp';await img.decode();ART[key]=img}))
}
const poly=(r,cut=.077)=>{
  const p=new Path2D(),v=[]
  for(let i=0;i<6;i++)v.push([Math.cos((i*60-30)*Math.PI/180)*r,Math.sin((i*60-30)*Math.PI/180)*r])
  for(let i=0;i<6;i++){
    const [x,y]=v[i],a=v[(i+5)%6],b=v[(i+1)%6]
    const before=[x+(a[0]-x)*cut,y+(a[1]-y)*cut]
    if(!i)p.moveTo(...before);else p.lineTo(...before)
    p.quadraticCurveTo(x,y,x+(b[0]-x)*cut,y+(b[1]-y)*cut)
  }
  p.closePath();return p
}
const topShape=poly(9.92),sideShape=poly(10.03),inside=poly(9.34),edge=poly(9.84)
function drawArt(c,key,tile,x,y,size,flip=false){
  const img=ART[key];if(!img)return
  const cols=key==='cities'?3:4,w=img.width/cols,h=img.height/cols,px=(tile%cols)*w,py=Math.floor(tile/cols)*h
  if(flip){c.save();c.translate(x,y);c.scale(-1,1);x=y=0}
  // Landmarks have nonuniform row heights. Center each crop without stretching.
  const rows=[0,.274,.497,.735,1],row=Math.floor(tile/4)
  const sy=key==='landmarks'?rows[row]*img.height:py
  const sh=key==='landmarks'?(rows[row+1]-rows[row])*img.height:h
  const k=size/Math.max(w,sh)
  c.drawImage(img,px+1,sy+1,w-2,sh-2,x-w*k/2,y-sh*k/2,w*k,sh*k)
  if(flip)c.restore()
}
function crown(c,x,y,size,fill='#ffdb51'){
  c.save();c.translate(x,y);c.scale(size/24,size/24)
  c.beginPath();c.moveTo(-9,6);c.lineTo(-12,-7);c.lineTo(-5,-3);c.lineTo(0,-10);c.lineTo(5,-3);c.lineTo(12,-7);c.lineTo(9,6);c.closePath()
  c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#182544';c.stroke();c.fillStyle=fill;c.fill()
  c.beginPath();c.moveTo(-8,8);c.lineTo(8,8);c.lineWidth=5;c.stroke();c.strokeStyle=fill;c.lineWidth=2;c.stroke()
  c.fillStyle='#b35318';c.fillRect(-1.6,-2,3.2,5);c.restore()
}
function shadow(c,x,y,w,h){c.fillStyle='#18262746';c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
function type(c,text,x,y,size,color='#fff',stroke='#133051',line=3){
  c.textAlign='center';c.textBaseline='middle';c.font=size+'px Lilita,Jua,sans-serif';c.lineJoin='round'
  if(line){c.lineWidth=line;c.strokeStyle=stroke;c.strokeText(text,x,y+.5)}
  c.fillStyle=color;c.fillText(text,x,y)
}
const styles=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,7,0,14,14,15,14,15,15,15,9,12,7,8,0,12,2,9,5]
export const styleOf=hero=>styles[hero]??0
export const uniform=hero=>hero<=13||hero===16||hero===20?['guards',styleOf(hero)]:[realms[hero][3],realms[hero][4]]
function decoration(t){
  const pool=[[4,5,6,7,3],[8,9],[10,11],[12,13,15]][t.ground]
  return ['landmarks',pool[t.id%pool.length]]
}
function prop(t){return t.spec==='range'?['landmarks',0]:t.spec==='fort'?['landmarks',1]:t.spec==='mine'?['landmarks',2]:decoration(t)}
export class BattleMap{
  constructor(canvas,world,raster,action){
    this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.world=world;this.action=action
    this.cam={x:360,y:140,s:1};this.goal=null;this.drag=null;this.focus=-1;this.hover=-1;this.points=new Map()
    this.lang=0;this.effects=[];this.labels=true;this.motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
    this.drawShelf(raster)
    this.mini=document.getElementById('overview')
    this.miniC=this.mini.getContext('2d')
    const navigate=e=>{
      if(!this.g||!this.miniTransform)return
      const {x,y,s}=this.miniTransform,rect=this.mini.getBoundingClientRect()
      const a=((e.clientX-rect.left)/rect.width*this.mini.width-x)/s
      const b=((e.clientY-rect.top)/rect.height*this.mini.height-y)/s
      const [x0,y0,x1,y1]=this.g.map.bounds
      this.intro=null;this.fitted=false
      this.look(clamp(a,x0,x1),clamp(b,y0,y1),Math.max(this.cam.s,Math.min(7,this.w/83,this.h/90)),e.type==='pointermove')
    }
    this.mini.addEventListener('pointerdown',e=>{this.mini.setPointerCapture(e.pointerId);navigate(e)})
    this.mini.addEventListener('pointermove',e=>{if(this.mini.hasPointerCapture(e.pointerId))navigate(e)})
    this.bind()
    this.resize();new ResizeObserver(()=>this.resize()).observe(canvas)
    this.tiles=new Map()
  }
  drawShelf(map){
    let surface=document.createElement('canvas');surface.width=map.W;surface.height=map.H
    const ctx=surface.getContext('2d'),img=ctx.createImageData(map.W,map.H)
    map.rle.split('|').forEach((row,y)=>{let x=0;for(const run of row.split(',')){
      const [country,n]=run.split('.').map(v=>parseInt(v,36));if(country)for(let k=x;k<x+n;k++){let j=4*(map.W*y+k);img.data.set([100,227,220,110],j)}
      x+=n
    }});ctx.putImageData(img,0,0);this.shelf=surface
  }
  drawMini(now){
    const c=this.miniC,g=this.g
    const hide=this.cam.s<this.fitS*1.1||this.placing&&this.fitted
    this.mini.hidden=hide
    if(hide||now-this.miniLast<85)return
    this.miniLast=now
    const w=this.mini.width,h=this.mini.height,[l,t,r,b]=g.map.bounds
    const s=Math.min((w-18)/(r-l),(h-20)/(b-t)),x=(w-(r+l)*s)/2,y=(h-(b+t)*s)/2
    this.miniTransform={x,y,s}
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)
    c.save();c.translate(x,y);c.scale(s,s)
    for(const i of g.map.ids){
      const team=g.players[g.own[i]],q=this.world.cells[i]
      c.save();c.translate(q.x,q.y);c.fillStyle=team?TEAM[team.slot]:'#7098a8';c.fill(sideShape)
      if(g.capital(i)){
        c.lineWidth=2/s;c.strokeStyle=g.human===team.id?'#fffbd1':EDGE[team.slot];c.stroke(sideShape)
      }
      c.restore()
    }
    c.restore()
    if(g.me?.alive){
      const t=this.world.cells[g.me.home]
      crown(c,x+t.x*s,y+t.y*s,30,this.threat?'#ff785f':'#ffdf50')
    }
    if(g.relic!=null){const t=this.world.cells[g.relic]
      c.fillStyle='#ffd555';c.strokeStyle='#361a16';c.lineWidth=3;c.beginPath();c.arc(x+t.x*s,y+t.y*s,9,0,Math.PI*2);c.fill();c.stroke()}
    const area=this.area(),bw=Math.min(w-6,area.w*s/this.cam.s),bh=Math.min(h-6,area.h*s/this.cam.s)
    c.strokeStyle='#fff7d9';c.lineWidth=3.5
    c.strokeRect(clamp(x+this.cam.x*s-bw/2,3,w-bw-3),clamp(y+this.cam.y*s-bh/2,3,h-bh-3),bw,bh)
  }
  set(g,start=true,reveal=false){
    this.coast=null;this.ping=null;this.suggest=-1;this.threat=0;this.positions=new Map();this.boardKey=null;this.kick=null;this.g=g;this.hover=-1;this.focus=-1;this.births=new Map();this.lastAcc=new Map();this.effects=[];this.goal=null;this.drag=null;this.points.clear()
    this.resize();this.fit(true)
    this.miniLast=-1000;this.miniTransform=null;this.intro=null
    if(start&&g.me?.alive&&(g.region==='world'||this.fitS<3.65)){
      this.home(true)
      if(reveal&&this.motion){
        const target=this.cam;this.fit(true);this.fitted=false
        this.intro={from:{...this.cam},target,time:performance.now()}
      }
    }
  }
  area(){
    const phone=this.w<=590,short=this.h<490
    let l=this.w<750?10:48,r=this.w<750?10:48,t=phone&&!short?127:short?57:105,b=short?72:phone?150:this.w<931?125:114
    return {cx:(this.w+l-r)/2,cy:(t+this.h-b)/2,w:this.w-l-r,h:Math.max(145,this.h-t-b)}
  }
  resize(){
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(!w||!h)return
    this.w=w;this.h=h;this.d=Math.min(2,devicePixelRatio||1,Math.sqrt(3000000/(w*h)));this.canvas.width=Math.round(w*this.d);this.canvas.height=Math.round(h*this.d)
    if(this.g){
      const [x,y,X,Y]=this.g.map.bounds,a=this.area()
      this.fitS=Math.min(a.w/(X-x+2),a.h/(Y-y+3));this.maxS=Math.max(10,this.fitS*2.7)
      if(this.fitted)this.fit(true);else this.clampView()
    }
  }
  fit(now=false){
    if(!this.g)return
    let [x,y,X,Y]=this.g.map.bounds;this.fitted=true;this.look((x+X)/2,(y+Y)/2,this.fitS,now)
  }
  look(x,y,s,now=false){
    this.intro=null;this.coast=null
    if(now||!this.motion){this.cam={x,y,s};this.goal=null}else this.goal={x,y,s}
  }
  home(now=false){
    const p=this.g.me?.alive?this.g.me:this.g.ranks[0],t=this.world.cells[p.home];if(!t)return
    this.fitted=false
    this.look(t.x,t.y,Math.min(this.maxS,Math.max(this.fitS*1.14,Math.min(7.5,this.w/75,this.h/85))),now)
  }
  point(t){const a=this.area();return {x:a.cx+(t.x-this.cam.x)*this.cam.s,y:a.cy+(t.y-this.cam.y)*this.cam.s}}
  invert(x,y){const a=this.area();return {x:this.cam.x+(x-a.cx)/this.cam.s,y:this.cam.y+(y-a.cy)/this.cam.s}}
  hit(x,y){
    if(!this.g)return -1
    if(!this.placing&&this.g.me?.alive){
      const home=this.g.me.home,q=this.point(this.world.cells[home]),r=this.cam.s*10
      if(Math.abs(x-q.x)<(r<29?12:42)&&Math.abs(y-q.y+r*.79)<13)return home
    }
    let p=this.invert(x,y),best=-1,min=Infinity
    for(const i of this.g.map.ids){const t=this.world.cells[i],dx=Math.abs(t.x-p.x),dy=Math.abs(t.y-p.y)
      if(dx<8.7&&dy+dx/Math.sqrt(3)<10.02&&dx*dx+dy*dy<min){min=dx*dx+dy*dy;best=i}
    }return best
  }
  zoom(f,x=this.w/2,y=this.h/2){
    if(!this.g)return
    this.coast=null;this.intro=null;this.goal=null;this.fitted=false
    const a=this.invert(x,y);this.cam.s=clamp(this.cam.s*f,this.fitS*.87,this.maxS)
    const b=this.invert(x,y);this.cam.x+=a.x-b.x;this.cam.y+=a.y-b.y;this.clampView()
  }
  clampView(){
    const [x,y,X,Y]=this.g.map.bounds,a=this.area(),s=this.cam.s
    this.cam.x=clamp(this.cam.x,x-2,X+2);this.cam.y=clamp(this.cam.y,y-2,Y+2)
    if(s<=this.fitS){this.cam.x=(x+X)/2;this.cam.y=(y+Y)/2}
  }
  pan(dx,dy){
    this.fitted=false
    this.cam.x-=dx/this.cam.s;this.cam.y-=dy/this.cam.s;this.clampView()
  }
  signal(i){
    this.ping={i,time:performance.now()}
  }
  bind(){
    const el=this.canvas,local=e=>{const r=el.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
    el.addEventListener('contextmenu',e=>e.preventDefault())
    el.addEventListener('wheel',e=>{if(!this.g)return;e.preventDefault();const p=local(e);this.zoom(Math.exp(clamp(-e.deltaY*.0016,-.38,.38)),p.x,p.y)},{passive:false})
    el.addEventListener('pointerdown',e=>{
      if(!this.g||e.button>1)return
      const p=local(e);el.setPointerCapture(e.pointerId);this.points.set(e.pointerId,p)
      this.coast=null;this.goal=null;this.intro=null;this.hover=-1
      if(this.points.size>=2){
        this.pinch=pinch(...this.points.values());this.drag=null;return
      }
      const id=this.hit(p.x,p.y)
      const eligible=id>=0&&this.g.me?.alive&&this.g.own[id]===this.g.human&&!e.shiftKey&&e.button===0&&!this.placing
      this.drag=beginGesture(p,id,eligible,e.pointerType!=='mouse',performance.now())
    })
    el.addEventListener('pointermove',e=>{
      if(!this.g)return
      const p=local(e)
      if(!this.points.has(e.pointerId)){
        if(e.pointerType==='mouse'){this.hover=this.hit(p.x,p.y);el.style.cursor=this.hover>=0?'pointer':'grab'}
        return
      }
      this.points.set(e.pointerId,p)
      if(this.points.size>=2){
        const prev=this.pinch,next=pinch(...this.points.values())
        this.zoom(next.size/prev.size,prev.x,prev.y)
        this.pan(next.x-prev.x,next.y-prev.y);this.pinch=next;return
      }
      if(!this.drag)return
      const delta=moveGesture(this.drag,p,performance.now())
      if(delta)this.pan(delta.dx,delta.dy)
    })
    el.addEventListener('pointerup',e=>{
      if(!this.points.delete(e.pointerId))return
      const d=this.drag;this.drag=null
      if(this.points.size>=2)this.pinch=pinch(...this.points.values())
      if(!d)return
      const p=local(e),i=this.hit(p.x,p.y),now=performance.now()
      if(!d.moved&&Math.hypot(p.x-d.start.x,p.y-d.start.y)>12)return
      if(!d.moved&&!(d.touch&&d.order))this.action(d.source,-1)
      else if(d.order&&i>=0&&i!==d.source)this.action(i,d.source)
      else if(this.motion)this.coast=momentum(d,now)
    })
    el.addEventListener('pointerleave',()=>this.hover=-1)
    const abort=e=>{if(this.points.delete(e.pointerId)){this.drag=null;this.coast=null}}
    el.addEventListener('pointercancel',abort);el.addEventListener('lostpointercapture',abort)
    el.addEventListener('keydown',e=>{
      if(!this.g)return
      if(e.key==='Enter'||e.key===' '){e.preventDefault();if(this.focus>=0)this.action(this.focus,-1);return}
      const dir={ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0]}[e.key];if(!dir)return
      e.preventDefault()
      if(this.focus<0)this.focus=this.g.me?.alive?this.g.me.home:this.g.map.ids[0]
      const t=this.world.cells[this.focus]
      let best=-1,min=Infinity
      for(const i of this.g.map.ids){const q=this.world.cells[i],a=(q.x-t.x)*dir[0]+(q.y-t.y)*dir[1];if(a<=1)continue
        const score=dist(t,q)+Math.abs((q.x-t.x)*dir[1]-(q.y-t.y)*dir[0])*.65
        if(score<min){min=score;best=i}
      }
      if(best>=0){this.focus=best;const q=this.world.cells[best];const pos=this.point(q);if(pos.x<30||pos.x>this.w-30||pos.y<110||pos.y>this.h-120)this.look(q.x,q.y,this.cam.s)}
    })
    el.addEventListener('blur',()=>this.focus=-1)
  }
  fx(e){
    if(e.type==='birth')return
    if(this.g.me?.alive&&e.p!==this.g.human&&e.foe!==this.g.human&&e.id!==this.g.human&&
       this.g.own[e.j]!==this.g.human&&e.type!=='recruit')return
    if(this.motion&&!e.auto&&this.g.human===e.p&&(e.type==='capture'||e.type==='repel')){
      const q=this.point(this.world.cells[e.i]),a=this.point(this.world.cells[e.at]||this.world.cells[e.i])
      if(q.x>0&&q.x<this.w&&q.y>0&&q.y<this.h){
        const angle=Math.atan2(q.y-a.y,q.x-a.x)
        this.kick={angle,strength:e.oldCap?4:e.gold?3:e.type==='repel'?1.8:2.6,start:performance.now()}
      }
    }
    if(this.effects.length>65)this.effects.shift()
    if(['capture','repel','support','recruit'].includes(e.type))this.effects.push({...e,birth:performance.now()})
  }
  getTile(t,team){
    const key=t.ground+':'+team+':'+(team<0?t.id%6:0)
    if(this.tiles.has(key))return this.tiles.get(key)
    const c=document.createElement('canvas');c.width=248;c.height=272
    const g=c.getContext('2d');g.scale(12,12);g.translate(10.3333,10.5);g.lineJoin='round'
    const tint=team<0?shade[t.ground]:LIGHT[team]
    g.save();g.clip(topShape)
    g.fillStyle=tint;g.fillRect(-10,-10,20,20)
    const a=ART.ground,dim=a.width/2,sz=dim*.5,x=t.ground%2*dim+14+(t.id*55)%188,y=Math.floor(t.ground/2)*dim+16+(t.id*29)%205
    g.globalAlpha=team<0?.48:.12;g.drawImage(a,x,y,sz,sz,-10,-10,20,20)
    if(team>=0){g.globalAlpha=.66;g.fillStyle=TEAM[team];g.fillRect(-10,-10,20,20)}
    g.globalAlpha=1
    const grad=g.createLinearGradient(-4,-10,5,10);grad.addColorStop(0,'#ffffe04a');grad.addColorStop(.64,'#ffffff00');grad.addColorStop(1,'#0e633528')
    g.fillStyle=grad;g.fillRect(-10,-10,20,20);g.restore()
    g.strokeStyle=team<0?'#5e642e8c':EDGE[team];g.lineWidth=.27;g.stroke(topShape)
    g.strokeStyle=team<0?'#fffbd094':'#fffbea86';g.lineWidth=.23;g.stroke(inside)
    if(this.tiles.size>=120)this.tiles.delete(this.tiles.keys().next().value)
    this.tiles.set(key,c);return c
  }
  draw(now,remainder=0){
    if(!this.g||!this.w)return
    const c=this.c,g=this.g,a=this.area(),co=this.cam,tiles=this.world.cells
    if(this.coast){
      const step=glide(this.coast,now);this.pan(step.dx,step.dy)
      if(step.done)this.coast=null
    }
    armGesture(this.drag,now)
    if(this.intro){
      const {from,target,time}=this.intro,progress=clamp((now-time-110)/720,0,1)
      const u=progress*progress*(3-2*progress)
      for(const k of ['x','y','s'])co[k]=from[k]+(target[k]-from[k])*u
      if(progress>=1)this.intro=null
    }
    const blend=1-Math.exp(-clamp(now-(this.lastDraw??now-16),0,70)/75);this.lastDraw=now
    if(this.goal){const d=this.goal;for(const k of ['x','y','s'])co[k]+=(d[k]-co[k])*blend
      if(Math.abs(d.s-co.s)<.001&&Math.abs(d.x-co.x)+Math.abs(d.y-co.y)<.05){this.cam={...d};this.goal=null}}
    const s=co.s,R=10*s,stamp=this.motion?now:0
    c.setTransform(this.d,0,0,this.d,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium'
    c.fillStyle='#157ebd';c.fillRect(0,0,this.w,this.h)
    if(this.kick&&this.motion&&!this.drag){
      const {start,angle,strength}=this.kick,u=clamp((now-start)/190,0,1)
      const offset=Math.sin(u*11)*strength*(1-u)**2
      c.translate(offset*Math.cos(angle),offset*Math.sin(angle))
      if(u===1)this.kick=null
    }
    const vis=g.map.ids.filter(i=>{const t=tiles[i];return Math.abs(t.x-co.x)<this.w/(2*s)+17&&Math.abs(t.y-co.y)<this.h/(2*s)+28})
    const sel=g.selected,active=g.me?.alive&&!g.over,from=sel>=0&&g.own[sel]===g.human&&active?g.reach(sel,g.human):null
    const key=[co.x,co.y,s,this.w,this.h,this.d,this.lang,this.labels,this.tactical,sel,this.hover,this.suggest,g.relic,
      ...g.players.map(p=>p.home+':'+g.shield(p.home)),...vis.map(i=>g.own[i]*1000+g.arm[i])].join(',')
    if(this.boardKey!==key){
      const layer=this.board??=document.createElement('canvas')
      if(layer.width!==this.canvas.width||layer.height!==this.canvas.height){
        layer.width=this.canvas.width;layer.height=this.canvas.height
      }
      const bg=layer.getContext('2d',{alpha:false})
      bg.setTransform(this.d,0,0,this.d,0,0)
      this.paintBoard(bg,g,a,co,tiles,s,R,vis,sel)
      this.boardKey=key
    }
    c.drawImage(this.board,0,0,this.canvas.width/this.d,this.canvas.height/this.d)
    c.save();c.translate(a.cx-co.x*s,a.cy-co.y*s);c.scale(s,s)
    for(const i of vis){
      const t=tiles[i],p=g.own[i]
      c.save();c.translate(t.x,t.y)
      const chosen=i===sel||i===this.focus
      if(active&&(i===this.suggest||i===this.hover||sel>=0)&&p!==g.human&&!g.shield(i)){
        const n=from?(from.has(i)?g.number(sel):0):g.sources(i,g.human).reduce((a,j)=>a+g.number(j),0)
        if(n>0&&g.odds(i,g.human,n)>=.62){
          const follow=g.me.chain>0&&!g.me.route?.includes(i)
          if(follow){
            c.save();c.shadowColor='#ff8315';c.shadowBlur=10;c.strokeStyle='#f1660a';c.lineWidth=1.1;c.stroke(inside);c.restore()
          }
          c.strokeStyle=follow?'#fffbd1':'#fff79e';c.lineWidth=follow?.72:.57;c.setLineDash([1.5,.9]);c.lineDashOffset=-stamp/370;c.stroke(inside);c.setLineDash([])
          c.fillStyle='rgba(255,244,125,'+(.105+.055*Math.sin(stamp/340))+')';c.fill(topShape)
        }
      }
      if(chosen||i===this.hover||this.placing||this.drag?.order&&i===this.drag.source){
        c.fillStyle=chosen?'#fff6ab3f':'#ffffff21';c.fill(topShape);c.strokeStyle=chosen?'#ffeb60':'#fffcd6';c.lineWidth=chosen?.81:.38;c.stroke(inside)
      }
      c.restore()
    }
    c.restore()
    if(g.me?.plan){
      const {source,target}=g.me.plan,a=this.point(tiles[source]),b=this.point(tiles[target])
      c.save();c.lineCap='round';c.lineWidth=7;c.strokeStyle='#082f46';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
      c.setLineDash([8,7]);c.lineDashOffset=-stamp/66;c.lineWidth=3.5;c.strokeStyle='#5fffe3';c.stroke();c.setLineDash([])
      c.translate(b.x,b.y);c.fillStyle='#063547';c.strokeStyle='#61fee9';c.lineWidth=3
      c.beginPath();c.roundRect(-33,-16,66,32,12);c.fill();c.stroke()
      type(c,['예약','NEXT'][this.lang],0,0,17,'#a7fff5','',0)
      c.restore()
    }
    this.routeOverlay(c,g,R,stamp)
    this.drawMarches(now,R,remainder)
    this.drawProduction(vis,now,R,remainder)
    const target=this.drag?.order&&this.drag.moved?this.hit(this.drag.last.x,this.drag.last.y):this.hover
    if(active&&target>=0&&g.own[target]!==g.human){
      const src=this.drag?.order?this.drag.source:sel
      const n=src>=0?(g.reach(src,g.human).has(target)?g.number(src):0):g.sources(target,g.human).reduce((a,j)=>a+g.number(j),0)
      if(n){
        const q=this.point(tiles[target]),xx=clamp(q.x,95,this.w-95),yy=clamp(q.y-R-16,85,this.h-100)
        const odds=g.odds(target,g.human,n),good=odds>.65,shield=g.shield(target)
        const mood=shield?['보호 중','Shield']:good?['우세','Strong']:odds<.35?['위험','Risky']:['접전','Close']
        c.save();c.fillStyle='#061d39ee';c.strokeStyle=shield?'#80cdff':good?'#a0ff83':'#ffaf74';c.lineWidth=2
        c.beginPath();c.roundRect(xx-89,yy-17,178,34,14);c.fill();c.stroke()
        type(c,n+'  vs  '+g.arm[target]+'   ·   '+mood[this.lang],xx,yy,16,c.strokeStyle,'',0);c.restore()
      }
    }
    if(!this.tactical)this.drawEffects(now,R)
    this.markCapitals(c,g,R,stamp,vis)
    this.drawMini(now)
    if(this.ping&&this.motion){
      const life=clamp((now-this.ping.time)/440,0,1)
      const {x,y}=this.point(tiles[this.ping.i])
      c.save();c.globalAlpha=1-life;c.lineWidth=4*(1-life)+1;c.strokeStyle='#fcffcf'
      c.beginPath();c.arc(x,y,R*(.25+.68*(1-(1-life)**3)),0,Math.PI*2);c.stroke();c.restore()
      if(life>=1)this.ping=null
    }
    if(this.drag?.eligible&&!this.drag.moved&&this.drag.touch){
      const {x,y}=this.point(tiles[this.drag.source]),progress=clamp((now-this.drag.born)/HOLD,0,1)
      c.save();c.lineWidth=4;c.strokeStyle='#8effdd';c.beginPath()
      c.arc(x,y,Math.max(20,R*.77),-Math.PI/2,progress*Math.PI*2-Math.PI/2);c.stroke()
      if(this.drag.order)type(c,['끌어서 이동','Drag squad'][this.lang],x,y-R-14,16,'#aaffdf','#0a263e',5)
      c.restore()
    }
    if(this.drag?.order&&this.drag.moved){
      const b=this.drag.last,src=this.drag.source,a=this.point(tiles[src])
      const end=this.hit(b.x,b.y),valid=g.reach(src,g.human).has(end)&&!g.protectedFrom(end,g.human)&&g.number(src)>0
      const tip=valid?this.point(tiles[end]):b
      const angle=Math.atan2(tip.y-a.y,tip.x-a.x)
      c.save();c.lineCap='round';c.strokeStyle='#0c243d';c.lineWidth=8
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(tip.x,tip.y);c.stroke()
      c.strokeStyle=valid?'#6effd8':'#ff9b7d';c.lineWidth=4;c.setLineDash([9,7]);c.lineDashOffset=-stamp/34;c.stroke()
      c.translate(tip.x,tip.y);c.rotate(angle);c.fillStyle=c.strokeStyle;c.beginPath();c.moveTo(9,0);c.lineTo(-10,-10);c.lineTo(-7,0);c.lineTo(-10,10);c.fill()
      c.restore()
      if(!valid&&end!==src)type(c,['이동 불가','Out of reach'][this.lang],b.x,b.y-48,15,'#ffb598','#132039',5)
    }
  }
  routeOverlay(c,g,R,stamp){
    const path=g.me?.waypoints
    const marker=(i,tile,color)=>{
      if(!g.map.set.has(i)||!ART.orders)return
      const {x,y}=this.point(this.world.cells[i]),w=ART.orders.width/3,size=clamp(R*.75,24,46)
      const yy=y-R*.53-5+Math.sin(stamp/220)*2
      c.save();c.beginPath();c.arc(x,yy,size*.54,0,Math.PI*2);c.fillStyle='#132741';c.fill()
      c.strokeStyle=color;c.lineWidth=2.5;c.stroke()
      c.drawImage(ART.orders,tile%3*w,Math.floor(tile/3)*w,w,w,x-size/2,yy-size/2,size,size);c.restore()
    }
    if(path?.length&&!g.marches.some(m=>m.p===g.human&&m.expedition!=null&&m.expedition===g.me.objective)){
      c.save();c.lineCap='round';c.lineJoin='round';c.beginPath()
      for(const [j,i] of path.entries()){
        const {x,y}=this.point(this.world.cells[i])
        if(j)c.lineTo(x,y);else c.moveTo(x,y)
      }
      c.lineWidth=8;c.strokeStyle='#102039d9';c.stroke()
      c.lineWidth=4;c.setLineDash([11,9]);c.lineDashOffset=-stamp/42;c.strokeStyle='#52fce6';c.stroke();c.restore()
      if(path.length>1&&R>18){
        for(let j=1;j<path.length;j++){
          const a=this.point(this.world.cells[path[j-1]]),b=this.point(this.world.cells[path[j]])
          c.save();c.translate((a.x+b.x)/2,(a.y+b.y)/2);c.rotate(Math.atan2(b.y-a.y,b.x-a.x))
          c.beginPath();c.moveTo(7,0);c.lineTo(-5,-6);c.lineTo(-3,0);c.lineTo(-5,6);c.closePath()
          c.strokeStyle='#082a39';c.lineWidth=3;c.stroke();c.fillStyle='#92fff1';c.fill();c.restore()
        }
      }
      if(g.relic!==path.at(-1)&&!g.me.rally)marker(path.at(-1),3,'#58ffe1')
    }
    if(g.relic!=null)marker(g.relic,5,'#ffcb42')
  }
  markCapitals(c,g,R,stamp,vis){
    if(this.placing)return
    c.save()
    for(const i of vis){
      const mine=i===g.me?.home,cap=g.capital(i),target=i===this.suggest
      if(!cap&&!target)continue
      const {x,y}=this.point(this.world.cells[i])
      if(!mine&&cap){
        crown(c,x,y-Math.min(R*.8,75),clamp(R*.37,9,24),g.shield(i)?'#b4ecff':'#ffba94')
      }
      if(!mine&&!target)continue
      const hot=mine&&this.threat&&!(g.me.guardUntil>g.t),accent=hot?'#ff6247':mine?'#ffda45':'#aaff89'
      c.save();c.translate(x,y);c.scale(R/10,R/10)
      c.strokeStyle='#102039';c.lineWidth=clamp(54/R,.76,3);c.stroke(inside)
      c.strokeStyle=accent;c.lineWidth*=.57;c.stroke(inside)
      c.restore()
      if(target){
        if(R>24){
          const yy=y-R*.69+Math.sin(stamp/165)*2
          c.fillStyle=accent;c.strokeStyle='#123451';c.lineWidth=2.6
          c.beginPath();c.moveTo(x-9,yy-5);c.lineTo(x,yy);c.lineTo(x+9,yy-5);c.lineTo(x+9,yy+1);c.lineTo(x,yy+8);c.lineTo(x-9,yy+1);c.closePath();c.fill();c.stroke()
        }
        continue
      }
      const yy=y-R*.79
      if(R<29){crown(c,x,yy,23,accent);continue}
      // Move the home label to the free flank when troops cross the north edge.
      const crossing=!hot&&g.marches.find(m=>{
        const j=m.at===i?m.path[0]:m.path[0]===i?m.at:null
        return j!=null&&this.world.cells[j].y<this.world.cells[i].y
      })
      if(crossing){
        const neighbor=this.world.cells[crossing.at===i?crossing.path[0]:crossing.at]
        crown(c,x+(neighbor.x<this.world.cells[i].x?1:-1)*R*.49,y-R*.56,24,accent);continue
      }
      const label=hot?['피격 위험','DANGER'][this.lang]:['내 수도','HOME'][this.lang]
      const w=hot?100:84
      c.fillStyle=hot?'#972736':'#112748';c.strokeStyle=accent;c.lineWidth=2.3
      c.beginPath();c.roundRect(x-w/2,yy-13,w,26,10);c.fill();c.stroke()
      crown(c,x-w/2+15,yy,18,hot?'#fff5ce':accent)
      type(c,label,x+11,yy+1,14,hot?'#fff':accent,'',0)
    }
    c.restore()
  }
  paintBoard(c,g,a,co,tiles,s,R,vis,sel){
    const sea=ART.sea
    const waterSize=Math.max(this.w,this.h)*1.17
    c.drawImage(sea,(this.w-waterSize)/2+0,(this.h-waterSize)/2+0,waterSize,waterSize)
    c.save();c.translate(a.cx-co.x*s,a.cy-co.y*s);c.scale(s,s)
    c.globalAlpha=.5;c.drawImage(this.shelf,0,0,720,288);c.globalAlpha=1
    c.lineJoin='round';c.lineCap='round'
    for(const [w,color,dy] of [[3.3,'#40d7dd94',1.1],[1.33,'#9bfff2bc',1.04],[.49,'#163e54',1.01]]){
      c.strokeStyle=color;c.lineWidth=w
      for(const i of vis){const t=tiles[i];c.save();c.translate(t.x,t.y+dy);c.stroke(sideShape);c.restore()}
    }
    for(const i of vis){
      const t=tiles[i],slot=g.players[g.own[i]]?.slot??-1
      c.save();c.translate(t.x,t.y+1.05);c.fillStyle=slot<0?'#956137':EDGE[slot];c.fill(sideShape);c.restore()
    }
    for(const [l,r] of this.world.lanes){
      if(!g.map.set.has(l)||!g.map.set.has(r))continue
      const p=tiles[l],q=tiles[r];c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y)
      c.strokeStyle='#16507866';c.lineWidth=1.5;c.stroke();c.setLineDash([.5,1.35]);c.lineWidth=.4;c.strokeStyle='#fff9c8';c.stroke();c.setLineDash([])
      if(!this.tactical&&R>55&&dist(p,q)>26){const k=.54
        drawArt(c,'landmarks',14,p.x+(q.x-p.x)*k,p.y+(q.y-p.y)*k,5.4)
      }
    }
    for(const i of vis){
      const t=tiles[i],slot=g.players[g.own[i]]?.slot??-1
      if(this.tactical){
        c.save();c.translate(t.x,t.y);c.fillStyle=slot<0?'#b9d1c5':TEAM[slot];c.fill(topShape)
        c.strokeStyle=slot<0?'#89a59d':'#ffffff41';c.lineWidth=.2;c.stroke(topShape);c.restore()
      }else c.drawImage(this.getTile(t,slot),t.x-10.3333,t.y-10.5,248/12,272/12)
    }
    for(const i of vis){
      const t=tiles[i],p=g.own[i],slot=g.players[p]?.slot??-1
      c.save();c.translate(t.x,t.y)
      if(slot>=0){
        const ours=p===g.human
        c.lineWidth=ours?.8:.52;c.strokeStyle=ours?'#fff6b8':EDGE[slot]
        for(let j=0;j<6;j++){
          const theta=j*Math.PI/3
          const same=g.map.nb[i].some(o=>g.own[o]===p&&Math.abs(tiles[o].x-t.x-Math.cos(theta)*17.32)<.5&&Math.abs(tiles[o].y-t.y-Math.sin(theta)*17.32)<.5)
          if(same)continue
          c.beginPath();c.moveTo(Math.cos(theta-Math.PI/6)*9.67,Math.sin(theta-Math.PI/6)*9.67);c.lineTo(Math.cos(theta+Math.PI/6)*9.67,Math.sin(theta+Math.PI/6)*9.67);c.stroke()
        }
      }
      c.restore()
    }
    c.restore()
    const detail=R>29,large=R>43
    for(const i of vis){
      const t=tiles[i],p=g.own[i],who=g.players[p],slot=who?.slot,cap=g.capital(i),mine=p>=0&&p===g.human
      let {x,y}=this.point(t)
      if(this.tactical){
        if(R>10&&(p>=0||R>17)){
          type(c,String(g.arm[i]),x,y,clamp(R*.47,10,26),p<0?'#49645c':'#fff',p<0?'':EDGE[slot],p<0?0:3)
          if(R>33&&t.spec!=='wild'&&!cap)drawArt(c,...prop(t),x,y-R*.54,R*.38)
          if(R>36&&this.labels&&(mine||cap||i===this.hover)){
            const label=t.name[this.lang],fs=clamp(R*.21,11,16)
            type(c,label.length>8?label.slice(0,7)+'…':label,x,y+R*.46,fs,'#fff','#152d46',3)
          }
        }
        continue
      }
      if(R<12){
        if(cap)drawArt(c,'palaces',styleOf(who.hero),x,y-2,Math.max(12,R*1.6))
        else if(p>=0){c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fillStyle='#fff';c.fill()}
        continue
      }
      const occupied=p>=0,resource=t.spec!=='wild'
      const size=R*(cap?.92:occupied?.86:resource?.72:.51)
      const shape=i===g.relic?8:t.spec==='mine'?3:t.spec==='range'?4:t.spec==='fort'?5:mine?Math.min(2,t.city||0):occupied?7:6
      const art=cap?['palaces',styleOf(who.hero)]:ART.cities?['cities',shape]:prop(t)
      const py=y-R*(large?.23:.17)
      if(cap||occupied&&R>21||!occupied&&(resource&&R>23||i===this.hover||i===this.suggest||R>80)){
        c.save()
        if(!occupied&&!resource)c.globalAlpha=.74
        shadow(c,x,py+size*.39,size*.35,size*.075)
        drawArt(c,...art,x,py,size,!cap&&occupied&&!mine)
        c.restore()
      }
      if(detail&&cap&&!mine&&g.shield(i))drawArt(c,'icons',14,x+R*.36,py+R*.1,R*.39)
      x=this.point(t).x
      let f=clamp(R*.26,11,20),tw=Math.max(f*1.43,String(g.arm[i]).length*f*.58+f*.75),bh=f*1.25,by=y+(R<21?0:large?.21:.255)*R
      if(!mine&&(R>80||p!==-1||i===sel||i===this.hover||R>21&&g.map.nb[i].some(j=>g.own[j]===g.human&&g.human>=0))){
        c.fillStyle=mine?'#0c2543':p>=0?EDGE[slot]:'#193039bb';c.strokeStyle=mine?'#ffeb88':p>=0?'#fff7d1':'#fffce277';c.lineWidth=R>27?1.5:1
        c.beginPath();c.roundRect(x-tw/2,by-bh/2,tw,bh,bh*.38);c.fill();c.stroke()
        type(c,String(g.arm[i]),x,by+.6,f,'white','',0)
      }
      if(this.labels&&!mine&&(cap&&detail||large&&(i===this.suggest||i===this.hover||R>83))){
        let txt=t.name[this.lang],fs=clamp(R*.214,11,17)
        c.font=fs+'px Lilita,Jua,sans-serif'
        while(txt.length>2&&c.measureText(txt).width>R*1.19){txt=txt.slice(0,-1)}
        if(txt!==t.name[this.lang])txt+='…'
        type(c,txt,x,y+.54*R,fs,mine?'#fffbd9':'#fff','#152d46',Math.max(2.5,fs*.24))
      }
    }
  }
  drawProduction(vis,now,R,remainder){
    const g=this.g,c=this.c
    if(!g.me?.alive||R<15||this.placing)return
    this.births??=new Map();this.lastAcc??=new Map()
    const elapsed=g.duel&&g.human>0?clamp((now-(g.frameAt??now))/1000,0,.24):remainder
    for(const i of vis){
      if(g.own[i]!==g.human){this.lastAcc.delete(i);this.births.delete(i);continue}
      const {x,y}=this.point(this.world.cells[i]),rate=g.production(i)
      const acc=g.acc[i],progress=rate?clamp(acc+rate*elapsed,0,1):1
      const last=this.lastAcc.get(i)
      if(last!=null&&acc<last&&last-acc>.32)this.births.set(i,now)
      this.lastAcc.set(i,acc)
      const u=(now-(this.births.get(i)??-1e4))/520
      const bright=u<1&&this.motion
      const compact=R<38||this.tactical
      const w=clamp(R*(compact?1:1.04),17,88),h=clamp(R*.092,3,7)
      const yy=y+R*(this.tactical?.24:compact?.53:.36)
      c.save()
      if(!this.tactical){
        const f=clamp(R*.3,11,22),cy=yy-f*.72-h*.44
        const ww=Math.max(f*1.65,w*.75)
        c.fillStyle='#061d39';c.beginPath();c.roundRect(x-ww/2,cy-f*.61,ww,f*1.22,f*.37);c.fill()
        type(c,String(g.arm[i]),x,cy,f,bright?'#76ffce':'white','',0)
        if(!compact&&this.labels){
          let name=this.world.cells[i].name[this.lang],fs=clamp(R*.208,10,16)
          c.font=fs+'px Lilita,Jua,sans-serif'
          while(name.length>2&&c.measureText(name).width>R*1.02)name=name.slice(0,-1)
          type(c,name,x,y+R*.604,fs,'#fff','#09274c',3)
        }
      }
      c.beginPath();c.roundRect(x-w/2-1.6,yy-h/2-1.6,w+3.2,h+3.2,h);c.fillStyle='#061934';c.fill()
      c.fillStyle=rate?(bright?'#d3fff2':'#4dffb5'):'#ffce62'
      c.beginPath();c.roundRect(x-w/2,yy-h/2,Math.max(1,w*progress),h,h/2);c.fill()
      if(!compact){
        const f=clamp(R*.205,10,15)
        const caption=!rate?['가득','FULL'][this.lang]:bright?'+1':(progress>=1?'0.0':(Math.ceil(10*(1-progress)/rate)/10).toFixed(1))+'s'
        type(c,caption,x+R*.39,y-R*(.18+(bright?.15*u:0)),f,rate?'#92ffcf':'#ffdf79','#06334b',3)
      }
      c.restore()
    }
  }
  drawMarches(now,R,remainder){
    if(this.positions.size>this.g.marches.length+8)this.positions.clear()
    const c=this.c,g=this.g,tiles=this.world.cells
    for(const m of g.marches){
      const a=this.point(tiles[m.at]),b=this.point(tiles[m.path[0]])
      if(Math.max(a.x,b.x)<-80||Math.min(a.x,b.x)>this.w+80||Math.max(a.y,b.y)<-80||Math.min(a.y,b.y)>this.h+80)continue
      const k=marchProgress(g,m,now,remainder,this.positions)
      const stamp=this.motion?now:0,slot=g.players[m.p].slot,sea=m.expedition!=null||dist(tiles[m.at],tiles[m.path[0]])>23
      const dest=m.path.at(-1),ours=m.p===g.human,hostile=g.human>=0&&g.own[dest]===g.human&&!ours
      c.save()
      if(!hostile&&!ours&&g.me?.alive){c.restore();continue}
      c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=EDGE[slot]+'db';c.lineWidth=5;c.beginPath();c.moveTo(a.x,a.y)
      for(const i of m.path){const p=this.point(tiles[i]);c.lineTo(p.x,p.y)}
      c.stroke()
      if(m.rush){
        c.strokeStyle='#ff8922';c.lineWidth=5;c.shadowBlur=8;c.shadowColor='#ffb32a';c.stroke()
      }
      c.lineWidth=2;c.strokeStyle=hostile?'#ff6458':ours?'#aeff89':'#fffac9';c.setLineDash([5,6]);c.lineDashOffset=-stamp/110;c.stroke();c.restore()
      const goal=this.point(tiles[m.path.at(-1)])
      if((hostile||ours&&g.own[dest]!==m.p)&&R>18){
        c.save();c.translate(goal.x,goal.y)
        const radius=R*(.74+.05*Math.sin(stamp/100))
        c.lineWidth=3;c.strokeStyle=hostile?'#ff4932':'#aaff89';c.shadowColor='#620d19';c.shadowBlur=3
        for(let l=0;l<4;l++){
          c.beginPath();c.arc(0,0,radius,-.39,.39);c.stroke()
          c.fillStyle='#fff9b3';c.beginPath();c.moveTo(radius-6,0);c.lineTo(radius+3,-5);c.lineTo(radius+3,5);c.fill()
          c.rotate(Math.PI/2)
        }c.restore()
      }
      if(this.tactical){
        const x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k
        c.beginPath();c.arc(x,y,clamp(R*.28,6,14),0,Math.PI*2);c.fillStyle=EDGE[slot];c.fill()
        c.strokeStyle=ours?'#ffeb79':'white';c.lineWidth=1.5;c.stroke()
        if(R>21)type(c,''+m.n,x,y,12,'white','',0)
        c.restore();continue
      }
      const n=R>35&&!sea?Math.min(R>57?5:3,Math.ceil(m.n/6)):1
      const heading=Math.atan2(b.y-a.y,b.x-a.x),spread=Math.sin(k*Math.PI)
      const attack=dest===m.path[0]&&g.own[dest]!==m.p
      const surge=this.motion&&attack&&k>.72?Math.sin((k-.72)/.28*Math.PI):0
      const size=clamp((n>3?.43:n>1?.52:.65)*R,17,51)
      for(let j=n-1;j>=0;j--){
        const row=Math.ceil(j/2),v=k-row*.135*spread+.045*surge
        const side=(j%2?-1:1)*row*size*.61*spread
        const x=a.x+(b.x-a.x)*v-Math.sin(heading)*side,y=a.y+(b.y-a.y)*v+Math.cos(heading)*side
        if(m.rush&&this.motion&&j===0){
          c.save();c.translate(x,y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x))
          for(let t=-2;t<=2;t++){
            const l=size*(.87+.28*Math.sin(now/52+t*3)),yy=t*size*.115
            const grad=c.createLinearGradient(-l,0,0,0)
            grad.addColorStop(0,'#ff630000');grad.addColorStop(.64,'#ffb21f');grad.addColorStop(1,'#fff9c1')
            c.fillStyle=grad;c.beginPath();c.moveTo(-l,yy);c.lineTo(0,yy-2.6);c.lineTo(0,yy+2.6);c.fill()
          }c.restore()
        }
        const stride=this.motion?(now+(m.uid||0)*17+j*97)/(m.rush?23:34):0
        if(j===0&&R>18){
          c.save();c.translate(x,y+size*.24);c.scale(1,.38)
          c.beginPath();c.arc(0,0,size*.47,0,Math.PI*2)
          c.fillStyle=TEAM[slot];c.fill();c.strokeStyle=ours?'#fff2a1':hostile?'#ff7755':EDGE[slot];c.lineWidth=3;c.stroke()
          c.restore()
        }
        shadow(c,x,y+size*.25,size*.36,size*.09)
        if(this.motion&&!j&&R>25){
          c.save();c.translate(x,y+size*.19);c.rotate(heading)
          for(let l=0;l<3;l++){
            const t=(stride/9+l/3)%1
            c.globalAlpha*=.7
            c.fillStyle=sea?'#cff9ff':'#fff0c7'
            c.beginPath();c.arc(-size*(.32+.52*t),size*.14*Math.sin(t*7+l),size*.11*(1-t),0,Math.PI*2);c.fill()
          }
          c.restore()
        }
        if(m.expedition!=null&&ART.orders){
          const w=ART.orders.width/3
          c.drawImage(ART.orders,w,0,w,w,x-size/2,y-size*.82,size,size)
        }else if(sea)drawArt(c,'landmarks',14,x,y-size*(.19+Math.sin(stride*.1)*.033),size*1.14,b.x<a.x)
        else {
          const sy=y-size*(.25+.11*surge)
          if(ours&&!j&&R>28&&this.honor)standard(c,x,sy,size,this.honor,b.x<a.x,stride)
          soldier(c,g.players[m.p].hero,stride,x,sy,size*(1.15+.12*surge),b.x<a.x)
        }
        if(j===0){
          const f=clamp(size*.44,12,17),w=f*(String(m.n).length*.61+.74)
          c.beginPath();c.roundRect(x-w/2,y+size*.38-f*.61,w,f*1.24,f*.56)
          c.fillStyle=EDGE[slot];c.fill();c.lineWidth=1.5;c.strokeStyle=ours?'#ffeb79':hostile?'#ff796a':LIGHT[slot];c.stroke()
          type(c,''+m.n,x,y+size*.38,f,'#fff','',0)
        }
      }
      c.restore()
    }
  }
  drawEffects(now,R){
    const c=this.c,tiles=this.world.cells
    this.effects=this.effects.filter(e=>now-e.birth<950)
    for(const e of this.effects){
      let life=Math.max(0,(now-e.birth)/950)
      if(e.type==='depart'||!this.motion)continue
      const {x,y}=this.point(tiles[e.i])
      if(e.type!=='support'&&(x<-160||x>this.w+160||y<-160||y>this.h+160))continue
      c.save()
      if(e.type==='support'){
        const b=this.point(tiles[e.j]),u=life*1.65
        volley(c,{x,y},b,u,Math.min(70,R*.89),e.hit)
        if(u>=1&&e.hit){c.globalAlpha=(1-life)*2.65;type(c,'−1',b.x,b.y-23,18,'#ffb798','#6e2629')}
      }else{
        const capture=e.type==='capture',heal=e.type==='recruit',s=Math.min(108,Math.max(28,R*1.35))
        const flash=(row,start,duration,scale,dx=0,dy=0)=>{
          const u=(life-start)/duration
          if(u<0||u>=1)return
          c.globalAlpha=Math.min(1,(1-u)*3)
          drawArt(c,'impact',row*4+Math.floor(u*4),x+dx,y+dy,s*scale)
        }
        if(!heal){
          const power=e.gold||e.oldCap?1.45:e.chain>1?1.15:1
          if(life<.48&&R>18&&e.p===this.g.human){
            c.save();c.translate(x,y)
            const u=life/.48
            c.globalAlpha=(1-u)**1.3;c.strokeStyle=capture?'#fff3a1':'#e3f8ff';c.lineWidth=4*(1-u)+.5
            c.beginPath();c.arc(0,0,R*power*(.35+Math.sqrt(u)*.86),0,Math.PI*2);c.stroke()
            for(let j=0;j<Math.floor(power*15);j++){
              const angle=j*2.39996+e.i,rad=R*power*(.32+u*(.65+(j%4)*.24))
              const dx=Math.cos(angle),dy=Math.sin(angle)
              c.strokeStyle=j%3===0?'#fff':capture?'#ffcd42':'#8de6ff'
              c.beginPath();c.moveTo(dx*rad,dy*rad+u*u*15)
              c.lineTo(dx*(rad+R*.23),dy*(rad+R*.23)+u*u*15);c.stroke()
            }
            c.restore()
          }
          flash(2,.04,.62,1.15,0,s*.14)
          c.save();c.translate(x,y)
          const src=this.world.cells[e.at]
          if(src)c.rotate(Math.atan2(tiles[e.i].y-src.y,tiles[e.i].x-src.x)+.58)
          c.translate(-x,-y)
          if(capture)flash(0,0,.31,1.45*power)
          else flash(3,0,.36,1.36)
          c.restore()
          flash(1,.045,.36,1.35*power)
          if(src&&R>18&&life<.43&&(e.p===this.g.human||e.foe===this.g.human)){
            c.save();c.translate(x,y)
            clash(c,Math.atan2(tiles[e.i].y-src.y,tiles[e.i].x-src.x),s*.73,life,capture,TEAM[this.g.players[e.p]?.slot]||'#fff')
            c.restore()
          }
        }
        if(capture||heal)flash(3,heal?0:.19,.65,1.56)
        if(R>20&&life>.11){
          const ty=y-s*(.21+.65*life)
          c.globalAlpha=Math.min(1,(1-life)*4)
          if(heal)type(c,'+'+e.count,x,ty,21,'#caffaa','#134926',4)
          else{
            const loss=capture?e.before:e.lost
            type(c,'−'+loss,x,ty,clamp(s*.28,16,27),'#fff4d6','#931e12',4)
            if(e.p===this.g.human&&life>.29){
              const gain=(this.world.cells[e.i].city?6:3)+(e.gold||0)
              if(e.bonus)type(c,'+'+e.bonus+['명',' troops'][this.lang],x+38,ty-3,15,'#99ffaf','#103e2b',3)
              if(capture)drawArt(c,'icons',4,x-16,ty+22,21)
              type(c,capture?'+'+gain:['격퇴됨','Blocked'][this.lang],x+(capture?9:0),ty+22,16,capture?'#ffde5e':'#ffccb9','#4f211a',3)
            }
          }
        }
      }c.restore()
    }
  }
}
