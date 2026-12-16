import * as T from 'three'
import {paddle} from './gt-paddles.js'
import atlasURL from './gt-interior.png'

// The approved finish doubles as a material atlas for the fixed cabin panels.
// Projection units are those of the original design. +Z points towards the driver.
const W=1672,H=941,ax=836
const V=(x,y,z)=>new T.Vector3(x,-y,z)
const basic=(color,options={})=>new T.MeshBasicMaterial({color,toneMapped:false,...options})
function place(parent,geo,m,x=0,y=0,z=0){
 const node=new T.Mesh(geo,m)
 node.position.set(x,-y,z);parent.add(node);return node
}
function tube(parent,points,r,material,closed=false){
 const curve=new T.CatmullRomCurve3(points.map(t=>V(...t)),closed)
 return place(parent,new T.TubeGeometry(curve,Math.max(14,points.length*4),r,7,closed),material)
}
function patch(parent,points,material,depth,uv=(x,y)=>[x/W,1-y/H]){
 const vertices=points.map(([x,y])=>new T.Vector2(x,-y))
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(([x,y,z])=>[x,-y,z??depth]),3))
 g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(([x,y])=>uv(x,y)),2))
 g.setIndex(T.ShapeUtils.triangulateShape(vertices,[]).flat())
 g.computeVertexNormals()
 return place(parent,g,material)
}
function skin(parent,pts,material,depth){
 const path=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,-y)))
 const panel=new T.ExtrudeGeometry(path,{depth:4,bevelThickness:1.4,bevelSize:1.35,bevelSegments:3})
 return place(parent,panel,material,0,0,depth)
}
function makeFabric(){
 const cv=document.createElement('canvas');cv.width=cv.height=256
 const ctx=cv.getContext('2d'),a=ctx.createImageData(256,256)
 let k=8391432
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  k=(k*48271)%2147483647
  const i=(y*256+x)*4
  let u=(x-y+256)&255,v=(x+y)&255
  const n=((u>>3^v>>3)&1)?u:v
  const val=23+(k%9)+Math.sin((n&7)*Math.PI/7)*14+(n%2)*4
  a.data.set([val,val*.9,val*.84,255],i)
 }
 ctx.putImageData(a,0,0)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1/254,1/254)
 return new T.MeshStandardMaterial({map,roughness:.46,metalness:.22,envMapIntensity:.35,side:T.DoubleSide})
}
function cluster(core){
 const casing=new T.Group(),cabin=new T.Group()
 core.add(casing);casing.add(cabin)
 casing.position.x=ax;cabin.position.x=-ax
 const carbon=makeFabric()
 const bronze=new T.MeshStandardMaterial({color:0xb7a293,roughness:.36,metalness:.93,envMapIntensity:.55})
 const contour=[[239,950],[257,732],[274,644],[295,600],[373,559],[480,516],[596,474],[700,455],[825,450],[952,458],[1050,478],[1149,510],[1235,555],[1339,612],[1405,718],[1440,955]]
 const back=[[239,1110],[239,750],[291,626],[394,563],[585,496],[751,466],[969,467],[1164,508],[1350,629],[1406,950],[1407,1110]]
 skin(cabin,back,carbon,-63)
 const frame=[[306,708],[319,649],[355,609],[463,559],[616,504],[755,480],[846,477],[969,482],[1102,511],[1239,576],[1302,638],[1318,701],[1202,737],[1138,894],[508,894],[451,743]]
 const dark=basic('#100f10')
 skin(cabin,frame,dark,-16)
 const shape=contour.slice(2,-2)
 tube(cabin,shape.map(([x,y])=>[x,y,-24]),8,bronze)
 const rim=basic('#e8bc88')
 tube(cabin,shape.map(([x,y])=>[x,y-8,-20]),2,rim)
 tube(cabin,frame.map(([x,y])=>[x,y,-10]),8,bronze,true)
 tube(cabin,frame.map(([x,y])=>[x,y,-4]),4,basic('#171414'),true)
 for(const s of [-1,1]){
  const vent=new T.Group();cabin.add(vent)
  vent.position.set(ax+383*s,-639,-8)
  vent.rotation.z=-s*.065
  const trim=new T.MeshStandardMaterial({color:0x574842,metalness:.8,roughness:.48})
  for(let j=0;j<4;j++)place(vent,new T.BoxGeometry(107,4,8),trim,0,j*21-21,5)
  for(let j=-1;j<=1;j++)place(vent,new T.BoxGeometry(3,80,5),trim,j*26,11,5)
 }
 // Behind the steering boss.
 place(cabin,new T.CylinderGeometry(152,172,52,48),dark,ax,850,30).rotation.x=Math.PI/2
 return {casing,rim,paddles:[paddle(-1,core),paddle(1,core)]}
}

// Start decoding with the city so the panels are ready when C is first pressed.
const texture=new T.TextureLoader().load(atlasURL)
texture.colorSpace=T.SRGBColorSpace
texture.anisotropy=4
export function makeShell(scene,light){
 const surface=basic(0xffffff,{map:texture,side:T.DoubleSide})
 const stage=new T.Group(),shell=new T.Group(),core=new T.Group()
 scene.add(stage)
 const inner=new T.Group();stage.add(inner);inner.add(core);core.position.x=-ax
 const sides=new T.Group();stage.add(sides);sides.add(shell);shell.position.x=-ax
 const coat=(pts,z)=>patch(shell,pts,surface,z)
 // Cut away the flat strip above the headliner and feather this offset into the pillars.
 const roof=(pts,z)=>patch(shell,pts.map(([x,y])=>[x,y-39*Math.max(0,1-y/440)]),surface,z,
  (x,y)=>[x/W,1-(y<440?(y+39)/(1+39/440):y)/H])
 const glassTrim=basic('#151015',{side:T.DoubleSide})
 const fender=basic(0xffffff,{map:texture,side:T.DoubleSide})
 // Only the red pigment changes. Retain highlights, shadows and the original black trim.
 function repaint(mat){
  const pigment={value:new T.Color()}
  mat.onBeforeCompile=shader=>{
   shader.uniforms.paintColor=pigment
   Object.assign(shader.uniforms,light)
   shader.fragmentShader='uniform vec3 paintColor,interiorGlow; uniform float cabinNight;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 base=diffuseColor.rgb;
    float red=max(0.,base.r-max(base.g*2.0,base.b*1.4));
    diffuseColor.rgb=base+red*(paintColor-vec3(1.,0.,0.));
    vec2 px=vec2(vMapUv.x*1672.,(1.-vMapUv.y)*941.);
    float vent=abs(length(px-vec2(1525.,594.))-76.);
    float door=abs(px.y-(710.-px.x*(.369-.00019*px.x)))+max(0.,px.x-275.);
    float dash=abs(px.y-687.-(px.x-1520.)*.388)+max(0.,1522.-px.x);
    float distanceToTrim=min(vent,min(door,dash));
    float glow=.68*exp(-distanceToTrim*.68)+.066*exp(-distanceToTrim*.064);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.23,.326,.514),cabinNight);
    diffuseColor.rgb+=interiorGlow*(glow+.045*red);
   `)
  }
  return pigment.value
 }
 const stitching=repaint(surface),bodyTint=repaint(fender)
 let model
 // Painted front arches, separated from the cowl by a narrow seal.
 const nose=new T.Group();shell.add(nose)
 patch(nose,[[356,477],[388,465],[425,458],[462,457],[499,460],[541,469],[571,480],[531,490],[493,496],[408,504],[373,504]],fender,-135)
 patch(nose,[[1198,489],[1225,476],[1257,465],[1288,459],[1341,453],[1390,451],[1439,453],[1497,463],[1472,482],[1407,487],[1272,488]],fender,-135)
 patch(shell,[[-40,537],[367,502],[576,480],[735,461],[968,461],[1090,478],[1193,488],[1470,485],[1672,452],[1760,970],[-45,970]],glassTrim,-116)
 // A-pillars, roof lip and the exposed driver-side roll bar.
 roof([[0,0],[1672,0],[1672,58],[1540,46],[1395,36],[1354,49],[1328,50],[789,53],[737,52],[701,42],[680,28],[545,37],[457,48],[371,64],[312,84],[302,91],[282,126],[279,151],[266,199],[0,120]],15)
 roof([[0,0],[345,0],[316,72],[293,105],[282,141],[276,177],[281,210],[290,248],[304,309],[320,365],[338,421],[354,469],[372,501],[398,520],[318,530],[185,523],[190,438],[153,374],[110,304],[58,222],[0,146]],19)
 roof([[1672,169],[1672,518],[1450,510],[1460,487],[1495,473],[1516,449],[1541,403],[1578,337],[1614,270]],24)
 // The door and right-hand start console wrap both sides of the binnacle.
 coat([[0,534],[182,521],[357,517],[427,515],[487,509],[581,482],[537,505],[445,541],[371,574],[324,601],[289,625],[265,720],[235,797],[0,909]],9)
 coat([[0,831],[288,690],[398,727],[385,799],[375,908],[376,941],[0,941]],10)
 coat([[280,620],[425,551],[525,506],[570,489],[518,520],[447,582],[411,661],[400,708],[323,725],[267,713]],11)
 coat([[1116,503],[1188,491],[1453,487],[1516,472],[1672,503],[1672,941],[1290,941],[1285,828],[1265,740],[1236,652],[1183,574]],20)
 coat([[565,483],[587,485],[537,518],[496,559],[450,618],[420,686],[409,723],[365,714],[326,711],[334,647],[369,599]],21)
 coat([[1080,481],[1186,495],[1296,574],[1368,633],[1256,704],[1230,641],[1183,576],[1118,512]],22)
 // Recess the mirror glass inside a shaped case, with live rear-view video.
 const housing=[[0,387],[42,385],[71,387],[105,399],[139,419],[171,451],[154,486],[148,496],[181,517],[0,517]]
 coat(housing,26)
 const glass=[[0,399],[39,395],[61,396],[69,402],[95,442],[97,456],[83,495],[76,503],[58,506],[0,507]]
 const target=new T.WebGLRenderTarget(192,144,{depthBuffer:true,stencilBuffer:false})
 const mirrorMat=basic(0xf2eef5,{map:target.texture,side:T.DoubleSide})
 patch(shell,glass,mirrorMat,28,(x,y)=>[1-x/115,(510-y)/118])
 tube(shell,glass.map(([x,y])=>[x,y,30]),2.6,basic('#251d22'),true)
 // Slim lip at the top of the lowered dash.
 const {casing,paddles,rim}=cluster(core)
 const surround=basic(0x151014,{side:T.DoubleSide})
 patch(shell,[[-110,534],[-110,1030],[1810,1030],[1810,489],[1669,510],[1669,939],[2,939],[2,531]],surround,6)
 const camera=new T.PerspectiveCamera(57,1.24,.33,2700)
 const chrome=new T.Color()
 let hold=-1
 function mirror(renderer,world,p,time,q,view,force){
  if(view<1.12)return
  if(!force&&time<hold)return
  hold=time+1/[8,13,22][q]
  const angle=p.yaw,dx=Math.cos(angle),dz=-Math.sin(angle)
  camera.position.set(p.x-1.12*dx,p.y+p.car.eye+.13,p.z-1.12*dz)
  camera.rotation.set(-p.pitch-.046,angle+Math.PI-.126,-p.roll*.35,'YXZ')
  renderer.setRenderTarget(target)
  renderer.render(world,camera)
  renderer.setRenderTarget(null)
 }
 function pose(p,view,time,load){
  rim.color.set('#e8bc88').multiplyScalar(1.-light.cabinNight.value*.9).add(light.interiorGlow.value)
  // The outer trim reaches ultrawide edges. Instruments always keep their aspect ratio.
  if(model!==p.car){
   model=p.car
   stitching.set(model.stitch||(model.id==='gt'?'#ff0000':model.tint))
   bodyTint.set(model.paint??stitching)
  }
  const w=Math.max(.74,view*H/W),k=Math.min(w,1.04)
  sides.scale.x=w
  casing.scale.x=w/k
  inner.scale.set(k,k,1)
  inner.position.y=-(1-k)*490
  const exposure=.78+.22*Math.max(0,.485*-Math.sin(p.yaw)+.875*Math.cos(p.yaw))
  const shadow=p.y<15&&Math.abs(p.z-Math.round(p.z/960)*960)<14&&Math.abs(p.x)<570&&Math.abs(p.z)<986
  chrome.setRGB(exposure,exposure*.985,exposure*.97).multiplyScalar(shadow?.64:1)
  surface.color.lerp(chrome,.18)
  fender.color.copy(surface.color)
  nose.position.y=.9*Math.sin(time*9)*load
 }
 return {stage,core,mirror,pose,paddles,rearTexture:target.texture}
}
