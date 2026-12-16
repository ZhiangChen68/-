import * as T from 'three'
import {grille,shareEdge} from './automotive.js'
import {horse} from './insignia.js'

// The enamel insert sits on the curved leading edge of the bonnet. Offset
// each sample from that surface so the horse remains visible in profile.
function shield(shell,kit,profile){
 const map=kit.texture(160,208,c=>{
  c.fillStyle='#171511';c.fillRect(0,0,160,208)
  c.fillStyle='#ffcd10';c.fillRect(6,6,148,196)
  for(const [i,tone] of ['#17834c','#fff','#d32229'].entries()){
   c.fillStyle=tone;c.fillRect(6+49*i,6,50,21)
  }
  c.translate(80,111);c.scale(2.04,2.14)
  horse(c,'#0c0f16')
 })
 const uv=[]
 const body=kit.steps(20,0,1,t=>{
  const y=.495+.037*t
  let i=0
  while(i<profile.length-2&&profile[i+1][1]>y)i++
  const [,h,z]=profile[i],[,h2,z2]=profile[i+1]
  const depth=T.MathUtils.lerp(z,z2,(y-h)/(h2-h))
  return kit.steps(6,0,1,u=>{
   uv.push(u,t)
   return [.0175-.035*u,y,depth-.0024]
  })
 })
 const badge=kit.loft(shell,kit.std('#ffffff',.216,.271,{map,side:T.DoubleSide}),body)
 badge.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 badge.name='nose emblem'
}

// Split the central outlet from the bonnet itself. The lip, channel sides
// and flared ramp use the actual perimeter vertices so there is no overlay.
export function f8Duct({surface,paint,liner,carbon,bonnet,rows}){
 const start=16,end=25,cols=rows[0].length
 const g=bonnet.geometry,index=g.index,remain=[]
 for(let i=0;i<index.count;i+=6){
  const j=index.getX(i),row=Math.floor(j/cols)
  if(row>=start&&row<end&&j%cols<2)continue
  for(let k=i;k<i+6;k++)remain.push(index.getX(k))
 }
 g.setIndex(remain)
 const inside=rows.slice(start,end+1).map((edge,i)=>{
  const t=i/(end-start)
  return edge.slice(0,3).map(([x,y,z])=>[x*(.989+.011*t),y-.077*(1-t)**.72,z])
 })
 const nose=rows[start].slice(0,3).map(([x,y,z],i)=>[
  [x,y,z],[x,y-.004,z+.005],[x*.997,y-.011,z+.007],
  [x*.996,y-.025,z+.005],inside[0][i]])
 surface(paint,nose.map(row=>row.slice(0,3)))
 surface(carbon,nose.map(row=>row.slice(2)))
 surface(liner,inside.slice(0,6))
 surface(paint,inside.slice(5))
 surface(carbon,inside.map((row,i)=>[rows[i+start][2],row[2]]))
}

// The splitter and fascia reach further forward than the intakes. The
// perimeter of each aperture rolls back into a recessed radiator housing.
export function f8Nose({shell,kit,m,carbon,surface,line,P,s,mix,sat,section,hook,hood,nose,bonnet,quarter,flankEdge}){
 const {steps,facet,std,led}=kit
 const {paint}=m
 const dark=led(0x050709,{side:T.DoubleSide})
 const shadow=std(0x10131a,.041,.87,{side:T.DoubleSide,envMapIntensity:.21})
 const screen=std(0x2b2c30,.39,.41,{side:T.DoubleSide,emissive:0x060608})
 const pi=Math.PI
 function aperture(t,v){
  const x=t*(.883-.018*v+.005*Math.sin(v*pi))-.025*t**12*(2*v-1)**4
  const low=.159+.055*t**3+.034*t**16
  const high=.444+.031*t**5-.026*t**21
  const y=mix(low,high,v)
  const cut=(.048+.109*(1-v))*Math.sin(Math.PI*v)**.69
  const z=-2.35+.014*v+.029*t*t+(.066*(1-v)+cut)*t**3.5
  return P(x,y,z)
 }
 function throat(t,v,step=0){
  const [x,y,z]=aperture(t,v)
  return [x*.967,y+.014*(1-2*v),mix(z,-2.136+.125*t**4,.827)+step]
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
 // Bend a single painted edge over the grille. The outermost station
 // shares the knot at which the front wing meets the bonnet.
 const edge=section(nose).slice(0,10)
 const stations=steps(54,0,1,t=>t)
 for(const p of edge.slice(1,-1)){
  const t=p[0]/edge[9][0]
  stations[Math.round(t*54)]=t
 }
 const brow=stations.map(t=>{
  const [x,y,z]=aperture(t,1)
  const foot=hood(Math.abs(edge[9][0])*t,nose,0),h=foot[1]
  const lead=-2.362+.018*t*t
  return [foot,[mix(foot[0],x,.39),mix(h,y,.135),mix(nose,lead,.546)],
   [mix(foot[0],x,.724),mix(h,y,.338),mix(nose,lead,.896)],[x,mix(y,h,.329),lead],
   [x,y+.008,mix(lead,z,.343)],[x,y,z],[x*.996,y-.002,z+.027]]
 })
 if(s===1)shield(shell,kit,brow[0])
 const face=surface(paint,brow)
 shareEdge(bonnet,Array.from({length:10},(_,i)=>i),face,brow.map((row,i)=>i*row.length))
 const lower=steps(54,0,1,t=>{
  const [x,y,z]=aperture(t,0)
  return [[x*.997,y+.002,z+.058],[x,y,z],[x,y-.009,z-.012],
   [x,.134+.019*t*t,z-.011],[x*.992,.12+.004*t*t,z+.011],[x*.976,.119,z+.166]]
 })
 surface(paint,lower)
 const skirt=lower.at(-1),top=brow.at(-1)
 const corner=[...skirt.slice(1,5).reverse(),...shapeAt.slice(1,-1),...top.slice(0,6).reverse()]
 const route=[17,16.445,16,15.73,15.477,15,14.55,14,13.789,13.621,13.481,13.286,13.14,13,
  12.808,12.628,12.446,12.248,12,11.6,11,10.556,10,9.76,9.38,9]
 // Each row tracks a longitudinal body curve plus a small displacement for
 // the mouth of the intake. The displacement fades to zero at the fender.
 const wing=steps(29,nose,hook,section)
 const shoulder=corner.map((p,i)=>{
  const k=route[i],j=Math.floor(k)
  const at=profile=>profile[j].map((v,n)=>mix(v,profile[j+1][n],k-j))
  const first=at(wing[0])
  const roll=sat(i,0,5)*(1-sat(i,20,25))
  return wing.map((row,n)=>{
   const t=n/(wing.length-1),q=at(row)
   const dx=(p[0]-first[0])*(1-t)**2.838
   const dy=(p[1]-first[1])*(1-t)**1.385
   const dz=(p[2]-first[2])*(1-t)**1.056
   return [q[0]+dx+s*.016*roll*Math.sin(pi*t)**1.45,q[1]+dy,q[2]+dz]
  })
 })
 const wall=surface(paint,shoulder),cols=wing.length
 // At the three-way junction the fender and the intake wall reference the
 // same upper bonnet edge. Resolve it before welding the wall to both.
 const lastRow=(wing.length-1)*10
 shareEdge(bonnet,edge.map((p,i)=>lastRow+i),quarter.skin,quarter.front.slice(0,12))
 shareEdge(quarter.skin,quarter.front,wall,shoulder.map((r,i)=>(i+1)*cols-1),8)
 shareEdge(bonnet,wing.map((r,i)=>10*i+9),wall,wing.map((r,i)=>cols*(shoulder.length-1)+i))
 shareEdge(face,top.map((p,i)=>(brow.length-1)*top.length+i),wall,top.slice(0,6).map((p,i)=>(shoulder.length-i-1)*cols))
 // Curved fins split the side passages from the honeycomb core.
 const blade=steps(28,0,1,t=>{
  const x=.805-.122*t,y=.217+.241*t
  const z=-2.185-.062*t-.095*t*t
  const v=.618+.382*t**1.3
  return [P(x-.054*v,y,z+.088),P(x-.048*v,y,z+.029),P(x-.026*v,y,z+.005),
   P(x+.008*v,y,z-.005),P(x+.025*v,y,z+.009),P(x+.036*v,y,z+.075)]
 })
 surface(paint,blade)
 for(const row of [blade[0],blade.at(-1)])facet(shell,paint,row)
 line(carbon,blade.map(r=>r[0]),.005)
 // The small transverse aerofoil and two oblique strakes carry the plate
 // between the two main openings, with a dark return under each end.
 surface(carbon,steps(24,0,1,t=>{
  const x=.148+.104*t,y=.165+.109*t,z=-2.349+.037*t
  return [P(x,y,z),P(x+.006,y-.006,z+.005),P(x+.038,y-.006,z+.057),P(x+.119,y,z+.158)]
 }))
 const centre=steps(28,0,1,t=>{
  const x=.287*t,h=.285+.009*t**5,z=-2.36+.045*t**6
  return [P(x,h+.027,-2.205),P(x,h+.024,z+.043),P(x,h+.019,z+.005),
   P(x,h+.012,z),P(x,h-.006,z+.003),P(x,h-.011,z+.018),P(x,h-.014,z+.124)]
 })
 surface(paint,centre.map(r=>r.slice(0,5)))
 surface(carbon,centre.map(r=>r.slice(4)))
 facet(shell,carbon,centre.at(-1))
 // Continuous return from the centre of the splitter into the wheel opening.
 const profile=([x,h,z],angle,d)=>{
  const tip=Math.sin(angle),forward=Math.cos(angle)
  const q=(amount,y)=>[x+s*tip*amount,h+y,z-forward*amount]
  return [q(-.095,.013),q(-.021,.005),q(0,.003),q(d-.004,-.002),
   q(d,-.006),q(d,-.014),q(d-.021,-.024),q(-.145,-.023)]
 }
 const splitter=lower.map((r,i)=>profile(r[4],.636*i/54,.04825-.01125*(i/54)**6))
 for(const [i,p] of shoulder[0].entries()){
  if(!i)continue
  const u=i/(cols-1)
  splitter.push(profile(p,mix(.636,1.449,sat(u,0,.791)),mix(.037,.014,u)))
 }
 for(const p of flankEdge.slice(1))splitter.push(profile(p,1.449,.014))
 surface(carbon,splitter)
 facet(shell,carbon,splitter.at(-1))
}

// The cover and each optical element have a common canted coordinate system.
// Moving a projector into the bowl never moves the perimeter of the lens.
export function f8Headlights({kit,m,ink,hood,surface,line,mix,running,beam}){
 const {steps,std}=kit
 const {chrome,metal,glass,trim}=m
 const pi=Math.PI
 const at=(u,v,h=0)=>{
  const x=mix(.59+.257*u,.63+.239*u,v)+.003*Math.sin(v*pi)
  const back=-2.208+.146*u-.018*Math.sin(pi*u)
  const forward=-2.326+.095*u**1.35+.008*(1-u)**12
  const z=mix(forward,back,v)
  const [a,b]=hood(x,z,0)
  const y=b+.005+.004*Math.sin(pi*u)
  return [a,y+.714*h,z-.774*h]
 }
 const dark=std('#071124',.366,.227,{side:T.DoubleSide})
 const smoke=std('#264368',.28,.102,{side:T.DoubleSide,transparent:true,opacity:.227,depthWrite:false,envMapIntensity:1.326})
 smoke.name='lens cover'
 const shape=fn=>steps(44,0,1,u=>steps(18,0,1,v=>fn(u,v)))
 const backing=shape((u,v)=>at(u,v,.001))
 surface(dark,backing)
 const cover=shape((u,v)=>{
  const roll=Math.max(0,Math.sin(pi*u)*Math.sin(pi*v))**.53
  return at(u,v,.008+.037*roll)
 })
 surface(smoke,cover)
 const seal=(rim,base)=>{
  surface(ink,rim.map(([x,y,z],i)=>[[x,y,z],base[i],[x,y-.022,z+.009]]))
  line(ink,rim,.0032)
 }
 for(const edge of [0,18])seal(cover.map(row=>row[edge]),backing.map(row=>row[edge]))
 for(const edge of [0,44])seal(cover[edge],backing[edge])
 // Recess the three projectors under the slanted blue-grey cover. The rolled
 // rims, bowls and inner lenses follow the hood curvature independently.
 const support=steps(33,.041,.964,u=>[at(u,.258,.002),at(u,.468,.004),at(u,.831,.006),at(u,.893,.002)])
 surface(trim,support)
 line(metal,support.map(r=>r[2]),.0018)
 for(const [u,width,height] of [[.224,.087,.157],[.492,.102,.156],[.764,.102,.147]]){
  const ring=(r,d)=>steps(26,0,2*pi,t=>{
   const a=u+width*r*Math.cos(t),b=.524+height*r*Math.sin(t)
   return at(a,b,d)
  })
  surface(ink,[ring(1.231,.001),ring(1.106,.011),ring(1,.016)])
  surface(chrome,[ring(1,.016),ring(.92,.017),ring(.884,.014)])
  surface(metal,[ring(.884,.014),ring(.681,.01),ring(.483,.012)])
  surface(glass,[ring(.68,.011),ring(.559,.017),ring(.387,.019)])
  surface(beam,[ring(.387,.019),ring(.22,.021),ring(0,.0215)])
 }
 const strip=steps(44,.043,.942,u=>{
  const v=.109,h=.053-.02*((u-.493)/.45)**6
  return [at(u,v-h-.033,.002),at(u,v-h-.017,.01),at(u,v-h,.013),
   at(u,v,.016),at(u,v+h,.013),at(u,v+h+.017,.009),at(u,v+h+.064,.002)]
 })
 surface(chrome,strip.map(a=>a.slice(0,3)))
 surface(running,strip.map(a=>a.slice(2,5)))
 surface(metal,strip.map(a=>a.slice(4)))
 const drl=steps(38,.047,.941,u=>at(u,.109,.023))
 // Dark outlet aft of the headlamp with a thin rolled rim and inset vanes.
 const channel=steps(32,0,1,t=>{
  const start=at(.625,1),end=at(1,1)
  const a=hood(mix(Math.abs(start[0]),.828,t),mix(start[2],-1.811,t),.006)
  const b=hood(mix(Math.abs(end[0]),.898,t),mix(end[2],-1.843,t),.007)
  return steps(9,0,1,v=>hood(Math.abs(mix(a[0],b[0],v)),mix(a[2],b[2],v),.004+.003*v))
 })
 surface(ink,channel)
 for(const edge of [0,9])line(trim,channel.map(r=>r[edge]),.004)
 for(const idx of [8,14,20,26])line(trim,channel[idx],.0026)
 return drl
}
