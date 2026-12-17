import * as T from 'three'
import {paintFinish} from './paint-finish.js'
import {warmMaterials} from './warm-materials.js'
import {laminate} from './screen-print.js'
import {rainSurface,surfaceUpdate,addWetSurface} from './wet-coat.js'

// Studio reflection light field. Long ceiling panels and dark flags produce
// highlights that trace the curvature of the door shoulders and wheel arches.
export function showroom(){
 const w=512,h=256,pixels=new Uint16Array(w*h*4)
 const half=T.DataUtils.toHalfFloat
 const ramp=T.MathUtils.smoothstep
 const band=(x,a,b,d)=>ramp(x,a-d,a)*(1-ramp(x,b,b+d))
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const az=(i/w-.5)*Math.PI*2,el=(j/h-.5)*Math.PI
  const y=Math.sin(el),x=Math.cos(az)*Math.cos(el),z=Math.sin(az)*Math.cos(el)
  // Intersect the reflection ray with the studio walls, ceiling and floor.
  // Rectangles then stay straight across a curved body panel.
  const side=Math.abs(x)+.00001,end=Math.abs(z)+.00001
  const t=y/side,u=z/side
  let panel
  if(y<0){
   // Soft bounce from the long white floor next to the plinth.
   const floorLight=band(t,-.492,-.277,.122)*band(u,-3.,2.65,.672)
   const kick=band(t,-.151,-.12,.05)*band(u,-1.248,1.191,.228)
   panel=.018+.267*ramp(-y,.05,.693)+.584*floorLight+.168*kick
  }else{
   const a=side/(y+.00001),b=end/(y+.00001),q=x/end,r=y/end
   const wall=band(u,-4.1,4.1,.472)*band(t,.008,1.25,.109)
   const farWall=band(q,-.818,.818,.113)*band(r,.001,.923,.158)
   const fill=.091+.09*ramp(y,.03,1)+wall*(.253+.42*ramp(t,.2,1.2))+.067*farWall*ramp(r,.04,.936)
   const ceiling=band(a,0,.861,.193)*band(b,0,1.713,.295)
   const edge=band(b,1.12,1.52,.132)*band(a,.12,1.82,.42)
   const horizon=band(t,.039,.091,.03)*band(u,-1.38,2.09,.414)
   const flag=band(u,.86,.957,.012)*band(t,-.19,.941,.069)
   const strip=band(Math.abs(q),.32,.469,.018)*band(r,.096,1.57,.349)
   const corner=band(t,.827,1.37,.095)*band(u,-1.16,1.126,.25)
   const sill=band(t,.028,.071,.034)*band(u,-3.2,2.34,.663)
   const softbox=band(t,.104,.232,.088)*band(u,-2.15,1.75,.622)
   const endLight=band(r,.413,1.409,.393)*band(q,-1.,1.,.263)
   panel=fill*.74+1.236*ceiling+.679*edge+corner*2.63+flag*2.11+horizon*.78+strip*1.84+sill*.512+softbox*1.88+.146*endLight
  }
  const k=(j*w+i)*4
  pixels[k]=half(panel*(.957+.064*z));pixels[k+1]=half(panel*.968);pixels[k+2]=half(panel*(1.026-.061*z));pixels[k+3]=half(1)
 }
 const tex=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType)
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
 return tex
}

// The skyline, lamps and traffic on layer 1 are also visible in the river.
// Layer 2 adds roads and nearby scenery to the paint probe only. Never feed
// a receiver into its own planar reflection or capture the car itself.
export function makePaintProbe(){
 const rain=surfaceUpdate()
 let target,camera,face=0,lastX=-9999,lastZ=0,lastHour=-100
 return (renderer,scene,p,vehicle,quality,env,force=false)=>{
  if(!vehicle.reflections)return
  const u=vehicle.reflections
  u.strength.value=quality===0?0:1
  if(!quality)return
  rain(u.rain,env)
  const cold=!target
  if(cold){
   target=new T.WebGLCubeRenderTarget(192,{
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
    type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace
   })
   camera=new T.CubeCamera(.3,5600,target)
   camera.coordinateSystem=renderer.coordinateSystem;camera.updateCoordinateSystem()
   for(const side of camera.children){side.layers.set(1);side.layers.enable(2)}
  }
  const fresh=force||Math.hypot(p.x-lastX,p.z-lastZ)>65||Math.abs(env.hour-lastHour)>.1
  lastX=p.x;lastZ=p.z;lastHour=env.hour
  camera.position.set(p.x,p.y+1.22,p.z)
  camera.updateMatrixWorld(true)
  const previous=renderer.getRenderTarget()
  try{
   // Generate the roughness levels once after the last refreshed face.
   const n=fresh?6:quality===2?2:1
   for(let i=0;i<n;i++){
    target.texture.generateMipmaps=i===n-1
    renderer.setRenderTarget(target,face)
    if(cold&&!i)warmMaterials(renderer,scene,camera.children[face],true)
    renderer.render(scene,camera.children[face])
    face=(face+1)%6
   }
  }finally{
   target.texture.generateMipmaps=true
   renderer.setRenderTarget(previous)
  }
  u.localMap.value=target.texture
  u.dark.value=env.night
 }
}

export function reflectiveCoat(body,m){
 const uniforms={rain:rainSurface(body.name),tint:{value:0},strength:{value:0},localMap:{value:null},dark:{value:0}}
 const materials=new Set([m.paint,m.glass])
 body.children[0].traverse(o=>{
  if(o.material?.name==='DR-86 livery'||o.material?.name==='glazing'||o.material?.name==='lens cover')materials.add(o.material)
 })
 for(const material of materials){
  const previous=material.onBeforeCompile,program=material.customProgramCacheKey()
  const glass=material===m.glass||material.name==='glazing'||material.name==='lens cover'
  const pane=material.name==='glazing'&&material.transparent,printed=!!material.userData.printed
  material.customProgramCacheKey=()=>program+(printed?'printed':pane?'tinted':glass?'glass':'lacquer')
  material.onBeforeCompile=(s,r)=>{
   previous.call(material,s,r)
   addWetSurface(s,uniforms.rain,glass)
   s.uniforms.pjMap=uniforms.localMap;s.uniforms.pjAmount=uniforms.strength;s.uniforms.pjNight=uniforms.dark
   // Feed the capture to the material's indirect specular lobes. The paint
   // binder scatters a wider image than the outer clearcoat. Keep the studio
   // and the low quality renderer on their filtered static environments.
   s.fragmentShader='uniform samplerCube pjMap;uniform float pjAmount,pjNight;\n'+
   s.fragmentShader.replace('#include <lights_fragment_maps>',`
    #include <lights_fragment_maps>
    vec3 pjShine=vec3(0.);
    float pjUp=0.;
    #ifdef RE_IndirectSpecular
    if(pjAmount>.001){
      vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);
      pjUp=ray.y;
      float power=pjAmount*(1.-smoothstep(.26,.82,material.roughness));
      float level=max(.0,log2(max(.74,96.*material.roughness*material.roughness)));
      float lightScale=(1.+pjNight*.24)*(.368+.703*smoothstep(-.1,.156,ray.y));
      vec3 exterior=textureLod(pjMap,ray,level*.76).rgb;
      // Neutralize only the strong blue cast of the daytime sky. Let the
      // warm sunset and the coloured lights keep their individual hues.
      vec3 weights=vec3(.28,.534,.186);
      float sky=smoothstep(.02,.49,exterior.b-exterior.r)*(1.-pjNight)*.838;
      vec3 base=mix(exterior,vec3(dot(exterior,weights)),sky);
      vec3 incoming=mix(base,base*base,.676)*lightScale;
      reflectedLight.directDiffuse*=1.-power*.186;
      radiance=mix(radiance,incoming*2.49,power*.761);
      pjShine=exterior;
      #ifdef USE_CLEARCOAT
        vec3 topRay=inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix);
        pjShine=textureLod(pjMap,topRay,max(.62,level*.4)).rgb;
        vec3 coat=mix(pjShine,vec3(dot(pjShine,weights)),sky);
        clearcoatRadiance=mix(clearcoatRadiance,mix(coat,coat*coat,.676)*lightScale*3.38,power*.761);
      #endif
    }
    #endif
   `).replace('#include <opaque_fragment>',`
    if(pjAmount>.001){
      float side=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
      float edge=${glass?'.14+.39*side':'(.012+.055*side)*(1.-smoothstep(.23,.83,roughness))'};
      float contribution=pjAmount*(edge+pjDrop.z*.297);
      outgoingLight=mix(outgoingLight,pjShine*(1.32+.58*pjNight),contribution);
      outgoingLight+=pjDrop.z*(vec3(.024,.036,.045)+pjShine*max(0.,pjUp)*.394);
    }
    #include <opaque_fragment>
   `)
   if(pane)laminate(s,printed,uniforms.tint)
   if(!glass)paintFinish(s)
  }
 }
 return uniforms
}
