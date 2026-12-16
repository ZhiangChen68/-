import * as T from 'three'

const sides=[-1,1],axles=[-1.473,1.417]
const tire=.377,arch=.417,nose=-2.383,tail=2.373
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)

// An outer rim, a recessed centre and ten individually swept graphite spokes.
function aeroWheels(body,m,{cyl,hoop,bake,loft,steps}){
 const joints=[]
 for(const side of sides){
  const rim=new T.Group()
  const disc=(mat,x,r,width)=>cyl(rim,mat,x*side,0,0,r,r,width,0,Math.PI/2,42)
  const ring=(mat,x,r,w)=>hoop(rim,mat,x*side,0,0,r,w,0,Math.PI/2,42)
  disc(m.rubber,0,tire,.191)
  for(const s of sides)ring(m.rubber,s*.093,.345,.032)
  disc(m.rubber,0,.342,.254)
  disc(m.vent,.126,.282,.009)
  ring(m.chrome,.13,.275,.005)
  ring(m.trim,.132,.261,.012)
  ring(m.metal,.131,.171,.023)
  for(let i=0;i<10;i++){
   const blade=steps(7,.056,.264,r=>{
    const a=i*Math.PI/5+.25*Math.max(0,1-r/.264)**1.5
    const pt=(d,x)=>[side*x,r*Math.cos(a+d),side*r*Math.sin(a+d)]
    return [pt(-.255,.138),pt(-.125,.155),pt(.095,.161),pt(.175,.14)]
   })
   loft(rim,m.metal,blade.map(([a,b])=>[a,b]),side<0)
   loft(rim,m.chrome,blade.map(([, ,a,b])=>[a,b]),side<0)
   loft(rim,m.trim,blade.map(([,a,b])=>[a,b]),side<0)
  }
  disc(m.trim,.146,.077,.022)
  ring(m.metal,.159,.055,.004)
  disc(m.chrome,.16,.023,.008)
  bake(rim)
  for(const z of axles){
   const joint=new T.Group(),wheel=z<0?rim:rim.clone()
   joint.position.set(side*(z<0?.81:.824),tire,z)
   body.add(joint);joint.add(wheel);joints.push({joint,wheel,front:z<0})
  }
 }
 return (dt,speed,steer)=>{
  for(const {joint,wheel,front} of joints){
   if(front)joint.rotation.y=-steer*.408
   wheel.rotation.x=(wheel.rotation.x-speed*dt/tire)%(2*Math.PI)
  }
 }
}

export function modelY(body,m,kit){
 const {paint,trim,glass,chrome,vent,metal,white,red}=m
 const {loft,steps,sample,box,mesh,pod,badge,bake,led,strut,bloom,contact,facet,texture}=kit
 const frame=new T.Group()
 body.add(frame)
 paint.color.set('#f1f6ff');paint.emissive.set('#1d222a')
 paint.metalness=.38;paint.roughness=.26
 glass.color.set('#101a26');glass.roughness=.09;glass.metalness=.5
 trim.color.set('#20232a');metal.color.set('#606671')
 const rail=(mat,pts,r,n=Math.max(10,pts.length))=>kit.rail(frame,mat,pts,r,n)
 const stop=led('#fc2335',{side:T.DoubleSide})
 const marker=led('#af1221',{side:T.DoubleSide})
 const light=led('#e9fcff',{side:T.DoubleSide})
 const boost=led('#6efbff',{side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 // Longitudinal sections: width, centreline height, shoulder, belt, window sill width.
 const profile=[
  [nose,.839,.725,.684,.619,.735],[-2.283,.918,.755,.754,.659,.784],
  [-2.078,.955,.798,.83,.721,.806],[-1.73,.967,.843,.883,.813,.84],
  [-1.475,.972,.89,.915,.858,.86],[-1.29,.967,.921,.931,.88,.868],
  [-1.141,.96,.975,.942,.89,.871],[-.885,.951,1.146,.957,.904,.872],
  [-.404,.948,1.485,.981,.92,.874],[-.14,.948,1.589,.99,.929,.881],
  [.238,.948,1.633,1.005,.942,.887],[.606,.952,1.631,1.022,.954,.893],
  [.963,.965,1.576,1.046,.973,.894],[1.28,.981,1.492,1.081,.999,.875],
  [1.602,.983,1.384,1.123,1.025,.843],[1.944,.969,1.241,1.14,1.037,.821],
  [2.135,.949,1.164,1.136,1.031,.81],[2.258,.937,1.152,1.124,1.014,.786],
  [tail,.884,1.14,1.096,.993,.743]
 ]
 const point=(x,y,z)=>{
  const k=smooth(1.91,2.39,Math.abs(z)),q=x*x
  const bow=.085*q+.18*q*q*q
  const rake=z>0?Math.max(0,y-.76)*.228:Math.max(0,y-.52)*.31
  return [x,y,z-Math.sign(z)*k*(bow+rake)]
 }
 for(const s of sides){
  const pt=(x,y,z)=>point(x*s,y,z)
  const bodyRow=z=>{
   const [,w,h,f,b,u]=sample(profile,z)
   const d=Math.min(...axles.map(a=>Math.abs(a-z)))
   const base=d<arch?tire+Math.sqrt(arch*arch-d*d):.177
   const apple=smooth(1.89,2.36,Math.abs(z))
   const waist=Math.min(smooth(arch,arch+.38,d),1-apple)
   const k=Math.max(.001,h-f),stretch=smooth(-1.31,-.89,z)*(1-smooth(1.66,2.246,z))
   const a=u*(.819-.061*stretch)
   const quarter=smooth(1.21,1.74,z)
   const cap=(x,y)=>pt(x,y,z)
   const peak=cap(a+.085,f+.771*k)
   const heel=cap(u,f)
   const pillar=peak.map((v,i)=>v+(heel[i]-v)*quarter)
   return [
    cap(0,h),cap(.385*u,h-.005),cap(a-.033,h-.016-.035*k),
    cap(a,h-.022-.044*k),cap(a+.038,h-.023-.073*k),cap(a+.069,f+.855*k),
    pillar,heel,cap(u+.026,f-.002),cap(u+.053,f-.012),
    cap(w-.015,f-.043),cap(w,b+.022),cap(w,b),
    cap(w-.016*waist,b*.73+base*.27),cap(w-.031*waist,b*.46+base*.54),
    cap(w-.028*waist,b*.25+base*.75),cap(w-.01*waist,b*.15+base*.85),cap(w,base)
   ]
  }
  // Separate adjoining surfaces rather than overlaying glass on a painted roof.
  const skin=(mat,lo,hi,i,j,count)=>loft(frame,mat,steps(count,lo,hi,z=>bodyRow(z).slice(i,j+1)),s<0)
  skin(paint,nose,-1.244,0,7,28)
  skin(glass,-1.244,2.108,0,3,65)
  skin(paint,2.108,tail,0,7,12)
  skin(paint,-1.244,2.108,3,6,58)
  skin(glass,-1.244,1.82,6,7,62)
  const stations=steps(80,nose,tail,z=>z)
  for(const z of axles){
   stations.push(...steps(38,0,Math.PI,a=>z-(arch-.00001)*Math.cos(a)))
   for(const t of sides)stations.push(z+t*(arch+.00001))
  }
  loft(frame,paint,stations.sort((a,b)=>a-b).map(z=>bodyRow(z).slice(7)),s<0)
  for(const z of [nose,tail]){
   const end=bodyRow(z).slice(0,12)
   loft(frame,paint,end.map(([x,y])=>steps(18,.177,y,v=>point(x,v,z))),s===(z>0?-1:1))
  }
  const trace=(index,z1,z2,dx=0,dy=0)=>steps(37,z1,z2,z=>{
   const [x,y,w]=bodyRow(z)[index];return [x+s*dx,y+dy,w]
  })
  rail(vent,trace(3,-1.236,2.101,0,.003),.008)
  rail(trim,trace(8,-1.139,1.738,.005,.003),.005)
  rail(vent,trace(6,-1.172,1.744,.003),.017)
  rail(vent,trace(7,-1.149,1.736,.002),.016)
  for(const z of [.145,1.143]){
   const a=bodyRow(z)[6],b=bodyRow(z+.123)[7]
   const pillar=steps(6,0,1,i=>a.map((v,k)=>v+(b[k]-v)*i+(k===0?.01*s:0)))
   loft(frame,vent,pillar.map(([x,y,w])=>[[x,y,w-.037],[x,y,w+.036]]),s<0)
   rail(metal,pillar.map(([x,y,w])=>[x+s*.002,y,w-.035]),.005)
  }
  for(const z of [-.228,1.413])rail(vent,bodyRow(z).slice(0,4).map(([x,y,w])=>[x,y+.006,w]),.01)
  rail(metal,trace(3,-2.26,-1.25,0,.003),.004)
  for(const z of [-1.02,.236,1.04]){
   const gap=bodyRow(z).slice(7).map(([x,y,a])=>[x+.001*s,y,a])
   rail(metal,gap,.0035,21)
  }
  for(const z of [.04,.875]){
   const [,w,,,b]=sample(profile,z)
   box(frame,vent,(w-.001)*s,b-.044,z,.012,.025,.155,-.045)
   box(frame,trim,(w+.004)*s,b-.047,z+.059,.01,.028,.042,-.045)
  }
  facet(frame,trim,[pt(.97,.892,-1.119),pt(.977,.876,-1.039),pt(.977,.823,-1.049)])
  strut(frame,trim,pt(.875,.974,-.758),pt(1.025,1.049,-.717),.04,.023)
  pod(frame,trim,s*1.018,1.055,-.718,.122,.059,.111)
  pod(frame,paint,s*1.017,1.079,-.744,.119,.045,.101)
  pod(frame,chrome,s*1.02,1.056,-.639,.094,.038,.032)
  // Overfenders are closed down the insides of the wheel wells.
  for(const z of axles){
   const hoop=(r,dx)=>steps(39,0,Math.PI,t=>{
    const a=z-r*Math.cos(t)
    return pt(sample(profile,a)[1]+dx,tire+r*Math.sin(t),a)
   })
   const lip=hoop(arch-.004,.018),upper=hoop(arch+.038,.004)
   for(const points of [lip,upper]){
    points.unshift([points[0][0],.18,points[0][2]])
    const [x,,a]=points[points.length-1];points.push([x,.18,a])
   }
   loft(frame,trim,lip.map((p,i)=>[upper[i],p,[p[0]-.063*s,p[1],p[2]]]),s<0)
   loft(frame,vent,lip.map(([x,y,a])=>[[x-.046*s,y,a],[s*.643,y-.018,a]]),s<0)
   facet(frame,vent,lip.map(([,y,a])=>[s*.642,y,a]))
  }
  const sill=(z,high,dx=0)=>{const w=sample(profile,z)[1]+dx
   return [pt(w,high,z),pt(w+.009,high-.023,z),pt(w+.006,.173,z),pt(w-.142,.171,z)]}
  loft(frame,trim,steps(24,-1.054,.999,z=>sill(z,.273+.026*z,.004)),s<0)
  // The thin daylight ribbon is set into a smoked, wraparound lens.
  const front=(x,y,d=.008)=>{const [a,b,z]=pt(x,y,nose);return [a,b,z-d]}
  const lamp=x=>front(x,.651+.025*x*x,.021)
  loft(frame,vent,steps(31,0,.828,x=>[front(x,.682+.012*x*x),front(x,.65),front(x,.619+.026*x*x)]),s>0)
  const tips=[lamp(.828),pt(.896,.687,-2.339),pt(.92,.724,-2.272),pt(.947,.756,-2.19)]
  loft(frame,vent,tips.map(([x,y,z],i)=>[[x+.007*s,y+.018,z],[x+.009*s,y-.036+i*.007,z]]),s<0)
  rail(vent,tips.map(([x,y,z])=>[x-.008*s,y,z+.006]),.024)
  rail(white,[...steps(19,0,.79,lamp),...tips],.011,39)
  rail(light,[lamp(.49),lamp(.61),lamp(.75),...tips.map(([x,y,z],i)=>[x+.015*s,y,z-.012+i*.003])],.014)
  const podLens=steps(16,.623,.814,x=>{
   const t=(x-.623)/.191,b=.42+.056*t
   return [front(x+.035*(1-t),.528+.034*t,.011),front(x,.501+.024*t,.017),front(x-.023*(1-t),b,.01)]
  })
  loft(frame,vent,podLens,s<0)
  rail(white,steps(11,.676,.799,x=>front(x,.504+.131*(x-.676),.025)),.012)
  rail(chrome,steps(11,.653,.782,x=>front(x,.459+.19*(x-.653),.024)),.005)
  rail(vent,[front(.805,.528,.012),front(.823,.476,.008),front(.786,.312,.01),front(.749,.262,.01)],.012)
  loft(frame,vent,steps(22,0,.647,x=>[front(x,.356-.17*x*x,.023),front(x,.218,.029)]),s<0)
  for(const y of [.254,.277])rail(metal,steps(15,0,.578,x=>front(x,y,.032)),.004)
  loft(frame,trim,steps(28,0,.842,x=>[front(x,.238+.036*x*x,.038),front(x,.174,.04),front(x,.164,-.14)]),s<0)
  const noseTrim=steps(15,nose,-1.887,z=>sill(z,.273,.008))
  noseTrim.unshift([front(.835,.263,.039),front(.837,.243,.04),front(.837,.166,.04),front(.837,.164,-.14)])
  loft(frame,trim,noseTrim,s<0)
  // An indirect rear lamp illuminates the strip under the smoked hatch fascia.
  const back=(x,y,d=.01)=>{const [a,b,z]=pt(x,y,tail);return [a,b,z+d]}
  const lower=x=>.894+.036*x*x
  loft(frame,vent,steps(36,0,.87,x=>[
   back(x,1.06-.011*x*x,.005),back(x,1.045-.009*x*x,.022),back(x,lower(x)+.032,.031),
   back(x,lower(x)+.015,.02),back(x,lower(x)-.038,.009)]),s<0)
  const strip=x=>back(x,lower(x),.024)
  rail(stop,steps(28,0,.865,strip),.019)
  rail(marker,steps(30,0,.865,x=>back(x,lower(x)-.022,.021)),.009)
  const wing=[strip(.864),back(.888,.927,.017),pt(.93,.945,2.311),pt(.952,.969,2.21),pt(.966,.996,2.076),pt(.976,1.012,1.969)]
  loft(frame,vent,wing.map(([x,y,z],i)=>[[x+.003*s,y+.11-i*.018,z],[x+.003*s,y-.029+i*.006,z]]),s<0)
  rail(stop,wing.map(([x,y,z])=>[x+.007*s,y,z+.009]),.016)
  rail(marker,wing.map(([x,y,z],i)=>[x+.007*s,y+.067-i*.01,z+.009]),.009)
  rail(vent,wing.map(([x,y,z],i)=>[x+.004*s,y+.084-i*.011,z-.001]),.021)
  rail(trim,trace(3,2.098,tail,.002,.002),.006)
  rail(trim,steps(15,0,.735,x=>back(x,1.124-.028*x*x,.011)),.008)
  rail(metal,[back(.714,.875),back(.709,.752),back(.666,.668),back(.61,.64),back(.425,.631),back(0,.63)],.0038)
  loft(frame,trim,steps(36,0,.886,x=>[
   back(x,.569-.108*x*x,.012),back(x,.547-.099*x*x,.028),back(x,.32,.036),
   back(x,.193,.019),back(x,.175,-.134)]),s<0)
  const rearTrim=steps(17,tail,1.834,z=>sill(z,.311+.174*smooth(1.846,2.373,z),.008))
  rearTrim.unshift([back(.875,.486,.014),back(.875,.463,.03),back(.875,.171,.02),back(.875,.166,-.13)])
  loft(frame,trim,rearTrim,s>0)
  loft(frame,trim,steps(21,0,.886,x=>[back(x,.2,.026),back(x,.172,.025),back(x,.163,-.11)]),s<0)
  rail(metal,steps(21,0,.766,x=>back(x,.268+.093*x*x,.043)),.012)
  rail(vent,steps(12,.676,.847,x=>back(x,.409+.031*x,.031)),.021)
  rail(red,steps(12,.683,.841,x=>back(x,.409+.031*x,.047)),.012)
  rail(boost,steps(18,0,.784,x=>back(x,.213+.088*x*x,.045)),.014)
 }
 box(frame,trim,0,.2,0,1.482,.092,4.342)
 box(frame,vent,0,.551,-2.39,.069,.035,.023)
 box(frame,vent,0,.411,2.414,.528,.173,.027)
 badge(frame,0,.411,2.429,.493,.129,'P J   •   M Y','#1c2330','#ecf4ff')
 // Slim, spaced aluminium hatch lettering, with a floating cross stroke on the A.
 const letters=[
  [[0,0,1,0],[.5,0,.5,1]],
  [[0,0,1,0],[0,.49,1,.49],[0,1,1,1]],
  [[1,0,0,0,0,.49,1,.49,1,1,0,1]],
  [[0,0,0,1,1,1]],
  [[0,0,1,0],[0,1,0,.46,1,.46,1,1]]
 ]
 const metalType=led('#e9eff8')
 for(const [i,strokes] of letters.entries())for(const path of strokes){
  const pointAt=n=>[(i-2)*.114+(path[n]-.5)*.062,1.012-.041*path[n+1],2.358+.01*path[n+1]]
  for(let j=0;j<path.length-2;j+=2){
   strut(frame,metalType,pointAt(j),pointAt(j+2),.0041)
  }
 }
 bake(frame)
 const high=led('#ff172e',{transparent:true,depthWrite:false})
 box(frame,high,0,1.459,1.427,.534,.015,.028,.34)
 const spread=bloom(frame,'#ff2031',0,.897,2.398,2.175,.36)
 const jet=bloom(frame,'#54eaff',0,.207,2.47,2.58,.38)
 const map=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#9affff');g.addColorStop(1,'#006aff00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const glow=led('white',{transparent:true,depthWrite:false,blending:T.AdditiveBlending,map})
 mesh(body,new T.PlaneGeometry(3.9,5.2),glow,0,.053,1.013,-Math.PI/2)
 const drive=aeroWheels(body,m,kit)
 contact(body,false)
 return ({dt=0,speed=0,steer=0,brake=false,boost:on=false,time=0})=>{
  drive(dt,speed,steer)
  stop.color.set(brake?'#ffc4ae':'#ff293b')
  marker.color.set(brake?'#ff1834':'#b6131d')
  high.opacity=brake?.98:0
  spread.opacity=brake?.82:.25
  boost.opacity=on?.95:0;jet.opacity=on?.7:0
  glow.opacity=on?.81+.08*Math.sin(time*37):0
 }
}
