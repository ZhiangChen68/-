import * as T from 'three'

const V=T.Vector3
const lenses=new WeakMap()
const outsideRadius=.83,insideRadius=45

// Each housing supplies cross-sections from the inboard to the outboard tip.
// Return the lip into a rubber channel, with a polished edge around the glass.
export function mirrorPane(group,m,kit,s,rows,tilt=s<0?.055:.024,inside=false){
 const radius=inside?insideRadius:outsideRadius
 const glass=kit.std(0xbacbdb,.941,.058,{side:T.DoubleSide,envMapIntensity:1.06})
 glass.name=inside?'rearview glass':'door mirror glass'
 const returnSide=inside?rows.slice(1,-1):rows
 const contour=[...rows.map(r=>r[0]),...returnSide.map(r=>r.at(-1)).reverse()]
 contour.push(contour[0])
 const centre=rows[Math.floor(rows.length/2)]
 const mid=centre[0].map((x,i)=>(x+centre.at(-1)[i])/2)
 const [x,y,z]=mid,a=contour[0],b=rows.at(-1)[0]
 const incline=(b[2]-a[2])/(b[0]-a[0])
 function surface([u,v],t){
  const dx=(u-x)*t,dy=(v-y)*t
  return [x+dx,y+dy,z+incline*dx-tilt*dy-(dx*dx+dy*dy)/(2*radius)]
 }
 const border=contour.map(p=>{
  const inset=(t,d)=>{
   const q=surface(p,t)
   q[2]+=d
   return q
  }
  return [p,inset(.986,.009),inset(.949,.01),inset(.921,.008),inset(.911,.003),inset(.91,-.005),
   inset(.909,-.005),inset(.91,.0001),inset(.896,.0004)]
 })
 for(const [mat,i,j] of [[m.trim,0,4],[m.rubber,3,7],[m.metal,6,9]]){
  kit.loft(group,mat,border.map(r=>r.slice(i,j)),s<0)
 }
 kit.loft(group,glass,contour.map(p=>kit.steps(7,0,.9,t=>surface(p,t))),s>0)
}

export function prepareMirrors(body,reflections){
 const pair=[]
 body.traverse(mesh=>{
  const material=mesh.material
  const inside=material?.name==='rearview glass'
  if(!inside&&material?.name!=='door mirror glass')return
  const radius=inside?insideRadius:outsideRadius
  const {position,normal}=mesh.geometry.attributes
  const centre=new V().fromBufferAttribute(position,0)
  const axis=new V(),p=new V()
  // The body-fitting step changes the outer span. Recover a single tangent
  // plane from opposite rim points to keep straight lines smooth in the glass.
  const rim=[]
  for(let i=7;i<position.count-8;i+=8)rim.push(new V().fromBufferAttribute(position,i).sub(centre))
  for(let i=0;i<rim.length;i++)axis.add(p.crossVectors(rim[i],rim[(i+1)%rim.length]))
  if(axis.z<0)axis.negate()
  axis.normalize()
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i).sub(centre)
   p.addScaledVector(axis,-p.dot(axis)).multiplyScalar(1/radius).add(axis).normalize()
   normal.setXYZ(i,p.x,p.y,p.z)
  }
  normal.needsUpdate=true
  const view={value:null},projection={value:new T.Matrix4()},enabled={value:0}
  material.customProgramCacheKey=()=> 'convex glass'
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{
    pjMirror:view,pjLensMatrix:projection,pjLive:enabled,
    pjMap:reflections.localMap,pjAmount:reflections.strength
   })
   shader.fragmentShader=`
    uniform sampler2D pjMirror;
    uniform mat4 pjLensMatrix;
    uniform float pjLive,pjAmount;
    uniform samplerCube pjMap;
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec3 scenery=outgoingLight;
    if(pjAmount>.001){
      vec3 probe=textureCube(pjMap,ray).rgb;
      scenery=mix(scenery,probe,pjAmount*smoothstep(-.043,.012,ray.y));
    }
    if(pjLive>.001){
      vec4 loc=pjLensMatrix*vec4(ray,0.);
      vec2 uv=.5+.5*loc.xy/max(.01,loc.w);
      vec4 pixel=texture2D(pjMirror,uv);
      float edge=1.-smoothstep(.456,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
      scenery=mix(scenery,pixel.rgb/max(.01,pixel.a),pixel.a*edge*step(.01,loc.w)*pjLive);
    }
    outgoingLight=scenery*vec3(.797,.872,.925)+outgoingLight*.036;
    #include <opaque_fragment>
   `)
  }
  pair.push({mesh,centre,axis,view,projection,enabled,radius,inside})
 })
 lenses.set(body,pair)
 return pair
}

// At normal driving distances the existing paint probe covers both mirrors.
// At close range the eye reflected by a convex mirror sits behind the glass
// by 1 / (1 / eyeDistance + 2 / radius). Use it to include the flank of the
// car as well as lane markings and nearby traffic in each side's own view.
export function mirrorRender(renderer,ground){
 const camera=new T.PerspectiveCamera(36,1.54,.02,5500)
 const c=new V(),n=new V(),dir=new V(),ndc=new V(),size=new T.Vector2()
 const targets=[]
 const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4()
 const normalMatrix=new T.Matrix3()
 function capture(scene,eye,lens,side,quality,still){
  const {mesh,centre,axis,projection,view,enabled,radius}=lens
  mesh.updateWorldMatrix(true,false)
  c.copy(centre).applyMatrix4(mesh.matrixWorld)
  n.copy(axis).applyNormalMatrix(normalMatrix.getNormalMatrix(mesh.matrixWorld))
  dir.subVectors(c,eye.position)
  const range=dir.length()
  const facing=-dir.normalize().dot(n)
  if(facing<.105||range<.069||lens.inside&&range>2.75)return
  ndc.copy(c).project(eye)
  const span=.211*eye.projectionMatrix.elements[5]*(size.y*.5)/range
  const threshold=still?13:quality===2?47:72
  if(span<threshold||ndc.z>1||ndc.z< -1||Math.abs(ndc.x)>1+span/size.x||Math.abs(ndc.y)>1+span/size.y)return
  dir.reflect(n)
  const virtual=1/(1/range+2/radius)
  camera.position.copy(c).addScaledVector(dir,-virtual)
  camera.lookAt(c)
  // Fill more of the capture with useful pixels for the wide, shallow
  // interior glass. Leave guard bands for oblique views of either end.
  camera.aspect=lens.inside?2.67:1.54
  camera.fov=T.MathUtils.radToDeg(2*Math.atan((lens.inside?.067:.154)/virtual))
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
  // Sample by direction. Ignore translation to avoid a false shift when the
  // car is far from the world origin, or a door swings away from its mount.
  projection.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  // Oblique near plane keeps the back of the housing out of the reflection.
  plane.setFromNormalAndCoplanarPoint(n,c.addScaledVector(n,.003)).applyMatrix4(camera.matrixWorldInverse)
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  const a=camera.projectionMatrix.elements
  q.set(Math.sign(clip.x)/a[0],Math.sign(clip.y)/a[5],-1,(1+a[10])/a[14])
  clip.multiplyScalar(2/clip.dot(q))
  a[2]=clip.x;a[6]=clip.y;a[10]=clip.z+1;a[14]=clip.w
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  const res=lens.inside?(span>341?1024:span>149?512:256):span>180?512:span>82?256:128
  const h=lens.inside?res*.375:res*.625
  const target=targets[side]??=new T.WebGLRenderTarget(res,h,{colorSpace:T.SRGBColorSpace})
  target.setSize(res,h)
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  view.value=target.texture
  enabled.value=T.MathUtils.smoothstep(span,threshold,threshold*1.41)*T.MathUtils.smoothstep(facing,.105,.264)
 }
 return (scene,eye,body,quality,still=false)=>{
  const pair=lenses.get(body)
  if(!pair||!quality&&!still)return renderer.render(scene,eye)
  const previous=renderer.getRenderTarget(),floor=ground?.visible
  eye.updateWorldMatrix(true,false)
  renderer.getDrawingBufferSize(size)
  try{
   // The same models move between renderers. Never leave a render target
   // connected to a borrowed material or point it at its own active pass.
   if(ground)ground.visible=false
   for(const {mesh} of pair)mesh.parent.visible=false
   for(let i=0;i<pair.length;i++)capture(scene,eye,pair[i],i,quality,still)
   if(ground)ground.visible=floor
   for(const {mesh} of pair)mesh.parent.visible=true
   renderer.setRenderTarget(previous)
   renderer.render(scene,eye)
  }finally{
   if(ground)ground.visible=floor
   for(const lens of pair){
    lens.mesh.parent.visible=true
    lens.enabled.value=0
    lens.view.value=null
   }
   renderer.setRenderTarget(previous)
  }
 }
}

// Build the pods in finished body space. Their width and adjustment should
// not inherit the nonlinear narrowing of the coupe shoulders.
export function coupeMirrors(frame,m,kit,f8){
 const {steps,loft,rail,facet}=kit
 const skin=f8?m.paint:kit.std(0x171922,.33,.23,{side:T.DoubleSide})
 for(const s of [-1,1]){
  const start=frame.children.length
  const root=f8?[.858,.744,-.724]:[.813,.779,-.48]
  const lens=f8?[.982,.842,-.588]:[.91165,.907,-.357]
  const [x,y,z]=lens
  // A shallow pivot at the foot of the blade and a sealed aerodynamic stalk.
  const stem=steps(22,0,1,t=>{
   const w=.018+.025*(1-t)**4+.008*t**5
   const d=.029+.046*(1-t)**4+.015*t**5
   const a=root[0]+(x-root[0]-.026)*t-.012*Math.sin(Math.PI*t)
   const h=root[1]+(y-root[1]-.019)*t+.012*Math.sin(Math.PI*t)
   const b=root[2]+(z-root[2]-.071)*t
   return steps(26,0,2*Math.PI,r=>[s*(a+w*Math.cos(r)),h-.53*w*Math.cos(r),b+d*Math.sin(r)])
  })
  loft(frame,m.rubber,stem.slice(0,4),s>0)
  loft(frame,m.trim,stem.slice(3),s>0)
  rail(frame,m.metal,stem[5],.0016,28)
  if(f8)loft(frame,m.paint,stem.slice(6).map(row=>row.slice(10,24).map(([x,y,z])=>[x-s*.0008,y+.0012,z])))
  facet(frame,m.trim,stem[0])
  // Close both ends of the housing with the same compound curvature as
  // the face. The F8 has a painted hood, the GT3 has a satin undercut.
  const spread=f8?.109:.103
  const rake=(s<0?f8?.294:.321:.471)*spread
  const rows=steps(50,0,Math.PI,a=>{
   const t=-Math.cos(a),b=Math.max(0,Math.sin(a)),r=b**.739,h=b**.816
   const line=y+(f8?-.014:-.011)*t+.004*b
   const point=(v,d)=>[s*(x+spread*t),line+v*h,z+rake*t+d*r]
   return [point(-.051,.001),point(-.06,-.012),point(-.062,-.057),point(-.056,-.102),
    point(-.042,-.136),point(-.023,-.153),point(-.011,-.157),point(-.007,-.158),
    point(.012,-.151),point(.032,-.133),point(.049,-.107),point(.06,-.063),
    point(.061,-.027),point(.056,-.007),point(.053,.001)]
  })
  loft(frame,m.trim,rows.map(row=>row.slice(0,8)),s<0)
  loft(frame,skin,rows.map(row=>row.slice(7)),s<0)
  rail(frame,m.rubber,rows.map(r=>r[7]),.0019,54)
  mirrorPane(frame,m,kit,s,rows,s<0?.039:.015)
  kit.collectDoor(frame,start,s,'door mirror')
 }
}

// A central mirror has a much flatter face. Aim its normal at the bisector
// of the driver's sight line and the middle of the rear window.
export function interiorMirror(parent,m,kit,position,seat,sight){
 const mount=new T.Group()
 mount.name='rearview mirror'
 mount.position.copy(position)
 const towardEye=new V(seat.x,seat.y+.717*seat.scale+seat.eye,seat.z+.022*seat.scale).sub(position).normalize()
 const axis=towardEye.add(new V(0,sight,1)).normalize()
 mount.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(axis,new V(),new V(0,1,0)))
 parent.add(mount)
 // Follow a closed perimeter all the way around the mirror. Shrinking
 // the depth to zero at the two end caps leaves a split in each bevel.
 const sections=kit.steps(64,0,Math.PI,a=>{
  const k=-Math.cos(a),r=Math.pow(Math.max(0,1-Math.abs(k)**7),.41)
  return [[(.1205-.0015*r)*k,-.032*r,0],[(.1205+.0015*r)*k,.032*r,0]]
 })
 const rim=[...sections.map(r=>r[0]),...sections.slice(1,-1).map(r=>r[1]).reverse()]
 rim.push(rim[0])
 const cover=rim.map(([x,y])=>{
  const p=(sx,sy,d)=>[sx*x,sy*y,d-x*x/(2*insideRadius)]
  return [p(.974,.927,.0005),p(1,1,.0016),p(1.018,1.059,-.0019),
   p(1.017,1.072,-.008),p(.973,.923,-.021),p(.753,.641,-.029),
   p(.462,.347,-.033),p(.158,.151,-.0348),p(0,0,-.035)]
 })
 kit.loft(mount,m.trim,cover)
 mirrorPane(mount,m,kit,1,sections,0,true)
 kit.bake(mount)
}
