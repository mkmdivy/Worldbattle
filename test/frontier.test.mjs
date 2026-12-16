import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Front} from '../frontier.mjs'
import {prepareBoard,MODES} from '../engine.mjs'
const data=k=>JSON.parse(readFileSync('data/'+k+'.json'))
export const world=prepareBoard(data('board'),data('map'))
test('Seoul opening, level, production, save',()=>{
 let g=new Front(world);g.s.seed=37;g.place(126);g.tick(4);assert.equal(g.s.time,0)
 assert.ok(g.aim(125))
 for(let i=0;i<40;i++)g.tick(.1)
 assert.equal(g.s.phase,'choice');assert.equal(g.tiles[125].p,0)
 assert.ok(g.up(g.tiles[126],1));assert.equal(g.stat(g.tiles[126]).range,3)
 assert.ok(g.stat(g.tiles[125]).income>g.stat(g.tiles[107]).income)
 const h=new Front(world,'asia',structuredClone(g.s));h.auto();g.auto()
 for(let n=0;n<100;n++){h.tick(.2);g.tick(.2)}
 assert.deepEqual(h.s,g.s)
})
for(const k in MODES)test(k,()=>{
 let g=new Front(world,k);g.s.seed=21;g.place(g.s.start);g.auto()
 for(let n=0;n<1200;n++){if(g.s.phase==='choice')g.s.phase='play';g.tick(.25)}
 assert.ok(g.ps.every(p=>Number.isFinite(p.gold)))
 assert.ok(g.lands.every(t=>t.n>=0));assert.ok(g.me.captures)
 console.log(k,g.s.phase,g.s.time,g.ps.map(p=>g.owned(p).length))
})
