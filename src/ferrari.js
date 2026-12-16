import {f8Engine} from './f8-engine.js'
import * as T from 'three'
import {horse} from './insignia.js'
import {f8Nose,f8Headlights} from './f8-front.js'
import {f8Rear} from './f8-rear.js'
import {roadWheels,cabinDetail,sinkCabin,glazing,shapeSport,rollArches,runningLamps} from './automotive.js'

// F8 Tributo. A single transverse surface runs from the nose to the ducktail.
// Its curved fenders, side ducts and canopy share section heights at their seams.
export function ferrari(body,m,kit){
 const {mesh,box,pod,strut,rail,loft,facet,sample,steps,bake,badge,contact,std,led}=kit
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
 const glows=[]
 const lamps=runningLamps(kit),beam=led('#b9d6ff',{side:T.DoubleSide})
 beam.name='matrix projectors'
 const rearPanel=f8Rear(shell,m,kit,{carbon,ink,lamp,lens,flare,glows})
 const arch=.3795,hub=.349,nose=-2.329,tail=2.126
 // Centre spine, crest over each wheel and shoulder. The side window sill
 // climbs towards the engine intake while the roof falls behind the seats.
 const hull=[
  [nose,.861,.532,.526],[-2.236,.907,.554,.597],[-2.086,.956,.62,.687],
  [-1.884,.984,.682,.765],[-1.542,.995,.734,.825],[-1.349,.996,.765,.842],
  [-1.126,.991,.806,.844],[-.906,.983,.816,.825],[-.582,.953,.833,.818],
  [-.304,.939,.847,.832],[.034,.928,.868,.851],[.315,.926,.879,.868],
  [.528,.944,.894,.887],[.747,.987,.915,.918],[.948,1.018,.917,.944],
  [1.245,1.04,.929,.953],[1.53,1.031,.892,.944],[1.798,1.018,.864,.926],
  [1.954,1.007,.856,.905],[2.052,.998,.851,.889],[tail,.99,.844,.873]
 ]
 const roof=[
  [-1.139,.727,.764,.754],[-.981,.779,.811,.803],[-.815,.798,.893,.812],
  [-.627,.804,.99,.821],[-.431,.802,1.09,.83],[-.241,.791,1.164,.842],
  [-.071,.779,1.204,.85],[.198,.761,1.211,.862],[.45,.75,1.204,.883],
  [.699,.749,1.16,.921],[.871,.744,1.112,.947],[1.204,.688,1.035,.921],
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
   if(z>.447&&z<1.163){
    const blend=sat(z,.447,inletStart)*(1-sat(z,inletEnd,1.163))
    const t=Math.max(0,Math.min(1,(z-inletStart)/(inletEnd-inletStart)))
    const depth=Math.sin(pi*t)**.536
    const h=.826+.089*t+.022*depth
    const gap=depth*(.151+.078*(1-t))*(1-sat(t,.133,1.154)*.76)
    const low=Math.max(row[11][1]+.008,h-gap)
    const x=w-.049+.043*sat(t,.02,.739)
    const b=w-.073+.051*sat(t,.106,.651)+.021*t
    const entry=P(x,h,z),exit=P(b,low,z)
    if(z>=inletStart&&z<=inletEnd){
     const d=.159*depth
     duct.push([entry,P(x-.012*depth,h-.013*depth,z),P(x-d,h-.023*depth,z),
      P(b-d,low+.019*depth,z),P(b-.019*depth,low+.012*depth,z),exit])
    }
    // Follow the rising wheel arch without introducing a new panel seam.
    const lip=[row[7],P(w*.877,h+.034,z),P(x-.015,h+.021,z),P(x+.003,h+.008,z),entry,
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
 const arches=[front,rear]
 const hook=-2.071
 const stations=steps(24,hook,front-arch-.0004,z=>z)
 stations.push(...steps(74,front+arch+.0004,rear-arch-.0004,z=>z))
 stations.push(...steps(30,rear+arch+.0004,tail,z=>z))
 for(const z of arches)stations.push(...steps(54,0,pi,t=>z-(arch-.00001)*Math.cos(t)))
 const inletStart=.509,inletEnd=1.014
 stations.push(...steps(6,.447,.498,z=>z),...steps(48,inletStart,inletEnd,z=>z),...steps(10,1.023,1.163,z=>z))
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
  mesh(shell,new T.PlaneGeometry(w,h),led('#ffffff',{map,transparent:true,alphaTest:.15}),x,y,z,0,angle)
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
   const duct=.066*sat(z,-2.18,-2.086)*(1-sat(z,-2.079,-1.686))
   const waist=sat(z,-1.16,-.824)*(1-sat(z,.481,1.15))
   const belt=Math.max(low+.024,mix(f-.106,.634-.009*z,waist))
   const pts=[P(0,h-duct,z),P(.201*w,h+.002-duct,z),P(.273*w,h+.003-duct*.818,z),P(.354*w,h+.006,z),
    P(w*.553,h-valley,z),P(.677*w,mix(h,f,.674)-.012,z),P(w*.78,f-.006,z),P(w*.851,f,z),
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
  const bonnet=surface(paint,steps(29,nose,hook,z=>section(z).slice(0,10)))
  sinkCabin(rows,-.961,.743,.745)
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
     const z=axle+side*(arch-.013)
     return [P(.65,y,z),P(.835,y,z),P(.927,y,z)]
    }))
   }
   facet(shell,liner,arc.map(([,y,z])=>P(.59,y,z)))
  }

  // The blade crosses the mouth, leaving the narrow upper duct open.
  const vane=steps(36,0,1,t=>{
   const z=.516+.467*t,w=shape(z)[1]
   const h=.797+.069*t+.001*Math.sin(pi*t)
   const x=w-.071+.048*sat(t,0,.176)-.017*sat(t,.583,1)
   const d=.004+.005*Math.sin(t*pi)**.5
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
  const rearCut=t=>.269+.123*Math.sin(pi*t)+.102*t
  line(ink,steps(32,0,1,t=>flank(-.873-.024*Math.sin(pi*t),.178+.637*t)),.0036)
  line(ink,steps(40,0,1,t=>flank(rearCut(t),.197+.693*t)),.0034)
  line(ink,steps(16,0,1,t=>flank(.429+.493*t,.421+.012*t,.002)),.0017)
  const grip=steps(15,.129,.281,(z,i)=>{
   const h=.646-.008*Math.cos(i/15*pi),v=Math.sin(pi*i/15)**.35
   return [flank(z,h-.009*v,.003),flank(z,h-.007*v,.025*v+.004),flank(z,h+.018*v,.022*v+.002),flank(z,h+.021*v)]
  })
  surface(paint,grip)
  line(ink,grip.map(row=>row[0]),.003)
  if(s>0)line(ink,steps(41,0,2*pi,t=>{
   const z=1.213+.071*Math.cos(t),y=.847+.058*Math.sin(t)
   return flank(z,y,.0018)
  }),.0021)
  // Shield over the side repeater, on both front wings.
  const [fx]=flank(-.98,.723,.018)
  emblem(fx,.746,-.975,.079,.09,s*pi*.5,true)
  pod(shell,metal,...flank(-.97,.627,.006),.009,.019,.019)
  pod(shell,chrome,...flank(-.97,.627,.012),.006,.012,.012)

  const cabin=z=>{
   const [,w,h,b]=sample(roof,z),d=h-b
   const slant=.162*sat(-z,.38,1.13)-.089*sat(z,.8,1.58)
   const pt=(x,y)=>P(x*w,h-d*y,z+slant*x*x)
   return [pt(0,0),pt(.38,.012),pt(.637,.043),pt(.755,.079),pt(.81,.149),pt(.925,.524),
    pt(.989,.917),pt(1,1),pt(.988,1.12)]
  }
  const panes=steps(52,-.935,.354,cabin)
  surface(windows,steps(10,-1.139,-.935,cabin))
  surface(windows,panes.map(a=>a.slice(0,5)))
  surface(windows,steps(8,.354,.519,cabin))
  const sideGlass=shell.children.length
  surface(windows,panes.map(a=>a.slice(4)))
  line(trim,panes.map(a=>a[7]),.0095)
  kit.collectDoor(shell,sideGlass,s,'side glass')
  surface(windows,steps(14,.519,.805,z=>cabin(z).slice(3)))
  surface(paint,steps(28,-.211,.481,z=>cabin(z).slice(0,4).map(([x,y,u])=>[x,y+.009,u])))
  const pillar=steps(67,-1.137,1.548,z=>{
   const row=cabin(z)
   const run=sat(z,.514,.774)
   const lip=mix(row[4][1],row[7][1],run)
   return [[row[3][0],row[3][1]+.008,row[3][2]],
    [row[4][0]+.011*s,row[4][1]+.008,row[4][2]],
    [mix(row[4][0],row[7][0],run)+s*(.012+.04*run),lip-.012*run,row[4][2]]]
  })
  surface(paint,pillar)
  line(paint,pillar.map(row=>row[0]),.015)
  line(ink,pillar.slice(4,49).map(row=>row[2]),.01)
  line(ink,cabin(-.211).slice(0,5),.008)
  line(trim,cabin(.482).slice(0,5),.009)
  line(trim,steps(25,.354,.911,z=>cabin(z)[7]),.0095)
  line(ink,cabin(.354).slice(4,8),.016)
  line(ink,pillar.slice(42,48).map(row=>row[2]),.012)
  // Curved rail drops past the quarter glass to the edge of the engine cover.
  surface(paint,steps(46,.44,2.06,z=>{
   const a=cabin(z),u=(z-.44)/1.62,z1=z+.416*(1-u)**2
   const edge=hood(.794,z1,.001)
   const [x,y,q]=a[3]
   return [[x,y+.011,q],[x+s*.056,y+.013,q],P(.739-.128*u,mix(y,edge[1],.382)+.017,z1-.055*(1-u)),edge]
  }))
  // Fill the shoulder below the glass back to the outer skin.
  surface(paint,steps(54,-.931,.88,z=>{
   const [x,y,u]=cabin(z)[7]
   const [,w]=shape(u)
   const limit=sat(u,.296,.472)
   return [[x,y+.001,u],hood(w*(.855-.032*limit),u,.002),hood(w*(.926-.074*limit),u,.001)]
  }))
  // Split mirror shell with a raised top and a separate glazed face.
  const mirrorStart=shell.children.length
  strut(shell,carbon,P(.879,.746,-.72),P(1.007,.842,-.659),.033,.048)
  strut(shell,paint,P(.882,.767,-.715),P(1.009,.867,-.659),.032,.043)
  const mirror=steps(23,0,1,t=>{
   const x=.928+t*.214,h=.061*Math.sin(pi*t)**.457
   const pt=(y,z)=>P(x,.864+y+.015*t,-.699+z+.069*t)
   return [pt(-h,.073),pt(-h*.79,-.039),pt(-h*.16,-.089),pt(h*.81,-.064),pt(h,.006),pt(h*.826,.072)]
  })
  surface(carbon,mirror.map(r=>r.slice(0,3)));surface(paint,mirror.map(r=>r.slice(2)))
  surface(chrome,mirror.map(r=>[r[0],r.at(-1)]))
  line(trim,mirror.map(r=>r.at(-1)),.005)
  kit.collectDoor(shell,mirrorStart,s,'door mirror')

  const drl=f8Headlights({shell,kit,m,ink,hood,surface,line,mix,running:lamps.guide(s),beam})
  line(carbon,steps(31,0,1,t=>hood(.549+.17*t,-2.235+1.104*t,.003)),.003)
  line(ink,steps(51,0,1,t=>hood(.55*t,-2.266+.031*t**6,.0023)),.0023)
  const flankEdge=rows.filter(row=>row[0][2]<front-arch).map(row=>row[17])
  f8Nose({shell,kit,m,carbon,surface,line,P,s,mix,sat,section,hook,hood,nose,bonnet,quarter,flankEdge})

  const bumperJoint=steps(33,rear+.239,tail,z=>{
   const t=(z-rear-.239)/(tail-rear-.239)
   return flank(z,mix(.649,.761,t),.0017+.005*(1-sat(t,0,.148)))
  })
  const returnEdge=rows.filter(row=>row[0][2]>rear+arch).map(row=>row[17])
  rearPanel({P,s,surface,line,mix,sat,hood,section,drl,tail,returnEdge,quarter,bumperJoint})
 }
 // A narrow S-duct opens into the sculpted bonnet valley.
 loft(shell,liner,steps(48,-.253,.253,x=>{
  const u=x/.253,z=-2.108+.021*u*u,h=.574+.013*u**4
  return [[x,h,z],[x*.972,h-.011,z+.027],[x*.851,h-.015,z+.046]]
 }))
 for(const s of [-1,1])box(shell,liner,s*.148,.313,-2.284,.03,.116,.182)
 box(shell,trim,0,.307,-2.367,.449,.144,.051)
 badge(shell,0,.307,-2.395,.431,.13,'P J  •  F 8','#101f34','#ebf4ff',pi).name='frontLicense'
 const mountLid=f8Engine(shell,m,kit,roof)
 box(shell,trim,0,.449,2.333,.453,.142,.014)
 badge(shell,0,.449,2.344,.43,.126,'PJ   •   F8','#181d2c','#f9fcff')
 emblem(0,.664,2.344,.064,.065)
 bake(shell)
 rollArches(shell,arches,arch,.36,.038)
 shapeSport(shell,'ferrari')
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
