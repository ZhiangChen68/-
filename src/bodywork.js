import * as T from 'three'
import {fitPulls} from './door-pulls.js'
import {crumple} from './crumple.js'
import {rearStorage} from './tesla-luggage.js'
import {doorLayout,doorTrim,rearDoor,teslaOpenings,sportOpenings,driftOpening} from './doors.js'

// Hinge X, front and rear door edges, sill, belt.
const outline={
 gt:[1.001,-.894,.569,.209,.764],
 drift:driftOpening,
 trail:[.984,-.793,.37,.458,1.139],
 electric:[.976,-1.02,.225,.267,.926],
 ...teslaOpenings,
 ...sportOpenings
}

// Split the actual baked exterior into hinge pieces on first use. Preserve
// normals on every cut edge, including the mirror and curved side glass.
function cutMesh(mesh,planes,innerEdge){
 const g=mesh.geometry,verts=g.attributes.position.array,norm=g.attributes.normal.array
 const uv=mesh.material.map||mesh.material.userData.printed?g.attributes.uv?.array:null,size=uv?8:6
 const inner=[],outer=[],ids=g.index?.array
 let cut=false
 function at(i){
  const k=(ids?ids[i]:i)*3
  const point=[verts[k],verts[k+1],verts[k+2],norm[k],norm[k+1],norm[k+2]]
  if(uv)point.push(uv[k/3*2],uv[k/3*2+1])
  return point
 }
 function emit(poly,buffer){
  for(let i=2;i<poly.length;i++)buffer.push(...poly[0],...poly[i-1],...poly[i])
 }
 function split(poly,plane){
  const a=[],b=[]
  let prev=poly.at(-1),d=plane(prev)
  for(const pt of poly){
   const h=plane(pt)
   if((d<0)!==(h<0)){
    const v=prev.map((u,j)=>u+(pt[j]-u)*d/(d-h))
    a.push(v);b.push(v)
   }
   ;(h>=0?a:b).push(pt)
   prev=pt;d=h
  }
  return [a,b]
 }
 const [lateral,lower,upper,front,rear]=planes
 function clipEnd(poly){
  for(const plane of [front,rear]){
   const [a,b]=split(poly,plane)
   emit(b,outer)
   if(a.length<3)return
   poly=a
  }
  // The inner skin stays out of the aperture. Leave the floor and the
  // dashboard in place while the outer painted surface swings away.
  cut=true
  emit(split(poly,innerEdge)[0],inner)
 }
 for(let i=0,n=ids?ids.length:verts.length/3;i<n;i+=3){
  let poly=[at(i),at(i+1),at(i+2)]
  for(const plane of [lateral,lower,upper]){
   const [a,b]=split(poly,plane)
   emit(b,outer);poly=a
   if(poly.length<3)break
  }
  if(poly.length<3)continue
  // Sample long polygons in narrow bands near the shut lines. Otherwise a
  // vertical triangle would turn the rounded lower corner into a diagonal.
  const y=poly.map(p=>p[1]),lo=Math.min(...y),hi=Math.max(...y)
  if(hi-lo>.04&&[front,rear].some(plane=>{
   const d=poly.map(plane)
   return Math.min(...d)<.048&&Math.max(...d)>-.048
  })){
   for(let h=Math.ceil(lo*30)/30;h<hi;h+=1/30){
    const [above,below]=split(poly,p=>p[1]-h)
    if(below.length>2)clipEnd(below)
    poly=above
   }
  }
  if(poly.length>2)clipEnd(poly)
 }
 if(!cut)return null
 function part(data){
  const geo=new T.BufferGeometry()
  const n=data.length/size,pos=new Float32Array(n*3),nor=new Float32Array(n*3)
  const coords=uv?new Float32Array(n*2):null
  for(let i=0;i<n;i++){
   for(let j=0;j<3;j++){pos[i*3+j]=data[i*size+j];nor[i*3+j]=data[i*size+3+j]}
   if(uv){coords[i*2]=data[i*size+6];coords[i*2+1]=data[i*size+7]}
  }
  if(uv)geo.setAttribute('uv',new T.BufferAttribute(coords,2))
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(nor,3))
  return new T.Mesh(geo,mesh.material)
 }
 return [part(inner),part(outer)]
}
function makeDoors(frame,shape,m,kit,originals,id,deform){
 const doors=[],hidden=[],openShell=new T.Group()
 frame.add(openShell)
 const parts=frame.children.filter(o=>o.userData.swing)
 const front=doorLayout(id,shape),aft=rearDoor(id,front,kit.sample)
 for(const layout of aft?[front,aft]:[front])for(const s of [-1,1]){
  const rear=!!layout.rear,[w,z1]=layout.shape||shape
  const joint=new T.Group(),panel=new T.Group(),windows=[]
  joint.name=rear?'rear door hinge':'front door hinge'
  joint.position.set(s*w,0,z1);panel.position.set(-s*w,0,-z1)
  joint.add(panel);frame.add(joint);doors.push({joint,panel,s,rear,windows})
  for(const item of parts){
   if(item.userData.swing!==s||!!item.userData.rearDoor!==rear)continue
   joint.add(item);item.position.copy(panel.position)
   if(layout.tesla)for(const mesh of item.children){
    if(mesh.material?.name==='glazing')windows.push(mesh)
   }
  }
  const planes=layout.planes(s)
  for(const mesh of [...originals,...openShell.children.filter(o=>o.isMesh)]){
   if(!mesh.visible)continue
   if(mesh.material.transparent)continue
   const cut=cutMesh(mesh,planes,layout.inner(s))
   if(!cut)continue
   const [a,b]=cut
   panel.add(a);openShell.add(b)
   mesh.visible=false
   if(mesh.parent===frame)hidden.push(mesh)
   else{openShell.remove(mesh);mesh.geometry.dispose()}
  }
  const trim=new T.Group(),jamb=new T.Group()
  panel.add(trim);openShell.add(jamb)
  doorTrim(s,layout.shape||shape,layout,trim,jamb,m,kit)
 }
 for(const mesh of openShell.children)if(mesh.isMesh)deform.push(mesh)
 function pose(front,side,aft,interior,openings){
  openShell.visible=front>0||aft>0||interior
  for(const mesh of hidden)mesh.visible=!openShell.visible
  for(const {joint,panel,s,rear,windows} of doors){
   panel.visible=openShell.visible
   const slot=(rear?2:0)+(s>0?1:0)
   const k=openings?.[slot]??(side&&side!==s?0:rear?aft:front)
   const angle=rear?1.121:1.035
   joint.rotation.y=s*k*k*(3-2*k)*angle
   // Clear the upper seal before the frameless window swings away.
   for(const mesh of windows)mesh.userData.dip=.014*T.MathUtils.smoothstep(k,0,.217)
  }
 }
 return {pose,openShell}
}

function lineWheels(body,frame,id,w,kit){
 // A dark arched liner closes the gap above each tyre. It stays fixed to
 // the unsteered body so the wheel can turn or move with the suspension.
 const wells=new T.Group(),felt=kit.std(0x101218,.03,.92,{side:T.DoubleSide,envMapIntensity:.22})
 for(const joint of body.children.filter(o=>o.isGroup&&o.position.y>.2&&Math.abs(o.position.x)>.45)){
  const {x,y:r,z:axle}=joint.position,s=Math.sign(x)
  const rw=r+(id==='trail'?.052:id==='gt'?.028:.041)
  const lip=id==='trail'?.33:.165,inner=Math.min(w*.605,Math.abs(x)-joint.children[0].userData.rim.h-.106)
  const rows=kit.steps(32,0,Math.PI,t=>{
   const h=r+rw*Math.sin(t),d=axle+rw*Math.cos(t)
   return [[s*w*.94,h,d],[s*inner,h,d],[s*inner,lip,d]]
  })
  kit.loft(wells,felt,rows,s>0)
  // Below axle height a vertical return keeps the back of the bumper
  // and the door jamb out of view through the two ends of the wheel well.
  const outer=Math.min(w*.957,Math.abs(x)+.066)
  for(const g of [-1,1]){
   const ends=kit.steps(10,0,1,t=>{
    const z=axle+g*(rw-.005+.004*t)
    const y=r+.035-t*(r+.035-lip)
    return [[s*(outer-.032*t*t),y,z+.012*g],[s*(outer-.015-.032*t*t),y,z],
     [s*(inner+.141),y,z-.003*g],[s*(inner+.024),y,z-.016*g],[s*inner,y,z-.084*g]]
   })
   kit.loft(wells,felt,ends,s===g)
  }
 }
 kit.bake(wells);frame.add(wells)
}

export function bodywork(body,id,m,kit){
 const frame=body.children[0],shape=outline[id]
 const setPulls=fitPulls(frame)
 const [w]=shape
 // The GT's wheel wells follow the custom low hood inside its body mesh.
 if(id!=='gt')lineWheels(body,frame,id,w,kit)
 const originals=frame.children.filter(a=>a.isMesh&&(!a.material.map||a.geometry.attributes.position.count>50&&a.position.lengthSq()===0))
 // Each model supplies front and rear paths at the actual lens depths.
 const indicators=frame.children.filter(o=>o.userData.indicator).map(lights=>({side:lights.userData.indicator,lights}))
 const back=frame.getObjectByName('reverse lamps')
 back.visible=false
 let open,cargo,previousDoors,wasOpen=0,wasSide=0,wasRear=0,wasInside=false
 // Keep the open shell and the lenses on the same deformation curve as the
 // closed body. The undeformed geometry remains available after a repair.
 const lid=frame.getObjectByName('deck lid')
 const groups=[...indicators.map(a=>a.lights),back,...frame.children.filter(o=>o.userData.section||o.name==='stockWing'||o.userData.rearAccessory)]
 if(lid)groups.push(lid)
 if(id==='drift')for(const hinge of frame.children.filter(o=>o.name==='headlamp hinge'))groups.push(hinge.children[0])
 const {deform,dent}=crumple(frame,groups,id)
 function animate(state){
  setPulls(state.handlePull)
  for(const {side,lights} of indicators)lights.visible=(state.turn===side||state.turn===2)&&state.blink<.4
  back.visible=state.speed<-.4
  const doors=state.doorOpenings
  const k=doors?Math.max(doors[0],doors[1]):state.opening||0
  const rear=teslaOpenings[id]?(doors?Math.max(doors[2],doors[3]):state.rearOpening??(state.doorSide?0:k)):0
  const hatch=teslaOpenings[id]?state.hatch||0:0
  if(!hatch&&cargo)cargo(0,0)
  const interior=!!state.rearView||hatch>0||!!state.panes?.some(v=>v>0)
  if(interior!==wasInside||k!==wasOpen||rear!==wasRear||(k||rear)&&(wasSide!==(state.doorSide||0)||doors!==previousDoors)){
   if(!open){
    dent()
    open=makeDoors(frame,shape,m,kit,originals,id,deform)
   }
   previousDoors=doors
   wasSide=state.doorSide||0;open.pose(k,wasSide,rear,interior,doors);wasOpen=k;wasRear=rear;wasInside=interior
  }
  if(hatch){
   if(!cargo){
    dent()
    // Split the parked body's active panels only once. A closed hatch uses
    // the uncut road shell, with or without its four moving doors.
    const candidates=[...originals,...open.openShell.children].filter(o=>o.visible&&o.isMesh)
    cargo=rearStorage(frame,id,m,kit,candidates,cutMesh,deform)
   }
   cargo(hatch,state.cargoFloor||0)
  }
  dent(state.damage,state.dents)
 }
 return animate
}
