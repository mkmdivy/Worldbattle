export const palette=[
 ['#51f5ff','#09a7e7','#1762bd','#213b84'],
 ['#ffb080','#ff684c','#c82a51','#691e54'],
 ['#c5ff87','#72cf46','#259268','#12545d'],
 ['#ffde69','#ffa81f','#d96628','#8a3627'],
 ['#f5b2ff','#bb6eff','#843cdc','#442989'],
 ['#ffabce','#ff5195','#c42167','#6a2452'],
 ['#d3def2','#8da4c3','#596d94','#354466']
]
const atlas=new Image()
atlas.src=new URL('towers.webp',import.meta.url)
await atlas.decode()
const frames=[
 [[39,0,108,153],[201,0,108,152],[357,9,129,145]],
 [[29,154,127,159],[188,153,134,158],[338,155,167,158]],
 [[9,314,162,192],[174,312,157,196],[333,314,176,191]]
]
const cache=new Map()
export function render(kind,team,stage,big=false){
 const key=[kind,team,stage,big].join()
 if(cache.has(key))return cache.get(key)
 const c=document.createElement('canvas'),s=big?3:1
 c.width=240*s;c.height=308*s
 const ctx=c.getContext('2d'),[x,y,w,h]=frames[Math.max(0,stage-1)][kind],unit=atlas.width/510
 ctx.scale(s,s)
 ctx.imageSmoothingQuality='high'
 if(team===6)ctx.filter='grayscale(1) brightness(.93)'
 const scale=Math.min(237/w,(big?296:246)/h)
 ctx.drawImage(atlas,x*unit,y*unit,w*unit,h*unit,120-w*scale/2,(big?299:252)-h*scale,w*scale,h*scale)
 cache.set(key,c)
 return c
}
