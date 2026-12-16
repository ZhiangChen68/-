import {frontStorage} from './frunk.js'
import * as T from 'three'
import {gt3Rear,gt3Script} from './gt3-rear.js'
import {gt3Hood,gt3Nose} from './gt3-front.js'
import {crest} from './insignia.js'
import {roadWheels,cabinDetail,sinkCabin,glazing,shapeSport,rollArches} from './automotive.js'

const sides=[-1,1], axles=[-1.267,1.19], radius=.368, arch=.385
const {abs,sin,cos,PI,sqrt,max,min}=Math
const sat=t=>max(0,min(1,t))
const blend=(a,b,t)=>a+(b-a)*t

export function porsche(body,m,kit){
 const {paint,glass,trim,chrome,metal,vent,white}=m
 const {box,pod,strut,loft,facet,sample,steps,bake,badge,contact,bloom,led}=kit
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
 const enamel=kit.std('#ffffff',.194,.24,{side:T.DoubleSide,alphaTest:.32,map:kit.texture(256,256,c=>{
  c.translate(128,128);c.scale(2.75,2.75);crest(c)
 })})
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
 const storage=frontStorage(frame,m,kit,'porsche')
 const front=gt3Nose(frame,m,kit)
 const rear=gt3Rear(frame,m,kit,{stop,reflector,flame})
 const bow=(x,z)=>z+(z<0?1-.384*T.MathUtils.smoothstep(-z,2.059,2.278):-.78)*max(0,abs(z)-1.793)**2*x*x
 for(const s of sides){
  const pt=(x,y,z)=>[x*s,y,bow(x,z)]
  const bodyRow=z=>{
   const [,w,h,f,b]=sample(hull,z)
   const d=min(...axles.map(a=>abs(z-a)))
   const bottom=d<arch?radius+(z>0?.022:0)+sqrt(arch*arch-d*d):.135+.089*T.MathUtils.smoothstep(z,1.61,2.259)
   const flush=max(1-T.MathUtils.smoothstep(d,arch,arch+.273),T.MathUtils.smoothstep(abs(z),1.83,2.25))
   const line=max(bottom+.02,b)
   const knuckle=radius+(z>0?.022:0)
   // Keep the shoulder highlight independent of the vertical jamb at
   // the end of the arch. The flat side of the flare has one width.
   const edge=blend(bottom,max(bottom,knuckle),flush)
   const rise=f-h
   const row=[pt(0,h,z),pt(.32*w,h-.004,z),pt(.458*w,h-.017,z),pt(.523*w,h-.011+.1*rise,z),
    pt(.629*w,h+.66*rise-.009,z),pt(.702*w,f-.012,z),pt(.78*w,f,z),pt(.85*w,f-.009,z),
    pt(.916*w,f-.017-.15*(f-line),z),pt(.968*w,blend(f,line,.56),z),pt(.993*w,blend(f,line,.78),z),
    pt(w,line,z),pt((.999+.001*flush)*w,blend(line,edge,.176),z),
    pt((.973+.027*flush)*w,blend(line,bottom,.45),z),
    pt((.963+.037*flush)*w,blend(line,bottom,.73),z),
    pt((.97+.03*flush)*w,blend(line,bottom,.91),z),pt((.979+.021*flush)*w,bottom,z)]
   if(z<-2.055){
    const fade=T.MathUtils.smoothstep(z,-2.278,-2.055)
    for(let k=0;k<9;k++)row[k][1]=blend(h-.016*(row[k][0]/w)**2,row[k][1],fade)
   }
   return row
  }
  const stations=steps(64,-2.278,axles[0]-arch-.0002,z=>z)
  stations.push(...steps(37,axles[0]+arch+.0002,axles[1]-arch-.0002,z=>z))
  stations.push(...steps(34,axles[1]+arch+.0002,2.259,z=>z))
  for(const axle of axles)stations.push(...steps(36,0,PI,t=>axle-(arch-.00001)*cos(t)))
  stations.push(-2.216,-.904)
  const rows=stations.sort((a,b)=>a-b).map(bodyRow)
  sinkCabin(rows,-.867,.822,.695)
  const skin=gt3Hood({frame,m,s,rows,kit,bow,storage,top})
  for(const row of [rows.at(-1)]){
   loft(frame,paint,row.slice(0,12).map(([x,y,z])=>[[x,y,z],[x*.913,.722,z-.05],[x*.911,.135,z-.031]]),s*(row[0][2])<0)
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
    const offset=axle<0?.0074:0
    return [lipAt(.042,-.005),lipAt(.017,.003+offset*.69),lipAt(.002,.006+offset),lipAt(-.004,.003+offset),lipAt(-.004,-.03)]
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
  if(s===1){
   const uv=[]
   const emblem=loft(storage.lid,enamel,steps(16,-1,1,t=>steps(8,-1,1,u=>{
    uv.push(.5-.5*u,.5+.5*t)
    const [x,y,z]=top(Math.abs(u)*.031,-2.163+.036*t,.0028)
    return [Math.sign(u)*x,y,z]
   })))
   emblem.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   emblem.name='bonnet badge'
  }
  const light=(x,z,h)=>[s*(.718+.146*x+.014*z),.658+.121*z-.014*x+h,-2.025+.137*z+.025*x-h*.56]
  const eye=(r,h)=>steps(44,0,2*PI,t=>light(r*cos(t),r*sin(t),h))
  const base=steps(44,0,2*PI,t=>top(.714+.191*cos(t)+.011*sin(t),-2.039+.226*sin(t),-.003))
  const edge=eye(1.065,.002)
  const slope=base.map((point,j)=>point.map((p,k)=>blend(p,edge[j][k],.558)+(k===1?.009:k===2?-.002:0)))
  loft(frame,paint,[base,slope,edge,eye(1.012,.008)])
  loft(frame,vent,[eye(1.018,.01),eye(.945,.014),eye(.64,.019),eye(.31,.019),eye(0,.018)])
  rail(chrome,eye(.961,.019),.0042,52)
  rail(metal,eye(.876,.018),.0025,52)
  rail(glass,eye(.801,.019),.005,52)
  // Each of the four horizontal matrix elements sits in its own reflector.
  for(const tx of sides)for(const tz of sides){
   const z=tz*.337
   const path=steps(12,0,1,u=>{
    const k=tx*(.236+.511*u),y=z+tz*.016*u
    const t=(2*u-1)**8
    return [light(k,y-.092+.046*t,.014),light(k,y-.054+.025*t,.027),
     light(k,y+.047-.021*t,.028),light(k,y+.091-.035*t,.016)]
   })
   loft(frame,metal,path,s>0)
   loft(frame,white,steps(12,0,1,u=>{
    const k=tx*(.241+.468*u),h=z+tz*.015*u,w=.027-.012*(u*2-1)**8
    return [light(k,h-w,.031),light(k,h+w,.031)]
   }),s<0)
   pod(frame,chrome,...light(.146*tx,z*.52,.022),.012,.009,.013)
   pod(frame,glass,...light(.148*tx,z*.52,.031),.01,.009,.009)
  }
  const cover=kit.std(0x273e57,.33,.096,{side:T.DoubleSide,transparent:true,opacity:.286,depthWrite:false})
  loft(frame,cover,[eye(1.009,.012),eye(.912,.031),eye(.66,.049),eye(.34,.057),eye(0,.058)])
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
   const filler=steps(50,0,PI*2,t=>top(.859+.059*sin(t),-1.063+.096*cos(t),.0032))
   rail(trim,filler,.0021,52)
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
  gt3Script(frame,kit,s*.941,.226,-.586,.164,.041,s*PI*.5)
  kit.collectDoor(frame,frame.children.length-1,s,'door lettering')
  front({s,bow,pt,hull,sample,rail,section:rows[0],axle:axles[0],arch})
  // Rear glass to engine deck. The vertical vanes echo the raised centre brake light.
  const deck=(x,z,y)=>top(x,z,y)
  loft(frame,vent,steps(16,1.529,1.982,z=>steps(8,0,.554,x=>deck(x,z,.012))),s<0)
  for(let i=0;i<9;i++){
   const x=.049+i*.059
   loft(frame,trim,steps(11,1.529,1.974,z=>[deck(x-.011,z,.011),deck(x-.009,z,.032),
    deck(x+.009,z,.032),deck(x+.011,z,.011)]),s<0)
  }
  rail(stop,steps(11,1.582,1.926,z=>deck(.013,z,.026)),.0085)
  const segments=sides.flatMap(x=>sides.map(z=>[
   light(.239*x,.337*z,.044),light(.717*x,.353*z,.044)
  ]))
  rear({s,pt,top,bow,rail,segments,skin,rows,axle:axles[1],arch})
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
 box(frame,vent,0,.143,0,1.26,.056,3.98)
 // Tail script and recessed number plates.
 box(frame,trim,0,.361,-2.322,.498,.157,.042)
 badge(frame,0,.361,-2.347,.457,.137,'P J  •  9 1 1','#1b2a40','#f7fafe',PI).name='frontLicense'
 box(frame,trim,0,.49,2.309,.486,.145,.026)
 badge(frame,0,.49,2.326,.458,.126,'PJ • 911','#142136','#edf3ff')
 // Follow the actual lamp and bumper curvature. A flat label would hover
 // beyond the lens at both ends when viewed across the rear quarter.
 const conform=(label,w,h,segments,place)=>{
  label.geometry.dispose()
  label.geometry=new T.PlaneGeometry(w,h,segments,4)
  const v=label.geometry.attributes.position
  for(let i=0;i<v.count;i++)v.setXYZ(i,...place(v.getX(i),v.getY(i)))
 }
 conform(gt3Script(frame,kit,0,0,0,.165,.041),.165,.041,14,(x,y)=>
  [x,.703+y,bow(x,2.259)+.054-.738*y])
 const name=badge(frame,0,0,0,.722,.039,'P O R S C H E','transparent','#bec6ce')
 name.material.transparent=true
 conform(name,.722,.039,48,(x,y)=>[x,.79+y-.019*x*x,bow(x,2.259)+.069])
 const glow=bloom(frame,'#ff162b',0,0,0,1.772,.149)
 const strip=frame.children.find(o=>o.material===glow)
 conform(strip,1.772,.149,56,(x,y)=>[x,.821+y-.019*x*x,bow(x,2.259)+.084])
 const mountLid=storage.finish()
 bake(frame)
 rollArches(frame,axles,arch,.38,.044)
 shapeSport(frame,'porsche')
 mountLid()
 cabinDetail(body,m,kit,'porsche')
 const drive=roadWheels(body,m,kit,[[axles[0],.8005,.34325,.255,20,'255 / 35 ZR20'],[axles[1],.7765,.3612,.315,21,'315 / 30 ZR21']],'gt3')
 contact(body,false)
 return ({speed=0,steer=0,brake=false,boost=false,dt=0,light})=>{
  drive(dt,speed,steer)
  stop.color.set(brake?'#ff998b':light==='off'?'#bf1026':'#ff2741')
  glow.opacity=brake?.556:light==='off'?.04:.193
  flame.opacity=boost?.98:0
 }
}
