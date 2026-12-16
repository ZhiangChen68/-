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

// Project the long lens across the shut line between the bumper and
// front quarter. Keeping a short list of triangles per column lets us use
// the exact bevelled surface even where it bends around the wheel opening.
export function wrapLamp(panels,side,suv=false){
 const strips=Array.from({length:83},()=>[])
 const column=a=>Math.floor((a+1.853)*80)
 for(const {geometry} of panels){
  const pos=geometry.attributes.position,indices=geometry.index.array
  const point=i=>{
   const x=pos.getX(i)*side,y=pos.getY(i),z=pos.getZ(i)
   return [x+z,y+.28*(z-x),x]
  }
  for(let j=0;j<indices.length;j+=3){
   const [a,b,c]=point(indices[j]),[d,e,f]=point(indices[j+1]),[g,h,i]=point(indices[j+2])
   if(Math.max(b,e,h)<(suv?-.541:-.264)||Math.min(b,e,h)>(suv?.087:.037))continue
   const lo=Math.max(0,column(Math.min(a,d,g))),hi=Math.min(strips.length-1,column(Math.max(a,d,g)))
   const det=(d-a)*(h-b)-(g-a)*(e-b)
   if(lo>hi||Math.abs(det)<1e-11)continue
   const triangle=[a,b,c,(h-b)/det,(a-g)/det,(b-e)/det,(d-a)/det,f-c,i-c]
   for(let k=lo;k<=hi;k++)strips[k].push(triangle)
  }
 }
 return (u,v)=>{
  let depth=-Infinity
  for(const [a,b,c,k,l,m,n,r,t] of strips[column(u)]){
   const y=k*(u-a)+l*(v-b),z=m*(u-a)+n*(v-b)
   if(y>=-.004&&z>=-.004&&y+z<=1.004)depth=Math.max(depth,c+r*y+t*z)
  }
  if(!Number.isFinite(depth))throw Error('Headlamp outside fender at '+u+', '+v)
  return depth
 }
}

export function lampSurface(project,station,s,steps,count=78,bands=22){
 // Fair the reflector across the sharp ridge of the bumper. Curvature
 // changes gradually across the lens, which must stay outside the paint.
 const base=steps(count,0,1,u=>steps(bands,0,1,r=>project(...station(u,r))))
 let outer=base
 for(let k=0;k<16;k++){
  const next=outer.map((row,i)=>row.map((x,j)=>{
   if(!i||i===count)return x
   const avg=(outer[i-1][j]+outer[i+1][j]+row[Math.max(j-1,0)]+row[Math.min(j+1,bands)])*.25
   return Math.max(avg,base[i][j])
  }))
  outer=next
 }
 const optic=(u,r,off)=>{
  const [a,b]=station(u,r)
  const i=Math.min(count-1,Math.floor(u*count)),j=Math.min(bands-1,Math.floor(r*bands))
  const at=row=>row[j]+(row[j+1]-row[j])*(r*bands-j)
  const t=u*count-i,x=at(outer[i])*(1-t)+at(outer[i+1])*t+.66*off,z=a-x
  return [s*x,b+.28*(x-z),z]
 }
 return optic
}
