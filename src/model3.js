import {ExtrudeGeometry} from 'three'
import {teslaBadge} from './insignia.js'
import {tesla} from './tesla-body.js'

export const model3=(body,m,kit)=>tesla(body,m,kit,false,highland)
// Project the long lens across the shut line between the bumper and
// front quarter. Keeping a short list of triangles per column lets us use
// the exact bevelled surface even where it bends around the wheel opening.
function wrapLamp(panels,side){
 const strips=Array.from({length:83},()=>[])
 const column=a=>Math.floor((a+1.853)*80)
 for(const {geometry} of panels){
  const pos=geometry.attributes.position,indices=geometry.index.array
  const point=i=>{
   const x=pos.getX(i)*side,y=pos.getY(i),z=pos.getZ(i)
   return [x+z,y+.28*(z-x),x]
  }
  for(let j=0;j<indices.length;j+=3){
   const [a,b,c]=point(indices[j]),[d,e,f]=point(indices[j+1]),[g,h,i]=point(indices[j+2])
   if(Math.max(b,e,h)<-.264||Math.min(b,e,h)>.037)continue
   const lo=Math.max(0,column(Math.min(a,d,g))),hi=Math.min(strips.length-1,column(Math.max(a,d,g)))
   const det=(d-a)*(h-b)-(g-a)*(e-b)
   if(lo>hi||Math.abs(det)<1e-11)continue
   const triangle=[a,b,c,(h-b)/det,(a-g)/det,(b-e)/det,(d-a)/det,f-c,i-c]
   for(let k=lo;k<=hi;k++)strips[k].push(triangle)
  }
 }
 return (u,v)=>{
  let depth=-Infinity
  for(const [a,b,c,k,l,m,n,r,t] of strips[column(u)]){
   const y=k*(u-a)+l*(v-b),z=m*(u-a)+n*(v-b)
   if(y>=-.004&&z>=-.004&&y+z<=1.004)depth=Math.max(depth,c+r*y+t*z)
  }
  if(!Number.isFinite(depth))throw Error('Headlamp outside fender at '+u+', '+v)
  return depth
 }
}

function highland({shell,running,optics,lightPanels,storage,stop,reflector,charge,silk,seam,m,kit,line,surf,run,s,nose,tail}){
 const {paint,vent,metal,trim,white,chrome}=m
 const {steps}=kit
 const face=nose.at,back=tail.at
 const {hood}=nose
 // Lower seam, outside edge of the reflector and glass in an oblique
 // projection. Continue the same curve around onto the side of the wing.
 const project=wrapLamp(lightPanels,s)
 const section=[
  [0,-.16,-.16],[.086,-.174,-.127],[.237,-.192,-.083],
  [.416,-.206,-.063],[.583,-.195,-.049],[.694,-.176,-.046],
  [.809,-.144,-.042],[.923,-.078,-.035],[1,-.023,-.023]
 ]
 const station=(u,r)=>{
  const [,low,high]=kit.sample(section,u)
  return [-1.778+u*.893,low+(high-low)*r]
 }
 // Fair the reflector across the sharp ridge of the bumper. Curvature
 // changes gradually across the lens, which must stay outside the paint.
 const count=78,bands=22
 const base=steps(count,0,1,u=>steps(bands,0,1,r=>project(...station(u,r))))
 let outer=base
 for(let k=0;k<16;k++){
  const next=outer.map((row,i)=>row.map((x,j)=>{
   if(!i||i===count)return x
   const avg=(outer[i-1][j]+outer[i+1][j]+row[Math.max(j-1,0)]+row[Math.min(j+1,bands)])*.25
   return Math.max(avg,base[i][j])
  }))
  outer=next
 }
 const optic=(u,r,off)=>{
  const [a,b]=station(u,r)
  const i=Math.min(count-1,Math.floor(u*count)),j=Math.min(bands-1,Math.floor(r*bands))
  const at=row=>row[j]+(row[j+1]-row[j])*(r*bands-j)
  const t=u*count-i,x=at(outer[i])*(1-t)+at(outer[i+1])*t+.66*off,z=a-x
  return [s*x,b+.28*(x-z),z]
 }
 const lens=steps(count,0,1,u=>steps(bands,0,1,r=>{
  const roll=Math.max(0,Math.sin(u*Math.PI)*Math.sin(r*Math.PI))**.586
  return optic(u,r,.0063+.021*roll)
 }))
 const backing=steps(count,0,1,u=>steps(bands,0,1,r=>optic(u,r,.0046)))
 vent.name='intake and lamp liner'
 surf(vent,backing)
 surf(optics.smoke,lens)
 for(const k of [0,-1]){
  const edge=lens.map(row=>row.at(k))
  surf(silk,edge.map(([x,y,z])=>[[x,y,z],[x-s*.008,y-.00448,z+.008]]))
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
  const r=.236+.316*(1-u)**5+.382*u**6,t=Math.sin(u*Math.PI)**.524
  return [optic(u,r+.062,.006),optic(u,r+.038,.007+.005*t),
   optic(u,r,.007+.006*t),optic(u,r-.045,.007+.003*t),optic(u,r-.061,.005)]
 })
 surf(metal,guide.map(row=>row.slice(0,2)))
 surf(running,guide.map(row=>row.slice(1,4)))
 surf(chrome,guide.map(row=>row.slice(3)))
 const drl=guide.map(row=>row[2])
 line(running,drl,.004,47)
 // The return of the grille is deeper than its three curved horizontal
 // slats. Each end rounds over before meeting the painted chin.
 const edge=t=>.181+.007*t**6
 const top=t=>.209+.065*Math.sqrt(Math.max(0,1-t**7))-.003*t*t
 const centre=t=>edge(t)+.021*t**11
 const grille=steps(64,0,Math.PI/2,a=>{
  const t=Math.sin(a),u=.555*t,h=top(t),b=centre(t)
  return [face(u,h+.001,.001),face(u,h,.009),face(u,h-.004,.013),
   ...steps(11,0,1,r=>face(u,h-.006-(h-b-.01)*r,.006)),
   face(u,b,.014),face(u,b-.002,.011),face(u,b-.005,.003)]
 })
 surf(vent,grille)
 for(const j of [2,grille[0].length-3])line(silk,grille.map(a=>a[j]),.0034)
 for(let j=0;j<3;j++){
  const points=steps(53,0,[.991,.937,.808][j],t=>{
   const h=.194+j*.024+.007*t*t
   return [face(.555*t,h+.003,.007),face(.555*t,h+.002,.014),
    face(.555*t,h-.002,.014),face(.555*t,h-.007,.011)]
  })
  surf(trim,points)
  line(metal,points.map(a=>a[2]),.0012)
 }
 for(let j=0;j<9;j++){
  const u=(j+.5)/9
  line(trim,steps(12,edge(u)+.005,top(u)-.005,y=>face(.555*u,y,.01)),.0024)
 }
 if(s===-1){
  // Flush circular tow-eye cover in the driver's half of the bumper.
  const cover=steps(44,0,Math.PI*2,a=>{
   const point=(r,d)=>face(.409+r*Math.cos(a),.432+r*Math.sin(a),d)
   return [point(.035,.001),point(.033,.0021),point(.031,.0009),
    point(.03,.0021),point(.026,.0028),point(.019,.0029),point(.01,.003),point(0,.003)]
  })
  surf(seam,cover.map(row=>row.slice(0,3)))
  surf(paint,cover.map(row=>row.slice(2)))
 }
 if(s===1){
  // Two stamped pieces. Sample the crown beneath each vertex so the stem
  // and the chamfered cap stay flush even in a close-up at grazing angle.
  const mark=new ExtrudeGeometry(teslaBadge(),{curveSegments:7,bevelSegments:2,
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
