// one full human turn through the real buttons, then the AI turns, back to the player
const {chromium}=require('playwright');const serve=require('./serve');const out=process.argv[2]||'/tmp';
(async()=>{const srv=await serve();const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('wb_seen2','1');localStorage.setItem('wb_seats','["you","ai","ai","ai"]');localStorage.setItem('wb_snd','{"on":false,"music":false}')}catch(e){}});
await p.goto(srv.url);await p.waitForTimeout(1800);await p.click('#tPlay');await p.waitForTimeout(600);
const click=t=>p.evaluate(t=>{for(const b of document.querySelectorAll('#acts .btn'))if(b.textContent===t){b.click();return true;}return false;},t);
const pair=await p.evaluate(()=>{const W=window.__wb,G=W.G,B=W.B();let best=null;for(let i=0;i<B.terr.length;i++){if(G.own[i]!==0)continue;for(const o of B.terr[i].nb)if(G.own[o]!==0&&(!best||G.arm[o]<G.arm[best[1]]))best=[i,o];}
  while(G.left>0)W.tapTerritory(best[0]);W.tapTerritory(best[0]);W.tapTerritory(best[1]);return best;});
await p.waitForTimeout(300);await click('All-out');await p.waitForTimeout(3500);
const st1=await p.evaluate(()=>({pending:!!window.__wb.G.pending,own:window.__wb.G.own[0]}));await p.screenshot({path:out+'/f1_conquer.png'});
if(st1.pending){await click('Move');}await p.waitForTimeout(400);
await click('Done attacking');await p.waitForTimeout(300);
await p.evaluate(()=>{const W=window.__wb,G=W.G,B=W.B();for(let i=0;i<B.terr.length;i++){if(G.own[i]!==0||G.arm[i]<2)continue;const o=B.terr[i].nb.find(o=>G.own[o]===0);if(o!==undefined){W.tapTerritory(i);W.tapTerritory(o);return;}}});
await p.waitForTimeout(300);await p.screenshot({path:out+'/f2_fortify.png'});
await click('Move')||await click('End turn');
await p.waitForTimeout(2500);await p.screenshot({path:out+'/f3_ai.png'});
const t0=Date.now();await p.waitForFunction(()=>{const G=window.__wb.G;return G.cur===0&&G.phase==='reinforce'||G.phase==='over';},null,{timeout:120000});
console.log('AI turns took',Date.now()-t0,'ms; round',await p.evaluate(()=>window.__wb.G.round));
await p.waitForTimeout(500);await p.screenshot({path:out+'/f4_back.png'});
await p.evaluate(()=>{for(let k=0;k<6;k++)document.getElementById('zOut').click();});await p.waitForTimeout(400);await p.screenshot({path:out+'/f5_far.png'});
console.log(pair,st1,errs.slice(0,5));await b.close();srv.close();})();
