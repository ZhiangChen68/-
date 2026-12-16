import * as T from 'three'
import {doorLayout,rearDoor,teslaOpenings} from './doors.js'

const mix=(a,b,t)=>a+(b-a)*t
const sides=[-1,1]

// Interior trim for the fixed B and C pillars. The forward edge of the
// wheel housing uses exactly the same section as the trailing door edge.
export function secondRow(main,m,kit,id,finish){
 const {box,steps,loft,facet,rail,cyl,pod}=kit
 const {leather,shadow,satin,mat,stitch,base,floor,height,ellipse,inset}=finish
 const shape=teslaOpenings[id],front=doorLayout(id,shape),door=rearDoor(id,front,kit.sample)
 const suv=id==='modely',roof=suv?1.536:1.344,post=shape[2]
 const bench=base+.058
 const shift=.124
 for(const s of sides){
  const pt=(x,y,z)=>[s*x,y,z]
  const lip=(y,dx,dz)=>pt(.754+dx,y,door.rearAt(y)+dz)
  // Tuck the inner C-pillar trim inboard as it passes the front of
  // the rear tyre. The door seal follows the same exterior cut line.
  const quarter=steps(64,floor-.022,suv?1.196:1.051,y=>{
   const z=door.rearAt(y)
   const low=1-T.MathUtils.smoothstep(y,suv?.806:.738,suv?.891:.832)
   const inside=x=>mix(x,.549,low)
   return [lip(y,.047,-.005),lip(y,-.004,-.014),lip(y,-.069,.016),
    pt(inside(.669),y,z+.071),pt(inside(.669),y,1.454),pt(inside(.789),y,1.454),
    pt(inside(.791),y,z+.065),lip(y,.047,-.005)]
  })
  inset(main,shadow,quarter)
  rail(main,satin,quarter.map(a=>a[2]),.009,44)
  // Parcel shelf, outer bolsters and a short carpeted side wall.
  inset(main,satin,steps(9,1.249,1.415,z=>[
   pt(.57,height-.037,z),pt(.623,height+.036,z),pt(.724,height+.052,z),
   pt(.774,height+.018,z),pt(.712,height-.07,z),pt(.57,height-.037,z)
  ]))
  const arch=steps(22,0,1,t=>{
   const a=t*Math.PI*.5
   const d=1.383-.46*Math.cos(a),h=(suv?.352:.332)+.449*Math.sin(a)
   return [pt(.616,h-.056,d),pt(.641,h,d-.018),pt(.77,h+.004,d),pt(.81,h-.079,d+.019)]
  })
  loft(main,mat,arch)
  const pillar=steps(38,0,1,t=>{
   const y=mix(floor-.014,roof,t)
   const high=T.MathUtils.smoothstep(y,height-.056,roof)
   const x=(suv?.773:.751)-high*(suv?.079:.068)
   const d=front.ends(y)[1]+.112*high
   const w=.049+.029*(1-t)**3+.008*t**3
   return [pt(x+.016,y,d-w),pt(x-.027,y,d-w),pt(x-.047,y,d-w*.64),pt(x-.053,y,d),
    pt(x-.048,y,d+w*.71),pt(x-.024,y,d+w),pt(x+.025,y,d+w),pt(x+.016,y,d-w)]
  })
  inset(main,satin,pillar)
  for(const k of [0,6])rail(main,shadow,pillar.map(a=>a[k]),.0091,33)
  const tab=pillar[31][3]
  const x=Math.abs(tab[0]),y=tab[1],z=tab[2]
  pod(main,satin,s*x,y,z,.031,.057,.039)
  box(main,m.metal,s*(x-.031),y-.033,z,.011,.017,.054)
  // Retracted belts stay on the pillars and away from the door glass.
  const belt=steps(24,0,1,t=>{
   const h=mix(y-.032,floor+.027,t),w=mix(x-.04,.704,t)
   const d=mix(z,post-.101,t)
   return [pt(w,h,d-.022),pt(w-.004,h,d+.022)]
  })
  const hanging=s<0?new T.Group():main
  if(s<0){
   hanging.name='retracted shoulder belt'
   main.userData.shoulder=pt(x-.031,y-.033,z)
   main.add(hanging)
  }
  loft(hanging,shadow,belt)
  rail(hanging,mat,belt.map(a=>a[0]),.0018,21)
  box(main,satin,s*.694,height-.147,post-.006,.024,.078,.051)
  box(main,m.metal,s*.683,height-.167,post-.04,.009,.04,.041)
  box(main,shadow,s*.7,height-.167,post-.06,.007,.016,.013)
  // Stow the rear belt on the face of the outboard shoulder, including
  // the return over its upper guide on the parcel shelf.
  const point=t=>{
   const y=mix(height+.096,bench+.066,t),x=.647-.018*Math.sin(t*Math.PI)+.009*t
   const d=1.002-.199*t-.036*Math.sin(Math.PI*t)
   return pt(x,y,d)
  }
  const clip=point(.574),edge=point(0)
  const rearBelt=steps(20,0,1,t=>{
   const [x,y,z]=point(t)
   return [[x-.021*s,y,z-.006],[x+.021*s,y,z+.007]]
  })
  rearBelt.unshift(...[[.687,height+.097,1.171],[.677,height+.109,1.116],[.661,height+.108,1.04]]
   .map(([x,y,z])=>[pt(x-.023,y,z),pt(x+.023,y,z)]))
  loft(main,shadow,rearBelt)
  for(const j of [0,1])rail(main,satin,rearBelt.map(a=>a[j]),.00157,20)
  pod(main,satin,s*.673,edge[1]+.003,1.118,.053,.026,.072)
  box(main,shadow,s*.687,height+.081,1.175,.067,.066,.101)
  box(main,m.metal,clip[0],clip[1]-.008,clip[2]-.007,.041,.043,.012,.398,-s*.195)
  box(main,shadow,clip[0],clip[1]+.013,clip[2]-.008,.053,.031,.017,.353,-s*.195)
  box(main,m.metal,clip[0],clip[1]-.04,clip[2]-.019,.019,.034,.006,.373,-s*.212)
  // Rear floor mats, raised binding and outboard seat-belt anchor.
  const carpet=steps(13,0,1,t=>{
   const x=.105+.568*t,d=.042*Math.pow(2*t-1,8)
   return [pt(x,floor+.034,.136+d),pt(x,floor+.034,.406+shift-d),pt(x,floor+.065,.471+shift-d)]
  })
  loft(main,mat,carpet)
  rail(main,shadow,carpet.map(a=>a[1]),.004)
  for(const row of [carpet[0],carpet.at(-1)])rail(main,satin,row,.003)
  box(main,satin,s*.697,bench+.116,.79+shift*.69,.028,.042,.079)
  // Weather strip up the C pillar behind the stationary rear quarter light.
  const upper=steps(18,0,1,t=>{
   const d=door.quarter-.037*t
   const x=mix(.806,.696,t),h=mix(suv?1.202:1.053,suv?1.446:1.204,t)
   return [pt(x,h,d-.017),pt(x-.029,h,d),pt(x-.008,h,d+.025),pt(x+.008,h,d-.017)]
  })
  inset(main,shadow,upper)
 }
 if(!suv){
  const shelf=steps(28,-1,1,t=>{
   const x=.576*t,y=1.042-.042*t**6
   return [[x,y-.136,1.237],[x,y-.027,1.251],[x,y,1.282],[x,y+.003,1.406],
    [x,y+.004,1.698],[x,y-.015,1.813],[x,y-.063,1.812]]
  })
  loft(main,mat,shelf)
  rail(main,shadow,shelf.map(a=>a[2]),.0057,31)
  for(const s of sides){
   pod(main,satin,s*.302,1.046,1.482,.126,.006,.086)
   for(let i=-4;i<=4;i++)box(main,shadow,s*.302,1.052,1.482+i*.013,.183-i*i*.003,.002,.004)
  }
 }
 // Carpeted closure behind the backrests and a continuous side bolster.
 inset(main,mat,steps(17,0,1,t=>{
  const h=mix(bench+.023,bench+.56,t),d=.938+.124*t+shift
  return [[-.736,h,d+.065],[-.63,h,d+.018],[-.496,h,d],[0,h,d-.016],[.496,h,d],
   [.63,h,d+.018],[.736,h,d+.065],[.721,h,1.335],[-.721,h,1.335],[-.736,h,d+.065]]
 }))
 for(const s of sides){
  const wing=steps(17,0,1,t=>{
   const y=bench+.065+.507*t,z=.818+.196*t-.013*Math.sin(Math.PI*t)+shift
   return [[.575,.032],[.647,.019],[.68,.042],[.687,.081],[.679,.12],[.647,.152],
    [.602,.149],[.575,.092],[.575,.032]].map(([x,d])=>[s*x,y,z+d])
  })
  inset(main,leather,wing)
  rail(main,satin,wing.map(a=>a[1]),.0026,17)
 }
 // One continuous bench base with rounded corners hides the seat runners.
 inset(main,mat,[[floor+.039,.56,.185],[floor+.068,.619,.199],[bench+.03,.636,.211],
  [bench+.097,.672,.236]].map(([h,w,d])=>ellipse(0,h,.652+shift,w,d,36)))
 inset(main,leather,[[.029,.599,.227],[.05,.636,.236],[.078,.663,.253],[.122,.65,.238]]
  .map(([h,w,d])=>ellipse(0,bench+h,.659+shift,w,d,42)))
 // Integrated centre armrest and the recessed fifth head restraint.
 const arm=steps(19,0,1,t=>{
  const d=.812+.102*t+shift,h=bench+.14+.426*t
  return [[-.213,.028],[-.175,.009],[-.142,.004],[-.117,.011],[0,.019],
   [.117,.011],[.142,.004],[.175,.009],[.213,.028],[.211,.131],[-.211,.131],[-.213,.028]]
   .map(([x,a])=>[x,h,d+a])
 })
 inset(main,leather,arm)
 for(const k of [2,6])rail(main,shadow,arm.map(a=>a[k]),.0021,18)
 rail(main,mat,[arm.at(-1)[2],arm.at(-1)[4],arm.at(-1)[6]],.004,10)
 box(main,shadow,0,bench+.534,.92+shift,.047,.014,.019)
 for(const s of sides)cyl(main,m.metal,s*.073,bench+.596,.967+shift,.008,.008,.113)
 inset(main,leather,[[.548,.093,.043],[.565,.124,.064],[.611,.127,.072],[.684,.117,.069],[.704,.087,.035]]
  .map(([y,w,d])=>ellipse(0,bench+y,.966+shift+.25*(y-.54),w,d)))
 // The climate display sits proud of the rear face of the console, tilted
 // up toward passengers. Separate slots, thumb adjuster and USB-C sockets.
 const screen=new T.Group()
 screen.name='rear console'
 main.add(screen)
 screen.position.set(0,base+.123,.372)
 screen.rotation.x=-.285
 box(main,satin,0,base+.121,.344,.216,.143,.074,-.21)
 const rim=steps(44,0,Math.PI*2,t=>{
  const edge=v=>Math.sign(v)*Math.pow(Math.abs(v),.255)
  const a=edge(Math.cos(t)),b=edge(Math.sin(t))
  return [[a*.105,b*.068,.002],[a*.11,b*.068,.009],[a*.11,b*.068,.018],[a*.104,b*.064,.024]]
 })
 loft(screen,satin,rim)
 facet(screen,shadow,rim.map(a=>a[3]))
 const map=kit.texture(512,288,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h)
  g.addColorStop(0,'#15202e');g.addColorStop(1,'#172637');c.fillStyle=g;c.fillRect(0,0,w,h)
  c.fillStyle='#dceaff';c.textAlign='center'
  c.font='600 46px Arial';c.fillText('21.0°',256,67)
  c.fillStyle='#81beee';c.font='31px Arial';c.fillText('−',141,61);c.fillText('+',371,61)
  c.strokeStyle='#709bca';c.lineWidth=6
  for(const x of [82,430]){
   c.beginPath();c.roundRect(x-22,100,44,57,14);c.stroke()
   c.fillStyle='#5e809c';c.beginPath();c.roundRect(x-28,160,56,18,6);c.fill()
   for(const dx of [-16,0,16]){
    c.fillStyle='#ffad7a';c.beginPath();c.arc(x+dx,200,4,0,2*Math.PI);c.fill()
   }
  }
  c.fillStyle='#97aec3';c.fillRect(202,124,108,12)
  for(let k=0;k<5;k++){
   c.strokeStyle='rgba(112,214,255,'+(.93-.12*Math.abs(k-2))+')'
   c.beginPath();c.moveTo(215+21*k,143)
   c.bezierCurveTo(214+21*k,151,221+18*k,167,170+42*k,195);c.stroke()
  }
  c.fillStyle='#080c0e';c.fillRect(0,226,w,62)
  for(let i=0;i<5;i++){
   c.fillStyle=['#78ceff','#dedede','#53b594','#aa70dd','#a4b3c5'][i]
   c.beginPath();c.roundRect(91+i*73,241,35,33,9);c.fill()
  }
 })
 kit.mesh(screen,new T.PlaneGeometry(.19,.107),kit.led('#ffffff',{map}),0,0,.025).name='rear display'
 const slot=base+.218
 box(main,shadow,0,slot,.351,.192,.036,.025)
 for(const y of [-1,0,1])box(main,satin,0,slot+.009*y,.366,.18,.002,.009)
 box(main,m.metal,0,slot,.374,.021,.013,.006)
 for(const s of sides){
  box(main,m.metal,s*.031,base+.017,.352,.03,.012,.009)
  box(main,shadow,s*.031,base+.017,.357,.026,.007,.006)
 }
 rail(main,stitch,[[-.121,slot+.026,.349],[0,slot+.026,.352],[.121,slot+.026,.349]],.0017,12)
 kit.bake(screen)
}
