import * as T from 'three'
import {windscreenBase} from './wiper-rig.js'

const mix=(a,b,t)=>a+(b-a)*t
const sides=[-1,1]

// A curved crash pad runs up to the underside of the wiper trough.
// End the defroster slots before the trim curves up to the A pillars.
export function dashPad(frame,id,cabin,kit,dash,surface,black,seam){
 const {loft,rail,steps,facet}=kit
 const {height,width,edge}=windscreenBase(frame,id)
 const rows=dash.map(row=>{
  const [x,y,d]=row[3]
  const k=Math.abs(x),u=Math.min(width,k)
  const end=T.MathUtils.smoothstep(k,width,.794)
  const z=Math.min(d-.019,edge(u)-.01+end*.056)
  const h=height(u,edge(u))-.009-end*.036
  const cross=(t,dy=0)=>[x,mix(h,y,t)+dy,z+(d-z)*t]
  return [cross(.01,-.067),cross(0,-.014),cross(.013,-.004),cross(.033),
   cross(.058,.0007),cross(.207,.0048),cross(.335,.0066),cross(.535,.0054),cross(.779,.005),row[3]]
 })
 loft(cabin,surface,rows)
 for(const row of [rows[0],rows.at(-1)])facet(cabin,black,[...row,[row[0][0],row[0][1]-.089,row.at(-1)[2]]])
 loft(cabin,black,rows.map(a=>a.slice(1,4).map(([x,y,z])=>[x,y+.002,z])))
 rail(cabin,black,rows.map(a=>a[4]),.0034,72)
 // Recessed air slots with a divider and a dozen moulded guide fins.
 for(const sign of sides){
  const slot=rows.filter(r=>r[3][0]*sign>.052&&r[3][0]*sign<width-.105)
  const pos=(r,t,h=.001)=>r[5].map((v,i)=>mix(v,r[6][i],t)+(i===1?h:0))
  loft(cabin,black,slot.map((r,i)=>{
   const e=(i===0||i===slot.length-1)?.386:0
   return [pos(r,e),pos(r,1-e)]
  }))
  for(const t of [.035,.51,.965])rail(cabin,t===.51?surface:black,slot.map(r=>pos(r,t,.0014)),.0016,24)
  for(const r of slot.slice(1,-1))rail(cabin,surface,[pos(r,.014,.0016),pos(r,.985,.0016)],.0015,3)
 }
 const welt=rows.map(r=>r[9])
 rail(cabin,surface,welt,.0035,66)
 rail(cabin,seam,welt.map(([x,y,z])=>[x,y+.0035,z-.0019]),.00079,66)
}

// Bond a flared sensor housing to the glazing at the stalk. The width and
// the rise both follow the curvature measured on the finished glass.
export function mirrorBase(cabin,pane,kit,id,z,y,housing,seal){
 const {steps,loft,facet,rail}=kit
 const tesla=id==='model3'||id==='modely'
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
 const length=tesla?.306:.151
 const section=steps(17,0,1,t=>{
  const w=tesla?.086+.028*(1-t)**3-.039*t:.038+.021*(1-t)**3+.009*t**2
  const d=z-.049+t*length
  ray.ray.origin.set(w*.79,2.65,d)
  const high=(ray.intersectObjects(pane,false)[0]?.point.y??(y+.032+(d-z)*.53))-.008
  const r=tesla?.019+.034*Math.sin(t*Math.PI)**.68:.022+.012*(1-t)**2
  const bottom=high-r
  return [[-w,high,d],[-w+.001,bottom+.008,d],[-w+.009,bottom,d],[-w*.56,bottom-.004,d],
   [0,bottom-.006,d],[w*.56,bottom-.004,d],[w-.009,bottom,d],[w-.001,bottom+.008,d],[w,high,d]]
 })
 loft(cabin,housing,section)
 for(const line of [section[0],section.at(-1)])facet(cabin,seal,line)
 for(const j of [0,8])rail(cabin,seal,section.map(r=>r[j]),.003,23)
 rail(cabin,seal,section[0],.0023,12)
 // Lower face of the mount. The stalk passes through its cushion.
 const contact=section[tesla?3:6][4][1]
 kit.pod(cabin,housing,0,(contact+y)/2,z,.035,.015+Math.abs(contact-y)/2,.021)
}
