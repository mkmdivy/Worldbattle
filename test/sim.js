const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,fs.existsSync(path.join(__dirname,'..','dist','engine.mjs'))?'../dist':'..')
const load=name=>JSON.parse(fs.readFileSync(path.join(root,'data',name+'.json')))
async function run(){
  const {Match,MODES,DIFF,prepareBoard}=await import(pathToFileURL(path.join(root,'engine.mjs')))
  const world=prepareBoard(load('board'),load('map'),load('voices'))
  const [, ,n='3',diff='normal',area='world',seed='82']=process.argv
  let state=Number(seed)
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  assert.ok(DIFF.includes(diff)&&Number.isInteger(+n)&&+n>0&&Number.isFinite(state))
  const keys=area==='all'?Object.keys(MODES):[area]
  for(const region of keys){
    assert.ok(Object.hasOwn(MODES,region))
    for(let i=0;i<+n;i++){
      const g=new Match(world,{watch:true,region,diff},random)
      let steps=0
      while(!g.over&&steps++<12000)g.step(.08)
      assert.ok(g.over&&g.t<=g.limit&&g.winner===g.ranks[0].id)
      console.log(JSON.stringify({region,diff,seconds:Math.ceil(g.t),winner:g.winner,lands:g.players.map(p=>p.lands),captures:g.players.reduce((n,p)=>p.took+n,0)}))
    }
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
