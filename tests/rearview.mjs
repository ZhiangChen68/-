// Reflect narrow bundles of rays from the real driver's eye through the
// cabin. A correctly aimed normal is not enough if a vent, roof rail or
// engine cover closes the rear window behind it.
export function checkRearview(){
 const g=window.testGame,ray=g.cast
 const select=i=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit'+i,bubbles:true}))
 const {near,far}=ray
 let total=0,clear=0
 try{
  ray.near=.014;ray.far=3.4
  for(let k=8;k;k--){
   select(k)
   const car=g.vehicles.car,{body,seat}=car,frame=body.children[0]
   const lens=car.reflections.mirrors.find(o=>o.inside)
   const check=(ok,msg)=>{if(!ok)throw Error(body.name+' '+msg)}
   const state={speed:0,time:0,steer:0,dt:0,car:g.p.car}
   car.animate({...state,occupied:true,seated:true,rearView:true})
   body.updateMatrixWorld(true)
   const eye=frame.localToWorld(frame.position.clone().set(seat.x,seat.y+.717*seat.scale+seat.eye,seat.z+.022*seat.scale))
   const meshes=[],v=lens.centre.clone(),world=lens.mesh.matrixWorld
   frame.traverseVisible(o=>{
    if(o.isMesh&&o.parent!==lens.mesh.parent&&!o.material.transparent)meshes.push(o)
   })
   let open=0
   for(const y of [-.012,-.006,0,.006,.012])for(const x of [-.071,-.049,-.021,0,.021,.049,.071]){
    const p=lens.centre.clone().add(v.set(x,y,-(x*x+y*y)/(2*lens.radius))).applyMatrix4(world)
    const n=lens.axis.clone().add(v.set(x,y,0).multiplyScalar(1/lens.radius)).transformDirection(world)
    ray.set(p,v.subVectors(p,eye).normalize().reflect(n))
    const hit=ray.intersectObjects(meshes,false)[0]
    total++
    if(!hit)open++
    else if(!y&&Math.abs(x)<.022)check(false,'centre obstructed by '+(hit.object.parent.name||hit.object.material.name))
   }
   check(open>=17,'rear window blocked, clear rays '+open+'/35')
   clear+=open
   car.animate(state)
  }
 }finally{
  ray.near=near;ray.far=far;select(1);g.draw()
 }
 return total+' reflected sight lines tested, '+clear+' clear including the centre of every rearview mirror'
}
