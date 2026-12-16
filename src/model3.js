import {Shape,ExtrudeGeometry} from 'three'
import {tesla} from './tesla-body.js'

export const model3=(body,m,kit)=>tesla(body,m,kit,false,highland)
function highland({shell,running,optics,storage,stop,reflector,charge,silk,seam,m,kit,line,surf,run,s,nose,tail}){
 const {paint,vent,metal,trim,white,chrome}=m
 const {steps}=kit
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
 const lens=steps(54,0,1,u=>steps(14,0,1,r=>{
  const roll=Math.max(0,Math.sin(u*Math.PI)*Math.sin(r*Math.PI))**.586
  return optic(u,r,.005+.024*roll)
 }))
 const backing=steps(54,0,1,u=>[0,.076,.31,.62,.793,.943,1].map(r=>optic(u,r,.003)))
 surf(vent,backing)
 surf(optics.smoke,lens)
 for(const k of [0,-1]){
  const edge=lens.map(row=>row.at(k))
  surf(silk,edge.map(([x,y,z])=>[[x,y,z],[x,y-.014,z]]))
  line(trim,edge,.003,56)
 }
 // The upper reflector and two optical elements share the rising fender.
 const brow=steps(36,.136,.943,u=>[
  optic(u,.94,.003),optic(u,.888,.009),optic(u,.805,.006)
 ])
 surf(silk,brow)
 line(metal,brow.map(row=>row[1]),.00145)
 for(const u of [.364,.582]){
  optics.projector(surf,(x,y,d)=>optic(u+.091*x,.551+.188*y,d+.003),u<.5)
 }
 const guide=steps(45,.04,.954,u=>{
  const r=.148+.424*u**5,t=Math.sin(u*Math.PI)**.524
  return [optic(u,r+.092,.006),optic(u,r+.061,.007+.005*t),
   optic(u,r,.007+.006*t),optic(u,r-.068,.007+.003*t),optic(u,r-.093,.004)]
 })
 surf(metal,guide.map(row=>row.slice(0,2)))
 surf(running,guide.map(row=>row.slice(1,4)))
 surf(chrome,guide.map(row=>row.slice(3)))
 const drl=guide.map(row=>row[2])
 line(running,drl,.004,47)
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
 line(metal,steps(34,0,.91,t=>face(t,.189+.031*t**4,.009)),.0038)
 if(s===1){
  // Two stamped pieces. Sample the crown beneath each vertex so the stem
  // and the chamfered cap stay flush even in a close-up at grazing angle.
  const arc=new Shape(),stem=new Shape()
  arc.moveTo(-48,33);arc.quadraticCurveTo(0,52,48,33)
  arc.lineTo(46,28);arc.quadraticCurveTo(0,46,-46,28);arc.closePath()
  stem.moveTo(0,24);stem.lineTo(7,34)
  stem.quadraticCurveTo(25,33,45,26);stem.lineTo(36,17)
  stem.bezierCurveTo(35,23,28,24,8,23);stem.lineTo(0,-46)
  stem.lineTo(-8,23);stem.bezierCurveTo(-28,24,-35,23,-36,17)
  stem.lineTo(-45,26);stem.quadraticCurveTo(-25,33,-7,34);stem.closePath()
  const mark=new ExtrudeGeometry([arc,stem],{curveSegments:7,bevelSegments:2,
   depth:2.2,bevelSize:.36,bevelThickness:.45})
  const p=mark.attributes.position,cache=new Map()
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),v=p.getY(i),key=Math.abs(x)+'/'+v
   if(!cache.has(key))cache.set(key,hood(Math.abs(x)*.001075,.554+v*.00303))
   const [w,y,z]=cache.get(key)
   p.setXYZ(i,Math.sign(x)*Math.abs(w),y+.00291-p.getZ(i)*.001,z)
  }
  mark.computeVertexNormals()
  kit.mesh(storage.lid,mark,chrome)
 }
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
 // A wider outer arc joins two tapered emitters. Each luminous strip
 // has its own rolled red border below a continuous lens.
 const strip=(x,y,w,h)=>{
  const at=(u,d)=>back(x+w*u,y+h*u,d)
  return [at(-1.36,.013),at(-1,.022),at(-.775,.026),at(0,.027),
   at(.775,.026),at(1,.022),at(1.36,.014)]
 }
 const cTop=steps(31,.391,.801,(t,i)=>strip(t,upper(t)-.014,0,.006+.007*Math.min(i/11,1)))
 const hi=upper(.801)-.014,lo=lower(.801)+.017
 const corner=steps(34,Math.PI/2,-Math.PI/2,a=>{
  const u=Math.cos(a),v=Math.sin(a)
  return strip(.801+.058*u,(hi+lo)/2+(hi-lo)/2*v,.021*u,.013*v)
 })
 const cBottom=steps(21,.801,.548,(t,i)=>strip(t,lower(t)+.017,0,-.013+.003*(i/21)**4))
 const tailPath=[...cTop,...corner.slice(1,-1),...cBottom]
 surf(reflector,tailPath.map(row=>row.slice(0,3)))
 surf(stop,tailPath.map(row=>row.slice(2,5)))
 surf(reflector,tailPath.map(row=>row.slice(4)))
 surf(optics.smoke,tailPath.map(row=>row.map(([x,y,z],i)=>{
  const d=.002+.003*Math.sin(Math.PI*i/6)
  return [x+s*d*.47,y,z+d]
 })))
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
 line(seam,[tail.side(1.841,1.002,.004),tail.side(1.649,1.029,.003),
  tail.side(1.523,1.056,.001)],.0023)
 // The bumper shut line curves forward to meet the rear wheel arch.
 line(seam,[tail.side(2.052,.907,.003),tail.side(2.011,.715,.002),
  tail.side(1.993,.628,.003),tail.side(1.935,.611,.003),tail.side(1.768,.598,.002)],.0025)
 // A satin rear diffuser wraps from the centre under the rear shoulders.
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
}
