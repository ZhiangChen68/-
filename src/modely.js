import {DoubleSide} from 'three'
import {tesla} from './tesla-body.js'

export const modelY=(body,m,kit)=>tesla(body,m,kit,true,juniper)

function juniper({shell,running,edges,roofAt,stop,reflector,charge,silk,seam,m,kit,line,surf,run,s,nose,tail}){
 const {paint,vent,metal,trim,white,chrome}=m
 const {box,pod,badge,steps,std}=kit
 const face=nose.at,back=tail.at
 const top=nose.top
 const add=([x,y,z],h,d=0)=>[x,y+h,z+d]
 // The narrow central running light is flanked by two tapered blade lenses.
 // Their upper edges follow the bonnet and turn into the front quarters.
 const strip=t=>top(t)-.023-.038*t**4
 const bridge=steps(38,0,.575,t=>[
  face(t,strip(t)+.023,.003),face(t,strip(t)+.01,.008),face(t,strip(t)-.013,.01),
  face(t,strip(t)-.021,.003)
 ])
 surf(silk,bridge)
 line(running,steps(41,0,.578,t=>face(t,strip(t)-.002,.012)),.0071)
 const brow=steps(43,.57,1,(t,i)=>{
  const u=i/43,f=1-(1-u)**4
  const y=strip(t)+.002*u
  return [face(t,y+.017+.033*f,.004),face(t,y+.009+.022*f,.007),
   face(t,y-.001,.009),face(t,y-.011-.014*f,.008),face(t,y-.021-.013*f,.004)]
 })
 // Two guides converge towards the fender. The body seam leaves the tip
 // and continues uphill to meet the unpainted eyebrow of the wheel arch.
 const wing=brow.at(-1)
 brow.push(...steps(27,0,1,t=>wing.map(([,y],j)=>{
  const r=j===0?1.12:1.64
  return nose.side(nose.limit+.183*t-.049*t*j/4,y+(.864-y)*t**r,.006)
 })).slice(1))
 surf(silk,brow)
 line(vent,brow.map(row=>row[0]),.0037)
 line(vent,brow.map(row=>row[4]),.0031)
 const guide=brow.slice(0,-2).map((row,i)=>{
  const [x,y,z]=row[2],k=Math.sin(Math.PI*i/68)**.4
  const d=i/68
  const lens=q=>[x+s*.003*d,y+q,z-.002*(1-d)]
  return [lens(.004+.023*k),lens(.002+.003*k),lens(-.005)]
 })
 surf(running,guide)
 line(running,guide.map(row=>row[1]),.0054,69)
 line(chrome,guide.map(row=>row[0]),.0018)
 line(running,brow.slice(16,60).map(a=>add(a[3],.006,-.002)),.0036)
 line(seam,[brow.at(-1)[0],nose.side(-1.86,.869,.002),nose.side(-1.837,.864,.002),
  nose.side(-1.807,.826,.004),nose.side(-1.781,.783,.014),nose.side(-1.773,.756,.021)],.0017)
 // Independent low beams. Each projector follows the curved recess with
 // a small deep-blue lens, dark mask and a recessed bright slit.
 const recess=steps(37,0,1,t=>{
  const u=.594+t*.377,h=.638+.009*t,f=1-(1-t)**6
  return [face(u,h+.002,.002),face(u,h-.009*f,.006),face(u,h-.059*f,.007),face(u,h-.071*f,.004)]
 })
 surf(vent,recess)
 line(silk,recess.map(row=>row[0]),.0032)
 line(vent,recess.map(row=>row[3]),.0027)
 for(const t of [.734,.819]){
  const lens=steps(19,0,1,k=>{
   const u=t+.039*(2*k-1),r=Math.sin(k*Math.PI)**.481
   return [face(u,.605-.021*r,.009),face(u,.605+.022*r,.009)]
  })
  surf(silk,lens)
  line(metal,lens.map(a=>a[0]),.0016)
  line(white,steps(7,t-.017,t+.017,u=>face(u,.605,.011)),.0038)
 }
 const trimLine=steps(32,0,1,u=>{
  const t=.966-.076*u,y=.645-.325*u
  return [face(t+.005,y,.004),face(t-.004,y,.006),face(t-.01,y,.003)]
 })
 surf(silk,trimLine)
 line(seam,steps(21,0,1,u=>face(.611+.279*u,.288+.034*u**2,.005)),.0035)
 run(paint,0,1,53,u=>{
  const t=.933*u,r=u**4,d=1-u**8
  return [face(t,.472+.019*r,.001),face(t,.423+.042*r,.011*d),face(t,.397+.054*r,.014*d),
   face(t,.393+.053*r,.012*d),face(t,.364+.06*r,.001)]
 })
 run(vent,0,1,43,t=>[
  face(.506*t,.368-.02*t**5,.009),face(.541*t,.341-.03*t**8,.01),
  face(.59*t,.236+.012*t**6,.014),face(.592*t,.214+.018*t**7,.008)
 ])
 for(let j=0;j<5;j++)line(trim,steps(22,0,.563-j*.017,t=>face(t,.236+j*.024,.016)),.0031)
 for(let j=1;j<=6;j++)line(trim,steps(9,0,1,t=>face(.083*j,.223+.111*t,.017)),.0021)
 run(trim,0,1,46,t=>[
  face(t,.226+.026*t**4,.004),face(t,.216+.024*t**4,.014),face(t,.187,.009),face(t,.171,-.009)
 ])
 if(s===1){
  const z=face(0,.585,.007)[2]
  box(shell,silk,0,.585,z,.057,.024,.012)
  pod(shell,m.glass,0,.585,z-.008,.01,.01,.005)
  box(shell,vent,0,.462,-2.364,.462,.144,.063)
  badge(shell,0,.462,-2.407,.447,.133,'沪A·D25907','#a9deb9','#162634',Math.PI).name='frontLicense'
 }
 // A kicked-up liftgate above a thin dark applique. The return beneath
 // the applique is wider at the centre and catches red light indirectly.
 const lip=steps(40,0,1,t=>{
  const x=.925*t,h=tail.top(x),f=1-t**6
  return [tail.hood(x,.519,.003),tail.hood(x,.146,.012*f),add(back(x,h,.025*f),.019*f),
   back(x,h-.008,.029*f),back(x,h-.057,.016*f),back(x,h-.086,.001)]
 })
 surf(paint,lip)
 line(seam,lip.map(row=>row[5]),.0039)
 const y=t=>1.025+.008*t*t
 const garnish=steps(51,0,.812,t=>{
  const k=y(t)
  return [back(t,k+.128-.02*t*t,.004),back(t,k+.098,.017),back(t,k+.041,.03),
   back(t,k+.01,.034),back(t,k-.002,.012)]
 })
 surf(silk,garnish)
 const ribbon=steps(51,0,.835,t=>back(t,y(t),.021))
 const indirect=std(0xa71114,.15,.282,{side:DoubleSide,emissive:0x5e0000})
 surf(indirect,ribbon.map(([x,y,z])=>[[x,y+.006,z],[x,y-.021,z],[x,y-.044,z-.007]]))
 line(stop,ribbon,.0086)
 line(reflector,ribbon.map(q=>add(q,-.019,.001)),.006)
 for(let j=0;j<18;j++){
  const t=.551+j*.016
  line(reflector,[back(t,y(t)-.014,.022),back(t+.007,y(t)-.038,.021)],.0016,2)
 }
 line(metal,steps(33,0,.842,t=>back(t,y(t)-.047,.009)),.007)
 line(vent,steps(26,.559,.893,t=>back(t,y(t)-.055,.013)),.009)
 // The wraparound quarters grow shallower over the rear fender.
 const quarter=steps(22,.81,1,t=>{
  const k=y(t)
  return [back(t,k+.106,.007),back(t,k+.078,.016),back(t,k+.009,.027),back(t,k-.045,.019)]
 })
 const side=steps(18,tail.limit,1.876,(z,i)=>{
  const a=i/18
  return [tail.side(z,1.139-.004*a,.006),tail.side(z,1.111+.024*a,.013),
   tail.side(z,1.042+.093*a,.012),tail.side(z,.988+.147*a,.009)]
 })
 const corner=[...quarter,...side.slice(1)]
 surf(silk,corner)
 line(seam,corner.map(a=>a[0]),.004)
 line(vent,corner.map(a=>a[3]),.0041)
 line(stop,quarter.slice(0,10).map(a=>[a[2][0],a[2][1]-.009,a[2][2]]),.008)
 kit.signals(shell,s,guide.slice(2,61).map(([,[x,y,z]])=>[x+.003*s,y+.007,z-.006]),
  steps(20,.6,.843,t=>back(t,y(t)-.024,.035)),
  steps(10,.513,.634,t=>back(t,y(t)-.051,.021)))
 line(reflector,side.slice(1,14).map(a=>add(a[1],-.016)),.005)
 line(seam,[back(.741,.973,.005),back(.754,.799,.005),back(.746,.656,.005),back(.709,.6,.005),back(.607,.594,.005),
  ...steps(17,.575,0,t=>back(t,.591,.005))],.003)
 // From the lamp tip, carry the liftgate shut line into the roof rail.
 const shut=steps(45,0,9.74,t=>{
  const j=Math.floor(t),k=t-j
  let lo=1.385,hi=2.134,p
  for(let i=0;i<12;i++){
   const z=(lo+hi)/2,row=[...roofAt(z).slice(5,12),...edges(z).slice(0,4)]
   p=row[j].map((v,d)=>v+(row[j+1][d]-v)*k)
   if(z<1.47+(Math.abs(p[0])-.602)*1.28+(1.42-p[1])*.842)lo=z
   else hi=z
  }
  return [p[0]+s*.002,p[1]+.002,p[2]]
 })
 line(seam,shut,.0021,48)
 line(seam,[tail.side(2.081,1.02,.003),tail.side(2.014,.828,.003),tail.side(1.982,.748,.003),
  tail.side(1.949,.721,.003),tail.side(1.806,.713,.002),tail.side(1.76,.702,.002)],.0024)
 // Deep valance, raised licence surround, short reflectors and diffuser.
 const belt=t=>.584+.031*t**4
 run(trim,0,1,54,t=>steps(19,0,1,v=>{
  const y=.169+v*(belt(t)-.169)
  return back(t,y,.004+.022*Math.sin(v*Math.PI)**1.1)
 }))
 run(trim,1.805,tail.limit,24,z=>{
  const f=(z-1.805)/(tail.limit-1.805)
  return [tail.side(z,.559+.056*f,.006),tail.side(z,.411+.119*f,.012),
   tail.side(z,.219+.037*f,.014),tail.side(z,.17,.006)]
 })
 const bezel=steps(38,0,1,u=>{
  const t=.893*u,v=u**8,h=.512-.28*v
  return [back(t,h+.021,.028),back(t,h+.013,.025),back(t,h-.015,.029),back(t,h-.037,.024)]
 })
 surf(silk,bezel);line(metal,bezel.map(a=>a[1]),.0048)
 run(vent,0,.785,33,t=>[back(t,.462-.185*(t/.785)**8,.022),back(t,.367-.081*(t/.785)**8,.024),back(t,.235,.019)])
 run(silk,0,.826,36,t=>[back(t,.267+.05*(1-(t/.826)**5),.046),back(t,.284-.073*t**4,.044),back(t,.178,.03)])
 line(metal,steps(23,0,.75,t=>back(t,.312-.097*t**4,.054)),.0045)
 line(charge,steps(23,0,.724,t=>back(t,.295-.086*t**4,.056)),.007)
 line(vent,steps(14,.521,.711,t=>back(t,.437-.26*t**7,.027)),.014)
 line(reflector,steps(14,.534,.706,t=>back(t,.437-.26*t**7,.038)),.009)
 if(s===1){
  const z=back(0,.391,.004)[2]
  box(shell,vent,0,.397,z,.496,.168,.049)
  badge(shell,0,.397,z+.026,.458,.134,'P J   •   M Y','#172237','#e2eaf2')
  const name=badge(shell,0,1.068,back(0,1.068,.041)[2],.59,.05,'T   E   S   L   A','transparent','#b5bac4')
  name.rotation.x=-.38
  name.material.transparent=true;name.material.alphaTest=.23
  const label=badge(shell,.493,.709,back(.493,.709,.015)[2],.183,.036,'M O D E L   Y','transparent','#33363c',.142)
  label.material.transparent=true;label.material.alphaTest=.25
 }
}
