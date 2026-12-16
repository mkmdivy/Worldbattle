import {Realm,stats,rank} from '../bastion.mjs'
import {prepareBoard,MODES} from '../engine.mjs'
import fs from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
const data=k=>JSON.parse(fs.readFileSync('data/'+k+'.json'))
const w=prepareBoard(data('board'),data('map'))
test('first choice freezes time, branches, tech and defense',()=>{
 const g=new Realm(w)
 g.step(60);assert.equal(g.s.time,0)
 g.build(126)
 for(let i=0;i<40;i++)g.step(.25)
 assert.equal(g.s.phase,'choice');assert.equal(g.land,2)
 g.step(100);assert.equal(g.s.time,10)
 const h=new Realm(w,'asia',structuredClone(g.s))
 assert.ok(g.up(126,0));assert.equal(g.s.phase,'play');assert.ok(!g.build(g.s.first))
 assert.ok(h.build(h.s.first));assert.equal(h.s.wave,null)
 g.s.gold=5000
 for(let k of [1,2,0,1,2,0,1,2])assert.ok(g.up(126,k))
 assert.equal(rank(g.towers[0].a),4);assert.equal(stats(g.towers[0].a).power,16)
 assert.ok(!g.up(126,0));assert.ok(g.master(126,0));assert.equal(g.stats(g.towers[0]).power,20)
})
for(let key in MODES)test(key,()=>{
 const g=new Realm(w,key)
 assert.ok(g.build(g.s.start))
 for(let i=0;i<10000&&g.s.phase!=='won';i++){
  g.step(.25)
  if(g.ready)g.learn(g.s.study.length,[0,0,0,0,0,1,0,0,0,0,1,0][g.s.study.length])
  if(g.s.phase==='lost')break
  let a=g.towers[0].a
  if(g.land>=3&&Math.min(...a)<3)g.up(g.s.start,a.indexOf(Math.min(...a)))
  if(g.s.gold>=g.price){
   let t=Object.values(g.s.tiles).find(t=>t.ours&&!t.a&&g.map.nb[t.id].some(j=>!g.s.tiles[j]?.ours))
   if(t)g.build(t.id)
  }
 }
 console.log(key,g.land,g.goal,g.s.life,g.s.waves,g.s.study.length,g.s.time);assert.equal(g.s.phase,'won');assert.equal(g.s.study.length,12)
})
test('unprotected base loses to marching enemies and cannot spend after defeat',()=>{
 const g=new Realm(w)
 g.build(126);for(let n=0;n<40;n++)g.step(.25)
 g.up(126,2)
 for(let n=0;n<3000&&g.s.phase==='play';n++)g.step(.25)
 assert.equal(g.s.phase,'lost');assert.equal(g.s.life,0);assert.ok(!g.up(126,1))
})
test('new and old saves and alternate research',()=>{
 const g=new Realm(w)
 g.build(126)
 assert.ok(!g.learn(0,0))
 const save=structuredClone(g.s)
 delete save.study;delete save.life
 const h=new Realm(w,'asia',save)
 assert.equal(h.s.life,5);h.s.peak=h.goal-1
 for(let k=0;k<12;k++){assert.ok(h.learn(k,1));assert.ok(!h.learn(k,1))}
 h.launch()
 const j=new Realm(w,'asia',structuredClone(h.s))
 for(let i=0;i<60;i++){h.step(.2);j.step(.2)}
 assert.deepEqual(h.s,j.s)
})
