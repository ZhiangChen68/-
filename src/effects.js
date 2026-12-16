import * as T from 'three'
import {H} from './roads.js'
// Sliding tires leave two continuous strips. The ring buffer bounds memory for long drives.
export function tireMarks(scene){
 const count=480
 const geo=new T.BufferGeometry(),coords=new T.BufferAttribute(new Float32Array(count*18),3)
 geo.setAttribute('position',coords.setUsage(T.DynamicDrawUsage))
 let head=0,prev=null,prevPose=null
 const mat=new T.MeshBasicMaterial({color:0x110f17,side:T.DoubleSide,transparent:true,opacity:.39,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 const track=new T.Mesh(geo,mat);track.frustumCulled=false
 scene.add(track)
 return (p,braking)=>{
  if(!p||p.kind!=='car'||Math.abs(p.speed)<6||(!braking&&!(p.brake&&Math.abs(p.speed)>22))){
   prev=prevPose=null
   if(!p){head=0;geo.setDrawRange(0,0)}
   return
  }
  const d=prevPose?Math.hypot(prevPose.x-p.x,prevPose.z-p.z):Infinity
  if(d<.36)return
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
  const curr=[-1.02,-.76,.76,1.02].map(w=>{
   let x=p.x+1.44*s+w*c,z=p.z+1.44*c-w*s
   return [x,p.deck?H(x)+.12:p.y+.008-Math.sin(p.pitch)*1.44,z]
  })
  if(prev&&d<5){
   for(const k of [0,2]){
    const vs=[prev[k],prev[k+1],curr[k],curr[k],prev[k+1],curr[k+1]]
    for(let i=0;i<6;i++)coords.setXYZ((head%count)*6+i,...vs[i])
    head++
   }
   coords.needsUpdate=true
   geo.setDrawRange(0,Math.min(head,count)*6)
  }
  prevPose={x:p.x,z:p.z};prev=curr
 }
}
