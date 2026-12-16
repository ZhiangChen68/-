import * as T from 'three'
import {makeSportWheel} from './sport-wheel.js'
import {makeGTWheel} from './gt-wheel.js'
import {makeTeslaWheel} from './tesla-wheel.js'

function sportWheel(){
 const group=new T.Group()
 const dark=new T.MeshStandardMaterial({color:0x292427,roughness:.57,metalness:.25})
 const metal=new T.MeshStandardMaterial({color:0xbabdc3,roughness:.28,metalness:.32})
 const trim=new T.MeshStandardMaterial({color:0x282832,roughness:.27,metalness:.44})
 const marker=new T.MeshBasicMaterial({color:0xffcd35})
 const add=(geo,mat,x=0,y=0,z=0,angle=0)=>{
  const a=new T.Mesh(geo,mat)
  a.position.set(x,y,z);a.rotation.z=angle;group.add(a)
 }
 const pts=[[0,291],[240,286],[306,245],[373,93],[379,-41],[348,-193],[238,-258],[0,-267],[-238,-258],[-348,-193],[-379,-41],[-373,93],[-306,245],[-240,286]]
 for(const pt of pts)if(pt[1]>0)pt[1]*=1.32
 const loop=new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x,y,0)),true)
 add(new T.TubeGeometry(loop,156,35,14,true),dark)
 add(new T.TubeGeometry(loop,156,20,14,true),trim,0,0,17)
 add(new T.BoxGeometry(29,73,78),marker,0,384)
 const seam=new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x*.935,y*.935,28)),true)
 add(new T.TubeGeometry(seam,156,1.72,5,true),marker)
 const inner=new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x*.917,y*.917,22)),true)
 add(new T.TubeGeometry(inner,156,3,5,true),metal)
 for(const s of [-1,1]){
  add(new T.BoxGeometry(318,96,41),metal,201*s,-5,-5,.16*s)
  add(new T.BoxGeometry(246,92,44),trim,212*s,-3,11,.16*s)
  add(new T.BoxGeometry(182,9,43),marker,211*s,36,14,.16*s)
  add(new T.BoxGeometry(70,242,43),trim,72*s,-159,-7,.25*s)
  for(let n=0;n<3;n++){
   const x=s*(157+56*n),y=n*9-25
   add(new T.CylinderGeometry(21,21,13,32).rotateX(Math.PI/2),metal,x,y,38)
   add(new T.CylinderGeometry(17,19,12,32).rotateX(Math.PI/2),n===2?marker:dark,x,y,46)
   add(new T.BoxGeometry(15,3,2),n===2?dark:marker,x,y,53)
   if(!n)add(new T.BoxGeometry(3,15,2),marker,x,y,53)
  }
 }
 for(const [mat,r,z] of [[dark,136,14],[metal,116,37],[trim,106,45],[dark,72,49]])add(new T.CylinderGeometry(r,r,32,60).rotateX(Math.PI/2),mat,0,-43,z)
 for(let j=0;j<8;j++){
  const t=j*Math.PI/4
  add(new T.CylinderGeometry(6,7,7,6).rotateX(Math.PI/2),metal,91*Math.cos(t),91*Math.sin(t)-43,64)
 }
 add(new T.TorusGeometry(76,2.7,6,64),marker,0,-43,68)
 for(let j=0;j<3;j++)add(new T.BoxGeometry(18,67-14*j,7),marker,j*28-28,-41-7*j,67,-.45)
 group.accent=marker
 return group
}
export function makeRack(light,tesla,stock=tesla?2:1){
 const group=new T.Group(),models=new Map()
 group.select=(car,p)=>{
  const i=car.mods?.wheel||stock
  const stalk=tesla&&i===2&&car.id==='modely'
  const key=stalk?'stalk':i
  if(!models.has(key)){
   let wheel
   if(i===1)wheel=makeGTWheel(light)
   else if(i===2)wheel=makeTeslaWheel(light,stalk)
   else if(i===3)wheel=sportWheel()
   else wheel=makeSportWheel(light,i===5)
   const ratio=(tesla?.703:1)*(i===2?1.404:1)
   wheel.scale.set(ratio,ratio,1)
   models.set(key,wheel);group.add(wheel)
  }
  for(const [k,item] of models){
   item.visible=k===key
   if(item.visible&&p)item.drive?.(p)
   if(item.accent)item.accent.color.set(car.stitch||'#ffcd35')
  }
 }
 return group
}
