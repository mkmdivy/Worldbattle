// Fixed-resolution layers keep the little skyline crisp at any screen density.
export function horizon(canvas){
 const ctx=canvas.getContext('2d'),pi=Math.PI,round=Math.round
 let W,H,sea,mid,wide,still,flags,sun,rocks,unit,seed
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const r=n=>Math.floor(rand()*n)
 let c
 function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
 function oval(x,y,w,h,col){
  for(let i=-h;i<=h;i++){
   let l=round(w*Math.sqrt(1-i*i/h/h))
   box(x-l,y+i,l*2+1,1,col)
  }
 }
 function gradient(top,height,palette){
  for(let i=0;i<height;i++){
   const k=i/height*(palette.length-1),lo=Math.floor(k),f=k-lo
   box(0,top+i,W,1,'rgb('+[16,8,0].map(s=>round(((palette[lo]>>s)&255)*(1-f)+((palette[lo+1]>>s)&255)*f)).join(',')+')')
  }
 }
 function cloud(x,y,size){
  const layers=['#ef948f','#ffb18e','#ffdaab','#fff2c9']
  const piles=[]
  for(let i=0;i<19;i++){const dx=r(size*2)-size,sy=1+round((.13+rand()*.21)*(size-Math.abs(dx)*.73));piles.push([x+dx,y-r(sy),sy+r(5),sy])}
  for(let k=3;k>=0;k--)for(const [a,b,w,h] of piles)oval(a,b-k,w,h,layers[k])
  box(x-size,y+2,2*size,2,'#ffb18e')
  for(let i=0;i<12;i++)box(x-size+r(size*2),y+r(6),r(size/2)+3,1,i%3?'#ffc999':'#ffe6b4')
 }
 function spruce(x,y,h,tone){
  const [ink,mid,lit]=tone
  box(x,y-h,1,h,ink)
  for(let i=1;i<h-1;i++){
   let l=Math.floor(i*.25*(.72+(i%5)*.09)+rand()*1.5)
   box(x-l,y-h+i,2*l+1,1,ink)
   box(x-l,y-h+i,l,1,mid)
   if(i%4<2)box(x-l,y-h+i,1+r(2),1,lit)
  }
 }
 const pine=['#152947','#155359','#359275'],pine2=['#10203e','#193656','#246164']
 function roof(x,y,w,h,col){
  for(let j=0;j<h;j++){
   let l=round((w+2)*j/h)
   box(x-l-1,y-h+j,l*2+3,1,'#362347')
   box(x-l,y-h+j,l*2+1,1,col[0])
   box(x-l,y-h+j,round(l*1.35),1,col[1])
   if(j%4===0)box(x-l,y-h+j,l*2+1,1,'#50274477')
   box(x-l,y-h+j,1,1,col[2])
  }
  box(x-w-2,y,w*2+5,2,'#362347')
 }
 function tower(x,y,w,h,top=1,flag=false){
  let a=y-h
  box(x-w-1,a-1,w*2+3,h+2,'#292544');box(x-w,a,w*2+1,h,'#ae7583')
  box(x-w,a,w+3,h,'#ffe6b8');box(x-w,a,2,h,'#fff6d5');box(x+w-2,a,3,h,'#634669')
  for(let j=0;j<h/2;j++)box(x-w+r(w*2-1),a+r(h),2,1,'#763b582f')
  for(let j=0;j<h-5;j+=11){
   box(x-w-1,a+j,2*w+3,1,'#573954');box(x-w,a+j+1,w+4,1,'#e5ac8a')
   for(const dx of [-3,2]){box(x+dx,a+j+4,2,4,'#42304b');box(x+dx,a+j+3,1,2,'#42304b')}
  }
  if(top){
   const height=round(w*(top===2?2.45:1.55))
   roof(x,a,w,height,['#852d54','#e24e47','#ff9c59'])
   if(flag){flags.push([x,a-height-9]);box(x,a-height-10,1,12,'#382951');box(x-1,a-height-11,3,2,'#ffcc67')}
  }else for(let dx=-w-1;dx<=w;dx+=5){
   box(x+dx,a-4,4,5,'#402749');box(x+dx,a-3,3,3,dx>1?'#bd8692':'#ffedbc')
  }
 }
 function island(x,y,w,h){
  const cols=['#2e3654','#504161','#85596b','#b17068','#ed9b66']
  for(let dx=-w;dx<=w;dx++){
   const l=dx/w,z=y-round(h*(.5+.45*Math.cos(l*pi*.8)+.065*Math.sin(l*12)))-r(3)
   const k=Math.floor((Math.sin(dx*.24)+Math.cos(dx*.35)-l+3)*.65)
   box(x+dx,z,1,y-z+2,cols[k])
   box(x+dx,z,1,r(6)+3,'#234650');box(x+dx,z,1,r(3)+2,'#53936a');box(x+dx,z,1,1,'#dbbd64')
   if(r(4)===1)box(x+dx,z+8,1,r(8),cols[Math.min(4,k+1)])
   if(r(5)===0)box(x+dx,y+r(4),r(7)+2,1,'#fcdfa7')
  }
  for(let i=0;i<28;i++){
   let dx=r(w*2)-w
   if(Math.abs(dx)>23)spruce(x+dx,y-3-h*(.42+.45*Math.cos(dx/w*pi*.8)),8+r(19),pine)
  }
 }
 function build(){
  seed=2026;flags=[];rocks=[];wide=canvas.clientWidth/canvas.clientHeight>1.17
  H=wide?254:328;W=Math.max(128,round(canvas.clientWidth*H/canvas.clientHeight))
  canvas.width=W;canvas.height=H
  still=document.createElement('canvas');still.width=W;still.height=H;c=still.getContext('2d')
  sea=round(H*(wide?.63:.60));mid=round(W*(wide?.725:.61));sun=round(W*(wide?.52:.18));unit=wide?1:.86
  gradient(0,sea,[0x28468c,0x467fc1,0x80ccdb,0xffd69a,0xffa471])
  for(let i=0;i<100;i++)box(r(W),r(sea*.8),r(25),1,'#fffadb1e')
  oval(sun,sea-27,30,30,'#ffdc905a');oval(sun,sea-27,24,24,'#fff2b0');oval(sun,sea-27,22,22,'#fffaca')
  for(let i=0;i<7;i++)cloud(r(W),sea-11-r(42),10+r(24))
  cloud(3,sea*.46,wide?48:26);cloud(W-9,sea*.42,wide?59:27)
  for(let i=0;i<50;i++)box(r(W),sea-3-r(36),r(24),1,'#fff2c884')
  for(let j=0;j<3;j++){
   const col=['#c78088','#8f6487','#4c5681'][j]
   for(let x=0;x<W;x++){
    let h=Math.max(0,round((Math.abs(Math.sin(x*.038+j*11))**3*16+6+Math.sin(x*.12)*3+Math.cos(x*.023)*6)*(1-j*.21)-j*2+r(3)))
    box(x,sea-h,1,h,col)
    if(j===2&&r(6)===0&&h>2)spruce(x,sea-h+3,4+r(6),[col,col,col])
   }
  }
  gradient(sea,H-sea,[0xf9bd93,0x7abcd0,0x3e97b4,0x31699b,0x153961])
  for(let i=0;i<W*1.6;i++)box(r(W),sea+r(H-sea),1+r(10),1,r(2)?'#b2fcf74d':'#29235230')
  // Stone keep on the headland.
  c.save();c.translate(mid,sea+round(H*.082));c.scale(unit,unit)
  island(0,0,85,32)
  tower(-20,-28,7,32,2,true);tower(18,-29,6,40,2)
  tower(4,-29,9,57,2,true);tower(-7,-28,7,45,1)
  tower(22,-23,10,26,0);tower(-27,-22,8,24,0)
  tower(-4,-25,17,27,0);tower(-18,-24,5,32,1);tower(13,-23,5,32,1)
  for(let j=0;j<3;j++){
   box(-8+j,-39+j,10-j*2,15-j,'#432c4f');box(-6,-40,6,4,'#432c4f')
  }
  for(let i=0;i<6;i++)box(-8-i,-24+i,10+i*2,1,i%2?'#e7ac83':'#895565')
  for(let i of [-52,-39,33,45]){
   const y=-18+r(5);tower(i,y,5,9+r(4),1)
  }
  for(let i=0;i<22;i++){
   const x=r(118)-59
   if(Math.abs(x)>14)spruce(x,-10-r(10),9+r(14),pine)
  }
  c.restore()
  flags=flags.map(([x,y])=>[mid+x*unit,sea+round(H*.082)+y*unit])
  const h=sea-11
  for(let k=0;k<2;k++){
   let x=k?W*.93:W*.075
   if(Math.abs(x-mid)>80){island(round(x),sea+5,32,10);tower(round(x),h+9,4,15,2)}
  }
  for(let side of [-1,1]){
   for(let i=0;i<52;i++){
    let x=side<0?r(W*.28):W-r(W*.28),dist=side<0?x:W-x
    let h=round((1-dist/(W*.3))*(wide?53:64))+r(13)
    spruce(x,H+6,h,pine2)
   }
  }
  for(let i=0;i<W;i++){
   const h=r(5)+round(Math.abs(i/W-.5)**2*44)
   box(i,H-h,1,h,'#10203e');if(r(5)===0)box(i,H-h,1,2,'#ffac53')
  }
 }
 function ship(x,y,k){
  c.save();c.translate(round(x),round(y));c.scale(k,k)
  box(-10,-2,20,2,'#502c49');box(-8,0,15,2,'#362346');box(-1,-18,1,18,'#362346')
  for(let j=0;j<12;j++){box(0,-16+j,1+j*.68,1,'#fff1c8');box(-2-j*.5,-16+j,1+j*.5,1,'#f1ac80')}
  box(-6,-19,6,2,'#ed4e54');box(-16,2,26,1,'#fff0c4');c.restore()
 }
 let last=0
 function loop(t){
  if(!canvas.isConnected)return
  requestAnimationFrame(loop)
  if(canvas.parentElement.hidden||document.hidden||t-last<55)return
  last=t
  if(!still)build()
  c=ctx;c.drawImage(still,0,0)
  for(const [x,y] of flags){
   for(let i=1;i<17;i++){
    let fy=y+Math.sin(i*.48-t/190)*1.3
    box(x+i,fy,1,i>12?17-i:5,'#b52e50');box(x+i,fy,1,i>12?16-i:3,'#ff554c');box(x+i,fy,1,1,'#ffb755')
   }
  }
  for(let i=0;i<110;i++){
   const h=(i*17)%65,x=sun+Math.sin(i*157.3+t/2400)*(5+h*.78)
   if(x<mid-87*unit||h>H*.09)box(x,sea+1+h,2+(i%8),1,i%2?'#fff1b7':'#ffc37f')
  }
  for(let i=0;i<9;i++){
   const x=(i*51+t*.007)%(W+16)-8,y=sea-34-(i*17)%47+Math.sin(t/1200+i)*3
   box(x,y,2,1,'#343455');let f=Math.sign(Math.sin(t/177+i));box(x-1,y-f,1,1,'#343455');box(x+2,y-f,1,1,'#343455')
  }
  ship(W*(wide?.54:.17)+Math.sin(t/5300)*10,sea+H*.136+Math.sin(t/490),1)
  ship(W*.89+Math.sin(t/4700)*6,sea+H*.115+Math.sin(t/590),.68)
 }
 new ResizeObserver(()=>{still=null}).observe(canvas)
 requestAnimationFrame(loop)
}
