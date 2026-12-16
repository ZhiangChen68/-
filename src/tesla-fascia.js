// A common parameterisation joins the front fascia to the two fenders and
// the tailgate to the rear quarters. Lamps and cut lines use the same surface.
// t follows half of a bumper from its centre to the side, d is normal offset.
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(t,1))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const bump=x=>Math.exp(-x*x)

export function fascia(ctx,rear){
 const {suv,edges,s,frontCut,rearCut,deck,pt,kit,surf,m,floor}=ctx
 const sign=rear?1:-1,limit=rear?rearCut:frontCut
 const halfLength=(suv?2.3985:2.36)
 const panel=edges(limit),crown=[...deck(limit),...panel.slice(1,4)]
 // The very end of each surface shares the side panel's existing knots.
 const start=panel[3],low=floor+.007,high=start[1],span=Math.abs(start[0])
 const rim=panel.slice(3)
 const boundary=(a,which,v)=>{
  let k=1
  while(k<a.length-1&&which(a[k])<v)k++
  const p=a[k-1],q=a[k]
  const t=clamp((v-which(p))/Math.max(.000001,which(q)-which(p)))
  return p.map((x,i)=>mix(x,q[i],t))
 }
 const byX=p=>Math.abs(p[0])
 const across=t=>boundary(crown,byX,t*span)
 const next=rear?null:[...deck(limit+.009),...edges(limit+.009).slice(1,4)]
 const edge=y=>boundary(rim,p=>-p[1],-y)
 const adjacent=edges(limit-sign*.012).slice(3)
 const slope=y=>Math.min(.395,Math.max(.003,(Math.abs(boundary(adjacent,p=>-p[1],-y)[0])-Math.abs(edge(y)[0]))/.012))
 const base=rear?(suv?1.225:1.035):suv?.769:.602
 function top(t){
  const v=rear?t**2*(.326+.674*t*t):t*t*(.337+.663*t*t)
  const crest=rear?.008*bump((t-.77)/.165):.007*bump((t-.78)/.171)
  return mix(base,high,v)+crest*(1-t**12)
 }
 function roll(t,y){
  // Sections of the bumper at the number plate, the lower intake and the
  // boot recess. A small undercut gives the deck lid its overhanging lip.
  if(rear){
   const step=suv?.568:.51
   const under=(suv?.093:.077)*(1-smooth((y-low)/.247))
   const ledge=(suv?.045:.069)*smooth((y-step+.034)/.11)
   const rise=smooth((y-step+.043)/(suv?.501:.441))*(suv?.088:.046)
   const recess=(suv?.009:.024)*bump((y-(suv?.765:.697))/.153)*(1-smooth((t-.286)/.48))
   const lip=(suv?.017:.038)*smooth((y-(suv?1.087:.946))/.115)
   return .025+under+(.98-.21*t*t)*(ledge+rise+recess-lip)
  }
  const plate=suv?.47:.392
  const crease=.018*bump((y-(plate+.017))/.067)*(1-t**4)
  const lip=.021*bump((y-(suv?.39:.316))/.065)
  const lower=.062*(1-smooth((y-floor)/.199))
  const upper=Math.max(0,y-(suv?.616:.467))
  return .032+.32*upper*upper+lower+crease-lip
 }
 function at(t,y,d=0){
  const u=clamp((t-.6)/.4)
  const w=Math.abs(edge(y)[0])
  const x=t<.6?t:.6+.4*u+(3*(w-.6)-.8)*u*u+(.4-2*(w-.6))*u**3
  const bend=(rear?.1:.118)*x*x+(rear?.061:.054)*x**4
  const depth=mix(halfLength-bend-roll(t,y),Math.abs(limit),u**2.41)
  // Match the slope of the fender at the join, including the rolled sill.
  const tangent=u>0?slope(y):0
  const blend=smooth((u-.36)/.64)
  const width=x-(depth-Math.abs(limit))*tangent*blend
  const outward=.124*t+1.447*u**2-Math.atan(tangent)*blend
  return pt(width+Math.sin(outward)*d,y,sign*(depth+Math.cos(outward)*d))
 }
 function hood(t,v,d=0){
  const p=at(t,top(t)),q=across(t)
  const arch=Math.sin(Math.PI*v)*(1-t**3)
  const valley=bump((t-.606)/.09)
  const delta=rear?(suv?.008:.011):.013-.011*valley
  // Continue the lid tangent past the last fascia row. In a grazing
  // reflection even a one-degree change shows as a bright horizontal band.
  let y=mix(p[1],q[1],v)+d+arch*delta
  if(!rear&&q[2]-p[2]>.002){
   const step=.009/(q[2]-p[2])
   const dy=(boundary(next,byX,Math.abs(q[0]+(q[0]-p[0])*step))[1]-q[1])/step
   const slope=q[1]-p[1]-Math.PI*(1-t**3)*delta
   y+=v*v*(v-1)*(dy-slope)*(1-smooth((t-.86)/.14))
  }
  return [mix(p[0],q[0],v),y,mix(p[2],q[2],v)]
 }
 // Constrain the shut line in physical space, independent of the raised
 // shoulders and shrinking width of the horizontal bonnet sections.
 const lead=suv?.574:.432,tip=Math.abs(hood(lead,0)[0]),join=Math.abs(crown[7][0])
 const rate=rear?0:(Math.abs(deck(limit+.012)[7][0])-join)/.012
 const pitch=rate*(limit-hood(join/span,0)[2])
 const sideLine=v=>{
  const width=mix(tip,join,v)+(join-tip-pitch)*v*(1-v)
  let t=mix(lead,join/span,v)
  for(let j=0;j<3;j++)t+=(width-Math.abs(hood(t,v)[0]))/mix(1,span,v)
  return t
 }
 const ts=kit.steps(62,0,1,t=>t)
 for(const p of crown){
  const t=Math.abs(p[0])/span
  if(t>0&&t<1&&!ts.some(v=>Math.abs(t-v)<.0012))ts.push(t)
 }
 ts.sort((a,b)=>a-b)
 // Common section indices avoid a T-junction between the curved shoulder and
 // the wing. Vertical spacing is kept smooth to prevent specular striping.
 const ys=kit.steps(56,0,1,t=>t)
 for(const p of rim){
  const t=(high-p[1])/(high-low)
  if(t>0&&t<1&&!ys.some(v=>Math.abs(t-v)<.0015))ys.push(t)
 }
 ys.sort((a,b)=>a-b)
 const face=ts.map(t=>ys.map(v=>at(t,mix(top(t),low,v))))
 surf(m.paint,face).userData.columns=ys.length
 if(rear)surf(m.paint,ts.map(t=>kit.steps(16,0,1,v=>hood(t,v))))
 else{
  const side=sideLine
  // Subdivide at the actual shut line, retaining the crease that flows into
  // the front quarter. Both surfaces include the same boundary positions.
  const cap=kit.steps(28,0,1,v=>kit.steps(39,0,side(v),t=>hood(t,v)))
  const flanks=kit.steps(28,0,1,v=>kit.steps(38,side(v),1,t=>hood(t,v)))
  ctx.storage.skin(cap,s)
  surf(m.paint,flanks)
 }
 // The base returns underneath the body and terminates at the rocker.
 surf(m.trim,ts.map(t=>{
  const [x,y,z]=at(t,low)
  return [[x,y,z],[x-s*.007*t,y-.009,z-sign*.023],[x*.936,y-.005,z-sign*.106],[x*.831,y+.015,limit]]
 }))
 const side=(z,y,d=0)=>{
  const [x]=boundary(edges(z).slice(3),p=>-p[1],-y)
  return [x+s*d,y,z]
 }
 return {at,hood,top,side,limit,sideLine}
}
