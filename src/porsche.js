import {sportOpenings,doorLayout} from './doors.js'
import {gt3Wing} from './gt3-wing.js'
import {screenPrint} from './screen-print.js'
import {coupeMirrors} from './door-mirror.js'
import {frontStorage} from './frunk.js'
import * as T from 'three'
import {gt3Rear,gt3Script} from './gt3-rear.js'
import {gt3Hood,gt3Nose,gt3Headlamp} from './gt3-front.js'
import {crest} from './insignia.js'
import {roadWheels,cabinDetail,sinkCabin,glazing,shapeSport,rollArches,runningLamps,plateCarrier} from './automotive.js'

const sides=[-1,1], axles=[-1.267,1.19], radius=.368, arch=.385,rearRise=.035
const {abs,sin,cos,PI,sqrt,max,min}=Math
const sat=t=>max(0,min(1,t))
const blend=(a,b,t)=>a+(b-a)*t

export function porsche(body,m,kit){
 const {paint,glass,trim,metal,vent}=m
 const lamps=runningLamps(kit)
 const opening=sportOpenings.porsche,door=doorLayout('porsche',opening)
 const {box,pod,loft,facet,sample,steps,bake,badge,contact,bloom,led}=kit
 const frame=new T.Group()
 body.add(frame)
 const rail=(mat,pts,r,n=max(8,pts.length))=>kit.rail(frame,mat,pts,r,n)
 paint.color.set('#2285cb');paint.emissive.set('#000d1d')
 paint.metalness=.35;paint.roughness=.224
 glass.color.set('#102035')
 const windowGlass=glazing()
 const beam=led('#b9d6ff',{side:T.DoubleSide})
 beam.name='matrix projectors'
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
  [-1.444,.968,.709,.848,.677],[-1.208,.968,.756,.862,.691],
  [-.87,.957,.824,.879,.71],[-.693,.948,.843,.882,.718],
  [-.223,.926,.857,.897,.704],[.274,.94,.868,.91,.703],
  [.735,.988,.884,.941,.736],[1.218,1.02,.889,.952,.756],
  [1.6,1.014,.895,.943,.712],[1.922,.995,.875,.908,.725],
  [2.14,.953,.87,.864,.723],[2.259,.889,.859,.827,.705]
 ]
 const roof=[
  [-1.034,.705,.803,.838],[-.829,.768,.899,.873],
  [-.623,.805,1.026,.89],[-.427,.819,1.172,.898],
  [-.21,.823,1.282,.901],[-.043,.826,1.319,.905],
  [.157,.832,1.329,.91],[.348,.84,1.31,.916],
  [.583,.847,1.258,.927],[.866,.858,1.162,.943],
  [1.107,.872,1.064,.961],[1.31,.855,.982,.969],[1.603,.773,.871,.902]
 ]
 const post=opening[2],tip=1.186
 const riseAt=z=>.016*T.MathUtils.smoothstep(z,post,tip)
 const storage=frontStorage(frame,m,kit,'porsche')
 const front=gt3Nose(frame,m,kit)
 const rear=gt3Rear(frame,m,kit,{stop,reflector,flame})
 const bow=(x,z)=>z+(z<0?1-.384*T.MathUtils.smoothstep(-z,2.059,2.278):-.78)*max(0,abs(z)-1.793)**2*x*x
 for(const s of sides){
  const pt=(x,y,z)=>[x*s,y,bow(x,z)]
  const bodyRow=z=>{
   const [,w,h,f,b]=sample(hull,z)
   const d=min(...axles.map(a=>abs(z-a)))
   const bottom=d<arch?radius+(z>0?rearRise:0)+sqrt(arch*arch-d*d):.135+.089*T.MathUtils.smoothstep(z,1.61,2.259)
   const flush=max(1-T.MathUtils.smoothstep(d,arch,arch+.273),T.MathUtils.smoothstep(abs(z),1.83,2.25))
   const line=max(bottom+.02,b)
   const knuckle=radius+(z>0?rearRise:0)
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
   // Invert the swept window edge so the seventh shoulder knot lands
   // on the rubber at the foot of the frameless glass. Keep the inboard
   // face below that knot instead of letting it show through the window.
   const join=T.MathUtils.smoothstep(z,-.946,-.752)*(1-T.MathUtils.smoothstep(z,1.112,1.432))
   if(join){
    const u=z<-.18?(z+.18*.162)/.838:z>.774?(z-.774*.18)/.82:z
    const [,span,,sill]=sample(roof,u),y=sill+riseAt(u)
    const set=(i,x,h)=>{
     row[i][0]=blend(row[i][0],s*x,join)
     row[i][1]=blend(row[i][1],h,join)
    }
    set(5,.702*w,min(y-.068,row[5][1]))
    set(6,span-.041,y-.036)
    set(7,span+.001,y-.001)
    set(8,max(span+.032,.919*w),y-.02)
   }
   if(z<-2.055){
    const fade=T.MathUtils.smoothstep(z,-2.278,-2.055)
    for(let k=0;k<9;k++)row[k][1]=blend(h-.016*(row[k][0]/w)**2,row[k][1],fade)
    // Let the apron roll around the intake, getting progressively deeper
    // towards the splitter. The upper edge stays on the bonnet section.
    const rise=1-T.MathUtils.smoothstep(z,-2.278,-2.043)
    for(let k=9;k<row.length;k++){
     const roll=rise*T.MathUtils.smoothstep(k,8,11)
     row[k][0]+=s*.031*roll
     row[k][2]+=.059*roll
    }
   }
   return row
  }
  const stations=steps(64,-2.278,axles[0]-arch-.0002,z=>z)
  stations.push(...steps(37,axles[0]+arch+.0002,axles[1]-arch-.0002,z=>z))
  stations.push(...steps(34,axles[1]+arch+.0002,2.259,z=>z))
  for(const axle of axles)stations.push(...steps(36,0,PI,t=>axle-(arch-.00001)*cos(t)))
  stations.push(-2.216,-.904)
  const rows=stations.sort((a,b)=>a-b).map(bodyRow)
  sinkCabin(rows,-.867,.822,.695,5)
  // Keep the painted engine deck underneath the shelf without lowering
  // the rear wing shoulders. A deep cabin cut would expose the liner.
  for(const row of rows)for(const p of row.slice(0,6)){
   const z=p[2]
   const cover=T.MathUtils.smoothstep(z,.518,.722)*(1-T.MathUtils.smoothstep(z,1.444,1.525))
   p[1]-=.112*cover*T.MathUtils.smoothstep(p[1],.39,.794)*(1-T.MathUtils.smoothstep(abs(p[0]),.624,.727))
  }
  const skin=gt3Hood({frame,m,s,rows,kit,bow,storage,top})
  for(const row of [rows.at(-1)]){
   loft(frame,paint,row.slice(0,12).map(([x,y,z])=>[[x,y,z],[x*.913,.722,z-.05],[x*.911,.135,z-.031]]),s*(row[0][2])<0)
  }
  for(const axle of axles){
   const lip=steps(38,0,PI,t=>{
    const z=axle-arch*cos(t)
    return pt(sample(hull,z)[1]+.002,radius+(z>0?rearRise:0)+arch*sin(t),z)
   })
   for(let i=1;i<=6;i++){
    const a=lip[0],b=lip.at(-1)
    lip.push([b[0],blend(b[1],.121,1/(7-i)),axle+arch])
    lip.unshift([a[0],blend(a[1],.121,1/(7-i)),axle-arch])
   }
   const flange=lip.map(([x,y,z])=>{
    const a=Math.atan2(Math.max(0,y-radius-(z>0?rearRise:0)),z-axle)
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
  const segments=gt3Headlamp(frame,m,kit,{s,top,rail,running:lamps.guide(s),beam})
  // Canted windshield, single arcing roof, quarter glass and wide C-pillars.
  const canopy=z=>{
   const [,w,h,b]=sample(roof,z),k=max(.01,h-b)
   const sweep=.162*sat(-z-.18)-.18*sat(z-.774)
   const cowl=T.MathUtils.smoothstep(-z,.137,1.012)
   const up=(x,f,flair=0)=>pt(w*x+flair*cowl,h-k*f,z+sweep*x*x)
   return [up(0,0),up(.37,.013,.049),up(.603,.041,.079),up(.717,.064,.151),
    up(.775,.086,.143),up(.817,.117,.126),up(.848,.161,.104),
    up(.925,.573,.043),up(.98,.852,.017),up(1,1),pt(w,b-.07,z+sweep)]
  }
  const lowerGlass=loft(frame,windowGlass,steps(8,-1.034,-.887,canopy),s<0)
  screenPrint(lowerGlass,11,3,-1.034,-.214)
  const paneAt=z=>{
   const pane=canopy(z)
   const f=T.MathUtils.smoothstep(z,.138,post)*(1-T.MathUtils.smoothstep(z,post,tip))
   for(let i=6;i<9;i++)pane[i][2]+=(9-i)*.019*f
   return pane
  }
  const panes=steps(52,-.887,post,paneAt)
  const windshield=loft(frame,windowGlass,panes.map(a=>a.slice(0,7)),s<0)
  screenPrint(windshield,7,3,-1.034,-.214)
  // Trim the rear screen at the actual parcel shelf. The quarter window
  // ends at the pillar, not behind the grille or through the engine lid.
  const glassEnd=1.487
  const backPane=z=>canopy(z).slice(0,4)
  const screen=loft(frame,windowGlass,steps(41,.478,glassEnd,backPane),s<0)
  screenPrint(screen,4,3,.607,glassEnd,true)
  // Close the quarter light on an elliptical sweep. Sample the last
  // centimetres more tightly so the rubber rounds the corner in one piece.
  const quarter=z=>{
   const a=paneAt(z),t=sat((z-.651)/(tip-.651))
   const shrink=1-Math.sqrt(1-t**4),u=riseAt(z)
   const rim=a[9].map((v,k)=>v+(k===1?u:0))
   return a.slice(6,10).map((p,i)=>p.map((v,k)=>
    blend(v+(k===1?u*i/3:0),rim[k],shrink)))
  }
  const cuts=steps(48,0,PI/2,t=>post+(tip-post)*sin(t))
  const fixed=cuts.map(quarter)
  loft(frame,windowGlass,fixed,s<0)
  const seal=backPane(glassEnd)
  const inner=steps(13,1.427,glassEnd,z=>backPane(z).map(([x,y,t])=>[x,y-.003,t]))
  loft(frame,m.rubber,inner,s>0)
  loft(frame,m.rubber,seal.map(([x,y,z])=>[[x,y,z],[x,.834,z-.01],[x,.752,z-.061]]),s<0)
  rail(trim,seal,.0082,24)
  const lowerFrame=seal.map(([x,y,z])=>[[x,y-.003,z],[x,y-.004,z+.008],
   [x,y-.012,z+.024],top(abs(x),1.529,.007),top(abs(x),1.552)])
  loft(frame,paint,lowerFrame,s>0)
  loft(frame,trim,steps(34,.627,glassEnd,z=>{
   const row=canopy(z)
   const [x,h,d]=row[3]
   return [[x,h-.002,d],[x+.015*s,h-.041,d-.001],
    [x+.021*s,.88,d-.013],[x-.008*s,.855,d-.023],[x-.012*s,.793,d-.024]]
  }),s>0)
  const sideGlass=frame.children.length
  loft(frame,windowGlass,panes.map(a=>a.slice(6)),s<0)
  rail(trim,panes.map(a=>a[9]),.009,56)
  kit.collectDoor(frame,sideGlass,s,'side glass').userData.guide={columns:5,sill:3}
  loft(frame,paint,steps(25,-.214,.613,z=>canopy(z).slice(0,6).map(([x,y,t])=>[x,y+.01,t])),s<0)
  const head=steps(52,-.887,post,z=>z).concat(cuts.slice(1))
  const jamb=[...steps(8,-1.034,-.887,z=>z).slice(0,-1),...head,...steps(19,tip,glassEnd,z=>z).slice(1)].map(z=>{
   const path=paneAt(z),u=T.MathUtils.smoothstep(z,post,tip)
   const raise=.008*(1-T.MathUtils.smoothstep(z,.744,glassEnd))
   const [x,y,d]=z<=tip?quarter(z)[0]:bodyRow(path[9][2])[7]
   const [a,b,c]=path[5]
   const drop=T.MathUtils.smoothstep(z,tip,glassEnd)
   return [...path.slice(3,6).map(([x,y,t])=>[x+raise*s,y+raise,t]),
    [blend(a,x,.46)+s*(.014+.015*u),blend(b,y,.423)+.009,blend(c,d,.46)],
    [x+.006*s,y+drop*.004,d],
    [x+.002*s+.037*s*drop,y-.004-.038*drop,d]]
  })
  const rim=jamb.at(-1)
  const edge=lowerFrame.at(-1),depth=edge.at(-1)[2]-rim[0][2]
  const joins=edge.slice(1).map(([x,y,z])=>rim.map(([a,b,c],j)=>{
   if(!j)return [x,y,z]
   const f=sat((z-rim[0][2])/depth)
   const dest=top(abs(a),1.554,-.012)
   return [a,blend(b,dest[1],f),blend(c,dest[2],f)]
  }))
  loft(frame,paint,[...jamb,...joins],s<0)
  const fabric=steps(48,-.987,.626,z=>{
   const r=canopy(z)
   return [r[3],...r.slice(3,7).map(([x,y,t],i)=>[x-s*(.008+.003*i),y-.013-.008*Math.sin(i*.864),t]),r[6]]
  })
  loft(frame,m.rubber,fabric,s>0)
  rail(trim,fabric.map(r=>r[1]),.005,46)
  loft(frame,m.rubber,steps(29,-.216,.616,z=>canopy(z).slice(0,5).map(([x,y,d])=>[x,y-.014,d])),s>0)
  rail(trim,jamb.map(a=>a[0]),.007,58)
  rail(trim,[...head.map(z=>quarter(z)[0]),...fixed.slice(0,-1).reverse().map(a=>a[3])],.0084,148)
  rail(trim,paneAt(post).slice(6,10),.019,12)
  rail(trim,canopy(-.887).slice(0,7),.011)
  rail(vent,canopy(.607).slice(0,4).map(([x,y,z])=>[x,y-.003,z]),.006)
  // Follow the flare all the way to the sill. Invert the height part of
  // shapeSport so the cut on the moving door meets the painted shut lines.
  function flank(z,y,d=.0014){
   const row=bodyRow(z)
   let k=z>-.811?7:6
   while(k<row.length-2&&row[k+1][1]>y)k++
   const a=row[k],b=row[k+1],t=sat((a[1]-y)/max(.00001,a[1]-b[1]))
   return [blend(a[0],b[0],t)+s*d,y,z]
  }
  const raw=y=>{
   let h=y/.951
   for(let j=0;j<2;j++)h=(y-.005*T.MathUtils.smoothstep(h,.12,.81))/.951
   return h
  }
  const base=opening[3]
  for(const i of [0,1]){
   const line=steps(72,0,1,t=>{
    const y=blend(base,i?.877:.846,i?t**1.86:t)
    return flank(door.ends(y)[i],raw(y),.0011)
   })
   rail(trim,line,.00225,82)
  }
  rail(trim,steps(36,...door.ends(base),z=>flank(z,raw(base),.0012)),.0023)
  // The lid sits below the fender crown, with an elliptical return
  // as the surface turns down to the wheel opening.
  if(s>0){
   const filler=steps(62,0,2*PI,t=>{
    const z=-.941+.101*cos(t),y=sample(hull,z)[3]-.072+.054*sin(t)
    return flank(z,y,.0011)
   })
   rail(trim,filler,.0019,70)
  }
  const release=steps(38,0,PI,t=>{
   const z=.384-.095*cos(t),round=sin(t)**.546
   const h=.72+.003*cos(t),w=.019*round
   return [flank(z,h-w,.003),flank(z,h-w*.706,.006),flank(z,h-w*.394,.01),
    flank(z,h+w*.335,.011),flank(z,h+w*.891,.005),flank(z,h+w,.001)]
  })
  loft(frame,trim,release.map(r=>r.slice(0,3)),s<0)
  loft(frame,paint,release.map(r=>r.slice(2)),s<0)
  rail(vent,release.map(r=>r[0]),.002,40)
  rail(trim,release.map(r=>r.at(-1)),.0018,40)
  const sill=steps(40,axles[0]+arch,axles[1]-arch,z=>{
   const x=sample(hull,z)[1]
   return [pt(x-.036,.182,z),pt(x+.009,.153,z),pt(x+.019,.105,z),pt(x-.29,.122,z)]
  })
  loft(frame,trim,sill,s<0)
  for(const row of [sill[0],sill.at(-1)])facet(frame,trim,row)
  rail(paint,sill.map(row=>row[1]),.007)
  gt3Script(frame,kit,...flank(-.554,.281,.004),.155,.034,s*PI*.5)
  kit.collectDoor(frame,frame.children.length-1,s,'door lettering')
  front({s,pt,hull,sample,rail,rows,panel:skin,axle:axles[0],arch})
  // Rear glass to engine deck. The vertical vanes echo the raised centre brake light.
  const deck=(x,z,y)=>top(x,z,y)
  loft(frame,vent,steps(16,1.529,1.982,z=>steps(8,0,.554,x=>deck(x,z,.012))),s<0)
  for(let i=0;i<9;i++){
   const x=.049+i*.059
   loft(frame,trim,steps(11,1.529,1.974,z=>[deck(x-.011,z,.011),deck(x-.009,z,.032),
    deck(x+.009,z,.032),deck(x+.011,z,.011)]),s<0)
  }
  rail(stop,steps(11,1.582,1.926,z=>deck(.013,z,.026)),.0085)
  rear({s,pt,top,bow,rail,segments,skin,rows,axle:axles[1],arch})
 }
 box(frame,vent,0,.143,0,1.26,.056,3.98)
 // Tail script and recessed number plates.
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
 rollArches(frame,axles,arch,.38,.019)
 shapeSport(frame,'porsche')
 plateCarrier(frame,m,kit,-1,.44,.348,-2.296,x=>-2.231+.15*x*x)
 badge(frame,0,.348,-2.297,.44,.132,'P J  •  9 1 1','#1b2a40','#f7fafe',PI).name='frontLicense'
 plateCarrier(frame,m,kit,1,.44,.472,2.199,x=>2.156-.184*x*x)
 badge(frame,0,.472,2.2,.44,.132,'PJ • 911','#181d2c','#edf3ff')
 gt3Wing(frame,m,kit)
 coupeMirrors(frame,m,kit,false)
 mountLid()
 cabinDetail(body,m,kit,'porsche')
 const drive=roadWheels(body,m,kit,[[axles[0],.8005,.34325,.255,20,'255 / 35 ZR20'],[axles[1],.7765,.3612,.315,21,'315 / 30 ZR21']],'gt3')
 contact(body,false)
 return state=>{
  const {speed=0,steer=0,brake=false,boost=false,dt=0,light}=state
  lamps.update(state)
  beam.color.set(light==='off'?0x18304b:light==='high'?0xffffff:0xc7e3ff)
  drive(dt,speed,steer)
  stop.color.set(brake?'#ff998b':light==='off'?'#bf1026':'#ff2741')
  glow.opacity=brake?.556:light==='off'?.04:.193
  flame.opacity=boost?.98:0
 }
}
