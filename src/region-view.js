import * as T from 'three'
import {buildDistricts} from './suburbs.js'
import {atmosphere,headlights} from './lighting.js'
import {pavement,strip,batch,sign,flatRoad} from './scenery.js'
import {outer,decks,grades,nearbyDecks,outsideRoad} from './region.js'

const {PI,sin,cos,abs}=Math
const sides=[-1,1]
function ground(root,u){
 const material=new T.ShaderMaterial({uniforms:u,
  vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`varying vec3 w;
  ${atmosphere}
  ${headlights}
  float rnd(vec2 q){vec3 p=fract(q.xyx*.1031);p+=dot(p,p.yzx+33.3);return fract((p.x+p.y)*p.z);}
  float n(vec2 p){
   vec2 f=fract(p),q=floor(p);f=f*f*(3.-2.*f);
   return mix(mix(rnd(q),rnd(q+vec2(1.,0.)),f.x),mix(rnd(q+vec2(0.,1.)),rnd(q+1.),f.x),f.y);
  }
  void main(){
   vec2 p=w.xz;float z=w.z,x=w.x,dist=distance(cameraPosition,w);
   if(x>2100.&&z>3690.)discard;
   if(abs(z-2640.)<13.97&&abs(x)>609.&&abs(x)<1061.)discard;
   float detail=1.-smoothstep(12.,100.,dist);
   float v=(n(p*.038)-.5)*.089+(n(p*.39)-.5)*.06+(rnd(floor(p*25.))-.5)*.193*detail;
   vec3 col=mix(vec3(.254,.424,.306),vec3(.613,.632,.36),n(p*.006)*.79);
   if(z< -2260.&&x>210.){
    vec2 block=vec2(168.,126.);
    vec2 q=mod(p,block),d=min(q,block-q);
    float a=rnd(floor(p/block));
    col=mix(vec3(.39,.594,.315),vec3(.884,.747,.32),a);
    float r=a<.5?x:z;
    col+=.064*sin(r*5.)*(1.-smoothstep(32.,127.,dist));
    if(min(d.x,d.y)<3.)col=vec3(.29,.46,.293);
    if(min(d.x,d.y)<.88)col=vec3(.208,.356,.355);
   }
   if(x>2080.&&z>1485.||x< -2570.&&x> -3050.&&z> -1490.&&z<488.){
    col=vec3(.472,.481,.489)+.029*n(p*.21);
    col-=.072*(1.-smoothstep(.04,.135,min(abs(mod(x+6.,12.)-6.),abs(mod(z+6.,12.)-6.))));
   }
   if(z>2010.&&z<2475.&&x< -734.&&x> -2150.){
    col=vec3(.576,.521,.452);
    vec2 t=fract(vec2(x*.738,z*1.31));
    col-=.095*step(min(t.x,t.y),.04)*detail;
   }
   if(abs(x-2440.)<18.&&abs(z)<1440.)col*=.6;
   col=(col+v)*mix(vec3(1.-.16*uCloud),vec3(.176,.245,.39),uNight);
   col+=beamAt(w)*vec3(.5,.55,.735);
   gl_FragColor=vec4(mix(col,uFog,fogMix(dist)),1.);
  }`})
 // Split at the original riverfront so its road shader remains untouched.
 function land(x1,z1,x2,z2){
  const plane=new T.Mesh(new T.PlaneGeometry(x2-x1,z2-z1),material)
  plane.rotation.x=-PI/2;plane.position.set((x1+x2)*.5,-.037,(z1+z2)*.5)
  plane.layers.enable(2);root.add(plane)
 }
 land(-3900,-3900,-2020,3900)
 land(-2020,-3900,-210,-2020)
 land(-2020,2020,-210,3900)
 land(210,-3900,3900,-2270)
 land(210,-2110,2020,-2020)
 land(2020,-2110,3900,3900)
 land(210,2020,2020,3900)
}
function landRoads(root,u){
 const mat=pavement(u)
 // One draw for the entire exterior network, with a small depth bias at joins.
 const pos=[],uv=[],idx=[]
 for(const l of outer){
  const {x,z,u,v}=l
  if(z===-1920&&x<0&&u<0||x===-3180||x===-3330||u===-3330)continue
  const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
  const y=x===u?.022:z===v?.017:.027
  const k=pos.length/3
  for(const s of [-.45,len+.45])for(const side of sides){
   const a=13.18*side
   pos.push(x+s*dx-a*dz,y,z+s*dz+a*dx);uv.push(a,s)
  }
  idx.push(k,k+2,k+3,k,k+3,k+1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
 const mesh=new T.Mesh(geo,mat)
 mesh.layers.enable(2);root.add(mesh)
}
function bridge(root,road,u,addBox){
 const {box,post,rod,bake}=batch(root)
 const side=new T.MeshLambertMaterial({color:0xa5acb1,side:T.DoubleSide})
 const liner=new T.MeshLambertMaterial({color:0x4d5966,side:T.DoubleSide})
 const light=new T.MeshBasicMaterial({color:0xffc170,side:T.DoubleSide})
 const aqua=new T.MeshBasicMaterial({color:0x54ffe6,side:T.DoubleSide})
 const track=(p,a,h)=>[p.x-p.dz*a,p.y+h,p.z+p.dx*a,a,p.s]
 const band=(a,h,b,y,m)=>strip(root,road.pts.map(p=>[track(p,a,h),track(p,b,y)]),m)
 const island=road.id.startsWith('island'),spiral=road.id==='spiral'
 band(-13.68,.034,13.68,.034,pavement(u))
 band(-13.72,-1.63,13.72,-1.63,liner)
 for(const k of sides){
  band(k*13.72,-1.65,k*13.72,.91,side)
  band(k*13.12,.01,k*13.12,.91,side)
  band(k*13.12,.91,k*13.72,.91,side)
  band(k*13.74,-.51,k*13.74,-.2,island?aqua:light)
  band(k*13.09,.637,k*13.09,.727,island?aqua:light)
  band(k*13.34,1.34,k*13.34,1.49,liner)
 }
 for(const [i,p] of road.pts.entries()){
  for(const k of sides){
   const dir=k*13.38,x=p.x-p.dz*dir,z=p.z+p.dx*dir
   post(x,p.y+1.14,z,.081,.57,0x576471)
   if(i%6===(k===1?0:3)){
    post(x,p.y+5.29,z,.117,8.75,0x687682)
    box(x+k*p.dz*1.44,p.y+9.66,z-k*p.dx*1.44,3.23,.19,.26,0x72828c,p.yaw)
    box(x+k*p.dz*2.95,p.y+9.45,z-k*p.dx*2.95,.95,.15,.57,0xfff4d5,p.yaw,true)
   }
  }
  if(i%6!==1||p.y<4.2)continue
  const crossing=spiral&&p.s>startCross&&p.s<startCross+1280
  const crossHeight=crossing?road.point(p.s-2*PI*188).y:0
  const base=crossing?crossHeight:0
  const h=p.y-2.54-base
  if(h<1)continue
  if(spiral&&p.s>2100&&p.x> -2270||!spiral&&!island&&outer.some(l=>l.z===l.v&&abs(l.z-p.z)<22))continue
  box(p.x,p.y-2.29,p.z,24.55,1.37,3.86,0xadb6b7,p.yaw)
  for(const a of crossing?[-15.85,15.85]:[-7.74,7.74]){
   const x=p.x-a*p.dz,z=p.z+a*p.dx
   // Never put a support through the roadway one level below.
   if(nearbyDecks(x,z).some(r=>r.y<p.y-4.8)||outsideRoad(x,z))continue
   post(x,(p.y-2.54)*.5-.87,z,crossing?1.2:1.66,p.y-.66,0xb4bab9)
   addBox(x,z,2.38,2.38,p.y-2.27)
   if(crossing)box(x+a*p.dz*.12,p.y-2.25,z-a*p.dx*.12,5.2,1.34,3.45,0xa8b0b4,p.yaw)
  }
 }
 for(const end of [0,1]){
  const q=end?road.pts.at(-6):road.pts[5]
  const yaw=q.yaw+end*PI
  for(const k of sides)post(q.x-k*13.37*q.dz,q.y+4.19,q.z+k*13.37*q.dx,.16,8.43,0x64808e)
  box(q.x,q.y+8.3,q.z,27,.4,.35,0x7a8e97,yaw)
  sign(root,q.x,q.y+7.3,q.z,13.7,2.82,yaw,'↑  '+road.name+'   '+(island?'60':'100')+'  ↑','#116d61','#ffffff',90)
 }
 if(island){
  const x=road.pts[0].x
  for(const z of [-2090,-2290]){
   for(const k of sides){
    const dx=x+k*15.8
    box(dx,28,z,2.35,59,4.3,0xe1e5df)
    box(dx,57.73,z,2.37,.43,4.31,0xff6849,0,true)
    addBox(dx,z,2.4,4.3,58)
    for(const d of sides)for(let j=1;j<=7;j++){
     const anchor=z+j*13*d
     rod([dx,55-j*2,z],[x+k*13.69,grades.islandWest.point(-1960-anchor).y+.91,anchor],.161,0xcbddd8)
    }
   }
   box(x,46,z,31.6,3.61,4.2,0xe5ebe4)
   box(x,44,z,31.6,.37,4.24,0x69edec,0,true)
  }
 }
 bake()
}
const startCross=324+2*PI*188
function tunnel(root,u){
 const road=grades.tunnel
 const {box,post,bake}=batch(root)
 const mat=new T.MeshLambertMaterial({color:0x717e86,side:T.DoubleSide})
 const bright=new T.MeshBasicMaterial({color:0x94fdee,side:T.DoubleSide})
 const wall=new T.MeshBasicMaterial({color:0x465563,side:T.DoubleSide})
 const band=(a,h,b,y,m,constant=false)=>strip(root,road.pts.map(p=>[
   [p.x,p.y+h,p.z+a,a,p.s],[p.x,(constant?0:p.y)+y,p.z+b,b,p.s]]),m)
 band(-13.85,.034,13.85,.034,pavement(u,2))
 const z=2640
 for(const k of sides){
  band(k*13.758,-.03,k*13.758,.92,mat,true)
  band(k*13.71,1.3,k*13.71,1.59,bright)
  band(k*13.712,.048,k*13.712,.91,wall)
  band(k*13.1,.05,k*13.1,.26,mat)
  band(k*13.1,.26,k*13.82,.26,mat)
  for(const t of sides){
   box(k*835,.428,z+13.99*t,.448,.92,450,0x9aa6ab,PI/2)
   box(k*835,.91,z+13.99*t,.47,.069,450,0x62eedb,PI/2,true)
  }
 }
 box(0,-9.86,z,1226,.49,28.73,0x354251)
 box(0,-6.28,z,1225,6.9,28,0x505b66)
 for(const side of sides){
  box(613*side,-4.77,z,.92,10.84,28.46,0x677989)
  box(613.6*side,-10.08,z,.56,.26,28.6,0x7dffde,0,true)
  box(613*side,1.02,z,1.42,2.15,28.73,0x899299)
  for(let i=-6;i<=6;i++)box(613.82*side,-4.77,z+i*2,.67,9.7,.37,0x536372)
  sign(root,614.31*side,-6.65,z,19.4,2.7,PI*.5*side,'黄浦江隧道   HUANGPU TUNNEL','#16494f','#e4fff4',85)
  sign(root,side*1050,7,z,17.5,3.07,PI*.5*side,'↑  黄浦江隧道    2.1 km  ↑','#007e61','#ffffff',92)
  for(const k of sides){
   post(side*1050,4,z+13.87*k,.134,8.2,0x618086)
   box(side*1050,8.14,z,.46,.37,27.85,0x618086)
  }
 }
 for(let j=-25;j<=25;j++){
  const x=j*24,y=road.point(1060+x).y
  for(const k of sides){
   box(x,y+8.84,z+k*8.17,24.01,.39,.84,0x212931,0,true)
   box(x,y+8.58,z+k*8.17,15.6,.18,.53,0xfff4d7,0,true)
   box(x,y+4.98,z+k*13.73,.31,8.48,.33,0x233140,0,true)
   box(x+9,y+2.31,z+k*13.21,1.35,2.19,.49,0xc94527,0,true)
   box(x+9,y+3.52,z+k*13.2,1.38,.27,.51,0xffc46e,0,true)
   for(let n=0;n<5;n++)box(x,y+7.94-n*.56,z+k*(13.51-n*.05),23.94,.216,.31,0x566b76,0,true)
  }
  if(j%5===0){
   for(const k of sides){
    sign(root,x+k*.1,y+7.56,z-k*6.11,PI,1.66,PI*.5*k,'↓  ↓','#163b46','#48ffc8',139)
   }
  }
 }
 bake()
}
export function buildRegion(scene,addBox,u){
 const root=new T.Group()
 root.name='Shanghai outer ring'
 scene.add(root)
 ground(root,u);landRoads(root,u)
 for(const road of decks){
  const group=new T.Group();root.add(group)
  group.name=road.name
  if(road.id==='tunnel')tunnel(group,u)
  else bridge(group,road,u,addBox)
 }
 return buildDistricts(root,addBox,u)
}
