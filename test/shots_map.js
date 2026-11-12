// screenshots of the map at three zooms after a few minutes of play (for eyeballing the renderer)
const {chromium}=require('playwright');const out=process.argv[2]||'/tmp';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('ttm_help','1')}catch(e){}});
await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.waitForTimeout(2500);await p.click('#lgPlay');await p.waitForTimeout(300);
await p.evaluate(()=>{const T=window.__ttm,G=T.G;T.beginMatch();for(let i=0;i<1500;i++)T.step();const sc=document.getElementById('sci');if(sc)sc.hidden=true;});
for(const [s,nm,x,y] of [[1.9,'far',360,120],[5,'mid',null,null],[11,'near',null,null]]){
  await p.evaluate(([s,x,y])=>{const T=window.__ttm,G=T.G;let cx=x,cy=y;if(cx===null){let best=null;for(const z of T.BT.values())if(!best||z.heat>best.heat)best=z;cx=best?best.sx/best.w:360;cy=best?best.sy/best.w:120;}
    T.cam.tw=null;T.cam.s=s;T.cam.ox=innerWidth/2-cx*s;T.cam.oy=innerHeight/2-cy*s;for(let i=0;i<20;i++)T.step();},[s,x,y]);
  await p.waitForTimeout(700);await p.screenshot({path:`${out}/map_${nm}.png`});}
console.log(errs.slice(0,3));await b.close();})();
