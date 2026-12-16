import * as T from 'three'
import {loadFloor,feltTexture} from './luggage-floor.js'
import {luggageRim,hatchTrim,mountBrackets} from './luggage-rim.js'
import {hinge} from './compartment.js'

const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
const sides=[-1,1]
const liftgateWidth=z=>.658+.214*smooth(z,1.424,2.093)
const sedanEdge=x=>1.844-.343*smooth(x,.576,.651)+.334*smooth(x,.711,.888)
// Intersect the outline with the same cross sections used by the roof,
// painted rail and shoulder. This is also the true cut when the lid opens.
export function lidOutline({s,roofAt,edges,kit:{steps},suv,tail}){
 const at=(z,x)=>{
  const band=[...roofAt(z).slice(5,12),...edges(z).slice(0,5)]
  let i=1
  while(i<band.length-1&&Math.abs(band[i][0])<x)i++
  const a=band[i-1],b=band[i]
  const f=T.MathUtils.clamp((x-s*a[0])/Math.max(1e-6,s*(b[0]-a[0])),0,1)
  return [mix(a[0],b[0],f)+s*.0014,mix(a[1],b[1],f)+.0011,z]
 }
 if(suv){
  const points=steps(74,.905,2.033,z=>at(z,liftgateWidth(z)))
  return [roofAt(.905)[5],...points,tail.side(2.073,1.12,.003)]
 }
 return [roofAt(1.844)[5],...steps(78,.575,.883,x=>at(sedanEdge(x),x)),
  tail.side(1.837,1.014,.002),tail.side(1.841,1.002,.004)]
}

const lowerWidth=(suv,y)=>suv?.701+.038*smooth(y,.591,.67)+.133*smooth(y,.976,.999):
 .453+.071*smooth(y,.598,.678)+.339*smooth(y,.818,.839)

// Plane distances are evaluated in body space. The rear window of the
// saloon stays behind. The SUV opens up to the transverse glass roof seam.
function opening(suv,gap=0){
 const lower=(suv?.591:.598)-gap*.6
 return [
  p=>p[2]-(suv?.905:1.497),
  p=>p[1]-lower,
  p=>.884-Math.abs(p[0]),
  p=>suv?liftgateWidth(p[2])-Math.abs(p[0]):p[2]-sedanEdge(Math.abs(p[0])),
  p=>lowerWidth(suv,p[1])+gap-Math.abs(p[0])
 ]
}

export function rearStorage(frame,id,m,kit,candidates,cut,deform){
 const suv=id==='modely',planes=opening(suv)
 const carrier=new T.Group(),lid=new T.Group(),well=new T.Group()
 carrier.name='rear luggage compartment';well.name='cargo well'
 frame.add(carrier);carrier.add(well)
 const hidden=[],hardware=[]
 // Reuse the original paint, normals, taillight optics and tinted rear
 // glazing. A mesh which never reaches the opening needs no duplicate.
 for(const mesh of candidates){
  if(mesh.position.lengthSq()>.000001||mesh.material.map||mesh.material.name==='wheel arch liner')continue
  if(!suv&&mesh.material.name==='glazing'||suv&&mesh.material===m.trim)continue
  const geo=mesh.geometry
  geo.computeBoundingBox()
  if(geo.boundingBox.max.z<(suv?.905:1.497)||geo.boundingBox.max.y<.583)continue
  const shut=mesh.material.name==='body shut lines'
  const parts=cut(mesh,shut?opening(suv,.032):planes,()=>1)
  if(!parts)continue
  const [moving,stationary]=parts
  hidden.push(mesh)
  well.add(stationary);deform.push(stationary)
  // The hairline shadow belongs to the closed joint. When the lid is
  // raised the cut reveals its actual rubber seal and inner flange.
  if(shut)moving.geometry.dispose()
  else{lid.add(moving);deform.push(moving)}
 }
 for(const item of frame.children){
  const rearMark=item.isMesh&&item.position.z>2&&item.material.map&&item.position.y>.579
  if(item.userData.rearAccessory||rearMark||suv&&item.name==='high stop light')hardware.push(item)
 }
 const pivot=suv?[0,1.55,.905]:[0,1.104,1.396]
 const foot=suv?[.636,1.332,1.239]:[.64,.916,2.028]
 const eye=suv?[.625,1.291,1.661]:[.632,1.058,1.604]
 hinge(carrier,lid,m,kit,pivot,suv?-.786:-1.528,foot,eye,'rear ')
 const floor=luggageTrim(well,lid,m,kit,suv,pivot,foot,eye)
 let showing=false
 carrier.visible=false
 return (lift,lower)=>{
  const on=lift>0
  if(showing!==on){
   showing=carrier.visible=on
   for(const mesh of hidden)mesh.visible=!on
   for(const item of hardware)(on?lid:frame).add(item)
   if(!on){carrier.userData.lift(0);floor(0)}
  }
  if(!on)return
  carrier.userData.lift(lift)
  floor(lower)
 }
}

function luggageTrim(well,lid,m,kit,suv,pivot,foot,eye){
 const {box,steps,loft,rail,std,bake}=kit
 const material=(color,metal,rough)=>std(color,metal,rough,{side:T.DoubleSide})
 const trim={
  rubber:material(0x101216,.049,.721),inner:material(0x15181d,.024,.875),
  carpet:material(0x3e4046,.032,.928),satin:material(0x272930,.174,.591),
  rail:material(0x565963,.388,.418)
 }
 const fixed=new T.Group(),moving=new T.Group()
 fixed.name='cargo surround';moving.name='hatch lining'
 well.add(fixed);lid.add(moving)
 luggageRim(fixed,moving,m,kit,suv,trim)
 hatchTrim(moving,m,kit,suv,trim)
 mountBrackets(fixed,moving,m,kit,suv,trim,pivot,foot,eye)
 const {inner,satin,carpet}=trim
 const h=suv?.558:.529
 const end=suv?2.218:2.131
 for(const s of sides){
  const p=(x,y,z)=>[x*s,y,z]
  const wall=steps(29,1.299,end,t=>{
   const flare=smooth(t,1.663,2.165)
   const w=suv?.501+.076*flare:.506-.067*flare
   const top=suv?1.333-.405*(t-1.297)-.31*flare**5:1.032-.066*(t-1.305)-.279*flare**3
   return [p(suv?.474:.421,h-.033,t),p(w-.018,h,t),p(w,.598,t),p(w+.021,.691,t),
    p(w+.053,Math.min(.824,top-.036),t),p(w+.094,top-.009,t),
    p(w+.154,top+.016,t),p(.773,top-.113,t),p(.759,.547,t)]
  })
  loft(fixed,carpet,wall,s>0)
  rail(fixed,satin,wall.map(row=>row[2]),.011,36)
  rail(fixed,inner,wall.map(row=>row[5]),.013,34)
 }
 const floor=loadFloor(fixed,m,kit,trim,suv,h,end)
 const scuff=steps(57,-1,1,t=>{
  const x=t*(suv?.551:.428),a=t**6
  const z=end-.035*a
  return [[x,h-.05,z-.003],[x,h+.002,z-.008],[x,.596+.017*a,z+.012],
   [x,.608+.016*a,z+.035],[x,.604+.015*a,z+.054],[x,h-.037,z+.06]]
 })
 loft(fixed,satin,scuff)
 rail(fixed,trim.rubber,scuff.map(row=>row[2]),.004)
 for(const sign of sides){
  for(let j=0;j<4;j++){
   const x=(.17+j*.053)*sign
   box(fixed,trim.rail,x,.606,end+.03,.029,.003,.021)
  }
 }
 box(fixed,inner,0,.609,end+.037,.126,.014,.036)
 box(fixed,m.metal,0,.617,end+.035,.083,.006,.032)
 box(fixed,trim.rubber,0,.622,end+.035,.061,.005,.017)
 rail(fixed,m.chrome,[[-.022,.616,end+.033],[-.02,.636,end+.033],
  [.02,.636,end+.033],[.022,.616,end+.033]],.0042,16)
 // Rear seatbacks have separate carpet panels and inset pull latches.
 const seatH=suv?1.112:.979
 box(fixed,inner,0,(seatH+h)/2,1.331,1.241,seatH-h,.046)
 for(const [x,w] of [[-.387,.405],[0,.351],[.387,.405]]){
  const back=steps(33,0,1,t=>{
   const y=mix(h,seatH,t),z=1.384+.055*t
   const r=.026*(1-Math.sin(t*Math.PI)**.31)
   return [[x-w/2+r,y,z-.054],[x-w/2+r+.007,y,z-.006],[x-w/2+r+.014,y,z],
    [x+w/2-r-.014,y,z],[x+w/2-r-.007,y,z-.006],[x+w/2-r,y,z-.054]]
  })
  loft(fixed,carpet,back)
  for(const row of [back[0],back.at(-1)])kit.facet(fixed,carpet,row)
  box(fixed,satin,x,seatH-.087,1.431,.097,.072,.015,.106)
  box(fixed,inner,x,seatH-.081,1.441,.073,.036,.014,.106)
  box(fixed,trim.rail,x,seatH-.093,1.449,.063,.007,.005,.106)
  box(fixed,inner,x,seatH-.175,1.431,.067,.019,.019,.106)
 }
 for(const s of sides){
  const lamp=suv?.579:.512
  box(fixed,inner,s*lamp,.829,1.805,.04,.058,.129,0,s*.104)
  box(fixed,kit.led(0xffedcf),s*(lamp-.021),.829,1.805,.008,.021,.076,0,s*.104)
 }
 if(!suv){
  const shelf=steps(41,-1,1,t=>{
   const x=t*.527,r=t**6
   return [[x,1.023-.063*r,1.322],[x,1.025-.068*r,1.751],
    [x,1.02-.055*r,1.892],[x,.974-.046*r,1.897],[x,.968-.038*r,1.323]]
  })
  loft(fixed,carpet,shelf)
  rail(fixed,satin,shelf.map(r=>r[2]),.006)
 }
 bake(fixed);bake(moving)
 feltTexture(kit,[fixed,moving,floor.panel],carpet)
 return floor.move
}
