import {DoubleSide,MathUtils} from 'three'

const sides=[-1,1],{smoothstep:smooth}=MathUtils

// The outer fitting pass wraps these surfaces, indicators and trim around
// the rear corners together. All coordinates here are before that pass.
export function gtRear(frame,m,kit,{carbon,clear,black,screen,lamps,boost}){
 const {steps,loft,rail,facet,badge,strut,cyl,std,led}=kit
 const {vent,metal,paint,trim,chrome}=m
 const soot=led(0x090a0d,{side:DoubleSide,name:'GT exhaust bores'})
 const ruby=std(0x62030a,.264,.227,{side:DoubleSide})
 const core=led(0xdc1424,{side:DoubleSide,name:'GT running lights'})
 const low=led(0xa71223,{side:DoubleSide})
 const edge=led(0x6d1920,{side:DoubleSide})
 const satin=std(0x38383e,.545,.286,{side:DoubleSide})
 // Return the smoked lamp into the deck. Give the lens an actual edge
 // and a narrow painted reveal before it turns onto the rear quarters.
 const optics=steps(122,0,Math.PI,t=>{
  const a=-Math.cos(t),q=Math.abs(a),x=a*.934
  const radius=Math.max(0,1-q**19)**.376
  const y=.657+.049*q**3
  const span=(.123-.026*q**3)*radius
  const r=(ratio,z)=>[x,y+span*ratio,z-.011*q*q]
  return [r(1.146,2.354),r(1.152,2.376),r(1.075,2.392),r(1.009,2.395),r(.947,2.402),
   r(.828,2.405),r(.44,2.406),r(-.39,2.406),r(-.875,2.404),r(-.961,2.399),
   r(-1,2.396),r(-1.034,2.393),r(-1.093,2.384),r(-1.082,2.355)]
 })
 const skin=(mat,i,j)=>loft(frame,mat,optics.map(r=>r.slice(i,j+1)))
 skin(paint,0,3);skin(black,3,4);skin(black,9,11);skin(paint,11,13)
 skin(clear,4,9)
 loft(frame,vent,optics.map(r=>[r[3],[r[3][0],r[3][1],2.373],[r[10][0],r[10][1],2.373],r[10]]))
 const backing=screen(optics.map(r=>[3,10].map(j=>[r[j][0],r[j][1],2.379])),1)
 backing.material=backing.material.clone()
 backing.material.color.set(0x656477)
 for(const j of [3,10])rail(frame,black,optics.map(r=>r[j]),.0037,123)
 const zAt=x=>2.392-.011*(x/.934)**2
 for(const s of sides){
  const guide=steps(67,0,1,t=>{
   const x=.899*t,y=.722-.016*Math.sin(t*Math.PI)+.034*t**4
   const p=(dy,d)=>[s*x,y+dy,zAt(x)+d]
   return [p(.019,-.011),p(.019,.002),p(.013,.004),p(.006,.006),p(-.008,.006),
    p(-.014,.004),p(-.022,.001),p(-.022,-.012)]
  })
  for(const [mat,i,j] of [[ruby,0,2],[low,2,3],[core,3,4],[low,4,5],[ruby,5,7]])
   loft(frame,mat,guide.map(r=>r.slice(i,j+1)),s<0)
  // Fold the light guide back around the bank of prismatic stop lights.
  const wing=steps(49,0,1,t=>{
   const x=.894-.468*t,k=Math.sin(Math.PI*t)**.457
   const y=.691-.038*t**.484
   const p=(y,d)=>[s*x,y,zAt(x)+d]
   return [p(y+.022*k,-.007),p(y+.022*k,.003),p(y-.017*k,.003),p(y-.017*k,-.007)]
  })
  loft(frame,ruby,wing,s>0)
  const outer=guide.at(-1)
  rail(frame,core,[outer[3], [s*.904,.741,2.384],[s*.899,.704,2.385],
   [s*.887,.691,2.386],wing[3][2]],.0068,15)
  rail(frame,low,wing.map(r=>r[2]),.0041,42)
  for(let k=0;k<16;k++){
   const i=3+Math.round(42*k/15)
   const a=wing[i][1],b=wing[i+3][2]
   const pt=(a,w,d)=>[a[0]+s*w,a[1],a[2]+d]
   loft(frame,lamps,[[pt(a,-.005,.0009),pt(a,.005,.0009)],[pt(b,-.004,.002),pt(b,.004,.002)]])
  }
  for(let i=0;i<6;i++){
   const x=.801-.049*i
   const y=.561+.063*(x/.86)**3
   strut(frame,satin,[s*x,y,2.38],[s*(x+.016),y+.022,2.382],.003)
  }
 }
 // Flush strip in a rolled socket above the lens.
 const third=steps(40,0,Math.PI,t=>{
  const u=Math.cos(t),y=.808+.002*u*u
  const p=(w,h,d)=>[w*u,y+h*Math.sin(t)**.516,zAt(w*u)+d]
  return [p(.214,.015,-.024),p(.212,.015,-.006),p(.207,.012,.001),p(.194,.006,.003),
    p(.194,-.006,.003),p(.207,-.012,.001),p(.212,-.015,-.006),p(.214,-.015,-.024)]
 })
 loft(frame,black,third.map(row=>row.slice(0,4)))
 loft(frame,lamps,third.map(row=>row.slice(3,5)))
 loft(frame,black,third.map(row=>row.slice(4)))
 // Seven separate metal letters stand proud of the glass.
 const alloy=std(0xd1d6e1,.575,.227,{emissive:0x393b43,side:DoubleSide})
 const word=[
  [[0,0],[0,10],[10,10],[11,9],[11,6],[10,5],[2,5]],
  [[0,10],[0,1.5],[1.5,0],[9.5,0],[11,1.5],[11,10]],
  [[0,3],[0,1.5],[1.5,0],[9.5,0],[11,1.5],[11,10]],
  [[5.5,0],[5.5,10]],
  [[0,0],[0,8.5],[1.5,10],[9.5,10],[11,8.5],[11,0]],
  [[0,0],[0,10],[11,0],[11,10]],
  [[11,10],[1.5,10],[0,8.5],[0,1.5],[1.5,0],[11,0],[11,4.65],[5.5,4.65]]
 ]
 function stroke(index,coords){
  const pts=coords.map(([x,y])=>[(index-3)*.051+(x-5.5)*.003,.607+y*.0029])
  const letter=pts.map(([x,y],j)=>{
   const a=pts[Math.max(0,j-1)],b=pts[Math.min(j+1,pts.length-1)]
   const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
   const p=(q,h)=>[x+q*dy/d,y-q*dx/d,zAt(x)+h]
   return [p(.0027,.011),p(.0027,.016),p(.0022,.017),p(-.0022,.017),
    p(-.0027,.016),p(-.0027,.011)]
  })
  loft(frame,alloy,letter)
  for(const row of [letter[0],letter.at(-1)])facet(frame,alloy,row)
 }
 word.forEach((a,i)=>stroke(i,a));stroke(4,[[0,4],[11,4]])
 // Roll the lower bumper under the painted shoulder, leaving two recessed
 // screens. The central plate has a raised carrier with a return to the grille.
 const floor=steps(116,-1,1,t=>{
  const q=Math.abs(t),x=.936*t,g=smooth(q,.785,1)
  const top=.476+.041*q*q+.029*g
  const p=(w,h,d)=>[x*w,h,d-.019*g]
  return [p(.982,top+.013,2.351),p(1,top+.022,2.379),p(1,top+.013,2.393),p(.994,top,2.401),
   p(.981,top-.026,2.405),p(.972,top-.035,2.403),p(.97,top-.047,2.387),
   p(.928,.196+.081*g,2.384),p(.94,.179+.082*g,2.416),p(.945,.154+.067*g,2.431),
   p(.953,.142+.062*g,2.421),p(.966,.106+.081*g,2.398),p(.956,.106+.061*g,2.245)]
 })
 for(const [mat,i,j] of [[paint,0,3],[carbon,3,6],[black,6,7],[carbon,7,9],[metal,9,10],[carbon,10,12]])
  loft(frame,mat,floor.map(r=>r.slice(i,j+1)))
 const grille=steps(90,-1,1,t=>{
  const x=.856*t,k=Math.abs(t)**6
  return [[x,.179+.069*k,2.389],[x,.435+.041*t*t+.017*k,2.392]]
 })
 const lower=screen(grille,1)
 lower.material=lower.material.clone()
 lower.material.color.set(0xaaa9b8)
 const plate=steps(63,0,2*Math.PI,a=>{
  const v=n=>Math.sign(n)*Math.pow(Math.abs(n),.278)
  const x=.268*v(Math.cos(a)),y=.091*v(Math.sin(a))
  const pt=(q,d)=>[x*q,.351+y*q,d]
  return [pt(1.114,2.383),pt(1,2.409),pt(.952,2.416),pt(.909,2.417),
    pt(.871,2.412),pt(.84,2.411),pt(0,2.411)]
 })
 loft(frame,carbon,plate.map(r=>r.slice(0,4)))
 loft(frame,black,plate.map(r=>r.slice(3)))
 badge(frame,0,.352,2.414,.449,.131,'P J   •   0 7','#152637','#ecf8ff')
 for(const s of sides){
  const pt=(x,y,z)=>[s*x,y,z]
  // Curved vertical outlets, carbon dividers and a slim reflector.
  const ribs=steps(22,0,1,t=>{
   const p=t**.56,x=.77+.144*t-.018*Math.sin(Math.PI*t),y=.192+.297*p
   return [pt(x-.024,y,2.379),pt(x,y,2.424-.036*t),pt(x+.019,y,2.418-.028*t),
    pt(.925+.011*t,.159+p*.343,2.386),pt(.933+.011*t,.157+p*.348,2.343)]
  })
  loft(frame,carbon,ribs.map(r=>r.slice(0,4)),s<0)
  loft(frame,paint,ribs.map(r=>r.slice(3)),s<0)
  for(let i=0;i<4;i++){
   const x=.835+.017*i,y=.282+.041*i
   strut(frame,metal,pt(x,y,2.398),pt(.916,y+.018,2.391),.0051)
  }
  rail(frame,ruby,steps(22,0,1,t=>pt(.623+.212*t,.484+.032*t*t,2.404-.016*t*t)),.014,25)
  rail(frame,edge,steps(22,0,1,t=>pt(.628+.201*t,.484+.032*t*t,2.416-.016*t*t)),.0062,25)
  for(const x of [.338,.783]){
   const y=x>.4?.158:.148
   loft(frame,carbon,steps(10,0,1,t=>{
    const k=Math.sin(t*Math.PI)**.68
    return [[s*(x+.04*t),y+.038*k,2.396-.021*t],[s*(x+.04*t),y+.054*k,2.428-.016*t]]
   }),s<0)
  }
  // Twin rolled outlets on each side. Dark liners recede to the depth
  // of the grille instead of filling the mouths with flat disks.
  for(const x of [.461,.657]){
   const rim=steps(45,0,2*Math.PI,a=>{
    const c=Math.cos(a),b=Math.sin(a)
    const p=(r,z)=>pt(x+r*c,.302+r*b*.97,z+.008*b-.008*c)
    return [p(.096,2.376),p(.094,2.405),p(.09,2.414),p(.086,2.453),
     p(.083,2.465),p(.078,2.468),p(.074,2.462),p(.073,2.438),
     p(.071,2.416),p(.07,2.418),p(.054,2.416),p(0,2.413)]
   })
   for(const [mat,a,b] of [[black,0,2],[satin,2,4],[chrome,4,6],[metal,6,7],[vent,7,9],[soot,9,11]])
    loft(frame,mat,rim.map(r=>r.slice(a,b+1)),s>0)
   for(let n=0;n<16;n++){
    const t=Math.PI*n/8,c=Math.cos(t),b=Math.sin(t)
    strut(frame,trim,pt(x+.072*c,.302+.069*b,2.421-.006*c),pt(x+.072*c,.302+.069*b,2.434-.006*c),.0018)
   }
   cyl(frame,boost,s*x,.302,2.55,.012,.062,.262,Math.PI/2)
  }
 }
 for(let i=-3;i<=3;i++){
  const fin=steps(22,0,1,t=>{
   const z=2.051+.407*t,w=.006+.006*Math.sin(t*Math.PI)
   const x=i*(.088+.027*t),b=.134-.062*smooth(t,.045,.963)+.005*Math.abs(i)
   const top=.169+.032*t-.095*smooth(t,.89,1)
   return [[x-w,top,z],[x-w,b+.007,z],[x,b,z],[x+w,b+.007,z],[x+w,top,z]]
  })
  loft(frame,carbon,fin)
  facet(frame,carbon,fin.at(-1))
  rail(frame,metal,fin.map(r=>r[2]),.0025,23)
 }
 return (brake,light)=>{
  const on=light!=='off'
  core.color.set(brake?0xff7263:on?0xff2522:0xdc1424)
  low.color.set(brake?0xff1f16:on?0xff0d24:0xa71223)
  lamps.color.set(brake?0xffb3a8:on?0xde1b1c:0x8b111e)
  edge.color.set(on?0xea1828:0x6d1920)
 }
}
