import * as T from 'three'
import {streetCar,streetWheel,streetAxles,streetLamp,streetBlinker,tyreRadius,highStop} from './street-car.js'

// A single atlas supplies both plates. Use stable, fictitious numbers so
// that even after changing lanes and distance tiers a car keeps its tag.
function plates(inst,capacity){
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas')
 const rows=Math.ceil(capacity/8)
 canvas.width=1536;canvas.height=rows*56
 const c=canvas.getContext('2d')
 for(let i=0;i<capacity;i++){
  const x=i%8*192,y=(i>>3)*56
  c.fillStyle='#19419b';c.fillRect(x,y,192,56)
  c.strokeStyle='#edf6ff';c.lineWidth=1.9;c.strokeRect(x+4,y+4,184,48)
  const mark='沪'+('ACDEFH'[i%6])+'·'+(21937+i*3179).toString().slice(-5)
  c.fillStyle='#f5fbff';c.font='bold 38px "Microsoft YaHei",sans-serif'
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

export function passengerFleet(inst,capacity){
 const paint=new T.MeshStandardMaterial({roughness:.245,metalness:.32,side:T.DoubleSide})
 const trim=new T.MeshStandardMaterial({vertexColors:true,roughness:.478,metalness:.253,side:T.DoubleSide})
 const glass=new T.MeshStandardMaterial({color:0x193245,roughness:.153,metalness:.297,side:T.DoubleSide,
  transparent:true,depthWrite:false,opacity:.703,forceSinglePass:true,envMapIntensity:1.26})
 const all=[]
 const register=(mesh,name)=>{mesh.name=name;all.push(mesh);return mesh}
 const shape=near=>[0,1,2].map(model=>streetCar(model,near).map((g,j)=>
  register(inst(g,[paint,trim,glass][j],capacity),'traffic '+(near?'near ':'far ')+model+' '+['paint','trim','glazing'][j])))
 const close=shape(true),far=shape(false)
 const wheels=register(inst(streetWheel(),trim,capacity*4),'traffic wheels')
 const emit=(geometry,color)=>inst(geometry,new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide}),capacity)
 const front=register(emit(streetLamp(-1),0xfff1dc),'traffic headlights')
 const tail=register(emit(streetLamp(1),0xffffff),'traffic stop lamps')
 const amber=[-1,1].map(s=>register(emit(streetBlinker(s),0xffac16),'traffic blinkers '+s))
 const high=register(emit(new T.PlaneGeometry(.434,.031),0xff2213),'traffic high stop')
 const tags=plates(inst,capacity)
 if(tags)all.push(tags.group)
 const q=new T.Object3D(),world=new T.Matrix4(),colour=new T.Color()
 const brake=new T.Color(2.4,.102,.042),dim=new T.Color(0xb01c13),night=new T.Color(0xf4251f)
 const lamps=new T.Color()
 function reset(lit){
  for(const b of all)b.count=0
  front.material.color.setRGB(.442+.558*lit,.5+.5*lit,.563+.4*lit)
  lamps.copy(dim).lerp(night,lit)
 }
 function add(car,m,d2,blink){
  // Two thresholds prevent level changes while stopped around 100 m.
  const near=car.detailed=d2<(car.detailed?115**2:99**2)
  const parts=(near?close:far)[car.model]
  parts[0].setColorAt(parts[0].count,colour.setHex(car.paint))
  for(const part of parts)part.setMatrixAt(part.count++,m)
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
  if(!near)return
  const steer=car.curve?-car.route.turn*Math.atan(2.67/car.route.radius):-Math.atan2(car.lateral,Math.max(car.speed,4))*.56
  for(const s of [-1,1])for(const z of streetAxles){
   q.position.set(s*.814,tyreRadius,z)
   q.rotation.set(-s*car.spin,(s<0?Math.PI:0)+(z<0?steer:0),0,'YXZ')
   q.updateMatrix()
   wheels.setMatrixAt(wheels.count++,world.multiplyMatrices(m,q.matrix))
  }
  if(car.brake){
   const [y,z]=highStop(car.model===1)
   q.matrix.makeTranslation(0,y,z+.002)
   high.setMatrixAt(high.count++,world.multiplyMatrices(m,q.matrix))
  }
  if(tags){
   const {group,uv}=tags
   for(const face of [-1,1]){
    q.position.set(0,offset+(face<0?.472:.535),face<0?-2.263:2.233)
    q.rotation.set(0,face<0?Math.PI:0,0)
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
