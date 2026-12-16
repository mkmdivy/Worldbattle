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
