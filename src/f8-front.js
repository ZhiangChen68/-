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
  const x=t*(.883-.018*v+.005*Math.sin(v*pi))-.025*t**12*(2*v-1)**4
  const low=.158+.033*t**3+.027*t**16
  const high=.436+.037*t**5-.031*t**21
  const y=mix(low,high,v)
  const cut=.043*Math.sin(Math.PI*v)**.735
  const z=-2.35+.014*v+.029*t*t+cut*t**3.5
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
  return [hood(Math.abs(x)*.974,nose,.0001),[x*.984,.514+.003*t,z-.009],
   [x*.998,.482+.007*t**4,z-.018],[x,y+.024,z-.023],
   [x,y+.009,z-.014],[x,y,z],[x*.996,y-.002,z+.027]]
 })
 surface(paint,brow)
 const lower=steps(53,0,1,t=>{
  const [x,y,z]=aperture(t,0)
  return [[x*.997,y+.002,z+.058],[x,y,z],[x,y-.006,z-.011],
   [x,.135+.014*t*t,z-.009],[x*.992,.124,z+.011],[x*.976,.119,z+.166]]
 })
 surface(paint,lower)
 const skirt=lower.at(-1),top=brow.at(-1),join=section(hook)
 const corner=[...skirt.slice(1,5).reverse(),...shapeAt.slice(1,-1),...top.slice(0,6).reverse()]
 // The inner bend is most visible in profile. Keep a continuous edge along
 // the headlight, fender and bottom lip while rolling the wall outwards.
 const shoulder=corner.map(([x,y,z],i)=>{
  const q=i/(corner.length-1)
  const k=17-8*(.6*q+.4*sat(y,.124,.542)),j=Math.min(16,Math.floor(k))
  const end=join[j].map((v,h)=>mix(v,join[j+1][h],k-j))
  return steps(24,0,1,t=>{
   if(q===1)return section(mix(nose,hook,t))[9]
   const a=mix(z,hook,t),w=shape(a)[1]
   const x1=mix(Math.abs(x),w,1-(1-t)**2.66)
   const y1=mix(y,end[1],t*(.63+.37*t))
   const side=mix(x1,Math.abs(end[0]),sat(t,.024,1))
   return P(side+Math.sin(pi*q)*.005*Math.sin(pi*t),y1,a)
  })
 })
 surface(paint,shoulder)
 surface(carbon,shoulder[0].map(([x,y,z])=>[[x,y,z],[x+s*.011,.12,z-.011],[x-s*.122,.117,z+.002]]))
 // Curved fins split the side passages from the honeycomb core.
 const blade=steps(28,0,1,t=>{
  const x=.785-.128*t,y=.181+.274*t
  const z=-2.253-.051*t-.046*t*t
  return [P(x-.054,y,z+.088),P(x-.048,y,z+.029),P(x-.026,y,z+.005),
   P(x+.008,y,z-.005),P(x+.025,y,z+.009),P(x+.036,y,z+.075)]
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
  const x=.94*t,z=-2.382+.279*t**12
  return [P(x,.142,z+.226),P(x,.129,z+.004),P(x,.102,z-.002),P(x,.094,z+.09),P(x,.114,z+.264)]
 })
 surface(carbon,splitter)
 facet(shell,carbon,splitter.at(-1))
 surface(carbon,steps(21,hook-.043,front-arch,z=>{
  const w=shape(z)[1]
  return [P(w-.007,.175,z),P(w+.005,.139,z),P(w+.008,.121,z),P(w-.19,.112,z)]
 }))
}

// The light strip follows the front lip of the lens, with the cooling
// passage tucked into the trailing corner over the top of the wing.
export function f8Headlights({shell,kit,m,ink,hood,surface,line,mix}){
 const {steps,std,hoop,pod}=kit
 const {chrome,metal,glass,white}=m
 const pi=Math.PI
 const at=(u,v,h=0)=>{
  const x=mix(.605+.236*u,.636+.224*u,v)
  const back=-2.218+.155*u-.019*Math.sin(pi*u)
  const forward=-2.324+.089*u**1.29+.014*(1-u)**12
  const z=mix(forward,back,v)
  const [a,b]=hood(x,z,0)
  return [a,b+h+.004+.003*Math.sin(pi*u),z]
 }
 const shape=fn=>steps(31,0,1,u=>steps(12,0,1,v=>fn(u,v)))
 const dark=std('#17202b',.392,.222,{side:T.DoubleSide})
 const smoke=std('#8092a1',.252,.11,{side:T.DoubleSide,transparent:true,opacity:.293,depthWrite:false})
 smoke.name='lens cover'
 const back=shape((u,v)=>at(u,v,.003))
 surface(dark,back)
 const canopy=shape((u,v)=>{
  const roll=Math.pow(Math.max(0,Math.sin(pi*u)*Math.sin(pi*v)),.537)
  const [x,y,z]=at(u,v,.013+.023*roll)
  return [x,y,z-.003-.015*roll]
 })
 surface(smoke,canopy)
 for(const edge of [0,12]){
  const path=canopy.map(row=>row[edge])
  surface(ink,path.map(([x,y,z],i)=>[[x,y,z],back[i][edge],[x,y-.027,z+.003]]))
  line(ink,path,.0039)
 }
 for(const n of [0,31]){
  const path=canopy[n]
  surface(ink,path.map(([x,y,z],i)=>[[x,y,z],back[n][i],[x,y-.027,z]]))
  line(ink,path,.0044)
 }
 // Three low reflectors, each with a polished inner rim and recessed lamp.
 const beam=steps(32,.09,.941,u=>[at(u,.216,.006),at(u,.457,.013),at(u,.749,.014),at(u,.91,.006)])
 surface(metal,beam)
 for(const [u,r] of [[.225,.0185],[.488,.0235],[.767,.024]]){
  const [x,y,z]=at(u,.568,.014)
  const h=.593
  pod(shell,chrome,x,y,z,r+.003,.011,r+.005)
  hoop(shell,chrome,x,y+.006,z-.01,r-.001,.0035,h)
  const l=pod(shell,glass,x,y+.007,z-.011,r-.003,r-.003,.01)
  l.rotation.x=h
  pod(shell,white,x,y+.012,z-.02,.006,.004,.005)
 }
 const drl=steps(34,.035,.951,u=>{
  const [x,y,z]=at(u,.035,.013)
  return [x,y,z-.007]
 })
 line(ink,drl.map(([x,y,z])=>[x,y-.002,z+.005]),.013)
 line(chrome,drl,.0102)
 line(white,drl.map(([x,y,z])=>[x,y+.002,z-.009]),.0089)
 const channel=steps(27,0,1,t=>{
  const start=at(.598,1),end=at(1,1)
  const a=hood(mix(Math.abs(start[0]),.823,t),mix(start[2],-1.81,t),.004)
  const b=hood(mix(Math.abs(end[0]),.893,t),mix(end[2],-1.843,t),.005)
  const x=mix(Math.abs(a[0]),Math.abs(b[0]),.5)
  return [a,hood(x,mix(a[2],b[2],.5),.007),b]
 })
 surface(ink,channel)
 for(const edge of [0,2])line(m.trim,channel.map(r=>r[edge]),.004)
 return drl
}
