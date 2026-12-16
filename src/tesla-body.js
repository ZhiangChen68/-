import * as T from 'three'
import {screenPrint} from './screen-print.js'
import {teslaOptics,sideRepeater} from './tesla-optics.js'
import {rearValance} from './tesla-valance.js'
import {frontStorage} from './frunk.js'
import {fascia,bumperTrim,plateMount,rearLetters} from './tesla-fascia.js'
import {doorLayout,rearDoor,teslaOpenings} from './doors.js'
import {cabinDetail,roadWheels,rollArches,panelNormals,joinPaint,runningLamps} from './automotive.js'

// Body stations in metres, +Z toward the rear. The vertical values specify
// shoulder, beltline, bonnet/deck, glass sill and the half-width at the sill.
// Five-seat Model Y and rear-drive Model 3, independent silhouettes and tracks.
const juniper=[
 [-2.3985,.785,.811,.70,.778,.792,.707],[-2.298,.855,.847,.769,.835,.829,.738],
 [-2.138,.898,.882,.831,.903,.889,.765],[-1.909,.94,.979,.914,.991,.963,.796],
 [-1.62,.95,1.036,.96,1.049,1.019,.818],[-1.35,.944,1.056,.965,1.091,1.046,.833],
 [-1.164,.935,1.068,.971,1.119,1.064,.837],[-.86,.932,1.08,.974,1.13,1.086,.85],
 [-.48,.935,1.094,.991,1.145,1.096,.862],[-.06,.937,1.113,1.009,1.15,1.111,.868],
 [.42,.939,1.134,1.031,1.164,1.133,.864],[.867,.946,1.153,1.059,1.189,1.157,.847],
 [1.17,.954,1.17,1.084,1.228,1.187,.825],[1.406,.957,1.185,1.098,1.277,1.236,.797],
 [1.588,.955,1.193,1.104,1.329,1.32,.747],[1.667,.952,1.188,1.103,1.318,1.307,.738],[1.859,.94,1.174,1.083,1.248,1.236,.714],
 [2.092,.91,1.162,1.063,1.206,1.192,.691],[2.238,.887,1.158,1.043,1.184,1.163,.684],
 [2.3985,.808,1.163,1.059,1.212,1.188,.643]
]
const highland=[
 [-2.36,.723,.651,.574,.621,.655,.67],[-2.262,.825,.716,.615,.705,.711,.707],
 [-2.053,.857,.728,.673,.729,.731,.722],[-1.881,.895,.793,.73,.803,.799,.758],
 [-1.564,.912,.878,.81,.889,.878,.784],[-1.322,.909,.914,.836,.928,.911,.797],
 [-1.14,.898,.927,.858,.954,.924,.817],[-.959,.891,.936,.866,.962,.94,.826],
 [-.518,.889,.951,.882,.972,.949,.839],[-.05,.888,.966,.898,.991,.968,.843],
 [.44,.891,.989,.925,1.008,.989,.843],[.849,.902,1.016,.948,1.045,1.018,.826],
 [1.154,.919,1.045,.979,1.068,1.045,.819],[1.375,.924,1.067,.994,1.099,1.094,.772],
 [1.526,.922,1.083,1.001,1.142,1.136,.707],[1.6,.919,1.081,1.001,1.131,1.132,.699],[1.856,.912,1.054,.963,1.078,1.062,.692],
 [2.069,.884,1.01,.952,1.023,1.024,.666],[2.228,.862,1.004,.942,1.001,1.012,.646],
 [2.36,.798,1.031,.946,1.048,1.041,.605]
]
// Roof height, upper glass line and half widths of roof and daylight opening.
const roofY=[
 [-1.164,1.119,1.064,.791,.837],[-1.025,1.188,1.08,.772,.848],
 [-.807,1.316,1.222,.748,.803],[-.593,1.428,1.346,.721,.772],
 [-.363,1.515,1.441,.7,.742],[-.128,1.576,1.508,.677,.721],
 [.088,1.609,1.542,.666,.716],[.342,1.624,1.553,.658,.71],
 [.535,1.621,1.549,.65,.709],[.778,1.602,1.526,.646,.712],
 [1.048,1.56,1.488,.637,.716],[1.312,1.498,1.421,.622,.726],
 [1.522,1.432,1.347,.603,.739],[1.586,1.408,1.321,.6,.746],[1.67,1.378,1.29,.589,.737],
 [1.83,1.318,1.237,.588,.713],[2.12,1.203,1.181,.6,.631]
]
const roof3=[
 [-1.14,.954,.924,.786,.818],[-1.012,1.017,.935,.766,.829],
 [-.795,1.144,1.064,.747,.798],[-.551,1.266,1.176,.712,.765],
 [-.322,1.344,1.254,.682,.733],[-.085,1.401,1.313,.667,.716],
 [.185,1.436,1.348,.651,.709],[.402,1.442,1.356,.638,.706],
 [.671,1.424,1.33,.628,.704],[.932,1.381,1.291,.605,.712],
 [1.215,1.306,1.219,.592,.715],[1.43,1.238,1.157,.585,.709],
 [1.551,1.197,1.129,.579,.706],[1.844,1.092,1.062,.564,.676]
]
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const mix=(a,b,k)=>a+(b-a)*k
const sides=[-1,1]
export function tesla(body,m,kit,suv,finish){
 const {paint,vent,metal,trim}=m
 const {box,rail,facet,steps,sample,loft,bake,bloom,contact,led,std}=kit
 const id=suv?'modely':'model3',shell=new T.Group()
 body.add(shell)
 paint.color.set(suv?0xe4e7ed:0xb50c27)
 paint.emissive.copy(paint.color).multiplyScalar(.017)
 paint.metalness=suv?.21:.43;paint.roughness=suv?.246:.229
 trim.color.set(0x292d34);vent.color.set(0x090d12);metal.color.set(0x3c424c)
 const shade=std(0x0a131b,.24,.096,{side:T.DoubleSide,transparent:true,opacity:.592,depthWrite:false,envMapIntensity:1.38})
 shade.name='glazing'
 const privacy=shade.clone();privacy.opacity=suv?.906:.694
 privacy.color.set(suv?0x080c11:0x131820);privacy.envMapIntensity=.893
 const glass=shade.clone();glass.opacity=.548
 const roofGlass=std(0x12212f,.36,.124,{side:T.DoubleSide,envMapIntensity:1.23})
 roofGlass.name='glazing'
 const silk=std(0x121418,.25,.22,{side:T.DoubleSide})
 const headliner=std(0x454449,.051,.873,{side:T.DoubleSide})
 const liner=led(0x080a0e,{side:T.DoubleSide})
 liner.name='wheel arch liner'
 const seam=std(0x23242a,.21,.394,{side:T.DoubleSide})
 seam.name='body shut lines'
 const profile=suv?juniper:highland,roof=suv?roofY:roof3
 const frontCut=suv?-2.096:-2.036,rearCut=suv?2.143:2.071
 const start=roof[0][0],end=roof.at(-1)[0]
 const track=suv?.818:.792,r=suv?.355:.334,arch=suv?.431:.382
 const axles=suv?[-1.5025,1.3875]:[-1.492,1.383],windowEnd=suv?1.584:1.526
 const floor=suv?.167:.138
 const opening=teslaOpenings[id],layout=doorLayout(id,opening)
 const second=rearDoor(id,layout,sample)
 const post=opening[2],upperPost=post+.119,quarter=second.quarter
 // Sample each arch by angle, independently of the longitudinal panels.
 // Keep the two windshield joins on exact stations without near-coincident knots.
 const xs=steps(14,frontCut,axles[0]-arch-.0003,z=>z)
 xs.push(...steps(75,axles[0]+arch+.0003,axles[1]-arch-.0003,z=>z))
 xs.push(...steps(21,axles[1]+arch+.0003,rearCut,z=>z))
 for(const a of axles)xs.push(...steps(60,0,Math.PI,t=>a-(arch-.00001)*Math.cos(t)))
 for(const z of [start,end]){
  const near=xs.findIndex(v=>Math.abs(v-z)<.006)
  if(near<0)xs.push(z)
  else xs[near]=z
 }
 xs.sort((a,b)=>a-b)
 const point=(x,y,z)=>[x,y,z]
 const lamps=runningLamps(kit),optics=teslaOptics(kit,m)
 const stop=led(0xff2936,{side:T.DoubleSide}),reflector=std(0x8f0917,.26,.212,{side:T.DoubleSide,emissive:0x3b0307})
 const charge=led(0x52ecff,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const storage=frontStorage(shell,m,kit,id)
 const repeaters=[],plates=new T.Group()
 const frame={storage,optics,suv,profile,frontCut,rearCut,floor,shell,stop,reflector,charge,silk,seam,m,kit}

 for(const s of sides){
  const pt=(x,y,z)=>point(x*s,y,z)
  const line=(mat,pts,d=.004,n)=>rail(shell,mat,pts,d,n||Math.max(10,pts.length))
  const surf=(mat,rows)=>loft(shell,mat,rows,s<0)
  const run=(mat,a,b,count,fn)=>surf(mat,steps(count,a,b,fn))
  function edges(z){
   const [,w,f,b,h,l,v]=sample(profile,z)
   const near=Math.min(...axles.map(a=>Math.abs(a-z)))
   const lower=near<arch?r+Math.sqrt(arch*arch-near*near):floor+.007
   const crisp=smooth(arch,arch+.23,near)*(1-smooth(1.7,2.13,Math.abs(z)))
   const bulge=smooth(1.72,2.193,Math.abs(z))
   const shoulder=smooth(-1.76,-1.16,z)*(1-smooth(.931,1.554,z))
   const hi=Math.max(b+((suv?.938:.799)+.058*z-b)*shoulder,lower+.021)
   const foot=(t,tuck)=>{
    const line=(1-smooth(.523,.925,Math.abs(z+.016)))*smooth(.24,.56,t)*(1-smooth(.669,.858,t))
    // The opening shortens the panel but never changes its cross-section.
    const depth=t*(hi-lower)/(hi-floor-.007)
    const u=tuck*crisp+(depth*depth*.035+depth*.01)*bulge+(suv?.009:.016)*line
    const crease=((suv?-.004:.019)+.029*(z+.396))*line
    return pt(w-u,hi*(1-t)+lower*t+crease,z)
   }
   return [pt(v,l,z),pt(mix(v,w,.34),mix(l,f,.735)+.004,z),
    pt(mix(v,w,.67),f+.001-.024*shoulder,z),pt(mix(v,w,.9)-.008*shoulder,f-(f-hi)*.397,z),
    pt(w-.002,f-(f-hi)*(.623+.294*shoulder),z),pt(w,hi,z),foot(.025,.0004),
    foot(.128,.0015),foot(.28,.008),foot(.449,.021),foot(.551,.028),foot(.608,.032),
    foot(.635,.032),foot(.648,.027),foot(.677,.021),foot(.772,.019),foot(.906,.021),foot(1,.029)]
  }
  function roofAt(z){
   const [,y,glassTop,c,u]=sample(roof,z)
   const sill=edges(z)[0],edge=Math.abs(sill[0])
   const dy=Math.max(0,glassTop-sill[1])
   const tapered=smooth(end-.255,end,z)
   const outer=mix(u,edge,tapered),a=glassTop+Math.min(Math.max(0,y-glassTop)*.554,.079)
   const row=[pt(0,y,z),pt(c*.25,y-.0015,z),pt(c*.51,y-.006,z),pt(c*.787,y-.016,z),
    pt(c*.957,y-.025,z),pt(c,y-.028,z),pt(c+.014,y-.031,z),
    pt(mix(c,outer,.505),Math.min(y-.035,a-.005),z),pt(mix(c,outer,.862),mix(a,glassTop,.46),z),
    pt(outer,glassTop,z),pt(mix(outer,edge,.34)+.017*dy/.4,mix(glassTop,sill[1],.349),z),
    pt(mix(outer,edge,.744)+.01*dy/.4,mix(glassTop,sill[1],.733),z),sill]
   // Beyond the quarter glass the roof rail and C-pillar form one metal
   // surface. A collapsing strip here would fold back under the roof.
   // Close the quarter light on the sill with no inverted triangles.
   // The front edge of the painted return shares its four end vertices.
   const tip=smooth(windowEnd-.039,windowEnd,z)
   if(tip>0)for(let j=9;j<12;j++){
    row[j]=row[j].map((v,i)=>mix(v,sill[i],tip))
   }
   const k=smooth(windowEnd,windowEnd+.116,z)
   if(k>0)for(let j=6;j<12;j++){
    const u=[.09,.238,.415,.59,.758,.895][j-6]
    const drop=mix(y-.028,sill[1],u)+.006*Math.sin(Math.PI*u)
    row[j]=pt(mix(Math.abs(row[j][0]),mix(c,edge,u),k),mix(row[j][1],drop,k),z)
   }
   return row
  }
  const trace=(i,z1,z2,dx=0,dy=0,g=roofAt)=>steps(47,z1,z2,z=>{
   const [x,y,t]=g(z)[i];return [x+s*dx,y+dy,t]
  })
  const sideskin=surf(paint,xs.map(edges))
  sideskin.userData.columns=edges(frontCut).length
  // Curved full-width nose and liftgate closures. No flat vertical end caps.
  function deck(z){
   const [,w,f,b,h,l,v]=sample(profile,z),sill=edges(z)[0]
   const t=z<0?smooth(start-.19,start,z):1-smooth(end,end+.165,z)
   const c=z<0?start:end,band=roofAt(c)
   const gauges=[0,.16,.321,.483,.62,.713,.74,.788,.828,.876,.918,.965,1]
   // Taper the lid back towards the windscreen with a single fair curve.
   const fraction=Math.max(0,Math.min(1,(z-frontCut)/(start-frontCut)))
   const atCut=sample(profile,frontCut)[6]*gauges[7]
   const lid=mix(atCut,Math.abs(band[7][0]),fraction*(.618+.382*fraction))
   const inner=lid/v
   return gauges.map((g,j)=>{
    const outer=gauges[7]
    const u=z>=0?g:j<=7?g*inner/outer:inner+(1-inner)*(g-outer)/(1-outer)
    const q=mix(v*g,Math.abs(band[j][0]),t)
    const origin=mix(v*outer,Math.abs(band[7][0]),t)
    const x=z>=0?q:j<=7?q*lid/origin:lid+(q-origin)*(v-lid)/(v-origin)
    const crown=h*(1-u*u)+l*u*u
    const hood=z<0?.002*Math.cos(u*Math.PI*2.95)-.004*Math.exp(-((u-.772)**2)*80):.002
    return j===12?sill:pt(x,mix(crown+hood,band[j][1],t),z)
   })
  }
  const fore=xs.filter(z=>z<=start).map(deck)
  surf(paint,xs.filter(z=>z>=end).map(deck))
  const ctx={...frame,pt,fore,sideskin,line,surf,run,deck,edges,roofAt,s,running:lamps.guide(s)}
  const nose=fascia(ctx,false),tail=fascia(ctx,true)
  // Continuous windscreen, dark panoramic glass, rail and individually tinted side panes.
  const cross=suv?-.358:-.402,header=suv?.905:.866
  for(const [a,b,mat] of [[start,cross,glass],[cross,header,roofGlass],[header,end,privacy]]){
   const panel=run(mat,a,b,37,z=>roofAt(z).slice(0,6))
   if(mat!==roofGlass)screenPrint(panel,6,5,a,b,mat===privacy)
  }
  run(paint,start,-1.013,11,z=>roofAt(z).slice(9))
  const pillarZ=steps(24,windowEnd,end,z=>z)
  surf(paint,pillarZ.map(z=>roofAt(z).slice(9)))
  // Keep the fixed quarter light on the body when the rear door swings.
  const middle=[upperPost,post+.072,post+.036,post]
  const rearPost=[quarter-.039,quarter-.026,quarter-.013,quarter]
  const turn=windowEnd-.054
  for(const [a,b,mat,part] of [[Array(4).fill(-1.013),middle,shade,'side glass'],
   [middle,rearPost,privacy,'rear side glass'],[rearPost,Array(4).fill(windowEnd),privacy,null]]){
   const from=shell.children.length
   const pane=steps(40,0,1,t=>a.map((edge,j)=>roofAt(mix(edge,b[j],t))[j+9]))
   surf(mat,pane)
   if(part)line(silk,trace(12,a[3],b[3],.004,.003),.012)
   line(metal,trace(12,Math.max(-.94,a[3]),Math.min(b[3],turn+.009),.006,-.005),.0035)
   if(part)kit.collectDoor(shell,from,s,part,mat===privacy).userData.guide={columns:4,sill:3}
  }
  const railZ=[...steps(82,start,rearPost[0],z=>z),
   ...steps(40,rearPost[0],windowEnd,z=>z).slice(1),...pillarZ.slice(1)]
  surf(paint,railZ.map(z=>roofAt(z).slice(5,10)))
  // A padded rail follows the underside of the roof, with a separate
  // return along the glass seal, so body paint stops at the opening.
  run(headliner,start+.06,end-.04,69,z=>{
   const strip=roofAt(z).slice(5,10)
   const inset=strip.map(([x,y,z],k)=>[x-s*(.008+.006*k),y-.01-.009*Math.sin(k*.82),z])
   return [[strip[0][0]-.001*s,strip[0][1]-.001,z],...inset,
    [strip[4][0]-.011*s,strip[4][1]-.008,z],[strip[4][0]-.003*s,strip[4][1]-.002,z]]
  })
  // The shadow band behind the rear glass terminates against the lower
  // rubber seal. It rises with the SUV liftgate but stays on the saloon.
  run(silk,end-.073,end-.008,7,z=>roofAt(z).slice(0,6).map(([x,y,z])=>[x,y-.004,z]))
  surf(silk,roofAt(end-.012).slice(0,6).map(([x,y,z])=>[
   [x,y-.004,z],[x,y-.034,z-.034],[x,y-.064,z-.063],[x,y-.127,z-.067],
   [x,y-.144,z-.035],[x,y-.143,z+.008]
  ]))
  run(headliner,windowEnd+.011,end-.012,24,z=>roofAt(z).slice(8,13).map(([x,y,z],k)=>
   [x-s*(.021+k*.01),y-.028-k*.025,z]))
  line(seam,trace(5,start,end,.002,.001),.005)
  for(const z of [start,cross,header,end])line(silk,roofAt(z).slice(0,6),z===header?.005:.01)
  // One continuous rubber gasket turns back on itself at the quarter
  // light. The small radius is pressed against the outside of the glass.
  line(silk,trace(9,-1.03,rearPost[0],.005),.0116,103)
  const seal=trace(9,rearPost[0]-.004,turn,.005)
  const foot=trace(12,turn,quarter,.004,.003)
  const tip=roofAt(windowEnd-.005)[12],center=[tip[0]+.005*s,tip[1]+.002,tip[2]]
  const curve=(a,b,up)=>{
   const tangent=.029/(a[2]-b[2])
   const p=a.map((v,i)=>v+(v-b[i])*tangent)
   const q=[center[0]-up*.003*s,center[1]+up*(suv?.011:.008),center[2]]
   return steps(24,0,1,t=>{
    const u=1-t
    return a.map((v,i)=>v*u**3+3*t*u*(u*p[i]+t*q[i])+center[i]*t**3)
   })
  }
  const arc=[...curve(seal.at(-1),seal.at(-2),1),...curve(foot[0],foot[1],-1).reverse().slice(1)]
  line(silk,[...seal,...arc.slice(1,-1),...foot],.0115,237)
  for(const [top,bottom,width] of [[upperPost,post,.063],[quarter-.039,quarter,.026]]){
   const pillar=steps(16,0,1,t=>{
    const z=mix(top,bottom,t)
    const strip=roofAt(z).slice(9),j=Math.min(2,Math.floor(t*3)),u=t*3-j
    const [x,y]=strip[j].map((v,i)=>mix(v,strip[j+1][i],u))
    return [[x+s*.011,y,z-width],[x+s*.011,y,z+width]]
   })
   surf(silk,pillar)
   line(seam,pillar.map(([a,b])=>[(a[0]+b[0])/2+s*.004,(a[1]+b[1])/2,(a[2]+b[2])/2]),.0035)
  }
  // Recessed handles, curved shut lines and flush repeater cameras.
  // Work in height rather than vertex number. The bottom of a body
  // station sweeps up over the arch while the shoulder stays level.
  function flank(z,y,push=.002){
   const row=edges(z)
   let j=2
   while(j<row.length-2&&y<row[j+1][1])j++
   const v=row[j],w=row[j+1]
   const t=T.MathUtils.clamp((y-v[1])/(w[1]-v[1]),0,1)
   return [mix(v[0],w[0],t)+push*s,mix(v[1],w[1],t),z]
  }
  for(let k=0;k<2;k++){
   const z=layout.ends(opening[4])[k],cap=edges(z).slice(0,3)
   const curve=steps(54,cap[2][1],opening[3],y=>flank(layout.ends(y)[k],y))
   line(seam,[...cap.slice(0,2),...curve],.0031,75)
  }
  const cap=edges(quarter).slice(0,3)
  const gap=steps(86,cap[2][1],opening[3],y=>flank(second.rearAt(y),y))
  line(seam,[...cap.slice(0,2),...gap],.0027,94)
  line(seam,steps(56,-.956,second.rearAt(opening[3]),z=>flank(z,opening[3]+.007)),.0027)
  for(const z of [suv?.087:.044,suv?1.134:1.087]){
   const outline=steps(34,0,1,t=>{
    const a=2*t-1,r=Math.sin(Math.PI*t)**.37
    const h=(suv?.973:.853)+z*.055+.007*a
    const q=z+.108*a
    const heel=smooth(.56,.88,t)
    return [flank(q,h+.008*r+.015*heel*r,.004),flank(q,h+.005*r+.014*heel*r,.007),
     flank(q,h-.005*r,.008),flank(q,h-.009*r,.004)]
   })
   surf(trim,outline)
   for(const a of [0,3])line(silk,outline.map(p=>p[a]),.0023,36)
  }
  // A short triangular sail runs into the lower bezel. The painted
  // cap wraps over the lens and tucks underneath the rear opening.
  const mw=suv?1.064:1.044,my=suv?1.166:1.028,mz=suv?-.708:-.716
  const mirrorStart=shell.children.length
  const aft=u=>.083+(s<0?.062:.091)*(u-.5)
  const stem=steps(18,0,1,u=>{
   const top=my-.052+.015*u,bottom=top-.029-.057*(1-u)**3
   const ax=s*(mw-.219+.136*u),w=.045+.078*(1-u)**1.72
   const z=mz-.024+.025*u,d=.009+.008*u
   return [[ax,top-.009,z+d],[ax,top,z],[ax,top-.004,z-w*.862],
    [ax,top-.011,z-w],[ax,bottom+.013,z-w*.925],[ax,bottom,z-w*.61],
    [ax,bottom+.002,z-.006],[ax,bottom+.008,z+d*.74],[ax,top-.009,z+d]]
  })
  surf(silk,stem)
  facet(shell,silk,stem[0]);facet(shell,silk,stem.at(-1))
  line(seam,stem[5],.0017,23)
  const mirror=steps(52,0,Math.PI,t=>{
   const u=.5-.5*Math.cos(t)
   const f=Math.max(0,Math.sin(t))**.602,h=.068*f
   const z=aft(u),l=.152+.036*(1-u)
   const a=(y,d)=>[s*(mw-.203+.203*u),my+.009*u+y,z+mz+d*f]
   return [a(-h*.786,.007),a(-h,-.012),a(-h*1.02,-l*.53),a(-h*.916,-l*.86),
    a(-h*.78,-l),a(-h*.675,-l),a(h*.113,-l*.898),a(h*.756,-l*.734),
    a(h*.949,-l*.57),a(h,-l*.292),a(h*.986,-.021),a(h*.939,-.006),a(h*.831,.008)]
  })
  surf(silk,mirror.map(row=>row.slice(0,6)))
  surf(paint,mirror.map(row=>row.slice(5)))
  kit.mirrorPane(shell,m,kit,s,mirror)
  line(seam,mirror.map(row=>row[5]),.0026)
  kit.collectDoor(shell,mirrorStart,s,'door mirror')
  // The wheel arch follows the fender width and closes at both ends.
  for(const axle of axles){
   const contour=(d,dx)=>steps(54,0,Math.PI,t=>{
    const z=axle-d*Math.cos(t)
    return pt(sample(profile,z)[1]+dx,r+d*Math.sin(t),z)
   })
   const lip=contour(arch-.005,suv?.001:-.008),upper=contour(arch+(suv?.049:.042),suv?.006:.004)
   for(const row of [lip,upper]){
    const [a,,b]=row[0],[x,,t]=row.at(-1)
    for(let i=1;i<=6;i++){
     const f=i/6,y=mix(r,floor+.004,f)
     row.unshift([a-s*.009*f,y,b]);row.push([x-s*.009*f,y,t])
    }
   }
   const band=lip.map(([x,y,z],i)=>{
    const [a,b,q]=upper[i]
    return [[a,b,q],[mix(a,x,.32)+s*(suv?.006:.003),mix(b,y,.32),mix(q,z,.32)],
     [x+s*.004,y,z],[x-s*.006,y,z],[x-.042*s,y,z]]
   })
   if(suv)surf(trim,band)
   else{
    surf(trim,band.slice(0,3));surf(trim,band.slice(-3))
    surf(paint,band.slice(2,-2))
   }
   const basin=lip.map(([x,y,z])=>{
    const dz=(axle-z)*.024
    return [[x-.002*s,y-.002,z],[x-.01*s,y-.009,z+dz],[s*.583,y-.009,z+dz]]
   })
   surf(liner,basin)
   for(const [i,d] of [[0,-1],[lip.length-1,1]]){
    const z=lip[i][2]
    surf(liner,steps(6,0,1,(_,j)=>{
     const [a,b,c]=lip[i+(i===0?j:-j)]
     return [[a-s*.023,b-.0001,c],[a-s*.023,b-.0001,c+.036*d],[s*.592,b-.0001,z+.036*d]]
    }))
   }
   facet(shell,liner,basin.map(row=>row[2]))
   for(const row of [band[0],band.at(-1)])facet(shell,vent,row)
   line(silk,lip,suv?.0038:.0022,112)
   if(suv){
    line(silk,upper,.0023)
    const edge=contour(arch+.103,0)
    const flare=edge.map(([,y,z],i)=>{
     const [a,b,c]=upper[i+6]
     const [x]=flank(z,y,.0013)
     return [[x-s*.003,y+.003,z],[x,y,z],
      [mix(x,a,.85)+s*.009,mix(y,b,.85),mix(z,c,.85)],[a,b,c]]
    })
    if(axle>0){
     // Terminate the painted arch at the top of the dark rear valance.
     const belt=z=>mix(.615,.551,smooth(0,1,(rearCut-z)/(rearCut-axle-arch-.0003)))
     const last=flare.findLastIndex(row=>row.every(([,y,z])=>y>belt(z)))
     const join=flare[last].map((p,j)=>{
      const q=flare[last+1][j],d=p[1]-belt(p[2])
      const t=d/(d+belt(q[2])-q[1])
      const z=mix(p[2],q[2],t)
      return [mix(p[0],q[0],t),belt(z),z]
     })
     surf(paint,[...flare.slice(0,last+1),join])
     surf(trim,[join,...flare.slice(last+2)])
    }else surf(paint,flare)
   }else{
    // Run the rolled edge all the way to the sill at each side. The
    // painted return used to stop with a square edge at axle height.
    const rim=upper.map(([a,y,b],i)=>{
     const angle=Math.max(0,Math.min(54,i-6))*Math.PI/54
     const extra=.027*smooth(floor+.023,r,y)
     const z=b-extra*Math.cos(angle),height=y+extra*Math.sin(angle)
     const [x]=flank(z,height,.0006)
     const bend=(u,v)=>[mix(x,a,u)+s*v,mix(height,y,u),mix(z,b,u)]
     return [bend(0,-.004),bend(.003,0),bend(.44,.0012),bend(.857,.0005),bend(1,0)]
    })
    surf(paint,rim)
   }
  }
  const sill=z=>{
   const [,u]=sample(profile,z)
   const dist=Math.min(...axles.map(a=>Math.abs(a-z)))
   const tip=1-smooth(arch+.023,arch+.19,dist)
   const end=Math.max(smooth(1.915,2.128,z),1-smooth(-2.094,-1.94,z))
   const w=u+.014*tip-.019*end
   const h=floor+(suv?.088:.071)-.015*end
   return [pt(w-.052,h+.008,z),pt(w-.014,h+.002,z),pt(w-.011,h-.018,z),
    pt(w-.013,floor+.011,z),pt(w-.039,floor-.002,z),pt(w-.208,floor-.003,z)]
  }
  const rocker=steps(42,axles[0]+arch,axles[1]-arch,sill)
  surf(trim,rocker)
  for(const row of [rocker[0],rocker.at(-1)])facet(shell,trim,row)
  bumperTrim(ctx,nose,axles[0]-arch-.0003,false)
  bumperTrim(ctx,tail,axles[1]+arch+.0003,true)
  if(s===1){
   const mount={...ctx,shell:plates}
   plateMount(mount,nose,false);plateMount(mount,tail,true)
   if(suv)rearLetters(ctx,tail,1.103,y=>.025-.234*(y-1.103))
   else rearLetters(ctx,tail,.896,()=>.0015)
  }
  rearValance({...ctx,tail})
  finish({...ctx,nose,tail})
  repeaters.push(sideRepeater({...ctx,flank}))
 }
 box(shell,liner,0,floor+.034,0,1.132,.072,4.369)
 const mountLid=storage.finish()
 bake(shell)
 rollArches(shell,axles,arch,r,.029)
 // Turn both bumper corners up towards the wheel openings. Keep the
 // rocker height constant between the axles and leave the wheels in place.
 for(const part of shell.children){
  if(!part.isMesh||part.position.lengthSq()>.00001)continue
  const g=part.geometry,p=g.attributes.position
  let changed=false
  for(let j=0;j<p.count;j++){
   const y=p.getY(j),z=p.getZ(j),a=Math.abs(z)
   if(y>.45||a<1.766)continue
   const low=1-smooth(floor+.008,.45,y)
   const rise=z>0?(suv?.082:.042)*smooth(1.775,2.224,a):.04*smooth(1.92,2.29,a)
   p.setY(j,y+rise*low)
   changed=true
  }
  if(changed){g.computeVertexNormals();p.needsUpdate=true}
 }
 // Pull in only the extremities of the trim, door grips and small cameras.
 // Keep the measured half-width (excluding the two mirrors) at the arches.
 const edge=suv?.96:.924
 const panels=shell.children.filter(o=>o.isMesh&&!o.material.map&&o.position.lengthSq()<.00001)
 let half=0
 for(const o of panels){
  o.geometry.computeBoundingBox()
  half=Math.max(half,o.geometry.boundingBox.max.x,-o.geometry.boundingBox.min.x)
 }
 const correction=half-edge
 for(const o of [...panels,...repeaters]){
  const g=o.geometry,p=g.attributes.position
  if(!g.boundingBox)g.computeBoundingBox()
  if(g.boundingBox.max.x<edge-.067&&g.boundingBox.min.x>-edge+.067)continue
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)
   p.setX(i,x-Math.sign(x)*correction*smooth(edge-.067,half,Math.abs(x)))
  }
  p.needsUpdate=true;g.computeBoundingBox();g.computeVertexNormals()
 }
 for(const o of [...panels,...storage.lid.children])if(o.material===paint||o.material===trim){
  for(const region of o.geometry.userData.panels||[])panelNormals(o,...region)
  if(o.geometry.userData.seams)joinPaint(o.geometry)
 }
 // The lower bumper returns upward, but the metal plate and its frame
 // stay flat and move as one piece when the sedan's boot is opened.
 bake(plates)
 shell.add(...plates.children)
 mountLid()
 cabinDetail(body,m,kit,id)
 const drive=roadWheels(body,m,kit,axles.map(z=>[z,track,r,suv?.255:.235,suv?19:18,suv?'255 / 45 R19':'235 / 45 R18']),suv?'y':'3')
 contact(body,false)
 const glows=suv?[bloom(shell,'#ff1426',0,1.045,2.309,2.23,.219)]:sides.map(s=>bloom(shell,'#ff1321',s*.646,.888,2.263,.79,.244))
 const high=led('#ff101a',{transparent:true,depthWrite:false})
 const brakeZ=suv?1.221:1.744,brakeY=sample(roof,brakeZ)[1]+.002
 const brakeLens=box(shell,high,0,brakeY,brakeZ,.427,.011,.026,.355)
 brakeLens.renderOrder=4;brakeLens.name='high stop light'
 const jet=bloom(shell,'#32dfff',0,.21,(suv?2.3985:2.36)+.055,2.318,.29)
 return state=>{
  const {dt=0,speed=0,steer=0,brake=false,boost=false,light}=state
  drive(dt,speed,steer)
  lamps.update(state);optics.update(light)
  stop.color.set(brake?0xff8279:light==='off'?0x9d0a14:0xff2534)
  high.opacity=brake?1:0
  for(const glow of glows)glow.opacity=brake?.61:light==='off'?.034:.183
  charge.opacity=boost?.93:0;jet.opacity=boost?.72:0
 }
}
