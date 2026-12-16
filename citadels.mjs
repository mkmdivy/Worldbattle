// One set of geometry for the carousel, the map and the upgrade portrait.
export const palette=[
 ['#51f5ff','#09a7e7','#1762bd','#213b84'],
 ['#ffb080','#ff684c','#c82a51','#691e54'],
 ['#c5ff87','#72cf46','#259268','#12545d'],
 ['#ffde69','#ffa81f','#d96628','#8a3627'],
 ['#f5b2ff','#bb6eff','#843cdc','#442989'],
 ['#ffabce','#ff5195','#c42167','#6a2452'],
 ['#d3def2','#8da4c3','#596d94','#354466']
]
const ink='#152445',dark='#293657',stone='#eeebd9',sand='#ccbcaa',shade='#81829c',deep='#515978',gold='#ffc04c',light='#fff5a2',bronze='#b1622d'
export const collection=new Map()
export function render(kind,team,stage,island=false){
 const key=[kind,team,stage,island].join('.')
 if(collection.has(key))return collection.get(key)
 const cn=document.createElement('canvas'),s=island?3:1.55
 cn.width=240*s;cn.height=308*s
 const c=cn.getContext('2d');c.scale(s,s);c.translate(120,236)
 const [glow,bright,color,night]=palette[team]
 c.lineJoin='round';c.lineCap='round'
 function finish(fill,stroke=ink,w=1.6){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
 }
 function poly(coords,...style){
  c.beginPath();for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath();finish(...style)
 }
 function line(x,y,r,b,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(r,b);finish(null,col,w)}
 function oval(x,y,r,h,...style){c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);finish(...style)}
 function rect(x,y,r,h,fill){c.fillStyle=fill;c.fillRect(x,y,r,h)}
 function grad(x,y,u,v,cols){
  const g=c.createLinearGradient(x,y,u,v);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g
 }
 function halo(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'cf');g.addColorStop(1,col+'00');oval(x,y,r,r,g,null)
 }
 function ring(x,y,r,h,cols=[stone,sand,shade,deep],closed=true){
  const k=r*.25
  c.beginPath();c.moveTo(x-r,y-h);c.lineTo(x-r,y);c.ellipse(x,y,r,k,0,Math.PI,0,true);c.lineTo(x+r,y-h)
  if(!closed)c.ellipse(x,y-h,r,k,0,0,Math.PI)
  c.closePath()
  finish(grad(x-r,y,x+r,y,cols))
  if(closed)oval(x,y-h,r,k,cols[0])
  c.beginPath();c.ellipse(x,y-h,r-.7,k-.6,0,Math.PI,Math.PI*.56,true);finish(null,'#ffffffaa',1.25)
 }
 const brass=[light,gold,bronze,'#6a362d']
 function flag(x,y,size){
  line(x,y,x,y+size*1.35,ink,3);line(x-.5,y,x-.5,y+size*1.35,gold,1)
  c.save();c.translate(x,y);c.scale(size/30,size/30)
  const p=new Path2D('M0 2 Q11 -3 20 2 Q29 7 43 2 L34 12 L41 20 Q31 24 19 18 Q12 15 0 20Z')
  c.fillStyle=grad(0,0,40,0,[color,bright,color,night,bright]);c.fill(p);c.strokeStyle=ink;c.lineWidth=1.5;c.stroke(p)
  poly([9,3,13,9,9,15,5,9],light,null)
  line(1,3,1,18,gold,2);oval(0,0,2.4,2.4,gold);c.restore()
 }
 function arch(x,y,w,h,lit=false){
  c.beginPath();c.moveTo(x-w,y);c.lineTo(x-w,y-h*.62);c.quadraticCurveTo(x-w,y-h*.87,x,y-h);c.quadraticCurveTo(x+w,y-h*.87,x+w,y-h*.62);c.lineTo(x+w,y);c.closePath();finish(grad(x,y,x,y-h,[night,ink,'#0e1632']),sand,1.3)
  if(lit){rect(x-w*.38,y-h*.55,w*.76,h*.42,light);halo(x,y-h*.4,w*2.7,gold)}
 }
 function wall(x,y,r,h){
  ring(x,y,r,h)
  for(let j=1;j<h/8;j++){
   let yy=y-j*8
   c.beginPath();c.ellipse(x,yy,r,r*.25,0,Math.PI,0,true);finish(null,'#46345b38',.8)
   for(let dx=-r+(j%2?7:2);dx<r;dx+=12){
    const y0=yy+Math.sqrt(r*r-dx*dx)*.25
    line(x+dx,y0,x+dx,y0+6,'#312c493b',.8)
   }
  }
  ring(x,y,r+2.5,5)
  ring(x,y-h+5,r+2,5,[sand,shade,deep,dark])
  ring(x,y-h,r+4,5)
 }
 function cap(x,y,r,h){
  const apex=y-h,bottom=y+r*.23
  poly([x-r,y,x-r*.6,y-h*.19,x,apex,x+r*.6,y-h*.19,x+r,y,x,bottom],night,ink,2.4)
  poly([x-r,y,x-r*.6,y-h*.19,x,apex,x-4,bottom-1],bright,null)
  poly([x-4,bottom-1,x,apex,x+r*.52,y+3],color,null)
  poly([x-r,y,x-r*.6,y-h*.19,x,apex,x-r*.44,y-6],glow,null)
  for(const a of [.31,.55,.77]){
   const w=r*a*.74
   poly([x-w,apex+h*a,x,apex+h*a+3*a,x+w,apex+h*a,x,apex+h*a+7*a],ink+'70',null)
  }
  line(x-r,y,x,bottom,gold,2.4);line(x,bottom,x+r,y,bronze,2.4)
  line(x-r*.59,y-h*.19,x,apex,light,1.3);oval(x,apex,3.8,4,gold)
 }
 function turret(x,y,r,h){
  wall(x,y,r,h);arch(x-1,y-h+22,r*.25,14,true)
  cap(x,y-h-5,r+7,r*2.52)
 }
 function gem(x,y,r,h){
  halo(x,y,r*3.5,bright)
  poly([x,y-h,x+r,y-2,x,y+h,x-r,y-2],bright,ink,2.8)
  poly([x,y-h,x-2,y+2,x-r,y-2],glow,null)
  poly([x,y+h,x+r,y-2,x-2,y+2],color,null)
  poly([x,y-h,x-r*.4,y-4,x-2,y+2,x+3,y-3],'#ffffffdc',null)
  line(x-r,y-2,x,y+h,glow,1.5)
 }
 function pine(x,y,h){
  rect(x-1,y-h/3,3,h/3,'#493044')
  for(let i=0;i<3;i++){
   let a=y-h*(.04+i*.23),w=h*(.24-i*.03)
   poly([x-w,a,x,a-h*.56,x+w,a,x,a+2],i===2?'#206770':'#144855',ink,1)
   poly([x-w,a,x,a-h*.56,x-1,a-3],i===2?'#6ac591':'#3cae85',null)
  }
 }
 if(island){
  const edge=[[-102,0],[-86,18],[-56,26],[-39,32],[-16,34],[12,37],[44,31],[59,27],[85,18],[102,0]]
  for(let i=1;i<edge.length;i++){
   const [x,y]=edge[i-1],[u,v]=edge[i]
   poly([x,y,u,v,u*.73,v+17+9*Math.sin(i),x*.7,y+16+10*Math.cos(i)],['#46557a','#2e3556','#162444'][i%3],ink)
  }
  oval(0,0,102,34,grad(-72,0,80,0,['#97d96b','#488c64','#21516a']),ink,2.8)
  for(const [x,y,h] of [[-69,-5,51],[66,-5,62],[79,3,41],[-86,4,36]])pine(x,y,h)
 }
 oval(0,6,74,16,'#11153166',null)
 ring(0,1,64,10,[shade,deep,dark,ink])
 ring(0,-8,65,6,team===6?[stone,sand,shade,deep]:brass)
 ring(0,-13,61,8,[sand,shade,deep,dark])
 oval(0,-21,56,12,night,ink)
 if(stage>=2){
  turret(-39,-30,13,64);turret(39,-30,13,64)
 }
 wall(0,-21,37,44)
 ring(0,-55,40,6,brass)
 if(kind===0){
  wall(0,-58,27,64)
  for(const a of [-17,0,17])arch(a,-78-Math.abs(a)*.23,4,23,true)
  ring(0,-98,27,3,brass,false)
  flag(0,-217,26);cap(0,-129,39,58)
  ring(0,-156,17,3,brass,false)
  turret(-38,-23,14,52);turret(38,-23,14,52)
  gem(0,-130,9,14)
 }else if(kind===1){
  wall(0,-62,26,32)
  ring(0,-96,37,9,[glow,bright,color,night]);ring(0,-103,40,5,brass)
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1)
   poly([24,-93,40,-108,53,-164,37,-146,33,-124,15,-110],grad(15,0,54,0,[night,color,bright,light]),ink,2)
   line(39,-110,53,-164,gold,2);gem(48,-158,5,12);c.restore()
  }
  oval(0,-167,37,37,null,gold,2.5);oval(0,-167,32,32,null,light,.8)
  gem(0,-167,22,44);gem(0,-112,7,10)
  for(const a of [-36,36]){wall(a,-20,13,36);ring(a,-60,14,5,brass);gem(a,-79,9,20)}
 }else{
  flag(-6,-216,31)
  wall(0,-59,32,78)
  arch(0,-95,7,25,true);arch(-22,-104,3,15,true);arch(22,-104,3,15,true)
  ring(0,-82,35,7,[glow,bright,color,night],false)
  ring(0,-135,42,12,[glow,bright,color,night]);ring(0,-145,44,5,brass)
  for(let j=0;j<10;j++){
   let x=Math.cos(j*.628)*38,y=Math.sin(j*.628)*9-149
   poly([x-6,y,x-7,y-14,x+6,y-14,x+6,y+1],stone)
   rect(x+1,y-13,4,13,shade)
  }
  for(const a of [-40,40]){wall(a,-21,15,58);ring(a,-83,18,6,brass);cap(a,-88,18,19)}
 }
 ring(0,-61,25,4,team===6?[stone,sand,shade,deep]:[glow,bright,color,night],false)
 arch(0,-11,11,34,true)
 for(const x of [-21,21]){
  poly([x-5,-56,x+5,-56,x+5,-30,x,-25,x-5,-30],color,bronze,1)
  line(x,-52,x,-33,glow,1.5)
 }
 for(let i=0;i<3;i++){
  const w=12+i*3,y=-9+i*5
  poly([-w,y,w,y,w+3,y+5,-w-3,y+5],i===0?shade:sand,deep,1)
 }
 if(island){pine(-65,16,35);pine(61,14,30);pine(71,12,19)}
 if(stage>=2){for(const x of [-53,53]){flag(x,-109,12);turret(x,-15,10,40)}}
 if(stage>=3){gem(0,-60,8,11);for(const x of [-54,54])gem(x,-123,6,14)}
 collection.set(key,cn);return cn
}
