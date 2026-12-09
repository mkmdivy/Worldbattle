// one pass of screenshots for eyeballing the whole UI: title, lobby, play (HUD), combo row, score sheet; desktop and phone
const {chromium}=require('playwright');const out=process.argv[2]||'/tmp';
(async()=>{const b=await chromium.launch();
for(const [nm,vp] of [['d',{viewport:{width:1280,height:800}}],['m',{viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true}]]){
const p=await b.newPage(vp);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('ttm_help','1')}catch(e){}});
await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.waitForTimeout(4500);
await p.screenshot({path:`${out}/a_${nm}_1title.png`});
await p.click('#lgPlay');await p.waitForTimeout(2600);await p.screenshot({path:`${out}/a_${nm}_2lobby.png`});
await p.evaluate(()=>{const T=window.__ttm,G=T.G;T.beginMatch();for(let i=0;i<1400;i++){T.step();}for(const n of G.nations)n.rp=0;const sc=document.getElementById('sci');if(sc)sc.hidden=true;});
await p.waitForTimeout(6500);await p.screenshot({path:`${out}/a_${nm}_3play.png`});
await p.evaluate(()=>{const T=window.__ttm,G=T.G;const me=G.nations[T.ME.nid];T.cam.tw=null;T.cam.s=2.2;T.cam.ox=innerWidth/2-me.lx*2.2;T.cam.oy=innerHeight/2-me.ly*2.2;});
await p.waitForTimeout(500);await p.screenshot({path:`${out}/a_${nm}_4far.png`});
await p.evaluate(()=>document.getElementById('ab_decline').click());await p.waitForTimeout(500);await p.screenshot({path:`${out}/a_${nm}_5market.png`});
await p.evaluate(()=>{document.getElementById('mkX').click();document.getElementById('sVP').click();});await p.waitForTimeout(400);await p.screenshot({path:`${out}/a_${nm}_6score.png`});
console.log(nm,errs.slice(0,4));await p.close();}
await b.close();})();
