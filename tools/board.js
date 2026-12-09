// data/map.json (0.5° country raster) + data/cities.json  ->  data/board.json (the game board)
// The world is cut into pointy-top hexes. A hex that is mostly land becomes a territory. Territories that touch are
// neighbours; separate land masses are joined by sea lanes (nearest pairs, so the whole board is connected).
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
const M=JSON.parse(fs.readFileSync(path.join(root,'data/map.json'),'utf8'));
const CITIES=JSON.parse(fs.readFileSync(path.join(root,'data/cities.json'),'utf8'));
const W=M.W,H=M.H,ctry=new Int16Array(W*H);
M.rle.split('|').forEach((row,y)=>{let x=0;for(const t of row.split(',')){const p=t.indexOf('.');const v=parseInt(t.slice(0,p),36),n=parseInt(t.slice(p+1),36);ctry.fill(v,y*W+x,y*W+x+n);x+=n;}});
const META=M.meta; // [ko, a2, en]
const R=+(process.argv[2]||10);          // hex radius in raster pixels (2 px per degree)
const HW=Math.sqrt(3)*R,VH=1.5*R,MINLAND=+(process.argv[3]||.5);
// the board leaves out the polar north and the far south: rows above 72°N and below 50°S
const Y0=(M.LAT0-72)/M.STEP,Y1=(M.LAT0+50)/M.STEP;
// continents (Risk style); anything unlisted is Asia
const CONT=[
 ['na','North America','북아메리카','US CA MX GL GT BZ SV HN NI CR PA CU JM HT DO BS PR'],
 ['sa','South America','남아메리카','BR AR CL PE CO VE EC BO PY UY GY SR FK'],
 ['eu','Europe','유럽','GB IE IS NO SE FI DK DE NL BE LU FR ES PT IT CH AT PL CZ SK HU SI HR BA RS ME AL MK GR BG RO MD UA BY LT LV EE'],
 ['af','Africa','아프리카','ZW ZM UG TN TZ TG SZ SS SD ZA SO SL SN RW NG NE NA MZ MA EH MR ML MW MG LY LR LS KE GW GN GH GM GA ET ER GQ EG DJ CI CD CG TD CF CM BI BF BW BJ AO DZ'],
 ['as','Asia','아시아',''],
 ['oc','Oceania','오세아니아','AU NZ PG ID TL FJ SB VU NC'],
];
const contOf=a2=>{for(let k=0;k<CONT.length;k++)if(CONT[k][3].split(' ').includes(a2))return k;return 4;};
// hex centres in raster pixels
const hexes=[];
for(let r=0;;r++){const cy=Y0+R*.6+r*VH;if(cy>Y1)break;for(let q=0;;q++){const cx=HW/2+q*HW+(r%2?HW/2:0);if(cx>W+HW/2)break;hexes.push({q,r,cx,cy});}}
const inHex=(h,x,y)=>{const dx=Math.abs(x-h.cx),dy=Math.abs(y-h.cy);return dy<=R&&dx<=HW/2&&(dx/(HW/2))*.5+dy/R<=1+1e-9;}; // pointy top
const terr=[];
for(const h of hexes){const cnt=new Map();let land=0,tot=0;
  for(let y=Math.floor(h.cy-R);y<=Math.ceil(h.cy+R);y++)for(let x=Math.floor(h.cx-HW/2);x<=Math.ceil(h.cx+HW/2);x++){
    if(!inHex(h,x+.5,y+.5))continue;tot++;if(y<0||y>=H||x<0||x>=W)continue;const c=ctry[y*W+x];if(!c)continue;land++;cnt.set(c,(cnt.get(c)||0)+1);}
  h.cnt=cnt;h.land=land;h.tot=tot;
  if(!tot||land/tot<MINLAND)continue;h.keep=1;}
// islands and small countries that no hex covers well enough still get one: the hex holding most of their land
const area=new Map();for(let i=Y0*W;i<Y1*W;i++){const c=ctry[i];if(c)area.set(c,(area.get(c)||0)+1);}
const covered=new Set();for(const h of hexes)if(h.keep)for(const [c] of h.cnt)covered.add(c);
for(const [c,a] of area){if(a<40||covered.has(c))continue;let bh=null,bn=0;for(const h of hexes){const n=h.cnt&&h.cnt.get(c)||0;if(n>bn){bn=n;bh=h;}}if(bh){bh.keep=1;covered.add(c);}}
for(const h of hexes){if(!h.keep)continue;let best=0,bc=0;for(const [c,n] of h.cnt)if(n>bc){bc=n;best=c;}
  const m=META[best-1];terr.push({...h,c:best-1,a2:m[1],land:h.land/h.tot});delete terr[terr.length-1].cnt;}
// names: the biggest real city inside the hex, else the country
const cityIn=new Map();
for(const [cell,ko,cap,rk,en] of CITIES){const x=cell%W+.5,y=Math.floor(cell/W)+.5;for(let i=0;i<terr.length;i++){if(inHex(terr[i],x,y)){const b=cityIn.get(i),sc=rk+(cap?40:0);if(!b||sc>b.sc)cityIn.set(i,{sc,rk,cap:cap?1:0,en,ko});break;}}}
for(const t of terr){let sx=0,sy=0,n=0;for(let y=Math.floor(t.cy-R);y<=Math.ceil(t.cy+R);y++)for(let x=Math.floor(t.cx-HW/2);x<=Math.ceil(t.cx+HW/2);x++){if(y<0||y>=H||x<0||x>=W||!ctry[y*W+x]||!inHex(t,x+.5,y+.5))continue;sx+=x+.5;sy+=y+.5;n++;}
  t.lx=n?sx/n:t.cx;t.ly=n?sy/n:t.cy;const k=.55;t.lx=t.cx+(t.lx-t.cx)*k;t.ly=t.cy+(t.ly-t.cy)*k;}
const out=terr.map((t,i)=>{const m=META[t.c],cy=cityIn.get(i);return {id:i,q:t.q,r:t.r,x:+t.cx.toFixed(1),y:+t.cy.toFixed(1),lx:+t.lx.toFixed(1),ly:+t.ly.toFixed(1),a2:t.a2,country:[m[2],m[0]],name:cy?[cy.en,cy.ko]:[m[2],m[0]],city:cy?(cy.cap?2:cy.rk>=62?1:0):0,cont:contOf(t.a2),nb:[]};});
// neighbours on the hex grid (odd rows shifted right)
const at=new Map(out.map(t=>[t.q+','+t.r,t.id]));
const dirs=r=>r%2?[[1,0],[-1,0],[0,-1],[1,-1],[0,1],[1,1]]:[[1,0],[-1,0],[-1,-1],[0,-1],[-1,1],[0,1]];
for(const t of out)for(const [dq,dr] of dirs(t.r)){const o=at.get((t.q+dq)+','+(t.r+dr));if(o!==undefined&&!t.nb.includes(o)){t.nb.push(o);out[o].nb.includes(t.id)||out[o].nb.push(t.id);}}
// sea lanes: join land masses (east-west wraps, so Alaska can reach Kamchatka)
const dist=(a,b)=>{let dx=Math.abs(a.x-b.x);dx=Math.min(dx,W-dx);return Math.hypot(dx,a.y-b.y);};
const comp=new Int16Array(out.length).fill(-1);let nc=0;
for(const t of out){if(comp[t.id]>=0)continue;const st=[t.id];comp[t.id]=nc;while(st.length){const v=st.pop();for(const o of out[v].nb)if(comp[o]<0){comp[o]=nc;st.push(o);}}nc++;}
const lanes=[];const link=(a,b)=>{if(out[a].nb.includes(b))return;out[a].nb.push(b);out[b].nb.push(a);lanes.push([a,b]);};
// every pair of masses closer than ~1.4 hexes gets a lane; then the closest pairs until everything is connected
const pairs=[];for(let a=0;a<out.length;a++)for(let b=a+1;b<out.length;b++){if(comp[a]===comp[b])continue;pairs.push([dist(out[a],out[b]),a,b]);}
pairs.sort((u,v)=>u[0]-v[0]);
const best=new Map();for(const [d,a,b] of pairs){const k=Math.min(comp[a],comp[b])+','+Math.max(comp[a],comp[b]);if(!best.has(k))best.set(k,[d,a,b]);}
for(const [d,a,b] of best.values())if(d<HW*2.2)link(a,b);
const par=[...Array(nc).keys()],find=i=>par[i]===i?i:(par[i]=find(par[i]));
for(const [a,b] of lanes){par[find(comp[a])]=find(comp[b]);}
for(const [d,a,b] of [...best.values()].sort((u,v)=>u[0]-v[0])){const x=find(comp[a]),y=find(comp[b]);if(x!==y){par[x]=y;link(a,b);}}
// continents: territories and Risk-style bonus
const conts=CONT.map((c,k)=>{const ids=out.filter(t=>t.cont===k).map(t=>t.id);return {key:c[0],name:[c[1],c[2]],ids,bonus:Math.max(2,Math.round(ids.length/3))};});
const board={W,H,R,y0:Y0,y1:Y1,hw:+HW.toFixed(3),lat0:M.LAT0,step:M.STEP,terr:out,lanes,conts};
fs.writeFileSync(path.join(root,'data/board.json'),JSON.stringify(board));
console.log('R',R,'territories',out.length,'lanes',lanes.length,'masses',nc,conts.map(c=>c.key+':'+c.ids.length+'(+'+c.bonus+')').join(' '));
