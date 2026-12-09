// a human plays a little: tap home, tap a neutral neighbour, drag a send; screenshots along the way
const {chromium}=require('playwright');const serve=require('./serve');const out=process.argv[2]||'/tmp';
(async()=>{const srv=await serve();const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('wb_seen3','1');localStorage.setItem('wb_seats3','["you","ai","ai","ai"]');localStorage.setItem('wb_snd','{"on":false,"music":false}')}catch(e){}});
await p.goto(srv.url);await p.waitForTimeout(2000);await p.screenshot({path:out+'/r0_title.png'});
await p.click('#tPlay');await p.waitForTimeout(1200);await p.screenshot({path:out+'/r1_count.png'});
await p.waitForFunction(()=>window.__wb.running,null,{timeout:8000});
const before=await p.evaluate(()=>{const G=window.__wb.G;let n=0;for(const o of G.own)if(o===0)n++;return n;});
// tap home, then a weak neighbour, using real screen taps
const tapAt=async i=>{const pt=await p.evaluate(i=>{const h=document.querySelector(`.hit[data-i="${i}"]`).getBoundingClientRect();return {x:h.x+h.width/2,y:h.y+h.height/2};},i);await p.touchscreen.tap(pt.x,pt.y);};
const plan=await p.evaluate(()=>{const W=window.__wb,G=W.G,B=W.B(),h=G.players[0].home;let t=B.terr[h].nb.filter(o=>G.own[o]!==0&&G.own[o]!==-2).sort((a,b)=>G.arm[a]-G.arm[b])[0];if(t===undefined)t=B.terr[h].nb.find(o=>G.own[o]===0);return [h,t];});
await tapAt(plan[0]);await p.waitForTimeout(300);await p.screenshot({path:out+'/r2_select.png'});
await tapAt(plan[1]);await p.waitForTimeout(250);await p.screenshot({path:out+'/r3_march.png'});
await p.waitForTimeout(2500);
const after=await p.evaluate(()=>{const G=window.__wb.G;let n=0;for(const o of G.own)if(o===0)n++;return n;});
// tap a glowing hex directly and catch the capture effects
const eat=await p.evaluate(()=>{const g=document.querySelectorAll('.eat');return g.length;});
const tgt=await p.evaluate(()=>{const W=window.__wb,G=W.G,B=W.B();for(let i=0;i<B.terr.length;i++){if(G.own[i]===0||G.own[i]===-2)continue;if(B.terr[i].nb.some(o=>G.own[o]===0&&G.arm[o]>=3))return i;}return -1;});
if(tgt>=0){await tapAt(tgt);await p.waitForTimeout(700);await p.screenshot({path:out+'/r7_capture.png'});}
console.log('glowing',eat,'tapped',tgt);
await p.click('#autoB');await p.waitForTimeout(600);await p.screenshot({path:out+'/r6_auto.png'});
await p.waitForTimeout(15000);await p.screenshot({path:out+'/r4_later.png'});
const shots=await p.evaluate(()=>document.querySelectorAll('#board circle.mt').length);console.log('cannonballs in flight',shots);
await p.evaluate(()=>{for(let k=0;k<5;k++)document.getElementById('zOut').click();});await p.waitForTimeout(500);await p.screenshot({path:out+'/r5_world.png'});
const st=await p.evaluate(()=>{const G=window.__wb.G;return {t:G.t.toFixed(1),own:G.players.map((q,i)=>{let n=0;for(const o of G.own)if(o===i)n++;return n;}),marches:G.marches.length};});
console.log({plan,before,after,st},errs.slice(0,5));await b.close();srv.close();})();
