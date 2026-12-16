import {Siege,stats} from './siege.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const map=JSON.parse(fs.readFileSync(new URL('./places.json',import.meta.url)))
test('every tower connected',()=>{
 const seen=new Set([0]);for(const i of seen)for(const j of map[i][4]){assert.ok(map[j][4].includes(i));seen.add(j)}
 assert.equal(seen.size,map.length)
})
for(const city of [0,52,84,69,99,16])for(let kind=0;kind<3;kind++)test('start '+city+' '+kind,()=>{
 const g=new Siege(map,city,kind)
 assert.ok(g.groups.every(ts=>ts.length===1))
 const dest=g.targets(g.tiles[city])[0];assert.ok(g.focus(dest))
 for(let i=0;i<200;i++)g.tick()
 assert.equal(g.s.phase,'learn');assert.equal(g.tiles[dest].p,0)
 const clone=new Siege(map,0,0,structuredClone(g.s))
 assert.ok(g.promote(city));assert.ok(clone.promote(city))
 assert.equal(stats(g.tiles[city]).range,2)
 for(let i=0;i<200;i++){g.tick();clone.tick()}
 assert.deepEqual(g.s,clone.s)
 while(g.s.phase==='play'&&g.s.turn<6100){g.tick();if(g.s.turn%100===0)g.promote(city)}
 assert.equal(g.s.phase,'end');assert.ok(g.tiles.every(t=>t.hp>0&&t.hp<=g.max(t)))
 console.log(city,kind,g.s.time.toFixed(0),g.s.winner,g.groups.map(a=>a.length).join('/'))
})
test('enemy conversion, earned gold, temporary protection and end state',()=>{
 const g=new Siege(map)
 const h=g.ps[1].home,t=g.tiles[h]
 assert.ok(!g.promote(h,0))
 assert.ok(!g.focus(h))
 g.capture(t,{p:0})
 assert.equal(t.p,0);assert.equal(t.kind,g.ps[0].kind)
 assert.equal(t.ward,5);assert.equal(g.ps[0].gold,21)
 g.resume()
 for(const u of g.tiles)if(u.p!==0&&g.s.phase!=='end')g.capture(u,{p:0})
 assert.equal(g.s.winner,0);assert.equal(g.groups[0].length,42)
 const time=g.s.time;g.tick();assert.equal(g.s.time,time)
})
test('new territories can fire independently',()=>{
 const g=new Siege(map);const t=g.tiles[2]
 g.capture(t,{p:0});g.resume()
 let fired=false
 for(let j=0;j<90;j++){g.tick();fired ||= g.s.shots.some(s=>s.a===t.id)}
 assert.ok(fired)
})
test('four ranks per path, independent progression and capture reset',()=>{
 const g=new Siege(map),t=g.tiles[0]
 g.ps[0].gold=5000
 for(const j of [0,1,2]){
  for(let n=0;n<4;n++)assert.ok(g.promote(0,0,j))
  const gold=g.ps[0].gold
  assert.ok(!g.promote(0,0,j));assert.equal(g.ps[0].gold,gold)
 }
 assert.equal(t.level,13);assert.equal(stats(t).range,13)
 t.hp-=10
 for(let n=0;n<10;n++)g.tick()
 assert.equal(t.hp,g.max(t)-6)
 g.capture(t,{p:1});assert.deepEqual(t.ranks,[0,0,0])
})
for(const kind of [0,1,2])test('special attack '+kind,()=>{
 const g=new Siege(map,0,kind),t=g.tiles[0]
 g.ps[0].gold=5000
 for(let i=0;i<4;i++)g.promote(0)
 t.cd=0;g.tick()
 const shots=g.s.shots.filter(h=>!h.p)
 if(kind===0)assert.equal(shots.length,2)
 if(kind===1)assert.ok(new Set(shots.map(h=>h.b)).size>=3)
 if(kind===2)assert.ok(shots.some(h=>h.a!==0&&h.force===12))
})
test('legacy saves can upgrade',()=>{
 const g=new Siege(map);delete g.tiles[0].ranks;g.tiles[0].level=4
 const loaded=new Siege(map,0,0,g.s)
 assert.deepEqual(loaded.tiles[0].ranks,[1,1,1])
})
test('manual hit, follow-up, ammo, recharge and phase lock',()=>{
 const g=new Siege(map),i=g.targets(g.tiles[0])[0]
 assert.ok(!g.strike(0));assert.ok(g.strike(i))
 for(let j=0;j<3;j++)g.tick()
 assert.ok(g.strike(i));assert.equal(g.s.shots.at(-1).force,6)
 assert.ok(g.strike(i));assert.equal(g.s.shots.at(-1).force,3)
 assert.ok(!g.strike(i))
 for(let j=0;j<17;j++){g.resume();g.tick()}
 assert.equal(g.s.ammo,1)
 g.s.phase='learn';assert.ok(!g.strike(i))
})
for(const [kind,key] of [[0,'bounce'],[0,'burst'],[1,'lens'],[1,'ice'],[2,'finish'],[2,'burn']])test(key,()=>{
 const g=new Siege(map,0,kind),t=g.tiles[0];g.ps[0].gold=500
 assert.ok(!g.specialize(0,key));g.promote(0);assert.ok(g.specialize(0,key));assert.ok(!g.specialize(0,key))
 const i=g.targets(t)[0],u=g.tiles[i]
 g.focus(i);t.cd=0
 if(key==='ice'||key==='finish'){u.p=1;u.kind=2;u.level=1;u.hp=18;u.cd=3;g.update()}
 g.tick()
 const shots=g.s.shots.filter(h=>!h.p)
 if(key==='burst')assert.equal(shots.length,3)
 if(key==='lens'){assert.equal(shots.length,1);assert.equal(shots[0].force,16)}
 while(g.s.turn<shots[0].due)g.tick()
 if(key==='bounce')assert.ok(g.s.shots.some(h=>h.a===i))
 if(key==='burn')assert.equal(g.s.shots.filter(h=>h.dot).length,3)
 if(key==='ice')assert.ok(u.cd>3)
 if(key==='finish')assert.equal(u.p,0)
})
for(const gift of ['loot','breach'])test(gift,()=>{
 const g=new Siege(map),t=g.tiles[0];g.ps[0].gold=500
 g.promote(0);g.specialize(0,'bounce');g.promote(0);g.promote(0)
 assert.ok(g.specialize(0,gift));const gold=g.ps[0].gold
 g.capture(g.tiles[g.targets(t)[0]],{p:0,gift})
 if(gift==='loot')assert.equal(g.ps[0].gold,gold+17)
 else assert.ok(g.s.shots.length>0)
})
