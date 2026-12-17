// Check individual release/hinge pairs, including switching rear doors
// with no change to the maximum opening of an axle.
export function checkPulls(){
 const g=window.testGame
 let n=0,count=0
 for(const key of [8,7,6,5]){
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit'+key}))
  const car=g.vehicles.car,body=car.body,frame=body.children[0]
  const check=(ok,msg)=>{if(!ok)throw Error(body.name+' '+msg)}
  const total=key<7?4:2
  const pulls=frame.getObjectsByProperty('name','exterior handle')
  const paint=body.position.clone()
  const restore=(handlePull,doorOpenings)=>{
   car.animate({car:g.p.car,dt:0,speed:0,steer:0,light:'off',time:1,handlePull,doorOpenings})
   body.updateMatrixWorld(true)
  }
  restore()
  check(pulls.length===total,'missing handles')
  const map=[]
  for(const pull of pulls){
   const {swing:s,rearDoor:rear}=pull.userData
   const index=+(s>0)+(rear?2:0)
   const node=pull.getObjectByName('handle pivot'),socket=pull.getObjectByName('handle socket')
   const box=socket.geometry.boundingBox
   const C=box.getCenter(paint.clone())
   const pose=()=>{
    const v=paint.clone().set(C.x,C.y,key===8?C.z:box.min.z+.016)
    if(key===8)v.y=box.min.y
    return node.localToWorld(v.add(node.children[0].position))
     .applyMatrix4(frame.matrixWorld.clone().invert())
   }
   const base=pose()
   const separation=()=>s*(pose().x-base.x)
   map[index]={pull,node,pose,base,separation}
   check(Math.abs(C.x)>.79&&Math.abs(C.x)<.99,'socket outside skin '+C.x)
  }
  for(let i=0;i<total;i++){
   const zeros=Array(total).fill(0)
   const single=x=>zeros.map((_,j)=>i===j?x:0)
   let last=0
   for(const k of [.19,.47,.69,1]){
    restore(single(k),zeros)
    const x=map[i].separation()
    check(x>last&&x<.074,'incorrect outward travel '+x)
    last=x
    for(let j=0;j<total;j++)if(i!==j)check(Math.abs(map[j].separation())<1e-6,'unrelated handle moved')
    count++
   }
   check(last>(key===8?.006:key===7?.028:.04),'insufficient motion '+last)
   for(const angle of [.29,.7,1]){
    restore(zeros,single(angle))
    for(const [j,pair] of map.entries()){
     const hinge=pair.pull.parent
     check(hinge.name===(j<2?'front door hinge':'rear door hinge'),'detached pull')
     const side=j%2?1:-1
     const theta=j===i?angle**2*(3-2*angle)*(j<2?1.035:1.121):0
     check(Math.abs(hinge.rotation.y-side*theta)<1e-5,'incorrect selective door angle')
     check(pair.node.rotation.y===0&&pair.node.rotation.z===0,'lever still depressed')
     if(j!==i)check(pair.pose().distanceTo(pair.base)<1e-5,'stationary handle moved')
    }
    count++
   }
   n++
   // Transfer the opening to the opposite door without changing its size.
   restore(zeros,zeros.map((_,j)=>i===(j^1)?1:0))
   check(Math.abs(map[i].separation())<1e-5,'same-row switch')
   restore()
   check(map.every(o=>o.pose().distanceTo(o.base)<1e-5),'residual motion')
  }
 }
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit1'}))
 return n+' independent door handles and '+count+' extension and swing poses verified'
}
