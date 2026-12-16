import * as T from 'three'

const V=T.Vector3,down=new V(0,-1,0)
const {clamp,lerp}=T.MathUtils
const half=Math.PI/2

// All three contacts live in the actual footwell. The right foot travels
// between the accelerator and brake, the other foot stays on the footrest.
export function footwell(cabin,seat,kit,{floor,satin,shadow,metal}){
 const {strut,box,steps,loft,bake}=kit
 const pads=[]
 for(const [x,w,h,angle,label] of [
  [-.593,.087,.179,-.663,'footrest'],
  [seat.x-.052,.096,.079,-.605,'brake pedal'],
  [seat.x+.091,.052,.13,-.635,'accelerator pedal']
 ]){
  const block=new T.Group(),pad=new T.Group()
  block.name=label
  block.position.set(x,floor+.253,-.719)
  cabin.add(block)
  pad.position.set(0,-.116,.104)
  pad.rotation.x=angle
  block.add(pad)
  if(label!=='footrest'){
   strut(block,satin,[0,0,0],[0,-.083,.053],.013)
   strut(block,metal,[0,-.083,.053],[0,-.127,.088],.009)
  }
  const rim=(r,d)=>steps(36,0,Math.PI*2,a=>{
   const t=u=>Math.sign(u)*Math.abs(u)**.38
   return [t(Math.cos(a))*r*w,t(Math.sin(a))*r*h,d]
  })
  loft(pad,metal,[rim(.431,-.014),rim(.5,-.009),rim(.5,-.002),rim(.477,0),rim(.409,0),rim(0,0)])
  const n=w>.069?7:4
  for(let j=0;j<n;j++){
   const u=j/(n-1)-.5
   box(pad,shadow,u*w*.729,0,.0019,.0064,h*(.832-.218*Math.abs(u)**3),.004)
  }
  bake(block);bake(pad)
  pads.push({block,pad,angle,centre:new V()})
 }
 const shoes=seat.shoes=[0,1].map(()=>({ankle:new V(),contact:new V()}))
 const hip=new V(seat.x,seat.y,seat.z)
 let weight=0
 return state=>{
  const brake=!!state.brake&&!state.park&&state.occupied
  const gas=!brake&&!state.park&&state.engine!==false&&state.occupied?clamp(state.throttle||0,0,1):0
  const step=state.dt?state.dt*9:1
  weight+=clamp((brake?1:0)-weight,-step,step)
  pads[1].block.rotation.x=.147*weight**4
  pads[2].block.rotation.x=.137*gas*(1-weight)**4
  if(!state.occupied)return
  for(const {centre,block,pad} of pads){
   centre.set(0,.008,.004).applyQuaternion(pad.quaternion).add(pad.position)
   centre.applyQuaternion(block.quaternion).add(block.position)
  }
  for(const [i,shoe] of shoes.entries()){
   const lift=i?Math.sin(Math.PI*weight):0
   const {ankle,contact}=shoe
   const angle=j=>pads[j].angle+pads[j].block.rotation.x
   const tilt=shoe.tilt=half+(i?lerp(angle(2),angle(1),weight):angle(0))
   if(i)contact.lerpVectors(pads[2].centre,pads[1].centre,weight)
   else contact.copy(pads[0].centre)
   contact.z+=.042*lift
   const s=Math.sin(tilt),c=Math.cos(tilt)
   // Leave the heel on the carpet while rotating the sole against the pad.
   const y=floor+.032+(.08*c+.058*s)*seat.scale+.022*lift
   const ball=shoe.ball=((contact.y-y)/seat.scale+.08*c)/s
   ankle.set(contact.x,y,contact.z+(.08*s+ball*c)*seat.scale)
   ankle.sub(hip).multiplyScalar(1/seat.scale)
  }
 }
}

// The joint positions and the shoe have separate transforms. Shortening
// a shin in the low coupe seat must never squash the shoe or the footrest.
export function seatedLegs(legs,seat){
 const direction=new V(),pole=new V()
 function along(node,to,length){
  direction.subVectors(to,node.position)
  node.scale.y=direction.length()/length
  node.quaternion.setFromUnitVectors(down,direction.normalize())
 }
 for(const [i,{upper,knee,shoe}] of legs.entries()){
  const {ankle,tilt}=seat.shoes[i],s=i?1:-1
  const hip=upper.position
  direction.subVectors(ankle,hip)
  const d=direction.length()
  direction.normalize()
  const thigh=.403,shin=.368
  const t=(d*d+thigh*thigh-shin*shin)/(2*d)
  pole.set(.369*s,1,0)
  pole.addScaledVector(direction,-pole.dot(direction)).normalize()
  knee.position.copy(hip).addScaledVector(direction,t)
  const limit=Math.max(.071,(seat.wheelY-seat.y-.239)/seat.scale)
  const bend=Math.sqrt(Math.max(.002,thigh*thigh-t*t))
  knee.position.addScaledVector(pole,Math.min(bend,(limit-knee.position.y)/pole.y))
  // Clear the circular rim in its inclined plane. A low bucket asks for
  // a straighter thigh and an outward knee as the foot crosses to the brake.
  const rimGap=t=>{
   const x=knee.position.x*seat.scale+s*t*.055
   const y=seat.y+knee.position.y*seat.scale-.018*t-seat.wheelY
   const z=seat.z+knee.position.z*seat.scale-.056*t-seat.wheelZ
   const a=.249,c=Math.cos(a),u=Math.sin(a)
   return Math.hypot(Math.hypot(x,c*y-u*z)-.173,c*z+u*y)
  }
  const radius=.034+.085*seat.scale
  if(rimGap(0)<radius){
   let lo=0,hi=1
   for(let k=0;k<9;k++){
    const t=(lo+hi)/2
    if(rimGap(t)<radius)lo=t
    else hi=t
   }
   knee.position.addScaledVector(pole.set(s*.055,-.018,-.056),hi/seat.scale)
  }
  along(upper,knee.position,.437)
  along(knee,ankle,.433)
  shoe.position.copy(ankle)
  shoe.rotation.x=tilt
 }
}

const webbing=new T.MeshStandardMaterial({vertexColors:true,roughness:.846,side:T.DoubleSide})
const edges=[-1,-.937,-.889,-.83,-.722,-.62,-.36,-.21,-.046,.18,.34,.528,.683,.818,.872,.921,1]

// A single three-point belt. The central part follows the jacket as the
// driver steers, but the tongue, waist anchor and shoulder guide stay fixed.
export function driverBelt(body,root,chest,seat,legs){
 const {x,y,z,scale}=seat
 const origin=new V(x,y,z)
 const base=new T.Matrix4().compose(origin,new T.Quaternion().setFromAxisAngle(new V(1,0,0),.163),new V(scale,scale,scale))
 const inverse=base.clone().invert()
 const mounted=point=>new V(...point).applyMatrix4(inverse).toArray()
 const shoulder=mounted(seat.shoulder)
 const tongue=mounted([-.175,y+.063,z+.005])
 const hip=mounted([-.648,y-.032,z+.044])
 const positions=[],rest=[],weights=[],indices=[],colors=[]
 const shade=new T.Color()
 function tape(path,vectors){
  const through=list=>new T.CatmullRomCurve3(list.map(p=>new V(...p)))
  const loop=through(path),width=through(vectors)
  const N=(path.length-1)*6
  for(let i=0;i<=N;i++){
   const t=i/N,centre=loop.getPoint(t),normal=width.getPoint(t).normalize()
   const tangent=loop.getTangent(t)
   normal.addScaledVector(tangent,-tangent.dot(normal)).normalize()
   const weight=T.MathUtils.smoothstep(Math.min(i,N-i),0,10)
   for(const [j,offset] of edges.entries()){
    const k=positions.length/3
    const p=centre.clone().addScaledVector(normal,offset*.0228/scale)
    positions.push(...p.toArray())
    rest.push(...p.applyMatrix4(base).toArray())
    weights.push(weight)
    const edge=Math.abs(offset)
    if(seat.redBelt)shade.set(edge>.927?0x690e1b:edge>.87&&i%3!==2?0xed5c62:j%2?0xc7182a:0xba1224)
    else shade.set(edge>.927?0x0b0f17:edge>.87&&i%3!==2?0x515760:j%2?0x20252e:0x1d2329)
    colors.push(...shade.toArray())
    if(i&&j){
     const w=edges.length
     indices.push(k-w-1,k-1,k,k,k-w,k-w-1)
    }
   }
  }
 }
 tape([shoulder,seat.guide?mounted(seat.guide):[-.189,.526,.116],
  [-.168,seat.guide?.566:.549,.039],[-.155,.542,-.048],
  [-.131,.501,-.119],[-.094,.454,-.148],[-.042,.393,-.17],[.014,.325,-.17],
  [.077,.241,-.142],[.137,.172,-.118],[.189,.122,-.093],tongue],
  [[1,0,0],[1,0,0],[1,0,0],[1,.24,0],[1,.48,0],
   [1,.689,0],[1,.8,0],[1,.8,0],[1,.752,0],[1,.824,0],[.598,.83,0],[.28,1,0]])
 const lap=weights.length
 tape([hip,[-.228,.086,-.063],[-.2,.111,-.129],[-.118,.107,-.173],[0,.113,-.174],
  [.119,.107,-.173],[.197,.107,-.132],tongue],
  [[0,1,0],[0,1,-.1],[0,.85,-.5],[0,.6,-.8],[0,.82,-.6],[0,.6,-.8],[0,.87,-.45],[0,1,0]])
 // Lift the belt smoothly over each tapered thigh, using the knee solved
 // for this exact pedal position. Work in local, unscaled seat coordinates.
 function lapHeight(p,{upper,knee}){
  const a=upper.position,b=knee.position
  const u=(p.x-x)/scale-a.x,v=(p.z-z)/scale-a.z
  const dx=b.x-a.x,dz=b.z-a.z,d=dx*dx+dz*dz
  const t=clamp((u*dx+v*dz)/d,0,1)
  const r=.117-.03*t
  const lateral=(u-t*dx)**2+(v-t*dz)**2
  if(lateral>=r*r)return
  const high=b.y*t+Math.sqrt((r*r-lateral)*(1+b.y*b.y/d))
  p.y=Math.max(p.y,y+high*scale)
 }
 const g=new T.BufferGeometry()
 const vertices=new T.Float32BufferAttribute(rest,3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',vertices);g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 const belt=new T.Mesh(g,webbing)
 belt.name='latched seat belt'
 body.add(belt)
 const transform=new T.Matrix4(),p=new V(),q=new V()
 let last=NaN,previous,lastX=0,lastZ=0
 return (steer,inside)=>{
  const {ankle}=seat.shoes[1]
  if(steer===last&&inside===previous&&Math.abs(ankle.x-lastX)+Math.abs(ankle.z-lastZ)<.0005)return
  last=steer;previous=inside;lastX=ankle.x;lastZ=ankle.z
  root.updateMatrix();chest.updateMatrix()
  transform.multiplyMatrices(root.matrix,chest.matrix)
  for(let i=0;i<weights.length;i++){
   p.fromArray(positions,3*i).applyMatrix4(transform)
   q.fromArray(rest,3*i).lerp(p,weights[i])
   if(i>=lap&&weights[i]){
    lapHeight(q,legs[0]);lapHeight(q,legs[1])
   }
   vertices.setXYZ(i,q.x,q.y,q.z)
  }
  g.computeVertexNormals();g.computeBoundingSphere()
  vertices.needsUpdate=true
 }
}
