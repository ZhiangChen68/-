import * as T from 'three'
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
 return ({P,s,surface,line,mix,sat,hood,section,drl,tail})=>{
  const edge=section(tail)
  const shoulder=Math.abs(edge[9][0])
  const fx=x=>x-.031*sat(x,.753,.917)
  const lip=steps(56,0,1,t=>{
   const x=fx(.917*t),z=2.384-.027*t**4-.037*t**11
   const y=.868-.049*t**6+.007*Math.sin(pi*t)
   const foot=hood(t*shoulder,tail,0)
   return [foot,P(x*.5+Math.abs(foot[0])*.5,mix(foot[1],y,.36),z-.094),P(x,y-.013,z-.062),
    P(x,y-.002,z-.019),P(x,y,z-.005),P(x,y-.012,z+.002),P(x,y-.049+.035*t**7,z-.003),
    P(x,y-.075+.051*t**7,z-.022+.008*t**7)]
  })
  surface(paint,lip)
  const row=(x,low,high,open)=>{
   const inner=1-sat(x,.248,.354)
   const lowerPlate=1-sat(x,.234,.338)
   const u=x/.917,b=2.366-.021*u*u,limit=sat(x,.85,.917)
   x=fx(x)
   const top=.791+.004*limit
   // A deep tray for the plate and a continuous return edge at each vent.
   const edgeHeight=mix(.567,high+.018,open)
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
    p[2]=mix(p[2]-.034*(1-sat(dist,.081,.118)),2.306+.005*(1-sat(p[1],.69,.796)),limit)
   }
   const below=[
    P(x,low,b-tray-.022*open),P(x,low-.004,b-tray-.005*open),P(x,low-.018,b-tray*.836),
    P(x,.393+.035*limit,b-.032*lowerPlate),P(x,.366,b-.008),P(x,.346-.063*limit,b-.004),
    P(x,.242-.046*limit,b-.011),P(x,.155,b-.024)]
   for(const p of below)p[2]=mix(p[2],2.311+.012*(1-sat(p[1],.425,.678)),limit)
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
   const [x,y,z]=above[0],q=x/fx(.917)
   return [above[0],[x,y-.014+.014*q**8,z+.005],[x,.788+.007*q**6,2.362-.056*q**6]]
  }))
  const outer=wings.at(-1)
  const perimeter=[...outer.below].reverse().concat(outer.above.slice(0,-1).reverse())
  const outline=lip.at(-1)
  perimeter.push(...outline.slice(0,-1).reverse())
  // Register each existing profile knot on both sides of the junction.
  // Extra subdivisions on the flatter parts keep a smooth sweep at the tip.
  const keys=[17,16,15,14,13,12,11.87,11.791,11.69,11.58,11.515,11.43,
   11.34,11.26,11.207,11.12,11.06,11,10.93,10.84,10.64,10.38,10,9.5,9]
  const corner=perimeter.map(([x,y,z],i)=>{
   const k=keys[i],j=Math.floor(k)
   const target=edge[j].map((v,n)=>mix(v,edge[j+1][n],k-j))
   const curl=1-sat(i,16,24),roll=1-sat(i,17,23)
   return steps(15,0,1,t=>{
    const bend=mix(t,Math.sin(t*pi*.5),curl)
    return [mix(x,target[0],bend)+s*.001*roll*Math.sin(t*pi),mix(y,target[1],t),mix(z,tail,mix(t,1-Math.cos(t*pi*.5),roll))]
   })
  })
  surface(paint,corner)
  // Recessed projector and a toroidal light guide. Each ring has its own
  // reflector, lens, gasket, and a clear top coat spanning the housing.
  const yRing=x=>.707+(x-.598)*.036
  const ringPath=x=>steps(40,0,2*pi,t=>P(x+.039*Math.cos(t),yRing(x)+.039*Math.sin(t),2.398-.015*x))
  kit.signals(shell,s,drl.map(([x,y,z])=>[x,y+.005,z-.019]),ringPath(.774),ringPath(.598),.009)
  for(const x of [.598,.774]){
   const y=yRing(x),z=2.338-.015*x
   cyl(shell,mask,s*x,y,z,.086,.091,.061,half,0,52)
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
  line(ink,[P(0,.552,2.369),P(.232,.552,2.368),P(.305,.552,2.363)],.0049)
  // Raised black valance, recessed mesh, then a thin carbon bridge down to
  // the undertray. The pipes have an open bore and a rolled stainless edge.
  const diffuser=steps(60,0,1,t=>{
   const x=t*.966,v=sat(t,.243,.342),down=sat(t,.756,.969)
   const y=.348+.041*v-.195*down,z=2.352-.032*t**8
   return [P(x,y-.005,z-.044),P(x,y,z+.003),P(x,y-.014,z+.014),P(x,.224-.071*down,z+.009),
    P(x,.183-.02*down,z+.016),P(x,.117,z-.041),P(x,.108,z-.286)]
  })
  surface(carbon,diffuser)
  line(trim,diffuser.map(r=>r[4]),.007)
  facet(shell,carbon,diffuser.at(-1))
  const vents=steps(34,0,1,t=>steps(6,0,1,v=>{
   const x=.454+.435*t-.033*v*t-.024*(1-v)*(1-t),h=.218+.084*v-.036*t**6*v
   return P(x,h,2.367-.017*t**5+.006*v)
  }))
  mesh(vents,s)
  line(trim,vents.map(r=>r.at(-1)),.005)
  const marker=steps(24,0,1,t=>{
   const x=.487+.262*t,y=.347+.008*t,z=2.372-.003*t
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
  for(const x of [.271,.581,.739]){
   const fin=steps(12,0,1,t=>{
    const z=2.398-.485*t-.034*x,y=.064+.061*t+.024*x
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
