import * as T from 'three'
import {rainSurface,surfaceUpdate,addWetSurface} from './wet-coat.js'

// Studio reflection light field. Long ceiling panels and dark flags produce
// highlights that trace the curvature of the door shoulders and wheel arches.
export function showroom(){
 const w=512,h=256,pixels=new Uint16Array(w*h*4)
 const half=T.DataUtils.toHalfFloat
 const band=(x,a,b,d)=>T.MathUtils.smoothstep(x,a-d,a)* (1-T.MathUtils.smoothstep(x,b,b+d))
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const a=(i/w-.5)*Math.PI*2,b=(j/h-.5)*Math.PI
  const y=Math.sin(b),x=Math.cos(a)*Math.cos(b),z=Math.sin(a)*Math.cos(b)
  const lateral=Math.abs(x),long=Math.abs(z)
  const sky=.16+.22*Math.max(0,y)
  const wall=band(y,.03,.42,.045)*(.2+.78*lateral)
  const horizon=band(y,.024,.066,.006)*(1.8+.9*Math.sin(5*a))
  const light=band(y,.48,.653,.032)*band(lateral,.38,1,.041)*4.3+
   band(y,.778,.936,.037)*band(long,.09,.421,.036)*3.7+
   band(y,.081,.54,.011)*band(long,.692,.728,.026)*3.2
  const ground=.043+.421*y*y
  const panel=y<0?ground:sky+wall+light+horizon
  const k=(j*w+i)*4
  pixels[k]=half(panel*(.91+.1*z));pixels[k+1]=half(panel*.963);pixels[k+2]=half(panel*(1.083-.097*z));pixels[k+3]=half(1)
 }
 const tex=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType)
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
 return tex
}

// One capture for all finishes, sampled directly without re-generating a
// filtered environment every frame. Layer 1 excludes the car and wet road.
export function makePaintProbe(){
 const rain=surfaceUpdate()
 let target,camera,face=0,lastX=-9999,lastZ=0,lastHour=-100
 return (renderer,scene,p,vehicle,quality,env,force=false)=>{
  if(!vehicle.reflections)return
  const u=vehicle.reflections
  u.strength.value=quality===0?0:1
  if(!quality)return
  rain(u.rain,env)
  if(!target){
   target=new T.WebGLCubeRenderTarget(192,{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace})
   camera=new T.CubeCamera(.3,5600,target)
   camera.coordinateSystem=renderer.coordinateSystem;camera.updateCoordinateSystem()
   for(const side of camera.children)side.layers.set(1)
  }
  const fresh=force||Math.hypot(p.x-lastX,p.z-lastZ)>65||Math.abs(env.hour-lastHour)>.1
  lastX=p.x;lastZ=p.z;lastHour=env.hour
  camera.position.set(p.x,p.y+1.22,p.z)
  camera.updateMatrixWorld(true)
  const previous=renderer.getRenderTarget()
  try{
   const n=fresh?6:quality===2?2:1
   for(let i=0;i<n;i++){
    renderer.setRenderTarget(target,face)
    renderer.render(scene,camera.children[face])
    face=(face+1)%6
   }
  }finally{renderer.setRenderTarget(previous)}
  u.localMap.value=target.texture
  u.dark.value=env.night
 }
}

export function reflectiveCoat(body,m){
 const uniforms={rain:rainSurface(body.name),strength:{value:0},localMap:{value:null},dark:{value:0}}
 const materials=new Set([m.paint,m.glass])
 body.children[0].traverse(o=>{
  if(o.material?.name==='DR-86 livery'||o.material?.name==='glazing'||o.material?.name==='lens cover')materials.add(o.material)
 })
 for(const material of materials){
  const previous=material.onBeforeCompile,program=material.customProgramCacheKey()
  const glass=material===m.glass||material.name==='glazing'||material.name==='lens cover'
  material.customProgramCacheKey=()=>program+(glass?'glass':'lacquer')
  material.onBeforeCompile=(s,r)=>{
   previous.call(material,s,r)
   addWetSurface(s,uniforms.rain,glass)
   s.uniforms.pjMap=uniforms.localMap;s.uniforms.pjAmount=uniforms.strength;s.uniforms.pjNight=uniforms.dark
   s.fragmentShader='uniform samplerCube pjMap;uniform float pjAmount,pjNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(pjAmount>.001){
      vec3 toEye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-toEye,normal),viewMatrix);
      float side=pow(1.-clamp(dot(toEye,normal),0.,1.),3.);
      float reflectivity=${glass?'.205+.47*side':'(.042+.22*side)*(1.-smoothstep(.23,.83,roughness))'};
      reflectivity+=pjDrop.z*.297;
      vec3 exterior=textureCube(pjMap,ray).rgb;
      float contribution=pjAmount*reflectivity*smoothstep(-.11,.069,ray.y);
      outgoingLight=mix(outgoingLight,exterior*(1.18+.58*pjNight),contribution);
      outgoingLight+=exterior*contribution*.14;
      outgoingLight+=pjDrop.z*(vec3(.024,.036,.045)+exterior*max(0.,ray.y)*.394);
    }
    #include <opaque_fragment>
   `)
  }
 }
 return uniforms
}
