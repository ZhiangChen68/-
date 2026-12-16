import * as THREE from 'three'

const sides=[-1,1], axles=[-1.505,1.445], radius=.363, arch=.414
const halfPi=Math.PI/2

// Six swept, two-tone aero blades, with a separate steering pivot per wheel.
function turbines(body,m,{cyl,hoop,facet,bake}){
 const parts=[]
 for(const s of sides){
  const rim=new THREE.Group()
  const disk=(material,x,r,h)=>cyl(rim,material,x*s,0,0,r,r,h,0,halfPi,40)
  const ring=(material,x,r,d)=>hoop(rim,material,x*s,0,0,r,d,0,halfPi,r>.22?36:24)
  disk(m.rubber,0,radius,.222)
  for(const t of sides)ring(m.rubber,.108*t,.331,.032)
  disk(m.rubber,0,.331,.282)
  disk(m.vent,.14,.281,.011)
  ring(m.chrome,.144,.277,.008)
  ring(m.metal,.144,.246,.016)
  for(let i=0;i<6;i++){
   const pt=(r,t,x=.151)=>[s*x,r*Math.cos(i*Math.PI/3+t),r*Math.sin(i*Math.PI/3+t)]
   facet(rim,m.paint,[pt(.067,-.36),pt(.25,.112),pt(.25,.56),pt(.217,.64),pt(.067,.43)])
   facet(rim,m.metal,[pt(.067,-.36),pt(.25,.112),pt(.25,.18,.153),pt(.127,-.09,.154)])
   facet(rim,m.chrome,[pt(.087,.47),pt(.225,.625),pt(.226,.719),pt(.1,.716)])
  }
  disk(m.trim,.155,.082,.02)
  ring(m.chrome,.164,.08,.004)
  ring(m.blue,.167,.038,.007)
  bake(rim)
  for(const z of axles){
   const pivot=new THREE.Group()
   const wheel=z<0?rim:rim.clone()
   body.add(pivot);pivot.add(wheel)
   pivot.position.set(s*(z<0?.846:.855),radius,z)
   parts.push({pivot,wheel,front:z<0})
  }
 }
 return (dt,speed,steer)=>{
  for(const {pivot,wheel,front} of parts){
   if(front)pivot.rotation.y=-.44*steer
   wheel.rotation.x=(wheel.rotation.x-speed*dt/radius)%(2*Math.PI)
  }
 }
}

export function electric(body,m,kit){
 const {paint,glass,trim,vent,metal,chrome,blue,white,red}=m
 const {mesh,box,pod,strut,loft,facet,sample,steps,bake,texture,badge,contact,bloom,led}=kit
 const rail=(p,m,pts,r,n)=>kit.rail(p,m,pts,r,n??Math.max(10,pts.length))
 paint.color.set('#e8f5ff');paint.emissive.set('#19232e')
 paint.metalness=.31;paint.roughness=.22
 glass.color.set('#0b1a25');glass.roughness=.085
 blue.color.set('#57f6ff')
 const frame=new THREE.Group()
 body.add(frame)
 const tail=led('#ff334f',{side:THREE.DoubleSide})
 const energy=led('#acffff',{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
 // Longitudinal stations. Half-width, bonnet, shoulder and character line heights.
 const bodyShape=[
  [-2.445,.863,.661,.66,.545],[-2.305,.933,.712,.742,.635],
  [-2.044,.975,.763,.824,.743],[-1.511,1.003,.835,.904,.835],
  [-1.16,.984,.869,.912,.843],[-.62,.975,.91,.921,.86],
  [.19,.972,.957,.969,.905],[.905,.989,.99,1.011,.956],
  [1.44,1.015,1.008,1.069,.996],[1.905,.982,1.009,1.046,.983],
  [2.275,.946,1.037,1.053,.967],[2.42,.904,1.022,1.005,.919]
 ]
 const canopy=[
  [-1.28,.781,.843,.823],[-1.07,.833,.95,.854],
  [-.55,.878,1.283,.883],[-.18,.893,1.43,.903],
  [.215,.884,1.482,.923],[.634,.869,1.466,.94],
  [1.064,.861,1.389,.974],[1.572,.821,1.228,.986],
  [1.926,.773,1.082,.99],[2.132,.71,1.01,.998]
 ]
 // Pull the outer corners in at both ends, keeping the lamp bands on the body.
 const bow=(x,z)=>z-Math.sign(z)*Math.max(0,Math.abs(z)-1.99)**2*x*x*.91
 for(const s of sides){
  const pt=(x,y,z)=>[s*x,y,bow(x,z)]
  const section=z=>{
   const [,w,h,f,b]=sample(bodyShape,z)
   const d=Math.min(...axles.map(az=>Math.abs(z-az)))
   const floor=d<arch?radius+Math.sqrt(arch*arch-d*d):.17
   const cut=Math.max(0,Math.min(1,(arch+.154-d)/.154),Math.min(1,(Math.abs(z)-2.18)/.24))
   return [pt(0,h,z),pt(.51*w,h-.007,z),pt(.685*w,(f+h)/2-.022,z),
    pt(.825*w,f,z),pt(.899*w,f-.011,z),pt(.96*w,(b+f)/2,z),pt(.996*w,b+.009,z),pt(w,b,z),
    pt(.995*w,b*.91+floor*.09,z),pt((.964+.029*cut)*w,b*.49+floor*.51,z),
    pt((.963+.03*cut)*w,b*.3+floor*.7,z),pt((.985+.015*cut)*w,b*.155+floor*.845,z),
    pt((.987+.012*cut)*w,floor,z)]
  }
  // Include the exact jambs of both arches so the sill never tapers into the tyre.
  const stations=steps(100,-2.445,2.42,z=>z)
  for(const a of axles){
   stations.push(...steps(34,0,Math.PI,t=>a-(arch-.00001)*Math.cos(t)))
   for(const t of sides)stations.push(a+t*(arch+.0001))
  }
  const rows=stations.sort((a,b)=>a-b).map(section)
  loft(frame,paint,rows,s<0)
  for(const end of [rows[0],rows[rows.length-1]]){
   const cap=end.slice(0,8).map(([x,y,z])=>[[x,y,z],[x,.17,z]])
   cap.splice(1,0,[[.012*s,end[0][1],end[0][2]],[.012*s,.17,end[0][2]]])
   loft(frame,paint,cap,(end[0][2]>0)===(s<0))
  }
  for(const axle of axles){
   const lip=steps(34,0,Math.PI,t=>{
    const z=axle-arch*Math.cos(t),y=radius+arch*Math.sin(t)
    return pt(sample(bodyShape,z)[1],y,z)
   })
   lip.unshift([lip[0][0],.169,axle-arch])
   lip.push([lip[lip.length-1][0],.169,axle+arch])
   loft(frame,vent,lip.map(([x,y,z])=>[[x,y,z],[x-s*.224,y-.017,z]]),s<0)
   facet(frame,vent,lip.map(([,y,z])=>[s*.652,y,z]))
   rail(frame,trim,lip,.013,57)
   rail(frame,paint,lip.slice(1,-1).map(([x,y,z])=>[x+.003*s,y+.027,z]),.014,37)
  }
  // The panoramic glass follows a single arch from bonnet to rear deck.
  const roof=z=>{
   const [,w,h,b]=sample(canopy,z),d=h-b
   return [pt(0,h,z),pt(.45*w,h-.015*d,z),pt(.695*w,h-.052*d,z),
    pt(.755*w,h-.094*d,z),pt(.804*w,h-.141*d,z),pt(.855*w,h-.217*d,z),
    pt(.957*w,b+.315*d,z),pt(w,b,z),pt(w,b-.04,z)]
  }
  loft(frame,glass,steps(64,-1.274,2.13,roof),s<0)
  const belt=steps(34,-1.063,1.802,z=>roof(z)[7])
  rail(frame,trim,belt,.029)
  rail(frame,chrome,belt.map(([x,y,z])=>[x+.022*s,y-.004,z]),.008)
  const pillars=steps(51,-1.262,2.12,z=>{
   const arc=roof(z),u=Math.max(0,Math.min(1,(z-1.19)/.62))
   const [x,y]=arc[5],tip=arc[7]
   return [...arc.slice(2,6).map(([a,b])=>[a+s*.007,b+.013,z]),
    [x*(1-u)+tip[0]*u+s*.014,y*(1-u)+tip[1]*u,z]]
  })
  loft(frame,paint,pillars,s<0)
  rail(frame,trim,pillars.map(r=>r[0]),.008,52)
  rail(frame,trim,pillars.map(r=>r[4]),.011,52)
  for(const z of [.17,1.152]){
   const main=roof(z)
   rail(frame,trim,main.slice(5,8).map(([x,y,a],i)=>[x+.004*s,y,a+.027*i]),.032)
  }
  // Panel gaps and inset handles follow the sculpted side skins.
  for(const z of [-1.02,.225,1.006]){
   const gap=section(z).slice(5)
   gap[0][1]=Math.min(gap[0][1],roof(z)[7][1])
   rail(frame,metal,[roof(z)[7],...gap],.0045,19)
  }
  for(const z of [.028,.842]){
   const [,w,,,b]=sample(bodyShape,z)
   box(frame,trim,w*s,b-.059,z,.013,.028,.169,-.056)
   box(frame,chrome,(w+.007)*s,b-.058,z,.012,.015,.146,-.056)
  }
  strut(frame,trim,pt(.849,.941,-.795),pt(1.036,1.028,-.72),.021,.032)
  pod(frame,trim,s*1.058,1.035,-.721,.101,.045,.116)
  pod(frame,paint,s*1.055,1.056,-.742,.103,.036,.094)
  pod(frame,chrome,s*1.062,1.035,-.638,.078,.026,.033)
  rail(frame,blue,[pt(1.081,1.032,-.81),pt(1.128,1.033,-.784),pt(1.15,1.034,-.731)],.005)
  const rocker=[pt(.991,.252,-1.087),pt(.983,.217,-.6),pt(.987,.232,.59),pt(1.016,.353,1.027)]
  loft(frame,trim,rocker.map(([x,y,z])=>[[x,y,z],[x+s*.02,.177,z],[x+s*.026,.131,z],[x-s*.221,.127,z]]),s<0)
  rail(frame,blue,rocker.map(([x,y,z])=>[x+.022*s,y-.018,z]),.008)
  rail(frame,chrome,steps(25,-2.422,-1.146,z=>section(z)[2]),.006)
  // Forward throwing, fork-shaped DRLs buried into smoked trapezoids.
  const nose=(x,y,d=0)=>[s*x,y,bow(x,-2.445)-d]
  loft(frame,vent,steps(26,0,.854,x=>{
   const q=x*x
   return [nose(x,.61+.035*q,.016),nose(x,.568+.035*q,.023),nose(x,.539-.052*q,.018)]
  }),s>0)
  const edge=[nose(.855,.613,.028),nose(.875,.62,.016),pt(.921,.662,-2.36),pt(.958,.71,-2.22),pt(.972,.747,-2.083)]
  loft(frame,vent,edge.map(([x,y,z],i)=>[[x,y+.017,z],[x,y-.089+i*.018,z]]),s>0)
  rail(frame,white,[...steps(18,0,.823,x=>nose(x,.589+.033*x*x,.029)),
   ...edge.map(([x,y,z])=>[x+.006*s,y,z-.006])],.012,53)
  rail(frame,blue,[nose(.474,.57,.033),nose(.596,.534,.033),nose(.758,.521,.034),nose(.826,.552,.03)],.009)
  for(let i=0;i<4;i++){
   const x=.643+i*.046
   strut(frame,white,nose(x,.563,.032),nose(x+.012,.589,.032),.009)
  }
  facet(frame,metal,[nose(0,.486,.016),nose(.089,.486,.016),nose(.072,.462,.016),nose(0,.424,.016)])
  strut(frame,blue,nose(0,.447,.022),nose(.051,.471,.022),.006)
  loft(frame,trim,steps(20,0,.598,x=>[nose(x,.349-.116*x*x,.022),nose(x,.207,.025)]),s>0)
  for(const y of [.235,.271])rail(frame,metal,steps(14,0,.553,x=>nose(x,y,.03)),.008)
  facet(frame,vent,[nose(.611,.216,.027),nose(.748,.451,.032),nose(.831,.47,.024),nose(.821,.226,.024)])
  rail(frame,blue,[nose(.701,.263,.036),nose(.785,.424,.036),nose(.826,.456,.036)],.009)
  loft(frame,trim,steps(30,0,.874,x=>[nose(x,.209,.034),nose(x,.159,.045),nose(x,.146,-.133)]),s>0)
  const splitter=steps(17,-2.445,-1.927,z=>{
   const x=sample(bodyShape,z)[1]
   return [pt(x+.006,.259-(z+2.443)*.117,z),pt(x+.014,.141,z),pt(x-.115,.14,z)]
  })
  splitter.unshift([nose(.874,.209,.034),nose(.874,.159,.045),nose(.874,.146,-.133)])
  loft(frame,trim,splitter,s<0)
  // A continuous smoked rear panel with a notched ribbon of red and segmented ends.
  const back=(x,y,d=0)=>[s*x,y,bow(x,2.42)+d]
  loft(frame,vent,steps(34,0,.898,x=>[
   back(x,.95+.022*x*x,.016),back(x,.936+.021*x*x,.026),back(x,.779+.057*x*x,.024),back(x,.757+.066*x*x,.014)
  ]),s<0)
  const lens=x=>back(x,.921+.042*x*x-.034*Math.exp(-x*x*60),.035)
  const corners=[lens(.896),back(.921,.956,.024),pt(.953,.964,2.31),pt(.988,.986,2.122),pt(.991,.996,2.008)]
  loft(frame,vent,corners.map(([x,y,z],i)=>[[x,y+.017,z],[x,y-.144+i*.03,z]]),s<0)
  rail(frame,tail,[...steps(22,0,.873,lens),...corners.map(([x,y,z])=>[x+.009*s,y,z+.002])],.018,61)
  rail(frame,red,steps(18,.358,.89,x=>back(x,.821+.068*x*x,.034)),.008)
  for(let i=0;i<8;i++){
   const x=.477+i*.049
   strut(frame,tail,back(x,.849+.06*x*x,.034),back(x+.021,.895+.05*x*x,.034),.011)
  }
  rail(frame,trim,steps(28,0,.869,x=>back(x,.993-.016*x*x,.004)),.013,30)
  // Split lower valance with illuminated ceramic air vanes.
  loft(frame,trim,steps(27,0,.909,x=>[
   back(x,.378+.194*x*x,.025),back(x,.27,.031),back(x,.139,.018),back(x,.131,-.145)
  ]),s<0)
  const diffuser=steps(15,2.42,1.866,z=>{
   const x=sample(bodyShape,z)[1],y=.535-(2.42-z)*.563
   return [pt(x+.008,y,z),pt(x+.01,.27,z),pt(x+.013,.144,z),pt(x-.133,.141,z)]
  })
  diffuser.unshift([back(.909,.538,.025),back(.909,.27,.031),back(.909,.139,.018),back(.909,.131,-.145)])
  loft(frame,trim,diffuser,s>0)
  rail(frame,metal,steps(9,2.401,2.074,z=>pt(sample(bodyShape,z)[1]+.015,.412-(2.42-z)*.561,z)),.009)
  rail(frame,blue,steps(24,0,.867,x=>back(x,.359+.19*x*x,.036)),.009)
  for(const x of [.205,.438,.635]){
   const z=bow(x,2.42)
   box(frame,vent,x*s,.217,z-.011,.027,.139,.174,-.18,0,.18*s)
   strut(frame,energy,back(x,.16,.062),back(x-.019,.296,.059),.008)
  }
  rail(frame,red,steps(6,.685,.848,x=>back(x,.404+.202*x*x,.028)),.013)
  rail(frame,blue,steps(12,.545,.843,x=>back(x,.238+.122*x*x,.046)),.009)
  rail(frame,energy,steps(18,0,.84,x=>back(x,.278+.116*x*x,.044)),.026)
 }
 box(frame,vent,0,.167,0,1.493,.096,4.411)
 box(frame,trim,0,.555,2.434,.524,.164,.028)
 badge(frame,0,.555,2.451,.492,.129,'P J   •   0 9','#112432','#f1feff')
 badge(frame,0,.828,2.456,.359,.072,'P U J I A N G','#070914','#b6faff')
 const emblem=badge(frame,.685,.682,2.356,.171,.075,'E – 9','transparent','#182435',.226)
 emblem.material.transparent=true
 box(frame,tail,0,1.025,2.188,.398,.021,.022)
 bake(frame)
 contact(body,false)
 const glow=bloom(frame,'#ff2740',0,.926,2.475,2.45,.358)
 const flare=bloom(frame,'#19dfff',0,.262,2.502,2.694,.451)
 const map=texture(192,256,c=>{
  c.scale(96,128)
  const g=c.createRadialGradient(1,1,0,1,1,1)
  g.addColorStop(0,'#c4ffff');g.addColorStop(.45,'#16eaffaa');g.addColorStop(1,'#087bff00')
  c.fillStyle=g;c.fillRect(0,0,2,2)
 })
 const aura=led('white',{map,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})
 const wash=mesh(body,new THREE.PlaneGeometry(3.6,5.7),aura,0,.051,1.09,-halfPi)
 const roll=turbines(body,m,kit)
 return ({dt=0,time=0,speed=0,steer=0,brake=false,boost=false})=>{
  roll(dt,speed,steer)
  tail.color.set(brake?'#ffac99':'#ff2c42')
  glow.opacity=brake?.76:.21
  energy.opacity=boost?1:0
  flare.opacity=boost?.82:.075
  aura.opacity=boost?.98:.11
  wash.scale.y=boost?1.28+.052*Math.sin(time*40):.89
 }
}
