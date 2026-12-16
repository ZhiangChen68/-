import * as T from 'three'
import {wiperFit,blades} from './wiper-rig.js'

// Store two slope components, a soft outline and a random accumulation
// threshold. The texture is seamless at every border and built only on rain.
let beads
function beadMap(){
 if(beads)return beads
 const size=1024,data=new Uint8Array(size*size*4)
 let seed=291
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<data.length;i+=4){data[i]=data[i+1]=128}
 for(let j=0;j<8030;j++){
  const u=random()*size,v=random()*size,r=1.121+4.33*random()**4
  const b=r*(.899+.33*random()+.329*(r/5.46)**3),angle=random()*Math.PI*2
  const threshold=1+Math.floor(random()*227)
  for(let y=Math.floor(v-b-1);y<=v+b+1;y++)for(let x=Math.floor(u-r-1);x<=u+r+1;x++){
   const nx=(x-u)/r,ny=(y-v)/b
   const d=Math.hypot(nx,ny)*(1+.086*Math.cos(3*Math.atan2(ny,nx)+angle))
   const a=1-T.MathUtils.smoothstep(d,.76,1.048)
   if(!a)continue
   const k=((x+size)%size+(y+size)%size*size)*4
   if(data[k+2]>a*255)continue
   data[k]=Math.round(128+Math.max(-126,Math.min(126,nx*a*123)))
   data[k+1]=Math.round(128+Math.max(-126,Math.min(126,ny*a*123)))
   data[k+2]=Math.round(a*255);data[k+3]=threshold
  }
 }
 beads=new T.DataTexture(data,size,size)
 beads.wrapS=beads.wrapT=T.RepeatWrapping
 beads.magFilter=T.LinearFilter;beads.minFilter=T.LinearMipmapLinearFilter
 beads.generateMipmaps=true;beads.needsUpdate=true
 return beads
}
export function rainSurface(id){
 const [z,scale,left,right,r1,r2,bow]=wiperFit(id)
 return {
  pjRainFilm:{value:null},pjSwept:{value:null},pjBeads:{value:0},
  pjScreen:{value:new T.Vector4(z,scale,bow,r1)},
  pjBlades:{value:new T.Vector4(left,right,r1,r2)}
 }
}
// The mask is one-dimensional. Both blades sweep the same fraction of
// their arcs, even though the two arms differ in length and resting angle.
export function surfaceUpdate(){
 let swept
 return (u,env)=>{
  u.pjBeads.value=env.beads||0
  if(u.pjBeads.value<.001)return
  if(!swept){
   swept=new T.DataTexture(new Uint8Array(env.film.length),env.film.length,1,T.RedFormat)
   swept.minFilter=swept.magFilter=T.LinearFilter
  }
  const data=swept.image.data
  for(let i=0;i<data.length;i++)data[i]=Math.round(env.film[i]*255)
  swept.needsUpdate=true
  u.pjSwept.value=swept
  u.pjRainFilm.value=beadMap()
 }
}
const varying='varying vec3 pjPos,pjAxis;\n'
const common=`
 uniform sampler2D pjRainFilm;
 uniform float pjBeads;
`
const screen=`
 uniform vec4 pjScreen,pjBlades;
 uniform sampler2D pjSwept;
 float bladeMoisture(vec2 xy,float radius,float nearEdge,vec2 motor){
  float distanceToPin=length(xy);
  float progress=(atan(xy.y,xy.x)-motor.x)/motor.y;
  float spread=smoothstep(-.018,.006,progress)*(1.-smoothstep(.994,1.018,progress));
  float reach=smoothstep(nearEdge-.006,nearEdge+.006,distanceToPin)*(1.-smoothstep(radius-.004,radius+.005,distanceToPin));
  return mix(1.,texture2D(pjSwept,vec2(clamp(progress,0.,1.),.5)).r,reach*spread);
 }
 float waterOnGlass(vec3 p){
  if(abs(pjAxis.x)>.638||p.z<pjScreen.x||p.z>-.041||abs(p.x)>.816)return 1.;
  float curve=pjScreen.z*p.x*p.x/.3721;
  float climb=(p.z-pjScreen.x-curve)/(pjScreen.y-curve/pjScreen.w);
  float left=bladeMoisture(vec2(p.x-pjBlades.x,climb-${blades[0][3]}),pjBlades.z,${blades[0][2]},vec2(${blades[0].slice(0,2)}));
  float right=bladeMoisture(vec2(p.x-pjBlades.y,climb-${blades[1][3]}),pjBlades.w,${blades[1][2]},vec2(${blades[1].slice(0,2)}));
  return min(left,right);
 }
`
// Derivatives put the perturbation into the same view space as the
// filtered clearcoat and local cubemap. Mip levels suppress distant sparkle.
export function addWetSurface(s,uniforms,glass){
 Object.assign(s.uniforms,uniforms)
 s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\npjPos=position;pjAxis=normal;')
 s.fragmentShader=varying+common+(glass?screen:'')+s.fragmentShader.replace(
  '#include <clearcoat_normal_fragment_maps>',`
   #include <clearcoat_normal_fragment_maps>
   vec3 pjDrop=vec3(0.);
   if(pjBeads>.001&&pjAmount>.001){
    vec3 axis=abs(pjAxis);
    vec2 uvWater=(axis.y>max(axis.x,axis.z)?pjPos.xz:axis.x>axis.z?pjPos.zy:pjPos.xy)*1.712;
    uvWater+=.027*sin(uvWater.yx*vec2(3.2,2.8)+pjPos.xy);
    vec2 gu=dFdx(uvWater),gv=dFdy(uvWater);
    vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
    vec3 s1=cross(b,normal),s2=cross(normal,a);
    vec3 t=s1*gu.x+s2*gv.x,q=s1*gu.y+s2*gv.y;
    float footprint=max(length(gu),length(gv));
    float focus=1.-smoothstep(.004,.017,footprint);
    vec4 d=texture2D(pjRainFilm,uvWater);
    float wet=pjBeads*${glass?'waterOnGlass(pjPos)':'1.'};
    float visibleDrop=smoothstep(d.a,d.a+.085,wet)*focus;
    pjDrop=vec3((d.rg-vec2(.50196))*2.,d.b)*visibleDrop;
    float scale=inversesqrt(max(max(dot(t,t),dot(q,q)),1.e-12));
    vec3 tilt=(t*pjDrop.x+q*pjDrop.y)*scale;
    normal=normalize(normal+tilt*1.38);
    #ifdef USE_CLEARCOAT
      clearcoatNormal=normalize(clearcoatNormal+tilt*1.42);
    #endif
    roughnessFactor=mix(roughnessFactor,.103,pjDrop.z*.864);
   }
  `)
}
