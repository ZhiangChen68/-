import {outer,decks} from './region.js'
import {H,bridges,stations} from './roads.js'
import {homes,driveway} from './places.js'
import {point,length,entryX} from './circuit.js'

const {abs,hypot,max,min,atan2,cos,sin}=Math
const clamp=(v,l=0,r=1)=>min(r,max(l,v))
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const at=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:(a.y||0)+((b.y||0)-(a.y||0))*t})
const cross=(ax,az,bx,bz)=>ax*bz-az*bx
const eps=.00001

// Split the street grid at actual intersections. Elevated sections and the
// tunnel only attach to the surface graph at their ends, even at crossings.
function network(){
 const nodes=[],edges=[],lookup=new Map()
 function node(p,privateNode=false){
  const id=Math.round(p.x*1e3)+','+Math.round(p.z*1e3)
  if(!privateNode&&lookup.has(id))return lookup.get(id)
  const n={x:p.x,z:p.z,y:p.y||0,arcs:[],index:nodes.length}
  nodes.push(n)
  if(!privateNode)lookup.set(id,n)
  return n
 }
 function connect(a,b,grade=''){
  if(a===b||a.arcs.some(e=>e.to===b))return
  const d=distance(a,b)
  if(d<eps)return
  edges.push({a,b,d,grade})
  a.arcs.push({to:b,d});b.arcs.push({to:a,d})
 }
 const streets=[]
 function road(x,z,u,v){streets.push({x,z,dx:u-x,dz:v-z,cuts:[0,1]})}
 for(const a of outer)road(a.x,a.z,a.u,a.v)
 for(const k of [-1,1]){
  for(let x=264;x<=1944;x+=240)road(k*x,-1920,k*x,1920)
  for(let z=-1920;z<=1920;z+=240)road(k*(bridges.includes(z)?744:264),z,k===-1&&z===960?-1760:k*1944,z)
 }
 for(const [i,p] of stations.entries()){
  const [x,z]=i===5?[p.x,-2880]:[i<4?Math.sign(p.x)*264:[-2184,0,3144,-1464][i-4],p.z]
  road(p.x,p.z,x,z)
 }
 for(const h of homes){
  const d=driveway(h)
  road(d.x,d.z,d.x,h.z+54)
 }
 for(let i=0;i<streets.length;i++)for(let j=0;j<i;j++){
  const a=streets[i],b=streets[j]
  const d=cross(a.dx,a.dz,b.dx,b.dz),x=b.x-a.x,z=b.z-a.z
  if(!d)continue
  const u=cross(x,z,b.dx,b.dz)/d,v=cross(x,z,a.dx,a.dz)/d
  if(u< -eps||u>1+eps||v< -eps||v>1+eps)continue
  a.cuts.push(clamp(u));b.cuts.push(clamp(v))
 }
 for(const r of streets){
  let a
  for(const t of r.cuts.sort((x,y)=>x-y)){
   const b=node({x:r.x+t*r.dx,z:r.z+t*r.dz})
   if(a)connect(a,b)
   a=b
  }
 }
 function arc(pts,id){
  let prev
  for(const [i,p] of pts.entries()){
   const next=node(p,i!==0&&i!==pts.length-1)
   if(i)connect(prev,next,id)
   prev=next
  }
 }
 for(const d of decks)arc(d.pts,d.id)
 for(const z of bridges)arc(Array.from({length:63},(_,i)=>{
  const x=-744+24*i
  return {x,z,y:H(x)}
 }),'bridge')
 const gate=node(point(-270))
 connect(node({x:entryX,z:-2320}),gate)
 let last=gate
 for(let i=1;i<284;i++){
  const next=node(point(-270+length*i/284),true)
  connect(last,next,'track');last=next
 }
 connect(last,gate,'track')
 return {nodes,edges}
}
let graph
function project(p,a,b){
 const dx=b.x-a.x,dz=b.z-a.z
 return clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1))
}
export function snap(p,player=false){
 graph??=network()
 const grade=player?(p.grade||(p.deck?'bridge':'')):p.grade
 let best=null,score=Infinity
 for(const edge of graph.edges){
  if(grade&&edge.grade!==grade)continue
  const {a,b}=edge,t=project(p,a,b),q=at(a,b,t)
  const height=player&&p.kind!=='air'?abs(q.y-(p.y||0))*4:0
  const s=(p.x-q.x)**2+(p.z-q.z)**2+height**2
  if(s<score){best={...q,t,edge};score=s}
 }
 return best
}
// Sparse A* over split intersections. The first and last edges are partial
// so a marker on a long straight never asks for a detour to its far end.
export function computePath(from,to){
 if(from.kind==='air')return compact([from,to])
 const a=snap(from,true),b=snap(to)
 if(!a||!b)return null
 const start=distance(from,a)<14?[a]:[from,a]
 if(a.edge===b.edge)return compact([...start,b])
 const cost=new Map(),parents=new Map(),seen=new Set(),queue=[]
 function consider(n,d,prev){
  if(d>=(cost.get(n)??Infinity))return
  cost.set(n,d);parents.set(n,prev)
  const f=d+distance(n,b)
  let i=queue.length
  while(i>0&&queue[i-1].f<f)i--
  queue.splice(i,0,{n,f})
 }
 for(const n of [a.edge.a,a.edge.b])consider(n,distance(a,n),null)
 while(queue.length){
  const {n}=queue.pop()
  if(seen.has(n))continue
  if(n===b.edge.a||n===b.edge.b){
   const path=[]
   for(let q=n;q;q=parents.get(q))path.push(q)
   return compact([...start,...path.reverse(),b])
  }
  seen.add(n)
  const prev=parents.get(n)||a
  for(const e of n.arcs)if(!seen.has(e.to)){
   const len=distance(prev,n),d=e.d
   const alignment=(n.x-prev.x)*(e.to.x-n.x)+(n.z-prev.z)*(e.to.z-n.z)
   const penalty=len>.01&&alignment<len*d*.942?18:0
   consider(e.to,cost.get(n)+d+penalty,n)
  }
 }
 return null
}
function compact(path){
 const pts=[]
 for(const p of path){
  const prev=pts.at(-1),d=prev?distance(prev,p):0
  if(prev&&d<.01)continue
  pts.push({x:p.x,y:p.y??0,z:p.z,s:(prev?.s||0)+d})
 }
 return pts
}
export function measure(pts,p,previous=0){
 let best=Infinity,idx=0,along=0
 for(let i=max(0,previous-4);i<min(pts.length-1,previous+25);i++){
  const a=pts[i],b=pts[i+1],t=project(p,a,b),q=at(a,b,t)
  const d=hypot(distance(q,p),p.kind==='air'?0:2.5*(p.y-q.y))
  if(d<best){best=d;idx=i;along=a.s+t*(b.s-a.s)}
 }
 return {distance:best,idx,along,remain:pts.at(-1).s-along}
}
export function lookAhead(pts,index,s){
 let i=min(index,pts.length-2)
 if(i<0)return pts[0]
 while(i<pts.length-2&&pts[i+1].s<s)i++
 const a=pts[i],b=pts[i+1],angle=atan2(a.x-b.x,a.z-b.z)
 return {...at(a,b,clamp((s-a.s)/(b.s-a.s))),angle}
}
export function nextTurn(pts,p,status){
 const {idx,along,remain}=status
 const aim=lookAhead(pts,idx,along+max(18,abs(p.speed)*.85))
 const angle=atan2(p.x-aim.x,p.z-aim.z)-p.yaw
 const err=atan2(sin(angle),cos(angle))
 if(abs(err)>2.25&&p.kind!=='air')return {turn:'掉头',icon:'↶',d:0}
 if(p.kind==='air')return {turn:'飞往目标',icon:abs(err)<.15?'↑':err<0?'↗':'↖',d:remain}
 for(let i=idx+1;i<pts.length-1;i++){
  const a=pts[i-1],b=pts[i],c=pts[i+1],d=b.s-along
  if(d<2)continue
  const u=b.x-a.x,v=b.z-a.z,w=c.x-b.x,x=c.z-b.z
  const turn=atan2(cross(u,v,w,x),u*w+v*x)
  if(abs(turn)>.278)return {turn:turn>0?'右转':'左转',icon:turn>0?'↱':'↰',d}
 }
 return {turn:'抵达目的地',icon:'⚑',d:remain}
}
