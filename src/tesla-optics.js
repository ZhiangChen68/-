import {DoubleSide} from 'three'

// The two cars use different headlight housings. Fit each optical element
// to the local coordinates of its own cover, including its curvature.
export function teslaOptics(kit,m){
 const {led,std,steps}=kit
 const smoke=std(0x203857,.26,.113,{side:DoubleSide,transparent:true,opacity:.214,
  envMapIntensity:1.26,depthWrite:false})
 smoke.name='lens cover'
 const near=led(0x16253b,{side:DoubleSide}),far=near.clone()
 near.name='matrix projectors';far.name='high beam projectors'
 function update(light){
  near.color.set(light==='off'?0x14243a:light==='high'?0xffffff:0xc7e3ff)
  far.color.set(light==='high'?0xf5faff:0x14243a)
 }
 function projector(surf,place,high=false){
  // Rounded rectangular mask, bevel, silvered bowl, blue-grey lens and
  // a smaller light source beneath the continuous outer cover.
  const shape=x=>Math.sign(x)*Math.abs(x)**.621
  const ring=(r,d)=>steps(32,0,Math.PI*2,t=>place(r*shape(Math.cos(t)),r*shape(Math.sin(t)),d))
  surf(m.trim,[ring(1.034,.001),ring(1,.008),ring(.96,.011)])
  surf(m.metal,[ring(.96,.011),ring(.841,.0117),ring(.788,.0101)])
  surf(m.chrome,[ring(.791,.01),ring(.738,.0095),ring(.703,.008)])
  surf(m.glass,[ring(.705,.008),ring(.543,.012),ring(.397,.0139)])
  surf(high?far:near,[ring(.397,.0139),ring(.223,.0145),ring(0,.0147)])
 }
 return {smoke,projector,update}
}

// The side camera looks aft. Seat the lens at an angle in a fairing
// which tapers back into the fender ahead of the front door gap.
export function sideRepeater({s,suv,shell,kit,surf,m,silk,line,flank}){
 const {steps,loft,led}=kit
 const z=-1.108,h=suv?.862:.75
 const carrier=steps(40,0,Math.PI,a=>{
  const t=(1-Math.cos(a))/2,top=h+.008+.014*t
  const k=Math.max(0,Math.sin(a))
  const v=.121*k**.676*(1-t)**1.786
  const x=z-.084+.172*t
  const point=(u,d)=>flank(x+.021*u*k*(1-t),top-u*v,d*k**.445-.003)
  return [point(0,0),point(.032,.009),point(.086,.013),point(.168,.014),
   point(.495,.016),point(.815,.013),point(.967,.009),point(1,0)]
 })
 surf(silk,carrier)
 line(m.metal,carrier.slice(1,-7).map(row=>row[2]),.0014,47)
 const [x,y,q]=flank(z-.021,h-.015,.024)
 const ring=(r,d)=>steps(32,0,2*Math.PI,a=>{
  const u=r*Math.cos(a)
  return [x+s*(.765*u+.644*d),y+r*Math.sin(a),q-.644*u+.765*d]
 })
 const base=steps(32,0,2*Math.PI,a=>flank(q-.016+.035*Math.cos(a),y+.022*Math.sin(a),.004))
 surf(silk,[base,ring(.018,-.006),ring(.017,0),ring(.016,.003)])
 surf(m.metal,[ring(.016,.003),ring(.014,.004),ring(.012,.003)])
 surf(m.vent,[ring(.012,.003),ring(.009,.003),ring(.0085,.001)])
 surf(m.glass,[ring(.0085,.001),ring(.006,.003),ring(0,.004)])
 // The side indicator flashes and cancels with its own front/rear pair.
 const guide=carrier.slice(5,-9).map((row,i,rows)=>{
  const u=i/(rows.length-1),r=.00203*Math.max(0,Math.sin(Math.PI*u))**.545
  const [x,y,z]=row[2]
  return [[x+s*.0013,y+r,z],[x+s*.002,y,z],[x+s*.0013,y-r,z]]
 })
 surf(m.glass,guide)
 const lamps=shell.children.find(o=>o.userData.indicator===s)
 const face=guide.map(row=>row.map(([x,y,z])=>[x+s*.0018,y,z]))
 const strip=loft(lamps,led(0xffaf11,{side:DoubleSide}),face)
 strip.name='side indicator'
 return strip
}
