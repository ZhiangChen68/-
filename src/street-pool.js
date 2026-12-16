import * as T from 'three'
import {streetCar,streetWheel,streetLamp,streetBlinker,highStop} from './street-car.js'
import {serviceWheel} from './fleet-wheels.js'
import {deliveryBike,bikeLamp} from './delivery-bike.js'
import {commercialVehicle,commercialLamp} from './street-commercial.js'
import {busSign} from './street-sign.js'
import {gearByType,tagPositions} from './street-fleet.js'

// A single atlas supplies both plates. Use stable, fictitious numbers so
// that even after changing lanes and distance tiers a car keeps its tag.
function plates(inst,fleet){
 const capacity=fleet.length
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas')
 const rows=Math.ceil(capacity/8)
 canvas.width=1536;canvas.height=rows*56
 const c=canvas.getContext('2d')
 for(let i=0;i<capacity;i++){
  const x=i%8*192,y=(i>>3)*56
  const model=fleet[i].model,heavy=model===3||model===4
  c.fillStyle=heavy?'#ffc442':model===5?'#286758':'#19419b';c.fillRect(x,y,192,56)
  c.strokeStyle=heavy?'#171e29':'#edf6ff';c.lineWidth=1.9;c.strokeRect(x+4,y+4,184,48)
  const mark='沪'+('ACDEFH'[i%6])+'·'+(21937+i*3179).toString().slice(-5)
  c.fillStyle=heavy?'#181b24':'#f5fbff';c.font='bold 38px "Microsoft YaHei",sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(mark,x+96,y+29,172)
 }
 const atlas=new T.CanvasTexture(canvas)
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 const material=new T.MeshBasicMaterial({map:atlas,toneMapped:false})
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 plateCell;\n'+shader.vertexShader.replace(
   '#include <uv_vertex>','#include <uv_vertex>\n vMapUv = (plateCell + uv * .97 + .015) / vec2(8.,'+rows+'.);')
 }
 const board=new T.PlaneGeometry(.447,.134)
 const uv=new T.InstancedBufferAttribute(new Float32Array(capacity*4),2).setUsage(T.DynamicDrawUsage)
 board.setAttribute('plateCell',uv)
 const group=inst(board,material,capacity*2)
 group.name='traffic registration'
 return {group,uv,rows}
}

export function streetFleet(inst,fleet){
 const capacity=fleet.length
 const paint=new T.MeshStandardMaterial({roughness:.245,metalness:.32,side:T.DoubleSide})
 const trim=new T.MeshStandardMaterial({vertexColors:true,roughness:.478,metalness:.253,side:T.DoubleSide})
 const glass=new T.MeshStandardMaterial({color:0x193245,roughness:.153,metalness:.297,side:T.DoubleSide,
  transparent:true,depthWrite:false,opacity:.703,forceSinglePass:true,envMapIntensity:1.26})
 // Retain body colour when a nearby driver shines a headlight directly
 // onto the paint. Do not compress the separate unlit signal lenses.
 for(const material of [paint,trim,glass]){
  material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float bright=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
    if(bright>.6){
     float excess=bright-.6;
     outgoingLight*=(.6+.48*excess/(.48+excess))/bright;
    }
    #include <opaque_fragment>`)
  }
 }
 const all=[]
 const register=(mesh,name)=>{mesh.name=name;all.push(mesh);return mesh}
 const shape=near=>[0,1,2,3,4,5].map(model=>{
  const meshes=model<3?streetCar(model,near):model===5?deliveryBike(near):commercialVehicle(model,near)
  return meshes.map((g,j)=>register(inst(g,[paint,trim,glass][j],capacity),
   'traffic '+(near?'near ':'far ')+model+' '+['paint','trim','glazing'][j]))
 })
 const close=shape(true),far=shape(false)
 const rolling=[
  register(inst(streetWheel(),trim,capacity*4),'traffic wheels'),
  register(inst(serviceWheel(false),trim,capacity*6),'traffic heavy wheels'),
  register(inst(serviceWheel(true),trim,capacity*2),'traffic scooter wheels')
 ]
 const emit=(geometry,color)=>inst(geometry,new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide}),capacity)
 const groups=[0,3,4,5].map(model=>{
  const lens=(end,s=0)=>model===0?s?streetBlinker(s):streetLamp(end):
   model===5?bikeLamp(end,s):commercialLamp(model,end,s)
  const suffix=model?' '+model:''
  return {
   front:register(emit(lens(-1),0xfff1dc),'traffic headlights'+suffix),
   tail:register(emit(lens(1),0xffffff),'traffic stop lamps'+suffix),
   amber:[-1,1].map(s=>register(emit(lens(0,s),0xffac16),'traffic blinkers '+s+suffix))
  }
 })
 const high=register(emit(new T.PlaneGeometry(.434,.031),0xff2213),'traffic high stop')
 const tags=plates(inst,fleet),banner=busSign(inst,capacity)
 if(banner)register(banner,'traffic destination')
 if(tags)all.push(tags.group)
 const q=new T.Object3D(),world=new T.Matrix4(),colour=new T.Color()
 const brake=new T.Color(2.4,.102,.042),dim=new T.Color(0xb01c13),night=new T.Color(0xf4251f)
 const lamps=new T.Color()
 function reset(lit){
  for(const b of all)b.count=0
  for(const {front} of groups)front.material.color.setRGB(.442+.558*lit,.5+.5*lit,.563+.4*lit)
  lamps.copy(dim).lerp(night,lit)
 }
 function add(car,m,d2,blink){
  // Two thresholds prevent level changes while stopped around 100 m.
  const near=car.detailed=d2<(car.detailed?115**2:99**2)
  const parts=(near?close:far)[car.model]
  parts[0].setColorAt(parts[0].count,colour.setHex(car.paint))
  for(const part of parts)part.setMatrixAt(part.count++,m)
  const type=Math.max(0,car.model-2)
  const {front,tail,amber}=groups[type]
  const offset=car.model===1?.046:0
  const lights=world.copy(m)
  lights.elements[13]+=offset
  front.setMatrixAt(front.count++,lights)
  tail.setColorAt(tail.count,car.brake?brake:lamps)
  tail.setMatrixAt(tail.count++,lights)
  if(car.signal&&blink){
   const turn=amber[car.signal>0?1:0]
   turn.setMatrixAt(turn.count++,lights)
  }
  if(type===1&&banner)banner.setMatrixAt(banner.count++,m)
  if(!near)return
  const {r,axles,track,dual}=gearByType[type],wheelbase=axles[1]-axles[0]
  const steer=car.curve?-car.route.turn*Math.atan(wheelbase/car.route.radius):-Math.atan2(car.lateral,Math.max(car.speed,4))*.56
  const bike=type===3
  const wheels=rolling[bike?2:type?1:0]
  q.scale.setScalar(type?r/.46:1)
  for(const s of bike?[1]:[-1,1])for(const z of axles){
   const copies=dual&&z>0?2:1
   for(let j=0;j<copies;j++){
    q.position.set(s*(track-j*dual),r,z)
    q.rotation.set(-s*car.spin,(s<0?Math.PI:0)+(z<0?steer:0),0,'YXZ')
    q.updateMatrix()
    wheels.setMatrixAt(wheels.count++,world.multiplyMatrices(m,q.matrix))
   }
  }
  if(car.brake&&!type){
   const [y,z]=highStop(car.model===1)
   q.matrix.makeTranslation(0,y,z+.002)
   high.setMatrixAt(high.count++,world.multiplyMatrices(m,q.matrix))
  }
  if(tags){
   const {group,uv}=tags
   q.scale.setScalar(bike?.51:1)
   for(let i=0;i<2;i++){
    const target=tagPositions[type][i]
    if(!target)continue
    q.position.set(0,offset+target[0],target[1])
    q.rotation.set(0,i?0:Math.PI,0)
    q.updateMatrix()
    uv.setXY(group.count,(car.id-1)%8,tags.rows-1-((car.id-1)>>3))
    group.setMatrixAt(group.count++,world.multiplyMatrices(m,q.matrix))
   }
  }
 }
 function finish(){
  if(tags)tags.uv.needsUpdate=true
  for(const b of all){
   b.visible=!!b.count
   if(!b.count)continue
   b.instanceMatrix.needsUpdate=true
   if(b.instanceColor)b.instanceColor.needsUpdate=true
  }
 }
 return {reset,add,finish}
}
