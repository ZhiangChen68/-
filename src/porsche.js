import * as T from 'three'

const sides=[-1,1], axles=[-1.246,1.224], radius=.357, arch=.403
const {abs,sin,cos,PI,sqrt,max,min}=Math
const sat=t=>max(0,min(1,t))
const blend=(a,b,t)=>a+(b-a)*t

// Ten forged spokes turn around the stationary yellow ceramic brake caliper.
function forged(body,{rubber,trim,metal,chrome,vent},{cyl,hoop,facet,loft,steps,led,bake}){
 const hubs=[],ceramic=led('#ffcb19',{side:T.DoubleSide})
 for(const s of sides){
  const rim=new T.Group()
  const disk=(m,x,r,d,n=40)=>cyl(rim,m,s*x,0,0,r,r,d,0,PI/2,n)
  const ring=(m,x,r,d)=>hoop(rim,m,s*x,0,0,r,d,0,PI/2,36)
  disk(rubber,0,radius,.233)
  disk(rubber,0,.322,.293)
  for(const t of sides)ring(rubber,.113*t,.322,.035)
  disk(vent,.147,.282,.006)
  ring(metal,.152,.274,.01)
  ring(trim,.158,.255,.015)
  disk(metal,.151,.215,.006)
  disk(vent,.156,.092,.006)
  for(let j=0;j<10;j++){
   const a=j*PI/5
   const q=(r,t,x=.178)=>[s*x,r*cos(t+a),r*sin(t+a)]
   for(const b of [0,.22,.44]) {
    const [x,y,z]=q(.189,b,.156)
    cyl(rim,vent,x,y,z,.007,.007,.002,0,PI/2,7)
   }
   for(const side of sides){
    const p=side*.097
    facet(rim,trim,[q(.043,-.29,.17),q(.09,-.19,.18),q(.255,p-.043,.171),q(.254,p+.044,.171),q(.09,.19,.18),q(.043,.29,.17)])
    facet(rim,metal,[q(.092,.147,.18),q(.248,p+.021,.174),q(.253,p+.044,.174),q(.09,.19,.18)])
   }
  }
  disk(trim,.173,.062,.019,20)
  disk(chrome,.183,.037,.006,12)
  disk(vent,.19,.031,.011,12)
  disk(ceramic,.196,.015,.002,9)
  bake(rim)
  for(const z of axles){
   const pivot=new T.Group(),spin=z<0?rim:rim.clone()
   body.add(pivot);pivot.add(spin)
   pivot.position.set(s*(z<0?.807:.85),radius,z)
   loft(pivot,ceramic,steps(12,-.57,.57,t=>{
    const pt=r=>[s*.162,r*sin(t),(z<0?1:-1)*r*cos(t)]
    return [pt(.142+.058*t*t),pt(.223-.043*t*t)]
   }))
   hubs.push({pivot,spin,front:z<0})
  }
 }
 return (dt,speed,steer)=>{
  for (const {pivot,spin,front} of hubs){
   if(front)pivot.rotation.y=-steer*.44
   spin.rotation.x=(spin.rotation.x-dt*speed/radius)%(2*PI)
  }
 }
}

export function porsche(body,m,kit){
 const {paint,glass,trim,chrome,metal,vent,red,white}=m
 const {box,pod,cyl,strut,loft,facet,sample,steps,bake,badge,contact,bloom,led}=kit
 const frame=new T.Group()
 body.add(frame)
 const rail=(mat,pts,r,n=max(8,pts.length))=>kit.rail(frame,mat,pts,r,n)
 paint.color.set('#2799ed');paint.emissive.set('#001d38')
 paint.metalness=.35;paint.roughness=.224
 glass.color.set('#102035')
 const stop=led('#ff2733',{side:T.DoubleSide})
 const flame=led('#48e5ff',{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const gold=led('#f1ae3f',{side:T.DoubleSide})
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
 const bow=(x,z)=>z+(z<0?1:-.78)*max(0,abs(z)-1.793)**2*x*x
 for(const s of sides){
  const pt=(x,y,z)=>[x*s,y,bow(x,z)]
  const bodyRow=z=>{
   const [,w,h,f,b]=sample(hull,z)
   const d=min(...axles.map(a=>abs(z-a)))
   const bottom=d<arch?radius+sqrt(arch*arch-d*d):.146
   const flush=max(sat((arch+.132-d)/.132),sat((abs(z)-2.04)/.17))
   const line=max(bottom+.02,b)
   const rise=f-h
   return [pt(0,h,z),pt(.32*w,h-.004,z),pt(.458*w,h-.017,z),pt(.523*w,h-.011+.1*rise,z),
    pt(.629*w,h+.66*rise-.009,z),pt(.702*w,f-.012,z),pt(.78*w,f,z),pt(.85*w,f-.009,z),
    pt(.916*w,f-.017-.15*(f-line),z),pt(.968*w,blend(f,line,.56),z),pt(.993*w,blend(f,line,.78),z),
    pt(w,line,z),pt(.999*w,blend(line,bottom,.12),z),
    pt((.973+.026*flush)*w,blend(line,bottom,.45),z),
    pt((.963+.036*flush)*w,blend(line,bottom,.73),z),
    pt((.97+.029*flush)*w,blend(line,bottom,.91),z),pt((.979+.021*flush)*w,bottom,z)]
  }
  const stations=steps(20,-2.278,axles[0]-arch-.0002,z=>z)
  stations.push(...steps(37,axles[0]+arch+.0002,axles[1]-arch-.0002,z=>z))
  stations.push(...steps(19,axles[1]+arch+.0002,2.259,z=>z))
  for(const axle of axles)stations.push(...steps(36,0,PI,t=>axle-(arch-.00001)*cos(t)))
  const rows=stations.sort((a,b)=>a-b).map(bodyRow)
  loft(frame,paint,rows,s<0)
  for(const row of [rows[0],rows.at(-1)]){
   loft(frame,paint,row.slice(0,12).map(q=>[q,[q[0],.146,q[2]]]),s*(row[0][2])<0)
  }
  for(const axle of axles){
   const lip=steps(38,0,PI,t=>{
    const z=axle-arch*cos(t)
    return pt(sample(hull,z)[1],radius+arch*sin(t),z)
   })
   lip.push([lip.at(-1)[0],.143,axle+arch])
   lip.unshift([lip[0][0],.143,axle-arch])
   loft(frame,vent,lip.map(([x,y,z])=>[[x,y,z],[x-s*.29,y-.01,z]]),s<0)
   facet(frame,vent,lip.map(([,y,z])=>[s*.645,y,z]))
   rail(trim,lip,.009,52)
   rail(paint,lip.slice(1,-1).map(([x,y,z])=>[x+.004*s,y+.016,z]),.012,43)
  }
  // Connect the inclined oval lamps to the sampled double curvature of the wings.
  function top(x,z,h=0){
   const row=bodyRow(z)
   let i=0
   while(i<10&&abs(row[i+1][0])<x)i++
   const a=row[i],b=row[i+1],u=(x*s-a[0])/(b[0]-a[0])
   return pt(x,h+blend(a[1],b[1],u),z)
  }
  const light=(x,z,h)=>[s*(.718+.146*x+.014*z),.657+.138*z-.02*x+h,-2.005+.146*z+.036*x-h*.54]
  const eye=(r,h)=>steps(44,0,2*PI,t=>light(r*cos(t),r*sin(t),h))
  const base=steps(44,0,2*PI,t=>top(.715+.191*cos(t)+.011*sin(t),-2.036+.226*sin(t),-.003))
  loft(frame,paint,[base,eye(1.067,.003),eye(1.012,.012)])
  loft(frame,vent,[eye(1.03,.012),eye(.94,.019),eye(.62,.028),eye(.25,.029),eye(0,.029)])
  rail(metal,eye(.936,.021),.006,48)
  rail(white,eye(.85,.025),.006,52)
  rail(glass,eye(.53,.031),.013,38)
  rail(chrome,eye(.33,.033),.006,32)
  rail(glass,eye(.25,.037),.008,32)
  pod(frame,white,...light(0,0,.037),.025,.023,.022)
  for(const tx of sides)for(const tz of sides){
   const k=tz*.407
   strut(frame,white,light(.284*tx,k,.038),light(.525*tx,k+.002*tz,.038),.011)
  }
  rail(metal,steps(35,-2.246,-.854,z=>top(.385+.021*(z+2.25),z,.002)),.0048)
  loft(frame,vent,steps(9,-1.903,-1.738,z=>{
   const t=(z+1.903)/.165
   return [top(.088+t*.014,z,.005),top(.267+.072*t,z,.005)]
  }))
  for(let j=0;j<3;j++){
   const z=-1.875+j*.048
   rail(metal,steps(6,.094,.26+j*.025,x=>top(x,z,.006)),.005)
  }
  // Canted windshield, single arcing roof, quarter glass and wide C-pillars.
  const canopy=z=>{
   const [,w,h,b]=sample(roof,z),k=max(.01,h-b)
   const sweep=.162*sat(-z-.18)-.18*sat(z-.774)
   const up=(x,f)=>pt(w*x,h-k*f,z+sweep*x*x)
   return [up(0,0),up(.37,.014),up(.603,.048),up(.717,.083),up(.775,.122),up(.817,.178),
    up(.848,.253),up(.925,.59),up(.98,.858),up(1,1),pt(w,b-.08,z+sweep)]
  }
  loft(frame,glass,steps(59,-1.034,1.595,canopy),s<0)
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
  rail(trim,steps(45,-.902,1.224,z=>canopy(z)[9]),.016,45)
  rail(trim,canopy(.478).slice(6,10),.023,12)
  for(const z of [-.706,.483]){
   const x=sample(hull,z)[1]
   rail(trim,[[.841*s,.792,z],[x*s,.726,z+.005],...bodyRow(z+.005).slice(12)],.004,19)
  }
  const gap=sample(hull,.346)[1]
  box(frame,trim,gap*s,.707,.341,.013,.029,.159)
  box(frame,paint,(gap+.012)*s,.709,.346,.016,.018,.139)
  strut(frame,trim,[.88*s,.767,-.505],[1.017*s,.9,-.491],.015,.036)
  pod(frame,trim,s*1.04,.907,-.492,.103,.049,.114)
  pod(frame,paint,s*1.038,.927,-.514,.102,.043,.103)
  pod(frame,chrome,s*1.043,.914,-.418,.081,.032,.043)
  const sill=steps(28,-.833,.819,z=>{
   const x=sample(hull,z)[1]
   return [pt(x-.017,.224,z),pt(x+.015,.161,z),pt(x+.025,.12,z),pt(x-.29,.141,z)]
  })
  loft(frame,trim,sill,s<0)
  rail(paint,sill.map(row=>row[1]),.009)

  const nose=(x,y,h=0)=>[s*x,y,bow(x,-2.278)-h]
  // Twin outboard intakes, inboard radiator and a broad carbon splitter.
  loft(frame,vent,steps(20,0,.481,x=>[nose(x,.391-.103*x*x,.015),nose(x,.165,.026)]),s>0)
  for(let i=0;i<3;i++){
   const y=.226+i*.049
   rail(trim,steps(9,0,.472,x=>nose(x,y,.028)),.008)
  }
  const inlet=[nose(.448,.382,.026),nose(.751,.398,.026),nose(.846,.367,.024),
   nose(.854,.194,.021),nose(.536,.176,.03)]
  facet(frame,vent,inlet)
  rail(trim,inlet,.013,21)
  for(let j=0;j<3;j++)rail(trim,steps(10,.544,.831,x=>nose(x,.223+j*.049,.044)),.011)
  rail(white,steps(14,.563,.806,x=>nose(x,.396+.019*(x-.563),.028)),.013)
  rail(trim,[nose(.457,.391,.032),nose(.51,.243,.045),nose(.528,.185,.041)],.028)
  loft(frame,trim,steps(27,0,.868,x=>[nose(x,.194,.04),nose(x,.149,.075),nose(x,.122,.071),nose(x,.118,-.28)]),s>0)
  loft(frame,trim,steps(8,0,1,t=>[
   nose(.85+.021*t,.194+.023*t,.04-.081*t),nose(.871+.014*t,.149-.008*t,.075-.123*t),
   nose(.87+.014*t,.122-.008*t,.071-.122*t),nose(.847,.117,-.13)]),s>0)
  loft(frame,trim,steps(15,-2.277,-1.685,z=>{
   const x=sample(hull,z)[1]
   return [pt(x+.003,.217,z),pt(x+.03,.141,z),pt(x+.032,.114,z),pt(x-.16,.119,z)]
  }),s<0)
  // Rear glass to engine deck. The vertical vanes echo the raised centre brake light.
  const deck=(x,z,y)=>top(x,z,y)
  loft(frame,vent,steps(16,1.529,1.982,z=>steps(8,0,.554,x=>deck(x,z,.012))),s<0)
  for(let i=0;i<9;i++){
   const x=.049+i*.059
   loft(frame,trim,steps(11,1.529,1.974,z=>[deck(x-.011,z,.011),deck(x-.009,z,.032),
    deck(x+.009,z,.032),deck(x+.011,z,.011)]),s<0)
  }
  rail(stop,steps(11,1.582,1.926,z=>deck(.013,z,.026)),.0085)
  const tail=(x,y,h=0)=>[s*x,y,bow(x,2.259)+h]
  const ridge=x=>.796-.02*x*x
  loft(frame,vent,steps(34,0,.891,x=>[tail(x,ridge(x)+.021,.014),tail(x,ridge(x)-.011,.027),
   tail(x,.695-.015*x*x,.025),tail(x,.682-.012*x*x,.014)]),s<0)
  const strip=steps(32,0,.884,x=>tail(x,ridge(x),.033))
  strip.push(pt(.936,.78,2.197),pt(.97,.784,2.135),pt(.986,.792,2.077),pt(.995,.796,1.997))
  loft(frame,vent,strip.slice(31).map(([x,y,z],i)=>[[x,y+.018,z],[x+.004*s,y-.091+i*.015,z]]),s<0)
  rail(stop,strip,.014,56)
  rail(red,steps(12,.544,.862,x=>tail(x,.741-.023*x*x,.032)),.009)
  rail(stop,steps(11,.621,.858,x=>tail(x,.712-.015*x*x,.033)),.006)
  rail(white,steps(6,.483,.61,x=>tail(x,.711,.032)),.006)
  rail(trim,steps(22,0,.848,x=>tail(x,.839-.016*x*x,.006)),.009)
  // Rear extractor channels, black valance and floor strakes.
  loft(frame,trim,steps(35,0,.897,x=>{
   const h=.389+.24*sat((x-.552)/.336)
   return [tail(x,h,.019),tail(x,h-.044,.036),tail(x,.189,.038),tail(x,.145,.013),tail(x,.139,-.16)]
  }),s<0)
  loft(frame,vent,steps(17,.397,.867,x=>[tail(x,.336+.187*sat((x-.555)/.32),.039),tail(x,.201,.047)]),s<0)
  loft(frame,trim,[
   [tail(.897,.629,.019),tail(.897,.585,.036),tail(.897,.189,.038),tail(.897,.145,.013)],
   [[s*.923,.632,2.15],[s*.925,.568,2.154],[s*.923,.193,2.145],[s*.924,.141,2.131]],
   [pt(.928,.571,2.174),pt(.933,.55,2.174),pt(.933,.192,2.174),pt(.94,.141,2.174)]
  ],s<0)
  loft(frame,trim,steps(22,2.259,1.652,z=>{
   const x=sample(hull,z)[1]
   return [pt(x+.002,.624-.716*(2.259-z),z),pt(x+.008,.193,z),pt(x+.013,.139,z),pt(x-.217,.133,z)]
  }),s>0)
  for(const x of [.284,.426,.644,.787]){
   const z=bow(x,2.259)
   box(frame,vent,s*x,.222,z,.029,.166,.191,-.202,0,s*.133)
  }
  rail(red,steps(11,.551,.809,x=>tail(x,.382+.27*(x-.551),.034)),.009)
  cyl(frame,metal,.103*s,.265,2.328,.094,.094,.148,PI/2)
  cyl(frame,chrome,.103*s,.265,2.405,.091,.091,.021,PI/2)
  cyl(frame,vent,.103*s,.265,2.363,.082,.082,.125,PI/2)
  cyl(frame,flame,.103*s,.265,2.577,.017,.069,.31,PI/2)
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
 box(frame,vent,0,.17,0,1.50,.103,4.35)
 // Shield, script and recessed number plate.
 facet(frame,gold,[[-.042,.545,-2.159],[.042,.545,-2.159],[.034,.519,-2.231],[0,.498,-2.266],[-.034,.519,-2.231]])
 for(const s of sides) {
  strut(frame,vent,[.03*s,.544,-2.174],[.004*s,.544,-2.174],.005)
  strut(frame,trim,[.028*s,.535,-2.195],[.011*s,.535,-2.195],.005)
  strut(frame,red,[.024*s,.527,-2.216],[.01*s,.527,-2.216],.004)
 }
 strut(frame,vent,[0,.54,-2.188],[0,.511,-2.248],.008)
 box(frame,trim,0,.501,2.266,.507,.146,.038)
 badge(frame,0,.501,2.286,.461,.119,'PJ • 911','#142136','#edf3ff')
 const script=badge(frame,0,.634,2.269,.355,.082,'GT3','transparent','#080f18')
 script.material.transparent=true
 const name=badge(frame,0,.737,2.289,.662,.073,'P O R S C H E','transparent','#eef2ff')
 name.material.transparent=true
 bake(frame)
 contact(body,false)
 const glow=bloom(frame,'#ff162b',0,.787,2.323,2.732,.318)
 const drive=forged(body,m,kit)
 return ({speed=0,steer=0,brake=false,boost=false,dt=0})=>{
  drive(dt,speed,steer)
  stop.color.set(brake?'#ff9c89':'#ff2741')
  glow.opacity=brake?.76:.18
  flame.opacity=boost?.98:0
 }
}
