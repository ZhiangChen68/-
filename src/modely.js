import {DoubleSide} from 'three'
import {tesla} from './tesla-body.js'

export const modelY=(body,m,kit)=>tesla(body,m,kit,true,juniper)

function juniper({shell,running,optics,edges,roofAt,stop,reflector,charge,silk,seam,m,kit,line,surf,run,s,nose,tail}){
 const {paint,vent,metal,trim,chrome}=m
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
 surf(optics.smoke,brow.map((row,i)=>row.map(([x,y,z],j)=>{
  const r=i/(brow.length-1),h=.002+.012*Math.sin(Math.PI*j/4)
  return [x+s*h*r,y,z-h*(1-r)]
 })))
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
 // Two recessed optics sit in each black lower housing. Their cover
 // wraps around the corner independently of the upper running lights.
 const optic=(t,v,h)=>{
  const u=.594+t*.377,top=.641+.011*t,f=1-(1-t)**6
  return face(u,top-v*(.073+.004*t)*f,h)
 }
 const recess=steps(43,0,1,t=>[0,.097,.352,.592,.892,1].map(v=>optic(t,v,.003)))
 surf(vent,recess)
 const window=steps(43,0,1,t=>steps(12,0,1,v=>{
  const curve=Math.max(0,Math.sin(Math.PI*t)*Math.sin(Math.PI*v))**.588
  return optic(t,v,.005+.0175*curve)
 }))
 surf(optics.smoke,window)
 for(const k of [0,-1])line(silk,window.map(row=>row.at(k)),.0023,44)
 line(metal,steps(34,.204,.941,t=>optic(t,.141,.008)),.0011)
 for(const t of [.391,.628]){
  optics.projector(surf,(x,y,d)=>optic(t+.102*x,.525-.249*y,d+.002),t<.5)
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
 if(s===1){
  const z=face(0,.585,.007)[2]
  box(shell,silk,0,.585,z,.057,.024,.012)
  pod(shell,m.glass,0,.585,z-.008,.01,.01,.005)
 }
 // The smoked trim and both side returns share a single perimeter. A
 // recessed red source illuminates a sloping shelf below the lettering.
 const y=t=>1.054+.004*t*t
 const panel=steps(72,0,1,t=>{
  const f=t**5,h=y(t)
  return [back(t,Math.min(tail.top(t)-.002,1.151-.028*f),.003),
   back(t,1.141-.03*f,.016),back(t,1.103-.018*f,.024),
   back(t,h+.009,.033-.013*f),back(t,h+.002,.03-.009*f),
   back(t,h-.021,.009+.012*f),back(t,h-.056,.014+.003*f),back(t,h-.068,.005)]
 })
 const side=steps(23,tail.limit,1.876,(z,i)=>{
  const a=i/23
  return panel.at(-1).map(([,h],j)=>tail.side(z,h+(1.135-h)*a**(1.561-j*.098),.004+.01*Math.sin(j*Math.PI/7)*(1-a**4)))
 })
 const surround=[...panel,...side.slice(1)]
 surf(silk,surround)
 line(seam,surround.map(row=>row[0]),.0035)
 line(vent,surround.map(row=>row.at(-1)),.004)
 const indirect=std(0xb61c1d,.19,.288,{side:DoubleSide,emissive:0x430005})
 const ribbon=steps(60,0,.861,t=>{
  const h=y(t),f=(t/.861)**12
  return [back(t,h+.004,.019),back(t,h-.002,.031),back(t,h-.017,.034),
   back(t,h-.029,.032),back(t,h-.049+.017*f,.024),back(t,h-.054+.018*f,.018)]
 })
 surf(indirect,ribbon.map(row=>row.slice(0,2)))
 surf(indirect,ribbon.map(row=>row.slice(2)))
 surf(stop,ribbon.map(row=>row.slice(1,3)))
 line(reflector,ribbon.map(row=>row[3]),.0037)
 for(let j=0;j<18;j++){
  const t=.526+j*.017
  line(reflector,[back(t,y(t)-.019,.034),back(t+.009,y(t)-.043,.028)],.0016,2)
 }
 line(metal,steps(44,0,.847,t=>back(t,y(t)-.06,.018)),.0042)
 line(vent,steps(26,.559,.898,t=>back(t,y(t)-.064,.019)),.008)
 line(reflector,steps(14,.895,.932,t=>back(t,1.086-1.4*(t-.895),.028)),.0058)
 kit.signals(shell,s,guide.slice(2,61).map(([,[x,y,z]])=>[x+.003*s,y+.007,z-.006]),
  steps(20,.595,.847,t=>back(t,y(t)-.024,.04)),
  steps(10,.513,.634,t=>back(t,y(t)-.058,.024)))
 line(seam,[back(.742,.989,.004),back(.754,.799,.005),back(.746,.656,.005),back(.709,.6,.005),back(.607,.594,.005),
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
 shut.push(tail.side(2.075,1.119,.004))
 line(seam,shut,.0021,48)
 line(seam,[tail.side(2.081,1.02,.003),tail.side(2.014,.828,.003),tail.side(1.982,.748,.003),
  tail.side(1.949,.721,.003),tail.side(1.806,.713,.002),tail.side(1.76,.702,.002)],.0024)
 // Deep valance, raised licence surround, short reflectors and diffuser.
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
  const label=badge(shell,.493,.709,back(.493,.709,.015)[2],.183,.036,'M O D E L   Y','transparent','#33363c',.142)
  label.material.transparent=true;label.material.alphaTest=.25
 }
}
