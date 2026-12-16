import * as T from 'three'
import {fascia} from './tesla-fascia.js'
import {cabinDetail,roadWheels,rollArches} from './automotive.js'

// Body stations in metres, +Z toward the rear. The vertical values specify
// shoulder, beltline, bonnet/deck, glass sill and the half-width at the sill.
// Five-seat Model Y and rear-drive Model 3, independent silhouettes and tracks.
const juniper=[
 [-2.3985,.785,.816,.70,.786,.791,.707],[-2.298,.879,.847,.769,.844,.836,.738],
 [-2.138,.904,.867,.831,.88,.87,.765],[-1.909,.947,.962,.903,.977,.948,.793],
 [-1.62,.95,1.012,.943,1.018,.989,.816],[-1.35,.944,1.031,.956,1.055,1.014,.838],
 [-1.164,.935,1.043,.956,1.081,1.031,.831],[-.86,.932,1.059,.966,1.09,1.053,.854],
 [-.48,.935,1.079,.986,1.10,1.067,.861],[-.06,.937,1.094,1.004,1.122,1.082,.868],
 [.42,.939,1.116,1.025,1.129,1.103,.865],[.867,.946,1.137,1.053,1.16,1.128,.844],
 [1.17,.954,1.156,1.079,1.187,1.162,.825],[1.406,.957,1.173,1.096,1.23,1.211,.799],
 [1.651,.952,1.18,1.098,1.261,1.267,.741],[1.859,.94,1.17,1.083,1.239,1.22,.715],
 [2.092,.92,1.162,1.063,1.207,1.184,.693],[2.238,.888,1.158,1.043,1.184,1.163,.684],
 [2.3985,.808,1.163,1.059,1.212,1.188,.643]
]
const highland=[
 [-2.36,.723,.651,.574,.621,.655,.67],[-2.262,.825,.716,.615,.705,.711,.707],
 [-2.053,.883,.785,.731,.784,.786,.748],[-1.881,.902,.856,.762,.848,.849,.769],
 [-1.564,.912,.891,.808,.891,.888,.784],[-1.322,.909,.914,.836,.928,.911,.797],
 [-1.14,.898,.927,.858,.954,.924,.817],[-.959,.891,.936,.866,.962,.94,.826],
 [-.518,.889,.951,.882,.972,.949,.839],[-.05,.888,.966,.898,.991,.968,.843],
 [.44,.891,.989,.925,1.008,.989,.843],[.849,.902,1.016,.948,1.045,1.018,.826],
 [1.154,.919,1.045,.979,1.068,1.045,.819],[1.375,.924,1.067,.994,1.099,1.095,.784],
 [1.60,.919,1.081,1.001,1.131,1.132,.699],[1.856,.912,1.067,.978,1.078,1.061,.692],
 [2.069,.895,1.037,.958,1.023,1.039,.666],[2.228,.862,1.025,.948,1.005,1.018,.646],
 [2.36,.798,1.031,.946,1.048,1.041,.605]
]
// Roof height, upper glass line and half widths of roof and daylight opening.
const roofY=[
 [-1.164,1.081,1.033,.791,.833],[-1.025,1.157,1.045,.772,.844],
 [-.807,1.293,1.199,.749,.803],[-.593,1.416,1.311,.724,.778],
 [-.363,1.509,1.407,.698,.741],[-.128,1.574,1.466,.678,.73],
 [.088,1.608,1.498,.664,.722],[.328,1.622,1.513,.658,.717],
 [.52,1.624,1.515,.65,.709],[.778,1.605,1.491,.644,.714],
 [1.048,1.562,1.446,.637,.718],[1.312,1.498,1.381,.622,.731],
 [1.522,1.429,1.319,.603,.743],[1.651,1.38,1.269,.589,.741],
 [1.83,1.315,1.231,.588,.709],[2.12,1.203,1.18,.6,.631]
]
const roof3=[
 [-1.14,.954,.924,.786,.818],[-1.012,1.017,.935,.766,.829],
 [-.795,1.144,1.064,.747,.798],[-.551,1.266,1.176,.712,.765],
 [-.322,1.344,1.254,.682,.733],[-.085,1.401,1.313,.667,.716],
 [.185,1.436,1.348,.651,.709],[.402,1.442,1.356,.638,.706],
 [.671,1.424,1.33,.628,.704],[.932,1.381,1.291,.605,.712],
 [1.215,1.306,1.219,.592,.715],[1.43,1.238,1.157,.585,.709],
 [1.551,1.197,1.116,.579,.706],[1.844,1.092,1.062,.564,.656],
 [2.033,1.029,1.003,.557,.641]
]
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const mix=(a,b,k)=>a+(b-a)*k
const sides=[-1,1]
export function tesla(body,m,kit,suv,finish){
 const {paint,vent,metal,trim,white,red,chrome}=m
 const {box,rail,facet,steps,sample,loft,pod,bake,bloom,contact,led,std,strut,badge}=kit
 const id=suv?'modely':'model3',shell=new T.Group()
 body.add(shell)
 paint.color.set(suv?0xe4e7ed:0xb50c27)
 paint.emissive.copy(paint.color).multiplyScalar(.017)
 paint.metalness=suv?.21:.43;paint.roughness=suv?.246:.229
 trim.color.set(0x292d34);vent.color.set(0x090d12);metal.color.set(0x3c424c)
 const shade=std(0x0a1821,.24,.106,{side:T.DoubleSide,transparent:true,opacity:.53,depthWrite:false,envMapIntensity:1.54})
 shade.name='glazing'
 const privacy=shade.clone();privacy.opacity=.807
 const glass=shade.clone();glass.opacity=.46
 const roofGlass=std(0x12212f,.36,.124,{side:T.DoubleSide,envMapIntensity:1.23})
 roofGlass.name='glazing'
 const silk=std(0x121418,.25,.22,{side:T.DoubleSide})
 const seam=std(0x23242a,.21,.394,{side:T.DoubleSide})
 const profile=suv?juniper:highland,roof=suv?roofY:roof3
 const frontCut=suv?-2.096:-2.036,rearCut=suv?2.143:2.071
 const start=roof[0][0],end=roof.at(-1)[0]
 const track=suv?.818:.792,r=suv?.355:.334,arch=suv?.431:.397
 const axles=suv?[-1.5025,1.3875]:[-1.492,1.383],windowEnd=suv?1.637:1.526
 const floor=suv?.167:.138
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
 const stop=led(0xff2936,{side:T.DoubleSide}),reflector=std(0x8f0917,.26,.212,{side:T.DoubleSide,emissive:0x3b0307})
 const charge=led(0x52ecff,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const frame={suv,profile,frontCut,rearCut,floor,shell,stop,reflector,charge,silk,seam,m,kit}

 for(const s of sides){
  const pt=(x,y,z)=>point(x*s,y,z)
  const line=(mat,pts,d=.004,n)=>rail(shell,mat,pts,d,n||Math.max(10,pts.length))
  const surf=(mat,rows)=>loft(shell,mat,rows,s<0)
  const run=(mat,a,b,count,fn)=>surf(mat,steps(count,a,b,fn))
  function edges(z){
   const [,w,f,b,h,l,v]=sample(profile,z)
   const near=Math.min(...axles.map(a=>Math.abs(a-z)))
   const lower=near<arch?r+Math.sqrt(arch*arch-near*near):floor+.007
   const crisp=smooth(arch,arch+.17,near)*(1-smooth(1.7,2.13,Math.abs(z)))
   const bulge=smooth(1.72,2.193,Math.abs(z))
   const hi=Math.max(b,lower+.021)
   const foot=(t,tuck)=>{
    const line=(1-smooth(.633,.977,Math.abs(z+.086)))*smooth(.38,.717,t)*(1-smooth(.781,.993,t))
    const u=tuck*crisp+(t*t*.042+t*.009)*bulge+.012*line
    const crease=.037*(z+.396)*line
    return pt(w-u,hi*(1-t)+lower*t+crease,z)
   }
   return [pt(v,l,z),pt(mix(v,w,.34),mix(l,f,.735)+.004,z),
    pt(mix(v,w,.67),f+.001,z),pt(mix(v,w,.9),f-(f-hi)*.229,z),
    pt(w-.002,f-(f-hi)*.623,z),pt(w,hi,z),foot(.037,.002),
    foot(.173,.004),foot(.427,.014),foot(.602,.031),foot(.695,.047),
    foot(.749,.051),foot(.776,.033),foot(.889,.032),foot(.967,.033),foot(1,.031)]
  }
  function roofAt(z){
   const [,y,glassTop,c,u]=sample(roof,z)
   const sill=edges(z)[0],edge=Math.abs(sill[0])
   const dy=Math.max(0,glassTop-sill[1])
   const tapered=smooth(end-.255,end,z)
   const outer=mix(u,edge,tapered),a=glassTop+Math.min(Math.max(0,y-glassTop)*.711,.092)
   return [pt(0,y,z),pt(c*.25,y-.0015,z),pt(c*.51,y-.006,z),pt(c*.787,y-.016,z),
    pt(c*.957,y-.027,z),pt(c,y-.031,z),pt(c+.014,y-.034,z),
    pt(mix(c,outer,.505),a-.005,z),pt(mix(c,outer,.862),mix(a,glassTop,.46),z),
    pt(outer,glassTop,z),pt(mix(outer,edge,.34)+.017*dy/.4,mix(glassTop,sill[1],.349),z),
    pt(mix(outer,edge,.744)+.01*dy/.4,mix(glassTop,sill[1],.733),z),sill]
  }
  const trace=(i,z1,z2,dx=0,dy=0,g=roofAt)=>steps(47,z1,z2,z=>{
   const [x,y,t]=g(z)[i];return [x+s*dx,y+dy,t]
  })
  surf(paint,xs.map(edges))
  // Curved full-width nose and liftgate closures. No flat vertical end caps.
  function deck(z){
   const [,w,f,b,h,l,v]=sample(profile,z),sill=edges(z)[0]
   const t=z<0?smooth(start-.19,start,z):1-smooth(end,end+.165,z)
   const c=z<0?start:end,band=roofAt(c)
   const gauges=[0,.16,.321,.483,.62,.713,.74,.788,.828,.876,.918,.965,1]
   return gauges.map((u,j)=>{
    const x=mix(v*u,Math.abs(band[j][0]),t)
    const crown=h*(1-u*u)+l*u*u
    const hood=z<0?.002*Math.cos(u*Math.PI*2.95)-.004*Math.exp(-((u-.772)**2)*80):.002
    return j===12?sill:pt(x,mix(crown+hood,band[j][1],t),z)
   })
  }
  surf(paint,xs.filter(z=>z<=start).map(deck))
  surf(paint,xs.filter(z=>z>=end).map(deck))
  const ctx={...frame,pt,line,surf,run,deck,edges,s}
  const nose=fascia(ctx,false),tail=fascia(ctx,true)
  // Continuous windscreen, dark panoramic glass, rail and individually tinted side panes.
  const cross=suv?-.358:-.402,header=suv?.905:.866
  for(const [a,b,mat] of [[start,cross,glass],[cross,header,roofGlass],[header,end,privacy]]){
   run(mat,a,b,37,z=>roofAt(z).slice(0,6))
  }
  run(paint,start,-1.013,11,z=>roofAt(z).slice(9))
  run(paint,windowEnd,end,24,z=>roofAt(z).slice(9))
  // Both panes share the slanted edge of the B pillar.
  for(const mat of [shade,privacy]){
   const from=shell.children.length
   const pane=steps(40,0,1,t=>[.283,.248,.213,.178].map((edge,j)=>{
    const z=mat===shade?mix(-1.013,edge,t):mix(edge,windowEnd,t)
    return roofAt(z)[j+9]
   }))
   surf(mat,pane)
   if(mat===shade){
    line(silk,trace(12,-1.014,.178,.004,.003),.014)
    line(metal,trace(12,-.94,.178,.006,-.005),.0035)
    kit.collectDoor(shell,from,s,'side glass')
   }
  }
  run(paint,start,end,88,z=>roofAt(z).slice(5,10))
  line(seam,trace(5,start,end,.002,.001),.005)
  for(const z of [start,cross,header,end])line(silk,roofAt(z).slice(0,6),z===header?.005:.01)
  line(silk,trace(9,-1.03,windowEnd,.005),.013)
  line(silk,trace(12,.178,windowEnd,.004,.003),.014)
  line(metal,trace(12,.178,windowEnd-.024,.006,-.005),.0035)
  for(const [top,bottom,width] of [[.283,.178,.058],[1.218,1.145,.031]]){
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
  function flank(z,k,push=.003){
   const row=edges(z).slice(0,15)
   const j=Math.min(13,Math.floor(k)),t=k-j
   const [x,y,u]=row[j].map((v,i)=>mix(v,row[j+1][i],t))
   return [x+push*s,y,u]
  }
  for(const [a,b,f] of [[-.979,-.957,-.037],[.204,.132,-.019],[1.365,.781,.054]]){
   const gap=steps(32,0,1,t=>flank(mix(a,b,t*t*(3-2*t))+f*Math.sin(t*Math.PI),14*t,.0023))
   line(seam,gap,.0039)
  }
  for(const z of [.005,1.038]){
   const a=steps(11,-.105,.105,u=>{
    const [x,y,q]=flank(z+u,4.84,.006)
    return [x,y+.04*u,q]
   })
   line(silk,a,.0095)
   line(silk,a.slice(8).map(([x,y,q])=>[x-s*.001,y+.006,q]),.0095)
  }
  line(seam,steps(36,frontCut,start,z=>deck(z)[7]),.0031)
  const camera=flank(-1.114,6,.001)
  const [x,y,z]=camera
  const lens=steps(23,0,1,t=>{
   const q=z-.098+.193*t,h=.064*Math.sin(Math.PI*t**.517)**.387*(1-.785*t)
   return [[x+s*.001,y+.007+.022*t,q],[x+s*.009,y+.003+.02*t,q],[x+s*.01,y+.002+.02*t-.58*h,q],
    [x+s*.012,y+.002+.022*t-h,q],[x-s*.018,y+.008+.022*t-.93*h,q]]
  })
  surf(silk,lens)
  line(metal,lens.map(a=>a[1]),.0021)
  pod(shell,vent,x+.012*s,y-.015,z-.051,.006,.017,.027)
  pod(shell,m.glass,x+.015*s,y-.013,z-.042,.006,.011,.016)
  // The mirror has a painted cap, a black lower bezel and a glass insert.
  const mw=suv?1.06:1.04,my=suv?1.102:.997,mz=-.775
  const mirrorStart=shell.children.length
  strut(shell,silk,[s*(mw-.227),my-.071,mz-.057],[s*(mw-.129),my-.035,mz],.041,.049)
  const mirror=steps(25,0,1,u=>{
   const x=mw-.212+.212*u,h=.057*Math.sin(Math.PI*u)**.372+.004
   const a=(y,z)=>[s*x,my+.034*u+y,mz+.075*u+z]
   return [a(-h,.06),a(-h*.95,-.022),a(-h*.64,-.064),a(.12*h,-.1),a(.92*h,-.068),a(h,.023),a(h*.91,.062)]
  })
  surf(silk,mirror.map(row=>row.slice(0,4)))
  surf(paint,mirror.map(row=>row.slice(3)))
  surf(chrome,mirror.map(row=>[row[0],row[6]]))
  line(silk,mirror.map(row=>row[6]),.006)
  kit.collectDoor(shell,mirrorStart,s,'door mirror')
  // The wheel arch follows the fender width and closes at both ends.
  for(const axle of axles){
   const contour=(d,dx)=>steps(54,0,Math.PI,t=>{
    const z=axle-d*Math.cos(t)
    return pt(sample(profile,z)[1]+dx,r+d*Math.sin(t),z)
   })
   const lip=contour(arch-.006,.001),upper=contour(arch+(suv?.038:.023),-.008)
   for(const row of [lip,upper]){
    const [a,,b]=row[0],[x,,t]=row.at(-1)
    for(let i=1;i<=6;i++){
     const f=i/6,y=mix(r,floor+.004,f)
     row.unshift([a-s*.009*f,y,b]);row.push([x-s*.009*f,y,t])
    }
   }
   const band=lip.map(([x,y,z],i)=>{
    const [a,b,q]=upper[i]
    return [[a,b,q],[mix(a,x,.32)+s*.006,mix(b,y,.32),mix(q,z,.32)],
     [x+s*.004,y,z],[x-s*.006,y,z],[x-.042*s,y,z]]
   })
   surf(suv?trim:paint,band)
   surf(vent,lip.map(([x,y,z])=>[[x-.017*s,y-.002,z],[s*.594,y-.002,z]]))
   facet(shell,vent,lip.map(([,y,z])=>[s*.598,y,z]))
   for(const row of [band[0],band.at(-1)])facet(shell,vent,row)
   line(suv?trim:paint,lip,.0035)
  }
  const sill=z=>{
   const [,u]=sample(profile,z)
   const dist=Math.min(...axles.map(a=>Math.abs(a-z)))
   const tip=1-smooth(arch+.023,arch+.19,dist)
   const end=Math.max(smooth(1.915,2.128,z),1-smooth(-2.094,-1.94,z))
   const w=u+.017*tip-.011*end
   const h=floor+(suv?.088:.071)-.017*end
   return [pt(w-.043,h+.008,z),pt(w-.012,h+.002,z),pt(w-.009,h-.018,z),
    pt(w-.013,floor+.011,z),pt(w-.039,floor-.002,z),pt(w-.208,floor-.003,z)]
  }
  for(const [a,b] of [[axles[0]+arch,axles[1]-arch],[frontCut,axles[0]-arch],[axles[1]+arch,rearCut]]){
   const rows=steps(42,a,b,sill)
   surf(trim,rows)
   for(const row of [rows[0],rows.at(-1)])facet(shell,trim,row)
  }
  finish({...ctx,nose,tail})
 }
 box(shell,vent,0,floor+.034,0,1.424,.072,4.369)
 bake(shell)
 rollArches(shell,axles,arch,r,.029)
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
 for(const o of panels){
  const g=o.geometry,p=g.attributes.position
  if(g.boundingBox.max.x<edge-.067&&g.boundingBox.min.x>-edge+.067)continue
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)
   p.setX(i,x-Math.sign(x)*correction*smooth(edge-.067,half,Math.abs(x)))
  }
  p.needsUpdate=true;g.computeBoundingBox();g.computeVertexNormals()
 }
 cabinDetail(body,m,kit,id)
 const drive=roadWheels(body,m,kit,axles.map(z=>[z,track,r,suv?.255:.235,suv?19:18,suv?'255 / 45 R19':'235 / 45 R18']),suv?'y':'3')
 contact(body,false)
 const glows=suv?[bloom(shell,'#ff1426',0,1.015,2.369,2.23,.219)]:sides.map(s=>bloom(shell,'#ff1321',s*.646,.888,2.305,.79,.244))
 const high=led('#ff101a',{transparent:true,depthWrite:false})
 const brakeZ=suv?1.47:1.61,brakeY=sample(roof,brakeZ)[1]+.006
 box(shell,high,0,brakeY,brakeZ,.487,.012,.025,.32)
 const jet=bloom(shell,'#32dfff',0,.21,(suv?2.3985:2.36)+.055,2.318,.29)
 return ({dt=0,speed=0,steer=0,brake=false,boost=false,light})=>{
  drive(dt,speed,steer)
  stop.color.set(brake?0xff8279:light==='off'?0x9d0a14:0xff2534)
  high.opacity=brake?1:0
  for(const glow of glows)glow.opacity=brake?.61:light==='off'?.034:.183
  charge.opacity=boost?.93:0;jet.opacity=boost?.72:0
 }
}
