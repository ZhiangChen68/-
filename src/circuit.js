import * as T from 'three'

// The coordinate convention matches the vehicle rigs. Positive lateral offsets
// point to the driver's right. The pit straight runs east towards the river.
export const center={x:-2910,z:-2890}
const design=[
 [0,550],[365,550],[596,517],[707,385],[699,221],[590,123],[375,116],
 [256,74],[260,-53],[372,-124],[554,-158],[659,-273],[611,-439],[447,-531],
 [155,-543],[-18,-478],[-150,-310],[-303,-295],[-421,-462],[-560,-519],
 [-691,-451],[-744,-310],[-674,-177],[-449,-91],[-422,69],[-565,193],
 [-686,334],[-598,484],[-381,550]
]
const curve=new T.CatmullRomCurve3(design.map(([x,z])=>new T.Vector3(center.x+x,0,center.z+z)),true)
curve.arcLengthDivisions=6000
export const length=curve.getLength()
export const km=(length/1000).toFixed(2)
const count=Math.ceil(length/3.8),stride=length/count
const points=curve.getSpacedPoints(count)
export const samples=points.slice(0,-1).map((a,i)=>{
 const b=points[i+1],prev=points[(i+count-1)%count]
 const dx=b.x-a.x,dz=b.z-a.z,k=1/Math.hypot(dx,dz)
 const nx=b.x-prev.x,nz=b.z-prev.z,l=1/Math.hypot(nx,nz)
 return {x:a.x,z:a.z,ux:dx*k,uz:dz*k,dx:nx*l,dz:nz*l,s:i*stride}
})
const wrap=s=>(s%length+length)%length
export function point(s,lane=0){
 const v=wrap(s)/stride,i=Math.floor(v),u=v-i
 const a=samples[i%count],b=samples[(i+1)%count]
 const dx=a.dx+(b.dx-a.dx)*u,dz=a.dz+(b.dz-a.dz)*u
 return {x:a.x+(b.x-a.x)*u-lane*dz,z:a.z+(b.z-a.z)*u+lane*dx,dx,dz,yaw:Math.atan2(-dx,-dz)}
}
export function curvature(s,r=19){
 const a=point(s-r),b=point(s+r)
 return Math.atan2(a.dx*b.dz-a.dz*b.dx,a.dx*b.dx+a.dz*b.dz)/(2*r)
}
const cells=new Map()
const key=(x,z)=>x+z*128
for(const a of samples){
 for(let x=Math.floor((a.x-83)/80);x<=Math.floor((a.x+83)/80);x++)
 for(let z=Math.floor((a.z-83)/80);z<=Math.floor((a.z+83)/80);z++){
  const cell=key(x,z)
  if(!cells.has(cell))cells.set(cell,[])
  cells.get(cell).push(a)
 }
}
export function locate(x,z){
 const section=cells.get(key(Math.floor(x/80),Math.floor(z/80)))
 if(!section)return null
 let best=null,d2=Infinity
 for(const a of section){
  const dx=x-a.x,dz=z-a.z
  const t=Math.min(stride,Math.max(0,dx*a.ux+dz*a.uz))
  const r=(dx-t*a.ux)**2+(dz-t*a.uz)**2
  if(r<d2){d2=r;best=a}
 }
 if(d2>80**2)return null
 const {ux,uz}=best,dx=x-best.x,dz=z-best.z
 const lane=dz*ux-dx*uz,d=Math.sqrt(d2)
 const s=wrap(best.s+Math.min(stride,Math.max(0,dx*ux+dz*uz)))
 return {s,d,lane,dx:ux,dz:uz}
}
export const space=(a,b)=>wrap(a-b+length*.5)-length*.5
export const raceway=(x,z)=>Math.abs(x-center.x)<871&&Math.abs(z-center.z)<675
export const asphalt=11.6,barrier=18.9
export const entryX=center.x-270
export const openPit=(s,side)=>side>0&&Math.abs(space(s,-270))<15
export const entry=(x,z)=>Math.abs(x-entryX)<13&&z>center.z+554&&z<-1906
export const gateStep=length/46
export const gates=Array.from({length:46},(_,i)=>({...point((i+1)*gateStep),y:.056}))
// Slow before a turn using available lateral acceleration and braking distance.
// The animated racing line and the AI use the same target profile.
export const profile=samples.map(a=>Math.abs(curvature(a.s)))
export function targetSpeed(s,grip=15,brake=16,maxSpeed=74){
 let speed=maxSpeed
 const n=Math.floor(wrap(s)/stride)
 for(let i=0;i<=43;i+=2){
  const bend=profile[(n+i)%count]
  if(bend<.0002)continue
  speed=Math.min(speed,Math.sqrt(grip/bend+2*brake*Math.max(0,i*stride-9)))
 }
 return speed
}
export const grid=slot=>point(-5.5-slot*7,(slot%2?1:-1)*3.75)
