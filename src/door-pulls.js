import * as T from 'three'

// Build in the manufacturer's local door section. The panel fitting pass
// later moves the grip, its return and the dark socket by the same amount.
export function outerPull(shell,kit,m,id,s,flank,rear=false){
 const {steps,loft,facet,bake,rail}=kit
 const suv=id==='modely',gt=id==='porsche',f8=id==='ferrari'
 const z0=suv?(rear?1.134:.087):rear?1.087:.044
 const sample=t=>{
  const a=2*t-1
  if(f8){
   const z=.156+.152*t,h=.635+.002*t,span=Math.sin(t*Math.PI)**.291
   return {z,b:h,h:h+(.019+.031*t)*span,k:span}
  }
  if(gt){
   const z=.384+.095*a,d=.019*Math.sin(t*Math.PI)**.436,h=.72-.003*a
   return {z,b:h-d,h:h+d,k:d/.019}
  }
  const z=z0+.108*a,h=(suv?.973:.853)+z0*.055+.007*a
  const heel=T.MathUtils.smoothstep(t,.56,.87),k=Math.sin(Math.PI*t)**.373
  return {z,b:h-.009*k,h:h+(.008+.015*heel)*k,k}
 }
 const pull=new T.Group(),socket=new T.Group()
 const surface=steps(44,0,Math.PI,a=>{
  const t=.5-.499995*Math.cos(a),{z,b,h,k}=sample(t)
  const p=(r,d)=>flank(z,b+(h-b)*r,d)
  const edge=(r,w)=>flank(z,b+(h-b)*r+w*k,.0025)
  const points=f8?[[.025,-.009],[.03,.004],[.054,.004+.026*k],[.137,.006+.03*k],
   [.346,.005+.034*k],[.783,.005+.029*k],[.949,.005+.023*k],[.979,.003],[.985,-.009]]:
   gt?[[.022,-.013],[.036,.003],[.113,.006],[.246,.009],[.521,.011],
   [.769,.0095],[.909,.006],[.967,.0035],[.985,-.01]]:
   [[.016,-.011],[.029,.002],[.117,.0048],[.229,.0063],[.497,.0069],
   [.82,.006],[.9,.005],[.954,.003],[.977,-.011]]
  const section=points.map(([frac,d])=>p(frac,d))
  return {section,back:[edge(0,-.0014),edge(.5,0),edge(1,.0014)]}
 })
 const skin=f8||gt?m.paint:m.trim
 const band=(mat,i,j)=>loft(pull,mat,surface.map(row=>row.section.slice(i,j+1)),s<0)
 band(skin,gt?3:1,8);band(m.trim,0,gt?3:1)
 band(m.trim,7,9)
 loft(pull,m.vent,surface.map(({section:r})=>[r.at(-1),r[0]]),s<0)
 facet(pull,skin,surface[0].section);facet(pull,skin,surface.at(-1).section)
 loft(socket,m.vent,surface.map(row=>row.back),s<0)
 for(const i of [0,2])rail(socket,m.vent,surface.map(v=>v.back[i]),.00117,48)
 if(gt){
  // Telescoping guides stay in the socket as the grip extends.
  for(const t of [.14,.86]){
   const {z,b,h}=sample(t)
   const p=flank(z,b+.54*(h-b),-.018)
   kit.box(pull,m.trim,...p,.044,.018,.02)
  }
 }
 bake(socket);bake(pull)
 const group=new T.Group()
 group.name='exterior handle'
 group.userData={swing:s,rearDoor:rear,handle:id}
 for(const obj of socket.children)obj.name='handle socket'
 for(const obj of pull.children)obj.name='moving grip'
 group.add(...socket.children,...pull.children)
 shell.add(group)
}

// Install the pivots after the sports cars and saloons have gone through
// their final width corrections. The groups also move with the door hinge.
export function fitPulls(frame){
 const pulls=[]
 for(const mount of frame.children.filter(o=>o.userData.handle)){
  const {swing:side,rearDoor:rear,handle:id}=mount.userData
  const index=(rear?2:0)+(side>0?1:0),axis=new T.Group()
  axis.name='handle pivot'
  const bounds=new T.Box3()
  for(const obj of mount.children)if(obj.name==='handle socket'){
   obj.geometry.computeBoundingBox()
   bounds.union(obj.geometry.boundingBox)
  }
  const pivot=bounds.getCenter(new T.Vector3())
  const gt=id==='porsche',f8=id==='ferrari'
  if(f8)pivot.y=bounds.max.y-.008
  else if(!gt)pivot.z+=.062
  axis.position.copy(pivot)
  for(const obj of [...mount.children])if(obj.name==='moving grip'){
   obj.position.copy(pivot).negate();axis.add(obj)
  }
  mount.add(axis)
  pulls[index]=amount=>{
   if(gt)axis.position.x=pivot.x+side*amount*.032
   else if(f8)axis.rotation.z=side*amount*.291
   else axis.rotation.y=-side*amount*.348
  }
 }
 return state=>pulls.forEach((move,i)=>move(state?.[i]||0))
}
