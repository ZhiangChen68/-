// The mesh builder, vehicle physics, map and route finder share these centrelines.
// x is east, z is south. A point on a graded section also has a chainage s.
const {hypot,abs,sin,cos,PI,min,max}=Math
export const extent=3840
const clamp=(x,a,b)=>max(a,min(x,b))
const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t))
export const outer=[],decks=[]
function link(x,z,u,v,name='郊区公路'){
 outer.push({x,z,u,v,name})
}
for(const z of [-1680,-1200,-720,-240,240,720,960,1200,1440,1680,1920,2160,2400,2640,2880,3360,3600]){
 link(1944,z,3624,z,'浦东大道')
}
for(const x of [2184,2664,3144,3624])link(x,-1920,x,3600,'港城路')
link(1944,-1920,3624,-1920)
link(2440,-1920,2440,-1620)
link(2440,1620,2440,1920)
link(2664,-960,3144,-960,'云端公馆支路')
link(1740,3360,3600,3600,'海湾观光道')
for(const z of [-1920,-1440,-960,-480,0,480,720,960,1200,1440,1680,1920]){
 link(-1944,z,z<=-1920?-3180:-2184,z,'虹桥路')
}
link(-2184,-1920,-2184,3600,'机场东路')
link(-2184,1336,-2220,1336,'南浦引桥')
link(-2184,-1440,-2820,-1440,'航站楼路')
link(-2184,480,-2820,480,'航站楼路')
link(-2820,-1440,-2820,480,'机坪')
link(-2820,-1410,-3330,-1410,'机场滑行道')
link(-2820,463,-3330,463,'机场滑行道')
link(-3330,-1610,-3330,540,'虹桥跑道')
link(-2184,-480,-2570,-480,'航站楼路')
link(-2184,720,-3624,720,'机场南路')
link(-3624,720,-3624,3600,'虹桥环路')
for(const z of [1680,2160,2640,3360,3600])link(-3624,z,-2184,z,'虹桥环路')
link(-3144,1680,-3144,3600,'虹桥环路')
link(-2664,1680,-2664,3600,'虹桥环路')
for(const k of [-1,1]){
 for(const z of [2160,2400,2640,2880,3360,3600]){
  link(k*(z===2640?1060:264),z,k*(k>0?1944:2184),z,z===2160&&k<0?'武康路':'滨江南路')
 }
 for(const x of [264,504,744,984,1224,1464,1704,1944]){
  link(k*x,1920,k*x,x<1060?2400:3600,'滨江南路')
  if(x<1060)link(k*x,2880,k*x,3600,'滨江南路')
 }
}
link(-1944,2400,-1182,2160,'淮海西路')
link(-3180,-1920,-3180,-2320,'赛车场入口')
for(const z of [-2460,-2880,-3360,-3660])link(264,z,3624,z,'崇明环岛路')
for(const x of [264,504,1704,2664,3624])link(x,-2460,x,-3660,'崇明环岛路')
for(const x of [504,1704]){
 link(x,-1920,x,-1960)
 link(x,-2420,x,-2460)
}
link(504,-3360,1704,-2880,'东滩公路')
link(2664,-2460,3624,-2880,'东滩公路')

const buckets=new Map(),key=(x,z)=>Math.floor(x/80)*128+Math.floor(z/80)
function index(a,b,road,i){
 const dx=b.x-a.x,dz=b.z-a.z,len=hypot(dx,dz)
 const seg={a,b,road,i,dx:dx/len,dz:dz/len,len}
 for(let x=Math.floor((min(a.x,b.x)-19)/80);x<=Math.floor((max(a.x,b.x)+19)/80);x++)
 for(let z=Math.floor((min(a.z,b.z)-19)/80);z<=Math.floor((max(a.z,b.z)+19)/80);z++){
  const k=x*128+z
  if(!buckets.has(k))buckets.set(k,[])
  buckets.get(k).push(seg)
 }
 return seg
}
for(const l of outer)index(l,{x:l.u,z:l.v},null,0)
function path(id,name,len,point){
 const road={id,name,len,point,pts:[],edges:[]}
 const n=Math.ceil(len/8)
 for(let i=0;i<=n;i++){
  const s=len*i/n,t=point(s),a=point(max(0,s-.1)),b=point(min(s+.1,len))
  const d=hypot(b.x-a.x,b.z-a.z)
  const dx=(b.x-a.x)/d,dz=(b.z-a.z)/d
  const p={...t,s,dx,dz,yaw:Math.atan2(-dx,-dz)}
  road.pts.push(p)
  if(i)road.edges.push(index(road.pts[i-1],p,road,i-1))
 }
 decks.push(road)
}
const R=188,start=324,arc=3*PI*R
path('spiral','南浦螺旋引桥',start+arc+784,s=>{
 if(s<start)return {x:-2220-s,z:1336,y:0}
 if(s>start+arc){
  const t=s-start-arc
  return {x:-2544+t,z:960,y:31*(1-ease(t/784))}
 }
 const t=(s-start)/R-3*PI
 // A constant rise in the crossing section keeps the two decks well apart.
 const u=(s-start)/arc
 return {x:-2544+R*sin(t),z:1148-R*cos(t),y:31*(u-sin(u*2*PI)*.029)}
})
path('express','浦东高架路',3240,s=>({x:2440,z:1620-s,y:21*ease(min(s,3240-s)/438)}))
path('tunnel','黄浦江隧道',2120,s=>({x:s-1060,z:2640,y:-19*ease(min(s,2120-s)/493)}))
for(const x of [504,1704])path(x===504?'islandWest':'islandEast',x===504?'崇明西桥':'崇明东桥',460,s=>({x,z:-1960-s,y:9*ease(min(s,460-s)/192)}))
export const grades=Object.fromEntries(decks.map(r=>[r.id,r]))
const empty=[]
function project(edge,x,z){
 const {a,b,dx,dz,len,i,road}=edge
 const l=(x-a.x)*dx+(z-a.z)*dz,t=clamp(l/len,0,1)
 const u=a.x+dx*len*t,v=a.z+dz*len*t
 const lane=(z-a.z)*dx-(x-a.x)*dz
 const s=road?a.s+(b.s-a.s)*t:l
 return {x:u,z:v,y:road?a.y+(b.y-a.y)*t:0,dx,dz,lane,s,i,road,
  d:hypot(x-u,z-v),slope:road?(b.y-a.y)/len:0,
  beyond:!!road&&(i===0&&l<0||i===road.edges.length-1&&l>len)}
}
export function nearbyDecks(x,z){
 const results=[]
 for(const edge of buckets.get(key(x,z))||empty){
  if(!edge.road)continue
  const q=project(edge,x,z)
  if(q.d<=14.2&&!q.beyond)results.push(q)
 }
 return results
}
export function outsideRoad(x,z){
 if(abs(x)<1930&&abs(z)<1910)return false
 return (buckets.get(key(x,z))||empty).some(e=>!e.road&&project(e,x,z).d<13.65)
}
// Follow neighbouring sections only. The same point on the spiral can be
// twenty metres above a different lane, even though their map pixels coincide.
export function onGrade(p,x,z){
 const road=grades[p.grade]
 if(road){
  let best
  for(let i=max(0,p.section-3);i<=min(road.edges.length-1,p.section+3);i++){
   const t=project(road.edges[i],x,z)
   if(!best||t.d<best.d)best=t
  }
  if(best&&best.d<20&&!best.beyond)return best
  return null
 }
 if(abs(x)<1710&&abs(z)<1900)return null
 let best
 for(const q of nearbyDecks(x,z)){
  if(q.d<13&&q.d<=abs(q.lane)+.0001&&abs(q.y)<.4&&(q.s<38||q.s>q.road.len-38)&&(!best||q.d<best.d))best=q
 }
 return best
}
export const channel=(x,z)=>x>210&&z< -2110&&z> -2270
export function water(x,z){return abs(x)<210||channel(x,z)||x>2100&&z>3690}
export function inTunnel(p){return p.grade==='tunnel'&&abs(p.x)<613}
export function canStep(p,x,z){
 if(p.grade){
  const section=onGrade(p,x,z)
  if(section)return section.d<12.48
 }
 return !water(x,z)
}
export function deckBlock(x,y,z){
 if(abs(x)<1700&&abs(z)<1900)return false
 if(abs(z-2640)<13.9&&abs(x)<613&&y<0&&y> -10.04)return true
 return nearbyDecks(x,z).some(q=>y>=q.y-1.77&&y<q.y+.15)
}
export function travelOnGrade(p,x,z,radius){
 let q=onGrade(p,x,z),hit=false
 if(q){
  const cap=12.94-radius*.78
  if(abs(q.lane)>cap){
   const delta=Math.sign(q.lane)*cap-q.lane
   x-=delta*q.dz;z+=delta*q.dx;hit=true
  }
  p.grade=q.road.id;p.section=q.i
  const pitch=Math.atan(q.slope*(-q.dx*sin(p.yaw)-q.dz*cos(p.yaw)))
  const bank=Math.atan(q.slope*(q.dx*cos(p.yaw)-q.dz*sin(p.yaw))*cos(pitch))
  return {x,z,hit,y:q.y+.079,pitch,bank}
 }
 p.grade=null;p.section=0
 if(x>2098&&z>3688){
  if(p.x<=2098)x=2098
  else z=3688
  hit=true
 }
 if(channel(x,z)||x>210&&z< -2108&&z> -2272){
  z=p.z< -2190?-2272:-2108;hit=true
 }
 if(abs(x)>1700||abs(z)>1910){
  for(const lane of nearbyDecks(x,z)){
   const tunnel=lane.road.id==='tunnel'
   if(lane.s<34||lane.s>lane.road.len-34)continue
   if(tunnel?abs(x)>612:lane.y<3.9){
    x=p.x;z=p.z;hit=true;break
   }
  }
 }
 return {x,z,hit,y:0,pitch:0}
}
