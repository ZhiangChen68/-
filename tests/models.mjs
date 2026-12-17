// Executed inside the offline browser harness. Inspect actual generated surfaces
// in metres so a misplaced axle, a flat glass panel or a missing cabin fails CI.
export function checkModels(){
 const g=window.testGame
 // Compare real pixels in the up/down faces, including a cold refresh
 // and both incremental budgets. Restore the time before driving routes.
 {
  const {renderer:r,climate:c}=g,{weather,minute}=c.data
  const set=r.setRenderTarget,faces=new Set(),finish=r.getRenderTarget()
  let target
  r.setRenderTarget=function(t,face,level){
   if(t?.isWebGLCubeRenderTarget){target=t;faces.add(face)}
   set.call(r,t,face,level)
  }
  const sample=face=>{
   const pixels=new Uint8Array(32*32*4),offset=target.width/2-16
   r.readRenderTargetPixels(target,offset,offset,32,32,pixels,face)
   let sum=0,low=255,high=0
   for(let i=2;i<pixels.length;i+=4){
    sum+=pixels[i];low=Math.min(low,pixels[i]);high=Math.max(high,pixels[i])
   }
   return {mean:sum/(pixels.length/4),range:high-low}
  }
  try{
   c.set('minute',770);c.set('weather','clear');c.update(0,false,true)
   for(const [q,expected] of [[0,0],[2,6],[2,2],[1,1]]){
    faces.clear()
    g.action('quality'+q);g.action('close');g.draw()
    if(faces.size!==expected)throw Error('reflection face count '+faces.size+' at quality '+q)
   }
   if(!target.texture.generateMipmaps||target.texture!==g.vehicles.car.reflections.localMap.value)throw Error('missing paint probe')
   const up=sample(2),down=sample(3)
   if(down.range<8||up.mean-down.mean<22)throw Error('expected asphalt under the car '+[down.mean,up.mean])
   // In rain, brightness can match the sky. The surface still has texture.
   c.set('minute',821);c.set('weather','rain');c.update(0,false,true)
   g.draw()
   if(sample(3).range<8)throw Error('missing wet asphalt')
   if(r.getRenderTarget()!==finish||r.getContext().getError()!==0)throw Error('paint target leaked')
  }finally{
   r.setRenderTarget=set
   c.set('weather',weather);c.data.minute=minute;c.update(0,false,true)
  }
 }
 const overhang={model3:[.868,.977],modely:[.896,1.011],porsche:[1.037,1.076],ferrari:[1.155,.806]}
 const spec={
  model3:[4.720,1.442,2.875,1.584,1.584,1.848],
  modely:[4.797,1.624,2.890,1.636,1.636,1.92],
  porsche:[4.570,1.279,2.457,1.601,1.553,1.852],
  ferrari:[4.611,1.206,2.650,1.677,1.646,1.979]
 }
 for(let i=8;i>=1;i--){
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit'+i}))
  const vehicle=g.vehicles.car,body=vehicle.body,id=g.p.car.id,frame=body.children[0]
  const check=(v,msg)=>{if(!v)throw Error(id+' '+msg)}
  // Some cut surfaces are hidden by another panel until a door opens.
  // Check the actual buffers, including pieces excluded by the stock paint.
  const inspected=new Set()
  body.traverse(o=>{
   const geo=o.geometry
   if(!geo||inspected.has(geo))return
   inspected.add(geo)
   for(const name of ['position','normal']){
    const a=geo.attributes[name]
    if(!a)continue
    for(let j=0;j<a.array.length;j++){
     if(!Number.isFinite(a.array[j]))check(false,'invalid '+name+' on '+(o.name||o.parent?.name||o.material?.name)+' '+j)
    }
   }
  })
  const glass=frame.children.find(o=>o.material?.name==='glazing')
  check(glass?.material?.transparent&&glass.material.opacity<.91,'missing transparent cabin glass')
  check(frame.getObjectByName('passenger compartment')?.children.length>=3,'incomplete interior')
  function printCoverage(mesh,base){
   const {uv,position}=mesh.geometry.attributes
   check(uv?.count===position.count&&uv.array.every(Number.isFinite),'invalid ceramic print mapping')
   const bands=new Set()
   for(let i=0;i<uv.count;i++){
    const x=uv.getX(i),y=uv.getY(i)-base
    if(y<-.001||y>1.001)continue
    if(Math.abs(x)>.994&&Math.abs(x)<1.01)bands.add(Math.sign(x)*2)
    if(Math.abs(x)<.001)bands.add(y>.5?1:-1)
   }
   return bands.size===4
  }
  const printed=frame.children.filter(o=>o.material?.userData.printed)
  if(spec[id]){
   check(printed.some(o=>printCoverage(o,1)),'windscreen seal not mapped')
   check(printed.some(o=>printCoverage(o,3))===(id!=='ferrari'),'rear heater not mapped')
  }
  const mounts=body.children.filter(o=>o.isGroup&&o.position.y>.2&&Math.abs(o.position.x)>.45)
  check(mounts.length===4,'wheel count')
  if(id!=='trail')for(const mount of mounts){
   const tire=mount.children[0].children.find(o=>o.material?.map?.repeat.y>1)
   const g=tire?.geometry
   check(g&&g.attributes.uv.count===g.attributes.position.count,'tread UVs')
  }
  if(id==='porsche'||id==='ferrari'){
   for(const joint of mounts){
    const [hub,brake]=joint.children
    check(hub.getObjectByName('wheel centre')?.material.map,'missing wheel emblem')
    check(brake?.getObjectByName('caliper lettering')?.material.map,'missing fixed caliper')
    check(!hub.getObjectByName('caliper lettering'),'caliper attached to spinning wheel')
   }
   if(id==='porsche')check(frame.getObjectByName('bonnet badge')?.material.map,'missing bonnet badge')
   const screens=frame.children.filter(mesh=>mesh.name==='perforated screen')
   check(screens.length>=4,'missing perforated panels')
   for(const mesh of screens){
    const {position,uv}=mesh.geometry.attributes
    check(uv.count===position.count&&uv.array.every(Number.isFinite),'invalid vent coordinates')
   }
  }
  const axle=z=>mounts.filter(o=>Math.sign(o.position.z)===z).sort((a,b)=>a.position.x-b.position.x)
  const front=axle(-1),rear=axle(1)
  const stroke={speed:8,steer:.2,dt:.05,opening:.91,car:g.p.car,time:0}
  // In the coordinate system of each steering knuckle, points on the
  // visible arch must stay outside the swept tread at full lock, including
  // the corner under combined pitch and roll. Use the mesh's tyre profile.
  {
   const panels=frame.children.filter(o=>o.isMesh&&!o.material.transparent&&o.position.lengthSq()<.001)
   const point=body.position.clone()
   const clearance=mounts.map(joint=>{
    const {x,y,z}=joint.position,side=Math.sign(x)
    const tire=joint.children[0].children.find(o=>o.material?.map?.repeat.y>1)
    const profile=[]
    if(tire){
     const {position,uv}=tire.geometry.attributes
     for(let j=0;j<position.count&&uv.getY(j)===0;j++){
      point.fromBufferAttribute(position,j)
      profile.push([Math.abs(point.x),Math.hypot(point.y,point.z)])
     }
    }else profile.push([.157,.422],[.145,.448],[0,.448])
    const radii=Array.from({length:185},(_,i)=>{
     const w=i*.001
     let limit=0
     for(let j=1;j<profile.length;j++){
      const [a,r]=profile[j-1],[b,t]=profile[j]
      if(a>=w)limit=Math.max(limit,r)
      if((a-w)*(b-w)<0)limit=Math.max(limit,r+(w-a)/(b-a)*(t-r))
     }
     return limit
    })
    check(Math.abs(radii[0]-y)<.005,'incorrect tyre profile')
    const vertices=[]
    for(const mesh of panels){
     const pos=mesh.geometry.attributes.position
     for(let j=0;j<pos.count;j++){
      point.fromBufferAttribute(pos,j)
      if(side*(point.x-x)>-.012&&point.y<2.4*y&&Math.abs(point.z-z)<y+.16)vertices.push(point.clone())
     }
    }
    return ()=>{
     const local=joint.matrixWorld.clone().invert().multiply(frame.matrixWorld)
     for(const p of vertices){
      point.copy(p).applyMatrix4(local)
      const limit=radii[Math.round(Math.abs(point.x)*1000)]
      if(limit&&Math.hypot(point.y,point.z)<limit)check(false,'arch touches tyre at '+p.toArray())
     }
    }
   })
   for(const ride of [0,1,2]){
    const car={...g.p.car,mods:{...g.p.car.mods,ride}}
    for(const [steer,roll,squat] of [[0,0,0],[1,0,0],[-1,0,0],[1,.126,-.028],[-1,-.126,-.028],[1,.09,0],[-1,-.09,0],[1,0,-.028],[-1,0,.023]]){
     vehicle.animate({...stroke,car,steer,roll,squat,opening:0,dt:0,speed:0})
     check(Math.sign(frame.position.y)===[0,-1,1][ride],'ride setting')
     body.updateWorldMatrix(true,true)
     clearance.forEach(test=>test())
    }
   }
  }
  vehicle.animate({...stroke,occupied:true})
  const fixedHubs=mounts.map(o=>o.position.clone())
  vehicle.animate({...stroke,roll:.11,squat:-.02,occupied:true})
  check(frame.rotation.z>0&&frame.rotation.x<0&&frame.rotation.z<.11,'unbounded body roll or missing dive')
  check(mounts.every((o,k)=>o.position.equals(fixedHubs[k])&&o.rotation.z===0),'body motion lifted a wheel')
  vehicle.animate({...stroke,occupied:true})
  check(frame.rotation.z===0&&frame.rotation.x===0,'suspension did not settle')
  const wipers=frame.getObjectByName('windscreen wipers')
  check(wipers?.isMesh&&frame.getObjectByName('windscreen skirt'),'missing wiper linkage')
  const blades=wipers.geometry.attributes.position
  const parked=blades.array.slice()
  const tip=k=>[blades.getX(k),blades.getY(k),blades.getZ(k)]
  const ends=[0,blades.count/2].map(base=>base+4*18)
  const rest=ends.map(tip)
  const {pjScreen:{value:screen},pjBlades:{value:pins}}=vehicle.reflections.rain
  for(const wipe of [.32,.7,1]){
   vehicle.animate({...stroke,occupied:true,wipe})
   check(blades.array.every(Number.isFinite),'invalid wiper vertices')
   for(const [k,j] of ends.entries()){
    const [x,y,z]=tip(j)
    check(x<rest[k][0]&&y>rest[k][1]&&z>rest[k][2],'blade failed to follow glass')
    const bow=screen.z*(x/.61)**2
    const up=(z-screen.x-bow)/(screen.y-bow/screen.w)
    const angle=Math.atan2(up-(k?.038:.055),x-(k?pins.y:pins.x))
    check(Math.abs((k?(angle-.047)/1.911:(angle-.059)/1.733)-wipe)<.006,'water mask out of sync')
   }
  }
  vehicle.animate({...stroke,occupied:true,wipe:0})
  check(parked.every((n,i)=>n===blades.array[i]),'blades failed to park')
  const driver=frame.getObjectByName('driver')
  check(driver?.visible,'missing driver')
  driver.updateWorldMatrix(true,true)
  const roof=spec[id]?.[1]||g.p.car.height
  const head=driver.children[0].children[0].children[0]
  const top=head.matrixWorld.elements[13]-body.position.y+.19*driver.children[0].scale.y
  check(top<roof+.006,'helmet clips roof '+top+' vs '+roof)
  check(front.every(a=>a.rotation.y<0)&&rear.every(a=>!a.rotation.y),'steering pivot')
  check(mounts.every(a=>a.children[0].rotation.x<0),'wheel spin')
  if(['gt','drift','electric','porsche','ferrari'].includes(id)){
   check(mounts.every(a=>a.children[1].getObjectByName('caliper lettering')&&!a.children[1].rotation.x),'caliper spun with wheel')
  }
  const hinges=frame.children.filter(o=>o.name==='front door hinge')
  check(hinges.length===2&&hinges.every(h=>Math.sign(h.position.x)*h.rotation.y>.96),'door did not open')
  check(glass.visible,'windscreen moved with door')
  for(const hinge of hinges){
   const pane=hinge.getObjectByName('side glass'),mirror=hinge.getObjectByName('door mirror')
   check(pane?.children.some(o=>o.material.name==='glazing')&&mirror?.children.length>=2,'missing glass or mirror')
   const rearEdge=pane.children.find(o=>o.material.name==='glazing').geometry.attributes.position
   const x=rearEdge.getX(rearEdge.count-2),z=rearEdge.getZ(rearEdge.count-2)
   const moved=hinge.position.clone().set(x,0,z).add(pane.position).applyQuaternion(hinge.quaternion).add(hinge.position)
   check(Math.abs(moved.x)>1.57,'side glass did not move with door')
  }
  const lenses=vehicle.reflections.mirrors
  check(lenses.length===3&&lenses.filter(o=>o.inside).length===1,'mirror count')
  body.updateWorldMatrix(true,true)
  for(const lens of lenses){
   const held=lens.mesh.parent
   check(Math.abs(lens.axis.length()-1)<1e-5&&lens.axis.z>.841&&lens.mesh.geometry.attributes.normal.array.every(Number.isFinite),'mirror normals')
   if(lens.inside){
    check(held.name==='rearview mirror','missing interior mirror')
   }else{
    check(held.name==='door mirror'&&hinges.includes(held.parent),'mirror detached')
    check(lens.axis.x*lens.centre.x<-.22,'mirror faces away from driver')
    const world=lens.mesh.localToWorld(lens.centre.clone())
    check(world.distanceTo(frame.localToWorld(lens.centre.clone()))>.075,'fixed mirror on moving door')
   }
  }
  const rearHinges=frame.children.filter(o=>o.name==='rear door hinge')
  const fourDoor=id==='modely'||id==='model3'
  if(fourDoor){
   // Count the actual seven / five satin faces around each front wheel,
   // independently of the deep wells and the central wheel badge.
   for(const pivot of front){
    const hub=pivot.children[0],side=Math.sign(pivot.position.x)
    const cap=hub.children.find(o=>o.material?.name==='aero cover')
    check(cap,'aero cover did not rotate with rim')
    const dir=hub.position.clone().set(-side,0,0).transformDirection(hub.matrixWorld)
    const sample=Array.from({length:112},(_,i)=>{
     const a=i*Math.PI/56
     const origin=hub.localToWorld(hub.position.clone().set(side*.33,.17*Math.cos(a),.17*Math.sin(a)))
     g.cast.set(origin,dir)
     return g.cast.intersectObject(cap,false).length>0
    })
    check(sample.filter((v,i)=>v&&!sample.at(i-1)).length===(id==='model3'?7:5),'wrong number of cover blades')
   }
   const panel=frame.getObjectByName('rear display')
   check(panel?.material.map?.image.width===512,'missing rear climate display')
   check(rearHinges.length===2,'missing second row')
   for(const o of rearHinges){
    check(Math.sign(o.position.x)*o.rotation.y>1,'rear door stayed shut')
    const glass=o.getObjectByName('rear side glass')
    check(glass?.children.some(b=>b.material.name==='glazing'&&b.position.y<-.01),'window did not clear seal')
    check(!o.getObjectByName('door mirror'),'mirror moved to the rear door')
   }
   vehicle.animate({...stroke,opening:0,rearOpening:1,rearView:true})
   check(hinges.every(o=>o.rotation.y===0)&&rearHinges.every(o=>Math.abs(o.rotation.y)>1),'rear doors not independent')
   vehicle.animate({...stroke,opening:0,rearOpening:0,rearView:true})
   check(rearHinges.every(o=>o.children[0].visible&&o.rotation.y===0),'missing closed trim in the cabin')
  }
  vehicle.animate({...stroke,doorSide:-1,opening:1})
  check(rearHinges.every(o=>o.rotation.y===0),'rear door opened on driver exit')
  check(hinges.every(h=>h.position.x<0?h.rotation.y<-1:h.rotation.y===0),'single door')
  for(const group of hinges)group.traverse(o=>{
   const a=o.geometry?.attributes.position
   if(a)check(a.array.every(Number.isFinite),'invalid hinge geometry')
  })
  vehicle.animate({...stroke,speed:0,steer:0,opening:0})
  check(!driver.visible,'driver remains in parked car')
  check(glass.visible&&[...hinges,...rearHinges].every(h=>h.rotation.y===0&&!h.children[0].visible),'door did not latch')
  for(const h of rearHinges){
   check(h.getObjectByName('rear side glass').children.every(o=>o.position.y===0),'rear glass did not seal')
  }
  // Sample the glass at the top, at the seal and in both travel directions.
  let filmDensity=-1
  for(const film of [0,1,2,3,0]){
   vehicle.animate({...stroke,dt:0,opening:0,car:{...g.p.car,mods:{...g.p.car.mods,film}}})
   const density=vehicle.reflections.tint.value
   check(film?density>filmDensity:density===0,'incorrect window tint')
   filmDensity=density
  }
  const winding=[...hinges,...rearHinges].map(hinge=>{
   const pane=hinge.children.find(o=>o.userData.guide)
   const {columns,sill}=pane.userData.guide
   const index=pane.userData.rearDoor?2:pane.userData.swing>0?1:0
   const mesh=pane.children.find(o=>o.material.name==='glazing')
   const {position:a,normal:n}=mesh.geometry.attributes
   const v=a.array.slice(),u=n.array.slice()
   const rows=Array.from({length:a.count/columns},(_,i)=>i*columns)
   const travel=Math.max(...rows.map(i=>a.getY(i)-a.getY(i+sill)))
   check(rows.length>=40&&rows.length*columns===a.count&&travel>.2,'misidentified glass rails')
   return {index,verify:k=>{
    const rim=mesh.getObjectByName('exposed pane edge')
    check(mesh.visible===(k<1)&&!!rim?.visible===(k>0&&k<1),'glass edge state '+k)
    if(k===1)return
    if(!k){
     check(v.every((p,i)=>a.array[i]===p)&&u.every((p,i)=>n.array[i]===p),'failed to reseal glass')
     return
    }
    check(mesh.position.y===0&&a.array.every(Number.isFinite)&&n.array.every(Number.isFinite),'invalid pane')
    check(rim.geometry.attributes.normal.array.every(Number.isFinite),'invalid edge normals')
    for(const i of rows){
     const h=Math.max(v[3*i+1]-k*travel,v[3*(i+sill)+1])
     check(Math.abs(a.getY(i)-h)<.00001,'incorrect pane travel '+[i,k])
     check(a.getY(i+sill)===v[3*(i+sill)+1],'moving sill')
    }
   }}
  })
  for(const panes of [[.5,0,0],[.25,.75,.5],[1,.5,1],[1,1,1],[.87,.91,.61],[0,0,0]]){
   vehicle.animate({...stroke,speed:0,steer:0,opening:panes[0]===.25?1:0,panes})
   for(const w of winding)w.verify(panes[w.index])
   check(glass.visible&&hinges.every(h=>h.getObjectByName('door mirror').visible),'lifting fixed glazing or mirror')
  }
  if(id==='porsche'){
   const edges=hinges.map(hinge=>{
    const mirror=hinge.getObjectByName('door mirror')
    const world=frame.position.clone()
    let w=0
    for(const part of mirror.children){
     const p=part.geometry.attributes.position
     for(let j=0;j<p.count;j++){
      frame.worldToLocal(part.localToWorld(world.fromBufferAttribute(p,j)))
      w=Math.max(w,Math.abs(world.x))
     }
    }
    return w
   })
   check(Math.abs(edges[0]+edges[1]-2.033)<.001,'width across mirrors '+edges)
  }
  const seat=frame.getObjectByName('passenger compartment').userData.seat
  const eye=frame.position.clone().set(seat.x,seat.y+.717*seat.scale+seat.eye,seat.z+.022*seat.scale)
  body.updateWorldMatrix(true,true)
  for(const lens of lenses){
   const center=lens.mesh.localToWorld(lens.centre.clone())
   const origin=frame.localToWorld(eye.clone())
   const normal=lens.axis.clone().transformDirection(lens.mesh.matrixWorld)
   const ray=center.clone().sub(origin).normalize().reflect(normal)
   const local=frame.worldToLocal(ray.add(origin)).sub(eye)
   check(local.z>.88&&Math.abs(local.y)<.18,'mirror misses road '+local.toArray().join(','))
   if(lens.inside)check(Math.abs(local.x)<.004,'rearview mirror not centered')
   else check(local.x*lens.centre.x>0,'door mirror shows opposite lane')
  }
  // Inspect the actual GPU pass on one car. A close view should capture
  // one side, while the low setting should not add a scene render.
  if(id==='modely'){
   const cam=g.cam.clone(),r=g.renderer,render=r.render
   const lens=lenses.find(o=>o.centre.x<-.7)
   cam.position.copy(frame.localToWorld(eye))
   cam.lookAt(lens.mesh.localToWorld(lens.centre.clone()))
   cam.fov=29;cam.near=.02;cam.updateProjectionMatrix()
   const before=r.getRenderTarget(),visible=body.visible
   let calls=0,projected=false
   body.visible=true
   r.render=function(scene,camera){
    calls++
    if(camera===cam)projected=lens.enabled.value>.9&&!!lens.view.value
    else check(!lens.mesh.parent.visible,'mirror sees its own housing')
    render.call(r,scene,camera)
   }
   try{
    g.drawMirrors(body.parent,cam,body,0)
    check(calls===1&&!projected,'unexpected low quality mirror pass')
    calls=0
    g.drawMirrors(body.parent,cam,body,2)
    check(calls===2&&projected,'missing mirror pass '+calls)
    check(r.getRenderTarget()===before&&lenses.every(o=>o.mesh.parent.visible&&!o.view.value&&!o.enabled.value),'mirror state leaked')
   }finally{r.render=render;body.visible=visible}
  }
  const tint=glass.material.opacity
  check(vehicle.seat===seat,'camera not using the actual seat')
  const view={...g.p,occupied:true,seated:true,rearView:true,speed:26,rpm:6400,gear:'3',opening:0,
   time:1,hour:15,night:.2,dt:.016,radar:document.getElementById('radar'),place:'外滩大道'}
  vehicle.animate(view)
  body.updateWorldMatrix(true,true)
  const controls=frame.getObjectByName('driver controls'),arms=frame.getObjectByName('driving sleeves')
  const column=frame.getObjectByName('steering wheel')
  const hands=column.children.filter(o=>o.name==='steering glove')
  check(controls?.visible&&arms?.visible&&hands.length===2,'incomplete wheel and hands')
  check(!head.visible&&glass.material.opacity<tint,'camera obstructed')
  const readout=frame.getObjectByName('vehicle display')||frame.getObjectByName('driver instruments')?.children[1]
  const liveNav=frame.getObjectByName('navigation panel')
  const data=liveNav?.children[0]||readout
  const firstUpdate=data?.material.map.version
  const positions=[]
  for(const steer of [-1,1]){
   vehicle.animate({...view,steer,time:2+steer*.5})
   body.updateWorldMatrix(true,true)
   const grip=hands[0].localToWorld(eye.clone().set(0,0,0))
   positions.push(grip)
   for(const [i,h] of hands.entries()){
    const wrist=h.localToWorld(eye.clone().set(i?.019:-.019,-.04,.064))
    const cuff=arms.children[2*i+1].localToWorld(eye.clone().set(0,0,0))
    const elbow=arms.children[2*i+1].localToWorld(eye.clone().set(0,0,1))
    const joint=arms.children[2*i].localToWorld(eye.clone().set(0,0,1))
    check(h.visible&&wrist.distanceTo(cuff)<.001&&joint.distanceTo(elbow)<.001,'disconnected forearm')
   }
  }
  check(positions[0].distanceTo(positions[1])>.188,'wheel grip stayed fixed')
  for(const node of [arms,...hands,controls])node.traverseVisible(o=>{
   if(!o.isMesh)return
   for(const attr of Object.values(o.geometry.attributes))check(attr.array.every(Number.isFinite),'invalid glove or wheel')
  })
  if(data)check(data.visible&&data.material.map.version>firstUpdate,'stale instrumentation')
  if(seat.map)check(readout?.material.map&&(liveNav||readout).visible,'no cockpit navigation')
  vehicle.animate({...view,seated:false,rearView:false})
  check(!controls.visible&&arms.visible&&hands.every(h=>h.visible)&&head.visible&&glass.material.opacity===tint,'exterior grip not restored')
  vehicle.animate({...view,seated:false,demo:true,opening:0})
  check(controls.visible&&head.visible&&hands.every(h=>h.visible),'missing demonstrator or controls')
  vehicle.animate({...view,seated:false,rearView:false,opening:0})
  body.updateWorldMatrix(true,true)
  // Sample the hidden sill from inside. It must clear the full width
  // of the driver's shoe and the footrest with the actual doors closed.
  const lowerShell=frame.children.filter(o=>o.isMesh&&o.visible&&!o.material.transparent)
  for(const z of [-.624,-.572,-.496,-.402])for(const y of [.052,.121,.193]){
   g.cast.set(frame.localToWorld(eye.clone().set(-.423,seat.floor+y,z)),eye.clone().set(-1,0,0).transformDirection(frame.matrixWorld))
   const hit=g.cast.intersectObjects(lowerShell,false)[0]
   check(!hit||hit.distance>.231,'intrusion into footwell '+[z,y,hit?.distance])
  }
  const belt=driver.getObjectByName('latched seat belt')
  const hanging=frame.getObjectByName('retracted shoulder belt')
  check(belt?.visible&&head.getObjectByName('smoked visor'),'missing belt or helmet')
  const buckets=frame.getObjectByName('sport seats')
  if(fourDoor||buckets)check(hanging&&!hanging.visible,'loose second driver belt')
  if(id==='porsche'||id==='ferrari'){
   const marks=buckets?.children.filter(o=>o.name==='headrest embroidery')
   check(marks?.length===2&&marks.every(o=>o.material.map&&o.geometry.attributes.uv),'missing headrest embroidery')
   const ahead=eye.clone().set(0,0,1).transformDirection(frame.matrixWorld)
   for(const side of [-1,1]){
    const cast=(x,y)=>{
     g.cast.set(frame.localToWorld(eye.clone().set(side*.415+x,y,-.055)),ahead)
     return g.cast.intersectObject(buckets,true)[0]
    }
    check(marks.includes(cast(0,id==='porsche'?1.02:.996)?.object),'covered embroidery')
    for(const dx of [-.079,.079])check(!cast(dx,.815),'blocked shoulder opening '+[side,dx])
    check(!!cast(0,.815)===(id==='porsche'),'incorrect centre bridge')
    const leather=cast(.039,.572)?.object.material
    check(leather?.map,'untextured lumbar cushion')
    check((cast(0,.572)?.object.material!==leather)===(id==='ferrari'),'misplaced centre stripe')
   }
  }
  if(buckets){
   const consoleBody=frame.getObjectByName('centre console')
   const weave=consoleBody?.getObjectByName('carbon trim')?.material.map
   const plates=consoleBody?.getObjectByName('console legends')
   check(weave&&plates?.material.map,'missing console detail')
   for(const door of hinges){
    const carbon=door.getObjectByName('carbon trim')
    const grille=door.getObjectByName('door speaker')
    const uv=carbon?.geometry.attributes.uv
    check(carbon?.material.map===weave&&uv.count===carbon.geometry.attributes.position.count&&uv.array.every(Number.isFinite),'broken carbon weave')
    check(grille?.material.map&&door.getObjectByName('door insert'),'missing sport trim')
   }
   const gt=id==='porsche'
   consoleBody.updateWorldMatrix(true,true)
   const down=eye.clone().set(0,-1,0).transformDirection(frame.matrixWorld)
   for(let i=-1;i<16;i++){
    const x=i<0?0:.026*Math.cos(i*Math.PI/8),z=i<0?0:.026*Math.sin(i*Math.PI/8)
    g.cast.set(consoleBody.localToWorld(eye.clone().set(x,.77,(gt?-.074:-.352)+z)),down)
    const hit=g.cast.intersectObject(consoleBody,true)[0]
    const height=hit?.point&&consoleBody.worldToLocal(hit.point).y
    check(hit&&Math.abs(height-(gt?.398:.385))<.004,'blocked cup well '+[x,z,height])
   }
   const cap=consoleBody.getObjectByName('PDK handle'),marker=consoleBody.getObjectByName('selector light')
   const lamps={}
   consoleBody.traverse(o=>{if(o.isMesh&&o.material.name)lamps[o.material.name]=o.material})
   let angle=-1
   for(const gear of ['P','R','N','1','7']){
    vehicle.animate({...view,gear,boost:false,steer:0})
    const d=Number(gear)>0
    if(gt){
     const i=d?3:'PRN'.indexOf(gear)
     check(Math.abs(marker.position.z-(-.326+i*.031))<.0001,'PDK index '+gear)
     check(gear==='7'?cap.rotation.x===angle:cap.rotation.x>angle,'PDK travel '+gear)
     angle=cap.rotation.x
    }else{
     check((lamps['gear R'].color.r>.72)===(gear==='R'),'R key '+gear)
     check((lamps['gear AUTO'].color.r>.72)===d,'automatic indicator '+gear)
    }
   }
   vehicle.animate({...view,gear:'P',displayGear:'R'})
   if(gt)check(Math.abs(marker.position.z+.295)<.0001,'PDK preview')
   else{
    check(lamps['gear R'].color.r>.72,'gear preview')
    vehicle.animate({...view,gear:'5',boost:true,turn:2,blink:.2})
    check(lamps['gear LAUNCH'].color.r>.7&&lamps['hazard key'].color.r>.87,'bridge indicator')
    vehicle.animate({...view,gear:'5',boost:false,turn:2,blink:.5})
    check(lamps['gear LAUNCH'].color.r<.1&&lamps['hazard key'].color.r<.65,'stuck bridge indicator')
   }
   vehicle.animate(view)
  }
  const seats=frame.getObjectByName('Tesla seats')
  if(fourDoor){
   const panels=seats?.getObjectByName('perforated panels')
   const shell=seats?.getObjectByName('moulded seat backs')
   const hide=seats?.getObjectByName('seat bolsters')
   check(panels?.material.map&&shell&&hide,'incomplete two-row seating')
   const uv=panels.geometry.attributes.uv
   check(uv.count===panels.geometry.attributes.position.count&&uv.array.every(Number.isFinite),'invalid seat mapping')
   const dark=shell.material.color.getHex()
   const doors=[...hinges,...rearHinges]
   for(const d of doors){
    for(const name of ['door speaker','door insert']){
     const item=d.getObjectByName(name)
     const uv=item?.geometry.attributes.uv
     check(item?.material.map&&uv.count===item.geometry.attributes.position.count&&uv.array.every(Number.isFinite),'missing '+name)
    }
   }
   for(const trim of [4,5,0]){
    vehicle.animate({...view,seated:false,opening:0,car:{...view.car,mods:{...view.car.mods,trim}}})
    const light=trim===4||(!trim&&id==='modely')
    check((hide.material.color.r>.4)===light&&(panels.material.color.r>.4)===light,'seat trim '+trim)
    check(shell.material.color.getHex()===dark,'changed seat backing')
    check(doors.every(d=>(d.getObjectByName('door insert').material.color.r>.4)===light),'door colour '+trim)
   }
   const down=eye.clone().set(0,-1,0).transformDirection(frame.matrixWorld)
   const centre=frame.getObjectByName('centre console')
   check(centre?.getObjectByName('charging tray'),'missing charging tray')
   const panelsAbove=['bin shutter','cup shutter'].map(name=>centre.getObjectByName(name))
   const bins=[[-.05,-.284,.092],[.05,-.284,.092],[-.045,-.159,.129],[.045,-.159,.129]]
   let previous
   for(const consoleClosed of [0,.19,.42,.75,1,0]){
    vehicle.animate({...view,seated:false,consoleClosed})
    centre.updateWorldMatrix(true,true)
    const [a,b]=panelsAbove.map(o=>o.position.z)
    check(a>=-.36&&b<=-.094&&b>=a&&(consoleClosed||b-a>.262),'sliding panels overlapped')
    if(previous&&consoleClosed)check(a>=previous[0]&&b<=previous[1],'sliding panels reversed')
    previous=[a,b]
    if(consoleClosed!==0&&consoleClosed!==1)continue
    for(const [x,z,h] of bins){
     g.cast.set(centre.localToWorld(eye.clone().set(x,.32,z)),down)
     const hit=g.cast.intersectObject(centre,true)[0]
     const actual=hit?.point&&centre.worldToLocal(hit.point).y
     check(hit&&Math.abs(actual-(consoleClosed?.222:h))<.003,'centre console surface '+[consoleClosed,x,z,actual])
    }
   }
   for(let j=-16;j<=16;j++){
    g.cast.set(frame.localToWorld(eye.clone().set(.04*j,seat.y+.3,.695)),down)
    const hit=g.cast.intersectObject(seats,true)[0]
    check(hit&&hit.distance>.17&&hit.distance<.317,'gap across bench at '+j)
   }
  }
  if(buckets||seats){
   // Sample the back of the actual helmet and jacket through a full
   // turn. Cast from the seat towards the driver, then compare both
   // surfaces in world space, including the suspension transform.
   const back=eye.clone().set(0,0,1).transformDirection(frame.matrixWorld)
   const forward=back.clone().negate()
   for(const steer of [-1,0,1]){
    vehicle.animate({...view,steer,seated:false,opening:0,rearView:true})
    body.updateWorldMatrix(true,true)
    for(const [h,offsets] of [[seats?seat.y+.677:.994,[-.06,0,.06]],[seats?seat.y+.298:.655,[-.14,-.067,0,.067,.14]]]){
     for(const dx of offsets){
      const start=frame.localToWorld(eye.clone().set(seat.x+dx,h,0))
      g.cast.set(start,back)
      const pad=g.cast.intersectObject(buckets||seats,true)[0]
      g.cast.set(start.clone().addScaledVector(back,.5),forward)
      const jacket=g.cast.intersectObject(driver,true)[0]
      check(pad&&jacket&&pad.distance+jacket.distance>.502,'driver through backrest '+[steer,h,dx,pad?.distance,jacket?.distance])
     }
    }
   }
  }
  const offsets=belt.geometry.attributes.position
  const guide=eye.clone().fromArray(seat.shoulder)
  const resting=eye.clone().fromBufferAttribute(offsets,529)
  for(const [brake,throttle,steer] of [[false,1,1],[true,0,-1],[false,0,0]]){
   vehicle.animate({...view,brake,throttle,steer,engine:true,park:false,dt:.15})
   body.updateWorldMatrix(true,true)
   const p=eye.clone().fromBufferAttribute(offsets,0).lerp(eye.clone().fromBufferAttribute(offsets,16),.5)
   check(p.distanceTo(guide)<.0001,'belt loose on shoulder anchor')
   if(steer)check(resting.distanceTo(p.fromBufferAttribute(offsets,529))>.001,'belt did not follow driver')
   for(const [i,side] of ['left','right'].entries()){
    const shoe=driver.getObjectByName(side+' shoe'),knee=driver.getObjectByName(side+' knee')
    const pedal=frame.getObjectByName(i?brake?'brake pedal':'accelerator pedal':'footrest')
    const sole=shoe.localToWorld(p.set(0,-.08,-seat.shoes[i].ball))
    const centre=pedal.children[0].localToWorld(eye.clone().set(0,.008,.004))
    check(sole.distanceTo(centre)<.0005&&seat.shoes[i].ball>.04&&seat.shoes[i].ball<.155,'shoe misses '+pedal.name)
    // Verify the actual contact patch, including the shaped sole.
    const normal=p.clone().set(0,1,0).transformDirection(shoe.matrixWorld)
    g.cast.set(sole.clone().addScaledVector(normal,-.014),normal)
    const hit=g.cast.intersectObject(shoe,true)[0]
    check(hit&&Math.abs(hit.distance-.014)<.00025,'displaced sole '+[side,hit?.distance])
    check(pedal.rotation.x>(i&&(brake||throttle)?.12:-.001),'pedal not pressed')
    column.worldToLocal(knee.localToWorld(p.set(0,0,0)))
    const gap=Math.hypot(Math.hypot(p.x,p.y)-.173,p.z)
    check(gap>.093,'knee inside wheel '+[i,steer,gap])
   }
  }
  // Also check the approach and release at the fixed 90 Hz physics rate.
  for(const target of [true,false]){
   let previous=seat.shoes[1].ankle.x
   for(let tick=0;tick<10;tick++){
    vehicle.animate({...view,seated:false,brake:target,throttle:target?0:1,engine:true,park:false,
     dt:1/90,steer:tick/5-.9})
    const foot=seat.shoes[1].ankle
    const delta=(foot.x-previous)*seat.scale*(target?-1:1)
    check(delta>.013&&delta<.016,'jerk during pedal transfer '+[tick,delta])
    previous=foot.x
    const knee=driver.getObjectByName('right knee')
    const p=column.worldToLocal(knee.localToWorld(eye.clone().set(0,0,-.01)))
    const gap=Math.hypot(Math.hypot(p.x,p.y)-.173,p.z)
    check(gap>.092,'pedal transfer hits steering wheel '+[tick,gap])
   }
  }
  vehicle.animate({...stroke,occupied:false,opening:0})
  check(!driver.visible&&!arms.visible&&hands.every(h=>!h.visible)&&(!hanging||hanging.visible),'driver remained after exit')
  const turn=frame.children.filter(o=>o.userData.indicator)
  const reverse=frame.getObjectByName('reverse lamps')
  const display=state=>vehicle.animate({...stroke,...state,opening:0})
  display({blink:.12,turn:-1,speed:8})
  check(turn.length===2&&turn.every(o=>o.visible===(o.userData.indicator===-1)),'left indicator')
  if(spec[id]){
   const drl=['left DRL','right DRL'].map(name=>frame.children.find(o=>o.material?.name===name)?.material)
   check(drl.every(Boolean),'missing running lights')
   const [a,b]=drl.map(mat=>mat.color)
   const day=b.getHex()
   check(a.getHex()!==day&&b.b>.8,'signal overrides only the near side')
   display({light:'off',engine:true,occupied:true,speed:0})
   check(a.getHex()===day&&b.getHex()===day,'driving lights in daylight')
   display({light:'off',engine:false,occupied:true,speed:0})
   check(a.getHex()!==day&&b.getHex()===a.getHex(),'driving lights after engine off')
  }
  display({blink:.05,turn:2,speed:-1})
  check(turn.every(o=>o.visible)&&reverse.visible,'hazards or reverse')
  display({blink:.5,turn:2,speed:0})
  check(turn.every(o=>!o.visible)&&!reverse.visible,'lamps did not turn off')
  if(id==='gt'){
   // Inspect the lamp faces from the road. A light behind a bumper can
   // change colour correctly yet never appear on screen.
   display({brake:false,light:'off',steer:0})
   const solid=frame.children.filter(o=>o.isMesh&&o.visible&&!o.material.transparent)
   const stops=solid.find(o=>o.material.name==='GT stop lights')
   const line=solid.find(o=>o.material.name==='GT running lights')
   const dull=stops.material.color.g
   display({brake:false,light:'low',steer:0})
   const lit=line.material.color.g
   display({brake:true,light:'low',steer:0})
   body.updateWorldMatrix(true,true)
   check(stops.material.color.g>dull+.3&&line.material.color.g>lit,'brake intensity')
   const back=eye.clone().set(0,0,-1).transformDirection(frame.matrixWorld)
   const at=(x,y)=>{
    g.cast.set(frame.localToWorld(eye.clone().set(x,y,2.74)),back)
    return g.cast.intersectObjects(solid,false)[0]?.object
   }
   const p=stops.geometry.attributes.position
   for(let i=0;i<32;i++){
    const x=(p.getX(4*i+1)+p.getX(4*i+2))*.5,y=(p.getY(4*i+1)+p.getY(4*i+2))*.5
    check(Math.sign(x)===(i<16?-1:1)&&at(x,y)===stops,'blocked rear brake segment '+i)
   }
   check(at(.014,.808)===stops,'blocked high stop')
   for(const s of [-1,1])for(const x of [.461,.657])
    check(at(s*x,.302)?.material.name==='GT exhaust bores','closed outlet '+[s,x])
   const bonnet=solid.find(o=>o.material.isMeshPhysicalMaterial)
   const towers=mounts.filter(j=>j.position.z<0).map(j=>j.getObjectByName('hub carrier'))
   // Check both front towers with the car lowered, under braking and in a turn.
   vehicle.customize({...g.p.car.mods,ride:1})
   for(const steer of [-1,0,1]){
    display({brake:true,squat:-.024,roll:steer*.04,steer})
    body.updateWorldMatrix(true,true)
    const down=eye.clone().set(0,-1,0).transformDirection(frame.matrixWorld)
    for(const s of [-1,1])for(const x of [.588,.616,.643])for(const z of [-1.51,-1.41,-1.302]){
     g.cast.set(frame.localToWorld(eye.clone().set(s*x,1,z)),down)
     const hit=g.cast.intersectObjects([bonnet,...towers],true)[0]
     check(hit?.object===bonnet,'front tower through hood '+[s,x,z,steer])
    }
   }
   vehicle.customize(g.p.car.mods)
   display({brake:false,steer:0})
  }
  if(id==='drift'){
   const hinges=frame.children.filter(o=>o.name==='headlamp hinge')
   const lampParts=name=>hinges.map(o=>o.children[0].children.find(obj=>obj.material.name===name))
   const low=lampParts('retractable low beam'),high=lampParts('retractable high beam')
   check(hinges.length===2&&low.every(Boolean)&&high.every(Boolean),'retractable reflectors')
   // Clear the fixed hood and bottom of both pockets at intermediate angles.
   const vector=body.position.clone(),inverse=frame.matrixWorld.clone()
   for(let j=0;j<=10;j++){
    display({light:'low',popup:j/10})
    body.updateWorldMatrix(true,true);inverse.copy(frame.matrixWorld).invert()
    for(const hinge of hinges){
     let floor=10,top=0,minX=8,maxX=0,minZ=5,maxZ=-5
     for(const o of hinge.children[0].children){
      const vertices=o.geometry.attributes.position
      const transform=o.matrixWorld.clone().premultiply(inverse)
      for(let k=0;k<vertices.count;k++){
       const p=vector.fromBufferAttribute(vertices,k).applyMatrix4(transform)
       floor=Math.min(floor,p.y);top=Math.max(top,p.y)
       minX=Math.min(minX,Math.abs(p.x));maxX=Math.max(maxX,Math.abs(p.x))
       minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z)
      }
     }
     check(floor>.45&&minX>.407&&maxX<.794&&minZ>-2.19&&maxZ<-1.766,'lamp pocket '+[j,floor,minX,maxX,minZ,maxZ])
     check(j?j<10||top>.87:top<.744,'cover travel '+[j,top])
    }
   }
   check(low.every(o=>o.material.color.r>.9)&&high.every(o=>o.material.color.r<.2),'low beam')
   display({light:'high',popup:1});body.updateWorldMatrix(true,true)
   for(const x of [-.684,-.517,.517,.684]){
    const start=frame.localToWorld(vector.clone().set(x,.77,-2.75))
    g.cast.set(start,vector.clone().set(0,0,1).transformDirection(frame.matrixWorld))
    const hit=g.cast.intersectObject(frame,true).find(o=>!o.object.material.transparent)
    check(hit&&[...low,...high].includes(hit.object)&&hit.object.material.color.r>.9,'blocked reflector '+x)
   }
   // The upper edge of the footwell must stay under the painted bonnet.
   const floor=frame.getObjectByName('passenger compartment')
   const bonnet=frame.children.filter(o=>o.material?.name==='DR-86 livery')
   for(const s of [-1,1])for(const x of [.632,.669,.702,.72])for(const z of [-.936,-.93]){
    const source=frame.localToWorld(vector.clone().set(x*s,1,z))
    g.cast.set(source,vector.clone().set(0,-1,0).transformDirection(frame.matrixWorld))
    const paint=g.cast.intersectObjects(bonnet,false)[0],trim=g.cast.intersectObject(floor,true)[0]
    check(paint&&trim&&trim.distance-paint.distance>.008,'footwell intersects bonnet '+[s*x,z])
   }
   const step=(on,n)=>{
    for(let j=0;j<n;j++)display({light:on?'low':'off',dt:.0453})
    check(hinges[0].rotation.x===hinges[1].rotation.x,'pop-up alignment')
    return hinges[0].rotation.x
   }
   check(step(false,11)===0,'lamp did not retract')
   const partial=step(true,5),back=step(false,2)
   check(partial>.22&&partial<.28&&back>0&&back<partial&&step(true,8)>.5,'reverse lamp stroke')
   step(false,11)
  }
  const frontLens=turn[0].getObjectByName('front indicator'),backLens=turn[0].getObjectByName('rear indicator')
  if(id==='porsche')check(turn.every(side=>side.children.filter(a=>a.name==='front indicator').length===4),'four-point lights')
  frontLens.geometry.computeBoundingBox();backLens.geometry.computeBoundingBox()
  check(frontLens.geometry.boundingBox.max.z<-1.7&&backLens.geometry.boundingBox.min.z>1.75,'signal placement')
  {
   const tags=frame.children.filter(o=>o.name==='license'||o.name==='frontLicense')
   const solid=frame.children.filter(o=>o.isMesh&&o.visible&&!o.material.transparent)
   const mounts=tags.map(o=>o.position.clone()),panels=solid.map(o=>o.geometry)
   const painted=solid.find(o=>o.material.isMeshPhysicalMaterial)
   const saved=painted.geometry.attributes.normal.array.slice()
   check(tags.length===(spec[id]?2:1),'unexpected number of plates')
   // Strike the opposite end without transferring the earlier dent to it.
   // Check every corner of the tag and the actual distance to its carrier.
   for(const [damage,rear] of [[0,0],[.42,0],[1,.58],[1,1],[1,0],[0,0]]){
    display({damage,dents:{rear,frontX:-.82,rearX:.883}})
    body.updateWorldMatrix(true,true)
    for(const [j,tag] of tags.entries()){
     const sign=tag.name==='license'?1:-1
     const impacted=sign>0?rear:damage-rear
     const travel=sign*(mounts[j].z-tag.position.z)
     check(impacted?travel>.031:travel===0,'displaced plate '+[sign,damage,rear,travel])
     for(const x of [-.192,.003,.192])for(const y of [-.059,0,.059]){
      const start=tag.position.clone().add(frame.position.clone().set(x,y,.12*sign))
      const aim=frame.position.clone().set(0,0,-sign).transformDirection(frame.matrixWorld)
      g.cast.set(frame.localToWorld(start),aim)
      const hits=g.cast.intersectObjects(solid,false)
      const room=hits.find(hit=>hit.object!==tag)?.distance-.12
      check(hits[0]?.object===tag&&room>.00058&&room<(spec[id]?.0014:.005),'unmounted plate '+[sign,damage,rear,x,y,room])
     }
    }
    const normals=painted.geometry.attributes.normal.array
    if(damage)check(normals.every(Number.isFinite)&&normals.some((v,i)=>saved[i]!==v),'broken reflection after collision')
    else check(solid.every((o,j)=>o.geometry===panels[j])&&normals.every((v,i)=>saved[i]===v),'repair did not restore geometry')
   }
  }
  const lid=frame.getObjectByName('deck lid')
  if(!spec[id]){
   check(!lid,'unexpected hinged cover')
   continue
  }
  const engine=id==='ferrari'
  if(id==='porsche'){
   const wing=frame.getObjectByName('stockWing')
   const panels=frame.children.find(o=>o.geometry?.userData.seams)
   const foil=wing?.children.find(o=>o.material===panels.material)
   check(foil&&wing.visible,'missing painted airfoil')
   foil.geometry.computeBoundingBox()
   const {min,max}=foil.geometry.boundingBox
   check(max.x-min.x>1.49&&max.x-min.x<1.52&&max.y>1.132&&max.y<1.143&&min.y>.99&&max.z>2.06&&max.z<2.074,'rear wing profile')
   for(const name of ['swan neck','wing saddle']){
    const support=wing.children.find(o=>o.material.name===name)
    check(support,'missing '+name)
    support.geometry.computeBoundingBox()
    const {min,max}=support.geometry.boundingBox
    check(min.x<-.47&&max.x>.47&&min.y<.875&&max.y>1.1,'detached '+name)
   }
   const options=frame.children.filter(o=>o.userData.rearAccessory)
   for(const slot of [1,2,0]){
    vehicle.customize(slot?{...g.p.car.mods,wing:slot}:g.p.car.mods)
    check(wing.visible===!slot&&options.length===2&&options.every((o,i)=>o.visible===(slot===i+1)),'wing swap '+slot)
   }
   body.updateWorldMatrix(true,true)
   const neck=wing.children.find(o=>o.material.name==='swan neck')
   const joint=wing.children.find(o=>o.material.name==='wing saddle')
   // Follow both supports at the foot and where they wrap over the wing.
   // The pad backs the arm but the blade's lower surface must stay clear.
   for(const s of [-1,1])for(const top of [false,true]){
    const x=s*(top?.494:.47)
    for(const z of top?[1.73,1.76,1.799,1.836]:[1.58,1.627,1.661,1.69]){
     g.cast.set(frame.localToWorld(frame.position.clone().set(x,1.5,z)),frame.position.clone().set(0,-1,0).transformDirection(frame.matrixWorld))
     const hits=g.cast.intersectObject(neck,false)
     const saddle=g.cast.intersectObject(joint,false)[0]
     const base=g.cast.intersectObject(top?foil:panels,false)
     check(hits.length>=2&&saddle&&base.length,'unmounted support '+[x,z])
     check(hits[0].distance<saddle.distance&&hits.at(-1).distance>saddle.distance,'floating bracket '+[x,z])
     const d=base[0].distance-saddle.distance
     check(top?d>.004&&d<.01&&hits.at(-1).distance<base.at(-1).distance:d>.024&&d<.064,'invalid mount '+[x,z,d])
    }
   }
   const floor=panels.geometry.attributes.position
   for(let j=0;j<floor.count;j++){
    if(floor.getZ(j)>.55&&floor.getZ(j)<.803&&Math.abs(floor.getX(j))<.47)check(floor.getY(j)>.125,'shelf below cabin floor')
   }
   for(const x of [0,-.293,.293,-.417,.417])for(const z of [1.021,1.18,1.34]){
    g.cast.set(frame.localToWorld(frame.position.clone().set(x,1.5,z)),frame.position.clone().set(0,-1,0).transformDirection(frame.matrixWorld))
    const window=g.cast.intersectObject(glass,false)[0]
    const paint=g.cast.intersectObject(panels,false)[0]
    check(window&&(!paint||window.distance+.019<paint.distance),'blocked rear window '+[x,z,window?.distance,paint?.distance])
   }
   const cabin=frame.getObjectByName('passenger compartment')
   for(const x of [-.391,-.193,.059,.241,.412])for(const z of [.739,.815,.93,1.043,1.217,1.347]){
    g.cast.set(frame.localToWorld(frame.position.clone().set(x,.884,z)),frame.position.clone().set(0,-1,0).transformDirection(frame.matrixWorld))
    const shelf=g.cast.intersectObject(cabin,true)[0]
    const shell=g.cast.intersectObject(panels,false)[0]
    check(shelf&&shelf.distance<.088&&(!shell||shelf.distance+.008<shell.distance),'body through shelf '+[x,z,shelf?.distance,shell?.distance])
   }
  }
  if(engine)check(frame.getObjectByName('nose emblem')?.material.map,'missing enamel insert')
  if(engine||id==='porsche')check(frame.getObjectByName('steering wheel').getObjectByName('wheel badge')?.material.map,'steering badge')
  {
   const optics=frame.children.find(o=>o.material?.name==='matrix projectors')
   const covers=frame.children.filter(o=>o.material?.name==='lens cover')
   check(covers.length>=1&&covers.every(o=>o.material.transparent&&o.material.opacity<.4),'opaque headlamp')
   const readBeam=light=>{
    display({light})
    return optics.material.color.r
   }
   const off=readBeam('off'),lowBeam=readBeam('low'),highBeam=readBeam('high')
   check(highBeam>lowBeam&&lowBeam>off,'headlamp brightness')
   if(fourDoor){
    const second=frame.children.find(o=>o.material?.name==='high beam projectors')
    const full=second.material.color.r
    display({light:'low'})
    check(full>.84&&second.material.color.r<.02,'high beam stayed on')
    body.updateWorldMatrix(true,true)
    const solid=frame.children.filter(o=>o.isMesh&&o.visible&&!o.material.transparent)
    // Cast from outside the arch. The pressed steel face on the saloon
    // returns to the wheel well. Only the crossover has a dark moulding.
    const crossover=id==='modely'
    const paint=solid.find(o=>o.geometry?.userData.seams).material
    const radii=crossover?[.442,.478,.504]:[.395,.411,.428]
    for(const mount of mounts){
     const {x,y,z}=mount.position,s=Math.sign(x)
     for(const r of radii)for(const a of [-.156,0,.156]){
      const start=frame.position.clone().set(1.15*s,y+r*Math.cos(a),z+r*Math.sin(a))
      const inward=frame.position.clone().set(-s,0,0).transformDirection(frame.matrixWorld)
      g.cast.set(frame.localToWorld(start),inward)
      const hit=g.cast.intersectObjects(solid,false)[0]
      check(hit&&hit.distance<.29&&(hit.object.material===paint)===(!crossover||r>.46),'wheel arch finish '+[z,r,a,hit?.object.material.name])
     }
    }
    for(const assembly of turn){
     const lamp=assembly.getObjectByName('side indicator'),s=assembly.userData.indicator
     check(lamp&&lamp.material.color.r>.9,'missing side repeater')
     const p=lamp.geometry.attributes.position
     for(const t of [.22,.45,.61,.8]){
      const target=frame.position.clone().fromBufferAttribute(p,Math.floor(p.count/3*t)*3+1)
      check(s*target.x>.86&&target.z<-.99&&target.z>-1.21,'side indicator misplaced')
      const outward=target.clone().set(s,.06,.1).transformDirection(frame.matrixWorld)
      g.cast.set(frame.localToWorld(target).addScaledVector(outward,.05),outward.negate())
      const hit=g.cast.intersectObjects(solid,false)[0]
      check(hit&&hit.distance>.05&&hit.distance<.058,'buried or floating repeater '+[s,t,hit?.distance])
     }
     for(const x of [.511,.562,.616,.674]){
      const y=id==='modely'?.434-.101*(x-.5):.321-.05*(x-.5)
      const p=frame.localToWorld(frame.position.clone().set(x*s,y,2.63))
      g.cast.set(p,frame.position.clone().set(0,0,-1).transformDirection(frame.matrixWorld))
      const hit=g.cast.intersectObjects(solid,false)[0]
      check(hit?.object.material.color.getHex()===0x8f0917,'rear reflector covered at '+[s,x,y,hit?.object.material.color.getHexString()])
     }
    }
    // Aim through the cover at the centre of each projector. Mask or body
    // geometry pushed out in front of the light should fail this test.
    for(const o of [optics,second])for(const s of [-1,1]){
     const points=o.geometry.attributes.position
     const target=frame.position.clone().set(0,0,0),p=target.clone()
     let count=0
     for(let i=0;i<points.count;i++)if(s*points.getX(i)>0){
      target.add(p.fromBufferAttribute(points,i));count++
     }
     check(count>30,'missing projector')
     target.multiplyScalar(1/count)
     const origin=target.clone().add(p.set(s*.44,id==='model3'?.84:.24,-1.4))
     frame.localToWorld(target);frame.localToWorld(origin)
     g.cast.set(origin,target.sub(origin).normalize())
     check(g.cast.intersectObjects(solid,false)[0]?.object===o,'blocked '+o.material.name+' '+s)
    }
    {
     const shell=solid.find(o=>o.geometry?.userData.seams)
     const mask=solid.find(o=>o.material.name==='intake and lamp liner')
     const lens=covers[0].geometry
     const vertices=lens.attributes.position
     const p=frame.position.clone(),angle=p.clone(),covered=[0,0],below=[0,0]
     for(let i=51;i<lens.index.count;i+=99){
      // Test inside a triangle. Both ends of each long strip taper to
      // one point and rays through the very edge are ambiguous.
      p.setScalar(0)
      for(let j=0;j<3;j++)p.add(angle.fromBufferAttribute(vertices,lens.index.getX(i+j)))
      p.multiplyScalar(1/3)
      if(p.z> -1.76)continue
      const side=Math.sign(p.x)
      angle.set(side,.56,-1).transformDirection(frame.matrixWorld)
      const start=frame.localToWorld(p.clone()).addScaledVector(angle,.05)
      g.cast.set(start,angle.negate())
      const hits=g.cast.intersectObjects([shell,mask],false)
      check(hits[0]?.object===mask&&hits[0].distance>.05,'paint crossed lamp liner '+[i,hits[0]?.object===mask,hits[0]?.distance])
      covered[side<0?0:1]++
      if(id==='modely'&&p.y<.692)below[side<0?0:1]++
     }
     check(covered.every((n,i)=>n-below[i]>90),'missing long lamp covers')
     if(id==='modely')check(below.every(n=>n>40),'missing separate lower lenses')
    }
   }
   {
    // Trace the actual line of sight from behind. This catches reversed
    // triangle winding or a trim strip hiding a stop light.
    const cast=g.cast
    body.updateWorldMatrix(true,true)
    const topLamp=x=>{
     const y=engine?.871:id==='modely'?1.046+.004*x*x:id==='model3'?.839+.017*Math.abs(x)-.01*Math.abs(x)**3:.7858-.0224*x*x
     const origin=frame.localToWorld(frame.position.clone().set(x,y,3.7))
     const aim=frame.localToWorld(frame.position.clone().set(x,y,1.8)).sub(origin).normalize()
     cast.set(origin,aim)
     const hit=cast.intersectObjects(frame.children.filter(o=>o.isMesh&&o.visible&&!o.material.transparent),false)[0]
     const color=hit?.object.material.color
     check(color?.r>(fourDoor?.325:.35)&&color.g<color.r*.55,'stop strip hidden at x='+x+' by '+color?.getHexString())
     return color.g
    }
    display({brake:false,light:'off'})
    const sample=engine?[-.17,-.12,-.015,.015,.12,.17]:id==='model3'?[-.73,-.632,.632,.73]:[-.671,-.422,-.07,.07,.422,.671]
    const dim=topLamp(sample[1])
    if(fourDoor){
     check(frame.children.some(o=>o.material?.name==='rear lettering'),'missing boot letters')
     check(frame.getObjectByName('high stop light').material.opacity===0,'centre brake light stuck on')
    }
    display({brake:true})
    if(fourDoor)check(frame.getObjectByName('high stop light').material.opacity===1,'centre brake light did not light')
    for(const x of sample)check(topLamp(x)>dim+.07,'stop strip did not light')
    if(engine){
     // The cups underneath the ducktail must leave four complete circles
     // visible, even where the return curves forward over each lens.
     const solid=frame.children.filter(o=>o.isMesh&&o.visible&&!o.material.transparent)
     const back=frame.position.clone().set(0,0,-1).transformDirection(frame.matrixWorld)
     for(const s of [-1,1])for(const centre of [.598,.774])for(let j=0;j<40;j++){
      const a=Math.PI*j/20
      const x=s*.962*(centre+.0675*Math.cos(a))
      const y=.989*(.706+(centre-.598)*.018+.0675*Math.sin(a))+.016
      cast.set(frame.localToWorld(frame.position.clone().set(x,y,3)),back)
      const guide=cast.intersectObjects(solid,false)[0]?.object.material
      check(guide?.name==='rear light guides'&&guide.color.r>.92,'obstructed rear ring '+[s,centre,j])
     }
    }
   }
   const curved=frame.children.find(o=>o.geometry?.userData.seams)
   const joints=curved?.geometry.userData.seams
   check(joints.filter(([i])=>curved.geometry.attributes.position.getZ(i)<-1.68).length>=(fourDoor?132:25),'front panels not joined')
   check(joints.filter(([i])=>curved.geometry.attributes.position.getZ(i)>1.72).length>=(engine?180:fourDoor?136:34),'rear panels not joined')
   const {position:points,normal}=curved.geometry.attributes
   const point=(a,i)=>frame.position.clone().fromBufferAttribute(a,i)
   for(const [i,a,b,t] of curved.geometry.userData.seams){
    const v=point(points,a).lerp(point(points,b),t)
    check(v.distanceTo(point(points,i))<.00001,'open body seam '+i)
    const n=point(normal,a).lerp(point(normal,b),t).normalize()
    check(Math.abs(n.dot(point(normal,i)))>.993,'highlight discontinuity '+i)
   }
  }
  if(engine){
   const strip=frame.getObjectByName('shift lights').geometry
   for(const [rpm,engine,count] of [[900,true,0],[6550,true,150],[7900,true,270],[7900,false,0]]){
    display({rpm,engine})
    check(strip.drawRange.count===count,'F8 shift strip '+rpm)
   }
  }
  check(lid?.parent.name==='lid hinge','missing hinged cover')
  const named=name=>{
   const matches=[]
   frame.traverse(o=>{if(o.name===name)matches.push(o)})
   return matches
  }
  const checkProps=(prefix='')=>{
   const [feet,eyes,jackets,rods]=['strut foot','strut eye','lift strut','piston rod'].map(k=>named(prefix+k))
   check([feet,eyes,jackets,rods].every(group=>group.length===2),prefix+'incomplete linkage')
   for(let k=0;k<2;k++){
    check(jackets[k].scale.y>0&&rods[k].scale.y>.001,prefix+'collapsed strut')
    check(pt(jackets[k],-.5).distanceTo(pt(feet[k]))<.00001,prefix+'strut foot disconnected')
    check(pt(rods[k],.5).distanceTo(pt(eyes[k]))<.00001,prefix+'strut eye disconnected')
    check(pt(rods[k],-.5).distanceTo(pt(jackets[k],.5))<.0031,prefix+'broken link')
   }
  }
  if(engine){
   const bay=frame.getObjectByName('V8 engine bay')
   check(bay?.getObjectByName('engine badge')&&bay.getObjectByName('central screen')&&named('intake lettering').length===2,'incomplete engine')
   check(lid.children.some(m=>m.material.name==='glazing'&&m.material.transparent),'opaque hatch')
   // The bulkhead and its side braces must stay below the closed Lexan
   // cover. Test both roof rails and the centre of the hinge surround.
   body.updateWorldMatrix(true,true)
   const down=frame.position.clone().set(0,-1,0).transformDirection(frame.matrixWorld)
   for(const x of [-.517,-.49,-.236,.013,.236,.49,.517])for(const z of [.53,.552,.567]){
    g.cast.set(frame.localToWorld(frame.position.clone().set(x,1.35,z)),down)
    const top=g.cast.intersectObjects([...bay.children,...lid.children],false)[0]
    check(top?.object.parent===lid,'bulkhead through hatch '+[x,z])
   }
  }else{
   const tray=frame.getObjectByName('front luggage compartment')
   check(tray?.getObjectByName('storage rim'),'empty front compartment')
   if(id==='porsche')check(lid.getObjectByName('bonnet badge'),'badge did not move with lid')
   body.updateWorldMatrix(true,true)
   // Around the catch the sloping centre of a closed lid must obscure
   // the entire tray. A protruding latch reads as a line below the badge.
   const parts=[...lid.children,...tray.children].filter(o=>o.isMesh&&o.visible)
   const normal=frame.position.clone().set(0,-1,0).transformDirection(frame.matrixWorld)
   const z0=id==='porsche'?-2.074:id==='model3'?-2.268:-2.316
   for(let k=0;k<=13;k++)for(const x of [-.072,.011,.054]){
    const src=frame.localToWorld(frame.position.clone().set(x,1.35,z0+k*.014))
    g.cast.set(src,normal)
    const ray=g.cast.intersectObjects(parts,false)
    const trayHit=ray.find(t=>t.object.parent===tray)
    check(ray[0]?.object.parent===lid,'exposed front latch '+x+' '+k)
    check(!trayHit||trayHit.distance-ray[0].distance>.009,'low lid clearance '+k)
   }
  }
  const pt=(o,y=0)=>o.localToWorld(o.position.clone().set(0,y,0))
  const edge=()=>lid.localToWorld(lid.position.clone().set(0,.81,engine?2:-2.04))
  const latched=edge()
  for(const lift of [0,.42,1,.61,0]){
   display({lift,speed:0,steer:0})
   body.updateWorldMatrix(true,true)
   check(lift?edge().y>latched.y+.21:edge().distanceTo(latched)<.00001,'cover travel '+lift)
   checkProps()
  }
  const surface=lid.children.filter(o=>o.isMesh&&o.position.lengthSq()<.00001)
   .map(o=>o.geometry.attributes.position.array)
  const good=surface.map(a=>a.slice())
  const changed=()=>surface.some((a,j)=>a.some((v,i)=>v!==good[j][i]))
  display({damage:.8,dents:{rear:engine?.8:0}})
  check(changed(),'lid did not deform with the body')
  display({damage:0})
  check(!changed(),'repair did not restore the cover')
  let low=5,high=-5,height=0,left=1,right=-1
  for(const mesh of frame.children){
   if(!mesh.isMesh||mesh.material.map||mesh.material.transparent)continue
   mesh.geometry.computeBoundingBox()
   const box=mesh.geometry.boundingBox
   low=Math.min(low,box.min.z);high=Math.max(high,box.max.z);height=Math.max(height,box.max.y)
   left=Math.min(left,box.min.x);right=Math.max(right,box.max.x)
  }
  const distance=(a,b)=>b.position.x-a.position.x
  const measured=[high-low,height,rear[0].position.z-front[0].position.z,distance(...front),distance(...rear),right-left]
  const tolerance=[.007,.003,.001,.001,.001,.003]
  measured.forEach((n,k)=>check(Math.abs(n-spec[id][k])<tolerance[k],'dimension '+k+' = '+n))
  // A correct overall length can hide a shifted cabin or axle pair.
  if(overhang[id]){
   const ends=[front[0].position.z-low,high-rear[0].position.z]
   ends.forEach((n,k)=>check(Math.abs(n-overhang[id][k])<.002,'overhang '+k+' = '+n))
  }
  const frontPlate=frame.getObjectByName('frontLicense')
  check(frontPlate?.material.map&&frontPlate.material.map===frame.getObjectByName('license')?.material.map,'plate mismatch')
  if(fourDoor){
   const suv=id==='modely'
   const visible=()=>frame.children.filter(o=>o.visible&&o.isMesh)
   const original=new Set(visible())
   const plate=frame.getObjectByName('license')
   for(const hatch of [.19,.51,1,.684,0,1,0]){
    const full=Number(hatch===1)
    vehicle.animate({...stroke,speed:0,steer:0,opening:full,lift:hatch,hatch,cargoFloor:full})
    body.updateWorldMatrix(true,true)
    const carrier=frame.getObjectByName('rear luggage compartment')
    const deck=carrier.getObjectByName('rear deck lid')
    const hinge=carrier.getObjectByName('floor hinge')
    check(carrier.visible===!!hatch&&deck?.parent.name==='rear lid hinge','missing tailgate')
    checkProps('rear ')
    if(!hatch){
     check(deck.parent.rotation.x===0&&hinge.rotation.x===0,'tailgate did not latch')
     check(plate.parent===frame&&visible().length===original.size&&visible().every(o=>original.has(o)),'shell not restored')
     continue
    }
    check(deck.children.some(o=>o.material?.name==='glazing'&&o.geometry.attributes.position.count>20)===suv,'incorrect moving rear glass')
    if(suv)check(deck.children.some(o=>o.material?.userData.printed&&printCoverage(o,3)),'liftgate lost demister')
    check(deck.children.some(o=>o.material?.name==='rear lettering'),'rear lettering did not lift')
    check(!deck.children.some(o=>o.material?.name==='wheel arch liner'),'moving rear wheel arch')
    check(plate.parent===(suv?frame:deck),'incorrect moving plate')
    if(!full)continue
    const tip=frame.worldToLocal(deck.localToWorld(frame.position.clone().set(0,suv?1.222:1.033,suv?2.29:2.287)))
    check(suv?tip.y>2.21&&tip.y<2.36:tip.y>1.91&&tip.y<2.05,'tailgate height '+tip.y)
    check(hinge.rotation.x< -1&&lid.parent.rotation.x!==0&&[...hinges,...rearHinges].every(h=>Math.abs(h.rotation.y)>1),'simultaneous doors')
    // The chassis and rear undertray should never obscure the lower bin.
    const targets=[]
    frame.traverseVisible(o=>{if(o.isMesh)targets.push(o)})
    for(const x of [0,.132,-.132]){
     const start=frame.localToWorld(frame.position.clone().set(x,.48,1.938))
     g.cast.set(start,frame.position.clone().set(0,-1,0).transformDirection(frame.matrixWorld))
     const hit=g.cast.intersectObjects(targets,false)[0]
     check(hit?.object.parent.name==='cargo surround'&&hit.distance>.13,'obstructed underfloor bin')
    }
   }
   check(named('rear deck lid').length===1,'duplicated hatch geometry')
  }
 }
 return '8 exteriors, hinges, 20 sliding windows, 32 tint settings, 7 printed windscreens, 8 driver views and belts, 16 moving hands, 4 bucket seats, 2 upholstered benches, 12 trimmed doors, 2 sport consoles, 34 cup samples, 24 sliding cover and cup well samples, 66 cushion samples, 96 helmet and shoulder clearances, 96 footwell samples, 48 shoe contacts and 160 pedal transfer samples, 24 mirror sight lines, sky/asphalt probes, close reflections, suspension travel, 72 fender samples, 216 ride height and steering setups, wiper linkages and water masks, steering, seats, 8 lamp controls, 33 GT stop and 4 outlet rays, 54 lowered hood samples, 22 pop-up travel samples, 4 daytime light pairs, 4 optical assemblies, lens clearance, 2 wheel cover designs, GT3 rear glass, 16 wing mount samples, 648 plate checks through front and rear impacts, 160 ring lamp samples, panel joints, 6 lids, 12 struts, 2 folding floors, repairs and 33 metric dimensions verified'
}
