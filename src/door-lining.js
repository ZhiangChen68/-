import * as T from 'three'
import {lockstitch} from './upholstery.js'

const pi=Math.PI,mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
const round=(x,a=.56)=>Math.sign(x)*Math.abs(x)**a

// Use the same group of materials on all doors of one car. Door geometry
// is only made if the player gets inside, opens a door or inspects the car.
export function doorMaterials(m,kit,id,{satin,shadow,stitch}){
 const suv=id==='modely',gt=id==='porsche',f8=id==='ferrari'
 const card=kit.std(0x313336,.022,.704,{side:T.DoubleSide})
 const thread=kit.std(0x707379,.04,.529,{side:T.DoubleSide})
 const leather=kit.std(0x222427,.053,.502,{side:T.DoubleSide})
 m.lining={card,thread,satin,shadow,stitch,leather}
 return tint=>{
  const white=tint===4||!tint&&suv
  card.color.set([white?0xd1cfca:gt?0x20232b:f8?0x2d343f:0x414346,0x823437,0x45616c,0x875936,0xd1cfca,0x25282b][tint])
  thread.color.set([gt?0xdd2533:f8?0xffd475:0x707379,0xef3b3f,0x78d5ed,0xeaa74c,0xe6e5df,0x65696d][tint])
 }
}

// A single recessed perforated grille, with real depth around its lip and
// a tiled perforation pattern in the plane of the door.
export function doorSpeaker(panel,m,kit,side,centre,ry,rz){
 const {steps,rail,loft}=kit
 const {satin,shadow}=m.lining
 const [x,y,z]=centre
 const profile=steps(44,0,2*pi,t=>{
  const along=rz*Math.sin(t),up=ry*Math.cos(t)
  const p=(r,d)=>[x-side*(d-.0023*r*r),y+up*r,z+along*r]
  return [p(1.1,-.009),p(1.038,.003),p(1,.005),p(.97,.003),p(.959,.001)]
 })
 loft(panel,satin,profile)
 rail(panel,shadow,profile.map(r=>r[3]),.0017,43)
 perforatedGrille(panel,m,kit,profile.map(r=>r[4]))
}

export function perforatedGrille(panel,m,kit,rim){
 const {facet}=kit
 if(!m.lining.speaker){
  const map=kit.texture(144,144,(c,w,h)=>{
   c.fillStyle='#292a2c';c.fillRect(0,0,w,h)
   for(let j=0;j<12;j++)for(let i=0;i<12;i++){
    const a=(i+.25+.5*(j%2))*12,b=(j+.5)*12
    for(const d of [1,0]){
     c.beginPath();c.arc(a,b+d,3.55,0,2*pi)
     c.fillStyle=d?'#595b5e':'#08090a';c.fill()
    }
   }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  m.lining.speaker=kit.std(0xffffff,.18,.51,{side:T.DoubleSide,map})
 }
 const mesh=facet(panel,m.lining.speaker,rim)
 mesh.name='door speaker'
 mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(rim.flatMap(([,h,d])=>[d*24,h*24]),2))
}

// A continuous grab handle has a free underside for the fingers and a
// flared foot where it merges with the top of the armrest.
function grip(g,m,kit,s,start,end){
 const {loft,facet,rail,steps}=kit
 const {leather,shadow,thread}=m.lining
 const A=new T.Vector3(...start),B=new T.Vector3(...end)
 const axis=B.clone().sub(A).normalize()
 const right=new T.Vector3(-s,0,0),up=new T.Vector3(0,axis.z,-axis.y).normalize()
 const p=(t,r,h,d=0)=>A.clone().lerp(B,t)
  .addScaledVector(right,r+.013*Math.sin(t*pi)**.602)
  .addScaledVector(up,h).addScaledVector(axis,d).toArray()
 const sections=steps(23,0,1,t=>{
  const w=.019+.016*(1-t)**6+.022*t**4,depth=.023+.008*(1-t)**8+.015*t**5
  return steps(20,0,2*pi,a=>p(t,w*round(Math.cos(a)),depth*round(Math.sin(a))))
 })
 loft(g,leather,sections)
 for(const row of [sections[0],sections.at(-1)])facet(g,leather,row)
 rail(g,shadow,sections.map(r=>r[2]),.0014,28)
 lockstitch(kit,g,thread,sections.slice(2,-1).map(r=>r[1]),.0044,.00071)
 // The release switch sits on the upper face of the pull.
 const cap=(dx,dy)=>steps(24,0,2*pi,a=>p(.14,dx*round(Math.cos(a)),dy,.021*round(Math.sin(a))))
 const push=[cap(.0135,.016),cap(.0135,.025),cap(.011,.026)]
 loft(g,shadow,push);facet(g,shadow,push.at(-1))
 rail(g,m.chrome,[[.005,.006],[.005,-.003],[-.002,-.008],[-.005,-.008],[-.005,.006]]
  .map(([r,d])=>p(.14,r,.0269,d)),.00081,10)
}

// Slightly raised pairs of yarn with alternating rows. Adjacent triangles
// sample the same coordinates in millimetres on the curved vertical pad.
function textile(g,kit,card,panel,suv){
 if(!card.map){
  const n=128
  const tile=kit.texture(n,n,c=>{
   c.fillStyle=suv?'#e2e2e2':'#a7a7a7';c.fillRect(0,0,n,n)
   let seed=2184
   for(let y=0;y<n;y+=4)for(let x=0;x<n;x+=4){
    const swap=(x/4+y/4)%2===1
    seed=(seed*16807)%2147483647
    const l=suv?239+Math.floor(16*seed/2147483647):214+Math.floor(42*seed/2147483647)
    c.fillStyle='rgb('+[l,l,l].join(',')+')'
    c.fillRect(x,y,swap?4:3,swap?3:4)
   }
  })
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  card.map=tile
 }
 const node=kit.loft(g,card,panel)
 node.name='door insert'
 const uv=panel.flatMap(row=>row.flatMap(([,y,z])=>[23*z,22*y+7*z]))
 node.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
}

export function teslaLining(g,m,kit,side,point,rear,suv){
 const {loft,facet,rail,steps,box}=kit
 const {thread,leather,satin,shadow,stitch,card}=m.lining
 const hem=rear?.082:.036
 const high=suv?.909:.921
 const top=u=>high+.015*u-.011*Math.sin(pi*u)
 const base=u=>.454+.104*(1-smooth(u,.07,.452))+.023*u
 // Swept two-piece pad. The accent light traces the same line as the
 // dashboard, and on the SUV it floats above a short graphite insert.
 const panel=steps(39,hem,1-hem,u=>{
  const b=base(u),h=top(u),bend=.011*Math.sin((u-hem)*pi/(1-2*hem))
  return [[b-.016,.113],[b,.135],[b+.032,.14],[b+.172,.138+bend],[h-.04,.138+bend*.6],
   [h-.006,.135],[h,.132],[h+.009,.121],[h+.013,.101]].map(([t,d])=>point(u,t,d))
 })
 textile(g,kit,card,panel,suv)
 for(const row of [panel[0],panel.at(-1)])facet(g,satin,row)
 rail(g,shadow,panel.map(r=>r[1]),.0038,36)
 const shoulder=steps(38,.012,.986,u=>[
  point(u,.966,.107),point(u,.978,.123),point(u,.958,.133),
  point(u,top(u)+.017,.139),point(u,top(u)+.005,.137),point(u,top(u)-.008,.093)
 ])
 loft(g,leather,shoulder)
 for(const row of [shoulder[0],shoulder.at(-1)])facet(g,leather,row)
 lockstitch(kit,g,thread,shoulder.map(r=>r[2]),.005,.00066)
 rail(g,m.metal,shoulder.map(r=>r[4]),.0046,35)
 if(suv){
  const strip=steps(27,0,1,t=>{
   const u=mix(hem,rear?.661:.785,t)
   const edge=top(u)-.123*(1-t**8)**.612
   return [point(u,top(u),.147),point(u,edge+.003,.149),point(u,edge-.007,.143),point(u,edge-.015,.121)]
  })
  loft(g,satin,strip)
  for(const row of [strip[0],strip.at(-1)])facet(g,satin,row)
  rail(g,shadow,strip.map(row=>row[2]),.0021,24)
 }
 const light=steps(36,hem,suv?rear?.637:.76:1-hem,u=>point(u,top(u)-.002,suv?.149:.14))
 rail(g,stitch,light,.0025,36)
 const rStart=rear?.456:.468,rEnd=rear?.914:.973
 const height=u=>.472+.048*(u-rStart)-.007*Math.sin(pi*u)
 const arm=steps(31,0,1,t=>{
  const u=mix(rStart-.055,rEnd,t)
  const dz=Math.sin(t*pi)**.44,edge=.037*t**5+.026*(1-t)**7
  const k=height(u)+edge,d=(suv?.221:.207)-.049*t**6-.015*(1-t)**4
  return [[k+.003,.129],[k+.008,.151],[k+.009,d-.014],[k+.005,d-.004],
   [k-.005,d],[k-.019,d-.001],[k-.058,d-.003],[k-.071,d-.012],
   [k-.079,d-.033],[k-.082,.14],[k-.044,.119]].map(([h,x])=>point(u,h,x,0,-.007*dz))
 })
 loft(g,leather,arm)
 for(const row of [arm[0],arm.at(-1)])facet(g,leather,row)
 rail(g,shadow,arm.map(row=>row[5]),.0014,32)
 lockstitch(kit,g,thread,arm.map(row=>row[4]),.005,.00082)
 const u0=rear?.211:.294
 grip(g,m,kit,side,point(u0,suv?.753:.716,.159),point(rStart,height(rStart)-.022,suv?.182:.173))
 // Separate switch caps with a bright leading edge on the driver's bank.
 const n=side<0&&!rear?2:1,cx=rear?.583:.57
 const [x,y,z]=point(cx,height(cx)+.012,suv?.185:.171)
 const tilt=rear?.068:.085
 box(g,shadow,x,y,z,n*.026+.012,.009,n*.038+.01,-tilt)
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const dx=(i-(n-1)*.5)*.027,dz=(j-(n-1)*.5)*.036
  box(g,satin,x+dx,y+.006+dz*tilt,z+dz,.022,.008,.028,-tilt-.083)
  box(g,m.metal,x+dx,y+.011+dz*tilt,z+dz+.011,.021,.002,.004,-tilt)
 }
 // The pocket has a separate raised lip, an inner wall and a fabric floor.
 const pocket=steps(32,0,1,t=>{
  const u=mix(rear?.207:.251,.889,t),k=1-(1-t)**17-t**14
  const high=.356+.012*(1-t)**3-.017*t**4
  const low=high-.239*k,d=.135+(suv?.069:.049)*k
  const p=(r,h,w)=>point(mix(u,mix(rear?.349:.428,.763,t),r),h,w)
  return [p(0,high+.014,.119),p(0,high+.004,.148),p(.814,low+.013,.149),p(.93,low+.003,d-.023),
   p(1,low+.012,d-.011),p(1,low+.015,d),p(1,low-.012,d-.002),p(1,low-.021,.11)]
 })
 loft(g,shadow,pocket.map(r=>r.slice(0,5)))
 loft(g,satin,pocket.map(r=>r.slice(4)))
 rail(g,leather,pocket.map(r=>r[5]),.006,35)
 rail(g,satin,pocket.map(r=>r[1]),.003,36)
 for(const row of [pocket[0],pocket.at(-1)])facet(g,leather,row)
 doorSpeaker(g,m,kit,side,point(rear?.134:.145,rear?.222:.209,.155),rear?.071:.099,rear?.06:.099)
 if(rear)doorSpeaker(g,m,kit,side,point(.158,.49,.154),.037,.037)
}
