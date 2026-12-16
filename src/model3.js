import {tesla} from './tesla-body.js'

export const model3=(body,m,kit)=>tesla(body,m,kit,false,highland)
function highland({shell,running,storage,stop,reflector,charge,silk,seam,m,kit,line,surf,run,s,nose,tail}){
 const {paint,vent,metal,trim,white,chrome}=m
 const {box,badge,steps,facet}=kit
 const face=nose.at,back=tail.at
 const {hood}=nose
 // Both edges start on the fender side of the lid seam. The light guide
 // runs parallel to the lower edge, then sweeps up to the outer point.
 const optic=(u,r,off)=>{
  const band=Math.sin(Math.PI*u)**.609
  const v=.041+.053*u+.598*u**5+band*r*(.589+.134*u)
  const start=nose.sideLine(v)
  return hood(start+.002+(.987-start)*u,v,off)
 }
 const lens=steps(53,0,1,u=>[
  optic(u,1,.003),optic(u,.962,.006),optic(u,.798,.009),optic(u,.397,.011),
  optic(u,.08,.006),optic(u,0,.003)
 ])
 surf(silk,lens)
 line(vent,lens.map(a=>a[0]),.0039,54)
 line(trim,lens.map(a=>a.at(-1)),.0037,54)
 // Dark internal eyebrows and paired collimators sit under a single cover.
 for(const t of [.382,.59]){
  const opticRow=steps(21,t-.086,t+.086,(u,i)=>{
   const y=Math.sin(i*Math.PI/21)**.464
   return [optic(u,.571-.178*y,.0113),optic(u,.571+.194*y,.0118)]
  })
  surf(m.glass,opticRow)
  line(metal,opticRow.map(row=>row[1]),.0018,21)
  line(white,steps(8,t-.043,t+.043,u=>optic(u,.559,.0138)),.0029)
 }
 const guide=steps(45,.039,.962,u=>{
  const r=.148+.48*u**5
  return [optic(u,r+.068,.013),optic(u,r,.015),optic(u,r-.089,.013)]
 })
 surf(running,guide)
 const drl=guide.map(row=>row[1])
 line(running,drl,.0053,47)
 line(chrome,guide.map(row=>row[2]),.0021,47)
 // Distinct lower lip, rolled intake edges and a short rising cheek crease.
 run(paint,0,1,46,t=>{
  const u=t*.986,h=.327+.087*u**4,v=1-t**4
  return [face(u,h+.079,.001),face(u,h+.032,.007*v),face(u,h,.014*v),face(u,h-.018,.008*v),face(u,h-.039,.001)]
 })
 run(vent,0,1,38,t=>[
  face(.446*t,.285-.018*t**4,.004),face(.53*t,.274-.066*t**8,.013),
  face(.558*t,.202-.011*t**6,.013),face(.576*t,.18,.011)
 ])
 for(let j=0;j<3;j++)line(trim,steps(24,0,.535-j*.037,t=>face(t,.199+.025*j,.019)),.0036)
 for(let j=1;j<=7;j++)line(trim,steps(9,0,1,u=>face(.064*j,.186+.073*u,.018)),.0021)
 run(trim,0,1,44,t=>[
  face(t,.187+.038*t**6,.004),face(t,.16+.017*t**6,.016),face(t,.148,.013),face(t,.139,-.007)
 ])
 line(metal,steps(34,0,.91,t=>face(t,.189+.031*t**4,.009)),.0038)
 if(s===1){
  // Sunk into the same crown as the centre of the bonnet.
  const mark=(x,v,h=.004)=>{const [,y,z]=hood(Math.abs(x),.563+v,h);return [x,y,z]}
  for(const d of [-1,1]){
   facet(storage.lid,chrome,[mark(0,.061),mark(.046*d,.037),mark(.038*d,.016),mark(.008*d,.023),mark(.004*d,-.091),mark(0,-.122)])
   kit.rail(storage.lid,chrome,[mark(0,.078),mark(.031*d,.072),mark(.046*d,.055)],.0021)
  }
  // The backing meets the peak of the curved bumper. Neither plate floats
  // when viewed from the side or from the driver's free orbit camera.
  box(shell,vent,0,.386,-2.324,.463,.145,.072)
  badge(shell,0,.386,-2.363,.447,.132,'沪A·D38013','#abdcb7','#122739',Math.PI).name='frontLicense'
 }
 // Lip and the inset seam of the boot lid across the full width of the car.
 const lip=steps(47,0,1,t=>{
  const u=.951*t,h=tail.top(u),f=1-t**5
  return [tail.hood(u,.461,.002),tail.hood(u,.117,.007*f),back(u,h,.046*f),
   back(u,h-.009,.045*f),back(u,h-.046,.007*f),back(u,h-.072,.002)]
 })
 surf(paint,lip)
 line(seam,lip.map(row=>row.at(-1)),.0036)
 // Each C-shaped lamp follows a single curved lens, from the inner point
 // across the black bridge to the red marker under the outer edge.
 const upper=t=>.925+.036*t+.007*t**4
 const lower=t=>.822+.017*t-.01*t**3
 const light=steps(38,.356,1,(t,i)=>{
  const y=upper(t),b=lower(t)
  const low=y+(b-y)*Math.min(1,i/9)
  return [back(t,y+.008,.005),back(t,y-.004,.012),back(t,(low+y)*.5,.018),back(t,low,.013)]
 })
 const side=steps(16,tail.limit,1.841,(q,i)=>{
  const a=i/16
  return [tail.side(q,.976+.026*a,.004),tail.side(q,.958+.044*a,.009),
   tail.side(q,.91+.092*a,.011),tail.side(q,.829+.173*a,.007)]
 })
 const lamp=[...light,...side.slice(1)]
 surf(silk,lamp)
 line(seam,lamp.map(row=>row[0]),.004,61)
 line(vent,lamp.map(row=>row[3]),.0051,57)
 const cTop=steps(29,.375,.827,t=>back(t,upper(t)-.012,.02))
 const corner=[back(.853,.938,.023),back(.864,.921,.024),back(.865,.892,.025),back(.858,.863,.026),back(.851,.85,.026)]
 const cBottom=steps(22,.827,.54,t=>back(t,lower(t)+.017,.025))
 const tailPath=[...cTop,...corner,...cBottom]
 line(reflector,tailPath,.013,59)
 line(stop,tailPath.map(([x,y,z])=>[x+s*.002,y,z+.006]),.0096,59)
 const returnPath=[back(.477,.905,.025),back(.66,.91,.024),back(.775,.914,.024),
  back(.807,.906,.023),back(.814,.889,.023),back(.814,.857,.026)]
 line(chrome,returnPath,.0068)
 line(white,returnPath.map(([x,y,z])=>[x+.001*s,y,z+.002]),.0046)
 // The outer lens is a reflector that narrows into the quarter panel.
 const tab=steps(19,0,1,t=>{
  const z=tail.limit-.156*t,u=.942+.011*t
  return [tail.side(z,u,.016),tail.side(z,u-.042*(1-t**3),.016)]
 })
 surf(reflector,tab)
 line(reflector,steps(11,.92,1,t=>back(t,.922+.009*t,.015)),.008)
 kit.signals(shell,s,drl.slice(2,-1).map(([x,y,z])=>[x,y+.005,z-.002]),
  steps(19,.571,.822,t=>back(t,lower(t)+.018,.043)),steps(13,.466,.633,t=>back(t,.911,.028)))
 line(seam,[back(.553,.828,.006),back(.524,.73,.006),back(.51,.648,.006),
  back(.462,.61,.006),...steps(14,.393,0,t=>back(t,.601-.004*t,.006))],.003)
 line(seam,[tail.side(1.841,1.002,.004),tail.side(1.649,1.03,.003),
  tail.side(1.523,1.056,.001)],.0023)
 // The bumper shut line curves forward to meet the rear wheel arch.
 line(seam,[tail.side(2.052,.907,.003),tail.side(2.011,.715,.002),
  tail.side(1.993,.628,.003),tail.side(1.935,.611,.003),tail.side(1.768,.598,.002)],.0025)
 // A satin rear diffuser wraps from the centre under the rear shoulders.
 run(trim,0,1,40,t=>[back(t,.166+.062*t**5,.006),back(t,.151,.011),back(t,.137,.007)])
 const valance=steps(42,0,1,k=>{
  const t=.889*k,h=.343-.191*k**8
  return [back(t,h+.016,.002),back(t,h+.005,.014),back(t,h-.011,.026),
   back(t,.178+.027*(1-k),.032),back(t,.149,.011),back(t,.138,-.024)]
 })
 surf(trim,valance)
 line(silk,valance.map(a=>a[2]),.0075)
 run(vent,0,1,31,k=>{
  const t=.751*k
  return [back(t,.288-.091*k**5,.029),back(t,.239-.053*k**5,.041),back(t,.181,.033)]
 })
 line(silk,steps(18,.436,.708,t=>back(t,.309-.21*t**8,.039)),.019)
 line(reflector,steps(18,.448,.697,t=>back(t,.309-.21*t**8,.054)),.0095)
 line(charge,steps(25,0,.612,t=>back(t,.222-.088*t**6,.044)),.006)
 if(s===1){
  const z=back(0,.705,.013)[2]
  box(shell,vent,0,.705,z,.477,.159,.054)
  badge(shell,0,.705,z+.028,.449,.132,'P J   •   M 3','#182434','#edf8ff')
  const name=badge(shell,0,.891,back(0,.891,.014)[2],.571,.046,'T   E   S   L   A','transparent','#f1f3f6')
  name.rotation.x=-.21;name.material.alphaTest=.19;name.material.transparent=true
 }
}
