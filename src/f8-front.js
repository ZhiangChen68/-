import * as T from 'three'
import {grille} from './automotive.js'

// The splitter and fascia reach further forward than the intakes. The
// perimeter of each aperture rolls back into a recessed radiator housing.
export function f8Nose({shell,kit,m,carbon,ink,surface,line,P,s,mix,sat,section,shape,hook,hood,nose,front,arch}){
 const {steps,facet,std,led}=kit
 const {paint}=m
 const dark=led(0x050709,{side:T.DoubleSide})
 const shadow=std(0x10131a,.041,.87,{side:T.DoubleSide,envMapIntensity:.21})
 const screen=std(0x2b2c30,.39,.41,{side:T.DoubleSide,emissive:0x060608})
 const pi=Math.PI
 function aperture(t,v){
  const x=t*(.885-.028*v+.013*Math.sin(v*pi))-.017*t**12*(2*v-1)**4
  const low=.169+.067*t**2.8+.026*t**17
  const high=.437+.036*t**5-.034*t**21
  const y=mix(low,high,v)
  const cut=(.179-.042*v)*Math.sin(Math.PI*v)**.737
  const z=-2.35+.016*v+.018*t*t+cut*t**2.4
  return P(x,y,z)
 }
 function throat(t,v,step=0){
  const [x,y,z]=aperture(t,v)
  return [x*.967,y+.014*(1-2*v),mix(z,-2.136+.081*t**4,.827)+step]
 }
 const shapeAt=steps(17,0,1,v=>aperture(1,v))
 const intake=steps(54,0,1,t=>steps(14,0,1,v=>throat(t,v)))
 surface(dark,intake)
 // The top, bottom and outside walls are separate to retain a sharp lip.
 const innerWall=(rim,deep)=>{
  const path=rim.map((p,i)=>{
   const q=deep[i]
   return [p,...[.19,.77,1].map(t=>p.map((v,j)=>mix(v,q[j],t)))]
  })
  surface(shadow,path)
 }
 for(const v of [0,1]){
  const edge=steps(54,0,1,t=>aperture(t,v))
  innerWall(edge,intake.map(a=>v?a.at(-1):a[0]))
 }
 innerWall(shapeAt,steps(17,0,1,v=>throat(1,v)))
 grille(shell,screen,(u,v)=>throat(.257+.669*u,.021+.944*v,-.008),27,10)
 // Blend the upper rim into the leading edge of the bonnet.
 const brow=steps(53,0,1,t=>{
  const [x,y,z]=aperture(t,1)
  return [hood(Math.abs(x)*.974,nose,.001),[x*.984,.513+.006*t,z-.009],
   [x*.998,.482+.007*t**4,z-.018],[x,y+.024,z-.023],
   [x,y+.009,z-.014],[x,y,z],[x*.996,y-.002,z+.027]]
 })
 surface(paint,brow)
 const lower=steps(53,0,1,t=>{
  const [x,y,z]=aperture(t,0)
  return [[x*.997,y+.002,z+.058],[x,y,z],[x,y-.006,z-.011],
   [x,.147+.022*t*t,z-.009],[x*.992,.127,z+.011],[x*.976,.124,z+.166]]
 })
 surface(paint,lower)
 const skirt=lower.at(-1),top=brow.at(-1),join=section(hook)
 const corner=[...skirt.slice(1,5).reverse(),...shapeAt.slice(1,-1),...top.slice(0,6).reverse()]
 // The inner bend is most visible in profile. Keep a continuous edge along
 // the headlight, fender and bottom lip while rolling the wall outwards.
 const shoulder=corner.map(([x,y,z],i)=>{
  const q=i/(corner.length-1)
  const k=17-8*q,j=Math.min(16,Math.floor(k))
  const end=join[j].map((v,h)=>mix(v,join[j+1][h],k-j))
  return steps(24,0,1,t=>{
   if(q===1)return section(mix(nose,hook,t))[9]
   const a=mix(z,hook,t),w=shape(a)[1]
   const x1=mix(Math.abs(x),w,1-(1-t)**1.7)
   const y1=mix(y,end[1],t*(.32+.68*t))
   const side=mix(x1,Math.abs(end[0]),sat(t,.024,1))
   return P(side+Math.sin(pi*q)*.005*Math.sin(pi*t),y1,a)
  })
 })
 surface(paint,shoulder)
 surface(carbon,shoulder[0].map(([x,y,z])=>[[x,y,z],[x+s*.011,.12,z-.011],[x-s*.122,.117,z+.002]]))
 // Curved fins split the side passages from the honeycomb core.
 const blade=steps(28,0,1,t=>{
  const x=.789-.122*t,y=.215+.245*t
  const z=-2.266-.071*t-.022*t*t
  return [P(x-.054,y,z+.088),P(x-.048,y,z+.029),P(x-.026,y,z+.005),
   P(x+.009,y,z-.005),P(x+.03,y,z+.009),P(x+.039,y,z+.075)]
 })
 surface(paint,blade)
 for(const row of [blade[0],blade.at(-1)])facet(shell,paint,row)
 line(carbon,blade.map(r=>r[0]),.005)
 surface(carbon,steps(17,0,1,t=>{
  const x=.155+.067*t,y=.17+.104*t,z=-2.359+.049*t
  return [P(x,y,z),P(x+.079,y,z+.013),P(x+.128,y,z+.12)]
 }))
 surface(paint,steps(24,0,1,t=>{
  const x=.296*t,h=.294-.015*t**6
  return [P(x,h+.04,-2.22),P(x,h+.006,-2.329),P(x,h,-2.362),P(x,h-.024,-2.353),P(x,h-.031,-2.277)]
 }))
 // The splitter has a thin satin front edge and a flat underside.
 const splitter=steps(60,0,1,t=>{
  const x=.941*t,z=-2.382+.228*t**10
  return [P(x,.146,z+.211),P(x,.139,z+.006),P(x,.117,z-.002),P(x,.105,z+.09),P(x,.114,z+.264)]
 })
 surface(carbon,splitter)
 facet(shell,carbon,splitter.at(-1))
 surface(carbon,steps(21,hook,front-arch,z=>{
  const w=shape(z)[1]
  return [P(w-.007,.175,z),P(w+.005,.139,z),P(w+.008,.121,z),P(w-.19,.112,z)]
 }))
}
