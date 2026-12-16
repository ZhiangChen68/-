import * as T from 'three'
import {lockstitch} from './upholstery.js'

const pi=Math.PI,sides=[-1,1]
const rounded=(x,e=.28)=>Math.sign(x)*Math.abs(x)**e
const smooth=T.MathUtils.smoothstep

// One notched well rather than two cylinders on top of a solid tunnel.
// A radial cross section joins each half of the opening to a rectangular
// land. At the centre the two circles meet at a common chord.
function cups(g,m,kit,{satin,shadow,felt}){
 const {steps,rail,loft,facet}=kit
 const d=-.159,w=.119,front=-.222,back=-.096
 const centre=.045,r=.048
 for(const s of sides){
  const start=-Math.asin(centre/r)
  const outline=a=>{
   const u=Math.sin(a),v=-Math.cos(a)
   const span=u>0?w-centre:centre
   const dist=Math.min(span/Math.abs(u),(back-d)/Math.abs(v))
   const p=(x,y,z)=>[s*x,y,z]
   const point=(h,scale=1)=>p((centre+r*u)*scale,h,d+r*v*scale)
   return [p(centre+dist*u,.206,d+dist*v),point(.206,1.025),
    point(.207),point(.203,.985),point(.196,.976),point(.137,.948),
    point(.131,.91),point(.129,.822)]
  }
  const angle=(x,z)=>Math.atan2(x-centre,d-z)
  const knots=[start,angle(0,front),angle(w,front),angle(w,back),2*pi+angle(0,back),pi-start]
  // The side edges along the chord return to the centreline at both ends.
  const angles=steps(52,start,pi-start,a=>a)
  const rim=angles.concat(knots.filter(a=>a>start&&a<pi-start)).sort((a,b)=>a-b).map(outline)
  const extend=(a,dz)=>{
   const row=outline(a)
   row[0]=[0,.206,dz]
   return row
  }
  rim.unshift(extend(start,front));rim.push(extend(pi-start,back))
  loft(g,satin,rim.map(row=>row.slice(0,2)))
  loft(g,shadow,rim.map(row=>row.slice(2)))
  loft(g,m.chrome,rim.map(row=>row.slice(1,4)))
  rail(g,m.chrome,rim.slice(1,-1).map(row=>row[2]),.0015,49)
  const floor=rim.map(row=>row.at(-1))
  facet(g,felt,[...floor,[0,.129,d]])
  // Spring fingers on the forward, aft and outer walls.
  for(const a of [.15,.5,.85].map(t=>t*pi)){
   const edge=steps(7,a-.166,a+.166,t=>[[.192,.046],[.178,.042],[.168,.04],[.15,.045],[.14,.046]]
    .map(([y,r])=>[s*(centre+r*Math.sin(t)),y,d-r*Math.cos(t)]))
   loft(g,satin,edge)
  }
 }
}

function charger(g,m,kit,{suv,satin,shadow,felt}){
 const {steps,rail,loft,facet,box}=kit
 const tilt=.624
 const tray=new T.Group()
 tray.name='charging tray'
 g.add(tray)
 tray.position.set(0,.242,-.364);tray.rotation.x=tilt
 const section=(w,d,h)=>steps(48,-pi,pi,a=>[w*rounded(Math.sin(a)),h,-.102+d*rounded(Math.cos(a))])
 const rim=[section(.115,.102,-.017),section(.119,.103,.001),section(.117,.102,.006),
  section(.11,.096,.007),section(.104,.09,.004),section(.102,.088,-.001)]
 loft(tray,satin,rim)
 if(suv)rail(tray,m.chrome,rim[3],.0019,54)
 facet(tray,felt,rim.at(-1))
 const ridge=steps(16,0,1,t=>{
  const h=.009*Math.sin(pi*t)**.683,z=-.183+.16*t
  return [[-.009,-.002,z],[-.006,h*.5,z],[-.002,h,z],[.002,h,z],[.006,h*.5,z],[.009,-.002,z]]
 })
 loft(tray,satin,ridge)
 for(const s of sides){
  const x=.055*s
  box(tray,shadow,x,.006,-.018,.092,.013,.012)
  rail(tray,satin,[[x-.039,.012,-.019],[x,.013,-.019],[x+.039,.012,-.019]],.0023,9)
 }
 const support=steps(14,0,1,t=>{
  const z=-.36-.22*t,h=.232+.155*t,w=.124+.04*t**3
  return [[-w,.222,z],[-w,h-.006,z],[-w+.01,h,z],[w-.01,h,z],[w,h-.006,z],[w,.222,z]]
 })
 loft(g,satin,support)
 facet(g,satin,support[0])
 kit.bake(tray)
}

// The two brushed covers run into separate slots under the charging
// shelf and the padded elbow rest. The storage bin remains open to view
// from above. Coordinates are relative to the front seat rails.
export function teslaConsole(main,m,kit,{base,floor,suv,satin,mat,shadow,ellipse,inset}){
 const {loft,steps,box,rail,facet,bake}=kit
 const {leather,thread}=m.lining
 const g=new T.Group()
 g.name='centre console'
 main.add(g)
 g.position.y=base
 const felt=kit.std(0x1f2020,.015,.949,{side:T.DoubleSide})
 const alloy=kit.std(0x626871,.593,.433,{side:T.DoubleSide})
 const wall=kit.std(0x0e1114,.072,.697,{side:T.DoubleSide})
 // Sidewalls narrow below the top to free space at the driver's knee.
 const bottom=floor-base
 for(const s of sides){
  const railEdge=steps(32,-.655,.337,z=>{
   const front=smooth(-z,.371,.614),aft=smooth(z,-.089,-.045)
   const h=.232+.176*front+.011*aft
   const x=.144+.031*front-.014*smooth(z,.21,.347)
   return [[x-.027,bottom+.003],[x-.013,bottom+.078],[x-.012,.124+.05*front],
    [x,.196+.131*front],[x,h-.008],[x-.004,h],[x-.017,h+.001],[x-.021,h-.002],
    [x-.022,.213],[x-.027,.186],[x-.028,bottom+.046]]
    .map(([u,v])=>[u*s,v,z])
  })
  loft(g,satin,railEdge)
  for(const row of [railEdge[0],railEdge.at(-1)])facet(g,satin,row)
  rail(g,leather,railEdge.map(r=>r[5]),.0029,36)
  const metal=steps(15,-.369,-.077,z=>[s*.122,.229,z])
  rail(g,m.metal,metal,.002,16)
 }
 box(g,mat,0,bottom*.5+.023,-.112,.244,.093-bottom,.806)
 box(g,satin,0,.078,.33,.234,.307,.026)
 box(g,satin,0,.147,.12,.244,.122,.414)
 box(g,satin,0,.175,-.521,.252,.073,.322)
 box(g,wall,0,.117,-.168,.241,.022,.139)
 const walls=steps(11,-.367,-.222,z=>[
  [-.12,.211,z],[-.111,.2,z],[-.108,.099,z],[-.09,.088,z],
  [.09,.088,z],[.108,.099,z],[.111,.2,z],[.12,.211,z]
 ])
 loft(g,wall,walls)
 for(const end of [walls[0],walls.at(-1)])facet(g,wall,end)
 box(g,felt,0,.09,-.295,.191,.003,.123)
 box(g,wall,0,.193,-.221,.23,.029,.005)
 cups(g,m,kit,{satin,shadow,felt})
 charger(g,m,kit,{suv,satin,shadow,felt})
 const pad=[[-.028,.125,.202],[-.014,.135,.215],[.021,.136,.217],
  [.034,.134,.214],[.041,.13,.21],[.045,.124,.205],[.049,.085,.162]]
  .map(([h,w,d])=>ellipse(0,.27+h,.126,w,d,54))
 inset(g,leather,pad)
 lockstitch(kit,g,thread,pad[4],.0052,.00076)
 rail(g,shadow,pad[1],.0017,55)
 // Roll-over of the leather above the slot, and the moulded outer lip.
 box(g,satin,0,.24,.114,.256,.012,.412)
 for(const s of sides)box(g,wall,s*.118,.22,-.229,.007,.021,.268)
 const slides=[]
 for(const s of sides){
  const drawer=new T.Group()
  drawer.name=s<0?'bin shutter':'cup shutter'
  slides.push(drawer);g.add(drawer)
  const edge=steps(27,-1,1,u=>{
   const x=.12*u,z=s*(.001+.003*u**8)
   return [[x,.214,s*.134],[x,.222,s*.134],[x,.222,z+s*.004],
    [x,.221,z],[x,.214,z],[x,.214,s*.134]]
  })
  loft(drawer,alloy,edge)
  for(const row of [edge[0],edge.at(-1)])facet(drawer,wall,row)
  const lip=steps(27,-1,1,u=>{
   const x=u*.118,z=s*(.001+.003*u**8),h=.227-.002*u**4
   return [[x,.221,z+s*.012],[x,.224,z+s*.011],[x,h,z+s*.008],[x,h,z+s*.003],[x,.222,z]]
  })
  loft(drawer,m.chrome,lip)
  for(const row of [lip[0],lip.at(-1)])facet(drawer,m.metal,row)
  bake(drawer)
 }
 bake(g)
 return state=>{
  const t=T.MathUtils.clamp(state.consoleClosed||0,0,1)
  for(const [i,drawer] of slides.entries()){
   const s=sides[i],travel=1-smooth(t,i*.18,.82+i*.18)
   drawer.position.z=-.227+s*.132*travel
  }
 }
}
