import {trafficMesh,range,sides,abs,PI,cos,sin,lerp,smoothstep} from './traffic-mesh.js'
import {runningGear,simpleWheels} from './fleet-wheels.js'

const white=0xffffff,cream=0xf1f4ec,silver=0xc6cdd0,steel=0x75828c,smoke=0x183649
const black=0x101a23,rubber=0x17181b,ink=0x2c3741,navy=0x164563,amber=0xffaa24,red=0xb12113
const busWidth=1.206,truckWidth=1.136
const dims=bus=>bus?[4.65,busWidth,2.953]:[3.35,truckWidth,2.58]

// The upper windscreen sweeps back towards the roof. The end panels,
// lights and the shoulder of the cab share the same rounded corners.
export function commercialFace(bus,end){
 const [length,w]=dims(bus)
 return (x,y,d=0)=>{
  const f=abs(x)/w
  const back=end<0?smoothstep(y,.91,2.853)*(bus?.212:.165)*(1-f**2):0
  return [x,y,end*(length-.265*f**6-.045*f*f-back+d)]
 }
}
function cabBody(paint,trim,pane,bus,near){
 const [length,w,top]=dims(bus)
 const gear=runningGear[bus?0:1],axles=bus?gear.axles:[gear.axles[0]]
 const first=-length+.31,last=bus?length-.31:-1.149
 const floor=bus?.273:.336,belt=bus?1.282:1.324,ceiling=bus?2.666:2.371
 const crown=(x,z)=>[x,top+.083*(1-(x/w)**6),z]
 const n=near?28:12
 const stations=range(near?(bus?24:10):7,first,last,z=>z)
 const a=gear.r+.056
 for(const z of axles)stations.push(z-a-.009,...range(near?18:7,0,PI,t=>z-a*cos(t)),z+a+.009)
 stations.sort((u,v)=>u-v)
 for(const s of sides){
  const p=(y,z,d=0)=>[s*(w+d),y,z]
  const side=stations.map(z=>{
   const delta=Math.min(...axles.map(center=>abs(z-center)))
   const low=delta<a+1e-5?gear.r+Math.sqrt(Math.max(0,a*a-delta*delta)):floor
   return [p(low,z,-.025),p(low+.027,z),p(1.063,z,.002),p(belt-.061,z,.003),p(belt,z)]
  })
  paint.patch(white,side,s>0)
  // Fill the return at each end with the exact lower moulding profile.
  for(const end of bus?sides:[-1]){
   const f=commercialFace(bus,end),x=s*w
   const refs=[f(x,floor,-.015),f(x,floor+.059,.019),f(x,.497,.012),f(x,.68,.001)]
   const edge=side[end<0?0:side.length-1]
   paint.patch(white,[refs,[edge[0],edge[1],p(.497,edge[0][2]),p(.68,edge[0][2])]])
  }
  trim.patch(black,side.map(r=>[r[0],p(r[0][1]-.009,r[0][2],-.09)]))
  const panel=(c,lo,hi,c1=first,c2=last,d=.004,g=trim)=>{
   g.patch(c,[c1,c2].map(z=>[p(lo,z,d),p(hi,z,d)]))
  }
  for(const z of axles){
   const rim=range(near?20:9,0,PI,t=>{
    const line=(r,d)=>p(gear.r+r*sin(t),z-r*cos(t),d)
    return [line(a+.081,-.008),line(a+.041,.029),line(a+.007,.027),line(a-.004,-.244)]
   })
   trim.patch(bus?ink:rubber,rim)
   trim.patch(black,rim.map(r=>[r[3],p(.402,r[3][2],-.33)]))
   if(near)trim.box(rubber,s*(w-.201),.349,z+a+.021,.348,.481,.037)
  }
  panel(black,belt,belt+.068)
  panel(black,ceiling-.059,ceiling+.021)
  panel(near?white:smoke,belt+.048,ceiling-.053,first,last,0,pane)
  if(bus)panel(cream,ceiling,top,first,last,0)
  else panel(white,ceiling,top,first,last,0,paint)
  const post=(z,wide)=>panel(black,belt-.008,ceiling+.006,z-wide,z+wide,.012)
  post(first+.048,.05);post(last-.051,.053)
  if(bus){
   for(const z of [-3.131,-2.029,-.933,.171,1.611,2.77,3.9])post(z,.049)
   panel(cream,1.136,1.276)
   panel(navy,1.018,1.114)
   // Two double doors, both on the kerb side, with thresholds, rails
   // and individual upper and lower panes inside the rubber frames.
   if(s>0)for(const center of [-3.728,.889]){
    panel(black,.306,2.679,center-.591,center+.591,.023)
    for(const j of sides){
     const z=center+j*.283
     panel(smoke,.594,1.317,z-.232,z+.232,.027)
     panel(0x244357,1.391,2.556,z-.232,z+.232,.027)
     if(near){
      panel(steel,.356,.431,z-.262,z+.262,.027)
      panel(silver,.465,2.549,z-.013-j*.22,z+.013-j*.22,.032)
      trim.box(amber,w+.037,1.18,z-.061*j,.019,.444,.029)
      trim.box(cream,w+.038,1.602,z,.011,.065,.384)
     }
    }
    trim.box(steel,w+.03,.323,center,.054,.041,1.167)
   }
   if(near){
    for(const z of [-1.653,-.746,1.866,3.471]){
     if(s>0&&z>0&&z<1.7)continue
     panel(ink,.395,1.02,z-.008,z+.008,.009)
     panel(ink,.933,.966,z+.121,z+.236,.012)
    }
    panel(0x123145,.435,.986,3.378,4.28,.006)
    for(let i=0;i<12;i++)panel(steel,.457+i*.043,.473+i*.043,3.396,4.269,.014)
    for(const z of [-3.104,-1.79,-.022,1.813,3.169]){
     trim.oval(ink,s*(w+.016),.681,z,.018,.048,.083,8,4,.54)
     trim.oval(amber,s*(w+.025),.681,z,.018,.031,.061,8,4,.58)
    }
    panel(black,2.229,2.259)
    for(const z of [-2.57,-1.51,-.363,2.167,3.35])panel(black,2.223,2.633,z-.014,z+.014)
   }
  }else{
   post(-2.014,.037);post(-1.439,.094)
   panel(white,1.296,2.473,-1.361,last,.015,paint)
   if(near){
    panel(ink,.418,2.366,-1.412,-1.4,.024)
    panel(ink,.538,1.308,-2.864,-2.851,.018)
    panel(ink,1.143,1.224,-1.659,-1.426,.012)
    panel(silver,1.169,1.193,-1.637,-1.457,.016)
    panel(steel,.374,.608,-3.011,-2.646,.009)
    for(const y of [.334,.542])trim.box(ink,s*1.063,y,-2.843,.356,.065,.417)
   }
  }
  // Double mirror heads with arms attached at the edge of the windscreen.
  const loc=first+(bus?.158:.19)
  trim.rod(black,p(2.433,loc,-.026),p(2.361,loc-.301,.223),.033)
  trim.rod(black,p(2.363,loc-.303,.224),p(1.959,loc-.311,.224),.033)
  trim.oval(black,s*(w+.224),2.036,loc-.312,.116,.256,.079,10,6,.542)
  if(near){
   trim.oval(steel,s*(w+.224),2.087,loc-.246,.098,.175,.021,9,4,.511)
   trim.oval(steel,s*(w+.224),1.859,loc-.244,.092,.054,.021,9,4,.511)
  }
 }
 // Shallow roof crown with the same transverse sections as the end caps.
 const roof=bus?trim:paint
 roof.patch(bus?cream:white,[first,last].map(z=>range(n,-w,w,x=>crown(x,z))))
 for(const end of bus?sides:[-1]){
  const p=commercialFace(bus,end),front=end<0
  const strip=(m,c,ys,lo=-w,hi=w,d=0,steps=n)=>{
   m.patch(c,range(steps,lo,hi,x=>ys.map(y=>Array.isArray(y)?p(x,y[0],y[1]):p(x,y,d))),end<0)
  }
  const foot=front?(bus?1.053:1.23):1.356,head=front?(bus?2.504:2.329):2.516
  strip(paint,white,[[floor,-.015],[floor+.059,.019],[.497,.012],[.68,.001],[foot,0]])
  strip(trim,black,[foot,foot+.079])
  strip(pane,near?white:smoke,[foot+.071,(foot+head)/2,head-.047])
  strip(trim,black,[head-.057,head+.062])
  strip(bus?trim:paint,bus?cream:white,[head+.053,top])
  for(const s of sides){
   const x=s*(w-.149)
   strip(trim,black,[foot+.001,(foot+head)*.5,head],x,s*w,.015,4)
   if(near){
    const high=front?.916:1.096
    strip(trim,black,[high-.296,high-.173,high],.738*s,1.132*s,.02,11)
    strip(trim,silver,[high-.079,high-.058],.753*s,1.109*s,.032,9)
   }
  }
  roof.patch(bus?cream:white,range(n,-w,w,x=>{
   const [u,h,z]=crown(x,end<0?first:last)
   const edge=p(x,top)
   return [edge,[x,lerp(top,h,.74),lerp(edge[2],z,.22)],[u,h,z]]
  }))
  if(front){
   strip(trim,black,[.407,.529],-.746,.746,.019)
   strip(trim,ink,[.686,foot-.076],-.671,.671,.018)
   if(near){
    const m=bus?4:7
    for(let i=0;i<m;i++)strip(trim,i===0?silver:steel,[foot-.107-.063*i,foot-.13-.063*i],-.644,.644,.026,10)
    for(const s of sides){
     const blade=range(11,.079,.956,x=>p(x*s,foot+.14+.175*x,.037))
     trim.stripe(black,blade,0,.017,0)
     trim.rod(black,p(s*.214,foot+.018,.026),blade[6],.015,6)
    }
    trim.oval(silver,...p(0,foot-.148,.039),.107,.057,.021,12,5)
    trim.oval(ink,...p(0,foot-.148,.054),.077,.035,.017,12,4)
   }
  }else{
   strip(trim,ink,[.718,1.229],-.748,.748,.013)
   if(near)for(let i=0;i<8;i++)strip(trim,steel,[.752+i*.06,.766+i*.06],-.71,.71,.026,10)
   strip(trim,navy,[.377,.423],-w,w,.024)
  }
  strip(trim,ink,[.462,.658],-.263,.263,.033,5)
  if(bus)strip(trim,black,[2.516,2.862],-1.013,1.013,.017)
  if(near)for(const s of sides){
   trim.oval(amber,...p(s*1.043,top-.138,.011),.062,.031,.038,7,4)
   const h=front?.741:.933
   strip(trim,silver,[h-.102,h-.093],s*.749,s*1.076,.046,7)
   strip(trim,steel,[h-.093,h+.029],s*.847,s*.863,.045,2)
   if(front){
    strip(trim,ink,[.357,.499],.798*s,1.066*s,.026,8)
    strip(trim,silver,[.397,.433],.865*s,1.023*s,.031,6)
   }
  }
 }
 if(!bus)paint.box(white,0,1.529,last,w*2,2.139,.053)
}

function interior(trim,bus){
 const [length]=dims(bus)
 const z=-length+.96,h=bus?1.154:1.348
 const windshield=commercialFace(bus,-1)
 trim.patch(ink,range(17,-1.077,1.077,x=>{
  const z=windshield(x,h,-.078)[2]
  return [[x,h-.253,z],[x,h-.018,z],[x,h,-length+.516],[x,h-.018,-length+.623],[x,h-.265,-length+.623]]
 }))
 trim.oval(black,-.566,h+.023,-length+.481,.281,.104,.137,11,5,.678)
 trim.oval(black,.043,h+.035,-length+.418,.169,.117,.052,10,5,.382)
 trim.box(0x35434a,.043,h+.036,-length+.361,.317,.183,.02,-.157)
 trim.rod(0x654230,[-.57,h+.166,z],[-.57,h+.431,z-.026],.086)
 trim.box(ink,-.572,h-.381,z,.537,.184,.495)
 trim.oval(ink,-.572,h+.074,z+.197,.24,.456,.113,10,5,.68)
 trim.oval(navy,-.572,h+.058,z,.228,.316,.159,10,6)
 trim.oval(0x72513b,-.571,h+.504,z-.039,.113,.157,.14,10,6)
 trim.oval(rubber,-.571,h+.581,z-.024,.118,.116,.143,10,5)
 for(const s of sides){
  trim.rod(navy,[-.571+s*.193,h+.243,z],[-.571+s*.238,h+.023,z-.165],.067)
  trim.rod(navy,[-.571+s*.238,h+.023,z-.165],[-.571+s*.173,h+.149,z-.407],.056)
 }
 trim.rod(ink,[-.571,h-.094,z-.567],[-.571,h+.11,z-.391],.036)
 trim.patch(black,range(15,0,PI*2,a=>range(5,0,PI*2,b=>{
  const r=.191+.023*cos(b)
  return [-.571+r*sin(a),h+.132+r*.77*cos(a),z-.398-r*.635*cos(a)+.022*sin(b)]
 })))
 if(!bus){
  trim.oval(ink,.568,h+.051,z+.179,.252,.421,.113,10,5,.62)
  trim.box(ink,0,.873,-2.06,2.164,.081,2.105)
  return
 }
 trim.box(ink,0,.532,.046,2.234,.148,8.61)
 trim.box(cream,0,2.743,.024,2.273,.036,8.593)
 // Hand rails, hanging grips and paired passenger seats follow the door openings.
 for(const s of sides){
  for(const t of [-2.94,-.821,1.675,3.386])trim.rod(amber,[s*.59,.627,t],[s*.59,2.743,t],.026)
  trim.rod(amber,[s*.59,2.447,-3.078],[s*.59,2.447,4.036],.028)
  for(let i=0;i<8;i++){
   const z=-2.65+i*.876,x=.59*s
   trim.box(ink,x,2.331,z,.034,.242,.043)
   const a=[x,2.126,z-.089],b=[x,2.126,z+.089],h=[x,2.218,z]
   trim.rod(amber,a,b,.014);trim.rod(amber,b,h,.014);trim.rod(amber,h,a,.014)
  }
  for(let i=0;i<8;i++){
   if(s>0&&(i===3||i===4))continue
   const z=-2.522+i*.879,x=.771*s
   trim.box(navy,x,1.113,z,.649,.172,.513)
   trim.oval(navy,x,1.359,z+.21,.341,.392,.097,7,4,.436)
   trim.oval(ink,x,1.743,z+.217,.266,.081,.077,7,4,.583)
   if((i+s+1)%3===0){
    trim.oval(i%2?0x738294:0x924c27,x,1.403,z,.178,.301,.145,8,4)
    trim.oval(0x4d382f,x,1.841,z,.11,.13,.13,8,5)
    trim.oval(rubber,x,1.912,z+.006,.118,.091,.133,8,4)
   }
  }
 }
}
function busRoof(g,near){
 g.oval(cream,0,3.072,.49,.997,.161,2.223,14,6,.35)
 g.oval(ink,0,3.213,.49,.812,.037,1.846,12,4,.306)
 if(!near)return
 for(const z of [-.632,.476,1.584]){
  const ring=range(23,0,2*PI,a=>[[.499,3.228],[.488,3.296],[.433,3.296],[.418,3.247]].map(([r,y])=>[r*cos(a),y,z+r*sin(a)]))
  g.patch(steel,ring)
  g.oval(black,0,3.256,z,.42,.021,.42,17,3)
  for(let i=-4;i<=4;i++)g.box(steel,i*.092,3.29,z,.024,.018,Math.sqrt(.194-(i*.092)**2)*2)
 }
 for(const z of [-3.042,3.476])g.oval(cream,0,3.043,z,.51,.061,.366,12,5,.412)
}
function cargoBody(paint,trim,near){
 // The box sits on its own chassis. A fairing joins it to the lower cab.
 trim.box(black,0,.695,.227,1.339,.296,5.813)
 trim.box(steel,0,1.111,1.12,2.47,.22,4.381)
 trim.box(cream,0,2.201,1.126,2.448,2.138,4.357)
 trim.box(silver,0,3.302,1.119,2.48,.118,4.399)
 trim.box(rubber,0,.603,3.231,2.188,.277,.174)
 trim.box(steel,0,.346,3.211,2.171,.104,.158)
 const fairing=range(near?18:6,-1,1,t=>{
  const x=t*1.044,k=1-.167*t**6
  return [[x,2.584,-2.822],[x,2.594+.075*k,-2.605],[x,2.603+.559*k,-1.679],
   [x,2.603+.652*k,-1.251],[x,2.604+.653*k,-1.161],[x,2.586,-1.162]]
 })
 paint.patch(white,fairing)
 for(const edge of [fairing[0],fairing.at(-1)]){
  paint.patch(white,edge.slice(0,-1).map(([x,y,z])=>[[x,y,z],[x,2.541,z]]))
 }
 trim.box(ink,0,2.182,3.312,.034,2.178,.033)
 trim.box(ink,0,.567,3.322,.527,.194,.039)
 for(const s of sides){
  // Quarter-rounded front and rear trim, load restraint, tank and side bars.
  for(const z of [-1.044,3.292])trim.box(steel,1.218*s,2.21,z,.068,2.219,.083)
  trim.box(steel,.963*s,.736,.108,.38,.424,1.661)
  trim.box(ink,1.106*s,.858,.109,.069,.023,1.568)
  for(const h of [.411,.698])trim.box(silver,1.196*s,h,.113,.099,.117,2.397)
  for(const z of [-.781,.091,1.032])trim.box(steel,1.158*s,.679,z,.077,.68,.094)
  const {r,axles}=runningGear[1]
  const z=axles[1]
  trim.patch(ink,range(near?20:8,0,PI,t=>[.684,1.186,1.196].map((x,j)=>{
   const a=r+(j===2?.047:.119)
   return [x*s,r+a*sin(t),z+a*cos(t)]
  })))
  trim.box(rubber,.938*s,.386,z+.542,.501,.475,.036)
  trim.box(ink,1.012*s,.741,2.891,.29,.357,.538)
  if(near){
   for(let j=0;j<24;j++)trim.box(j%2?red:cream,1.239*s,1.128,-.975+.181*j,.026,.087,.181)
   for(let j=0;j<7;j++)trim.box(j%2?red:cream,s*(.081+j*.166),1.124,3.326,.165,.08,.02)
   for(let j=0;j<=18;j++){
    const a=-.918+j*.226
    trim.patch(silver,[1.207,3.251].map(y=>[[-.043,1.224],[-.025,1.241],[.025,1.241],[.044,1.224]].map(([d,x])=>[x*s,y,a+d])))
   }
   for(const y of [1.407,2.247,3.015]){
    trim.box(steel,1.105*s,y,3.339,.273,.083,.041)
    trim.box(silver,1.195*s,y,3.364,.072,.143,.038)
   }
   for(const x of [.251,.897]){
    trim.rod(steel,[s*x,1.201,3.349],[s*x,3.283,3.349],.029,8)
    for(const y of [1.301,1.976,2.586,3.172])trim.box(silver,x*s,y,3.351,.095,.091,.077)
    trim.box(black,x*s,1.825,3.373,.351,.041,.05)
   }
   for(const y of [1.086,3.256])trim.box(amber,1.244*s,y,3.221,.035,.066,.124)
  }
  paint.box(white,1.244*s,1.646,1.126,.016,.303,4.251)
  trim.box(navy,1.244*s,1.443,1.126,.018,.059,4.249)
 }
}

export function commercialVehicle(model,near){
 const paint=trafficMesh(),trim=trafficMesh(),pane=near?trafficMesh():trim
 const bus=model===3
 cabBody(paint,trim,pane,bus,near)
 if(bus){
  trim.box(rubber,0,.428,0,1.592,.238,8.466)
  busRoof(trim,near)
 }else cargoBody(paint,trim,near)
 if(near)interior(trim,bus)
 else simpleWheels(trim,runningGear[model-3])
 return [paint.geometry(),trim.geometry(),...(near?[pane.geometry()]:[])]
}

export function commercialLamp(model,end,signal=0){
 const bus=model===3,g=trafficMesh()
 for(const e of signal?sides:[end]){
  const front=e<0,back=!front&&!bus,p=commercialFace(bus,e)
  const y=front?.741:bus?.933:.611
  for(const s of signal?[signal]:sides){
   const lamp=(x,h)=>back?[x*s,h,3.326]:p(x*s,h,.043)
   if(signal)g.patch(white,range(5,.972,1.073,x=>[lamp(x,y-.089),lamp(x,y+.103)]))
   else{
    g.patch(white,range(10,.764,1.071,x=>[lamp(x,y+.08),lamp(x,y+.113)]))
    g.patch(white,range(7,.771,.956,x=>[lamp(x,y-.079),lamp(x,y+.036)]))
   }
  }
 }
 return g.geometry()
}
