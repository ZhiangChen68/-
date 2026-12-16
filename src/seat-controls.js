import * as T from 'three'
import {makeRack} from './rack.js'
import {steeringHands} from './driving-gloves.js'

const pi=Math.PI,half=pi*.5
// The wide camera uses the lightweight steering geometry. At arm's length
// switch to the workshop model, calibrated to a 346 mm grip centre diameter.
export function seatControls(main,column,id,seat,kit,m){
 const {steps,loft,rail,facet,box,cyl,bake}=kit
 const light={inCar:{value:true},cabinNight:{value:0},interiorGlow:{value:new T.Color(0)}}
 const tesla=id==='model3'||id==='modely',gt=id==='porsche',f8=id==='ferrari'
 const rack=makeRack(light,tesla,gt?4:f8?5:tesla?2:1)
 rack.name='driver controls'
 rack.scale.setScalar(tesla?.000633:.000444)
 column.add(rack)
 const hands=steeringHands(main,column,seat,kit)
 const gear=new T.Group()
 gear.name='column switchgear'
 const still=new T.Group()
 still.position.copy(column.position);still.rotation.x=column.rotation.x
 main.add(still)
 if(gt)column.add(gear)
 else still.add(gear)
 if(gt||f8){
  const aluminum=kit.std(0x494d55,.624,.338,{side:T.DoubleSide})
  for(const s of [-1,1]){
   // Fixed long paddles on the F8, short rim-mounted ones on the GT3.
   const section=steps(22,0,1,t=>{
    const width=.006+.006*Math.sin(t*pi)**.46
    const h=f8?-.064+.19*t:-.034+.112*t
    const r=(f8?.139:.13)-.022*t*t+.006*Math.sin(t*pi)
    const z=f8?-.058:-.039
    return [[s*(r-width),h,z],[s*(r-width*.8),h,z+.004],[s*(r+width),h,z+.009],
     [s*(r+width+.002),h,z+.004],[s*(r-width),h,z]]
   })
   loft(gear,aluminum,section)
   facet(gear,m.trim,section[0]);facet(gear,m.trim,section.at(-1))
   rail(gear,m.metal,section.map(r=>r[1]),.0012,24)
   const [x,y,z]=section[18][1]
   box(gear,m.chrome,x+s*.008,y,z+.003,.011,.0016,.0016,0,-.286*s)
   if(s===1)box(gear,m.chrome,x+.008,y,z+.004,.0016,.012,.0016)
   rail(gear,m.trim,[[s*.033,-.02,-.043],[s*.109,-.008,-.054],[s*.139,.016,f8?-.054:-.04]],.009,13)
  }
 }else if(id==='modely'){
  rail(gear,m.trim,[[-.029,0,-.054],[-.106,-.002,-.067],[-.192,.011,-.063],[-.24,.016,-.061]],.009,18)
  const stalk=steps(17,0,1,t=>{
   const r=.01+.006*(1-t**6)
   const x=-.207-.061*t
   return steps(20,0,2*pi,a=>[x,.015+r*Math.cos(a),-.061+r*1.381*Math.sin(a)])
  })
  loft(gear,m.trim,stalk)
  for(const edge of [stalk[0],stalk.at(-1)])facet(gear,m.trim,edge)
  rail(gear,m.metal,stalk.at(-3),.001,22)
  cyl(gear,m.metal,-.269,.015,-.061,.0078,.0078,.004,0,half)
  for(const s of [-1,1]){
   box(gear,m.chrome,-.228,.015+s*.006,-.038,.012,.00081,.0008)
   for(const dir of [-1,1])box(gear,m.chrome,-.228+s*.005,.015+s*.006+dir*.001,-.038,.003,.001,.0008,0,0,-s*dir*.76)
  }
 }
 bake(gear)
 let number=0,travel=0
 return p=>{
  const active=!!p.seated
  rack.visible=gear.visible=active
  hands(active)
  if(!active)return
  light.cabinNight.value=p.night??0
  light.interiorGlow.value.set(p.ambient??0).multiplyScalar(light.cabinNight.value)
  if(p.car)rack.select(p.car,p)
  if(id==='modely')gear.rotation.z=Math.abs(p.turn)===1?-.081*p.turn:0
  if(gt||f8){
   const k=Number(p.gear)||0
   travel=number&&k&&k!==number?Math.sign(k-number):travel*Math.exp(-(p.dt||0)*18)
   number=k
   gear.rotation.y=-travel*.058
  }
 }
}
