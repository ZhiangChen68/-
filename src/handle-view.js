import * as T from 'three'

// The showroom can move each door on its own. Keep this pose separate
// from the car that the player drove to the garage.
export function handleView(canvas){
 const slots=[],targets=[],cast=new T.Raycaster()
 let hover=-1,pose=null
 const move=(value,target,step)=>value+T.MathUtils.clamp(target-value,-step,step)
 function clear(){
  hover=-1;targets.length=0
  canvas.style.removeProperty('cursor')
  canvas.removeAttribute('title')
 }
 function state(){
  pose={handlePull:slots.map(v=>v.grip),doorOpenings:slots.map(v=>v.angle)}
 }
 function reset(count=0,opened=false,angle=0){
  clear()
  slots.length=0
  for(let i=0;i<count;i++)slots.push({opened,angle,grip:0,latched:!!angle})
  state()
 }
 function set(opened,index){
  preview(-1)
  for(const [i,slot] of slots.entries()){
   if(index!==undefined&&i!==index)continue
   slot.opened=opened
   slot.latched=slot.angle>0
  }
  return slots.some(slot=>slot.opened)
 }
 function tick(dt){
  const delta=T.MathUtils.clamp(dt,0,.09)
  let changed=false
  for(const [index,slot] of slots.entries()){
   const {angle,grip,opened}=slot
   // Take up the handle travel before swinging the hinge. Let it spring
   // back early in the swing, and never pull it on the way closed.
   const pulled=opened?angle<.22:hover===index&&angle===0
   slot.grip=move(grip,+pulled,delta*5.9)
   if(!opened||slot.latched)slot.angle=move(angle,+opened,delta*1.96)
   if(opened&&slot.grip===1)slot.latched=true
   if(grip!==slot.grip||angle!==slot.angle)changed=true
  }
  if(changed)state()
  return changed
 }
 function project(camera,body){
  targets.length=0
  const frame=body.children[0]
  const point=p=>p.clone().project(camera)
  for(const mount of frame.getObjectsByProperty('name','exterior handle')){
   const {swing:s,rearDoor:rear}=mount.userData
   const index=(rear?2:0)+(s>0?1:0)
   const box=mount.getObjectByName('handle socket').geometry.boundingBox
   const normal=new T.Vector3(s,0,0).transformDirection(mount.matrixWorld)
   const middle=box.getCenter(new T.Vector3()).applyMatrix4(mount.matrixWorld)
   const eye=camera.position.clone(),dir=middle.clone().sub(eye)
   if(dir.normalize().dot(normal)>-.09||Math.abs(point(middle).z)>1)continue
   const tip=z=>{
    const p=box.getCenter(new T.Vector3())
    p.z=z
    return point(p.applyMatrix4(mount.matrixWorld))
   }
   targets.push({index,eye,dir,range:middle.distanceTo(eye),frame,a:tip(box.min.z),b:tip(box.max.z)})
  }
 }
 function hit(e){
  if(!targets.length)return -1
  const {left,top,width,height}=canvas.getBoundingClientRect()
  const x=e.clientX-left,y=e.clientY-top,touch=e.pointerType==='touch'
  let best=Infinity,match=-1
  for(const {index,a,b,eye,dir,range,frame} of targets){
   const dx=(b.x-a.x)*width*.5,dy=(a.y-b.y)*height*.5
   const px=x-(a.x+1)*width*.5,py=y-(1-a.y)*height*.5
   const t=T.MathUtils.clamp((px*dx+py*dy)/Math.max(1,dx*dx+dy*dy),0,1)
   const distance=Math.hypot(px-dx*t,py-dy*t)
   if(distance>=best||distance>Math.max(touch?20:12,.126*Math.hypot(dx,dy)))continue
   // An open door may hide its neighbour. Check the actual body before
   // accepting a tap, using the same transforms as the displayed frame.
   cast.set(eye,dir);cast.far=range-.072
   const shown=o=>o===frame||o?.visible&&shown(o.parent)
   if(cast.intersectObject(frame,true).some(h=>h.object.isMesh&&shown(h.object)&&!h.object.material.transparent))continue
   best=distance;match=index
  }
  return match
 }
 function preview(index){
  if(hover===index)return
  hover=index
  if(index<0){
   canvas.style.removeProperty('cursor');canvas.removeAttribute('title')
  }else{
   canvas.style.cursor='pointer'
   canvas.title=(slots[index].opened?'关闭':'打开')+['左前门','右前门','左后门','右后门'][index]
  }
 }
 function toggle(index){
  return set(!slots[index].opened,index)
 }
 return {reset,tick,project,hit,preview,toggle,set,
  get enabled(){return slots.length>0},
  get state(){return slots.length?pose:null},
  get opening(){return Math.max(0,...pose.doorOpenings)}
 }
}
