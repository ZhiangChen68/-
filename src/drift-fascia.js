import {MathUtils,DoubleSide} from 'three'
import {meshScreen} from './mesh-screen.js'
import {plateCarrier} from './automotive.js'

const {sin,cos,abs,PI}=Math
const {lerp,smoothstep}=MathUtils
const power=v=>Math.sign(v)*abs(v)**.39
const arc=(steps,n,make)=>steps(n,0,PI*2,t=>make(power(cos(t)),power(sin(t))))
const flags=[[.041,.181],[.208,.234]]

// Interpolate the exact edge of the deck including the rolled fender.
function deck(profile,x){
 let k=1
 while(k<6&&Math.abs(profile[k][0])<x)k++
 const a=profile[k-1],b=profile[k]
 return lerp(a[1],b[1],(x-abs(a[0]))/(abs(b[0])-abs(a[0])))
}

export function driftFascia(frame,m,kit,lamps){
 const {steps,loft,rail,facet,box,std,led,hoop,cyl,badge}=kit
 const {vent,trim,paint,metal,chrome,white}=m
 const {pearl,stop,amber,lens}=lamps
 const shadow=led('#080911',{side:DoubleSide})
 const back=std('#24282b',.53,.469,{side:DoubleSide})
 const brushed=std('#73777e',.648,.461,{side:DoubleSide})
 const window=std('#d9e6fa',.18,.148,{transparent:true,opacity:.184,depthWrite:false,side:DoubleSide})
 window.name='lens cover'
 const silk=std('#71121a',.253,.222,{emissive:0x250105,side:DoubleSide})
 const screens=meshScreen(kit,frame,'#41474b',.0091)
 const rim=(mat,row,d)=>rail(frame,mat,row,d,Math.max(row.length,14))
 const line=(mat,rows)=>loft(frame,mat,rows,true)
 const hood=std('#242634',.27,.457,{side:DoubleSide})
 const leading=(x,d)=>-2.345+.075*(x/.855)**5+d
 function nose(s,profile){
  const p=(x,y,z)=>[x*s,y,z]
  const point=(x,y,d=0)=>p(x,y,leading(x,d))
  const upper=x=>{
   const h=deck(profile,x),edge=(x/.855)**5
   const at=(y,d)=>point(x,y,d*(1-edge))
   return [p(x,h,-2.27),at(h-.003,.047),at(h-.01,.029),at(h-.02,.017),
    at(h-.031,.012),at(.506+.023*(1-edge),.006),at(.477,.003),at(.462,.003),
    at(.459,.01),at(.453,.01),at(.451,0),at(.443,-.009),at(.434,-.009)]
  }
  const across=steps(76,0,.855,upper)
  line(paint,across)
  rim(vent,across.map(r=>r[8]),.0024)
  for(const [u,v] of flags){
   line(pearl,steps(8,u,v,x=>upper(x).map(([x,y,z],j)=>[x,y+.0035*(1-smoothstep(j,0,5)),z-.0029])))
  }
  // The narrow upper grille is bounded by a radiused frame. Stepped
  // black blades recess behind its lip and the two indicators turn the corner.
  const grille=steps(33,0,1,t=>{
   const x=t*.493,h=.038-.021*t**25
   const row=(dx,dy,d)=>point(x+dx*t,.538+dy,d-.0098)
   return [row(.008,h+.006,.012),row(.006,h+.004,-.006),row(.005,h,-.011),
    row(0,h-.004,-.01),row(-.002,h-.006,.003),row(-.002,-h+.006,.003),
    row(0,-h+.005,-.011),row(.003,-h,-.012),row(.005,-h-.004,-.006),row(.006,-h-.006,.008)]
  })
  line(vent,grille);facet(frame,vent,grille.at(-1))
  for(const y of [.521,.539,.557])line(back,steps(24,0,.487,x=>[point(x,y+.003,-.007),point(x,y,-.014),point(x,y-.003,-.008)]))
  if(s>0)badge(frame,0,.538,-2.362,.133,.039,'DR / 86','#11161e','#f2f5ff',PI)
  const corner=(t,y,d)=>point(.71+.132*t,.529+y-.005*t,d)
  const lamp=(w,h,d)=>arc(steps,48,(a,b)=>corner(a*w,b*h,d))
  line(vent,[lamp(1.043,.053,.003),lamp(1.038,.048,-.006),lamp(.99,.045,-.01),lamp(.98,.04,-.005)])
  line(brushed,[lamp(.993,.041,-.006),lamp(.974,.039,-.013),lamp(.952,.037,-.009)])
  for(let i=0;i<2;i++){
   const side=(i===0?[-.976,-.389]:[-.38,.969])
   line(i?amber:white,steps(23,...side,t=>{
    const h=.037-.018*t**16
    return [corner(t,h,-.009),corner(t,0,-.011),corner(t,-h,-.009)]
   }))
  }
  for(let j=0;j<25;j++){
   const x=-.928+j*.077
   rim(window,[-.035,0,.035].map(y=>corner(x,y,-.015)),.002)
  }
  line(window,steps(29,-.984,.984,t=>{
   const h=.041-.019*t**16
   return [corner(t,h,-.011),corner(t,h*.84,-.017),corner(t,0,-.019),corner(t,-h*.84,-.017),corner(t,-h,-.011)]
  }))

  const skin=(x,y,d=0)=>p(x,y,-2.392+.011*smoothstep(y,.17,.39)+.024*(x/.885)**2+.095*(x/.885)**8+d)
  // The chamfered band below the indicators curls into three open ducts.
  const brow=steps(63,0,1,t=>{
   const x=.891*t
   return [upper(.855*t).at(-1),skin(x*.973,.425,.013),skin(x*.986,.419,.006),
    skin(x*.997,.407,0),skin(x,.395,0),skin(x,.389,.01),skin(x,.385,.062)]
  })
  line(paint,brow)
  const apron=steps(64,0,.903,x=>[skin(x,.208,.072),skin(x,.199,.013),skin(x,.195,.004),
   skin(x,.184,-.004),skin(x,.15,-.01),skin(x,.136,-.005),skin(x,.131,.032)])
  line(paint,apron)
  const split=steps(52,0,.943,x=>{
   const t=x/.943,u=t**9
   const z=-2.449+.031*t*t+.147*u
   return [p(x*.946,.144,z+.143),p(x*.98,.139,z+.019),p(x,.127,z+.002),
    p(x,.123,z),p(x,.098,z+.004),p(x*.993,.093,z+.031),p(x*.962,.094,-2.137)]
  })
  line(trim,split);facet(frame,trim,split.at(-1));rim(back,split.map(r=>r[3]),.0035)
  for(const x of [.21,.522,.806])cyl(frame,brushed,s*x,.135,-2.423+.031*(x/.943)**2+.147*(x/.943)**9,.005,.005,.003,0,0,8)
  const column=steps(20,0,1,t=>{
   const y=lerp(.181,.406,t),x=.49+.057*t
   const r=.017*(2*t-1)**6
   return [skin(x-r,y,.097),skin(x-r,y,.013),skin(x+.008-r,y,.002),
    skin(x+.022,y,-.002),skin(x+.077,y,-.002),skin(x+.088+r*.68,y,.006),skin(x+.081+r,y,.106)]
  })
  line(paint,column)
  const corners=steps(22,0,1,t=>{
   const y=lerp(.129,.433,t),x=.807+.006*t-.019*(2*t-1)**4
   const z=-2.244+.104*t
   return [skin(x,y,.081),skin(x,y,.012),skin(x+.012,y,-.003),
    skin(.855,y,-.006),skin(.882,y,0),p(.895,y,-2.248),p(.901,y,-2.219),p(.916,y,z)]
  })
  line(paint,corners);facet(frame,paint,corners[0]);facet(frame,paint,corners.at(-1))
  // Thin aluminium fins alternate with dark gaps across the intercooler.
  line(shadow,steps(27,0,.853,x=>[skin(x,.418,.114),skin(x,.177,.107)]))
  for(let i=0;i<12;i++){
   const y=.196+i*.0171,w=.496+.053*i/11
   line(i%2?brushed:metal,steps(14,0,w,x=>[skin(x,y+.006,.085),skin(x,y+.003,.064),skin(x,y-.002,.066),skin(x,y-.005,.084)]))
  }
  for(let i=0;i<25;i++){
   const x=.008+.019*i
   line(back,steps(8,.194,.397,y=>[skin(x-.002,y,.07),skin(x+.002,y,.069)]))
  }
  screens(steps(16,.551,.825,x=>steps(9,.186,.409,y=>skin(x,y,.048))),s)
  const fog=(w,h,d)=>arc(steps,36,(a,b)=>skin(.708+a*w,.297+b*h,d))
  line(vent,[fog(.091,.052,.058),fog(.087,.048,.017),fog(.08,.046,.011)])
  line(chrome,[fog(.078,.043,.019),fog(.077,.041,.009),fog(.072,.036,.011),fog(.062,.028,.028)])
  facet(frame,white,fog(.067,.029,.024));facet(frame,window,fog(.073,.037,.008))
  for(let i=-4;i<=4;i++){
   const x=.708+i*.014
   rim(window,[skin(x,.264,.008),skin(x,.328,.008)],.0012)
  }
  return steps(13,-.264,.862,t=>corner(t,0,-.019))
 }
 function tail(s,profile){
  const p=(x,y,z)=>[x*s,y,z]
  const edge=x=>smoothstep(x,.774,.913)
  const z=x=>2.331-.013*x*x-.05*(x/.914)**8
  const lamp=(x,y,d)=>p(x,y,z(x)+d)
  const shelf=x=>{
   const h=deck(profile,x),corner=edge(x)
   const k=.822-.044*corner
   const pt=(y,d)=>lamp(x,y,d*(1-corner))
   return [p(x,h,2.27),pt(h+.003,-.026),pt(h+.006,.007),
    pt(h,.016),pt(k+.016,.015),pt(k+.007,.012),pt(k+.005,.002),
    pt(k+.003,-.025),pt(k-.013,-.024)]
  }
  const edgeRows=steps(68,0,.913,shelf)
  line(paint,edgeRows)
  for(const [a,b] of flags)line(pearl,steps(7,a,b,x=>shelf(x).map(([x,y,z],j)=>[x,y+.0036*(1-smoothstep(j,1,4)),z+.0026])))
  const bar=steps(78,0,.913,x=>{
   const t=edge(x),h=.823-.044*t,y=.592+.039*t
   const pt=(h,d)=>lamp(x,h,d*(1-t))
   return [pt(h+.004,-.03),pt(h,.001),pt(h-.007,.003),pt(h-.011,0),
    pt(h-.015,-.011),pt(y+.012,-.011),pt(y+.008,.002),pt(y,.004),pt(y-.004,.001),pt(y-.006,-.019)]
  })
  line(hood,bar)
  rim(trim,bar.map(r=>r[7]),.0035)
  // Each circular tail lamp follows the quarter-panel return. Recess
  // the polished barrel behind the lens and leave a continuous red guide.
  for(const x of [.504,.724]){
   const r=x>.6?.1:.093
   const at=(t,d,k)=>lamp(x+r*k*cos(t),.705+r*k*sin(t),d)
   const ring=(mat,section)=>line(mat,steps(54,0,PI*2,t=>section.map(([k,d])=>at(t,d,k))))
   ring(shadow,[[1.05,-.016],[1.04,.001],[1.01,.006],[.993,.005],[.966,-.003]])
   ring(silk,[[.991,.001],[.97,.006],[.936,.009],[.897,.008],[.862,.001],[.422,.003],[.38,.007],[0,.002]])
   ring(chrome,[[.948,.009],[.937,.011],[.923,.008]])
   ring(lens,[[.91,.006],[.866,.009],[.694,.011],[.62,.008],[.57,.005]])
   ring(stop,[[.881,.008],[.837,.014],[.747,.015],[.705,.011]])
   ring(vent,[[.589,.007],[.534,.009],[.483,.004],[.405,.003]])
   ring(lens,[[.426,.003],[.366,.007],[.267,.009],[0,.01]])
   for(let i=0;i<18;i++){
    const t=2*PI*i/18
    rim(silk,[at(t,.01,.43),at(t+.048,.014,.37),at(t+.088,.013,.267)],.0018)
   }
   ring(window,[[.943,.012],[.801,.017],[.626,.018],[.58,.016],[.414,.013],[.345,.016],[0,.018]])
  }
  for(const y of [.657,.751]){
   const strip=(w,h,d)=>arc(steps,32,(a,b)=>lamp(.324+w*a,y+h*b,d))
   line(shadow,[strip(.062,.029,-.018),strip(.062,.029,-.002),strip(.056,.024,.003),strip(.051,.02,.003)])
   line(y<.7?metal:amber,steps(15,-1,1,t=>{
    const x=.324+.053*t
    return [lamp(x,y+.022,.001),lamp(x,y,.004),lamp(x,y-.022,.001)]
   }))
   for(let j=0;j<8;j++){
    const x=.28+j*.012
    rim(window,[lamp(x,y-.018,.005),lamp(x,y+.018,.005)],.0025)
   }
  }
  // Fold the bumper skin into a recess for the bolted number plate.
  const fascia=x=>{
   const t=edge(x),plate=1-smoothstep(x,.291,.398)
   const pt=(h,d)=>lamp(x,h,d*(1-t))
   const y=.592+.039*t
   return [pt(y-.004,-.023),pt(y-.001,-.008),pt(y-.008,.011),
    pt(.558,.022),pt(.548,.028),pt(.539,.027-.008*plate),pt(.529,.027-.056*plate),
    pt(.518,.026-.064*plate),pt(.416,.029-.065*plate),pt(.376,.029-.063*plate),
    pt(.359,.027-.032*plate),pt(.351,.025),pt(.344,.02),pt(.336,.004),pt(.328,-.041)]
  }
  const beltRows=steps(84,0,.913,fascia)
  line(paint,beltRows)
  rim(vent,beltRows.map(r=>r[2]),.0032)
  for(const [a,b] of flags){
   line(pearl,steps(11,a,b,x=>fascia(x).slice(2,9).map(([x,y,z])=>[x,y+.001,z+.0027])))
  }
  const marker=(h,d)=>steps(24,0,1,t=>{
   const x=.613+.241*t,y=.434+.011*t,k=h*(.47+.53*sin(t*PI)**.21)
   return [lamp(x,y+k,d),lamp(x,y,d+.003),lamp(x,y-k,d)]
  })
  line(trim,marker(.023,.032));line(silk,marker(.019,.036));line(lens,marker(.011,.038))
  // The undertray rises at each corner and tucks under the wheel arch.
  const diffuser=steps(59,0,.913,x=>{
   const t=edge(x),y=.108+.045*smoothstep(x,.714,.913)
   const pt=(h,d)=>lamp(x,h,d*(1-t))
   return [pt(.329,-.041),pt(.339,-.001),pt(.329,.013),pt(.309,.011),
    pt(.29,-.019),pt(y+.031,-.037),pt(y+.016,.019),
    pt(y,.034),pt(y-.012,.022),p(x*.869,.123,1.836)]
  })
  line(vent,diffuser)
  rim(trim,diffuser.map(r=>r[7]),.006)
  screens(steps(31,.023,.829,x=>steps(6,.143,.304,y=>lamp(x,y,-.016))),-s)
  for(const x of [.097,.258,.427,.844]){
   const row=steps(9,0,1,t=>{
    const u=x+.026*t,h=.279-.099*t+.025*(x/.86)**4,y=.064+.058*t*t+.03*(x/.86)**4
    const d=z(x)+.061-.433*t
    return [p(u-.007,h,d),p(u-.006,y,d+.011),p(u+.005,y,d+.011),p(u+.006,h,d)]
   })
   line(back,row);facet(frame,back,row[0])
  }
  const strip=y=>steps(6,.285,.363,x=>lamp(x,y,.013))
  return [strip(.751),strip(.657)]
 }
 function finish(){
  const blue=std('#494894',.729,.323,{side:DoubleSide})
  // Deep exhaust with a flared metal lip and a short blue heat tint.
  const barrel=(mat,shape)=>line(mat,steps(48,0,PI*2,t=>shape.map(([r,z])=>[-.68+r*cos(t),.222+r*sin(t),z])))
  barrel(shadow,[[.134,2.258],[.132,2.335],[.116,2.348],[.103,2.306]])
  barrel(brushed,[[.114,2.301],[.112,2.373],[.109,2.386]])
  barrel(blue,[[.112,2.369],[.114,2.392],[.112,2.411]])
  barrel(chrome,[[.112,2.409],[.111,2.414],[.103,2.414],[.1,2.409],[.101,2.397]])
  barrel(vent,[[.102,2.408],[.099,2.394],[.089,2.321]])
  cyl(frame,shadow,-.68,.222,2.322,.094,.094,.005,PI/2,0,44)
  hoop(frame,m.red,.569,.241,2.362,.042,.008)
  box(frame,metal,.569,.276,2.341,.034,.039,.062)
  cyl(frame,brushed,.569,.284,2.374,.011,.011,.008,PI/2,0,8)
  plateCarrier(frame,m,kit,1,.46,.443,2.336,x=>2.286-.011*x*x)
  badge(frame,0,.443,2.337,.46,.132,'PJ  •  86','#f1f9ff','#122755')
  badge(frame,0,.712,2.326,.424,.075,'D R   /   8 6','#121522','#d6e7ff')
  box(frame,vent,0,.834,2.347,.473,.035,.019)
  box(frame,stop,0,.835,2.358,.442,.016,.009)
 }
 return {nose,tail,finish}
}
