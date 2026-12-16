import * as T from 'three'

// All custom materials use the same sun, fog and vehicle projection. Palette
// values are display RGB. Ordinary Three materials receive linear light.
export const atmosphere=`
 uniform float uTime,uNight,uDusk,uLit,uSunlight,uCloud,uHaze,uRain,uWet,uDensity;
 uniform vec3 uSun,uFog;
 float fogMix(float d){return 1.-exp(-d*d*uDensity*uDensity);}
`
export const headlights=`
 uniform vec4 uDriver,uBeam;
 // A dipped beam is broad, with a low, slightly offset cut-off. The second
 // pair of lobes reaches further ahead on high beam. Coordinates are metres.
 float beamAt(vec3 pos) {
  if(uBeam.z<.01)return 0.;
  vec2 dp=pos.xz-uDriver.xy;
  float f=dot(dp,uDriver.zw)-1.88;
  float h=uBeam.y;
  if(f<0.||f>105.)return 0.;
  float side=dot(dp,vec2(-uDriver.w,uDriver.z));
  float edge=pos.y-uBeam.x-uBeam.w*(f+1.88);
  float width=1.08+f*.265;
  float pair=abs(abs(side)-.73);
  float low=exp(-2.1*pair*pair/(width*width));
  float cut=.12+.24*smoothstep(-1.,2.,side)-f*.015;
  low*=(1.-smoothstep(cut,cut+.32+.023*f,edge))*(1.-smoothstep(17.,46.,f));
  float wide=1.58+.135*f;
  float high=exp(-1.25*pair*pair/(wide*wide))*(1.-smoothstep(42.,100.,f));
  high*=1.-smoothstep(1.+f*.026,1.4+f*.07,edge);
  float reach=1.-smoothstep(1.5+f*.13,2.6+f*.21,-edge);
  return uBeam.z*reach*smoothstep(.05,2.1,f)*(low*.77+h*high*.64)/(1.+f*.013);
 }
`
export const reflection=`
 uniform sampler2D uMirror;
 uniform mat4 uProject;
 uniform float uReflect,uPlane;
 vec3 reflectedColor(vec3 pos,vec2 distortion) {
  vec4 p=uProject*vec4(pos.x,uPlane,pos.z,1.);
  vec2 uv=p.xy/max(.01,p.w)*.5+.5+distortion;
  float edge=1.-smoothstep(.46,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
  vec3 c=texture2D(uMirror,uv).rgb;
  return mix(uFog,sqrt(max(c,vec3(0.))),edge*step(.01,p.w));
 }
`

// Layer 1 is a reflection-only view of the skyline, luminous details and
// nearby traffic. The receivers and dashboard never sample their own target.
export function mirrorPass(u){
 const camera=new T.PerspectiveCamera()
 camera.layers.set(1)
 const back=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false})
 const dir=new T.Vector3()
 u.uProject={value:new T.Matrix4()}
 u.uMirror={value:back.texture}
 u.uReflect={value:0}
 u.uPlane={value:0}
 return function reflect(renderer,scene,eye,p,q,env){
  u.uReflect.value=0
  const street=p.kind==='car'||p.y<125
  const river=Math.abs(eye.position.x)<350 && eye.position.y<180
  if(!(street&&env.wet>.014)&&!(river&&q>0&&env.night>.1))return
  if(q===0&&env.wet<=.014)return
  const height=[136,236,340][q]
  const width=Math.max(96,Math.round(height*Math.min(2.6,eye.aspect)))
  if(width!==back.width||height!==back.height)back.setSize(width,height)
  const level=env.wet>.014&&p.kind==='car'?(p.deck?p.y-.08:0):-2.5
  if(eye.position.y<=level+.08)return
  camera.position.copy(eye.position)
  camera.position.y=level*2-eye.position.y
  eye.getWorldDirection(dir);dir.y*=-1
  camera.up.set(0,1,0).applyQuaternion(eye.quaternion);camera.up.y*=-1
  camera.lookAt(dir.add(camera.position))
  camera.aspect=eye.aspect;camera.fov=eye.fov+2;camera.near=.27;camera.far=eye.far
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  u.uPlane.value=level
  u.uProject.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const target=renderer.getRenderTarget()
  renderer.setRenderTarget(back)
  try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(target)}
  u.uReflect.value=1
 }
}

// Camera-facing additive light halos, drawn as one batch and depth-tested.
export function halos(scene,count){
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const loc=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
 const tint=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
 geo.setAttribute('loc',loc);geo.setAttribute('tint',tint)
 geo.instanceCount=0
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec4 loc,tint;varying vec4 light;varying vec2 st;
   void main(){
    light=tint;st=uv*2.-1.;
    vec4 mv=modelViewMatrix*vec4(loc.xyz,1.);
    mv.xy+=position.xy*loc.w;mv.z+=min(.17,loc.w*.05);
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   varying vec4 light;varying vec2 st;
   void main(){
    float r=length(st);
    float f=pow(max(0.,1.-r),3.)*.57+exp(-r*r*62.)*.58;
    f+=exp(-abs(st.y)*60.)*max(0.,1.-abs(st.x))*.21;
    gl_FragColor=vec4(light.rgb,f*light.a);
   }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false;mesh.layers.enable(1);mesh.renderOrder=3
 scene.add(mesh)
 let n=0
 function add(x,y,z,size,col,alpha){
  if(n>=count||alpha<.005)return
  loc.setXYZW(n,x,y,z,size)
  tint.setXYZW(n,(col>>16)/255,((col>>8)&255)/255,(col&255)/255,alpha)
  n++
 }
 function flush(){
  geo.instanceCount=n;mesh.visible=n>0
  if(n)loc.needsUpdate=tint.needsUpdate=true
  n=0
 }
 return {add,flush}
}

const positions={
 gt:[.72,.572,2.39],drift:[.633,.742,2.2],trail:[.73,.861,2.4],electric:[.7,.605,2.29],
 model3:[.7,.588,2.26],modely:[.735,.51,2.26],porsche:[.72,.674,2.06],ferrari:[.713,.555,2.42]
}

export function carLights(scene,u){
 u.uBrake={value:0}
 u.uDriver={value:new T.Vector4()}
 u.uBeam={value:new T.Vector4()}
 const lights=[-1,1].map(()=>{
  const light=new T.SpotLight(0xe2efff,0,50,.36,.68,1.67)
  scene.add(light,light.target)
  return light
 })
 const flare=halos(scene,4)
 flare.flush()
 return function update(p,env,cam,first){
  const on=p.kind==='car'&&env.light!=='off',high=env.light==='high'
  const strength=.38+.62*Math.max(env.lit,env.cloud*.63)
  const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw)
  u.uDriver.value.set(p.x,p.z,fx,fz)
  u.uBrake.value=p.kind==='car'?(p.brake?.75:.44*env.lit):0
  u.uBeam.value.z=0
  for(const l of lights)l.intensity=0
  if(on){
   const sy=Math.sin(p.pitch)
   const [span,h,nose]=positions[p.car.id],y=p.y+h+sy*nose
   u.uBeam.value.set(p.y+h,high?1:0,strength,sy)
   const dx=cam.position.x-p.x,dz=cam.position.z-p.z
   const facing=Math.max(0,(fx*dx+fz*dz)/Math.max(.1,Math.hypot(dx,dz)))
   for(let i=0;i<2;i++){
    const sign=i*2-1,light=lights[i]
    const x=p.x+fx*nose-sign*fz*span,z=p.z+fz*nose+sign*fx*span
    light.position.set(x,y,z)
    light.target.position.set(x+fx*38-sign*fz*1.5,y+(high?.25:-1.6)+38*sy,z+fz*38+sign*fx*1.5)
    light.intensity=(high?145:76)*strength
    light.distance=high?93:45
    if(!first)flare.add(x,y,z,high?2.5:1.75,0xc8e8ff,facing*strength*1.2)
   }
  }
  flare.flush()
 }
}
