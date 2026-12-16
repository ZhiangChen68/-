import * as T from 'three'
import {roadWheels,cabinDetail,sinkCabin,glazing,shapeSport,grille} from './automotive.js'

// F8 Tributo. A single transverse surface runs from the nose to the ducktail.
// Its curved fenders, side ducts and canopy share section heights at their seams.
export function ferrari(body,m,kit){
 const {mesh,box,pod,cyl,hoop,strut,rail,loft,facet,sample,steps,bake,badge,contact,bloom,std,led}=kit
 const {paint,glass,trim,chrome,vent,metal,white,red}=m
 const shell=new T.Group()
 body.add(shell)
 const pi=Math.PI,half=pi/2,front=-1.348,rear=1.302
 paint.color.set('#ffc106');paint.emissive.set('#321500')
 paint.metalness=.36;paint.roughness=.208
 const windows=glazing(),smoke=glazing();smoke.opacity=.78
 const carbon=std('#191921',.44,.32,{side:T.DoubleSide})
 const lamp=led('#ff2c21'),lens=std('#8d0909',.37,.25,{emissive:0x380002})
 const flare=led('#64dfff',{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 // z, half width, spine, fender, shoulder
 const hull=[
  [-2.32,.79,.475,.483,.352],[-2.226,.91,.525,.56,.427],[-2.045,.966,.564,.656,.49],
  [-1.78,.985,.598,.744,.548],[-1.39,.99,.658,.80,.573],[-1.026,.981,.714,.773,.568],
  [-.655,.955,.735,.747,.552],[-.26,.944,.751,.741,.514],[.2,.942,.75,.738,.506],
  [.55,.957,.76,.762,.548],[.89,1.005,.777,.828,.638],[1.289,1.022,.79,.89,.705],
  [1.667,1.013,.802,.892,.725],[1.911,1.003,.821,.87,.703],[2.153,.978,.856,.848,.67],
  [2.297,.908,.86,.83,.623]
 ]
 const roof=[
  [-1.135,.68,.689,.679],[-.995,.752,.762,.692],[-.693,.782,.927,.713],
  [-.27,.787,1.139,.747],[-.081,.775,1.195,.747],[.254,.756,1.208,.748],
  [.506,.755,1.184,.758],[.815,.747,1.103,.763],[1.202,.736,.986,.77],
  [1.69,.644,.872,.79],[2.04,.55,.817,.801]
 ]
 const shape=z=>sample(hull,z)
 const wheelWell=z=>{
  const d=Math.min(Math.abs(z-front),Math.abs(z-rear))
  return d<.395?.349+Math.sqrt(.395**2-d**2):.15
 }
 const glows=[]
 for(const s of [-1,1]){
  const P=(x,y,z)=>[x*s,y,z]
  const section=z=>{
   const [,w,h,f,b]=shape(z),a=wheelWell(z),edge=Math.max(a+.012,b)
   const dent=.041*Math.exp(-((z-.32)**2)/.47)
   return [P(0,h,z),P(w*.27,h+.002,z),P(w*.48,h+.006,z),
    P(w*.596,h+.012,z),P(w*.74,h*.28+f*.72,z),P(w*.835,f,z),
    P(w*.896,f-.004,z),P(w*.94,Math.max(edge+.014,f-.034),z),
    P(w*.982,Math.max(edge+.01,f-.077),z),P(w,edge,z),
    P(w*.996-dent*.27,edge*.72+a*.28,z),P(w*.963-dent,edge*.26+a*.74,z),
    P(w*.964,a+.05,z),P(w*.996,a,z),P(w*.78,a,z)]
  }
  const stations=steps(146,-2.32,2.297,z=>z)
  for(const axle of [front,rear]){
   stations.push(...steps(40,0,pi,t=>axle-.39499*Math.cos(t)),axle-.39501,axle+.39501)
  }
  const rows=stations.sort((a,b)=>a-b).map(section)
  sinkCabin(rows,-.825,.596,.688)
  loft(shell,paint,rows,s<0)
  for(const axle of [front,rear]){
   const arc=steps(40,0,pi,a=>{
    const z=axle-.396*Math.cos(a),y=.35+.396*Math.sin(a),x=shape(z)[1]
    return [P(x+.006,y,z),P(x-.016,y-.01,z),P(x-.24,y-.022,z)]
   })
   loft(shell,vent,arc,s>0)
   rail(shell,paint,arc.map(a=>a[0]),.014,45)
  }
  for(const i of [0,rows.length-1]){
   const z=i?2.297:-2.32
   facet(shell,paint,[P(0,.157,z),...rows[i].slice(0,14)])
  }
  // Scalloped sill, recessed triangular intake and the rising side blade.
  const flank=(z,y,off=.006)=>P(shape(z)[1]+off,y,z)
  const duct=steps(25,.105,.923,(z,i)=>{
   const u=i/25,t=u*u*(3-2*u),top=.54+.227*t+.045*Math.sin(pi*u)
   const floor=.536+.081*u-.238*Math.sin(pi*u)
   return [flank(z,top),flank(z,floor),flank(z,floor-.024,-.087)]
  })
  loft(shell,vent,duct,s<0)
  rail(shell,paint,duct.map(r=>r[0]),.019,32)
  rail(shell,paint,duct.map(r=>r[1]),.021,32)
  grille(shell,trim,(a,v)=>{
   const z=.335+a*.468,u=(z-.105)/.818
   return flank(z,.549+.08*u-.195*Math.sin(pi*u)+.197*v,.013)
  },22,9)
  rail(shell,carbon,[flank(.293,.51,.018),flank(.556,.547,.02),flank(.833,.637,.02),flank(.921,.682,.022)],.013)
  rail(shell,paint,duct.map(r=>[r[0][0]-.015*s,r[0][1]+.013,r[0][2]]),.017,29)
  rail(shell,trim,[flank(.104,.555,.014),flank(.272,.429,.011),flank(.401,.296,.006),flank(.532,.282,.014)],.004)
  rail(shell,carbon,[flank(-.879,.163),flank(-.42,.153),flank(.206,.166),flank(.629,.223),flank(.845,.368)],.012)
  rail(shell,paint,[flank(-.9,.194,-.018),flank(-.34,.179),flank(.48,.247),flank(.76,.406),flank(.916,.576)],.023)
  facet(shell,carbon,[P(.78,.158,-.967),P(.996,.15,-.934),P(.984,.164,.31),P(1.01,.18,.91),P(.72,.152,.92)],.052)
  rail(shell,trim,[flank(-.684,.706,-.05),flank(-.802,.588,-.003),flank(-.768,.445,-.011),flank(-.704,.276,-.029),flank(-.635,.184,-.011)],.005)
  rail(shell,chrome,[flank(.162,.678,-.003),flank(.282,.681,-.003)],.016)
  // Glasshouse and the two flying buttresses flanking the engine cover.
  const cabin=z=>{
   const [,w,h,b]=sample(roof,z),d=h-b
   return [P(0,h,z),P(.42*w,h-.017*d,z),P(.66*w,h-.048*d,z),
    P(.767*w,h-.109*d,z),P(.81*w,h-.178*d,z),P(.937*w,b+.357*d,z),
    P(w,b,z),P(w-.02,b-.045,z)]
  }
  loft(shell,windows,steps(51,-1.135,.555,cabin),s<0)
  loft(shell,smoke,steps(45,.555,2.04,cabin),s<0)
  rail(shell,trim,cabin(-.985).slice(0,7),.008)
  rail(shell,trim,cabin(-.165).slice(0,6),.005)
  rail(shell,trim,cabin(.524).slice(0,5),.007)
  const ridge=steps(50,-1.128,1.998,z=>{
   const [x,y]=cabin(z)[3];return [x,y+.008,z]
  })
  rail(shell,paint,ridge,.033,56)
  rail(shell,vent,steps(28,-.932,.767,z=>cabin(z)[6]),.014)
  loft(shell,paint,steps(16,-.168,.501,z=>cabin(z).slice(0,4).map(([x,y])=>[x,y+.008,z])),s<0)
  loft(shell,paint,steps(40,.415,1.99,z=>{
   const a=cabin(z),u=(z-.415)/1.575
   const outerZ=z+.336*(1-u)
   const edge=a.slice(2,5).map(([x,y])=>[x,y+.012,z])
   return [...edge,P(.696+.101*u,a[4][1]-.006,outerZ),P(.802,shape(outerZ)[3]-.015,outerZ)]
  }),s<0)
  rail(shell,vent,[cabin(.428)[3],cabin(.568)[4],cabin(.75)[6]],.022)
  strut(shell,carbon,P(.83,.738,-.643),P(1.017,.859,-.657),.022,.046)
  pod(shell,paint,s*1.045,.857,-.676,.122,.054,.085)
  pod(shell,carbon,s*1.045,.841,-.644,.116,.042,.084)
  pod(shell,chrome,s*1.045,.849,-.583,.095,.033,.019)
  // Recessed headlight buckets with white eyebrow and thin air slots.
  const head=steps(21,-2.265,-1.821,z=>{
   const u=(z+2.265)/.444,[,w,h,f]=shape(z)
   return [P(w*(.606+.285*u),h+(f-h)*(.63+.42*u)+.022,z),
    P(w*(.879+.024*u),f+.019,z),P(w*(.947-.038*u),f-.02,z)]
  })
  loft(shell,vent,head,s<0)
  rail(shell,vent,head.map(row=>row[1]),.024)
  rail(shell,white,head.slice(0,15).map(row=>row[1]),.009)
  for(let i=0;i<4;i++){
   const [a,b]=head[1+i*2]
   strut(shell,metal,[a[0],a[1]+.001,a[2]],[b[0],b[1]+.009,b[2]],.008)
  }
  const [ex,ey,ez]=head[5][0]
  pod(shell,chrome,ex+.044*s,ey+.026,ez,.048,.016,.056)
  pod(shell,glass,ex+.044*s,ey+.03,ez,.041,.015,.051)
  pod(shell,white,ex+.044*s,ey+.032,ez-.036,.024,.008,.019)
  loft(shell,windows,head.map(row=>row.map(([x,y,z])=>[x+s*.002,y+.017,z-.013])),s<0)
  rail(shell,white,[P(.588,.543,-2.274),P(.729,.553,-2.276),P(.798,.564,-2.256)],.014)
  rail(shell,carbon,steps(23,-2.28,-1.024,z=>P(.36+.188*(z+2.28),shape(z)[2]+.006,z)),.004)
  for(let j=0;j<3;j++){
   const z=-1.784+j*.075
   strut(shell,vent,P(.789,shape(z)[3],z),P(.897,shape(z)[3]-.003,z-.024),.012)
  }
  // Swept radiator ducts, split central channel and raised side fences.
  const rad=(u,v)=>{
   const x=.143+u*.642-v*(.037+.057*u)
   return P(x,.17+.024*u+v*(.258-.089*(u-.62)**2),-2.343-.018*Math.sin(pi*u))
  }
  loft(shell,vent,steps(47,0,1,u=>steps(7,0,1,v=>rad(u,v))),s<0)
  grille(shell,trim,(u,v)=>{const q=rad(u,v);q[2]-=.006;return q},29,11)
  rail(shell,paint,steps(28,0,1,u=>rad(u,1)),.016)
  rail(shell,carbon,steps(28,0,1,u=>rad(u,0)),.017)
  const vanes=steps(19,0,1,t=>{
   const z=-2.37+.029*t,y=.175+.289*t
   return [P(.492+.138*t,y,z),P(.514+.152*t,y,z-.019),P(.535+.161*t,y,z)]
  })
  loft(shell,paint,vanes,s>0)
  rail(shell,carbon,vanes.map(a=>a[0]),.012)
  rail(shell,paint,[P(.72,.456,-2.343),P(.796,.413,-2.326),P(.862,.37,-2.294),P(.925,.37,-2.171),P(.966,.351,-2.013)],.024)
  rail(shell,carbon,[P(.764,.428,-2.34),P(.787,.319,-2.356),P(.815,.202,-2.355)],.019)
  facet(shell,carbon,[P(0,.168,-2.377),P(.21,.192,-2.373),P(.086,.396,-2.372),P(0,.42,-2.365)])
  rail(shell,chrome,[P(0,.45,-2.363),P(.133,.389,-2.371),P(.226,.187,-2.385)],.006)
  facet(shell,carbon,[P(0,.154,-2.387),P(.89,.155,-2.366),P(.99,.159,-2.086),P(.35,.15,-2.22)],.052)
  // Wraparound lip, paired concentric tail lamps and tall diffuser.
  const lip=steps(34,0,.985,x=>{
   const u=x/.985,y=.881-.023*u+.026*Math.sin(u*pi),z=2.354-.27*u**8
   return [P(x,y-.051,z-.225),P(x,y,z-.069),P(x,y+.005,z),P(x,y-.041,z+.004),P(x,y-.077,z-.063)]
  })
  loft(shell,paint,lip,s>0)
  const center=steps(24,0,.89,x=>{
   const u=x/.89
   return [P(x,.756+.05*u,2.303),P(x,.659-.066*u,2.312),P(x,.641-.06*u,2.303)]
  })
  loft(shell,vent,center,s<0)
  grille(shell,trim,(u,v)=>P(.181+.246*u,.649+.082*v,2.322),12,4)
  for(const x of [.547,.797]){
   const y=.687+(x-.547)*.013
   cyl(shell,vent,s*x,y,2.311,.132,.132,.055,half)
   hoop(shell,chrome,s*x,y,2.339,.115,.005)
   cyl(shell,lens,s*x,y,2.337,.108,.108,.024,half)
   hoop(shell,lamp,s*x,y,2.351,.086,.017)
   hoop(shell,red,s*x,y,2.348,.104,.0055)
   cyl(shell,vent,s*x,y,2.349,.061,.061,.017,half)
   hoop(shell,metal,s*x,y,2.36,.039,.008)
   cyl(shell,chrome,s*x,y,2.36,.025,.025,.009,half)
   glows.push(bloom(shell,'#ff2631',s*x,y,2.377,.51,.445))
  }
  facet(shell,vent,[P(0,.457,2.302),P(.47,.457,2.302),P(.869,.509,2.302),P(.932,.29,2.302),P(.864,.151,2.302),P(0,.151,2.302)])
  rail(shell,carbon,[P(.041,.461,2.312),P(.423,.469,2.312),P(.823,.538,2.312),P(.909,.617,2.3),P(.96,.669,2.18)],.022)
  rail(shell,red,[P(.722,.474,2.329),P(.851,.498,2.331)],.01)
  grille(shell,trim,(u,v)=>P(.274+.572*u,.264+.147*v+.027*u,2.316),23,6)
  cyl(shell,chrome,s*.642,.335,2.322,.104,.104,.069,half)
  hoop(shell,metal,s*.642,.335,2.358,.097,.01)
  hoop(shell,metal,s*.642,.335,2.373,.074,.004)
  cyl(shell,vent,s*.642,.335,2.355,.085,.085,.022,half)
  cyl(shell,flare,s*.642,.335,2.504,.014,.083,.305,half)
  for(const x of [.165,.307,.435,.826])box(shell,carbon,s*x,.171,2.211,.028,.159,.368,-.223,0,s*x*.134)
  rail(shell,carbon,[P(0,.124,2.387),P(.471,.127,2.354),P(.821,.147,2.34),P(.973,.178,2.16)],.034)
 }
 box(shell,vent,0,.167,0,1.435,.15,4.475)
 // Hood S-duct and louvered deck glazing.
 loft(shell,vent,steps(16,-.355,.355,x=>{
  const t=(x/.355)**2,z=-2.117+.059*t
  return [[x,shape(z)[2]+.018,z],[x*.84,shape(z+.224)[2]+.02,z+.224]]
 }))
 // Centre intake lip, front parking plate and a cross brace under the vented deck.
 rail(shell,carbon,steps(34,-.341,.341,x=>[x,.588+.031*(x/.341)**2,-2.094+.061*(x/.341)**2]),.014)
 box(shell,trim,0,.298,-2.379,.457,.146,.019)
 badge(shell,0,.298,-2.391,.429,.124,'P J  •  F 8','#101f34','#ebf4ff',pi).name='frontLicense'
 for(const s of [-1,1]){
  strut(shell,chrome,[s*.38,.813,.704],[-s*.315,.86,1.535],.023)
  box(shell,red,s*.19,.812,1.164,.277,.083,.529)
  for(let k=0;k<7;k++)box(shell,carbon,s*.192,.857,1.012+.05*k,.188,.018,.019)
 }
 box(shell,paint,0,.485,-2.326,.049,.067,.018,.06)
 box(shell,vent,0,.489,-2.337,.028,.049,.005)
 for(let j=0;j<3;j++){
  const z=1.033+.195*j,y=sample(roof,z)[2]
  box(shell,vent,0,y+.007,z,.879-j*.047,.023,.078,.273)
  box(shell,metal,0,y+.022,z+.015,.856-j*.047,.008,.012,.273)
 }
 box(shell,lamp,0,.82,2.358,.558,.014,.014)
 badge(shell,0,.359,2.339,.431,.118,'PJ   •   F8','#181d2c','#f9fcff')
 badge(shell,0,.717,2.32,.274,.067,'Ferrari','#070913','#ede3dd')
 badge(shell,0,.529,2.304,.19,.046,'F8  TRIBUTO','#ffcb08','#342a1a')
 bake(shell)
 shapeSport(shell,'ferrari')
 cabinDetail(body,m,kit,'ferrari')
 const drive=roadWheels(body,m,kit,[[front,.8385,.33975,.245,20,'245 / 35 ZR20'],[rear,.823,.3455,.305,20,'305 / 30 ZR20']],'f8')
 contact(body,false)
 return ({speed,steer,brake,boost,dt})=>{
  drive(dt,speed,steer)
  lamp.color.set(brake?'#ff9687':'#ff1c20')
  glows.forEach(h=>h.opacity=brake?.94:.31)
  flare.opacity=boost?.98:0
 }
}
