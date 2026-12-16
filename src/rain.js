import {inTunnel,nearbyDecks} from './region.js'
import * as T from 'three'
import {headlights} from './lighting.js'
import {H,overBridge} from './roads.js'

export const covered=p=>inTunnel(p)||overBridge(p.x,p.z)&&p.y<H(p.x)-2.7||nearbyDecks(p.x,p.z).some(q=>p.y<q.y-1.7)

// World-anchored rain. Wrapping the volume around the camera avoids a hard
// boundary at speed. The streaks tilt with relative velocity, even in flight.
export function makeRain(scene,uniforms){
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const count=14500,seed=new Float32Array(count*4)
 for(let i=0;i<seed.length;i++)seed[i]=Math.random()
 geo.setAttribute('seed',new T.InstancedBufferAttribute(seed,4))
 const u={...uniforms,uMotion:{value:new T.Vector3()},uPixels:{value:1},uSpray:{value:0},uBase:{value:new T.Vector3()}}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
  vertexShader:`
   ${headlights}
   attribute vec4 seed;
   uniform vec3 uMotion;
   uniform float uTime,uRain,uPixels,uNight;
   varying float alpha;varying vec2 st;
   void main(){
    st=uv;
    vec3 box=vec3(54.,26.,54.);
    vec3 fall=vec3(-1.2-uRain*1.3,-(9.+seed.w*7.),.56);
    vec3 local=mod(seed.xyz*box+fall*uTime-cameraPosition+box*.5,box)-box*.5;
    vec3 p=cameraPosition+local;
    float dist=length(local);
    vec3 streak=(fall-uMotion)*(.017+.024*seed.w);
    vec4 mv=viewMatrix*vec4(p,1.);
    vec3 segment=mat3(viewMatrix)*streak;
    vec2 delta=segment.xy-segment.z*mv.xy/min(-1.,mv.z);
    vec2 perp=normalize(vec2(-delta.y,delta.x)+.00001);
    float thickness=clamp(-mv.z*uPixels,.003,.055);
    mv.xyz+=(uv.y-.5)*segment;
    mv.xy+=perp*(uv.x-.5)*thickness;
    gl_Position=projectionMatrix*mv;
    float shade=.14+.13*seed.w+.1*uNight+.34*beamAt(p);
    alpha=shade*smoothstep(1.,4.,dist)*(1.-smoothstep(12.,27.,dist))*(.65+.35*uRain);
    // Do not let rain fall through the three elevated bridge decks.
    if(abs(p.x)<700.&&abs(p.z)<980.&&abs(mod(p.z+480.,960.)-480.)<13.6){
     if(p.y<35.*smoothstep(0.,460.,700.-abs(p.x)))alpha=0.;
    }
   }`,
  fragmentShader:`
   varying float alpha;varying vec2 st;
   void main(){
    float a=(1.-abs(st.x*2.-1.))*smoothstep(.0,.32,st.y)*(1.-smoothstep(.85,1.,st.y));
    gl_FragColor=vec4(.73,.848,1.,alpha*a);
   }`,
  side:T.DoubleSide})
 mat.forceSinglePass=true
 const streaks=new T.Mesh(geo,mat)
 streaks.name='Rain';streaks.frustumCulled=false;streaks.renderOrder=5;scene.add(streaks)
 // A short spray from the two tyre contact patches on wet asphalt.
 const sprayGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 sprayGeo.setAttribute('seed',geo.attributes.seed);sprayGeo.instanceCount=280
 const sprayMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
  vertexShader:`
   attribute vec4 seed;
   uniform float uTime,uSpray;
   uniform vec4 uDriver;
   uniform vec3 uBase;
   varying vec2 st;varying float density;
   void main(){
    float age=fract(uTime*(1.95+seed.y)+seed.x);
    vec2 right=vec2(-uDriver.w,uDriver.z);
    float side=sign(seed.z-.5);
    vec3 p=uBase;
    p.xz+=right*side*(.91+age*seed.w*.95)-uDriver.zw*(1.6+age*(1.8+uSpray*2.4));
    p.y+=.089+(seed.y+.23)*.85*age*(1.-age)*2.45;
    vec4 mv=viewMatrix*vec4(p,1.);
    mv.xy+=position.xy*(.03+age*.89+seed.w*.092);
    gl_Position=projectionMatrix*mv;
    st=uv*2.-1.;density=(.168-.155*age)*uSpray;
   }`,
  fragmentShader:`varying vec2 st;varying float density;
   void main(){
    gl_FragColor=vec4(.69,.8,.91,density*max(0.,1.-dot(st,st)));
   }`})
 const spray=new T.Mesh(sprayGeo,sprayMat)
 spray.name='Tyre spray';spray.frustumCulled=false;spray.renderOrder=4;scene.add(spray)
 return function update(p,env,quality,height,first){
  streaks.visible=env.rain>.005&&!env.sheltered
  geo.instanceCount=Math.ceil([5200,9500,count][quality]*env.rain)
  u.uMotion.value.set(p.vx,p.vy,p.vz)
  u.uPixels.value=2.36/height
  u.uSpray.value=T.MathUtils.smoothstep(Math.abs(p.speed),5,44)*env.wet*(inTunnel(p)?.07:1)
  u.uBase.value.set(p.x,p.y,p.z)
  spray.visible=p.kind==='car'&&!first&&u.uSpray.value>.01
 }
}
