import * as T from 'three'
import {roadWheels,cabinDetail,sinkCabin,glazing,shapeSport,grille,rollArches} from './automotive.js'

// F8 Tributo. A single transverse surface runs from the nose to the ducktail.
// Its curved fenders, side ducts and canopy share section heights at their seams.
export function ferrari(body,m,kit){
 const {mesh,box,pod,cyl,hoop,strut,rail,loft,facet,sample,steps,bake,badge,contact,bloom,std,led}=kit
 const {paint,glass,trim,chrome,vent,metal,white,red}=m
 const shell=new T.Group()
 body.add(shell)
 const pi=Math.PI,half=pi/2,front=-1.348,rear=1.302
 paint.color.set('#ffc106');paint.emissive.set('#321500')
 paint.metalness=.36;paint.roughness=.234
 const windows=glazing(),smoke=glazing();smoke.opacity=.78
 const carbon=std('#191921',.44,.32,{side:T.DoubleSide})
 const lamp=led('#ff2c21'),lens=std('#8d0909',.37,.25,{emissive:0x380002})
 const flare=led('#64dfff',{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const ink=std('#0e1016',.13,.51,{side:T.DoubleSide})
 const enamel=std('#eea90b',.35,.25,{side:T.DoubleSide})
 const glows=[]
 const arch=.3795,hub=.349,nose=-2.329,tail=2.305
 // Centre spine, crest over each wheel and shoulder. The side window sill
 // climbs towards the engine intake while the roof falls behind the seats.
 const hull=[
  [nose,.861,.532,.526],[-2.236,.907,.557,.597],[-2.086,.956,.592,.687],
  [-1.884,.984,.638,.765],[-1.542,.995,.707,.825],[-1.349,.996,.765,.842],
  [-1.126,.991,.806,.844],[-.906,.983,.816,.825],[-.582,.953,.833,.818],
  [-.304,.939,.847,.832],[.034,.928,.868,.851],[.315,.926,.879,.868],
  [.528,.944,.894,.887],[.747,.987,.915,.918],[.948,1.018,.917,.944],
  [1.245,1.024,.929,.953],[1.53,1.017,.892,.942],[1.798,1.005,.864,.924],
  [2.012,.987,.861,.903],[2.205,.962,.86,.871],[tail,.909,.832,.821]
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
 const arches=[front,rear]
 const hook=-2.071
 const stations=steps(24,hook,front-arch-.0004,z=>z)
 stations.push(...steps(74,front+arch+.0004,rear-arch-.0004,z=>z))
 stations.push(...steps(30,rear+arch+.0004,tail,z=>z))
 for(const z of arches)stations.push(...steps(54,0,pi,t=>z-(arch-.00001)*Math.cos(t)))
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
   c.fillStyle=shield?'#161310':'#e5e4e1'
   c.fill(new Path2D('M-10 -34L-6 -30Q3 -34 12 -22L10 -21Q13 -12 7 -5Q19 13 23 -2Q26 -8 20 -11Q31 -9 28 -2Q30 -6 31 -8Q33 9 13 8L9 19L16 27L21 28L21 31L14 30L4 22Q0 35 -11 34L-11 31L-4 30L-1 18L5 11Q-2 8 -7 1L-17 -4L-25 -1L-27 -4L-19 -9L-9 -6L-13 -14L-21 -16L-24 -10L-26 -13L-22 -20L-12 -18L-7 -12L-5 -22L-10 -25L-16 -23L-16 -26L-12 -29L-13 -34L-10 -31Z'))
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
   const low=d<arch?hub+Math.sqrt(arch**2-d*d):.147
   const mid=1-sat(d,arch,arch+.24)
   const belly=(1-sat(Math.abs(z),.49,1.12))*.046
   const taper=.037*(1-mid)
   const dip=1-sat(z,-1.84,-1.096)
   const valley=(f-h)*.12+.011*dip
   const duct=.057*sat(z,-2.249,-2.138)*(1-sat(z,-2.102,-1.642))
   const belt=Math.max(low+.024,f-.106)
   return [P(0,h-duct,z),P(.184*w,h+.002-duct,z),P(.273*w,h+.003-duct*.5,z),P(.364*w,h+.006,z),
    P(w*.553,h-valley,z),P(.677*w,mix(h,f,.674)-.012,z),P(w*.78,f-.006,z),P(w*.851,f,z),
    P(w*.902,f-.008,z),P(w*.95,f-.023,z),P(w*.981,mix(f,belt,.49),z),
    P(w,belt,z),P(w-.001,mix(belt,low,.19),z),P(w-taper*.441-belly*.33,mix(belt,low,.43),z),
    P(w-taper*.683-belly*.67,mix(belt,low,.704),z),P(w-taper*.481-belly*.7,mix(belt,low,.833),z),
    P(w-taper*.224-belly*.441,mix(belt,low,.949),z),P(w-.016-belly*.34,low,z),P(.689*w,low,z)]
  }
  const rows=stations.map(section)
  surface(paint,steps(16,nose,hook,z=>section(z).slice(0,10)))
  sinkCabin(rows,-.961,.743,.745)
  surface(paint,rows)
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
  for(const z of [nose,tail]){
   const profile=section(z)
   const end=profile.slice(0,z===nose?10:12).map(([x,y])=>steps(12,0,1,u=>[x*(1-.018*u*u-(z<0?.092:0)*sat(u,0,.25)),mix(y,.147,u),z]))
   loft(shell,paint,end,s*z<0)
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
   surface(vent,lip.map(row=>[row.at(-1),[s*.611,row.at(-1)[1],row.at(-1)[2]]]))
   facet(shell,vent,arc.map(([,y,z])=>P(.617,y,z)))
  }

  // Recess above the door handle, split by the painted side blade.
  const scoop=steps(40,0,1,t=>{
   const z=.526+.59*t,w=shape(z)[1]
   const high=.819+.117*sat(t,0,.8),low=.81-.109*Math.sin(pi*t)+.128*t**1.79
   const inset=.004*Math.sin(pi*t)
   return [P(w-.076,high+.013,z),P(w-.023,high+.01,z),P(w+.014,high-.007,z),
    P(w+.016-inset,(high+low)*.5,z),P(w+.009,low,z),P(w+.003,low-.009,z),P(w-.012,low-.039,z)]
  })
  surface(vent,scoop.map(row=>row.slice(2,5)))
  surface(paint,scoop.map(row=>row.slice(0,3)))
  surface(paint,scoop.map(row=>row.slice(4)))
  line(ink,scoop.map(row=>row[2]),.006)
  line(paint,scoop.map(row=>row[4]),.006)
  const vane=steps(21,0,1,t=>{
   const z=.521+.439*t,w=shape(z)[1]
   const y=.814+.041*t+.01*Math.sin(pi*t)
   return [P(w+.022,y,z),P(w+.028,y+.01,z),P(w+.015,y+.015,z),P(w-.038,y+.024,z)]
  })
  surface(paint,vane)
  line(carbon,vane.map(row=>row[0]),.004)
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
  line(ink,steps(16,0,1,t=>flank(.43+.478*t,.409+.012*t,.002)),.0018)
  const grip=steps(15,.129,.281,(z,i)=>{
   const h=.646-.008*Math.cos(i/15*pi),v=Math.sin(pi*i/15)**.35
   return [flank(z,h-.009*v,.003),flank(z,h-.007*v,.025*v+.004),flank(z,h+.018*v,.022*v+.002),flank(z,h+.021*v)]
  })
  surface(paint,grip)
  line(ink,grip.map(row=>row[0]),.003)
  if(s>0)line(ink,steps(41,0,2*pi,t=>{
   const z=1.213+.071*Math.cos(t),y=.847+.058*Math.sin(t)
   return flank(z,y,.006)
  }),.0027)
  // Shield over the side repeater, on both front wings.
  const [fx]=flank(-.984,.741,.008)
  emblem(fx,.75,-.987,.081,.092,s*pi*.5,true)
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
  surface(smoke,steps(54,.519,2.075,z=>cabin(z).slice(0,4)))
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
   return [[x,y+.001,u],hood(w*.855,u,.002),hood(w*.926,u,.001)]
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

  // Low swept LED units in the outer corners. The dark brake cooling
  // channel continues over the lamp, its edges tracking the bonnet surface.
  const eye=steps(32,0,1,t=>{
   const z=-2.32+.324*t
   const inner=.589+.232*t-.04*Math.sin(t*pi)
   const outer=.679+.207*Math.pow(t,.536)
   const bump=.007+.004*Math.sin(pi*t)
   return [hood(inner,z,bump),hood(mix(inner,outer,.33),z,bump+.005),hood(mix(inner,outer,.67),z,bump+.004),hood(outer,z,bump)]
  })
  surface(ink,eye);line(trim,eye.map(r=>r[0]),.006)
  line(ink,eye.map(r=>r.at(-1)),.006)
  const optics=steps(25,0,1,t=>{
   const z=-2.299+.248*t,x=.611+.221*Math.pow(t,.8)
   return [hood(x,z,.019),hood(x+.028,z,.018)]
  })
  surface(metal,optics)
  const drl=steps(24,0,1,t=>hood(.602+.219*t,-2.313+.16*t**1.84,.02))
  line(chrome,drl,.011)
  line(white,drl.map(([x,y,z])=>[x,y+.002,z-.006]),.008)
  for(let i=0;i<3;i++){
   const [x,y,z]=eye[9+i*5][2]
   pod(shell,chrome,x,y+.003,z,.028,.013,.031)
   pod(shell,glass,x,y+.006,z-.004,.023,.012,.029)
   pod(shell,white,x,y+.006,z-.022,.011,.007,.009)
  }
  const cover=std(0x839ebe,.36,.115,{side:T.DoubleSide,transparent:true,opacity:.267,depthWrite:false})
  surface(cover,eye.map(r=>r.map(([x,y,z],i)=>[x,y+((i===1||i===2)?.033:.009),z-.01])))
  const slot=steps(21,0,1,t=>{
   const z=-2.092+.292*t
   return [hood(.769+.048*t,z,.018),hood(.877+.021*t,z,.016)]
  })
  surface(vent,slot);line(trim,slot.map(r=>r[1]),.004)
  line(carbon,steps(31,0,1,t=>hood(.549+.17*t,-2.235+1.104*t,.003)),.003)
  line(ink,steps(31,0,1,t=>hood(.55*t,-2.266+.031*t*t,.003)),.0028)
  // Vented central intake and the air blade below each headlamp.
  const mouth=(u,v,offset=0)=>{
   const x=.838*u-.02*v*u+.019*Math.sin(pi*v)*u**6
   const edge=.174+.052*u**3+.043*u**16
   const high=.438+.018*u**4-.055*u**19
   return P(x,mix(edge,high,v),-2.345-.009*Math.sin(pi*v)-offset+.005*u**8)
  }
  const intake=steps(55,0,1,u=>steps(10,0,1,v=>mouth(u,v)))
  surface(vent,intake)
  grille(shell,trim,(u,v)=>mouth(.297+.538*u,.071+.823*v,.005),28,12)
  const brow=steps(39,0,1,u=>{
   const [x,y,z]=mouth(u,1)
   const hoodPt=hood(Math.abs(x),nose,.001)
   return [hoodPt,[x,.513+.011*u*u,z-.008],[x,.469+.01*u*u,z-.013],[x,y+.008,z-.014],[x,y-.004,z-.004]]
  })
  surface(paint,brow)
  const skirtFront=steps(47,0,1,u=>{
   const [x,y,z]=mouth(u,0)
   return [[x,y+.017,z-.006],[x,y,z-.022],[x,.163+.011*u,z-.018],[x,.142,z-.007],
    [x,.127,z+.162]]
  })
  surface(paint,skirtFront)
  // Wrap the lip and upper fascia into one continuous corner around the
  // radiator opening, including the upswept outer edge of the air duct.
  const left=skirtFront.at(-1),right=brow.at(-1)
  const contour=[...left.slice(1,4).reverse(),...intake.at(-1).slice(1,10),...right.slice(0,4).reverse()]
  const join=section(hook)
  const shoulder=contour.map(([x,y,z],idx)=>{
   // Upper edge shares every knot of the bonnet. The rear edge shares
   // the full shoulder section, so there are no exposed cut faces.
   const q=idx/(contour.length-1)
   const k=17-8*q,j=Math.min(16,Math.floor(k))
   const end=join[j].map((v,h)=>mix(v,join[j+1][h],k-j))
   return steps(16,0,1,t=>{
    if(q===1)return section(mix(nose,hook,t))[9]
    const z1=mix(z,hook,t)
    const w=shape(z1)[1]
    const px=mix(Math.abs(x),w,1-(1-t)**2)
    const py=mix(y,end[1],t*(.25+t*.75))
    const f=t*t*(3-2*t)
    return P(mix(px,Math.abs(end[0]),f)+Math.sin(pi*q)*.005*Math.sin(pi*t),py,z1)
   })
  })
  surface(paint,shoulder)
  surface(carbon,shoulder[0].map(([x,y,z])=>[[x,y,z],[x+.011*s,.12,z-.011],[x-.122*s,.117,z+.002]]))
  const blades=steps(24,0,1,t=>{
   const x=.775-.107*t,y=.246+.184*t,z=-2.367+.015*t
   return [P(x-.077,y,z+.011),P(x-.038,y,z),P(x,y,z-.004),P(x+.029,y,z+.014),P(x+.058,y,z+.032)]
  })
  surface(paint,blades);line(carbon,blades.map(row=>row[0]),.005)
  surface(carbon,steps(12,0,1,t=>[P(.139+.051*t,.193+.103*t,-2.371),P(.242+.041*t,.174+.112*t,-2.368)]))
  surface(paint,steps(16,0,.284,x=>[P(x,.294,-2.352),P(x,.282,-2.371),P(x,.267,-2.377),P(x,.254,-2.348)]))
  const splitter=steps(40,0,1,t=>{
   const x=.938*t,z=-2.382+.261*t**8
   return [P(x,.146,z+.2),P(x,.14,z),P(x,.117,z-.002),P(x,.105,z+.09),P(x,.114,z+.264)]
  })
  surface(carbon,splitter)
  facet(shell,carbon,splitter.at(-1))
  surface(carbon,steps(22,hook,front-arch,z=>{
   const w=shape(z)[1]
   return [P(w-.007,.175,z),P(w+.005,.139,z),P(w+.008,.121,z),P(w-.19,.112,z)]
  }))

  // Integrated ducktail, recessed tail panel and the paired dark lamp buckets.
  const lip=steps(42,0,1,t=>{
   const x=.965*t,z=2.383-.232*t**7
   const y=.867-.044*t**4+.016*Math.sin(pi*t)
   return [hood(x*.983,2.108),P(x,.861-.021*t**3,z-.175),P(x,y-.009,z-.062),
    P(x,y,z-.008),P(x,y-.014,z),P(x,y-.052,z-.01),P(x,y-.075,z-.048),P(x,y-.089,z-.101)]
  })
  surface(paint,lip)
  const fascia=steps(42,0,1,t=>{
   const x=.915*t,up=.053*t**3,b=2.341-.027*t*t
   const cut=sat(t,.303,.409),u=sat(t,.73,.98)
   return [P(x,.798,b-.021),P(x,.752,b-.016),P(x,.65+up,b-.009),P(x,.593+up,b+.009),
    P(x,.562+up,b+.014),P(x,.541+up,b+(cut-.7)*.034),P(x,.418,b+(cut-.7)*.028),P(x,.374,b-.003),
    P(x,.332-.085*u,b),P(x,.23-.066*u,b-.011),P(x,.153,b-.024)]
  })
  surface(paint,fascia)
  const inlet=(u,v)=>{
   const w=.392+.502*u-.07*v*(1-u)-.021*(1-v)*u**14
   const floor=.439+.079*u**1.48+.049*u**19
   const ceiling=.429+.172*sat(u,-.12,.617)+.168*u**10
   return P(w,mix(floor,Math.max(floor+.008,ceiling),v),2.359-.022*u*u)
  }
  const grid=steps(38,0,1,u=>steps(10,0,1,v=>inlet(u,v)))
  surface(ink,grid)
  grille(shell,trim,(u,v)=>{
   const p=inlet(.054+.909*u,.05+.9*v)
   p[2]+=.002;return p
  },27,8)
  line(paint,grid.map(row=>row[0]),.006)
  line(paint,grid.map(row=>row.at(-1)),.005)
  // A thin illuminated ring around a smoked reflector and inner lens.
  const ledRing=x=>steps(27,0,2*pi,t=>P(x+.038*Math.cos(t),.703+(x-.594)*.044+.038*Math.sin(t),2.393-.009*x))
  kit.signals(shell,s,drl.map(([x,y,z])=>[x,y+.005,z-.011]),ledRing(.77),ledRing(.594),.01)
  for(const x of [.594,.77]){
   const y=.703+(x-.594)*.044,z=2.336-.009*x
   cyl(shell,vent,s*x,y,z,.088,.088,.064,half)
   hoop(shell,carbon,s*x,y,z+.031,.081,.006)
   cyl(shell,lens,s*x,y,z+.032,.074,.074,.01,half)
   hoop(shell,lamp,s*x,y,z+.042,.067,.0058)
   hoop(shell,red,s*x,y,z+.038,.073,.0015)
   cyl(shell,ink,s*x,y,z+.041,.057,.057,.01,half)
   hoop(shell,metal,s*x,y,z+.046,.033,.0027)
   pod(shell,glass,s*x,y,z+.048,.025,.025,.01)
   glows.push(bloom(shell,'#fc2b1f',s*x,y,z+.061,.335,.319))
  }
  surface(vent,steps(16,0,.197,x=>[P(x,.786,2.353),P(x,.744+.019*x,2.348)]))
  line(metal,[P(.027,.756,2.358),P(.172,.755,2.353)],.004)
  // Low-mounted exhausts flank the licence plate. A pair of horizontal
  // bridges span the diffuser, ending in curved outer corners.
  const diffuser=steps(42,0,1,t=>{
   const x=t*.927,v=sat(t,.242,.354),down=sat(t,.782,.994)
   const y=.342+.034*v-.164*down,z=2.354-.032*t**8
   return [P(x,y,z-.013),P(x,y-.014,z+.008),P(x,.21-.047*down,z+.009),
    P(x,.183-.02*down,z+.016),P(x,.128,z-.038),P(x,.118,z-.238)]
  })
  surface(carbon,diffuser)
  line(trim,diffuser.map(row=>row[3]),.009)
  facet(shell,carbon,diffuser.at(-1))
  surface(ink,steps(24,0,1,t=>{
   const x=.449+.402*t
   return [P(x,.298-.035*t**4,2.371-.075*t**5),P(x,.208,2.371-.075*t**5)]
  }))
  grille(shell,trim,(u,v)=>P(.46+.343*u,.22+.057*v,2.374-.04*u**4),24,4)
  const marker=steps(24,.48,.728,x=>P(x,.34+.003*x,2.361-.018*x**5))
  line(trim,marker,.013);line(lens,marker.map(([x,y,z])=>[x,y,z+.006]),.01)
  line(lamp,marker.map(([x,y,z])=>[x,y,z+.015]),.004)
  const pipe=.379
  cyl(shell,ink,s*pipe,.261,2.339,.089,.089,.087,half)
  cyl(shell,metal,s*pipe,.261,2.361,.073,.073,.061,half)
  hoop(shell,chrome,s*pipe,.261,2.39,.061,.0057)
  cyl(shell,vent,s*pipe,.261,2.389,.056,.056,.009,half)
  hoop(shell,carbon,s*pipe,.261,2.397,.043,.0025)
  cyl(shell,flare,s*pipe,.261,2.531,.014,.057,.305,half)
  for(const x of [.271,.586,.754]){
   const fin=steps(8,0,1,t=>{
    const z=2.366-.413*t-.034*x,y=.072+.07*t+.03*x
    const x1=x-.031*t
    return [P(x1-.014,.191,z),P(x1-.007,y,z),P(x1+.006,y,z),P(x1+.014,.191,z)]
   })
   surface(carbon,fin);facet(shell,carbon,fin[0])
  }
  for(const y of [.163,.231])line(trim,[P(0,y,2.381),P(.263,y,2.389)],.009)
  surface(carbon,steps(27,rear+arch,tail,z=>{
   const w=shape(z)[1],a=sat(z,1.677,2.21)
   return [P(w-.011,.152+.055*a,z),P(w,.135,z),P(w-.026,.12,z),P(w-.187,.133,z)]
  }))
  // Bridge projected surfaces into the painted rear shoulders.
  surface(paint,steps(18,.222,.779,y=>[
   P(.901,y,2.337),P(.917,y,2.318),P(.929,y,2.284),flank(2.243,y,.003)
  ]))
 }
 // A narrow S-duct opens into the sculpted bonnet valley.
 loft(shell,ink,steps(36,-.212,.212,x=>{
  const u=x/.212,z=-2.177+.031*u*u,h=shape(z)[2]-.021
  return [[x,h,z],[x*.962,h-.015,z+.017],[x*.946,h-.011,z+.022]]
 }))
 box(shell,trim,0,.307,-2.379,.447,.143,.025)
 badge(shell,0,.307,-2.395,.431,.13,'P J  •  F 8','#101f34','#ebf4ff',pi).name='frontLicense'
 for(const s of [-1,1]){
  strut(shell,chrome,[s*.38,.901,.704],[-s*.315,.892,1.535],.02)
  box(shell,red,s*.183,.899,1.164,.282,.105,.561)
  for(let k=0;k<7;k++)box(shell,carbon,s*.186,.958,1.012+.05*k,.192,.016,.017)
 }
 box(shell,enamel,0,.498,-2.363,.041,.044,.009,.06)
 emblem(0,.498,-2.371,.026,.034,pi)
 for(let j=0;j<3;j++){
  const z=.984+.243*j,y=sample(roof,z)[2]
  const bar=steps(26,-1,1,t=>{
   const x=t*(.41-.023*j)
   return [[x,y-.012*t*t,z-.021],[x,y+.008-.011*t*t,z-.011],[x,y-.011*t*t,z+.034],[x,y-.024-.012*t*t,z+.05]]
  })
  loft(shell,carbon,bar)
  rail(shell,metal,bar.map(row=>row[1]),.003,28)
 }
 box(shell,lens,0,.844,2.381,.424,.021,.018)
 box(shell,lamp,0,.844,2.393,.41,.008,.006)
 box(shell,trim,0,.449,2.332,.453,.142,.014)
 badge(shell,0,.449,2.344,.43,.126,'PJ   •   F8','#181d2c','#f9fcff')
 emblem(0,.664,2.347,.064,.065)
 bake(shell)
 rollArches(shell,arches,arch,.36,.038)
 shapeSport(shell,'ferrari')
 cabinDetail(body,m,kit,'ferrari')
 const drive=roadWheels(body,m,kit,[[front,.8385,.33975,.245,20,'245 / 35 ZR20'],[rear,.823,.3455,.305,20,'305 / 30 ZR20']],'f8')
 contact(body,false)
 return ({speed=0,steer=0,brake=false,boost=false,dt=0,light})=>{
  drive(dt,speed,steer)
  lamp.color.set(brake?'#ff9b87':light==='off'?'#c00d16':'#ff2938')
  glows.forEach(h=>h.opacity=brake?.91:light==='off'?.046:.351)
  flare.opacity=boost?.98:0
 }
}
