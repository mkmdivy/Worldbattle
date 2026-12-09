// AI-only real-time games at high speed: every game must end; prints game time
const {chromium}=require('playwright');const serve=require('./serve');
(async()=>{const srv=await serve();const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('wb_seen3','1');localStorage.setItem('wb_snd','{"on":false,"music":false}')}catch(e){}});
await p.goto(srv.url);await p.waitForTimeout(2000);
for(let k=0;k<+(process.argv[2]||3);k++){
  const r=await p.evaluate(async(d)=>{const W=window.__wb;W.setSpeed(30);W.setSeats(['ai','ai','ai','ai']);W.setDiff(d[0]);W.setRegion(d[1]);W.start(null,false);
    const t0=Date.now();await new Promise(res=>{const st=()=>{if(W.G.over||Date.now()-t0>150000)return res();setTimeout(st,250);};st();});
    const G=W.G;const own=[0,1,2,3].map(q=>{let n=0;for(let i=0;i<G.own.length;i++)if(G.own[i]===q)n++;return n;});return {region:G.region,acts:G.own.filter(o=>o!==-2).length,gameMin:+(G.t/60).toFixed(1),over:G.over,winner:G.winner,own,ms:Date.now()-t0};},[process.argv[3]||'normal',process.argv[4]||'europe']);
  console.log(JSON.stringify(r));await p.evaluate(()=>{document.getElementById('end').hidden=true;});}
console.log(errs.slice(0,5));await b.close();srv.close();})();
