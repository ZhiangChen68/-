import * as T from 'three'
import {locate} from './circuit.js'
import {batch,sign,pavement,flatRoad,strip} from './scenery.js'
import {samples,center,entryX,space,point,profile,length,curvature,barrier,openPit} from './circuit.js'

const pi=Math.PI
const colors=[0x00ac9d,0x092839,0xec4653,0xedf6f1]
export function buildCircuit(scene,addBox,uniforms){
 const hub=new T.Group()
 hub.name='浦江国际赛车场';scene.add(hub)
 const {box,add,post,rod,bake}=batch(hub)
 const turf=document.createElement('canvas');turf.width=turf.height=256
 const ctx=turf.getContext('2d')
 let turfSeed=635
 const rnd=()=>((turfSeed=Math.imul(turfSeed,1664525)+1013904223>>>0)/4294967296)
 ctx.fillStyle='#778f59';ctx.fillRect(0,0,256,256)
 for(let i=0;i<4;i++){ctx.fillStyle='#19250119';ctx.fillRect(i*64,0,32,256)}
 for(let i=0;i<22000;i++){
  ctx.fillStyle=i%3?'#181c0129':'#eff7913a'
  ctx.fillRect(rnd()*256,rnd()*256,1+rnd(),1+rnd())
 }
 const field=new T.CanvasTexture(turf);field.wrapS=field.wrapT=T.RepeatWrapping
 field.repeat.set(38,38);field.colorSpace=T.SRGBColorSpace;field.anisotropy=4
 const ground=new T.Mesh(new T.PlaneGeometry(1900,1920),new T.MeshLambertMaterial({map:field}))
 ground.position.set(-2943,-.012,-2790);ground.rotation.x=-pi*.5;ground.layers.enable(2);hub.add(ground)
 const road=pavement(uniforms)
 flatRoad(hub,road,-2018,-1920,entryX-13,-1920)
 flatRoad(hub,road,entryX,-1933,entryX,-2320,25,.033)
 const ribbon=[]
 const count=samples.length,wall=[[],[]],rail=[[],[]],fence=[[],[]],dash=[]
 for(let i=0;i<=count;i++){
  const {x,z,dx,dz}=samples[i%count],s=i/count*length
  const v=(r,h)=>[x-r*dz,h,z+r*dx,r,s]
  ribbon.push([-19.4,19.4].map(r=>v(r,.034)))
  dash.push([v(-1.13,.061),v(1.13,.061)])
  for(const [j,side] of [-1,1].entries()){
   const gate=openPit(s,side)
   const off=side*barrier
   const y=gate?-2:0
   wall[j].push([v(off,y-.025),v(off,y+1.32),v(off+side*.56,y+1.33),v(off+side*.63,y-.03)])
   rail[j].push([v(off-side*.034,y+.95),v(off-side*.048,y+1.29)])
   fence[j].push([v(off+side*.54,y+1.28),v(off+side*.54,gate?-1:4.2)])
  }
 }
 strip(hub,ribbon,pavement(uniforms,1))
 const railMat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
  vertexShader:'varying float along;void main(){along=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying float along;uniform float uNight;
   void main(){float a=mod(floor(along*.131),3.);vec3 c=a<1.?vec3(.83,.14,.15):a<2.?vec3(.925):vec3(0.,.77,.648);gl_FragColor=vec4(c*(1.-.34*uNight),1.);}`})
 const concrete=new T.MeshLambertMaterial({color:0x919da0,side:T.DoubleSide})
 const screen=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec2 uv0;void main(){uv0=vec2(uv.y,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 uv0;
   void main(){
    vec2 xy=uv0*vec2(.192,1.);
    float bar=step(.98,fract(xy.x))+.66*step(.973,fract(xy.y));
    float grid=1.-step(.86,min(fract(xy.x*26.+xy.y*4.),fract(xy.x*26.-xy.y*4.)));
    gl_FragColor=vec4(.071,.105,.125,.05+.7*bar+.09*grid);
   }`})
 for(let i=0;i<2;i++){
  strip(hub,wall[i],concrete).layers.enable(1)
  strip(hub,rail[i],railMat).layers.enable(1)
  strip(hub,fence[i],screen)
 }
 const guide=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{origin:{value:0},speed:{value:0}},
  vertexShader:`attribute float recommend;varying float target;varying vec2 lane;
    void main(){lane=uv;target=recommend;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float origin,speed;varying float target;varying vec2 lane;
   void main(){
    float d=mod(lane.y-origin+${length.toFixed(5)},${length.toFixed(5)});
    if(d>173.||mod(lane.y+abs(lane.x)*1.22,7.8)>1.8)discard;
    vec3 c=mix(vec3(.04,.99,.79),vec3(1.,.71,.136),smoothstep(-7.,.5,speed-target));
    c=mix(c,vec3(1.,.14,.09),smoothstep(1.,7.,speed-target));
    gl_FragColor=vec4(c,.73*smoothstep(4.,11.,d)*(1.-smoothstep(104.,173.,d)));
   }`})
 const line=strip(hub,dash,guide)
 line.visible=false
 const targets=dash.flatMap((_,i)=>{
  const v=Math.min(94,Math.sqrt(16/Math.max(.00001,profile[i%count])))
  return [v,v]
 })
 line.geometry.setAttribute('recommend',new T.Float32BufferAttribute(targets,1))
 // Counter-weighted floodlights in alternating rows, visible from either direction.
 for(let s=26,i=0;s<length;s+=52,i++){
  const side=i%2?1:-1
  if(openPit(s,side)||Math.abs(space(s,0))<245)continue
  const {x,z,yaw,dx,dz}=point(s,side*22)
  post(x,6,z,.146,12,0x465359)
  const cx=x+side*dz*1.5,cz=z-side*dx*1.5
  rod([x,11,z],[cx,12.6,cz],.12,0x73848e)
  box(cx,12.5,cz,.44,1.02,3.6,0x334757,yaw,false,side*.42)
  box(cx+side*dz*.22,12.39,cz-side*dx*.22,.25,.75,3.5,0xedffff,yaw,true,side*.42)
 }
 // Pit lane and a two-storey paddock inside the main straight.
 const zero=center.z+550,c=center.x
 box(c+32,.008,zero-53,515,.057,65,0x4e545c)
 for(let j=0;j<14;j++){
  const x=c-134+j*23,z=zero-53
  box(x,5.9,z,22.8,11.8,21,0xcbd2d4)
  box(x,2.74,z+10.63,21,5.48,.22,0x1b2e39)
  for(const u of [-1,1]){
   box(x+u*5.43,2.72,z+10.89,9.23,4.81,.42,0x52606d)
   box(x+u*5.43,5.23,z+11.24,8.94,.14,.62,0xfff6df,0,true)
  }
  box(x,8.6,z+10.52,21.6,3.9,.23,0x25516c)
  box(x,6.36,z+10.81,22.9,.91,.82,colors[j%4])
  box(x,11.72,z+11,23,1.07,6,0xf4f2e8)
  for(const side of [-1,1])box(x+side*9.6,9.07,z+10.85,.27,4.69,.29,0x607585)
  addBox(x,z,22.8,21,11.9)
 }
 sign(hub,c+12,13.5,zero-42,81,3.95,0,'PUJIANG    /    MOTOR SPORT','#142738','#e1fffd',102)
 for(let j=0;j<6;j++){
  const x=c-8-14*j
  for(const s of [-1,1]){
   const z=zero+s*3.75
   box(x,.046,z,.17,.01,3.44,0xe6ebe3)
   box(x-1.4,.046,z+1.69,3,.01,.117,0xe6ebe3)
   box(x-1.4,.046,z-1.69,3,.01,.117,0xe6ebe3)
  }
 }
 // A ribbon canopy, stepped seats, central access stairs and roof trusses.
 for(let i=0;i<10;i++){
  const x=c+(i-4)*36,z=zero+39
  addBox(x,z+5,35.6,27,16)
  box(x,5.2,z+14.8,35.8,10.4,6.6,0x263744)
  for(let t=0;t<13;t++){
   const y=1.2+t*.78,zz=z-7+t*1.64
   box(x,y/2,zz,35.8,y,1.68,0x81909a)
   for(const h of [-1,1]){
    const color=colors[(i+Math.floor(t/4))%4]
    box(x+h*8.5,y+.42,zz,15.8,.78,.89,color)
    for(let chair=0;chair<17;chair++){
     if(rnd()<.25)continue
     const tx=x+h*(1.31+chair*.885)
     box(tx,y+.87,zz-.26,.47,.69,.429,[0xf1caf0,0xfd7756,0xfff9df,0x292e3e,0x275681,0xddbb35,0x94c4db][Math.floor(rnd()*7)])
     add('tree',tx,y+1.37,zz-.288,.339,.393,.369,rnd()>.67?0x472c28:0xd5a98d)
    }
   }
  }
  for(const side of [-1,1]){
   post(x+side*16.3,9,z+13,.305,18,0xa6b5ba)
   rod([x+side*16.3,18.4,z+13],[x+side*16.3,14.3,z-8],.29,0xdfe7ed)
   rod([x+side*16.3,10.4,z+13],[x+side*16.3,15.8,z-11],.22,0xc5cecd)
  }
  box(x,15.87,z+2,35.75,.574,35.4,0xe7ede7,0,false,0,-.061)
  box(x,14.64,z-15.49,35.84,1.42,.57,i%3?0x143750:0xe02e38)
  box(x,13.86,z-15.49,35.75,.13,.61,0xb6ffff,0,true)
 }
 // Start gantry and light panel.
 for(const side of [-1,1]){
  box(c,5.6,zero+side*19.46,1.38,11.2,1.15,0x394853)
  rod([c-5,0,zero+side*20],[c,8.97,zero+side*19.46],.49,0x344957)
 }
 box(c,9.69,zero,1.39,3.4,40,0x102639)
 sign(hub,c-.708,9.72,zero,35.7,3.34,-pi/2,'浦江国际赛车场     /     PUJIANG    CIRCUIT','#102639','#f8f6ee',99)
 box(c,8.006,zero,1.47,.18,39.5,0x4fffe2,0,true)
 box(c,7.2,zero,1.66,1.57,6.5,0x14191f)
 const bulbs=[]
 for(let i=-2;i<=2;i++){
  const mat=new T.MeshBasicMaterial({color:0x00fea3})
  const lamp=new T.Mesh(new T.CircleGeometry(.398,16),mat);lamp.position.set(c-.841,7.2,zero+i*1.13)
  lamp.rotation.y=-pi*.5;hub.add(lamp);bulbs.push(mat)
 }
 sign(hub,entryX,5.9,-2007,19.5,3.1,0,'↑　浦江国际赛车场　↑','#145656','#ffffff',96)
 for(const x of [entryX-10,entryX+10])post(x,3,-2007,.19,6,0xc6d9d9)
 sign(hub,entryX+60,5.3,-1920,15.4,2.8,pi/2,'赛道入口   ↱','#154e57','#ffffff',103)
 for(const z of [-1929,-1911])post(entryX+60,2.8,z,.172,5.6,0xc6d9d9)
 // Braking boards and alternating direction panels on the outside of each bend.
 let lastTurn=-500
 for(let i=0;i<count;i+=5){
  const a=samples[i]
  if(a.s-lastTurn<302||profile[i]<.0069)continue
  lastTurn=a.s
  const side=Math.sign(curvature(a.s))||1
  for(const n of [150,100,50]){
   const b=point(a.s-n,-side*16.9)
   sign(hub,b.x,1.77,b.z,2.12,1.66,b.yaw,String(n),'#ecf5f2','#112637',106)
   post(b.x,.488,b.z,.065,.93,0x455a5c)
  }
  const b=point(a.s+35,-side*17.9)
  sign(hub,b.x,2.5,b.z,6.3,2.4,b.yaw-side*.7,side>0?'❯ ❯ ❯':'❮ ❮ ❮','#102536','#ffcc52',111)
 }
 // Groves outside the runoff and sparse tree clusters on the infield.
 let seed=613
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let s=0;s<length;s+=16+random()*15){
  if(Math.abs(space(s,0))<381)continue
  const r=(random()<.5?1:-1)*(43+random()*64)
  const {x,z}=point(s,r),h=6+random()*9
  if(Math.abs(x-entryX)<23&&z>zero||(locate(x,z)?.d??120)<24)continue
  post(x,h*.33,z,.23,h*.65,0x736051)
  add(random()<.54?'cone':'tree',x,h*.66,z,h*.61,h*.9,h*.61,random()<.54?0x345948:0x53754d)
 }
 // Flags on the main straight, marshal shelters and service lanes.
 for(let i=0;i<22;i++){
  const x=c-214+i*20,z=zero+23
  post(x,5.5,z,.065,11,0x526067)
  const flag=colors[i%4]
  box(x-1,9.81,z,2,1.984,.045,flag)
  box(x-1.4,9.8,z,1.14,.213,.053,0xffffff)
 }
 for(let i=0;i<185;i++){
  const x=c-899+rnd()*1722,z=center.z-720+rnd()*1400
  if((locate(x,z)?.d??125)<87||Math.abs(x-entryX)<34||Math.abs(z-zero)<80)continue
  for(let j=0;j<5;j++){
   const h=5+rnd()*11,tx=x+j*5,tz=z+(rnd()-.5)*17
   post(tx,h*.32,tz,.196,h*.62,0x575342)
   add('tree',tx,h*.788,tz,h*.67,h*.76,h*.66,rnd()<.5?0x51704e:0x395f43)
  }
 }
 bake()
 return (p,m,env)=>{
  hub.visible=p.x< -1250&&p.z< -960
  if(!hub.visible)return
  line.visible=!!m?.track&&m.assist
  if(line.visible){
   guide.uniforms.origin.value=m.progress
   guide.uniforms.speed.value=Math.abs(p.speed)*(1+env.wet*.076)
  }
  for(let i=0;i<5;i++)bulbs[i].color.setHex(m?.countdown>0?(i<5-Math.floor(m.countdown/.6)?0xff1639:0x381721):0x00ffa4)
 }
}
