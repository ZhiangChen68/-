import * as T from 'three'
import {sportOpenings,teslaOpenings} from './doors.js'

const mix=T.MathUtils.lerp
function aim(cam,heading,pitch,x,y,z){
 const a=cam.position.x-x,b=cam.position.y-y,c=cam.position.z-z
 cam.rotation.set(-pitch-Math.atan2(b,Math.hypot(a,c)),heading+Math.atan2(a,c),0,'YXZ')
 cam.near=.013
}

// Follow the actual door edge, pausing the camera just aft of the opening.
// In the final portion of travel the lens moves outboard of the door pillar.
export function cardCamera(camera,id,s,travel,aspect,zoom,heading,pitch,rise){
 const [x,z,d,low,belt]=teslaOpenings[id]||sportOpenings[id]
 const t=T.MathUtils.smoothstep(travel,0,1),angle=t*1.035
 const c=Math.cos(angle),a=Math.sin(angle)
 const dx=-.185,dz=(d-z)*.542
 const h=mix(low,belt,.542)+rise
 // Move in front of the seat bolsters before crossing the occupant's
 // shoulder line, then back past the B pillar once the lens is outside.
 const offset=.018-.185*T.MathUtils.smoothstep(t,0,.216)+(1.75+z)*T.MathUtils.smoothstep(t,.695,1)
 camera.position.set(s*mix(-.129,1.169,t),h+.352-.058*t,offset)
 aim(camera,heading,pitch,s*(x+dx*c+dz*a),h,z+dz*c-dx*a)
 camera.fov=T.MathUtils.clamp(mix(60,55,t)*Math.max(1,1.16/aspect)/zoom,21,105)
}

export function consoleCamera(camera,id,aspect,zoom,heading,pitch,rise){
 if(id==='porsche'||id==='ferrari'){
  const gt=id==='porsche'
  camera.position.set(gt?.237:-.209,(gt?.865:.922)+rise,.013)
  aim(camera,heading,pitch,0,(gt?.503:.452)+rise,gt?-.218:-.233)
  camera.fov=T.MathUtils.clamp((gt?58:54)*Math.max(1,.896/aspect)/zoom,17,99)
  return
 }
 const base=(id==='modely'?.495:.371)+rise
 camera.position.set(.189,base+.675,.068)
 aim(camera,heading,pitch,0,base+.22,-.287)
 camera.fov=T.MathUtils.clamp(59*Math.max(1,.845/aspect)/zoom,19,99)
}
