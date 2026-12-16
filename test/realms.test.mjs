import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm} from '../realms.mjs'
import {world} from './frontier.test.mjs'
import {MODES} from '../engine.mjs'
const match=()=>{let g=new Realm(world);g.s.seed=14;g.place(126);return g}
test('passage and a real treasury, deposits, debt transfer',()=>{
 const g=match(),p=g.me,t=g.lands.find(t=>t.state?.kind===1)
 const a=g.tiles[g.map.nb[t.id][0]];a.p=0;p.gold=80
 assert.ok(!g.available([t.id],p));assert.ok(g.deal(t,'pass'));assert.equal(t.state.vault,53)
 assert.ok(g.traversable(t,p));assert.ok(g.deal(t,'save'));assert.equal(p.gold,32);assert.ok(g.deal(t,'borrow'))
 const other=g.ps[1],before=other.gold;g.capture(t,other,4);assert.equal(other.gold-before,43+9);assert.equal(p.creditor.id,1)
})
test('unlimited improvements, displaced artisans, independent contracts',()=>{
 const g=match();g.me.gold=5000
 const t=g.tiles[125];t.p=0
 for(let k=0;k<10;k++)g.up(t,1)
 g.capture(t,g.ps[1],2);assert.equal(g.tiles[126].artisan,4)
 g.me.peak=g.goal-1
 for(let i=0;i<12;i++)assert.ok(g.study(i%2))
 assert.equal(g.study(0),false)
})
for(const k in MODES)test(k+' whole game',()=>{
 let g=new Realm(world,k);g.s.seed=15;g.place(g.s.start);g.auto()
 for(let n=0;n<3700&&g.s.phase!=='end';n++){
  if(g.s.phase==='choice')g.s.phase='play'
  if(g.ready())g.study(1)
  g.tick(.25)
 }
 assert.ok(g.s.winner>=0);assert.ok(g.ps.every(p=>Number.isFinite(p.gold)&&p.gold>=0))
 console.log(k,g.s.time,g.s.winner)
})
