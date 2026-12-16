// Keep the screen, roof and rear window in the monocoque. The free edge
// of a winding front window and the fixed quarterlight use the same curve.
export function greenhouse(frame,kit,s,windows,m,row,lo,hi,split,left,right,framed=false){
 const {loft,steps,rail,collectDoor}=kit
 const span=steps(94,lo,hi,z=>row(z).slice(0,split+1))
 loft(frame,windows,span,s<0)
 const band=(a,b,n)=>steps(n,0,1,t=>a.map((z,j)=>row(z+(b[j]-z)*t)[j+split]))
 const column=(edges,t)=>edges.map((z,j)=>row(z+t)[j+split])
 loft(frame,windows,band(left.map(()=>lo),left,14),s<0)
 const rear=band(right,right.map(()=>hi),46)
 loft(frame,windows,rear,s<0)
 // Black ceramic edging on the quarterlight and on the windscreen header.
 rail(frame,m.trim,column(right,.01).slice(0,-1),framed?.025:.02,12)
 rail(frame,m.trim,rear.map(r=>r.at(-2)),.016,44)
 const pane=band(left,right,42),start=frame.children.length
 loft(frame,windows,pane,s<0)
 rail(frame,m.trim,pane.map(r=>r.at(-2)),.019,39)
 rail(frame,m.rubber,pane.map(r=>r.at(-2)).map(([x,y,z])=>[x+.009*s,y+.012,z]),.006,36)
 if(framed){
  rail(frame,m.trim,pane.map(r=>r[0]).map(([x,y,z])=>[x+.012*s,y-.017,z]),.024,39)
  for(const [edge,sign] of [[left,1],[right,-1]]){
   rail(frame,m.trim,column(edge,.019*sign).slice(0,-1),.021,14)
  }
 }else{
  // A polished band of exposed glass is visible looking down on an open door.
  const rim=pane.map(r=>r[0]).map(([x,y,z])=>[x,y-.003,z])
  rail(frame,m.metal,rim,.0024,37)
  rail(frame,m.trim,column(right,-.006).slice(0,-1),.006,14)
 }
 collectDoor(frame,start,s,'side glass')
}

// Taper the shell into a swept neck. The glass is planar inside a raised lip,
// so viewing it from behind no longer shows a second orb floating off the cap.
export function sportMirror(frame,kit,s,m,base,centre,size,accent){
 const {loft,rail,steps,strut,collectDoor}=kit
 const [x,y,z]=centre,[a,b,d]=size,from=frame.children.length
 const pt=(u,h,v)=>[s*(x+u*a),y+h*b+.011*u,z+v*d+.025*u]
 const mount=[base[0]*s,base[1],base[2]]
 strut(frame,m.trim,mount,pt(-.45,-.55,0),.022,.038)
 const rows=steps(34,-1,1,t=>{
  const v=Math.max(0,1-t*t),r=v**.52,w=v**.38
  const p=(h,depth)=>pt(t,h*w,.92-(.92-depth)*r)
  return [p(-.88,.94),p(-.96,.38),p(-.97,-.14),p(-.75,-.62),
   p(-.16,-.93),p(.44,-.89),p(.89,-.47),p(1,.31),p(.94,.94)]
 })
 loft(frame,m.trim,rows.map(r=>r.slice(0,5)),s<0)
 loft(frame,m.paint,rows.map(r=>r.slice(4)),s<0)
 loft(frame,m.chrome,rows.map(r=>[r[0],r.at(-1)]),s>0)
 for(const edge of [0,8])rail(frame,m.trim,rows.map(r=>r[edge]),.005,33)
 if(accent)rail(frame,accent,rows.slice(10,-3).map(r=>r[4]),.004,21)
 collectDoor(frame,from,s,'door mirror')
}
