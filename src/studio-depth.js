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
 uniform mat4 cameraToWorld,lightProjection;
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
  vec4 world=cameraToWorld*vec4(p,1.);
  if(p.z< -range.y+.01||abs(world.z)>3.28||abs(world.x)>3.05){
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
  vec3 lamp=(lightProjection*world).xyz*.5+.5;
  float blocked=0.;
  bool floorPixel=world.y<.004;
  for(int i=0;i<12;i++){
   float t=(float(i)+.5)/12.;
   vec2 at=lamp.xy+dir*t*(floorPixel?.047:.011);
   float gap=(lamp.z-textureLod(lightDepth,at,0.).x)*10.;
   blocked+=smoothstep(.012+t*.083,.026+t*.161,gap);
   dir=turn*dir;
  }
  float key=blocked*(floorPixel?.012:.0165);
  gl_FragColor=vec4(min(.65,shade*.095+key),0.,0.,1.);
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
  gl_FragColor=vec4(.006,.009,.022,strength*total/max(.001,weight));
 }
`

export function studioOcclusion(renderer,studio){
 const geometryDepth=new T.DepthTexture(1,1,T.UnsignedIntType)
 const depth=new T.WebGLRenderTarget(1,1,{depthTexture:geometryDepth})
 const shade=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthBuffer:false})
 const lightDepth=new T.DepthTexture(1024,1024,T.UnsignedIntType)
 const light=new T.WebGLRenderTarget(1024,1024,{depthTexture:lightDepth})
 const key=new T.OrthographicCamera(-3.65,3.65,3.65,-3.65,4,14)
 key.position.set(-2.8,9,-1.68);key.lookAt(0,.65,0);key.updateMatrixWorld()
 const lightProjection=new T.Matrix4().multiplyMatrices(key.projectionMatrix,key.matrixWorldInverse)
 const solid=new T.MeshDepthMaterial({colorWrite:false,side:T.DoubleSide})
 const floor=new T.Mesh(new T.PlaneGeometry(30,30),solid)
 floor.rotation.x=-Math.PI/2
 const uniforms={lightDepth:{value:lightDepth},cameraToWorld:{value:null},lightProjection:{value:lightProjection},
  geometryDepth:{value:geometryDepth},occlusion:{value:shade.texture},pixel:{value:new T.Vector2()},
  frustum:{value:new T.Vector4()},range:{value:new T.Vector2()},strength:{value:1}}
 const common={vertexShader,uniforms,depthWrite:false,depthTest:false}
 const obscurance=new T.ShaderMaterial({...common,fragmentShader:ambientShader})
 const soften=new T.ShaderMaterial({...common,transparent:true,fragmentShader:softenShader})
 const clip=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const surface=new T.Mesh(new T.PlaneGeometry(2,2),obscurance)
 surface.frustumCulled=false
 const hidden=[]
 return (model,camera,night,size)=>{
  const prev=renderer.getRenderTarget(),clear=renderer.autoClear,original=studio.overrideMaterial
  const scale=Math.min(1,1376/size.x,932/size.y)
  const w=Math.round(size.x*scale),h=Math.round(size.y*scale)
  depth.setSize(w,h);shade.setSize(w,h)
  const f=camera.projectionMatrix.elements
  uniforms.cameraToWorld.value=camera.matrixWorld
  uniforms.frustum.value.set(f[0],f[5],f[8],f[9])
  uniforms.pixel.value.set(1/w,1/h)
  uniforms.range.value.set(camera.near,camera.far)
  uniforms.strength.value=night?.68:.97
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
