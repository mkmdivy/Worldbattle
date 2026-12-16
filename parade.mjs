// Each row matches the commander index in realms. Coat, trim, headwear, skin, plume.
const costumes=[
 '305fc6 ffcd4e helm ffc895 4ba8ff','b82732 ffd353 horns ffc995 e93f38',
 '087866 f9df78 wrap d98a55 44ded1','46618e f8c65d north ffcca0 f7f1cf',
 '1753ad f15c45 gat ffcb94 20203e','188257 ffce40 band 904523 fbc727',
 'a12d3c f0dfbd fur c87c40 d8422f','22519a f6da89 cavalier ffc188 f7fafc',
 'bc232b ffcc37 dragon fdc788 ef4025','d94a19 fddd58 wrap bb6631 ffc342',
 '1455ac ffd051 sun b6693b 15b4db','882334 ffd45a crown 854227 fef3dc',
 'bf3031 fbc34e crest fcc28a eb3237','31568e fbe9c2 fur f9c593 b9cfed',
 '244d8e ffe48c helm e69b65 fe4c42','117756 f8ce65 hood ffcb9a 8ef160',
 '10876e ffca3c fan b36939 20e0bc','328536 ffdd38 fan b87241 b5ea32',
 'b52d36 f6ead2 brim efad70 132444','b52b22 ffc439 sun c47839 f74b27',
 '164b88 f3bd52 brim ffc48a 995529','d63432 f9df94 brim f8bf86 c88a3a',
 '826138 f9cf71 brim f8ba77 c4a46d','a9233c f9ce37 crown c37d4e fff2dc',
 '3056a1 ffcb34 crest f6bb87 f23942','cd3139 fff4de helm f5be86 fff9ee',
 'b42b34 ffdf66 lion f8bd86 fffbea','196144 f1ca60 cavalier ffc38d e74736',
 '2557a1 ffdd71 helm fbc590 faf9ff','b77726 f7e3bc wrap c57d49 fff4da',
 '128266 ffd648 spire cf8446 ffca2e','167e47 ffcb38 crown 844220 f7462d'
].map(s=>s.split(' ').map((v,i)=>i===2?v:'#'+v))
export const frames=12
const ink='#20182c',white='#fff5cf',metal='#8097b8',gold='#ffd050'
export function pose(hero,step){
 const t=step*Math.PI*2/frames
 return {kit:costumes[hero]||costumes[0],stride:Math.sin(t),swing:Math.cos(t),hop:Math.sin(t)**2}
}
function paint(c,hero,step){
 const {kit:[coat,trim,hat,skin,plume],stride,swing,hop}=pose(hero,step)
 c.lineJoin=c.lineCap='round'
 function finish(f,w){c.fillStyle=f;c.fill();if(w){c.lineWidth=w;c.strokeStyle=ink;c.stroke()}}
 function oval(f,x,y,w,h,r=0,b=2){c.beginPath();c.ellipse(x,y,w,h,r,0,Math.PI*2);finish(f,b)}
 function poly(f,...p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();finish(f,1.8)}
 function line(f,w,...p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.lineWidth=w;c.strokeStyle=f;c.stroke()}
 function foot(d){
   const x=33+stride*d*13,y=57-Math.max(0,d*swing)*8-hop*2
   line(ink,9,32,44,x,y);oval('#744331',x+2,y,6,3,-stride*d*.35)
 }
 foot(-1)
 c.save();c.translate(0,-hop*3)
 poly(coat,30,31,9,37+swing*3,3,49+stride*3,20,47+swing*3,32,42)
 line(trim,2,8,46+stride*3,20,43+swing*3,26,40)
 oval(coat,33,40,11,10)
 line(trim,3,28,44,41,44)
 oval(skin,44-stride*6,39,4,4)
 c.restore();foot(1)
 c.translate(0,-hop*3)
 oval(ink,33,27,15,12);oval(skin,37,28,13,10)
 oval(skin,25,30,3,4,0,1.4)
 oval(ink,37,29,2.2,3.2,0,0);oval(ink,46,29,1.8,3,0,0)
 oval(white,37,28,.8,.8,0,0);oval(white,46,28,.7,.7,0,0)
 line('#e68055',2,31,32,34,32);line(ink,1.4,40,34,43,33)
 const rim=hat==='helm'||hat==='north'||hat==='crest'?metal:coat
 oval(rim,34,19,17,10)
 switch(hat){
 case 'gat':case 'brim':case 'cavalier':
   poly(plume,19,21,24,9,37,hat==='gat'?9:12,44,9,48,21)
   line(trim,3,23,18,45,18)
   oval(plume,34,21,23,2,-.03)
   if(hat==='cavalier')oval(white,17,13,11,4,.65)
   if(hat==='gat')line(trim,2,21,23,24,33,32,38)
   break
 case 'wrap':case 'fur':case 'hood':
   oval(hat==='hood'?coat:plume,33,16,17,8,-.25)
   oval(hat==='fur'?white:coat,34,19,17,5,.1)
   oval(trim,41,18,4,4);break
 case 'band':case 'fan':
   for(let i=-2;i<=2;i++)oval(i%2?plume:trim,26+i*7,11+i*i*2,4,9,i*.53)
   oval(coat,34,20,18,4);break
 case 'horns':case 'north':case 'dragon':
   if(hat==='dragon')oval(plume,26,10,12,5,-.35)
   poly(hat==='north'?white:gold,15,7,23,15,40,17,53,8,48,20,35,23,22,21)
   oval(plume,36,19,4,4);break
 case 'sun':
   poly(gold,15,35,19,14,34,8,50,16,48,22,31,21,26,37)
   for(let x=19;x<26;x+=3)line(coat,1.7,x,23,x-2,33)
   oval(plume,37,13,5,6);break
 case 'lion':
   oval(plume,33,17,19,8);for(let x of [26,44]){oval(white,x,15,6,6);oval(ink,x+1,15,3,3,0,0)}
   oval(coat,36,21,5,3);break
 case 'spire':case 'crown':
   poly(trim,18,12,27,16,35,hat==='spire'?4:9,41,16,50,11,47,22,21,22)
   oval(coat,35,18,3,3);break
 default:
   oval(plume,23,11+swing,14,5,-.35)
   if(hat==='crest')oval(plume,32,10,14,5,.21)
   oval(trim,34,21,18,3);line(white,2,31,15,38,14)
 }
 // Forearm and insignia swing against the leading foot.
 c.translate(-stride*6,1+swing)
 oval(coat,26,41,9,8);oval(trim,26,41,6,6,0,1)
 poly(coat,26,36,30,41,26,46,22,41)
}
const atlas=new Map()
export function soldier(c,hero,phase,x,y,size,flip=false){
 const step=Math.floor(phase)%frames,key=hero*frames+step
 let tile=atlas.get(key)
 if(!tile){
   tile=document.createElement('canvas');tile.width=tile.height=128
   const ctx=tile.getContext('2d');ctx.scale(2,2);paint(ctx,hero,step)
   atlas.set(key,tile)
 }
 c.save();c.translate(x,y);if(flip)c.scale(-1,1)
 c.drawImage(tile,-size/2,-size/2,size,size);c.restore()
}

// Short ribbon behind a ranged support pulse. The head follows the same arc
// for a miss and a hit until the game reports the outcome at the target.
export function volley(c,a,b,u,r,hit){
 const at=t=>[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t-4*t*(1-t)*r]
 c.save();c.lineCap='round'
 if(u<1){
   for(let j=6;j>=0;j--){
     const t=Math.max(0,u-j*.032)
     c.globalAlpha=1-j/7;c.strokeStyle=j<2?'#fffbd7':'#ffb438';c.lineWidth=4-j*.5
     c.beginPath();c.moveTo(...at(Math.max(0,t-.034)));c.lineTo(...at(t));c.stroke()
   }
   c.fillStyle='#fff';c.beginPath();c.arc(...at(u),3.6,0,Math.PI*2);c.fill()
 }else if(hit&&u<1.38){
   const t=(u-1)/.38;c.globalAlpha=1-t;c.translate(b.x,b.y)
   c.strokeStyle='#ffde71';c.lineWidth=3
   for(let i=0;i<6;i++){
     c.rotate(Math.PI/3);c.beginPath();c.moveTo(3+t*r*.36,0);c.lineTo(9+t*r*.42,0);c.stroke()
   }
 }
 c.restore()
}
export function clash(c,angle,r,life,captured,team){
 c.save();c.rotate(angle)
 const t=Math.min(1,life/.43),ease=1-(1-t)**3
 c.globalAlpha=1-t;c.lineCap='round'
 if(captured){
   for(let i=-1;i<=1;i++){
     c.strokeStyle=i===0?'#fffadc':team;c.lineWidth=i===0?5:3
     const x=r*(ease*1.35-.6)
     c.beginPath();c.moveTo(x-r*.48,r*(.27+i*.19));c.quadraticCurveTo(x,r*.18*i,x+r*.16,-r*.51);c.stroke()
   }
 }else{
   c.strokeStyle='#a1faff';c.lineWidth=5
   c.beginPath();c.arc(0,0,r*(.41+ease*.16),2,4.28);c.stroke()
   c.strokeStyle='white';c.lineWidth=2
   for(let i=-1;i<=1;i++){
     c.beginPath();c.moveTo(-r*.57,0);c.lineTo(-r*(.64+.47*ease),i*r*.42*ease);c.stroke()
   }
 }
 c.restore()
}

export function mastery(best=0){
  const rank=best>=8?3:best>=5?2:best>=3?1:0
  return {rank,next:[3,5,8,null][rank],color:['','#ee9856','#c7efff','#ffda4e'][rank]}
}
export function standard(c,x,y,size,best,flip,phase){
  const {color,rank}=mastery(best)
  if(!rank)return
  c.save();c.translate(x,y);c.scale((flip?-1:1)*size/64,size/64)
  const flutter=Math.sin(phase*Math.PI/6)*3
  c.lineCap='round';c.lineJoin='round'
  c.beginPath();c.moveTo(-14,7);c.lineTo(-23,-35)
  c.strokeStyle=ink;c.lineWidth=5;c.stroke();c.strokeStyle=gold;c.lineWidth=2;c.stroke()
  c.beginPath();c.moveTo(-23,-33);c.quadraticCurveTo(-31,-39,-48,-32+flutter)
  c.lineTo(-40,-26+flutter);c.lineTo(-46,-19+flutter);c.lineTo(-20,-18);c.closePath()
  c.strokeStyle=ink;c.lineWidth=4;c.stroke();c.fillStyle=color;c.fill()
  c.fillStyle='#522650'
  for(let i=0;i<rank;i++)c.fillRect(-28-4*i,-30+flutter*.4,2.4,6)
  c.restore()
}
