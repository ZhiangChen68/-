import * as T from 'three'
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
 return ({s,bow,pt,hull,sample,rail,section,axle,arch})=>{
  const P=(x,y,z)=>[x*s,y,z]
  const skin=(mat,rows)=>loft(frame,mat,rows,s<0)
  const opening=(t,v)=>{
   const x=.783*t+.002*v*t-.029*t**15*v**7
   const y=mix(.158+.009*t*t,.321+.008*t+.064*sat(t,.553,.665)-.033*t**21,v)
   return P(x,y,bow(x,-2.302)+.023*x*x+.034*t**8+.008*(1-v))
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
  skin(paint,outer.map((p,i)=>{
   const k=knots[i],j=Math.min(15,Math.floor(k))
   const q=section[j].map((v,l)=>mix(v,section[j+1][l],k-j))
   return steps(14,0,1,t=>{
    const u=1-(1-t)**1.7,roll=Math.sin(t*Math.PI)*sat(i,0,6)
    return [mix(p[0],q[0],u),mix(p[1],q[1],t),mix(p[2],q[2],t*t)-.007*roll]
   })
  }))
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
  const profile=(x,z,nx,nz)=>[
   P(x-.032*nx,.159,z-.08*nz),P(x+.015*nx,.158,z+.039*nz),
   P(x+.028*nx,.147,z+.066*nz),P(x+.032*nx,.127,z+.075*nz),
   P(x+.031*nx,.114,z+.073*nz),P(x-.128*nx,.114,z-.119*nz)
  ]
  const arc=.853,edgeZ=bow(arc,-2.278)
  const skirt=steps(51,0,arc,x=>profile(x,bow(x,-2.278),0,-1))
  skirt.push(...steps(12,0,.5*Math.PI,t=>profile(arc,edgeZ,Math.sin(t),-Math.cos(t))).slice(1))
  skirt.push(...steps(25,-2.278,axle-arch,z=>profile(sample(hull,z)[1],bow(sample(hull,z)[1],z),1,0)).slice(1))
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
  skin(vent,marker)
  skin(metal,marker.map(row=>[row[1],row[2]]))
 }
}
