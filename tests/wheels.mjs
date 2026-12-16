// Run in the offline renderer. Build a radial envelope for the rotating
// wheel in knuckle space, sampling triangle edges every millimetre. The
// fixed calliper has to fit inside this envelope through the whole turn.
export function checkWheels(){
 const g=window.testGame
 const specs={model3:[320,335],modely:[355,335],porsche:[410,390],ferrari:[398,360]}
 let least=Infinity,bores=0,checks=0
 function envelope(hub,disc,side){
  const inv=hub.matrixWorld.clone().invert(),pt=hub.position.clone()
  const bins=new Float32Array(512).fill(Infinity)
  hub.traverseVisible(mesh=>{
   if(!mesh.isMesh||mesh.parent===disc||mesh.name.startsWith('tyre')||mesh.parent.name==='tyre tread')return
   const {attributes:{position:v},index}=mesh.geometry
   const xyz=new Float32Array(3*v.count)
   for(let i=0;i<v.count;i++){
    pt.fromBufferAttribute(v,i).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv)
    xyz[3*i]=side*pt.x*1000;xyz[3*i+1]=pt.y*1000;xyz[3*i+2]=pt.z*1000
   }
   for(let k=0;k<(index?.count??v.count);k++){
    const next=k%3===2?k-2:k+1
    const a=3*(index?index.getX(k):k),b=3*(index?index.getX(next):next)
    const x=xyz[a],y=xyz[a+1],z=xyz[a+2]
    const dx=xyz[b]-x,dy=xyz[b+1]-y,dz=xyz[b+2]-z
    const n=Math.ceil(Math.sqrt(dy*dy+dz*dz))||1
    for(let j=0;j<n;j++){
     const t=j/n,u=y+t*dy,v=z+t*dz,r=Math.round(Math.sqrt(u*u+v*v))
     if(r<bins.length)bins[r]=Math.min(bins[r],x+t*dx)
    }
   }
  })
  return bins
 }
 for(let i=8;i>=1;i--){
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit'+i}))
  const v=g.vehicles.car,{body}=v,car=g.p.car
  const check=(ok,msg)=>{if(!ok)throw Error(body.name+' '+msg)}
  const joints=body.children.filter(o=>o.children[0]?.userData.rim)
  check(joints.length===4,'wheel fittings')
  const start=joints.map(j=>j.children[0].rotation.x)
  v.animate({car,speed:8,dt:.026,steer:.615,light:'off',time:0})
  body.updateMatrixWorld(true)
  const mounts=joints.map((joint,index)=>{
   const [hub,fixed]=joint.children,side=Math.sign(joint.position.x),rear=joint.position.z>0
   const disc=hub.getObjectByName('brake disc'),tread=hub.getObjectByName('tyre tread')
   const track=disc?.getObjectByName('swept track')
   const original=body.name==='trail'?[hub.getObjectByName('off-road rim')]:
    hub.children.filter(o=>o!==disc&&o!==tread&&o.name!=='tyre wall')
   check(track&&tread&&original.length&&fixed?.name==='fixed caliper','missing assembly')
   check(Math.abs(hub.rotation.x-start[index])>.21&&!fixed.rotation.x,'caliper or disc motion')
   check(rear?!joint.rotation.y:Math.abs(joint.rotation.y)>.1,'steering joint')
   const {position:pos}=track.geometry.attributes
   let outer=0,inner=1
   for(let j=0;j<pos.count;j++){
    const r=Math.hypot(pos.getY(j),pos.getZ(j))
    inner=Math.min(inner,r);outer=Math.max(outer,r)
   }
   if(specs[body.name])check(Math.abs(outer*2000-specs[body.name][+rear])<.01,'rotor diameter')
   const holes=track.geometry.userData.centres
   check(['model3','modely','electric'].includes(body.name)?!holes.length:holes.length>50,'drill pattern')
   const ray=joint.position.clone().set(-1,0,0).transformDirection(track.matrixWorld)
   const solid=(y,z)=>{
    g.cast.set(track.localToWorld(ray.clone().set(.03,y,z)),ray)
    return g.cast.intersectObject(track,false).length>0
   }
   if(!holes.length)check(solid(0,(outer+inner)*.5),'incomplete disc')
   for(const [y,z] of holes){
    const k=.006/Math.hypot(y,z)
    check(!solid(y,z)&&solid(y-z*k,z+y*k),'occluded or missing bore')
    bores++
   }
   const samples=[],inv=joint.matrixWorld.clone().invert()
   fixed.traverse(n=>{
    if(!n.isMesh)return
    const p=n.geometry.attributes.position
    for(let j=0;j<p.count;j++){
     const a=joint.position.clone().fromBufferAttribute(p,j).applyMatrix4(n.matrixWorld).applyMatrix4(inv)
     const r=Math.hypot(a.y,a.z),x=a.x*side
     if(r<outer&&r>inner)check(x>Math.abs(track.position.x),'caliper intersects swept track')
     samples.push([Math.round(r*1000),x*1000])
    }
   })
   return {hub,side,disc,tread,original,samples}
  })
  // A tyre usually conceals the wheel well. Check in the same direction
  // as the inspection camera that the cabin trim clears the spring.
  v.animate({car,speed:0,dt:0,steer:0,light:'off',time:0})
  body.updateMatrixWorld(true)
  for(const joint of joints){
   const upright=joint.getObjectByName('hub carrier'),side=Math.sign(joint.position.x)
   const ray=joint.position.clone().set(-side,0,0).transformDirection(body.matrixWorld)
   const shown=o=>o===body||o&&o.visible&&(!o.parent||shown(o.parent))
   for(const y of [.226,.245,.263]){
    const start=joint.position.clone();start.x=side*1.31;start.y+=y
    g.cast.set(body.localToWorld(start),ray)
    const hit=g.cast.intersectObjects([body.children[0],upright],true)
      .find(o=>o.object.isMesh&&!o.object.material.transparent&&shown(o.object))
    check(hit?.object.parent===upright,'suspension hidden in wheel well '+[side,joint.position.z,y])
   }
  }
  for(const rim of [1,2,3,0]){
   v.customize({...car.mods,rim})
   body.updateMatrixWorld(true)
   for(const {hub,side,disc,tread,original,samples} of mounts){
    const changed=hub.children.filter(o=>o.name==='replacement rim'&&o.visible)
    check(changed.length===+!!rim&&original.every(o=>o.visible===!rim),'overlapping rims')
    check(disc.visible&&tread.visible,'missing tyre or rotor')
    const bins=envelope(hub,disc,side)
    let gap=Infinity
    for(const [r,x] of samples)gap=Math.min(gap,Math.min(bins[r-1],bins[r],bins[r+1])-x)
    check(gap>1.5&&gap<85,'rim '+rim+' to caliper clearance '+gap)
    least=Math.min(least,gap)
    checks++
   }
  }
  v.animate({car,speed:0,dt:0,steer:0,light:'off',time:0})
 }
 return checks+' rim fits, '+bores+' through-holes, 96 suspension rays, minimum sampled clearance '+least.toFixed(2)+' mm'
}
