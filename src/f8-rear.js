import * as T from 'three'
import {shareEdge} from './automotive.js'
import {meshScreen} from './mesh-screen.js'

// The body is cut all the way round each exhaust screen. The painted
// shoulder above the screen ends in a return lip underneath the lamps.
export function f8Rear(shell,m,kit,{carbon,ink,lamp,lens,flare,glows}){
 const {cyl,hoop,steps,facet,pod,bloom,sample,led,std}=kit
 const {paint,trim,metal,chrome,glass,red}=m
 const mesh=meshScreen(kit,shell,'#3b3d44',.006)
 const dark=led(0x06060a,{side:T.DoubleSide})
 const mask=std('#130f12',.13,.62,{side:T.DoubleSide,envMapIntensity:.14})
 const smoked=std('#3e292e',.36,.16,{side:T.DoubleSide,transparent:true,opacity:.336,depthWrite:false})
 const lensEdge=std('#c41323',.31,.139,{side:T.DoubleSide,emissive:0x310002})
 const pi=Math.PI,half=pi/2
 const exhaust=[
  [.374,.44,.44],[.412,.447,.459],[.49,.46,.526],[.571,.473,.568],
  [.731,.497,.596],[.809,.514,.613],[.856,.53,.639],
  [.874,.545,.673],[.889,.572,.73],[.901,.597,.749],
  [.913,.648,.724],[.917,.687,.687]
 ]
 return ({P,s,surface,line,mix,sat,hood,section,drl,tail,returnEdge,quarter,bumperJoint})=>{
  const edge=section(tail)
  const shoulder=Math.abs(edge[9][0])
  const fx=x=>x-.012*sat(x,.803,.917)
  const lip=steps(56,0,1,t=>{
   const x=fx(.917*t),z=2.384-.025*t*t-.038*t**8
   const y=.861-.023*t**5+.004*Math.sin(pi*t)
   const foot=hood(t*shoulder,tail,0)
   return [foot,P(mix(Math.abs(foot[0]),x,.44),foot[1]-.008,z-.141),P(x,mix(foot[1],y,.674)-.009,z-.079),
    P(x,y-.002,z-.019),P(x,y,z-.005),P(x,y-.012,z+.002),P(x,y-.049+.035*t**7,z-.003),
    P(x,y-.06+.037*t**7,z-.022+.008*t**7)]
  })
  const deck=surface(paint,lip)
  shareEdge(quarter.skin,quarter.border,deck,lip.map((r,i)=>i*r.length))
  // The third brake lamp follows the crown of the rear lip. Its return flange
  // overlaps the painted edge even when viewed parallel to the body.
  const highBrake=steps(34,0,1,t=>{
   const x=.213*t,z=2.384-.002*t*t,y=.851+.001*t*t,d=.011-.005*t**7
   return [P(x,y+d,z-.013),P(x,y+d,z+.005),P(x,y+d*.582,z+.009),
    P(x,y,z+.010),P(x,y-d*.582,z+.009),P(x,y-d,z+.004),P(x,y-d,z-.012)]
  })
  surface(lens,highBrake.map(r=>r.slice(0,3).reverse()))
  surface(lens,highBrake.map(r=>r.slice(4).reverse()))
  surface(lamp,highBrake.map(r=>r.slice(2,5).reverse()))
  facet(shell,lens,highBrake.at(-1))
  const row=(x,low,high,open)=>{
   const inner=1-sat(x,.228,.435)
   const lowerPlate=1-sat(x,.234,.338)
   const u=x/.917,b=2.366-.026*u*u,limit=sat(x,.838,.917)
   x=fx(x)
   const top=.805-.007*limit
   // A deep tray for the plate and a continuous return edge at each vent.
   const edgeHeight=mix(.553,high+.018,open)
   const tray=inner*.051
   const above=[
    P(x,top,b-.061),
    P(x,mix(edgeHeight,top,.824),b-.058),
    P(x,mix(edgeHeight,top,.491),b-.047),
    P(x,mix(edgeHeight,top,.267),b-.026),
    P(x,mix(edgeHeight,top,.119),b-.009),
    P(x,mix(edgeHeight,top,.041),b-.003),
    P(x,edgeHeight,b),
    P(x,mix(high,edgeHeight,.841),b-.006-tray*.5),
    P(x,mix(high,edgeHeight,.698),b-.012-tray*.819),
    P(x,mix(high,edgeHeight,.539),b-.017-tray*.676),
    P(x,high,b-.022*open-tray)]
   for(const p of above){
    const dist=Math.hypot(p[1]-.711,Math.min(Math.abs(x-.598),Math.abs(x-.774)))
    const cup=.087*(1-sat(dist,.077,.11))
    const bowl=.028*sat(Math.abs(x),.033,.439)*sat(p[1],.508,.738)
    p[2]=mix(p[2]-Math.max(cup,bowl),2.286+.013*(1-sat(p[1],.681,.79)),limit)
   }
   const below=[
    P(x,low,b-tray-.022*open),P(x,low-.004,b-tray-.005*open),P(x,low-.018,b-tray*.836),
    ...steps(5,0,1,t=>P(x,mix(low-.018,.393+.035*limit,t),b-mix(tray*.836,.032*lowerPlate,t))).slice(1),P(x,.351,b-.008-.036*lowerPlate),P(x,.319-.029*limit,b-.004),
    P(x,.231-.014*limit,b-.011),P(x,.152+.038*limit,b-.024)]
   for(const p of below)p[2]=mix(p[2],2.299+.023*(1-sat(p[1],.425,.678)),limit)
   return {above,below}
  }
  const center=steps(42,0,.374,x=>row(x,.44,.44,sat(x,.35,.463)))
  const wings=steps(78,.374,.917,x=>{
   const [,low,high]=sample(exhaust,x),k=sat(x,.35,.463)
   return row(x,low,Math.max(high,low),k)
  })
  const panels=[...center,...wings.slice(1)]
  surface(paint,panels.map(r=>r.above));surface(paint,panels.map(r=>r.below))
  const core=wings.map(({above,below})=>{
   const [x,y,z]=below[0],top=above.at(-1)
   return steps(9,0,1,v=>[x,mix(y,top[1],v),mix(z,top[2],v)-.02+.01*Math.sin(pi*v)])
  })
  mesh(core,s)
  for(const end of [0,1])surface(mask,wings.map((r,i)=>[end?r.above.at(-1):r.below[0],core[i].at(-end)]))
  surface(mask,panels.map(({above})=>{
   const [x,y,z]=above[0],q=Math.abs(x)/fx(.917)
   const bridge=sat(q,.528,.625)*(1-sat(q,.948,.99))
   const depth=2.36-.054*q**6-.073*bridge
   return [[x,y-.001,z],[x,y-.014+.014*q**8,z+.005],
    [x,.788+.009*q**6,depth-.019],[x,.797+.003*q**6,depth],[x,.812,depth-.016]]
  }))
  const outer=wings.at(-1)
  const perimeter=[...outer.below].reverse().concat(outer.above.slice(0,-1).reverse())
  const outline=lip.at(-1)
  perimeter.push(...outline.slice().reverse())
  // Register each existing profile knot on both sides of the junction.
  // Extra subdivisions on the flatter parts keep a smooth sweep at the tip.
  const keys=[17,16,15,14,13,12.788,12.573,12.361,12.156,12,11.931,11.88,11.83,11.801,11.78,
   11.731,11.661,11.579,11.476,11.342,11.19,11,10.943,10.877,10.808,10.71,10.589,10.335,10,9]
  const prev=section(tail-.001)
  const corner=perimeter.map(([x,y,z],i)=>{
   const k=keys[i],j=Math.floor(k)
   const target=edge[j].map((v,n)=>mix(v,edge[j+1][n],k-j))
   const roll=1-sat(i,20,29)
   const u=Math.abs(target[0]),a=Math.abs(x),outer=mix(a,u,.59)
   const p1=P(outer,y+.002*roll,z-.005*roll)
   const p2=target.map((v,n)=>v+(v-mix(prev[j][n],prev[j+1][n],k-j))*(z-tail)*495)
   return steps(21,0,1,t=>{
    const q=1-t
    return [x,y,z].map((v,n)=>q*q*q*v+3*q*t*(q*p1[n]+t*p2[n])+t*t*t*target[n])
   })
  })
  const bridge=surface(paint,corner)
  const cols=corner[0].length
  // Project the oblique shut line across the shoulder instead of letting the
  // crease follow an arbitrary tessellation row around the ducktail.
  const joint=steps(cols-2,cols-2,0,j=>{
   const height=([x,y,z])=>.761+.193*(z-tail)-y
   let k=0
   while(k<corner.length-2&&height(corner[k+1][j])>0)k++
   const a=corner[k][j],b=corner[k+1][j],u=height(a)/(height(a)-height(b))
   const [x,y,z]=a.map((v,i)=>mix(v,b[i],u))
   return [x+s*.0017,y,z+.0009]
  })
  line(ink,bumperJoint.concat(joint),.0016)
  shareEdge(quarter.skin,quarter.border,bridge,corner.map((r,i)=>(i+1)*cols-1),9)
  shareEdge(deck,outline.map((p,i)=>outline.length*(lip.length-1)+i),bridge,outline.map((p,i)=>(corner.length-1-i)*cols))
  // A single sweep along the exact lower edge of the quarter panel and the
  // bumper returns under the car. No overlapping shells at the two corners.
  const base=returnEdge.concat(corner[0].slice(0,-1).reverse())
  const turn=base.map(([x,y,z],i)=>{
   const t=sat(i,returnEdge.length-1,base.length-1)
   const point=(shift,h)=>[x+s*shift*Math.cos(half*t),h,z+shift*Math.sin(half*t)]
   return [[x,y,z],point(.004,y-.001),point(.006,y-.008),
    point(-.011,y-.032),point(-.039,.104),point(-.165,.101)]
  })
  surface(carbon,turn)
  facet(shell,carbon,turn[0])
  // Recessed projector and a toroidal light guide. Each ring has its own
  // reflector, lens, gasket, and a clear top coat spanning the housing.
  const yRing=x=>.706+(x-.598)*.018
  const ringPath=x=>steps(40,0,2*pi,t=>P(x+.039*Math.cos(t),yRing(x)+.039*Math.sin(t),2.354-.019*x))
  kit.signals(shell,s,drl.map(([x,y,z])=>[x,y+.005,z-.019]),ringPath(.774),ringPath(.598),.009)
  for(const x of [.598,.774]){
   const y=yRing(x),z=2.296-.019*x
   cyl(shell,mask,s*x,y,z-.017,.087,.089,.093,half,0,52)
   hoop(shell,carbon,s*x,y,z+.031,.08,.006)
   cyl(shell,lens,s*x,y,z+.03,.076,.076,.007,half,0,52)
   hoop(shell,lensEdge,s*x,y,z+.041,.0715,.0039)
   hoop(shell,lamp,s*x,y,z+.047,.0675,.00365)
   hoop(shell,red,s*x,y,z+.042,.0735,.0012)
   surface(ink,steps(54,0,2*pi,t=>[[.065,.041],[.061,.047],[.057,.048],[.052,.041],[.043,.037],[.027,.038]].map(
    ([a,b])=>P(x+Math.cos(t)*a,y+Math.sin(t)*a,z+b))))
   cyl(shell,mask,s*x,y,z+.035,.039,.039,.008,half,0,38)
   hoop(shell,metal,s*x,y,z+.042,.024,.002)
   pod(shell,glass,s*x,y,z+.041,.022,.022,.01)
   surface(smoked,steps(52,0,2*pi,t=>[[.079,.037],[.068,.05],[.042,.053],[.002,.054]].map(
    ([a,b])=>P(x+Math.cos(t)*a,y+Math.sin(t)*a,z+b))))
   glows.push(bloom(shell,'#fc2b1f',s*x,y,z+.061,.299,.29))
  }
  const recess=steps(28,0,.23,x=>{
   const k=(x/.23)**6
   return [P(x,.784-k*.006,2.364),P(x,.778,2.353),P(x,.737+.032*k,2.348),P(x,.73+.041*k,2.331)]
  })
  surface(mask,recess)
  surface(metal,steps(16,.008,.182,x=>[P(x,.765,2.354),P(x,.749+.005*x,2.359),P(x,.745,2.351)]))
  surface(mask,steps(20,0,.261,x=>[P(x,.561,2.344),P(x,.561,2.36),P(x,.551,2.357),P(x,.549,2.331)]))
  // Raised black valance, recessed mesh, then a thin carbon bridge down to
  // the undertray. The pipes have an open bore and a rolled stainless edge.
  const end=turn.at(-1)
  const cap=[end[0],...end]
  const diffuser=steps(64,0,1,t=>{
   const x=t*fx(.917),v=sat(x,.225,.346),down=sat(x,.714,.914)
   const y=.316+.048*v-.186*down,z=2.352-.031*t**8
   const strip=[P(x,y-.005,z-.044),P(x,y,z+.003),P(x,y-.014,z+.017),P(x,.224-.04*down,z+.012),
    P(x,.175,z+.021),P(x,.11,z-.039),P(x,.103,z-.273)]
   const blend=sat(t,.861,1)
   return strip.map((p,i)=>p.map((v,j)=>j===0?v:mix(v,cap[i][j],blend)))
  })
  surface(carbon,diffuser)
  line(trim,diffuser.map(r=>r[4]),.006)
  const vents=steps(36,0,1,t=>steps(6,0,1,v=>{
   const x=.457+.376*t-.081*v*t-.012*(1-v)*(1-t),h=.18+.106*v-.028*t**6*v
   return P(x,h,2.373-.025*t**4+.006*v)
  }))
  mesh(vents,s)
  line(trim,vents.map(r=>r.at(-1)),.005)
  const marker=steps(24,0,1,t=>{
   const x=.487+.25*t,y=.317+.009*t,z=2.372-.003*t
   return [P(x,y,z),P(x+.007,y+.017,z+.001)]
  })
  line(ink,marker.map(([[x,y,z]])=>[x,y+.008,z-.011]),.013)
  surface(lens,marker)
  line(lensEdge,marker.map(([[x,y,z]])=>[x,y+.01,z+.007]),.005)
  const pipe=.379
  const rolled=(mat,rows)=>surface(mat,steps(46,0,2*pi,t=>rows.map(([r,d])=>P(pipe+Math.cos(t)*r,.264+Math.sin(t)*r,d))))
  rolled(ink,[[.091,2.328],[.087,2.367],[.075,2.383],[.065,2.384]])
  rolled(metal,[[.067,2.381],[.063,2.395],[.059,2.396],[.056,2.386],[.055,2.354]])
  hoop(shell,chrome,s*pipe,.264,2.395,.061,.0027)
  cyl(shell,dark,s*pipe,.264,2.368,.057,.057,.003,half,0,46)
  rolled(mask,[[.055,2.388],[.047,2.377],[.036,2.374]])
  cyl(shell,flare,s*pipe,.264,2.531,.014,.057,.305,half)
  for(const x of [.267,.557,.742]){
   const fin=steps(12,0,1,t=>{
    const z=2.357-.482*t-.064*x,y=.071+.069*t+.026*x
    const x1=x-.031*t
    return [P(x1-.018,.2,z),P(x1-.009,y,z),P(x1+.008,y,z),P(x1+.016,.2,z)]
   })
   surface(carbon,fin);facet(shell,carbon,fin[0])
  }
  surface(mask,steps(12,0,.261,x=>[P(x,.304,2.368),P(x,.258,2.367),P(x,.131,2.355)]))
  for(const y of [.16,.235])surface(trim,steps(18,0,.261,x=>[
   P(x,y+.013,2.361),P(x,y,2.39),P(x,y-.008,2.39),P(x,y-.018,2.346)
  ]))
 }
}
