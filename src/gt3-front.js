import * as T from 'three'
import {shareEdge} from './automotive.js'
import {meshScreen} from './mesh-screen.js'

const sat=T.MathUtils.smoothstep
const mix=T.MathUtils.lerp

// The GT3's narrow bonnet outlets have a rolled front edge. The panel
// rises again on the far side, meeting the two fender crowns.
export function gt3Hood({frame,m,s,rows,kit,bow,storage,top}){
 const {loft,steps,led}=kit
 const lid=storage.lid
 const rail=(mat,pts,r)=>kit.rail(lid,mat,pts,r,pts.length)
 const recess=(x,z)=>sat(z,-2.172,-2.113)*(1-sat(z,-2.078,-1.855))*
  sat(x,.054,.108)*(1-sat(x,.323,.373))
 const panel=rows.map(row=>{
  const [a,b,c]=row
  const z=a[2],n=24
  if(z>=-2.278&&z<=-.84){
   const d=.378+.044*(z+2.216)
   row[2]=top(d,z)
  }
  return steps(n,0,1,t=>{
   const v=Math.abs(row[2][0])*t,first=v<Math.abs(b[0])
   const r=first?a:b,k=first?b:c
   const y=mix(r[1],k[1],(s*v-r[0])/(k[0]-r[0]))
   return [s*v,y-.036*recess(v,z),bow(v,z)]
  })
 })
 loft(frame,m.paint,panel.filter(r=>r[0][2]<=-2.216),s<0)
 storage.skin(panel.filter(r=>r[0][2]>=-2.216&&r[0][2]<=-.904),s)
 loft(frame,m.paint,panel.filter(r=>r[0][2]>=-.904),s<0)
 const skin=loft(frame,m.paint,rows.map(row=>row.slice(2)),s<0)
 skin.userData.columns=rows[0].length-2
 const dark=led(0x08090e,{side:T.DoubleSide})
 const cavity=steps(44,0,1,t=>{
  const x=.086+.258*t,a=(t*2-1)**8,z=-2.143+.021*a
  return [top(x,z,-.003),top(x,z+.02,-.011),top(x,-2.091,-.018),top(x,-2.077-.024*a,-.011)]
 })
 loft(lid,dark,cavity,s>0)
 rail(m.trim,cavity.map(r=>r[0]),.0029)
 rail(m.trim,cavity.map(r=>r.at(-1)),.0029)
 loft(lid,m.trim,steps(44,0,1,t=>{
  const x=.087+.256*t,a=(t*2-1)**6
  return [top(x,-2.077-.023*a,-.01),top(x,-2.068-.015*a,-.019),top(x,-2.028,-.04)]
 }),s>0)
 return skin
}

export function gt3Nose(frame,m,kit){
 const {paint,trim,vent,metal}=m
 const {loft,steps,facet,std,led}=kit
 const screen=meshScreen(kit,frame,'#33363b',.008)
 const shadow=led('#060609',{side:T.DoubleSide})
 const dark=std('#181b21',.17,.65,{side:T.DoubleSide,envMapIntensity:.38})
 return ({s,pt,hull,sample,rail,rows,panel,axle,arch})=>{
  const section=rows[0]
  const P=(x,y,z)=>[x*s,y,z]
  const skin=(mat,rows)=>loft(frame,mat,rows,s<0)
  const opening=(t,v)=>{
   const x=.794*t+.004*v*t-.026*t**17*v**6
   const y=mix(.143+.007*t*t,.315+.009*t+.066*sat(t,.532,.657)-.031*t**19,v)
   return P(x,y,-2.315+.014*(1-v)+.077*t*t+.029*t**9)
  }
  const lip=(t,v,d=0)=>{
   const [x,y,z]=opening(t,v)
   return [x*.985,y+.006*(1-2*v),z+.105-.03*v+d]
  }
  const mesh=steps(60,0,1,t=>steps(8,0,1,v=>lip(t,v)))
  screen(mesh,s)
  for(const v of [0,1])skin(dark,steps(60,0,1,t=>[opening(t,v),lip(t,v)]))
  skin(vent,steps(12,0,1,v=>[opening(1,v),lip(1,v)]))
  for(let i=0;i<6;i++){
   const t=(i+.5)*.097
   skin(shadow,steps(6,.025,.975,v=>[lip(t-.005,v,-.001),lip(t,v,-.011),lip(t+.005,v,-.001)]))
  }
  // Fold the painted nose over the upper edge of the centre radiator.
  // The original knot positions keep the wing-to-bumper joint closed.
  const hoodEdge=section.slice(0,9)
  function edge(t){
   const x=Math.abs(hoodEdge.at(-1)[0])*t
   let i=0
   while(i<hoodEdge.length-2&&Math.abs(hoodEdge[i+1][0])<x)i++
   const a=hoodEdge[i],b=hoodEdge[i+1],u=(x*s-a[0])/(b[0]-a[0])
   return a.map((v,j)=>mix(v,b[j],u))
  }
  const brow=steps(60,0,1,t=>{
   const [x,y,z]=opening(t,1),w=edge(t),h=w[1]
   return [w,[w[0],h-.009,mix(w[2],z,.402)],[x,mix(y,h,.822),z-.009],
    [x,mix(y,h,.675),z-.014],[x,mix(y,h,.506),z-.009],[x,mix(y,h,.144),z-.006],
    [x,y+.003,z-.005],[x,y,z],[x,y-.001,z+.018]]
  })
  skin(paint,brow)
  // Deep side ducts flare out above a separate splitter. The external wall
  // shares the section at the lower headlamp surround.
  const outer=brow.at(-1).slice(0,-1).concat(steps(10,.9,0,v=>opening(1,v)))
  const knots=[8,8.22,8.54,8.81,9,9.47,10,10.52,11,11.53,12,12.47,12.84,13,13.5,14,14.5,15,16]
  const turn=outer.map((p,i)=>{
   const k=knots[i],j=Math.min(15,Math.floor(k))
   const at=row=>row[j].map((v,l)=>mix(v,row[j+1][l],k-j))
   const end=at(section),next=at(rows[1])
   const span=Math.max(0,end[2]-p[2])
   const bend=sat(i,0,7)
   const start=[mix(p[0],end[0],.47),p[1],p[2]+.011*bend]
   const ratio=span*.459/Math.max(.001,next[2]-end[2])
   const finish=end.map((v,l)=>v+(v-next[l])*ratio)
   return steps(19,0,1,t=>{
    const q=1-t
    return p.map((v,l)=>q**3*v+3*t*q*(q*start[l]+t*finish[l])+t**3*end[l])
   })
  })
  const wall=skin(paint,turn)
  shareEdge(panel,section.slice(8).map((p,i)=>i+6),wall,turn.map((r,i)=>(i+1)*r.length-1),8)
  const side=(u,v,h=0)=>{
   const t=mix(.816-.21*v**.921+.031*v**9,.998-.021*v**8,u)
   const [x,y,z]=opening(t,v)
   return [x,y,z+.024-.017*(1-u)**2-.011*v+h]
  }
  // The leading edges frame a second, curved mesh section on each side.
  screen(steps(28,0,1,u=>steps(16,0,1,v=>side(u,v))),s)
  for(const v of [0,1])skin(trim,steps(28,0,1,u=>[side(u,v),side(u,v,-.011)]))
  skin(trim,steps(22,0,1,v=>[side(0,v,.077),side(0,v,-.001),side(.044,v,-.012),side(.094,v,-.008)]))
  const bridge=steps(26,.006,.996,u=>[
   side(u,.868,.001),side(u,.829,-.012),side(u,.79,-.017),side(u,.765,-.013),side(u,.749,.004)
  ])
  skin(trim,bridge)
  rail(metal,bridge.map(r=>r[2]),.0028)
  skin(shadow,steps(24,.027,.988,u=>[side(u,.748,-.002),side(u,.578,-.002)]))
  // One continuous strip rolls around both corners of the front splitter.
  const profile=([x,h,z],angle,reach)=>{
   const out=Math.sin(angle),forward=Math.cos(angle)
   const at=(amount,y)=>[x+s*amount*out,h-y,z-amount*forward]
   return [at(-.063,-.006),at(.001,-.002),at(.008,0),at(reach-.004,.008),
    at(reach,.014),at(reach-.003,.028),at(reach-.049,.035),at(-.136,.028)]
  }
  const skirt=steps(60,0,1,t=>profile(opening(t,0),.244*t,.053-.024*t*t))
  const arc=turn.at(-1)
  for(const [i,p] of arc.slice(1).entries()){
   const t=(i+1)/(arc.length-1)
   skirt.push(profile(p,mix(.244,1.114,t),mix(.029,.019,t)))
  }
  for(const row of rows.slice(1)){
   const z=row[0][2]
   if(z>axle-arch)break
   const u=sat(z,-2.278,-1.942)
   skirt.push(profile(row.at(-1),mix(1.114,Math.PI/2,u),.019+.005*u))
  }
  skin(dark,skirt)
  facet(frame,dark,skirt.at(-1))
  // Short upright tyre deflector and tapered side marker.
  const blade=steps(24,0,1,t=>{
   const z=-1.798+.143*t,w=sample(hull,z)[1]
   const h=.393-.019*t-.037*(1-t)**7
   return [pt(w-.01,h,z),pt(w+.006,h-.007,z),pt(w+.017,h-.036,z),
    pt(w+.021,.229,z),pt(w+.017,.146,z),pt(w-.022,.148,z)]
  })
  skin(trim,blade)
  facet(frame,dark,blade[0]);facet(frame,trim,blade.at(-1))
  const marker=steps(28,0,1,t=>{
   const z=-1.911+.248*t,x=sample(hull,z)[1],h=.465+.023*t
   const k=Math.sin(Math.PI*t)**.347
   const w=(.008+.006*t)*k
   return [pt(x-.002,h+w,z),pt(x+.004*k,h+.81*w,z),
    pt(x+.006*k,h,z),pt(x+.004*k,h-.87*w,z),pt(x-.002,h-w,z)]
  })
  skin(vent,marker.map(row=>row.slice(0,2)))
  skin(metal,marker.map(row=>row.slice(1,3)))
  skin(vent,marker.map(row=>row.slice(2)))
 }
}

// Four low-profile light guides sit around recessed projector lenses.
// Each coordinate is taken in the canted plane of the headlamp housing.
export function gt3Headlamp(frame,m,kit,{s,top,rail,running,beam}){
 const {steps,loft,std}=kit
 const {paint,metal,chrome,vent,glass,trim}=m
 const point=(x,z,h)=>[s*(.718+.147*x+.011*z),.657+.12*z-.015*x+h,-2.025+.138*z+.025*x-h*.589]
 const circle=(r,h)=>steps(56,0,Math.PI*2,t=>point(r*Math.cos(t),r*Math.sin(t),h))
 const skin=(mat,rows)=>loft(frame,mat,rows,s<0)
 const shell=steps(56,0,2*Math.PI,t=>top(.713+.201*Math.cos(t)+.01*Math.sin(t),-2.036+.242*Math.sin(t),-.004))
 const rim=circle(1.064,.002)
 const slope=shell.map((p,i)=>p.map((v,n)=>mix(v,rim[i][n],.546)+(n===1?.008:n===2?-.003:0)))
 skin(paint,[shell,slope,rim,circle(1.018,.009)])
 skin(vent,[circle(1.019,.01),circle(.941,.014),circle(.891,.018),circle(.794,.019),circle(.344,.018),circle(0,.018)])
 rail(chrome,circle(.977,.015),.00335,64)
 rail(trim,circle(.943,.016),.0029,64)
 rail(metal,circle(.902,.016),.0034,64)
 rail(glass,circle(.831,.014),.005,64)
 const projectors=[]
 for(const tx of [-1,1])for(const tz of [-1,1]){
  const z=tz*.326
  const guide=(u,v,h)=>{
   const k=tx*(.207+.577*u),y=z+tz*.013*u
   const factor=1-.41*(u*2-1)**8
   return point(k,y+v*factor,h-.008*u**3)
  }
  // Rolled return around the white daytime strip, with a silver upper edge.
  const socket=steps(22,0,1,u=>[
   guide(u,-.147,.006),guide(u,-.102,.022),guide(u,-.047,.028),
   guide(u,.047,.028),guide(u,.093,.023),guide(u,.149,.007)
  ])
  skin(trim,socket)
  skin(metal,socket.map(r=>r.slice(3,5).map(([x,y,z])=>[x,y+.0004,z-.0007])))
  const diffuser=steps(20,.032,.971,u=>[
   guide(u,-.046,.024),guide(u,-.032,.034),guide(u,0,.035),
   guide(u,.032,.034),guide(u,.046,.024)
  ])
  skin(running,diffuser)
  projectors.push(steps(14,.068,.938,u=>guide(u,0,.043)))
  // Reflector bowl, lens rim and a glass dome over each optical element.
  const [x,y,d]=point(.149*tx,.142*tz,.0335)
  const ring=(r,h)=>steps(28,0,Math.PI*2,t=>[
   x+r*Math.cos(t),y+r*Math.sin(t),d-h+.197*r*Math.sin(t)
  ])
  skin(trim,[ring(.0181,-.039),ring(.0184,.002),ring(.0171,.005)])
  skin(chrome,[ring(.0171,.005),ring(.016,.006),ring(.0143,.005),ring(.0137,.002)])
  skin(glass,[ring(.0144,.003),ring(.011,.008),ring(.0078,.009)])
  skin(beam,[ring(.0078,.009),ring(.004,.0102),ring(0,.0105)])
 }
 const cover=std(0x24446a,.14,.107,{side:T.DoubleSide,transparent:true,opacity:.218,depthWrite:false})
 cover.name='lens cover'
 skin(cover,[circle(1.009,.012),circle(.931,.033),circle(.815,.044),circle(.58,.054),circle(.31,.061),circle(0,.064)])
 return projectors
}
