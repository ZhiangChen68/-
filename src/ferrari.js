import {doorLayout,sportOpenings} from './doors.js'
import {screenPrint} from './screen-print.js'
import {coupeMirrors} from './door-mirror.js'
import {f8Engine} from './f8-engine.js'
import * as T from 'three'
import {horse} from './insignia.js'
import {f8Nose,f8Headlights,f8Duct} from './f8-front.js'
import {f8Rear} from './f8-rear.js'
import {roadWheels,cabinDetail,sinkCabin,glazing,shapeSport,rollArches,runningLamps,plateCarrier} from './automotive.js'

// F8 Tributo. A single transverse surface runs from the nose to the ducktail.
// Its curved fenders, side ducts and canopy share section heights at their seams.
export function ferrari(body,m,kit){
 const {mesh,box,pod,rail,loft,facet,sample,steps,bake,badge,contact,std,led}=kit
 const {paint,trim,chrome,metal}=m
 const shell=new T.Group()
 body.add(shell)
 const pi=Math.PI,front=-1.348,rear=1.302
 paint.color.set('#ffc106');paint.emissive.set('#321500')
 paint.metalness=.36;paint.roughness=.234
 const windows=glazing();windows.opacity=.622
 const liner=std(0x0f1014,.063,.804,{side:T.DoubleSide,envMapIntensity:.138})
 const carbon=std('#191921',.44,.32,{side:T.DoubleSide})
 const lamp=led('#ff2c21'),lens=std('#8d0909',.37,.25,{emissive:0x380002})
 const flare=led('#64dfff',{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const ink=std('#0e1016',.13,.51,{side:T.DoubleSide})
 lamp.name='rear light guides'
 const glows=[]
 const lamps=runningLamps(kit),beam=led('#b9d6ff',{side:T.DoubleSide})
 beam.name='matrix projectors'
 const rearPanel=f8Rear(shell,m,kit,{carbon,ink,lamp,lens,flare,glows})
 const arch=.3795,hub=.349,nose=-2.329,tail=2.126
 // Centre spine, crest over each wheel and shoulder. The side window sill
 // climbs towards the engine intake while the roof falls behind the seats.
 const hull=[
  [nose,.861,.549,.519],[-2.236,.907,.581,.589],[-2.086,.956,.646,.677],
  [-1.884,.984,.706,.761],[-1.542,.995,.753,.825],[-1.349,.996,.777,.842],
  [-1.126,.991,.806,.844],[-.906,.983,.816,.825],[-.582,.953,.833,.818],
  [-.304,.939,.847,.832],[.034,.928,.868,.851],[.315,.926,.879,.868],
  [.528,.944,.894,.887],[.747,.987,.915,.918],[.948,1.018,.917,.944],
  [1.245,1.04,.929,.953],[1.53,1.031,.892,.944],[1.798,1.018,.864,.926],
  [1.954,1.007,.856,.905],[2.052,.998,.851,.889],[tail,.99,.844,.873]
 ]
 const roof=[
  [-1.139,.727,.776,.754],[-.981,.779,.843,.803],[-.815,.798,.921,.81],
  [-.627,.804,1.026,.816],[-.431,.802,1.127,.826],[-.241,.791,1.189,.841],
  [-.085,.779,1.211,.86],[.099,.769,1.205,.879],[.262,.759,1.182,.902],
  [.441,.75,1.148,.937],[.693,.749,1.088,.987],[.871,.744,1.05,.983],[1.204,.688,1.013,.935],
  [1.584,.607,.946,.875],[1.89,.518,.893,.857],[2.075,.491,.861,.842]
 ]
 const sat=(x,a=0,b=1)=>T.MathUtils.smoothstep(x,a,b)
 const mix=(a,b,t)=>a+(b-a)*t
 const shape=z=>sample(hull,z)
 function modelIntake(rows,surface,P){
  const duct=[]
  // A recessed black return closes the floor and the wheel housings.
  surface(liner,rows.map(row=>row.slice(17)))
  const interpolate=(a,b,t)=>a.map((v,j)=>mix(v,b[j],t))
  const outer=rows.map(row=>{
   const z=row[0][2],w=shape(z)[1]
   // Keep the original knots at both ends of each transition.
   const inner=[7,7.525,8,8.51,9,9.25,9.47,9.75,10,10.53,11].map(k=>{
    const i=Math.floor(k)
    return interpolate(row[i],row[i+1],k-i)
   })
   if(z>.394&&z<.964){
    const blend=sat(z,.394,inletStart)*(1-sat(z,inletEnd,.964))
    const t=Math.max(0,Math.min(1,(z-inletStart)/(inletEnd-inletStart)))
    const depth=Math.sin(pi*t)**.589
    const h=.834+.081*t+.015*depth
    const gap=depth*(.158+.061*(1-t))*(1-.836*sat(t,.006,.939))
    const low=Math.max(row[11][1]+.008,h-gap)
    const x=w-.056+.05*sat(t,.02,.761)
    const b=w-.073+.051*sat(t,.106,.651)+.021*t
    const entry=P(x,h,z),exit=P(b,low,z)
    if(z>=inletStart&&z<=inletEnd){
     const d=.159*depth
     duct.push([entry,P(x-.012*depth,h-.013*depth,z),P(x-d,h-.023*depth,z),
      P(b-d,low+.019*depth,z),P(b-.019*depth,low+.012*depth,z),exit])
    }
    // Follow the rising wheel arch without introducing a new panel seam.
    const lip=[row[7],P(w*.877,Math.min(row[7][1]+.005,h+.031),z),P(x-.015,h+.017,z),P(x+.003,h+.008,z),entry,
     exit,P(b+.011,low-.008,z),P(mix(b,w,.385),mix(low,row[11][1],.325),z),
     P(mix(b,w,.72),mix(low,row[11][1],.711),z),P(w-.003,mix(low,row[11][1],.891),z),row[11]]
    for(let j=1;j<lip.length-1;j++)inner[j]=interpolate(inner[j],lip[j],blend)
   }
   return row.slice(0,7).concat(inner,row.slice(12,18))
  })
  const skin=surface(paint,outer),cols=outer[0].length
  skin.userData.columns=cols
  const index=skin.geometry.index,remain=[]
  // Remove only the faces spanning the mouth. The duct walls start at
  // the same knots as the painted surround, including both pointed ends.
  for(let i=0;i<index.count;i+=6){
   const j=index.getX(i),z=outer[Math.floor(j/cols)][0][2]
   if(j%cols===11&&z>=inletStart&&z<inletEnd)continue
   for(let k=i;k<i+6;k++)remain.push(index.getX(k))
  }
  skin.geometry.setIndex(remain)
  surface(liner,duct)
  return {skin,border:outer.at(-1).map((p,i)=>(outer.length-1)*cols+i),front:outer[0].map((p,i)=>i)}
 }
 const opening=sportOpenings.ferrari,door=doorLayout('ferrari',opening)
 const arches=[front,rear]
 const hook=-2.071
 const stations=steps(24,hook,front-arch-.0004,z=>z)
 stations.push(...steps(74,front+arch+.0004,rear-arch-.0004,z=>z))
 stations.push(...steps(30,rear+arch+.0004,tail,z=>z))
 for(const z of arches)stations.push(...steps(54,0,pi,t=>z-(arch-.00001)*Math.cos(t)))
 const inletStart=.465,inletEnd=.899
 stations.push(...steps(8,.396,.46,z=>z),...steps(60,inletStart,inletEnd,z=>z),...steps(10,.902,.964,z=>z))
 stations.sort((a,b)=>a-b)
 function emblem(x,y,z,w,h,angle=0,shield=false){
  const map=kit.texture(144,182,c=>{
   c.translate(72,91);c.scale(2.05,2.05)
   if(shield){
    const outline=new Path2D('M-31 -38Q0 -45 31 -38L29 3Q23 32 0 42Q-25 31 -29 3Z')
    c.fillStyle='#ffdb18';c.fill(outline);c.lineWidth=2.1;c.strokeStyle='#171412';c.stroke(outline)
    for(const [i,k] of ['#0e9a44','#fff','#ed2228'].entries()){
     c.fillStyle=k;c.fillRect(-28+18*i,-36,18,4)
    }
   }
   if(shield){c.translate(-1,0);c.scale(.789,.882)}
   horse(c,shield||angle===pi?'#151412':'#ecebea')
  })
  mesh(shell,new T.PlaneGeometry(w,h,5,5),led('#ffffff',{map,transparent:true,alphaTest:.15}),x,y,z,0,angle)
 }
 for(const s of [-1,1]){
  const P=(x,y,z)=>[s*x,y,z]
  const surface=(mat,rows)=>loft(shell,mat,rows,s<0)
  const line=(mat,row,d=.004,n=0)=>rail(shell,mat,row,d,n||Math.max(12,row.length))
  const section=z=>{
   const [,w,h,f]=shape(z)
   const d=Math.min(...arches.map(a=>Math.abs(z-a)))
   const low=d<arch?hub+Math.sqrt(arch**2-d*d):.147+.033*sat(z,rear+arch,tail)
   const mid=1-sat(d,arch,arch+.24)
   const belly=(1-sat(Math.abs(z),.49,1.12))*.046
   const taper=.037*(1-mid)
   const dip=1-sat(z,-1.84,-1.096)
   const valley=(f-h)*.12+.011*dip
   const scoop=sat(z,-2.248,-2.159)*(1-sat(z,-1.661,-1.431))
   const duct=.043*sat(z,-2.18,-2.08)*(1-sat(z,-2.025,-1.542))
   const lip=.024*scoop
   const slot=(.246+.085*sat(z,-2.139,-1.608))*w
   const waist=sat(z,-1.16,-.824)*(1-sat(z,.481,1.15))
   const belt=Math.max(low+.024,mix(f-.106,.634-.009*z,waist))
   const pts=[P(0,h-duct,z),P(.638*slot,h+.001-duct,z),P(slot,h+.004-duct*.874,z),P(slot+.052*w,h+.005+lip,z),
    P(w*.553,h-valley+.007*scoop,z),P(.677*w,mix(h,f,.674)-.012,z),P(w*.78,f-.006,z),P(w*.851,f,z),
    P(w*(.902-.033*waist),f-.008,z),P(w*(.95-.047*waist),f-.023-.024*waist,z),P(w*(.981-.012*waist),mix(f,belt,.49+.242*waist),z),
    P(w,belt,z),P(w-.001,mix(belt,low,.19-.142*waist),z),P(w-taper*.441-belly*.33,mix(belt,low,.43),z),
    P(w-taper*.683-belly*.67,mix(belt,low,.704),z),P(w-taper*.481-belly*.7,mix(belt,low,.833),z),
    P(w-taper*.224-belly*.441,mix(belt,low,.949),z),P(w-.016-belly*.34,low,z),P(.689*w,low,z)]
   // The arch cuts into a continuous side wall. Keep longitudinal tangents
   // above the wheel independent of the vertical step at either end of the lip.
   const flare=sat(z,.54,.931)
   if(flare){
    const back=sat(z,rear+.246,tail)
    const turn=sat(z,rear+arch,tail)
    const xAt=y=>{
     const t=Math.max(0,(belt-y)/Math.max(.08,belt-.147))
     return w-.011*t*t-.019*back*sat(t,0,.677)+.021*turn*sat(t,.354,1)
    }
    const upper=Math.max(low,hub)
    for(const [i,k] of [.171,.416,.658,.856,.977,1].entries()){
     const y=mix(belt,mix(low,upper,mid*(i===5?0:1)),k)
     pts[12+i]=P(mix(Math.abs(pts[12+i][0]),xAt(y),flare),y,z)
    }
   }
   return pts
  }
  const rows=stations.map(section)
  const apron=steps(29,nose,hook,z=>section(z).slice(0,10))
  const bonnet=surface(paint,apron)
  f8Duct({surface,paint,liner,carbon,bonnet,rows:apron})
  sinkCabin(rows,-.961,.743,.745,5)
  // The buttresses hide the rim of the recessed engine bay. The red intake
  // covers and oil tank are visible through the hatch with either paint finish.
  for(const row of rows){
   const z=row[0][2],depth=sat(z,.601,.679)*(1-sat(z,1.941,2.064))
   if(!depth)continue
   for(let j=0;j<=4;j++){
    const p=row[j],k=depth*(j===4?1-sat(z,1.14,1.84):1)
    p[1]=mix(p[1],j===4?.632:.397,k)
   }
  }
  // Cut the intake directly into the quarter panel. Its upper and lower
  // lips share vertices with the shoulder and the swage above the door.
  const quarter=modelIntake(rows,surface,P)
  // Re-use the exact transverse sections when laying out markers and cut lines.
  function hood(x,z,add=.002){
   const row=section(z)
   let k=0
   while(k<10&&Math.abs(row[k+1][0])<x)k++
   const a=row[k],b=row[k+1]
   return P(x,mix(a[1],b[1],(x*s-a[0])/(b[0]-a[0]))+add,z)
  }
  function flank(z,y,add=.002){
   const row=section(z)
   let k=7
   while(k<16&&row[k+1][1]>y)k++
   const a=row[k],b=row[k+1],t=Math.min(1,Math.max(0,(a[1]-y)/Math.max(.0001,a[1]-b[1])))
   return [mix(a[0],b[0],t)+s*add,y,z]
  }
  for(const axle of arches){
   const arc=steps(56,0,pi,t=>{
    const z=axle-arch*Math.cos(t)
    return [shape(z)[1],hub+arch*Math.sin(t),z]
   })
   for(let i=1;i<=6;i++)for(const sign of [-1,1]){
    const z=axle+sign*arch
    arc[sign<0?'unshift':'push']([shape(z)[1],mix(hub,.131,i/6),z])
   }
   const lip=arc.map(([x,y,z])=>{
    const t=Math.atan2(Math.max(0,y-hub),z-axle)
    const point=(d,u)=>P(x+u,y+d*Math.sin(t),z+d*Math.cos(t))
    return [point(.047,-.015),point(.026,-.004),point(.012,.003),point(.002,.004),point(-.003,-.002),point(-.003,-.023)]
   })
   surface(paint,lip)
   surface(liner,lip.map(row=>[row[4],row.at(-1),[s*.593,row.at(-1)[1]-.006,row.at(-1)[2]]]))
   for(const side of [-1,1]){
    surface(liner,steps(8,.182,.497,y=>{
     const z=axle+side*(arch+.002)
     return [P(.65,y,z),P(.835,y,z),P(.927,y,z)]
    }))
   }
   facet(shell,liner,arc.map(([,y,z])=>P(.59,y,z)))
  }

  // The blade crosses the mouth, leaving the narrow upper duct open.
  const vane=steps(36,0,1,t=>{
   const z=mix(inletStart,inletEnd,t),w=shape(z)[1]
   const h=.834+.081*t-.021*Math.sin(pi*t)**.7
   const x=w-.049+.043*sat(t,0,.641)+.019*Math.sin(pi*t)**.4
   const d=.002+.009*Math.sin(t*pi)**.721
   return [P(x-.092,h-d,z),P(x-.029,h-d,z),P(x-.006,h-.688*d,z),
    P(x+.005,h,z),P(x+.001,h+.633*d,z),P(x-.019,h+d,z),P(x-.084,h+d,z)]
  })
  surface(carbon,vane.map(row=>row.slice(0,3)))
  surface(paint,vane.map(row=>row.slice(2)))
  for(const row of [vane[0],vane.at(-1)])facet(shell,liner,row)
  // Sculpted rocker, contrasting inset and the rising crease below the door.
  const skirt=steps(64,front+arch,rear-arch,z=>{
   const v=sat(z,-.207,.894)
   const w=shape(z)[1]
   return [flank(z,.205+.095*v,-.003),P(w-.014,.188+.092*v,z),P(w+.012,.152+.04*v,z),
    P(w+.015,.127,z),P(w-.12,.129,z)]
  })
  surface(paint,skirt.map(row=>row.slice(0,4)))
  surface(carbon,skirt.map(row=>row.slice(3)))
  for(const row of [skirt[0],skirt.at(-1)])facet(shell,carbon,row)
  line(carbon,skirt.map(row=>row[3]),.008)
  surface(carbon,steps(41,front+arch,.415,z=>{
   const w=shape(z)[1],v=1-sat(z,.186,.415)
   return [P(w+.004,.154+.031*v,z),P(w+.013,.152,z)]
  }))
  // The shut line and the opening use one curve in chassis space.
  // The spoon-shaped release sits on the leading side of the trailing cut.
  const seam=(edge,y)=>flank(door.ends(y)[edge],y/.989,.001)
  const bottom=opening[3],last=seam(1,.853)
  line(ink,steps(40,.182,.805,y=>seam(0,y)),.0027)
  const shut=steps(44,bottom,.853,y=>seam(1,y))
  line(ink,shut,.0027)
  line(ink,steps(24,0,1,t=>flank(.37+.55*t,.407+.011*t,.001)),.00145)
  const grip=steps(29,0,1,t=>{
   const a=Math.sin(t*pi)**.271,z=.156+.152*t
   const h=.635+.002*t,b=h+a*(.019+.031*t),w=.027*a
   return [flank(z,h,.002),flank(z,h+.001,w+.004),flank(z,h+.008*a,w+.01),
    flank(z,h+.016*a,w+.008),flank(z,b-.009*a,w*.893+.004),flank(z,b,w*.491+.002),flank(z,b,-.001)]
  })
  surface(paint,grip)
  line(ink,grip.map(row=>row[0]),.0028)
  line(trim,grip.map(row=>row.at(-1)),.002)
  if(s>0)line(ink,steps(56,0,2*pi,t=>{
   const z=1.037+.065*Math.cos(t),y=.833+.06*Math.sin(t)
   return flank(z,y,.0015)
  }),.0019)
  // Shield over the side repeater, on both front wings.
  const [fx]=flank(-.98,.723,.018)
  emblem(fx,.746,-.975,.079,.09,s*pi*.5,true)
  pod(shell,metal,...flank(-.97,.627,.006),.009,.019,.019)
  pod(shell,chrome,...flank(-.97,.627,.012),.006,.012,.012)

  const cabin=z=>{
   const [,w,h,b]=sample(roof,z),d=h-b
   const slant=.162*sat(-z,.38,1.13)-.089*sat(z,.8,1.58)
   // Flare the windscreen base across the cowl while keeping the door
   // glass almost vertical at its front corner.
   const cowl=sat(-z,.102,1.236)
   const pt=(x,y,spread=0)=>P(x*w+spread*cowl,h-d*y,z+slant*x*x)
   return [pt(0,0),pt(.38,.012,.068),pt(.637,.043,.134),pt(.755,.079,.166),
    pt(.81,.149,.165),pt(.925,.524,.089),pt(.989,.917,.034),
    pt(1,1,.025),pt(.988,1.12,.024)]
  }
  // Incline the rear edge of the frameless window. The narrow fixed
  // quarter then tapers continuously into the shoulder above the duct.
  const post=opening[2],tip=.686
  function glass(z){
   const a=cabin(z),u=Math.min(1,Math.max(0,(z-post)/(tip-post)))
   const close=.268*u+.732*u**2.33
   return a.slice(4,8).map((p,i)=>[
    mix(p[0],a[7][0],close),mix(p[1],a[7][1],close),
    p[2]+(.042-.014*i)*(1-u)*sat(z,-.12,post)
   ])
  }
  const panes=steps(52,-.962,post,glass)
  const lowerGlass=surface(windows,steps(11,-1.139,-.962,cabin))
  const windshield=surface(windows,steps(34,-.962,.31,z=>cabin(z).slice(0,5)))
  screenPrint(lowerGlass,9,3,-1.139,-.313)
  screenPrint(windshield,5,3,-1.139,-.313)
  const sideGlass=shell.children.length
  surface(windows,panes)
  line(trim,panes.map(a=>a[3]),.0095)
  kit.collectDoor(shell,sideGlass,s,'side glass').userData.guide={columns:4,sill:3}
  const fixed=steps(29,post,tip,glass)
  surface(windows,fixed)
  surface(paint,steps(35,-.313,.481,z=>cabin(z).slice(0,4).map(([x,y,u])=>[x,y+.009,u])))
  // One rail from the A pillar to the rear deck. Its outer edge traces
  // the glass, then rolls into the buttress above the hot-air outlet.
  const railAt=z=>{
   const row=cabin(z),[x,y,d]=row[3],[a,b,q]=row[4]
   const [sx,sy,sz]=glass(z)[0]
   const run=sat(z,post,tip),drop=sat(z,tip,1.87)
   const outer=hood(.797,sz,-.003)
   const ex=mix(sx+s*.011,outer[0],drop)
   const ey=mix(sy+.004-.004*run,outer[1],drop)
   return [[x,y+.009,d],[mix(x,a,.612)+s*.004,y+.006,q],
    [a+s*(.009+.029*run),b+.008+.007*run,q],
    [mix(a,ex,.648)+s*(.011+.016*run),mix(b,ey,.513)+.008,sz],
    [ex,ey,sz]]
  }
  const head=steps(52,-.962,post,railAt).concat(steps(29,post,tip,railAt).slice(1))
  const pillar=[...steps(9,-1.137,-.962,railAt).slice(0,-1),...head,...steps(48,tip,2.065,railAt).slice(1)]
  surface(paint,pillar)
  surface(m.trim,head.map((r,i)=>[r[4],(i<=52?panes[i]:fixed[i-52])[0]]))
  line(ink,head.map(r=>r[4]),.007)
  // Soft lining under both roof rails continues below the painted A posts.
  surface(m.rubber,steps(40,-1.041,.691,z=>{
   const a=cabin(z)[3],b=cabin(z)[4]
   const edge=(t,w,h)=>[mix(a[0],b[0],t)-s*w,mix(a[1],b[1],t)-h,mix(a[2],b[2],t)]
   return [edge(-.016,.006,.008),edge(0,.008,.019),edge(.244,.014,.027),edge(.928,.016,.025),edge(1,.003,.009)]
  }))
  surface(m.rubber,steps(22,-.313,.486,z=>cabin(z).slice(0,4).map(([x,y,d])=>[x,y-.014,d])))
  line(paint,pillar.map(row=>row[0]),.009)
  line(ink,cabin(-.313).slice(0,5),.008)
  line(trim,cabin(.482).slice(0,5),.009)
  line(trim,fixed.map(a=>a[3]),.0095)
  line(ink,fixed[0],.0145)
  // Blend the belt line into the same buttress at the corner of the glass.
  surface(paint,steps(97,-.963,1.885,z=>{
   const [x,y,u]=z<tip?cabin(z)[7]:railAt(z)[4]
   const [,w]=shape(u)
   const limit=sat(u,.205,.443)
   const near=hood(w*(.855-.035*limit),u,.001)
   const far=hood(w*(.926-.075*limit),u,-.001)
   const r=Math.min(1,Math.max(0,(u-.156)/.707))
   const t=.003+.004*Math.sin(r*pi)
   return [[x,y,u],[mix(x,near[0],.467),mix(y,near[1],.312)+t,u],near,far]
  }))
  // A short closing seam crosses the top of the shoulder into the B post.
  line(ink,[last,hood(shape(post)[1]*.85,post,.002),
   [s*.773,.895,post],fixed[0][3]],.0028)

  const drl=f8Headlights({shell,kit,m,ink,hood,surface,line,mix,running:lamps.guide(s),beam})
  line(carbon,steps(44,0,1,t=>hood(.551+.171*t+.037*Math.sin(t*pi),-2.201+1.134*t,.002)),.0021)
  line(ink,steps(51,0,1,t=>hood(.551*t,-2.266+.013*t*t+.052*t**7,.002)),.0022)
  const flankEdge=rows.filter(row=>row[0][2]<front-arch).map(row=>row[17])
  f8Nose({shell,kit,m,carbon,surface,line,P,s,mix,sat,section,hook,hood,nose,bonnet,quarter,flankEdge})

  const bumperJoint=steps(33,rear+.239,tail,z=>{
   const t=(z-rear-.239)/(tail-rear-.239)
   return flank(z,mix(.649,.761,t),.0017+.005*(1-sat(t,0,.148)))
  })
  const returnEdge=rows.filter(row=>row[0][2]>rear+arch).map(row=>row[17])
  rearPanel({P,s,surface,line,mix,sat,hood,section,drl,tail,returnEdge,quarter,bumperJoint})
 }
 for(const s of [-1,1])box(shell,liner,s*.148,.313,-2.284,.03,.116,.182)
 const mountLid=f8Engine(shell,m,kit,roof)
 emblem(0,.664,2.344,.064,.065)
 bake(shell)
 rollArches(shell,arches,arch,.36,.024)
 shapeSport(shell,'ferrari')
 plateCarrier(shell,m,kit,-1,.44,.349,-2.499,x=>-2.449+.27*x*x)
 badge(shell,0,.349,-2.5,.44,.132,'P J  •  F 8','#101f34','#ebf4ff',pi).name='frontLicense'
 plateCarrier(shell,m,kit,1,.44,.467,2.069,x=>2.011-.064*x*x)
 badge(shell,0,.467,2.07,.44,.132,'PJ   •   F8','#181d2c','#f9fcff')
 coupeMirrors(shell,m,kit,true)
 mountLid()
 cabinDetail(body,m,kit,'ferrari')
 const drive=roadWheels(body,m,kit,[[front,.8385,.33975,.245,20,'245 / 35 ZR20'],[rear,.823,.3455,.305,20,'305 / 30 ZR20']],'f8')
 contact(body,false)
 return state=>{
  const {speed=0,steer=0,brake=false,boost=false,dt=0,light}=state
  lamps.update(state)
  beam.color.set(light==='off'?0x365578:light==='high'?0xffffff:0xc7e3ff)
  drive(dt,speed,steer)
  lamp.color.set(brake?'#ff9b87':light==='off'?'#c00d16':'#ff2938')
  glows.forEach(h=>h.opacity=brake?.91:light==='off'?.046:.351)
  flare.opacity=boost?.98:0
 }
}
