import * as T from 'three'

const pi=Math.PI,tau=pi*2
const V=T.Vector3
const up=new V(0,1,0)
const pair=[-1,1]
const ease=x=>Math.sign(x)*Math.abs(x)**.74
let grain
function clothMap(kit){
 if(grain)return grain
 grain=kit.texture(192,192,(c,w,h)=>{
  let seed=32
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216
  c.fillStyle='#e6e5e5';c.fillRect(0,0,w,h)
  for(let j=0;j<96;j++)for(let i=0;i<96;i++){
   const k=170+Math.floor(noise()*80)
   c.fillStyle='rgb('+[k,k,k]+')'
   c.fillRect((2*i+(j&1))%w,j*2,1,1.5)
  }
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 return grain
}

export function steeringHands(cabin,wheel,seat,kit){
 const {std,bake,steps,rail,loft,facet,pod}=kit
 const material=(color,r=.77)=>std(color,.019,r,{side:T.DoubleSide})
 const woven=material(0x28313b),shade=material(0x0d1117,.708),leather=material(0x1b2029,.562)
 const palm=material(0x3c4550),thread=material(0x84898a)
 const ink=material(0xe2e8e8),stripe=material(0x23ceb6,.54)
 const both=new T.Group()
 both.name='driving sleeves'
 cabin.add(both)
 const matrix=new T.Matrix4()
 const sleeve=new V(),joint=new V(),direction=new V(),outward=new V()
 const grips=[]
 function batch(group){
  bake(group)
  for(const mesh of group.children){
   if(![woven,shade,leather,palm].includes(mesh.material))continue
   const g=mesh.geometry,p=g.attributes.position,uv=[]
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    uv.push((x+y*.126+z*.326)*16,(y+x*.078+z*(group.parent===wheel?.333:.213))*15)
   }
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
 }
 // Loft each digit around a curved centreline. Transport the cross section
 // along the bend so a glove wraps over the wheel without joint gaps.
 function digit(group,spine,radius,mat,pole){
  const curve=new T.CatmullRomCurve3(spine.map(p=>new V(...p)))
  const tangent=new V(),cross=new V(),axis=new V()
  const rows=steps(21,0,1,t=>{
   const v=curve.getPoint(t)
   curve.getTangent(t,tangent)
   cross.crossVectors(pole,tangent).normalize()
   axis.crossVectors(tangent,cross).normalize()
   const r=radius*(1-.185*t)*(.964+.054*Math.cos(t*pi*5))*
    Math.sqrt(Math.max(.001225,1-Math.max(0,(t-.832)/.168)**2))
   return steps(14,0,tau,a=>v.clone().addScaledVector(cross,Math.cos(a)*r).addScaledVector(axis,Math.sin(a)*r).toArray())
  })
  loft(group,mat,rows,true)
  facet(group,mat,rows.at(-1))
  return rows
 }
 function glove(s){
  const hand=new T.Group()
  hand.name='steering glove'
  wheel.add(hand)
  hand.position.set(s*.173,.008,0)
  const pt=(x,y,z)=>[x*s,y,z]
  // Wrist, heel, knuckles and backs of the four fingers form one padded
  // shell. The thumb hooks over the upper spoke inside the wheel.
  const across=steps(27,0,1,t=>{
   const roll=Math.sin(pi*t)**.54
   const u=.019+.016*t+.005*roll
   const a=.027+.029*roll+.014*(1-t)
   const b=.03-.012*t+.007*roll
   const z=.076-.092*t
   return steps(26,0,tau,r=>{
    const x=u+b*ease(Math.cos(r)),y=a*ease(Math.sin(r))
    return pt(x,y-.043*(1-t)**1.68,z-.011*Math.sin(r)*(1-t))
   })
  })
  loft(hand,leather,across,s<0)
  for(const edge of [across[0],across.at(-1)])facet(hand,leather,edge)
  const fingerHeights=[.036,.013,-.009,-.029]
  for(const [i,h] of fingerHeights.entries()){
   const r=.0138-i*.00068,k=i===3?.932:1
   const x=.032-i*.0019
   const finger=digit(hand,[pt(.028,h-.003,.041),pt(x+.003,h,.012),pt(x,h,-.016*k),
    pt(.016,h+.001,-.034*k),pt(-.008,h,-.036*k),pt(-.024,h-.003,-.024*k),
    pt(-.025,h-.003,-.012*k)],r,i===1||i===2?woven:leather,up)
   rail(hand,shade,finger.slice(0,12).map(row=>row[s>0?9:12]),.00093,13)
   pod(hand,woven,...pt(x+.004,h+.003,.025),.012,.013,.021)
  }
  const thumb=digit(hand,[pt(.018,-.003,.059),pt(.004,.012,.044),pt(-.009,.025,.035),
   pt(-.022,.044,.024),pt(-.027,.052,.004),pt(-.025,.055,-.012)],.0186,palm,new V(1,0,0))
  rail(hand,leather,thumb.slice(3,-2).map(row=>row[2]),.0012,16)
  // Contrasting reinforcement on the back of the hand and stitched cuff.
  const back=across.slice(6,21).map(row=>row.slice(22).concat(row.slice(1,5))
   .map(([x,y,z])=>[x+.0015*s,y,z+.0005]))
  loft(hand,woven,back,s<0)
  for(const j of [0,back[0].length-1])rail(hand,thread,back.map(row=>row[j]),.00069,17)
  for(const j of [9,12])rail(hand,j===9?stripe:ink,back[j],.00142,12)
  const cuff=across.slice(1,6).map(row=>row.map(([x,y,z])=>[x+s*.003,y+.003*Math.sign(y+.036),z+.001]))
  loft(hand,shade,cuff,s<0);rail(hand,stripe,cuff.at(-1),.00149,29)
  batch(hand)
  return hand
 }
 function arm(s,upper){
  const g=new T.Group()
  both.add(g)
  const rows=steps(52,0,1,t=>{
   const bulge=Math.sin(pi*t)**.68
   const r=upper?.059+.016*bulge:.0405+.013*bulge+.012*t
   return steps(28,0,tau,a=>{
    const wrinkles=upper?0:.0015*Math.sin(t*73+2*Math.cos(a))+.0012*Math.sin(t*52+a*3)
    const width=r+wrinkles
    return [width*Math.cos(a),width*Math.sin(a)*.945,t]
   })
  })
  loft(g,woven,rows,true)
  if(!upper){
   const band=(i,j,mat)=>loft(g,mat,rows.slice(i,j+1).map(row=>row.map(([x,y,z])=>[x*1.04,y*1.04,z])),true)
   band(1,17,leather);band(3,4,ink);band(11,12,stripe);band(16,17,shade)
   // A narrow longitudinal racing stripe runs down each forearm.
   const trim=rows.slice(18).map(row=>row.slice(s<0?3:9,s<0?7:13).map(([x,y,z])=>[x*1.018,y*1.018,z]))
   loft(g,stripe,trim.map(row=>row.slice(0,2)),true)
   loft(g,shade,trim.map(row=>row.slice(1)),true)
   for(const edge of [0,3])rail(g,edge?thread:shade,trim.map(row=>row[edge]),.00135,35)
  }
  pod(g,upper?woven:shade,0,0,0,upper?.065:.042,upper?.065:.041,upper?.227:.139)
  pod(g,woven,0,0,1,.059,.055,.182)
  batch(g)
  return g
 }
 for(const s of pair){
  grips.push({s,hand:glove(s),upper:arm(s,true),lower:arm(s,false),
   shoulder:new V(seat.x+s*.221*seat.scale,seat.y+.469*seat.scale,seat.z+.077*seat.scale)})
 }
 for(const mat of [woven,shade,leather,palm])mat.map=clothMap(kit)
 function line(group,from,to){
  group.position.copy(from)
  group.quaternion.setFromRotationMatrix(matrix.lookAt(to,from,up))
  group.scale.z=from.distanceTo(to)
 }
 return function pose(active){
  both.visible=active
  for(const {s,hand,upper,lower,shoulder} of grips){
   hand.visible=active
   if(!active)continue
   // Both hands stay fixed to the rim. Solve for the elbow in 3D with
   // a downward/outward pole vector and the actual wheel inclination.
   sleeve.set(.019*s,-.04,.064).add(hand.position).applyQuaternion(wheel.quaternion).add(wheel.position)
   direction.subVectors(sleeve,shoulder)
   const dist=direction.length()
   direction.normalize()
   const a=.291*seat.scale,b=.291*seat.scale
   const along=(dist*dist+a*a-b*b)/(2*dist)
   outward.set(.39*s,-1,.17)
   outward.addScaledVector(direction,-outward.dot(direction)).normalize()
   joint.copy(shoulder).addScaledVector(direction,along).addScaledVector(outward,Math.sqrt(Math.max(.0014,a*a-along*along)))
   line(upper,shoulder,joint)
   line(lower,sleeve,joint)
  }
 }
}
