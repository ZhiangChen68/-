import * as T from 'three'
import {makeVehicle} from '../src/vehicles.js'

// Rasterise the lower part of the actual rotating meshes. This catches
// errors in the GPU contact patch that CPU wheel measurements cannot see.
export function tyreContact(renderer){
 const w=384,h=88,g=renderer.getContext()
 const cam=new T.OrthographicCamera(-w*.0005,w*.0005,.068,-.02,.1,4)
 const scene=new T.Scene(),reflection=new T.Group(),wheel=new T.Group()
 const pixels=new Uint8Array(w*h*4)
 renderer.setSize(w,h)
 scene.background=new T.Color(0xffffff)
 scene.add(new T.HemisphereLight(0xffffff,0xffffff,1),reflection)
 reflection.add(wheel)
 let samples=0,worst=0
 for(const id of ['gt','drift','electric','model3','modely','porsche','ferrari']){
  const {body}=makeVehicle('car',id)
  const fail=message=>{throw Error(id+' '+message)}
  const joints=body.children.filter(j=>j.children[0]?.userData.rim)
  if(joints.length!==4)fail('wrong wheel count')
  for(const joint of joints){
   const hub=joint.children[0]
   const tyre=hub.getObjectByName('tyre tread'),wall=hub.getObjectByName('tyre wall')
   if(!wall.material.map.name.startsWith(hub.userData.rim.mark))fail('incorrect sidewall size')
   for(const part of [tyre,wall]){
    const {map,normalMap}=part.material
    const {position,normal,uv}=part.geometry.attributes
    if(map!==normalMap||!map.generateMipmaps||!map.isDataTexture)fail('missing rubber relief')
    if(uv.count!==position.count||!uv.array.every(Number.isFinite))fail('invalid UVs')
    const last=position.count*96/97
    const a=new T.Vector3(),b=new T.Vector3()
    for(const v of [position,normal])for(let k=last;k<v.count;k++){
     if(a.fromBufferAttribute(v,k).distanceTo(b.fromBufferAttribute(v,k-last))>1e-5)fail('open seam')
    }
   }
   wheel.clear();wheel.add(tyre,wall)
   wheel.position.y=joint.position.y
   cam.position.set(Math.sign(joint.position.x)*2,0,0)
   cam.lookAt(0,0,0)
   for(const angle of [0,.028,.453,2.75]){
    wheel.rotation.x=angle
    let standard
    for(const flip of [1,-1]){
     reflection.scale.y=flip
     cam.top=flip>0?.068:.02;cam.bottom=cam.top-.088;cam.updateProjectionMatrix()
     renderer.render(scene,cam)
     g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,pixels)
     const heights=[]
     for(let col=0;col<w;col++){
      let i=0
      while(i<h&&pixels[4*((flip>0?i:h-1-i)*w+col)]>136)i++
      const z=Math.abs(col-w/2+.5),mm=i-20
      heights.push(mm)
      if(z<36)worst=Math.max(worst,Math.abs(mm))
      if(mm<0||z<36&&mm>1||z>=112&&z<120&&(mm<8||mm>20)||
       z>166&&mm<27)fail('invalid tread height '+mm+' at '+[z,angle,flip])
      if(standard&&Math.abs(mm-standard[col])>1)fail('reflection mismatch')
     }
     standard=heights;samples++
    }
   }
  }
 }
 if(g.getError()!==0)throw Error('tyre WebGL error')
 return samples+' tyre footprints and reflections, maximum centre gap '+worst+' mm at 1 mm/px'
}
