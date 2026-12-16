import * as T from 'three'
import {covered} from './rain.js'

// Coordinates share the dashboard's projection. A drop lives on the glass,
// independent of camera yaw. The arm hinge also defines the actual swept area.
const W=1672,H=941,capacity=3200
const base=543,startAngle=.035,endAngle=1.945,inner=70,outer=533
function blade(){
 const g=new T.Group()
 function edge(points,color,z){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  const mesh=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color}))
  mesh.position.z=z;g.add(mesh)
 }
 // Rubber lip with a slightly arched spring rail, runner and metal latch.
 edge([[inner,-1],[inner,5],[198,8],[391,8],[outer-8,6],[outer,2],[outer,-2],[393,1],[199,1]],0x070b11,1)
 edge([[inner+5,5],[212,8],[384,8],[outer-6,5],[outer-9,4],[381,6],[211,6],[inner+3,4]],0x516178,2)
 edge([[76,-1],[150,3],[271,3],[331,1],[466,1],[527,-1],[517,-4],[346,-4],[298,-7],[154,-3]],0x141a23,3)
 edge([[0,-13],[81,-18],[220,-21],[309,-12],[309,-5],[196,-11],[75,-6],[1,6]],0x090e15,4)
 edge([[14,-2],[183,-12],[310,-7],[315,-4],[189,-9],[40,3]],0x414d60,5)
 edge([[273,-4],[286,7],[334,7],[343,1],[341,-8],[317,-13],[282,-13]],0x080c14,6)
 edge([[286,5],[335,5],[340,2],[288,2]],0x657386,7)
 edge([[291,-9],[315,-10],[331,-9],[332,-2],[291,-2]],0x242d38,8)
 return g
}
function beads(){
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const sizes=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 sizes.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('drop',sizes)
 geo.instanceCount=0
 const u={road:{value:null},pixel:{value:new T.Vector2()},stretch:{value:1},night:{value:0}}
 const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,uniforms:u,
  vertexShader:`
   attribute vec4 drop;uniform float stretch;varying vec2 st;varying float r;
   void main(){
    vec2 coord=drop.xy+position.xy*drop.z*vec2(stretch,-drop.w);
    gl_Position=vec4(coord.x/836.-1.,1.-coord.y/470.5,0.,1.);
    st=position.xy;r=drop.z;
   }`,
  fragmentShader:`
   uniform sampler2D road;uniform vec2 pixel;uniform float night;
   varying vec2 st;varying float r;
   void main(){
    vec2 q=st;q.x*=1.+.13*st.y;
    float dist=length(q);
    if(dist>1.)discard;
    vec2 center=gl_FragCoord.xy*pixel;
    vec2 normal=q*(1.+.72*dist);
    vec2 refraction=pixel*normal*(3.+2.8*r);
    vec3 c=texture2D(road,center-refraction+vec2(.0,.024)).rgb;
    vec3 glint=texture2D(road,center-refraction*.5+vec2(.0,.077)).rgb;
    c=c*.76+glint*.26;
    c*=1.-.61*smoothstep(.52,.97,dist);
    vec2 shine=(q-vec2(-.22,-.49))*vec2(1.,1.4);
    float rim=max(0.,st.y)*smoothstep(.54,.93,dist);
    float spec=exp(-dot(shine,shine)*15.)*.95;
    c+=vec3(.81,.908,1.)*(spec+rim*.88+.09)*(1.-.29*night);
    gl_FragColor=vec4(c,(1.-smoothstep(.83,1.,dist))*(.56+.36*smoothstep(.8,4.,r)));
   }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false
 return {mesh,sizes,geo,u}
}

export function makeWindscreen(){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(0,W,0,-H,.1,200)
 camera.position.z=100
 const glass=beads()
 const blades=[blade(),blade()]
 scene.add(glass.mesh,...blades)
 // Transparent glass is drawn after the opaque arms. Keep the blade clear by
 // excluding its contact width when testing the swept angular sector.
 const size=new T.Vector2()
 const water=[]
 let phase=0,age=0,amount=0,texture=null,last=-1,raining=false
 function spawn(){
  const r=.78+Math.pow(Math.random(),3.3)*4.55
  const x=8+Math.random()*(W-16)
  const y=Math.random()*530
  water.push({x,y,r,v:r>3.45?Math.random()*35:0,life:1.5+Math.random()*4})
 }
 function update(p,env,dt,q){
  const left=p.car.tesla?382:444
  const right=p.car.tesla?969:998
  const rain=covered(p)?0:env.rain
  const speed=Math.abs(p.speed)
  const wiping=env.wiper!=='off'
  const slow=env.wiper==='slow'
  // Keep sweeping to the park position when the motor is switched off.
  const before=phase
  if(age>0)age=Math.max(0,age-dt)
  if(phase>0||(wiping&&age<=0)){
   phase+=dt/(slow?1.48:.86)
   if(phase>=1){
    phase=0;age=slow?.62:.069
   }
  }
  const a=t=>startAngle+(endAngle-startAngle)*(.5-.5*Math.cos(2*Math.PI*t))
  const angle=a(phase),prev=a(before)
  env.sweep=Math.abs(Math.sin(phase*2*Math.PI))
  const low=Math.min(prev,angle)-.024,high=before<.5&&phase>=.5?endAngle+.024:Math.max(prev,angle)+.024
  for(const [i,arm] of blades.entries()){
   arm.visible=phase>0
   arm.position.set(i?right:left,-base,i*10);arm.rotation.z=angle
  }
  if(rain>.01){
   // Re-entering a rainy cockpit should reveal a wet windshield immediately.
   const strength=[.67,1,1.28][q]*rain
   if(!raining)amount+=430*strength
   amount+=dt*(720+speed*8)*strength
   while(amount>=1&&water.length<capacity){spawn();amount--}
   amount%=1
  }
  raining=rain>.01
  let n=0
  for(const drop of water){
   drop.life-=dt*(raining?1:5.5)
   if(drop.life<=0)continue
   drop.y+=dt*(drop.v-speed*.14*drop.r)
   drop.x-=dt*.6*drop.v
   if(drop.y>536||drop.y<0||drop.x<0)continue
   if(before>0||phase>0){
    const dy=base-drop.y
    const wiped=hinge=>{
     const dx=drop.x-hinge
     const d=dx*dx+dy*dy
     if(d<(inner-6)**2||d>(outer+6)**2)return false
     const angle=Math.atan2(dy,dx)
     return angle>=low&&angle<=high
    }
    if(wiped(left)||wiped(right))continue
   }
   const radius=drop.r*Math.min(1,drop.life*3)
   glass.sizes.setXYZW(n,drop.x,drop.y,radius,1+drop.v*.021+speed*.002)
   water[n++]=drop
  }
  water.length=glass.geo.instanceCount=n
  glass.mesh.visible=n>0
  if(n)glass.sizes.needsUpdate=true
 }
 return function draw(renderer,p,env,q){
  const dt=Math.max(0,Math.min(.12,env.time-last))
  last=env.time
  env.sweep=0
  if(env.rain<.001&&!water.length&&!phase&&env.wiper==='off')return
  update(p,env,dt,q)
  if(glass.mesh.visible){
   renderer.getDrawingBufferSize(size)
   if(!texture||texture.image.width!==size.x||texture.image.height!==size.y){
    texture?.dispose()
    texture=new T.FramebufferTexture(size.x,size.y)
    texture.magFilter=texture.minFilter=T.LinearFilter
    glass.u.road.value=texture
    glass.u.pixel.value.set(1/size.x,1/size.y)
    glass.u.stretch.value=W*size.y/(H*size.x)
   }
   glass.u.night.value=env.night
   renderer.copyFramebufferToTexture(texture)
  }
  const clear=renderer.autoClear
  try{
   renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera)
  }finally{renderer.autoClear=clear}
 }
}
