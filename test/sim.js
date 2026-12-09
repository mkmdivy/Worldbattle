// AI-only games at high speed: every game must reach an end, and report how many rounds it took
const {chromium}=require('playwright');const serve=require('./serve');
(async()=>{const srv=await serve();const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('wb_seen','1')}catch(e){}});
await p.goto(srv.url);await p.waitForTimeout(1500);
for(let k=0;k<+(process.argv[2]||3);k++){
  const r=await p.evaluate(async()=>{const W=window.__wb;W.setSpeed(400);document.body.classList.remove('idle');document.getElementById('title').hidden=true;W.newGame(4);
    W.G.players[0].ai=true;W.endTurn&&0;
    // hand the first turn to the AI as well
    const t0=Date.now();if(W.G.phase==='reinforce'){W.G.players[0].ai=true;}
    await new Promise(res=>{const st=()=>{const G=W.G;if(G.phase==='over'||Date.now()-t0>110000)return res();if(!G.players[G.cur].ai)G.players[G.cur].ai=true;if(G.cur===0&&G.phase==='reinforce'&&!G._kick){G._kick=1;W.aiTurn();}setTimeout(st,200);};st();});
    const G=W.G;const own=[0,1,2,3].map(q=>{let n=0;for(let i=0;i<G.own.length;i++)if(G.own[i]===q)n++;return n;});return {round:G.round,phase:G.phase,own,ms:Date.now()-t0};});
  console.log(JSON.stringify(r));}
console.log(errs.slice(0,5));await b.close();srv.close();})();
