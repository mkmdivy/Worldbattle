// Device-independent gesture state. Screen coordinates use CSS pixels.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
export const HOLD=235
export function beginGesture(point,source,eligible,touch,now){
  return {start:point,last:point,source,eligible,touch,order:eligible&&!touch,moved:false,
    born:now,time:now,vx:0,vy:0}
}
export function armGesture(d,now){
  if(d?.touch&&d.eligible&&!d.moved&&now-d.born>=HOLD)d.order=true
}
export function moveGesture(d,point,now){
  armGesture(d,now)
  if(!d.moved&&Math.hypot(point.x-d.start.x,point.y-d.start.y)<(d.touch?10:5))return null
  const dx=point.x-d.last.x,dy=point.y-d.last.y,dt=clamp(now-d.time,6,64)
  const w=d.moved?.54:1
  d.vx=clamp((1-w)*d.vx+w*dx/dt,-2.3,2.3)
  d.vy=clamp((1-w)*d.vy+w*dy/dt,-2.3,2.3)
  d.moved=true;d.last=point;d.time=now
  return d.order?null:{dx,dy}
}
export function momentum(d,now){
  if(!d?.moved||d.order||now-d.time>70||Math.hypot(d.vx,d.vy)<.12)return null
  return {x:d.vx,y:d.vy,time:now}
}
export function glide(v,now){
  const dt=clamp(now-v.time,0,50),decay=Math.exp(-dt/134)
  const dx=v.x*134*(1-decay),dy=v.y*134*(1-decay)
  v.x*=decay;v.y*=decay;v.time=now
  return {dx,dy,done:Math.hypot(v.x,v.y)<.022}
}
export function pinch(a,b){
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,size:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))}
}
