import * as T from 'three'
import {roadWheels,cabinDetail,sinkCabin,glazing,shapeSport,grille,rollArches} from './automotive.js'

const sides=[-1,1], axles=[-1.267,1.19], radius=.368, arch=.385
const {abs,sin,cos,PI,sqrt,max,min}=Math
const sat=t=>max(0,min(1,t))
const blend=(a,b,t)=>a+(b-a)*t

export function porsche(body,m,kit){
 const {paint,glass,trim,chrome,metal,vent,red,white}=m
 const {box,pod,cyl,strut,loft,facet,sample,steps,bake,badge,contact,bloom,led}=kit
 const frame=new T.Group()
 body.add(frame)
 const rail=(mat,pts,r,n=max(8,pts.length))=>kit.rail(frame,mat,pts,r,n)
 paint.color.set('#2285cb');paint.emissive.set('#000d1d')
 paint.metalness=.35;paint.roughness=.224
 glass.color.set('#102035')
 const windowGlass=glazing()
 const stop=led('#ff2733',{side:T.DoubleSide})
 const reflector=kit.std(0x80101c,.26,.25,{side:T.DoubleSide,emissive:0x320009})
 const flame=led('#48e5ff',{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const gold=led('#f1ae3f',{side:T.DoubleSide})
 // Lines of the bonnet valley, haunches and wheel arches in longitudinal section.
 const hull=[
  [-2.278,.853,.474,.476,.407],[-2.186,.904,.521,.553,.472],
  [-2.01,.924,.585,.704,.538],[-1.779,.957,.635,.817,.606],
  [-1.444,.968,.687,.865,.677],[-1.208,.968,.717,.868,.69],
  [-.87,.957,.758,.831,.699],[-.693,.948,.773,.809,.709],
  [-.223,.926,.79,.798,.708],[.274,.94,.802,.818,.711],
  [.735,.988,.826,.889,.708],[1.218,1.02,.863,.95,.708],
  [1.6,1.014,.895,.943,.712],[1.922,.995,.875,.908,.725],
  [2.14,.953,.87,.864,.723],[2.259,.889,.859,.827,.705]
 ]
 const roof=[
  [-1.034,.685,.734,.742],[-.829,.775,.847,.772],
  [-.44,.842,1.133,.79],[-.171,.854,1.277,.796],
  [.084,.853,1.326,.8],[.337,.85,1.324,.807],
  [.611,.85,1.272,.825],[.962,.848,1.14,.86],
  [1.307,.81,.992,.895],[1.603,.76,.871,.899]
 ]
 const bow=(x,z)=>z+(z<0?1:-.78)*max(0,abs(z)-1.793)**2*x*x
 for(const s of sides){
  const pt=(x,y,z)=>[x*s,y,bow(x,z)]
  const bodyRow=z=>{
   const [,w,h,f,b]=sample(hull,z)
   const d=min(...axles.map(a=>abs(z-a)))
   const bottom=d<arch?radius+(z>0?.022:0)+sqrt(arch*arch-d*d):.135
   const flush=max(1-T.MathUtils.smoothstep(d,arch,arch+.273),T.MathUtils.smoothstep(abs(z),1.83,2.25))
   const line=max(bottom+.02,b)
   const rise=f-h
   return [pt(0,h,z),pt(.32*w,h-.004,z),pt(.458*w,h-.017,z),pt(.523*w,h-.011+.1*rise,z),
    pt(.629*w,h+.66*rise-.009,z),pt(.702*w,f-.012,z),pt(.78*w,f,z),pt(.85*w,f-.009,z),
    pt(.916*w,f-.017-.15*(f-line),z),pt(.968*w,blend(f,line,.56),z),pt(.993*w,blend(f,line,.78),z),
    pt(w,line,z),pt(.999*w,blend(line,bottom,.12),z),
    pt((.973+.026*flush)*w,blend(line,bottom,.45),z),
    pt((.963+.036*flush)*w,blend(line,bottom,.73),z),
    pt((.97+.029*flush)*w,blend(line,bottom,.91),z),pt((.979+.021*flush)*w,bottom,z)]
  }
  const stations=steps(20,-2.278,axles[0]-arch-.0002,z=>z)
  stations.push(...steps(37,axles[0]+arch+.0002,axles[1]-arch-.0002,z=>z))
  stations.push(...steps(19,axles[1]+arch+.0002,2.259,z=>z))
  for(const axle of axles)stations.push(...steps(36,0,PI,t=>axle-(arch-.00001)*cos(t)))
  const rows=stations.sort((a,b)=>a-b).map(bodyRow)
  sinkCabin(rows,-.867,.822,.695)
  loft(frame,paint,rows,s<0)
  for(const row of [rows[0],rows.at(-1)]){
   loft(frame,paint,row.slice(0,12).map(q=>[q,[q[0],.135,q[2]]]),s*(row[0][2])<0)
  }
  for(const axle of axles){
   const lip=steps(38,0,PI,t=>{
    const z=axle-arch*cos(t)
    return pt(sample(hull,z)[1]+.002,radius+(z>0?.022:0)+arch*sin(t),z)
   })
   for(let i=1;i<=6;i++){
    const a=lip[0],b=lip.at(-1)
    lip.push([b[0],blend(b[1],.121,1/(7-i)),axle+arch])
    lip.unshift([a[0],blend(a[1],.121,1/(7-i)),axle-arch])
   }
   const flange=lip.map(([x,y,z])=>{
    const a=Math.atan2(Math.max(0,y-radius-(z>0?.022:0)),z-axle)
    const lipAt=(r,u)=>[x+u*s,y+Math.sin(a)*r,z+Math.cos(a)*r]
    return [lipAt(.034,-.004),lipAt(.015,.003),lipAt(.002,.006),lipAt(-.004,.003),lipAt(-.004,-.03)]
   })
   loft(frame,paint,flange,s>0)
   loft(frame,vent,lip.map(([x,y,z])=>[[x-s*.022,y+.001,z],[x-s*.29,y-.005,z]]),s<0)
   facet(frame,vent,lip.map(([,y,z])=>[s*.621,y,z]))
   rail(trim,flange.map(row=>row[4]),.005,54)
  }
  // Connect the inclined oval lamps to the sampled double curvature of the wings.
  function top(x,z,h=0){
   const row=bodyRow(z)
   let i=0
   while(i<10&&abs(row[i+1][0])<x)i++
   const a=row[i],b=row[i+1],u=(x*s-a[0])/(b[0]-a[0])
   return pt(x,h+blend(a[1],b[1],u),z)
  }
  const light=(x,z,h)=>[s*(.718+.146*x+.014*z),.657+.138*z-.02*x+h,-2.005+.146*z+.036*x-h*.54]
  const eye=(r,h)=>steps(44,0,2*PI,t=>light(r*cos(t),r*sin(t),h))
  const base=steps(44,0,2*PI,t=>top(.715+.191*cos(t)+.011*sin(t),-2.036+.226*sin(t),-.003))
  loft(frame,paint,[base,eye(1.067,.003),eye(1.012,.012)])
  loft(frame,vent,[eye(1.03,.012),eye(.94,.019),eye(.62,.028),eye(.25,.029),eye(0,.029)])
  rail(metal,eye(.936,.021),.006,48)
  rail(metal,eye(.86,.025),.005,52)
  rail(glass,eye(.53,.031),.013,38)
  rail(chrome,eye(.33,.033),.006,32)
  rail(glass,eye(.25,.037),.008,32)
  pod(frame,chrome,...light(0,0,.037),.035,.031,.029)
  pod(frame,glass,...light(0,0,.048),.027,.022,.025)
  pod(frame,white,...light(0,0,.059),.011,.012,.015)
  for(const tx of sides)for(const tz of sides){
   const k=tz*.407
   strut(frame,chrome,light(.269*tx,k,.034),light(.552*tx,k+.015*tz,.034),.018)
   strut(frame,white,light(.24*tx,k,.049),light(.574*tx,k+.018*tz,.049),.01)
  }
  // Clear outer headlamp lens curved over four individual light elements.
  const cover=kit.std(0x94cbea,.35,.1,{side:T.DoubleSide,transparent:true,opacity:.165,depthWrite:false})
  loft(frame,cover,[eye(1.03,.014),eye(.87,.046),eye(.6,.065),eye(.25,.078),eye(0,.081)])
  rail(metal,steps(35,-2.246,-.854,z=>top(.385+.021*(z+2.25),z,.002)),.0048)
  loft(frame,vent,steps(9,-1.903,-1.738,z=>{
   const t=(z+1.903)/.165
   return [top(.088+t*.014,z,.005),top(.267+.072*t,z,.005)]
  }))
  for(let j=0;j<3;j++){
   const z=-1.875+j*.048
   rail(metal,steps(6,.094,.26+j*.025,x=>top(x,z,.006)),.005)
  }
  // Canted windshield, single arcing roof, quarter glass and wide C-pillars.
  const canopy=z=>{
   const [,w,h,b]=sample(roof,z),k=max(.01,h-b)
   const sweep=.162*sat(-z-.18)-.18*sat(z-.774)
   const up=(x,f)=>pt(w*x,h-k*f,z+sweep*x*x)
   return [up(0,0),up(.37,.014),up(.603,.048),up(.717,.083),up(.775,.122),up(.817,.178),
    up(.848,.253),up(.925,.59),up(.98,.858),up(1,1),pt(w,b-.08,z+sweep)]
  }
  loft(frame,windowGlass,steps(8,-1.034,-.887,canopy),s<0)
  const panes=steps(52,-.887,.478,canopy)
  loft(frame,windowGlass,panes.map(a=>a.slice(0,7)),s<0)
  loft(frame,windowGlass,steps(38,.478,1.595,canopy),s<0)
  const sideGlass=frame.children.length
  loft(frame,windowGlass,panes.map(a=>a.slice(6)),s<0)
  rail(trim,panes.map(a=>a[9]),.016,43)
  kit.collectDoor(frame,sideGlass,s,'side glass')
  loft(frame,paint,steps(25,-.214,.613,z=>canopy(z).slice(0,6).map(([x,y,t])=>[x,y+.01,t])),s<0)
  const jamb=steps(61,-1.032,1.56,z=>{
   const path=canopy(z),u=sat((z-.559)/.687)**1.5
   return [...path.slice(3,7).map(([x,y,t])=>[x+.009*s,y+.009,t]),
    [blend(path[6][0],path[9][0],u)+.012*s,blend(path[6][1],path[9][1],u),blend(path[6][2],path[9][2],u)],
    [blend(path[6][0],path[9][0]+.053*s,u)+.008*s,blend(path[6][1],path[9][1]-.038,u),blend(path[6][2],path[9][2],u)]]
  })
  loft(frame,paint,jamb,s<0)
  rail(trim,jamb.map(a=>a[0]),.007,58)
  rail(trim,jamb.slice(3,54).map(a=>a[4]),.014,56)
  rail(trim,steps(27,.478,1.224,z=>canopy(z)[9]),.016,27)
  rail(trim,canopy(.478).slice(6,10),.026,12)
  rail(trim,canopy(-.887).slice(0,7),.011)
  rail(vent,canopy(.583).slice(0,6),.009)
  for(let j=0;j<9;j++)rail(metal,canopy(.725+.067*j).slice(0,4),.0018)
  // Subtle die line rising over the rear quarter and the slanted door seam.
  const cut=steps(35,.188,.77,t=>{
   const z=.176+.348*Math.sqrt(1-(1-sat((t-.188)/.339))**2)+.014*(t-.48)
   const row=bodyRow(z)
   const pair=row.slice(8)
   let i=0;while(i<pair.length-2&&pair[i+1][1]>t)i++
   const a=pair[i],b=pair[i+1]
   return [blend(a[0],b[0],sat((a[1]-t)/Math.max(.001,a[1]-b[1])))+.002*s,t,z]
  })
  rail(vent,cut,.0036)
  rail(vent,steps(18,-.714,.177,z=>{
   const row=bodyRow(z)
   return [row.at(-2)[0]+s*.005,.19,z]
  }),.0036)
  // Retractable flush handle, circular fuel flap and concealed latch.
  if(s>0){
   const filler=steps(36,0,PI*2,t=>top(.856+.052*sin(t),-1.09+.091*cos(t),.007))
   rail(trim,filler,.003,40)
  }
  for(const z of [-.706]){
   const x=sample(hull,z)[1]
   rail(trim,[[.841*s,.792,z],[x*s,.726,z+.005],...bodyRow(z+.005).slice(12,-1)],.004,19)
  }
  const gap=sample(hull,.346)[1]
  pod(frame,trim,gap*s,.719,.365,.012,.022,.08)
  pod(frame,paint,(gap+.006)*s,.72,.368,.016,.019,.088)
  const mirrorStart=frame.children.length
  strut(frame,trim,[.881*s,.752,-.522],[1.011*s,.894,-.507],.02,.042)
  const mirror=steps(26,0,1,t=>{
   const x=.932+t*.218,h=.057*Math.sin(PI*t)**.46
   const u=(y,z)=>[s*x,.906+y+.029*t,-.531+z+.065*t]
   return [u(-h,.076),u(-h*.89,-.012),u(-h*.36,-.065),u(h*.32,-.073),u(h*.81,-.05),u(h,.075)]
  })
  loft(frame,trim,mirror.map(row=>row.slice(0,4)),s<0)
  loft(frame,paint,mirror.map(row=>row.slice(3)),s<0)
  loft(frame,chrome,mirror.map(row=>[row[0],row.at(-1)]),s>0)
  rail(trim,mirror.map(row=>row.at(-1)),.004)
  kit.collectDoor(frame,mirrorStart,s,'door mirror')
  const sill=steps(40,axles[0]+arch,axles[1]-arch,z=>{
   const x=sample(hull,z)[1]
   return [pt(x-.036,.182,z),pt(x+.009,.153,z),pt(x+.019,.105,z),pt(x-.29,.122,z)]
  })
  loft(frame,trim,sill,s<0)
  for(const row of [sill[0],sill.at(-1)])facet(frame,trim,row)
  rail(paint,sill.map(row=>row[1]),.007)
  const mark=badge(frame,s*.934,.238,-.546,.157,.042,'GT3','transparent','#151923',s*PI*.5)
  mark.material.transparent=true
  kit.collectDoor(frame,frame.children.length-1,s,'door lettering')
  const nose=(x,y,h=0)=>[s*x,y,bow(x,-2.278)-h]
  // Twin outboard intakes, inboard radiator and a broad carbon splitter.
  loft(frame,vent,steps(20,0,.481,x=>[nose(x,.391-.103*x*x,.015),nose(x,.165,.026)]),s>0)
  grille(frame,trim,(u,v)=>nose(.469*u,.189+.168*v,.027),21,7)
  for(let i=0;i<3;i++){
   const y=.226+i*.049
   rail(trim,steps(9,0,.472,x=>nose(x,y,.028)),.008)
  }
  const inlet=[nose(.448,.382,.026),nose(.751,.398,.026),nose(.846,.367,.024),
   nose(.854,.194,.021),nose(.536,.176,.03)]
  facet(frame,vent,inlet)
  rail(trim,inlet,.013,21)
  for(let j=0;j<3;j++)rail(trim,steps(10,.544,.831,x=>nose(x,.223+j*.049,.044)),.011)
  grille(frame,trim,(u,v)=>nose(.54+.284*u,.214+.144*v,.043),12,6)
  rail(metal,steps(14,.563,.806,x=>nose(x,.396+.019*(x-.563),.028)),.008)
  // Wheel-air outlets and black blades alongside the lower bumper.
  const vane=steps(18,-2.098,-1.665,(z,i)=>{
   const w=sample(hull,z)[1],u=i/18
   const h=.202+.119*T.MathUtils.smoothstep(u,.05,.74)
   return [pt(w-.007,h,z),pt(w+.009,h-.015,z),pt(w+.016,.195,z),pt(w-.025,.182,z)]
  })
  loft(frame,trim,vane,s<0)
  facet(frame,trim,vane.at(-1))
  const marker=steps(16,-1.971,-1.735,(z,i)=>{
   const x=sample(hull,z)[1],u=i/16
   return pt(x+.006,.485-.017*u,z)
  })
  rail(trim,marker,.009)
  rail(metal,marker.map(([x,y,z])=>[x+.006*s,y+.002,z]),.005)
  rail(trim,[nose(.457,.391,.032),nose(.51,.243,.045),nose(.528,.185,.041)],.028)
  loft(frame,trim,steps(27,0,.868,x=>[nose(x,.194,.04),nose(x,.149,.075),nose(x,.122,.071),nose(x,.118,-.28)]),s>0)
  loft(frame,trim,steps(8,0,1,t=>[
   nose(.85+.021*t,.194+.023*t,.04-.081*t),nose(.871+.014*t,.149-.008*t,.075-.123*t),
   nose(.87+.014*t,.122-.008*t,.071-.122*t),nose(.847,.117,-.13)]),s>0)
  loft(frame,trim,steps(15,-2.277,axles[0]-arch,z=>{
   const x=sample(hull,z)[1]
   return [pt(x+.003,.217,z),pt(x+.03,.141,z),pt(x+.032,.114,z),pt(x-.16,.119,z)]
  }),s<0)
  // Rear glass to engine deck. The vertical vanes echo the raised centre brake light.
  const deck=(x,z,y)=>top(x,z,y)
  loft(frame,vent,steps(16,1.529,1.982,z=>steps(8,0,.554,x=>deck(x,z,.012))),s<0)
  for(let i=0;i<9;i++){
   const x=.049+i*.059
   loft(frame,trim,steps(11,1.529,1.974,z=>[deck(x-.011,z,.011),deck(x-.009,z,.032),
    deck(x+.009,z,.032),deck(x+.011,z,.011)]),s<0)
  }
  rail(stop,steps(11,1.582,1.926,z=>deck(.013,z,.026)),.0085)
  const tail=(x,y,h=0)=>[s*x,y,bow(x,2.259)+h]
  const ridge=x=>.812-.021*x*x
  // The continuous light bar sits inside a shallow dark lens. Its curved
  // ends roll down into the rear quarter rather than sticking through it.
  loft(frame,vent,steps(48,0,.869,x=>{
   const height=ridge(x),f=T.MathUtils.smoothstep(x,.77,.872)
   return [tail(x,height+.019-f*.027,.008),tail(x,height+.008-f*.021,.021),
    tail(x,height-.047+f*.019,.023),tail(x,height-.065+f*.025,.01)]
  }),s<0)
  const strip=steps(40,0,.835,x=>tail(x,ridge(x)-.013*T.MathUtils.smoothstep(x,.768,.838),.028))
  const turn=steps(18,0,1,t=>{
   const z=2.259-.27*t
   const x=sample(hull,z)[1]+.001
   return pt(x,.792+.01*t,z)
  })
  const roll=[strip.at(-1),tail(.865,.783,.022),...turn.slice(0,18)]
  loft(frame,vent,roll.map(([x,y,z],i)=>{
   const a=T.MathUtils.smoothstep(i,5,roll.length-1)
   return [[x,y+.021-a*.009,z],[x+s*.006,y-.01,z],[x+s*.004,y-.051+a*.042,z]]
  }),s>0)
  rail(stop,strip,.0068,46)
  rail(stop,roll.map(([x,y,z],i)=>[x+s*.008,y-.002,z+.007*(1-T.MathUtils.smoothstep(i,0,4))]),.0063,28)
  rail(reflector,steps(16,.53,.839,x=>tail(x,ridge(x)-.032,.024)),.008)
  rail(white,steps(8,.59,.769,x=>tail(x,ridge(x)-.044,.024)),.0026)
  rail(trim,steps(24,0,.826,x=>tail(x,ridge(x)+.017,.007)),.004)
  const segments=sides.flatMap(x=>sides.map(z=>[
   light(.236*x,.407*z,.054),light(.58*x,.425*z,.054)
  ]))
  kit.signals(frame,s,segments,
   steps(19,.565,.81,x=>tail(x,ridge(x)-.027,.034)),
   steps(9,.569,.681,x=>tail(x,ridge(x)-.044,.034)),.0113)
  // Shoulder crease, parking sensor and licence-plate recess.
  const shoulder=x=>.579-.014*x*x
  loft(frame,paint,steps(28,0,.89,x=>{
   const f=T.MathUtils.smoothstep(x,.25,.36)
   return [tail(x,.728,.001),tail(x,.689,.005),tail(x,.64,.03),tail(x,shoulder(x)+.014,.047),
    tail(x,shoulder(x),.045),tail(x,.543,.003+.04*f),tail(x,.395,.004+.027*f),tail(x,.33,.003+.014*f),
    tail(x,skirt(x),.01)]
  }),s<0)

  rail(trim,steps(12,0,.251,x=>tail(x,.562,.037)),.004)
  const sensor=steps(22,0,2*PI,t=>tail(.426+.013*cos(t),.498+.013*sin(t),.041))
  rail(metal,sensor,.0017)
  // Wrap the diffuser into the wheel well below a painted bumper. The
  // recessed central exhaust rises above the six vertical channels.
  function skirt(x){return .304+.066*(1-T.MathUtils.smoothstep(x,.173,.28))-.064*T.MathUtils.smoothstep(x,.59,.719)}
  loft(frame,trim,steps(54,0,.897,x=>{
   const h=skirt(x)
   return [tail(x,h,.016),tail(x,h-.014,.041),tail(x,h-.048,.045),tail(x,.181,.029),
    tail(x,.144,.02),tail(x,.127,-.04),tail(x,.119,-.28)]
  }),s<0)
  rail(metal,steps(55,0,.897,x=>tail(x,skirt(x)-.011,.043)),.004)
  loft(frame,vent,steps(46,0,.837,x=>{
   const h=skirt(x)
   return [tail(x,h-.059,.048),tail(x,h-.067,.053),tail(x,.152,.052),tail(x,.125,.029)]
  }),s<0)
  // Close the gaps between the constant-Z valance and the corner sweep.
  loft(frame,paint,steps(15,0,1,t=>{
   const y=.241+t*.487
   const x=.889+.008*Math.sin(PI*t)
   return [tail(.862,y,.027),tail(x,y,.031),tail(x+.006,y,.013),pt(x+.008,y,2.24)]
  }),s<0)
  loft(frame,trim,steps(12,0,1,t=>{
   const y=.137+.104*t
   return [tail(.879,y,.008),tail(.895,y,.04),tail(.903,y,.011),pt(.902,y,2.227)]
  }),s<0)
  const ridgePts=steps(14,0,1,t=>tail(.644+.175*t,.537-.018*t*t,.042))
  rail(vent,ridgePts,.022,16)
  const inner=ridgePts.map(([x,y,z])=>[x,y+.001,z+.017])
  rail(reflector,inner,.014,16)
  rail(stop,inner.map(([x,y,z])=>[x,y+.004,z+.013]),.0032,16)
  const cheek=steps(25,0,1,t=>{
   const x=.832+.019*Math.sin(PI*t)
   const y=.521-.301*t
   const w=.022*Math.pow(.006+Math.sin(PI*t),.4)
   return [tail(x-w-.012,y,.021),tail(x-w-.006,y,.049),tail(x-w,y,.052),tail(x+w,y,.049),tail(x+w+.008,y,.024)]
  })
  loft(frame,trim,cheek,s<0)
  loft(frame,vent,cheek.map(r=>r.slice(2,4)),s<0)
  for(const f of [.24,.41,.58,.75]){
   const y=.521-.301*f,x=.832+.019*Math.sin(PI*f)
   rail(trim,[tail(x-.017,y,.054),tail(x+.019,y,.051)],.004)
  }
  // Curvature of the rear valance and integral outer lip.
  loft(frame,trim,steps(34,2.259,axles[1]+arch,z=>{
   const x=sample(hull,z)[1],u=T.MathUtils.smoothstep(z,1.616,2.22)
   return [pt(x+.002,.164+.079*u,z),pt(x+.007,.137+.024*u,z),pt(x+.004,.11+.021*u,z),pt(x-.21,.118,z)]
  }),s>0)
  for(const [x,start] of [[.284,.268],[.421,.254],[.561,.235]]){
   const z=bow(x,2.259)
   const fin=steps(8,0,1,t=>{
    const depth=z+.085-t*.282,edge=.116+.048*t*t
    return [[s*(x-.012),start,depth],[s*(x-.008),edge,depth],[s*(x+.009),edge,depth],[s*(x+.012),start,depth]]
   })
   loft(frame,trim,fin,s>0)
   facet(frame,trim,fin[0])
  }
  cyl(frame,vent,.097*s,.237,2.316,.092,.093,.119,PI/2)
  cyl(frame,metal,.097*s,.237,2.332,.078,.079,.106,PI/2)
  kit.hoop(frame,chrome,.097*s,.237,2.384,.076,.0045)
  cyl(frame,vent,.097*s,.237,2.385,.071,.071,.008,PI/2)
  kit.hoop(frame,metal,.097*s,.237,2.39,.061,.0027)
  cyl(frame,flame,.097*s,.237,2.553,.017,.064,.31,PI/2)
  const startWing=frame.children.length
  // Swan neck: mount climbs ahead of the wing, hooking back onto its upper skin.
  const mount=[[1.895,.859],[1.998,.857],[1.978,1.107],[1.99,1.146],[2.048,1.17],[2.113,1.176],
   [2.092,1.202],[1.976,1.204],[1.946,1.191],[1.924,1.166],[1.903,1.094]]
  const shape=new T.Shape(mount.map(([z,y])=>new T.Vector2(-z,y)))
  const post=new T.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2})
  kit.mesh(frame,post,trim,s*.361-.014,0,0,0,PI/2)
  box(frame,vent,.361*s,.908,1.937,.079,.032,.216,.058)
  const wing=steps(22,0,.932,x=>{
   const y=1.179+.028*x*x
   return [[s*x,y,2.004],[s*x,y+.012,2.06],[s*x,y+.005,2.156],[s*x,y+.026,2.289],[s*x,y+.018,2.293],
    [s*x,y-.018,2.18],[s*x,y-.026,2.087],[s*x,y-.014,2.02],[s*x,y,2.004]]
  })
  loft(frame,trim,wing,s<0)
  rail(paint,wing.map(q=>q[3]),.008)
  const plate=[[1.977,1.21],[1.999,1.26],[2.147,1.251],[2.313,1.268],[2.294,1.154],[2.201,1.142],[2.048,1.157]]
  for(const side of sides)facet(frame,paint,plate.map(([z,y])=>[s*.932+side*.009,y,z]))
  loft(frame,paint,[...plate,plate[0]].map(([z,y])=>sides.map(t=>[s*.932+t*.009,y,z])),s>0)
  kit.collectWing(frame,startWing)
 }
 box(frame,vent,0,.164,0,1.26,.093,4.35)
 // Shield, script and recessed number plate.
 facet(frame,gold,[[-.042,.545,-2.159],[.042,.545,-2.159],[.034,.519,-2.231],[0,.498,-2.266],[-.034,.519,-2.231]])
 for(const s of sides) {
  strut(frame,vent,[.03*s,.544,-2.174],[.004*s,.544,-2.174],.005)
  strut(frame,trim,[.028*s,.535,-2.195],[.011*s,.535,-2.195],.005)
  strut(frame,red,[.024*s,.527,-2.216],[.01*s,.527,-2.216],.004)
 }
 strut(frame,vent,[0,.54,-2.188],[0,.511,-2.248],.008)
 box(frame,trim,0,.343,-2.323,.498,.161,.042)
 badge(frame,0,.343,-2.347,.457,.137,'P J  •  9 1 1','#1b2a40','#f7fafe',PI).name='frontLicense'
 box(frame,trim,0,.472,2.278,.501,.147,.031)
 badge(frame,0,.472,2.296,.458,.126,'PJ • 911','#142136','#edf3ff')
 const script=badge(frame,0,.676,2.289,.311,.069,'GT3','transparent','#080f18')
 script.material.transparent=true
 const name=badge(frame,0,.779,2.285,.594,.044,'P O R S C H E','transparent','#bec6ce')
 name.material.transparent=true
 bake(frame)
 rollArches(frame,axles,arch,.38,.044)
 shapeSport(frame,'porsche')
 cabinDetail(body,m,kit,'porsche')
 contact(body,false)
 const glow=bloom(frame,'#ff162b',0,.778,2.216,2.323,.225)
 const drive=roadWheels(body,m,kit,[[axles[0],.8005,.34325,.255,20,'255 / 35 ZR20'],[axles[1],.7765,.3612,.315,21,'315 / 30 ZR21']],'gt3')
 return ({speed=0,steer=0,brake=false,boost=false,dt=0,light})=>{
  drive(dt,speed,steer)
  stop.color.set(brake?'#ff998b':light==='off'?'#bf1026':'#ff2741')
  glow.opacity=brake?.69:light==='off'?.045:.215
  flame.opacity=boost?.98:0
 }
}
