import {ExtrudeGeometry,Shape,Vector2} from 'three'
import {teslaLetters} from './insignia.js'
import {shareEdge} from './automotive.js'

// A common parameterisation joins the front fascia to the two fenders and
// the tailgate to the rear quarters. Lamps and cut lines use the same surface.
// t follows half of a bumper from its centre to the side, d is normal offset.
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(t,1))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const bump=x=>Math.exp(-x*x)

// Interpolate in physical width. The transverse derivative vanishes at the
// middle of the bonnet and the nonuniform station spacing remains intact.
function crownAt(row,x){
 const X=i=>Math.abs(row[i][0])
 const last=row.length-1
 if(x<=0)return row[0]
 if(x>=X(last))return row[last]
 let i=0
 while(i<last-1&&x>X(i+1))i++
 const a=row[i],b=row[i+1]
 const tangent=j=>{
  if(!j)return 0
  const k=Math.min(j+1,last)
  return (row[k][1]-row[j-1][1])/Math.max(.00001,X(k)-X(j-1))
 }
 const span=Math.max(.00001,X(i+1)-X(i))
 const t=clamp((x-X(i))/span)
 const rise=span*t*(1-t)*((1-t)*tangent(i)-t*tangent(i+1))
 return [mix(a[0],b[0],t),mix(a[1],b[1],smooth(t))+rise,mix(a[2],b[2],t)]
}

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
 const across=t=>rear?boundary(crown,byX,t*span):crownAt(crown,t*span)
 const next=rear?null:[...deck(limit+.009),...edges(limit+.009).slice(1,4)]
 const edge=y=>boundary(rim,p=>-p[1],-y)
 const adjacent=edges(limit-sign*.012).slice(3)
 const slope=y=>Math.min(.395,Math.max(.003,(Math.abs(boundary(adjacent,p=>-p[1],-y)[0])-Math.abs(edge(y)[0]))/.012))
 const base=rear?(suv?1.222:1.033):suv?.765:.568
 function top(t){
  const v=rear?t**2*(.326+.674*t*t):suv?t**4*(.123+.877*t*t):t*t*(.243+.757*t**3)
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
   // Turn the upper fascia continuously over the crest. Shape the slight
   // upturn in the body itself to avoid an overlapping spoiler at the corner.
   const drop=top(t)-y
   const edge=(suv?.033:.044)*(1-smooth((drop-.01)/(suv?.063:.052)))
   const curl=.0052*(1-clamp(drop/.009))**2
   return .025+under+(.98-.21*t*t)*(ledge+rise+recess-lip)-(edge-curl)*(1-smooth((t-.58)/.346))
  }
  if(!suv){
   // One moulded crease runs out towards the wheel. Recess the lower
   // opening behind the grille and taper it to zero at the outer lip.
   const belt=.316+.087*t**4,v=y-belt
   const taper=.036*(1-smooth((y-.358)/.218))*(1-t**4)
   const shut=.008*smooth((y-.486)/.094)*(1-t**5)
   const turn=.056*(1-smooth((y-.134)/.14))
   const lip=.031*bump(v/(v<0?.037:.06))+.018*bump((y-.176)/.037)
   const fold=.006*bump((v-.064)/.034)
   const inside=(1-smooth((t-.461)/.138))*smooth((y-.171)/.056)*(1-smooth((y-.246)/.045))
   return .015+taper+turn+fold-shut+.029*inside-lip
  }
  // A straight crease separates the tall upper fascia and the return
  // over the air dam. Keep this in the skin all the way to the corner.
  const ridge=.433+.032*t**5,v=y-ridge
  const lower=.049*(1-smooth((y-floor)/.128))
  const a=clamp(Math.abs(v)/(v>0?.104:.059))
  const lip=.032*(1-a)**1.32*(1-.309*t*t)
  const upright=.011*bump((v-.079)/.101)
  const sill=.035*bump((y-.231)/.032)
  const under=.035*(1-smooth((t-.474)/.198))*smooth((y-.235)/.041)*(1-smooth((y-.341)/.057))
  const upper=Math.max(0,y-.605)
  return .032+.34*upper*upper+lower+upright+under-lip-sill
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
  const delta=rear?(suv?.002:.004):.013-.011*valley
  // Continue the lid tangent past the last fascia row. In a grazing
  // reflection even a one-degree change shows as a bright horizontal band.
  let y=mix(p[1],q[1],v)+d+arch*delta
  if(!rear&&q[2]-p[2]>.002){
   const step=.009/(q[2]-p[2])
   const dy=(crownAt(next,Math.abs(q[0]+(q[0]-p[0])*step))[1]-q[1])/step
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
 if(rear)ys.push(.002,.005,.009,.013,.024,.029,.042,.062)
 for(const p of rim){
  const t=(high-p[1])/(high-low)
  if(t>0&&t<1&&!ys.some(v=>Math.abs(t-v)<.0015))ys.push(t)
 }
 ys.sort((a,b)=>a-b)
 let bonnet=hood
 const face=ts.map(t=>ys.map(v=>at(t,mix(top(t),low,v))))
 const bumper=surf(m.paint,face)
 bumper.userData.columns=ys.length
 const {sideskin}=ctx
 const sideBase=rear?sideskin.geometry.attributes.position.count-panel.length:0
 shareEdge(sideskin,rim.map((_,i)=>sideBase+3+i),bumper,
  ys.map((_,i)=>(ts.length-1)*ys.length+i))
 if(rear){
  const cover=surf(m.paint,ts.map(t=>kit.steps(20,0,1,v=>hood(t,v))))
  cover.userData.columns=21
  shareEdge(bumper,ts.map((_,i)=>i*ys.length),cover,ts.map((_,i)=>i*21))
 }
 else{
  const side=sideLine
  // Subdivide at the actual shut line, retaining the crease that flows into
  // the front quarter. Both surfaces include the same boundary positions.
  const cap=[],flanks=[]
  const end=byX(crown[12])
  const distances=[...kit.steps(30,join,end,x=>x),...crown.slice(13).map(byX)]
  // The section beneath the light and the section up to the windscreen
  // now form a single moving panel. Both sides have the same edge knots.
  for(let i=0;i<30;i++){
   const v=i/30,split=side(v)
   cap.push(kit.steps(48,0,split,t=>hood(t,v)))
   flanks.push(distances.map((x,k)=>{
    const a=mix(k/(distances.length-1),(x-join)/(span-join),smooth(v))
    return hood(mix(split,1,a),v)
   }))
  }
  for(const row of ctx.fore){
   const a=byX(row[7])
   cap.push(kit.steps(48,0,a,x=>crownAt(row,x)))
   // The rear portion ends at the sill. Continue the last three columns
   // only over the front corner, where they join the side's shoulder.
   if(row===ctx.fore[0])flanks.push([...kit.steps(30,join,end,x=>crownAt(crown,x)),...crown.slice(13)])
  }
  // Fair the crown from the curved leading edge all the way to the
  // windscreen. Leave the outer fold on its exact fender coordinates.
  const front=cap[0],backEdge=cap.at(-1)
  const fair=(p,u)=>{
   const first=boundary(front,byX,u*tip)
   const last=boundary(backEdge,byX,u*byX(backEdge.at(-1)))
   const f=clamp((p[2]-first[2])/(last[2]-first[2]))
   const k=suv?.674:.697,n=suv?3.106:2.723
   const progress=k*(1-(1-f)**n)+(1-k)*f
   const y=mix(first[1],last[1],progress)-.011*f*(1-f)*u**2
   return [p[0],mix(y,p[1],smooth((u-.708)/.292)),p[2]]
  }
  for(const row of cap.slice(1,-1)){
   const w=byX(row.at(-1))
   for(let j=0;j<row.length-1;j++)row[j]=fair(row[j],byX(row[j])/w)
  }
  bonnet=(t,v,d=0)=>{
   const split=side(v)
   if(t>=split)return hood(t,v,d)
   const p=hood(t,v)
   const q=fair(p,byX(p)/byX(hood(split,v)))
   q[1]+=d
   return q
  }
  const wing=ctx.fore.map(row=>kit.steps(30,byX(row[7]),byX(row[12]),x=>crownAt(row,x)))
  const back=surf(m.paint,wing)
  back.userData.columns=31
  const corner=surf(m.paint,flanks)
  corner.userData.columns=distances.length
  shareEdge(back,wing[0].map((_,i)=>i),corner,wing[0].map((_,i)=>i+(flanks.length-1)*distances.length))
  ctx.storage.skin(cap,s)
  ctx.lightPanels=[bumper,corner,back,sideskin]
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
 return {at,hood:bonnet,top,side,limit,sideLine}
}

// Run the lower trim from the centre of each bumper all the way around to
// the wheel opening. The side and end now meet on one cross-section, even
// after the underbody rises and the feet of the arches roll inwards.
export function bumperTrim(ctx,section,wheel,rear){
 const {suv,surf,floor,kit:{facet,steps},shell,m}=ctx
 const {limit,at,side}=section,tall=rear&&suv
 const lip=t=>rear?(suv?.584+.031*t**4:.166+.036*t**5):
  suv?.227+.018*t**4:.189+.013*t**6
 const width=tall?17:4
 function row(h,offset,sideWeight){
  const f=h-floor
  const bulge=tall?.016:.009
  return [
   offset(h+.001,-.009),offset(h,.002),
   ...steps(width,0,1,u=>{
    const y=h-.004-u*(f-.013)
    const d=.006+bulge*Math.sin(Math.PI*(u*.852+.049))
    return offset(y,d+sideWeight*.002)
   }),
   offset(floor+.002,.005),offset(floor-.003,-.012),
   offset(floor-.003,-.074),offset(floor+.001,-.147)
  ]
 }
 const end=steps(58,0,1,t=>{
  const w=smooth((t-.75)/.25)
  return row(lip(t),(y,d)=>{
   const p=at(t,y,d)
   if(w){
    const q=at(t,y)
    p[0]=mix(p[0],q[0]+Math.sign(p[0])*d,w)
    p[2]=mix(p[2],q[2],w)
   }
   return p
  },w)
 })
 const flank=steps(31,0,1,t=>{
  const z=mix(limit,wheel,t)
  const h=mix(lip(1),tall?.551:floor+(suv?.091:.071),smooth(t))
  return row(h,(y,d)=>side(z,y,d+.005*smooth((t-.543)/.457)),1)
 })
 const rows=[...end,...flank.slice(1)]
 const mesh=surf(m.trim,rows)
 mesh.userData.columns=rows[0].length
 facet(shell,m.trim,rows.at(-1))
}

// Both plate carriers have flat, rolled lips. Each rear surface follows the
// crease in its own bumper, including the curved recess under the boot lid.
export function plateMount(ctx,section,rear){
 const {shell,suv,m,kit:{badge,steps,loft}}=ctx
 const sign=rear?1:-1
 const z=rear?(suv?2.399:2.259):suv?-2.399:-2.36
 const h=rear?(suv?.397:.705):suv?.462:.386
 const w=rear&&suv?.458:.447
 const shape=(x,y)=>[
  [x*.98,h+y*.96,section.at(Math.abs(x*.98),h+y*.96,-.009)[2]],
  [x,h+y,z-sign*.004],[x*.995,h+y*.98,z-sign*.001],
  [x*.981,h+y*.953,z],[x*.84,h+y*.83,z],[x*.62,h+y*.51,z],
  [0,h,z]
 ]
 const rim=[0,1,2,3].flatMap(i=>steps(7,0,Math.PI/2,t=>{
  const a=t+i*Math.PI/2
  const x=(i===0||i===3?w/2:-w/2)+.008*Math.cos(a)
  const y=(i<2?.066:-.066)+.008*Math.sin(a)
  return shape(x,y)
 }))
 loft(shell,m.vent,[...rim,rim[0]])
 const id=rear?(suv?'P J   •   M Y':'P J   •   M 3'):suv?'沪A·D25907':'沪A·D38013'
 const plate=badge(shell,0,h,z+sign*.001,w,.132,id,'#a9deb9','#162634',rear?0:Math.PI)
 plate.name=rear?'license':'frontLicense'
}

// Follow the local slope of the tailgate at every vertex, including the
// bevel. The wordmark keeps the same letter forms as the steering wheel.
export function rearLetters(ctx,section,base,offset){
 const {suv,shell,m,kit:{mesh}}=ctx
 const w=suv?.117:.114
 const lettering=m.chrome.clone()
 lettering.color.set(suv?0x989ea7:0xc6cad1)
 lettering.roughness=.234;lettering.metalness=.69
 lettering.name='rear lettering'
 for(const [i,pieces] of teslaLetters.entries())for(const points of pieces){
  const shape=new Shape(points.map(([x,y])=>new Vector2((x-10)*.00196,(y-8.5)*.00168)))
  const g=new ExtrudeGeometry(shape,{depth:.0027,bevelEnabled:true,bevelSize:.00045,bevelThickness:.0006,bevelSegments:2})
  const p=g.attributes.position
  for(let j=0;j<p.count;j++){
   const x=p.getX(j)+(i-2)*w,y=base+p.getY(j)
   const [a,,z]=section.at(Math.abs(x),y,offset(y)+p.getZ(j))
   p.setXYZ(j,Math.sign(x)*Math.abs(a),y,z)
  }
  g.computeVertexNormals()
  mesh(shell,g,lettering)
 }
}
