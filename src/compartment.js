import * as T from 'three'

// Body-space points let the same linkage fit a rear engine cover or a hood.
// The telescoping rods meet both brackets at every angle of the lid.
export function hinge(frame,lid,m,kit,pivot,angle,lower,upper,prefix=''){
 const origin=new T.Vector3(...pivot),local=new T.Vector3(),direction=new T.Vector3()
 const axis=new T.Vector3(0,1,0),joint=new T.Group()
 joint.name=prefix+'lid hinge'
 const fixed=new T.Group()
 frame.add(joint,fixed)
 joint.position.copy(origin)
 joint.add(lid);lid.position.copy(origin).negate()
 lid.name=prefix+'deck lid'
 const props=[],material=kit.std(0x202126,.33,.316)
 for(const s of [-1,1]){
  const point=([x,y,z])=>new T.Vector3(x*s,y,z)
  const base=point(lower),tip=point(upper).sub(origin)
  const jacket=kit.cyl(fixed,material,0,0,0,.011,.011,1,0,0,12)
  const rod=kit.cyl(fixed,m.chrome,0,0,0,.005,.005,1,0,0,12)
  jacket.name=prefix+'lift strut';rod.name=prefix+'piston rod'
  kit.pod(fixed,m.trim,base.x,base.y,base.z,.019,.012,.017).name=prefix+'strut foot'
  kit.pod(joint,m.metal,tip.x,tip.y,tip.z,.016,.016,.014).name=prefix+'strut eye'
  props.push({base,tip,jacket,rod,sleeve:point(upper).distanceTo(base)*.788})
 }
 let last=-1
 const set=value=>{
  const t=T.MathUtils.clamp(value||0,0,1)
  if(t===last)return
  last=t
  joint.rotation.x=angle*t*t*(3-2*t)
  for(const {base,tip,jacket,rod,sleeve} of props){
   local.copy(tip).applyQuaternion(joint.quaternion).add(origin)
   direction.subVectors(local,base)
   const length=direction.length()
   direction.normalize()
   jacket.quaternion.setFromUnitVectors(axis,direction)
   rod.quaternion.copy(jacket.quaternion)
   jacket.scale.y=sleeve
   jacket.position.copy(base).addScaledVector(direction,sleeve*.5)
   rod.scale.y=Math.max(.001,length-sleeve+.003)
   rod.position.copy(local).addScaledVector(direction,-rod.scale.y*.5)
  }
 }
 frame.userData.lift=set
 set(0)
 return joint
}
