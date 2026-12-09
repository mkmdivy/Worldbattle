// phone screenshots: title, the first deploy, an attack with dice, the board zoomed out
const {chromium}=require('playwright');const serve=require('./serve');const out=process.argv[2]||'/tmp';
(async()=>{const srv=await serve();const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
await p.addInitScript(()=>{try{localStorage.setItem('wb_seen2','1');localStorage.setItem('wb_seats','["you","ai","ai","ai"]');localStorage.setItem('wb_snd','{"on":false,"music":false}')}catch(e){}});
await p.goto(srv.url);await p.waitForTimeout(2500);await p.screenshot({path:out+'/s1_title.png'});
await p.click('#tPlay');await p.waitForTimeout(900);await p.screenshot({path:out+'/s2_deploy.png'});
// place everything on a border territory, then attack
const plan=await p.evaluate(()=>{const W=window.__wb,G=W.G,B=W.B();let best=-1,bs=-1;for(let i=0;i<B.terr.length;i++){if(G.own[i]!==0)continue;const en=B.terr[i].nb.filter(o=>G.own[o]!==0);if(en.length&&G.arm[i]>bs){bs=G.arm[i];best=i;}}
  while(G.left>0)W.tapTerritory(best);const en=B.terr[best].nb.find(o=>G.own[o]!==0);W.tapTerritory(best);W.tapTerritory(en);return [best,en];});
await p.waitForTimeout(600);await p.screenshot({path:out+'/s3_target.png'});
await p.evaluate(()=>{for(const b of document.querySelectorAll('#acts .btn'))if(b.textContent==='Roll'){b.click();break;}});await p.waitForTimeout(450);await p.screenshot({path:out+'/s4_dice.png'});
await p.waitForTimeout(800);await p.click('#zOut');await p.click('#zOut');await p.waitForTimeout(400);await p.screenshot({path:out+'/s5_world.png'});
console.log(plan,errs.slice(0,5));await b.close();srv.close();})();
