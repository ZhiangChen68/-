import * as T from 'three'
import {horse} from './insignia.js'
import {hinge} from './compartment.js'

const half=Math.PI/2,sides=[-1,1],mix=(a,b,t)=>a+(b-a)*t
const smooth=T.MathUtils.smoothstep
const bevel=t=>Math.sign(t)*Math.abs(t)**.53

// Moulded red intake plenums with a black central screen. The engine and
// structural members stay on the chassis when the clear rear deck is lifted.
export function f8Engine(shell,m,kit,roof){
 const {box,pod,cyl,rail,loft,facet,hoop,mesh,strut,std,texture,steps,sample,bake}=kit
 const bay=new T.Group(),lid=new T.Group()
 bay.name='V8 engine bay';lid.userData.section=bay.userData.section=true
 shell.add(lid,bay)
 const ds={side:T.DoubleSide}
 const dark=std(0x0d0e10,.086,.638,ds)
 const satin=std(0x202125,.31,.354,ds)
 const composite=std(0x292a2e,.144,.38,ds)
 const red=std(0xc12525,.187,.427,{...ds,emissive:0x310001})
 const alloy=std(0xa4a6aa,.716,.302,ds)
 const bright=std(0xd9d9db,.491,.223,ds)
 const rubber=std(0x15161b,.038,.823,ds)
 const smoke=std(0x2c3541,.203,.096,{...ds,transparent:true,opacity:.314,depthWrite:false,envMapIntensity:.66})
 smoke.name='glazing'
 const weaveMap=texture(256,256,c=>{
  c.fillStyle='#424246';c.fillRect(0,0,256,256)
  for(let i=-1;i<=32;i++)for(let j=0;j<=32;j++){
   c.fillStyle='#121216';c.beginPath()
   c.arc(8*i+4*(j&1),8*j,3,0,6.29);c.fill()
  }
 })
 weaveMap.wrapS=weaveMap.wrapT=T.RepeatWrapping
 const weave=std(0xffffff,.4,.404,{...ds,map:weaveMap})
 function grid(rows,coords){
  const o=loft(bay,weave,rows)
  const uv=rows.flatMap(row=>row.flatMap(coords))
  o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return o
 }
 function mould(group,mat,rows){
  loft(group,mat,rows)
  facet(group,mat,rows[0]);facet(group,mat,rows.at(-1))
 }
 // Rubber-lined tub and the transverse bulkhead behind the seats.
 box(bay,dark,0,.426,1.299,1.093,.045,1.372)
 box(bay,rubber,0,.675,.637,1.117,.481,.057)
 box(bay,satin,0,.858,.651,1.031,.092,.028)
 const partition=std(0x111720,.18,.129,{...ds,transparent:true,opacity:.628,depthWrite:false})
 partition.name='glazing'
 const cap=z=>sample(roof,z)[2]
 const divider=steps(34,-1,1,t=>{
  const h=cap(.527)-.025-.022*t*t,x=.536*t
  return [[x,.876,.624],[x,.926,.603],[x,h,.527],[x,h+.032,.512]]
 })
 loft(bay,partition,divider.map(a=>a.slice(1,3)))
 loft(bay,satin,divider.map(a=>a.slice(0,2)))
 loft(bay,satin,divider.map(a=>a.slice(2)))
 for(const edge of [1,2])rail(bay,dark,divider.map(r=>r[edge]),.016,32)
 for(const s of sides){
  const pillar=steps(13,0,1,t=>{
   const z=.634-.102*t,y=mix(.861,cap(.532)-.032,t)
   const w=.551+.033*t
   return [[s*.489,y,z-.03],[s*w,y,z-.03],[s*w,y,z+.03],[s*.489,y,z+.03],[s*.489,y,z-.03]]
  })
  mould(bay,rubber,pillar)
  rail(bay,dark,pillar.map(row=>row[0]),.015,16)
 }
 box(bay,dark,0,.638,1.89,.854,.368,.111)
 const lip=steps(38,-1,1,t=>{
  const x=.412*t
  return [[x,.668,1.819],[x,.79,1.827],[x,.816,1.883],[x,.824,1.936],[x,.845,1.996]]
 })
 loft(bay,satin,lip)
 rail(bay,rubber,lip.map(r=>r[4]),.009,36)
 box(bay,dark,0,.829,1.936,.105,.011,.036)
 box(bay,alloy,0,.836,1.935,.054,.007,.019)
 box(bay,dark,0,.841,1.935,.034,.004,.01)
 box(bay,dark,0,.589,1.114,.617,.321,.782)
 box(bay,composite,0,.543,1.621,.379,.192,.45)
 for(let k=0;k<9;k++)box(bay,satin,0,.64,1.49+k*.045,.392,.019,.021)
 const label=texture(512,128,c=>{
  c.fillStyle='#eeeeed'
  c.shadowColor='#1b0906';c.shadowOffsetY=5;c.shadowBlur=6
  c.font='bold 110px Georgia,serif';c.textBaseline='middle'
  c.fillText('Ferrari',19,76,478)
  const end=c.measureText('Ferrari').width
  c.fillRect(26,24,end-16,6)
 })
 const nameplate=std(0xffffff,.36,.291,{map:label,transparent:true,alphaTest:.3,...ds})
 const bolt=(x,y,z,r=.0075,mat=alloy)=>{
  cyl(bay,mat,x,y,z,r,r,.008,0,0,6)
  cyl(bay,dark,x,y+.004,z,r*.38,r*.38,.002,0,0,6)
 }
 const offset=z=>.755*sample(roof,z)[1]
 // The hard pipes turn towards the rear bulkhead through a ribbed sleeve.
 for(const s of sides){
  const pt=(x,y,z)=>[s*x,y,z]
  const fence=steps(53,.57,2.01,z=>{
   const k=smooth(z,1.71,1.998),w=offset(z)
   const y=cap(z)-.045-.061*(1-smooth(z,.564,.942))
   return [pt(.241+.105*k,.475,z),pt(.279,.664-.016*k,z),pt(.295,.764-.044*k,z),
    pt(.307,.796-.067*k,z),pt(w-.067,y-.038,z),pt(w-.036,y-.012,z),
    pt(w-.017,cap(z)-.025,z),pt(w+.046,cap(z)-.03,z),pt(w+.065,.62,z)]
  })
  loft(bay,dark,fence.map(a=>a.slice(0,3)),s>0)
  loft(bay,satin,fence.map(a=>a.slice(2)),s>0)
  rail(bay,rubber,fence.map(r=>r[6]),.013,44)
  rail(bay,composite,fence.map(r=>r[3]),.008,43)
  for(let k=0;k<6;k++){
   const z=.776+k*.224
   bolt(s*(offset(z)-.037),cap(z)-.05,z)
  }
  const airbox=steps(27,.672,1.228,z=>{
   const t=smooth(z,.822,1.224),w=.494-.067*t,h=cap(z)-.067
   return [pt(.203,.738,z),pt(.215+.044*t,h-.062,z),pt(.241+.022*t,h-.007,z),
    pt(.287,h,z),pt(w-.031,h+.002,z),pt(w,h-.026,z),pt(w,.698,z)]
  })
  mould(bay,composite,airbox)
  for(let k=0;k<4;k++){
   const z=.856+k*.047,y=cap(z)-.065
   loft(bay,dark,steps(9,.32,.425,x=>[pt(x,y+.002,z),pt(x,y-.004,z+.029)]))
  }
  // Elbows, clamps and individual ribs on the large intake hose.
  const pipe=z=>[.342-.069*smooth(z,1.366,1.73),.849-.084*smooth(z,1.152,1.757)]
  const duct=steps(27,1.139,1.772,z=>{
   const [x,y]=pipe(z)
   return pt(x,y,z)
  })
  rail(bay,satin,duct,.066,31)
  for(const t of [.21,.47,.727]){
   const z=1.164+.598*t
   rail(bay,rubber,[pt(.144,.631,z),pt(.176,.69,z-.049),pt(.214,.718,z),pt(.301,.642,z-.035)],.016,12)
   box(bay,satin,.206*s,.681,z,.094,.039,.096)
   bolt(.223*s,.706,z)
  }
  for(let k=0;k<8;k++){
   const z=1.271+k*.018,[x,y]=pipe(z)
   hoop(bay,rubber,s*x,y,z,.067,.007,0,0,25)
  }
  for(const z of [1.229,1.248,1.42,1.432,1.567]){
   const [x,y]=pipe(z)
   hoop(bay,z===1.42||z===1.248?alloy:dark,s*x,y,z,.068,.006,0,0,29)
   if(z===1.42||z===1.248)box(bay,alloy,s*(x+.019),y+.067,z,.03,.011,.018)
  }
  box(bay,satin,s*.286,.718,1.744,.175,.154,.231)
  strut(bay,dark,pt(.375,.819,1.51),pt(.415,.822,1.524),.02)
  for(let k=0;k<4;k++){
   const z=.871+k*.095
   pod(bay,dark,s*.207,.782,z,.079,.091,.059)
   bolt(s*.245,.851,z,.006)
   rail(bay,rubber,[pt(.211,.818,z),pt(.245,.875,z-.039),pt(.267,.834,z-.014),
    pt(.27,.746,z+.059)],.0095,9)
  }
  const neck=steps(25,0,1,t=>{
   const x=.125+.123*t,y=.929+.011*t,z=.778-.02*t
   return pt(x,y,z)
  })
  rail(bay,red,neck,.046,17)
  const redCap=steps(39,0,1,t=>{
   const z=.731+.452*t,k=smooth(t,.619,.988),h=.992-.021*t-.073*k
   const w=.176+.021*Math.sin(Math.PI*t)-.012*k
   return [pt(.057,.808,z),pt(.065,h-.014,z),pt(.076,h,z),
    pt(w-.046,h+.003,z),pt(w-.015,h-.005,z),
    pt(w,h-.026,z),pt(w+.007,h-.081,z),pt(w-.012,.778,z)]
  })
  mould(bay,red,redCap)
  const o=mesh(bay,new T.PlaneGeometry(.197,.042),nameplate,.12*s,.992,.884,-half,0,s*half)
  o.rotation.y=.049
  o.name='intake lettering'
  mould(bay,composite,steps(15,0,1,t=>{
   const w=.175-.054*t,z=1.184+.18*t,h=.891-.058*t
   return [pt(0,.785,z),pt(.046,h,z),pt(w-.031,h,z),pt(w,h-.019,z),pt(w,.754,z)]
  }))
  for(let i=0;i<2;i++){
   const x=.185+i*.048
   rail(bay,i?rubber:alloy,[pt(x-.014,.701,1.751),pt(x,.729,1.577),
    pt(x+.027,.797,1.448),pt(x+.013,.794,1.362),pt(x-.007,.764,1.251)],.009-i*.002,17)
   rail(bay,dark,[pt(.041,.754,1.658),pt(.147,.74,1.687+i*.081),pt(x+.039,.759,1.646+i*.085)],.011,12)
   cyl(bay,i?alloy:satin,s*x,.782,1.289,.03,.032,.044,half,0,16)
  }
 }
 const centre=steps(29,0,1,t=>{
  const z=.732+.49*t,k=smooth(t,.59,1),h=.995-.026*t-.081*k
  const w=.056+.014*Math.sin(Math.PI*t)
  return steps(12,-1,1,u=>[w*u,h-.012*u*u,z])
 })
 grid(centre,([x,y,z])=>[x*12,z*12]).name='central screen'
 for(const s of sides){
  rail(bay,satin,centre.map(r=>r[s<0?0:r.length-1]),.006,30)
  for(let k=0;k<4;k++){
   const [x,y,z]=centre[4+k*7][s<0?1:11]
   bolt(x,y+.001,z,.009,satin)
  }
 }
 // Oil reservoir, filler cap and the inset crest on the bridge.
 const bridge=steps(38,1.274,1.905,z=>{
  const h=.828-.064*smooth(z,1.266,1.714),w=.095+.019*smooth(z,1.488,1.728)
  return steps(24,0,2*Math.PI,t=>[w*bevel(Math.cos(t)),h-.059+.059*bevel(Math.sin(t)),z])
 })
 mould(bay,satin,bridge)
 cyl(bay,dark,0,.849,1.337,.091,.105,.058)
 hoop(bay,satin,0,.877,1.337,.089,.008,half)
 cyl(bay,alloy,0,.887,1.337,.05,.05,.029,0,0,32)
 for(let j=0;j<11;j++)cyl(bay,bright,.048*Math.cos(j*.571),.888,1.337+.048*Math.sin(j*.571),.007,.007,.018,0,0,8)
 cyl(bay,bright,0,.901,1.337,.046,.046,.005,0,0,28)
 const logo=texture(128,160,c=>{
  c.fillStyle='#d5d6d6';c.fillRect(0,0,128,160)
  c.translate(64,73);c.scale(1.51,1.63);horse(c)
  c.fillStyle='#18202a';c.fillRect(-23,37,46,1)
 })
 box(bay,dark,0,.787,1.567,.083,.011,.101,.183)
 mesh(bay,new T.PlaneGeometry(.075,.094),std(0xffffff,.342,.252,{map:logo}),0,.796,1.567,-half+.183).name='engine badge'
 box(bay,dark,0,.766,1.791,.088,.017,.047)
 box(bay,alloy,0,.777,1.796,.041,.009,.014)
 for(let i=0;i<4;i++)bolt((i&1?.128:-.128),.661,1.619+(i>1?.136:0),.009)
 // Rear Lexan screen with three louvres. Their edges dip into a real slot
 // with a wider radius at its centre. The clear sections return to meet it.
 const hatch=(z,t,delta=0)=>{
  const w=offset(z),d=cap(z)-sample(roof,z)[3]
  return [w*t,cap(z)-.079*d*t*t+delta,z-.051*smooth(z,.8,1.58)*t*t]
 }
 const span=(from,to,n)=>steps(n,from,to,z=>steps(26,-1,1,t=>hatch(z,t)))
 let start=.502
 for(let j=0;j<3;j++){
  const z=.802+.378*j
  const a=z-.051,b=z+.052,r=.646+.006*j
  loft(lid,smoke,span(start,a,11))
  for(const side of sides){
   loft(lid,smoke,steps(15,0,1,u=>{
    const t=side*(r+(1-r)*u)
    return [hatch(a,t),hatch(b,t)]
   }),side>0)
  }
  const louvers=steps(39,-1,1,u=>{
   const t=u*r,h=(1-u*u)**.718
   return [hatch(a,t),hatch(z-.032,t,.01*h),hatch(z+.006,t,.018*h),
    hatch(z+.014,t,.014*h),hatch(z+.015,t,-.024*h),hatch(b,t,-.032*h),hatch(b,t)]
  })
  // The front edge rolls over the opening. The second, recessed leaf
  // resumes behind it. Keep the slot open through the depth of the screen.
  loft(lid,smoke,louvers.map(row=>row.slice(0,4)))
  loft(lid,smoke,louvers.map(row=>row.slice(4)))
  rail(lid,satin,louvers.map(r=>r[2]),.00175,41)
  rail(lid,composite,louvers.map(r=>r[5]),.0016,41)
  start=b
 }
 loft(lid,smoke,span(start,2.044,19))
 for(const s of sides){
  const edge=steps(66,.502,2.045,z=>[hatch(z,s,.008),hatch(z,s*.978,.006),
   hatch(z,s*.93,.001),hatch(z,s*.933,-.013),hatch(z,s,-.014)])
  loft(lid,satin,edge,s>0)
  rail(lid,dark,edge.map(r=>r[0]),.009,62)
  for(const z of [.601,1.902]){
   const [x,y,d]=hatch(z,s*.94,.008)
   cyl(lid,dark,x,y,d,.012,.012,.007,0,0,20)
   cyl(lid,alloy,x,y+.004,d,.004,.004,.003,0,0,6)
  }
 }
 for(const [a,b] of [[.506,.591],[1.939,2.053]]){
  loft(lid,composite,span(a,b,8).map(row=>row.map(([x,y,z])=>[x,y+.003,z])))
  rail(lid,dark,steps(31,-1,1,t=>hatch(b,t,-.007)),.013,31)
 }
 for(const s of sides){
  box(lid,satin,s*.43,.924,1.524,.041,.019,.082,.225)
  box(bay,satin,s*.47,.962,.846,.067,.113,.052)
  box(lid,satin,s*.361,cap(.554)-.02,.554,.096,.022,.063, .16)
  cyl(lid,alloy,s*.361,cap(.54)-.022,.54,.014,.014,.107,0,half,16)
 }
 bake(bay);bake(lid)
 return ()=>hinge(shell,lid,m,kit,[0,cap(.51)-.019,.51],-1.132,[.454,.952,.841],[.414,.896,1.522])
}
