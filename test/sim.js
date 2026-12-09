// AI-only games at high speed: every game must reach an end, and report how many rounds it took
const {chromium}=require('playwright');const serve=require('./serve');
(async()=>{const srv=await serve();const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('wb_seen2','1');localStorage.setItem('wb_snd','{"on":false,"music":false}')}catch(e){}});
await p.goto(srv.url);await p.waitForTimeout(2000);
for(let k=0;k<+(process.argv[2]||3);k++){
  const r=await p.evaluate(async()=>{const W=window.__wb;W.setSpeed(400);W.setSeats(['ai','ai','ai','ai']);W.start(null);
    const t0=Date.now();
    await new Promise(res=>{const st=()=>{const G=W.G;if(G.phase==='over'||Date.now()-t0>170000)return res();setTimeout(st,200);};st();});
    const G=W.G;const own=[0,1,2,3].map(q=>{let n=0;for(let i=0;i<G.own.length;i++)if(G.own[i]===q)n++;return n;});return {round:G.round,phase:G.phase,winner:G.winner,own,ms:Date.now()-t0};});
  console.log(JSON.stringify(r));await p.evaluate(()=>{document.getElementById('end').hidden=true;});}
console.log(errs.slice(0,5));await b.close();srv.close();})();
