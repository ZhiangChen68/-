import * as T from 'three'

const sides=[-1,1], axles=[-1.439,1.436], radius=.346, opening=.387
const pi=Math.PI, half=pi/2
const sat=x=>Math.max(0,Math.min(x,1))

// Independent steering knuckles keep the red calipers fixed as the wheels turn.
function forged(body,m,{cyl,hoop,facet,bake,pod}){
 const parts=[]
 for(const s of sides){
  const hub=new T.Group()
  const disc=(mat,x,r,d)=>cyl(hub,mat,x*s,0,0,r,r,d,0,half,44)
  const rim=(mat,x,r,d)=>hoop(hub,mat,x*s,0,0,r,d,0,half,40)
  disc(m.rubber,0,radius,.19)
  for(const t of sides)rim(m.rubber,t*.093,.316,.03)
  disc(m.rubber,0,.32,.237)
  disc(m.vent,.119,.282,.006)
  disc(m.metal,.123,.192,.008)
  rim(m.trim,.128,.17,.003)
  rim(m.metal,.13,.269,.009)
  rim(m.trim,.127,.252,.016)
  for(let j=0;j<5;j++){
   const a=j*pi*2/5
   const point=(r,d,x=.142)=>[s*x,r*Math.cos(a+d),r*Math.sin(a+d)]
   for(const t of sides){
    const segment=[point(.051,t*.006,.138),point(.073,t*.42,.14),
      point(.25,t*.215,.148),point(.264,t*.118,.148),point(.113,t*.042,.145)]
    facet(hub,m.trim,segment)
    facet(hub,m.metal,[point(.08,t*.375,.145),point(.237,t*.192,.152),
      point(.237,t*.224,.152),point(.079,t*.44,.145)])
   }
   facet(hub,m.vent,[point(.187,-.158,.14),point(.27,-.257),point(.267,.256),point(.193,.154,.14)])
   const bolt=disc(m.chrome,.145,.008,.006)
   bolt.position.set(...point(.044,0,.149))
  }
  disc(m.trim,.138,.066,.018);disc(m.vent,.148,.035,.006)
  facet(hub,m.chrome,[[s*.153,.016,-.021],[s*.153,.016,.021],[s*.153,.009,.004],[s*.153,-.021,0],[s*.153,.009,-.004]])
  bake(hub)
  for(const z of axles){
   const joint=new T.Group(),wheel=z<0?hub:hub.clone()
   joint.position.set(s*(z<0?.822:.831),radius,z)
   body.add(joint);joint.add(wheel)
   pod(joint,m.red,s*.132,0,z<0?.168:-.163,.01,.095,.035)
   parts.push({joint,wheel,front:z<0})
  }
 }
 return (dt,speed,steer)=>{
  for(const {joint,wheel,front} of parts){
   if(front)joint.rotation.y=-.44*steer
   wheel.rotation.x=(wheel.rotation.x-speed*dt/radius)%(pi*2)
  }
 }
}

// Longitudinal lofts in metres. The nose and tail bend around the bumpers.
const shape=[
 [-2.36,.798,.632,.641,.533],[-2.316,.847,.664,.687,.56],
 [-2.18,.908,.702,.752,.649],[-1.96,.94,.737,.79,.711],
 [-1.47,.965,.785,.856,.786],[-1.06,.95,.814,.85,.784],
 [-.73,.944,.822,.856,.799],[.17,.939,.845,.895,.842],
 [.76,.948,.874,.934,.881],[1.2,.966,.911,.98,.921],
 [1.54,.97,.94,.999,.928],[1.93,.961,.96,1.002,.936],
 [2.173,.936,.995,1.011,.937],[2.28,.894,1.02,1.009,.933],
 [2.365,.818,1.015,.997,.914]
]
const canopy=[
 [-1.28,.802,.785,.78],[-1.11,.844,.857,.813],[-.84,.867,1.006,.84],
 [-.46,.876,1.242,.859],[-.116,.874,1.378,.875],[.255,.864,1.433,.891],
 [.58,.863,1.425,.914],[.96,.855,1.348,.94],
 [1.37,.837,1.196,.971],[1.791,.798,1.027,.987],[2.042,.732,.944,.942]
]
const bow=(x,y,z)=>{
 const t=sat((Math.abs(z)-1.9)/.46)
 const bend=x*x*(z>0?.102+.146*x*x:.12+.178*x*x)
 const offset=z>0?.042*Math.exp(-((y-.754)**2)/.022)+.017*sat((.4-y)/.19):
   .044*((y-.4)/.32)**2
 return z-Math.sign(z)*t*(bend+offset)
}

export function model3(body,m,kit){
 const {paint,trim,chrome,metal,vent,red,white,glass}=m
 const {box,pod,strut,loft,facet,sample,steps,bake,contact,badge,bloom,led}=kit
 const frame=new T.Group()
 body.add(frame)
 paint.color.set('#c51935');paint.emissive.set('#2b0103')
 paint.metalness=.46;paint.roughness=.235
 glass.color.set('#111723');glass.roughness=.094;glass.metalness=.59
 trim.color.set('#14151e')
 const lens=led('#ff2c35',{side:T.DoubleSide})
 const stop=led('#71040c',{side:T.DoubleSide})
 const silver=led('#dfe6ef',{side:T.DoubleSide})
 const pulse=led('#46d5ff',{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const line=(mat,pts,r,n)=>kit.rail(frame,mat,pts,r,n??Math.max(7,pts.length))
 const shines=[]
 for(const s of sides){
  const point=(x,y,z)=>[s*x,y,bow(x,y,z)]
  const section=z=>{
   const [,w,h,f,b]=sample(shape,z)
   const d=Math.min(...axles.map(a=>Math.abs(z-a)))
   const floor=d<opening?radius+Math.sqrt(opening**2-d**2):.138
   const q=Math.max(sat((.65-d)/.262),sat((Math.abs(z)-2.12)/.22))
   const low=(t,n)=>point((1-n*(1-q))*w,b*(1-t)+floor*t,z)
   return [point(0,h,z),point(.32*w,h-.002,z),point(.56*w,h-.009,z),
    point(.66*w,h+(f-h)*.24-.003,z),point(.731*w,h+(f-h)*.65,z),
    point(.814*w,f-.005,z),point(.864*w,f,z),point(.91*w,f-.004,z),
    point(.957*w,b+(f-b)*.72,z),point(.989*w,b+(f-b)*.29,z),
    point(w,b,z),low(.12,.008),low(.29,.011),low(.56,.027),low(.67,.041),
    low(.81,.035),low(.93,.027),low(1,.03)]
  }
  const stations=steps(110,-2.36,2.365,z=>z)
  for(const z of axles){
   stations.push(...steps(32,0,pi,t=>z-(opening-.00001)*Math.cos(t)))
   for(const sign of sides)stations.push(z+sign*(opening+.00001))
  }
  const rows=stations.sort((a,b)=>a-b).map(section)
  loft(frame,paint,rows,s<0)
  for(const end of [rows[0],rows[rows.length-1]]){
   const sign=Math.sign(end[0][2]),z=sign>0?2.365:-2.36
   const fractions=steps(18,0,1,u=>u).concat([.12,.29,.56,.67,.81,.93]).sort((a,b)=>a-b)
   const cap=end.slice(0,11).map(([x,y])=>fractions.map(u=>point(Math.abs(x),y*(1-u)+.138*u,z)))
   const side=end.slice(10)
   for(const p of cap[10]){
    const j=side.findIndex(q=>q[1]<=p[1])
    if(j>0){
     const a=side[j-1],b=side[j],u=(a[1]-p[1])/(a[1]-b[1])
     p[2]=a[2]+(b[2]-a[2])*u
    }
   }
   // Subdivide the central panel so the trunk recess and paint reflections stay smooth.
   cap.splice(1,0,...steps(4,.048,.23,x=>fractions.map(u=>point(x,end[0][1]*(1-u)+.138*u,z))))
   loft(frame,paint,cap,sign===s)
  }
  for(const a of axles){
   const lip=steps(32,0,pi,t=>{
    const z=a-opening*Math.cos(t),w=sample(shape,z)[1]
    return [s*w,radius+opening*Math.sin(t),z]
   })
   lip.unshift([lip[0][0],.14,a-opening]);lip.push([lip[lip.length-1][0],.14,a+opening])
   loft(frame,vent,lip.map(([x,y,z])=>[[x,y,z],[x-.27*s,y+.008,z]]),s<0)
   facet(frame,vent,lip.map(([,y,z])=>[s*.638,y,z]))
   line(vent,lip,.009,51)
   line(paint,lip.slice(1,-1).map(([x,y,z])=>[x+s*.003,y+.013,z]),.012,46)
  }
  const sill=steps(24,-1.05,1.047,z=>{
   const row=section(z)
   const [x,y]=row[row.length-2]
   return [[x,y,z],[x+.016*s,.146,z],[x+.014*s,.112,z],[x-.15*s,.11,z]]
  })
  loft(frame,trim,sill,s<0)
  line(metal,sill.map(([[x,y,z]])=>[x+.01*s,y-.022,z]),.005)
  // Frameless side glass and continuous dark roof, encircled by painted pillars.
  const roof=z=>{
   const [,w,h,b]=sample(canopy,z),d=h-b
   return [[0,h,z],[w*s*.38,h-d*.024,z],[w*s*.618,h-d*.066,z],
    [w*s*.718,h-d*.104,z],[w*s*.765,h-d*.135,z],[w*s*.809,h-d*.184,z],
    [w*s*.843,h-d*.257,z],[w*s*.91,h-d*.504,z],
    [w*s*.974,h-d*.798,z],[w*s,b,z],[w*s,b-.057,z]]
  }
  const arc=steps(76,-1.275,2.038,roof)
  loft(frame,glass,arc,s<0)
  const pillars=arc.map(row=>{
   const z=row[0][2],u=Math.max(sat((z-1.025)/.504),sat((-.59-z)/.46))
   const [x,y]=row[6],[w,b]=row[9]
   const t=(row[6][1]-b)*u
   return [...row.slice(3,7).map(([a,c])=>[a+.006*s,c+.008,z]),
    [x+(w-x)*u+s*.018*u+s*.006,y-t+.003,z],
    [x+(w-x)*u+s*.018*u+s*.002,y-t-.036,z]]
  })
  loft(frame,paint,pillars,s<0)
  line(trim,pillars.map(row=>row[0]),.006)
  line(vent,pillars.slice(5,65).map(row=>row[4]),.013)
  line(vent,steps(36,-.992,1.549,z=>roof(z)[9]),.018)
  for(const z of [.181,1.028]){
   const door=roof(z)
   line(vent,door.slice(6,10).map(([x,y],i)=>[x+s*.005,y,z+.021*i]),z<.5?.043:.026,12)
  }
  for(const z of [-.896,.237,1.08]){
   const row=section(z)
   line(trim,[roof(z)[9],...row.slice(8,-1)],.0035,22)
  }
  for(const z of [.013,.846]){
   const [x,y]=section(z)[10]
   box(frame,vent,x,y-.031,z,.011,.023,.166,-.062)
   box(frame,trim,x+.003*s,y-.033,z+.054,.012,.03,.047,-.062)
  }
  strut(frame,vent,point(.83,.864,-.69),point(1.012,.949,-.603),.025,.041)
  pod(frame,trim,s*1.039,.959,-.611,.124,.055,.098)
  pod(frame,paint,s*1.038,.98,-.633,.126,.048,.092)
  pod(frame,chrome,s*1.038,.96,-.553,.102,.042,.031)
  facet(frame,trim,[point(.959,.709,-1.014),point(.954,.746,-.994),point(.952,.73,-.908)])
  line(trim,steps(23,-2.34,-1.191,z=>section(z)[3]),.004)
  // Slender, swept-back LED headlamps with a twin projector shelf.
  const front=(x,y,d=.015)=>[s*x,y,bow(x,y,-2.36)-d]
  const light=[
   front(.415,.585,.02),front(.537,.601,.023),front(.703,.628,.022),
   front(.8,.641,.017),point(.857,.674,-2.304),point(.917,.731,-2.154),
   point(.937,.759,-2.01)
  ]
  const strip=light.map(([x,y,z],i)=>{
   const width=[.02,.086,.099,.098,.085,.057,.008][i]
   return [[x,y+.011,z-.008],[x+s*.013,y-width*.36,z-.017],[x+s*.012,y-width,z-.01]]
  })
  loft(frame,vent,strip,s>0)
  line(white,light.map(([x,y,z])=>[x+s*.01,y,z-.019]),.011,27)
  line(metal,strip.map(row=>row[2]),.007,19)
  for(const x of [.624,.739]){
   pod(frame,glass,s*x,.574,bow(x,.574,-2.36)-.045,.046,.023,.016)
   pod(frame,white,s*x,.578,bow(x,.578,-2.36)-.059,.029,.009,.011)
  }
  loft(frame,vent,steps(22,0,.632,x=>[front(.94*x,.308-.054*x*x,.016),front(x,.163,.022)]),s>0)
  for(let j=0;j<3;j++)line(trim,steps(11,0,.596,x=>front(x,.203+.032*j,.029)),.006)
  facet(frame,vent,[front(.63,.235,.019),front(.739,.489,.025),front(.791,.509,.019),front(.764,.216,.026)])
  line(trim,[front(.636,.22,.031),front(.74,.479,.041),front(.79,.505,.031)],.011)
  loft(frame,trim,steps(24,0,.819,x=>[front(x,.185,.025),front(x,.13,.044),front(x,.107,-.134)]),s>0)
  const frontApron=steps(18,-2.36,-1.827,z=>{
   const w=sample(shape,z)[1],u=(z+2.36)/.533
   return [point(w+.007,.173+.07*Math.sin(u*pi),z),point(w+.014,.127,z),point(w-.111,.105,z)]
  })
  frontApron.unshift([front(.818,.186,.025),front(.819,.13,.044),front(.819,.107,-.134)])
  loft(frame,trim,frontApron,s<0)
  // Rear clamshell and paired open C-shaped light signatures.
  const rear=(x,y,d=.012)=>[s*x,y,bow(x,y,2.365)+d]
  const upper=[rear(.376,.902),rear(.57,.918),rear(.735,.94),rear(.814,.947),point(.887,.958,2.313),point(.94,.957,2.206),point(.958,.967,2.042)]
  const lower=[rear(.376,.881),rear(.57,.758),rear(.735,.747),rear(.814,.746),point(.889,.754,2.313),point(.945,.846,2.206),point(.961,.958,2.042)]
  const lamp=upper.map(([x,y,z],i)=>{
   const [u,v,w]=lower[i]
   return [[x+s*.006,y+.009,z+.008],[x+s*.016,(y+v)*.5,z+.038],[u+s*.018,v,w+.021]]
  })
  loft(frame,vent,lamp,s<0)
  line(vent,upper.map(([x,y,z])=>[x+s*.005,y,z+.012]),.023,28)
  const outline=[...upper.slice(0,4).map(([x,y,z])=>[x,y,z+.042]),
   rear(.827,.901,.071),rear(.824,.825,.087),rear(.792,.788,.069),
   rear(.67,.78,.065),rear(.552,.787,.063),rear(.523,.797,.059)]
  line(lens,outline,.017,43)
  line(lens,upper.slice(3).map(([x,y,z])=>[x+s*.02,y,z+.031]),.012,18)
  line(stop,steps(12,.52,.789,x=>rear(x,.825,.069)),.017)
  line(chrome,steps(12,.59,.757,x=>rear(x,.856,.07)),.009)
  line(trim,[rear(.52,.864,.053),rear(.493,.804,.048),rear(.444,.679,.037),rear(.322,.631,.026),rear(0,.62,.013)],.005,29)
  const reflect=steps(9,.672,.813,x=>rear(x,.394+.096*x*x,.014))
  reflect.push(point(.896,.456,2.297),point(.94,.46,2.159))
  line(vent,reflect,.022,23)
  line(red,reflect.map(([x,y,z])=>[x+.011*s,y,z+.011]),.012,23)
  loft(frame,trim,steps(26,0,.821,x=>[rear(x,.274+.076*x*x,.024),rear(x,.202,.04),rear(x,.124,.03),rear(x,.134,-.127)]),s<0)
  const valance=steps(24,1.824,2.365,z=>{
   const w=sample(shape,z)[1],rise=sat((z-1.824)/.469)
   return [point(w+.006,.161+.175*rise,z),point(w+.009,.181,z),point(w+.013,.117,z),point(w-.154,.117,z)]
  })
  valance.push([rear(.821,.325,.024),rear(.821,.202,.04),rear(.821,.124,.03),rear(.821,.134,-.127)])
  loft(frame,trim,valance,s<0)
  for(const x of [.2,.58,.751])box(frame,vent,x*s,.177,bow(x,.177,2.365)-.027,.027,.106,.142,-.207)
  line(pulse,steps(18,.126,.678,x=>rear(x,.203+.035*x*x,.054)),.013)
  loft(frame,trim,steps(27,0,.79,x=>[rear(x,1.013-.014*x*x,-.094),
   rear(x,1.045-.025*x*x,.014),rear(x,1.041-.025*x*x,.039),rear(x,1.007-.023*x*x,.029)]),s<0)
  const silverMark=(x,y)=>{
   const z=-2.251+1.48*y
   return point(x,sample(shape,z)[2]+.011,z)
  }
  facet(frame,silver,[silverMark(.006,.018),silverMark(.057,.008),silverMark(.043,-.008),silverMark(.014,-.003),silverMark(0,.005)])
  facet(frame,silver,[silverMark(.013,.013),silverMark(0,.001),silverMark(0,-.069)])
  line(silver,[silverMark(0,.029),silverMark(.024,.028),silverMark(.056,.022)],.004)
 }
 box(frame,vent,0,.151,0,1.438,.068,4.397)
 box(frame,trim,0,.485,2.361,.504,.162,.029)
 badge(frame,0,.485,2.38,.48,.14,'P J   •   M 3','#102132','#ecfaff')
 const word=badge(frame,0,.884,2.365,.553,.073,'T   E   S   L   A','transparent','#e7f5ff')
 word.material.transparent=true
 for(let i=0;i<5;i++){
  const x=.488+i*.024,y=.659-.004*i
  strut(frame,i===3?red:chrome,[x,y,bow(x,y,2.365)+.016],[x+.023,y+.046,bow(x+.023,y+.046,2.365)+.014],.008)
 }
 box(frame,stop,0,1.043,1.78,.429,.012,.016)
 bake(frame)
 for(const s of sides)shines.push(bloom(frame,'#ff1624',s*.658,.854,2.375,.704,.291))
 const electric=bloom(frame,'#3edaff',0,.181,2.435,2.051,.487)
 contact(body,false)
 const drive=forged(body,m,kit)
 return ({speed=0,steer=0,brake=false,boost=false,dt=0,time=0})=>{
  drive(dt,speed,steer)
  stop.color.set(brake?'#ff514e':'#670819')
  lens.color.set(brake?'#ffa3a1':'#ff1f21')
  for(const glow of shines)glow.opacity=brake?.76:.2
  pulse.opacity=boost?.97:0
  electric.opacity=boost?.82+.15*Math.sin(time*40):0
 }
}
