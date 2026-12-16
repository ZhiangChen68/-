// Stations around half of the luggage opening, starting at the centre of
// the header. The first point is on the body, the second under the seal.
// They follow the edge of the actual outer panels rather than a flat ring.
const hatch=[
 [0,1.585,.905, 0,1.498,.981],
 [.34,1.578,.905, .33,1.485,.975],
 [.598,1.56,.905, .522,1.458,.994],
 [.657,1.555,.905, .571,1.438,1.046],
 [.658,1.519,1.103, .589,1.389,1.181],
 [.658,1.474,1.273, .598,1.324,1.349],
 [.659,1.418,1.448, .597,1.28,1.497],
 [.68,1.374,1.555, .596,1.25,1.609],
 [.708,1.325,1.635, .595,1.215,1.707],
 [.743,1.284,1.711, .594,1.184,1.796],
 [.775,1.227,1.78, .596,1.143,1.865],
 [.819,1.183,1.875, .61,1.104,1.937],
 [.854,1.164,1.982, .627,1.062,1.986],
 [.872,1.131,2.12, .635,1.032,2.029],
 [.872,1.061,2.149, .637,.998,2.058],
 [.872,1.004,2.149, .631,.963,2.082],
 [.783,.985,2.172, .625,.919,2.108],
 [.739,.969,2.185, .618,.886,2.128],
 [.739,.867,2.2, .611,.834,2.146],
 [.739,.741,2.224, .599,.755,2.175],
 [.731,.646,2.245, .579,.686,2.199],
 [.707,.611,2.266, .55,.647,2.208],
 [.672,.591,2.289, .509,.625,2.226],
 [.551,.591,2.311, .435,.615,2.24],
 [.313,.591,2.334, .28,.61,2.251],
 [0,.591,2.344, 0,.608,2.253]
]
const sedan=[
 [0,1.092,1.844, 0,1.009,1.898],
 [.274,1.086,1.844, .29,1.005,1.894],
 [.478,1.074,1.844, .431,.989,1.886],
 [.576,1.064,1.844, .484,.959,1.885],
 [.598,1.092,1.772, .529,.946,1.872],
 [.616,1.132,1.664, .563,.973,1.778],
 [.646,1.17,1.507, .618,1.037,1.634],
 [.691,1.156,1.501, .651,1.041,1.606],
 [.71,1.124,1.532, .678,1.026,1.626],
 [.755,1.109,1.6, .686,1.014,1.697],
 [.799,1.08,1.714, .682,.985,1.806],
 [.832,1.061,1.812, .681,.939,1.932],
 [.863,1.031,1.884, .674,.914,2.041],
 [.863,1.005,1.98, .65,.881,2.082],
 [.863,.991,2.043, .614,.865,2.097],
 [.863,.919,2.097, .579,.836,2.111],
 [.853,.836,2.107, .531,.819,2.117],
 [.713,.828,2.166, .503,.804,2.122],
 [.563,.819,2.192, .471,.779,2.128],
 [.524,.777,2.198, .459,.749,2.14],
 [.524,.72,2.202, .449,.709,2.147],
 [.516,.662,2.211, .439,.666,2.153],
 [.483,.634,2.218, .422,.641,2.16],
 [.435,.598,2.228, .378,.621,2.172],
 [.292,.598,2.236, .282,.615,2.173],
 [0,.598,2.242, 0,.615,2.177]
]
const blend=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t)
export function luggageRim(fixed,moving,m,kit,suv,trim){
 const {steps,sample,loft,rail}=kit
 const {rubber,inner,satin}=trim
 const path=(suv?hatch:sedan).map((a,i)=>[i,...a])
 for(const side of [-1,1]){
  const rows=steps(147,0,path.length-1,t=>{
   let [,x,y,z,w,h,d]=sample(path,t)
   if(!suv&&t>2&&t<18){
    // The glass and gooseneck brackets extend ahead of the aperture.
    // The rubber follows the smaller opening behind the parcel shelf.
    ;[,w,h,d]=sample([[2,.431,.989,1.886],[4,.482,.973,1.914],
     [7,.507,.952,1.958],[11,.523,.931,2.004],[15,.523,.876,2.076],
     [18,.471,.779,2.128]],t)
   }
   const edge=[side*x,y,z],seal=[side*w,h,d]
   const u=suv?Math.min(1,Math.max(0,(t-11)/4)):Math.min(1,Math.max(0,(t-9)/6))
   const low=Math.max(0,(t-21)/4)
   const land=[side*(x-.004*Math.min(1,x*4)),y-.006*(1-u),z-.008*u]
   const inside=[side*w,h-.022,d-.044]
   const channel=[side*(w+.046*Math.min(1,w*3)),h+.007,d-.013]
   const apron=[side*(w+.078*Math.min(1,w*3)),h-.058-.037*low,d-.168]
   const under=[side*(x-.013*Math.min(1,x*4)),y-.032*(1-u),z-.029*u]
   const field=[side*x*.935,y-.048*(1-u)+.029*low,z-.053*u]
   return {edge,seal,land,under,inside,apron,channel,field}
  })
  const surface=(group,mat,fn)=>loft(group,mat,rows.map(fn),side===-1)
  // Behind the lamps the painted skin ends on the outer edge of an
  // injection-moulded housing. Avoid fanning a glossy panel across it.
  const start=suv?69:32,stop=suv?102:106
  const strip=(mat,section)=>loft(fixed,mat,section.map(r=>[
   r.edge,r.land,blend(r.land,r.channel,.28),r.channel
  ]),side===-1)
  strip(m.paint,rows.slice(0,start+1))
  strip(satin,rows.slice(start,stop+1))
  strip(m.paint,rows.slice(stop))
  rail(fixed,rubber,rows.slice(start,stop+1).map(r=>r.land),.0054,59)
  surface(fixed,satin,r=>[r.channel,r.seal,r.inside,r.apron])
  surface(moving,m.paint,r=>[r.edge,r.under])
  surface(moving,inner,r=>[r.under,r.field])
  rail(fixed,rubber,rows.map(r=>r.seal),.0145,159)
  rail(fixed,inner,rows.map(r=>r.inside),.012,156)
  rail(moving,rubber,rows.map(r=>r.under),.007,156)
 }
}

// Moulded inner panel, latch housing, power switch and finger recess.
// Use the underside of the lid as the reference, away from the weather seal.
export function hatchTrim(moving,m,kit,suv,trim){
 const {rail,loft,box,steps,pod,cyl,hoop,led}=kit
 const {rubber,inner,carpet,satin}=trim,pi=Math.PI
 const y0=.623,top=suv?1.136:.951
 const edge=suv?.632:.403
 const face=(x,y,h=0)=>{
  const u=(y-y0)/(top-y0)
  const z=(suv?2.257:2.159)-(suv?.115:.062)*u-.152*x*x
  return [x,y,z-h]
 }
 const panel=steps(47,0,1,k=>{
  const y=y0+(top-y0)*k
  const d=Math.sin(k*pi)**.47
  const q=suv?.693:.764
  const w=edge-.042*(1-d)+(q-edge)*Math.min(1,Math.max(0,(k-.61)*4.2))
  const r=.032*d
  return [face(-w-.003,y,-.049),face(-w,y),face(-w+.012,y,.011),face(-w+.031,y,r),
   ...steps(29,-w+.035,w-.035,x=>face(x,y,r+.006*(1-x*x))),
   face(w-.031,y,r),face(w-.012,y,.011),face(w,y),face(w+.003,y,-.049)]
 })
 loft(moving,satin,panel)
 for(const row of [panel[0],panel.at(-1)]){
  loft(moving,satin,row.map(([x,y,z])=>[[x,y,z],[x,y-.007,z+.024],[x,y-.016,z+.067]]))
 }
 // Upholstered pad and two shallow stiffening ribs around the trim.
 loft(moving,carpet,steps(18,.231,.849,t=>{
  const y=y0+(top-y0)*t,w=(edge-.053)*(.948+.052*Math.sin(t*pi))
  return steps(19,-w,w,x=>face(x,y,.045-.004*x*x))
 }))
 for(const side of [-1,1]){
  rail(moving,trim.rail,panel.slice(4,-3).map(row=>row[side===1?row.length-4:3]),.0031,51)
  const [x,y,z]=face(side*(edge-.061),y0+.041,.035)
  pod(moving,rubber,x,y,z,.016,.018,.012)
  pod(moving,satin,x,y,z-.01,.012,.014,.006)
  // A continuous trim rail follows the rising glass or the sedan's arms.
  const outer=suv?hatch:sedan
  const radius=outer.map((a,i)=>[i,...a])
  const rails=steps(88,suv?1.91:3.12,suv?14:13,t=>{
   const [,x,y,z]=kit.sample(radius,t)
   const w=suv?Math.max(.028,Math.min(.078,x-.594)):.024
   const p=(d,h)=>[side*(x-d),y-h,z]
   return [p(.006,.02),p(.012,.039),p(w*.69,.052),p(w,.048),p(w+.008,.014)]
  })
  loft(moving,satin,rails)
  rail(moving,inner,rails.map(row=>row[2]),.006,94)
 }
 const bridge=steps(46,-1,1,u=>{
  const x=u*(suv?.642:.611),y=top-.027*u*u,z=suv?2.11:1.844
  return [[x,y+.043,z],[x,y,z-.016],[x,y-.035,z+.016],face(x,top-.028,.031),face(x,top,.015)]
 })
 loft(moving,satin,bridge)
 rail(moving,inner,bridge.map(row=>row[1]),.007,52)
 const d=suv?2.218:2.119
 box(moving,inner,0,.647,d,.136,.09,.061,.145)
 box(moving,rubber,0,.622,d-.024,.085,.053,.033)
 box(moving,trim.rail,0,.614,d-.042,.051,.037,.012)
 box(moving,rubber,0,.606,d-.048,.021,.025,.009)
 const sw=suv?.368:.251
 const [x,y,z]=face(sw,.673,.044)
 cyl(moving,rubber,x,y,z,.031,.031,.017,pi/2)
 cyl(moving,satin,x,y,z-.011,.025,.027,.01,pi/2)
 hoop(moving,inner,x,y,z-.016,.024,.0022)
 const icon=led(0xe5edf0)
 rail(moving,icon,[[-.014,.001],[-.01,.004],[.008,.004],[.014,.001],[.012,-.004],[-.013,-.004]]
  .map(([a,b])=>[x+a,y+b,z-.017]),.0011,14)
 rail(moving,icon,[[x-.01,y+.005,z-.017],[x-.013,y+.009,z-.017],[x-.018,y+.01,z-.017]],.0012,9)
 const handle=steps(37,0,2*pi,t=>{
  const a=Math.cos(t),b=Math.sin(t)
  const xp=-sw+.069*Math.sign(a)*Math.abs(a)**.39,yp=.674+.022*Math.sign(b)*Math.abs(b)**.44
  const pt=(k,h)=>face(-sw+(xp+sw)*k,.674+(yp-.674)*k,h)
  return [pt(1.053,.036),pt(1,.05),pt(.895,.053),pt(.797,.046),pt(0,.042)]
 })
 loft(moving,rubber,handle)
 rail(moving,satin,handle.map(row=>row[2]),.003,48)
}

export function mountBrackets(fixed,moving,m,kit,suv,trim,pivot,foot,eye){
 const {box,cyl,rail,loft,steps}=kit
 for(const side of [-1,1]){
  const at=(x,y,z)=>[side*x,y,z]
  const cross=(group,material,x,y,z,r,h)=>cyl(group,material,side*x,y,z,r,r,h,0,Math.PI/2,20)
  const [x,y,z]=foot,[a,b,c]=eye,[,h,d]=pivot
  const w=suv?.576:.664
  box(fixed,trim.satin,...at(x,y,z),.052,.057,.078,suv?.286:-.29)
  cross(fixed,m.metal,x,y,z,.018,.066)
  box(moving,trim.satin,...at(a,b+.008,c),.046,.035,.106,.296)
  cross(moving,m.metal,a,b,c,.017,.064)
  // A hinge pin at the actual axis, with a fixed clevis and a moving leaf.
  for(const sign of [-1,1]){
   box(fixed,trim.rail,...at(w+sign*.017,h-.012,d),.009,.054,.073,.21)
  }
  cross(fixed,m.chrome,w,h,d,.012,.052)
  cross(moving,trim.inner,w,h,d,.024,.025)
  const plate=steps(16,0,1,t=>{
   const y=h+(suv?-.038:.024)*t-.012*Math.sin(t*Math.PI)
   const x=w+.007*t,z=d+(suv?.174:.179)*t
   const p=(dx,dy)=>at(x+dx,y+dy,z)
   return [p(-.013,-.014),p(.013,-.014),p(.013,.013),p(-.013,.013),p(-.013,-.014)]
  })
  loft(moving,trim.satin,plate)
  const base=steps(13,0,1,t=>{
   const y=h-(suv?.018:.031)*t,z=d-(suv?.078:.072)*t
   return [at(w-.03,y,z),at(w+.03,y,z),at(w+.03,y-.041,z),at(w-.03,y-.041,z),at(w-.03,y,z)]
  })
  loft(fixed,trim.satin,base)
  if(!suv){
   // The saloon has a narrow trough alongside the stationary backlight.
   const trough=steps(37,0,1,t=>{
    const x=.656+.056*t,y=1.096-.171*t-.033*Math.sin(t*Math.PI),z=1.487+.55*t
    const p=(dx,dy)=>at(x+dx,y+dy,z)
    return [p(-.066,.026),p(-.046,-.035),p(-.038,-.049),p(.03,-.052),
     p(.047,-.049),p(.058,.013),p(.07,.019)]
   })
   loft(fixed,trim.satin,trough)
   rail(fixed,trim.rubber,trough.map(row=>row[1]),.011,38)
  }
 }
}
