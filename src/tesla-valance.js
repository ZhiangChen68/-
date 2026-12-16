// The surround, lower diffuser and each inset reflector roll around the
// same physical bumper. Return every exposed edge into the black cladding.
export function rearValance({tail,suv,kit,m,silk,reflector,charge,surf,line}){
 const {steps}=kit
 const width=suv?.876:.855
 const h=t=>suv?.519-.308*(t/width)**8:.351-.18*(t/width)**8
 const low=suv?.178:.139
 const at=(t,y,d)=>tail.at(t,y,suv?d:d+.0085*(1-(t/width)**8))
 const band=steps(69,0,width,t=>{
  const a=h(t),f=(a-low)/(h(0)-low),q=1-(t/width)**15
  const ledge=(drop,d)=>at(t,a-drop*f,d*q)
  return [ledge(0,-.002),ledge(.002,.009),ledge(.007,.02),ledge(.014,.024),
   ledge(.021,.024),ledge(.03,.019),ledge(.033,.017),ledge(.039,.021),
   at(t,low+(a-low)*.536,.022*q),at(t,low+(a-low)*.4,.023*q),
   at(t,low+(a-low)*.174,.023*q),at(t,low+.003,.018*q),at(t,low,-.034)]
 })
 surf(m.trim,band.map(row=>row.slice(0,5)))
 surf(m.metal,band.map(row=>row.slice(4,6)))
 surf(m.vent,band.map(row=>row.slice(5)))
 line(m.metal,band.slice(0,-3).map(r=>r[3]),.0024)
 // A second, narrower form rolls back under the bumper. Close the end
 // with a taper instead of a separate plate parallel to the ground.
 const base=steps(62,0,1,u=>{
  const t=(suv?.764:.732)*u,y=suv?.305:.238
  const f=1-u**9
  const p=(v,d)=>at(t,low+(y-low)*v*f,.015+d*f)
  return [p(1,.003),p(.97,.014),p(.91,.023),p(.843,.022),p(.76,.015),
   p(.694,.016),p(.59,.023),p(.31,.019),p(.107,.009),p(0,-.079)]
 })
 surf(silk,base)
 line(charge,base.slice(0,-6).map(a=>a[3]),.0055)
 const start=suv?.493:.446,end=suv?.708:.696
 const housing=steps(48,0,Math.PI,a=>{
  const u=.5-.5*Math.cos(a),t=start+(end-start)*u
  const k=Math.max(0,Math.min(1,Math.sin(a)*3.976))**.6
  const centre=h(t)-(suv?.084:.048)*(1-.38*u**4)
  const r=k*(suv?.0163:.0147)*(1-.296*u**2)
  const p=(height,d)=>at(t,centre+height*r,.01+k*d)
  // Both rolled ends of the polycarbonate lens converge with the seat.
  return [p(1.54,-.014),p(1.536,.017),p(1.296,.02),p(1.113,.018),
   p(.963,.018),p(.798,.0223),p(.55,.024),p(.452,.0248),p(.211,.025),
   p(.121,.0246),p(-.133,.0251),p(-.178,.0246),p(-.587,.0241),p(-.84,.022),
   p(-1,.018),p(-1.334,.02),p(-1.61,.015),p(-1.61,-.014)]
 })
 surf(m.trim,housing.map(row=>row.slice(0,5)))
 surf(m.trim,housing.map(row=>row.slice(14)))
 surf(reflector,housing.map(row=>row.slice(4,15)))
}
