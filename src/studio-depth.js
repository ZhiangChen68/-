import * as T from 'three'

// Measure the missing ambient light in the small spaces between solid parts.
// Glass, lamp bloom and the existing ground shadow stay out of the depth pass.
const vertexShader=`
 varying vec2 vUv;
 void main(){
  vUv=uv;
  gl_Position=vec4(position.xy,0.,1.);
 }
`
const ambientShader=`
 varying vec2 vUv;
 uniform sampler2D geometryDepth;
 uniform vec2 pixel,range;
 uniform vec4 frustum;
 uniform mat4 cameraToLocal,lightProjection;
 uniform vec4 shadow;
 uniform vec3 toLight;
 uniform sampler2D lightDepth;
 vec3 point(vec2 uv){
  float depth=textureLod(geometryDepth,uv,0.).x;
  float z=(range.y*range.x)/(range.y-depth*(range.y-range.x));
  return vec3((uv*2.-1.+frustum.zw)*z/frustum.xy,-z);
 }
 vec3 slope(vec3 p,vec2 delta){
  vec3 a=point(vUv+delta)-p,b=p-point(vUv-delta);
  return abs(a.z)<abs(b.z)?a:b;
 }
 void main(){
  vec3 p=point(vUv);
  vec4 local=cameraToLocal*vec4(p,1.);
  bool floorPixel=local.y<.008;
  float radiusSq=dot(local.xz,local.xz);
  if(p.z< -range.y+.01||radiusSq>shadow.w){
   gl_FragColor=vec4(0.);return;
  }
  vec3 dx=slope(p,vec2(pixel.x,0.)),dy=slope(p,vec2(0.,pixel.y));
  vec3 normal=normalize(cross(dx,dy));
  float angle=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  vec2 dir=vec2(cos(angle),sin(angle));
  mat2 turn=mat2(-.737369,.67549,-.67549,-.737369);
  float radius=clamp(.119*frustum.y/(-p.z*pixel.y),6.,94.);
  float shade=0.;
  for(int i=0;i<18;i++){
   float t=(float(i)+.5)/18.;
   vec2 move=floor(dir*(1.21+radius*t*t)+.5);
   vec3 v=point(vUv+pixel*move)-p;
   float d=max(dot(v,v),.00000012);
   float horizon=max(0.,dot(v,normal)*inversesqrt(d)-.09);
   shade+=horizon*(1.-smoothstep(.011,.089,d))*inversesqrt(1.+63.*d);
   dir=turn*dir;
  }
  vec3 lamp=(lightProjection*local).xyz*.5+.5;
  float blocked=0.;
  float penumbra=floorPixel?shadow.z:.009;
  for(int i=0;i<12;i++){
   float t=(float(i)+.5)/12.;
   vec2 at=lamp.xy+dir*t*penumbra;
   float gap=(lamp.z-textureLod(lightDepth,at,0.).x)*19.;
   blocked+=smoothstep(.012+t*.083,.026+t*.161,gap);
   dir=turn*dir;
  }
  float edge=1.-smoothstep(.74*shadow.w,shadow.w,radiusSq);
  // Back-facing panels already receive no direct light. In particular
  // the cabin cannot project through the unlit side of a door.
  float facing=smoothstep(.012,.337,dot(normal,toLight));
  float key=blocked*(floorPixel?shadow.x:shadow.y*facing);
  gl_FragColor=vec4(min(.67,shade*.095+key)*edge,0.,0.,1.);
 }
`

const softenShader=`
 varying vec2 vUv;
 uniform sampler2D occlusion,geometryDepth;
 uniform vec2 pixel,range;
 uniform float strength;
 void main(){
  float center=textureLod(geometryDepth,vUv,0.).x;
  if(center>=1.||textureLod(occlusion,vUv,0.).r<=.002)discard;
  float z=(range.y*range.x)/(range.y-center*(range.y-range.x));
  float distanceScale=z*z/range.x;
  float total=0.,weight=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 at=vUv+vec2(float(i),float(j))*pixel*1.093;
   float diff=abs(textureLod(geometryDepth,at,0.).x-center)*distanceScale;
   float k=(1.-smoothstep(.006,.079,diff))*(1.-float(i*i+j*j)*.173);
   total+=textureLod(occlusion,at,0.).r*k;weight+=k;
  }
  #ifdef OUTDOOR
   // Respect nearby walls, passing traffic and the walking character.
   // A small depth bias covers the shallow gap above the road mesh.
   gl_FragDepth=max(0.,center-.035/max(.01,distanceScale));
  #endif
  gl_FragColor=vec4(.006,.009,.022,strength*total/max(.001,weight));
 }
`

export function studioOcclusion(renderer,studio,outdoor=false){
 const geometryDepth=new T.DepthTexture(1,1,T.UnsignedIntType)
 const depth=new T.WebGLRenderTarget(1,1,{depthTexture:geometryDepth})
 const shade=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthBuffer:false})
 const lightDepth=new T.DepthTexture(1024,1024,T.UnsignedIntType)
 const light=new T.WebGLRenderTarget(1024,1024,{depthTexture:lightDepth})
 const key=new T.OrthographicCamera(-3.65,3.65,3.65,-3.65,.5,19.5)
 const lightProjection=new T.Matrix4(),cameraToLocal=new T.Matrix4()
 const road=new T.Matrix4(),inv=new T.Matrix4(),toLight=new T.Vector3()
 const offset=new T.Vector3(),center=new T.Vector3(0,.65,0)
 const shadow=new T.Vector4(.012,.0165,.047,17)
 const solid=new T.MeshDepthMaterial({colorWrite:false,side:T.DoubleSide})
 const floor=new T.Mesh(new T.PlaneGeometry(30,30),solid)
 floor.rotation.x=-Math.PI/2
 const uniforms={lightDepth:{value:lightDepth},cameraToLocal:{value:cameraToLocal},lightProjection:{value:lightProjection},shadow:{value:shadow},toLight:{value:toLight},
  geometryDepth:{value:geometryDepth},occlusion:{value:shade.texture},pixel:{value:new T.Vector2()},
  frustum:{value:new T.Vector4()},range:{value:new T.Vector2()},strength:{value:1}}
 const common={vertexShader,uniforms,depthWrite:false,depthTest:false}
 const obscurance=new T.ShaderMaterial({...common,fragmentShader:ambientShader})
 const soften=new T.ShaderMaterial({...common,defines:outdoor?{OUTDOOR:1}:{},depthTest:outdoor,transparent:true,fragmentShader:softenShader})
 const clip=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const surface=new T.Mesh(new T.PlaneGeometry(2,2),obscurance)
 surface.frustumCulled=false
 const hidden=[]
 return (model,camera,night,size,env,limit=1376)=>{
  const prev=renderer.getRenderTarget(),clear=renderer.autoClear,original=studio.overrideMaterial
  const scale=Math.min(1,limit/size.x,limit*.717/size.y)
  const w=Math.max(1,Math.round(size.x*scale)),h=Math.max(1,Math.round(size.y*scale))
  depth.setSize(w,h);shade.setSize(w,h)
  const f=camera.projectionMatrix.elements
  if(outdoor){
   // Reconstruct positions in a chassis-aligned space without body roll.
   // Keep the light centred on the car even kilometres from the origin.
   road.copy(model.matrixWorld)
   inv.copy(road).invert()
   cameraToLocal.multiplyMatrices(inv,camera.matrixWorld)
   floor.position.copy(model.position)
   floor.quaternion.copy(model.quaternion);floor.rotateX(-Math.PI/2)
   floor.updateMatrixWorld()
   center.copy(model.position);center.y+=.65
   const daylight=env.carSheltered?0:env.sunStrength*T.MathUtils.smoothstep(env.sunY,-.02,.24)
   offset.set(env.sunX,Math.max(.224,env.sunY),env.sunZ).normalize().multiplyScalar(9.5)
   key.position.copy(center).add(offset)
   shadow.set(.002+.034*daylight,.008+.022*daylight,.012+.013*(1-daylight),48)
  }else{
   cameraToLocal.copy(camera.matrixWorld)
   key.position.set(-2.8,9,-1.68)
  }
  key.lookAt(center);key.updateMatrixWorld()
  toLight.subVectors(key.position,center).transformDirection(camera.matrixWorldInverse)
  lightProjection.multiplyMatrices(key.projectionMatrix,key.matrixWorldInverse)
  if(outdoor)lightProjection.multiply(road)
  uniforms.frustum.value.set(f[0],f[5],f[8],f[9])
  uniforms.pixel.value.set(1/w,1/h)
  uniforms.range.value.set(camera.near,camera.far)
  uniforms.strength.value=outdoor?.94-env.night*.31:night?.68:.97
  try{
   model.traverseVisible(obj=>{
    if(!obj.isMesh&&!obj.isSprite)return
    if(obj.isSprite||obj.material.transparent||!obj.material.depthWrite){
     hidden.push(obj);obj.visible=false
    }
   })
   studio.overrideMaterial=solid
   renderer.setRenderTarget(light)
   renderer.render(studio,key)
   studio.add(floor)
   renderer.setRenderTarget(depth)
   renderer.render(studio,camera)
   surface.material=obscurance
   renderer.setRenderTarget(shade)
   renderer.render(surface,clip)
   renderer.setRenderTarget(prev)
   surface.material=soften
   renderer.autoClear=false
   renderer.render(surface,clip)
  }finally{
   studio.remove(floor)
   for(const obj of hidden)obj.visible=true
   hidden.length=0
   studio.overrideMaterial=original;renderer.autoClear=clear
   renderer.setRenderTarget(prev)
  }
 }
}

// Reuse the driver's already posed meshes in an isolated depth pass. Their
// scene parent, world matrices and main material assignments remain intact.
export function roadOcclusion(renderer){
 const depthScene=new T.Scene(),size=new T.Vector2()
 depthScene.matrixWorldAutoUpdate=false
 let pass
 return (model,camera,env,quality,scale,photo)=>{
  if(!photo&&(!quality||scale<.79||model.position.distanceToSquared(camera.position)>400))return
  pass??=studioOcclusion(renderer,depthScene,true)
  const limit=photo?1680:quality===2?1220:836
  depthScene.children.push(model)
  try{
   pass(model,camera,false,renderer.getDrawingBufferSize(size),env,limit)
  }finally{depthScene.children.length=0}
 }
}
